/**
 * Minnie Design – notebook notifications (Google Apps Script)
 * Runs inside your own Google account: no API keys, nothing secret in the website.
 * Setup steps are in README.md.
 */
const ADMIN_EMAIL = 'PUT-YOUR-EMAIL-HERE';
const FOLDER_NAME = 'Minnie Design Notebooks';
const DAILY_LIMIT = 60;          // protects your inbox and Gmail quota from abuse
const WAIT_MINUTES = 20;         // how long to wait for the visitor's final button
const CHOICES = ['I want my notebook', 'I just enjoyed the experience'];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (!/^MD-[A-Z2-9]{6}$/.test(data.id)) throw new Error('bad id');
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (data.action === 'create') create_(data);
      else if (data.action === 'choice') choose_(data);
      else throw new Error('bad action');
    } finally { lock.releaseLock(); }
    return reply_({ok: true});
  } catch (err) {
    console.error(err);
    return reply_({ok: false, error: String(err.message || err)});
  }
}

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function file_(b64, max, magic, type, name) {
  if (typeof b64 !== 'string' || b64.length > max || b64.indexOf(magic) !== 0) throw new Error('bad file: ' + name);
  return Utilities.newBlob(Utilities.base64Decode(b64), type, name);
}

function create_(d) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('r_' + d.id)) return;               // already received
  const day = 'count_' + Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyyMMdd');
  const count = Number(props.getProperty(day) || 0);
  if (count >= DAILY_LIMIT) throw new Error('daily limit reached');

  const cover = file_(d.cover, 1500000, '/9j/', 'image/jpeg', d.id + '-cover.jpg');
  const sheet = file_(d.sheet, 3000000, '/9j/', 'image/jpeg', d.id + '-all-pages.jpg');
  const pdf = file_(d.pdf, 20000000, 'JVBER', 'application/pdf', 'Minnie-Design-2027-' + d.id + '.pdf');

  const folders = DriveApp.getFoldersByName(FOLDER_NAME);
  const root = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);
  const folder = root.createFolder(d.id);                   // private to you

  const record = {
    name: String(d.name || '').replace(/[\r\n]+/g, ' ').slice(0, 40),
    color: String(d.color || '').slice(0, 30),
    photo: d.hasPhoto === true,
    cover: folder.createFile(cover).getId(),
    sheet: folder.createFile(sheet).getId(),
    pdf: folder.createFile(pdf).getId(),
    time: Date.now(),
    sent: false
  };
  props.setProperty('r_' + d.id, JSON.stringify(record));
  props.setProperty(day, String(count + 1));
}

function choose_(d) {
  if (CHOICES.indexOf(d.choice) < 0) throw new Error('bad choice');
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('r_' + d.id);
  if (!raw) throw new Error('unknown design');
  const r = JSON.parse(raw);
  if (r.choice === d.choice) return;
  const firstChoice = !r.choice;
  r.choice = d.choice;
  if (!r.sent) { send_(d.id, r); r.sent = true; }
  else if (firstChoice || d.choice === CHOICES[0]) {
    // email already went out: send a short update
    MailApp.sendEmail(ADMIN_EMAIL, 'Update: ' + r.name + ' chose "' + d.choice + '" (' + d.id + ')',
      'Design ' + d.id + ' by ' + r.name + ': ' + d.choice + '.');
  }
  props.setProperty('r_' + d.id, JSON.stringify(r));
}

function send_(id, r) {
  const pdfFile = DriveApp.getFileById(r.pdf);
  const cover = DriveApp.getFileById(r.cover).getBlob();
  const sheet = DriveApp.getFileById(r.sheet).getBlob();
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  const choice = r.choice || 'No button selected yet';
  const html =
    '<h2>New 2027 notebook design</h2>' +
    '<p><b>Design code:</b> ' + id + '<br><b>Name:</b> ' + esc(r.name) + '<br><b>Color:</b> ' + esc(r.color) +
    '<br><b>Photo uploaded:</b> ' + (r.photo ? 'Yes' : 'No') + '<br><b>Final button:</b> ' + choice + '</p>' +
    '<p><a href="' + pdfFile.getUrl() + '">Open the PDF in your Drive</a></p>' +
    '<h3>Front cover</h3><img src="cid:cover" width="300">' +
    '<h3>Complete notebook</h3><img src="cid:sheet" width="600">';
  const options = {htmlBody: html, inlineImages: {cover: cover, sheet: sheet}};
  if (pdfFile.getSize() < 18 * 1024 * 1024) options.attachments = [pdfFile.getBlob()];
  MailApp.sendEmail(ADMIN_EMAIL, 'Notebook ' + id + ' – ' + r.name + ' (' + choice + ')',
    'Name: ' + r.name + '\nColor: ' + r.color + '\nPhoto: ' + (r.photo ? 'Yes' : 'No') +
    '\nFinal button: ' + choice + '\nPDF: ' + pdfFile.getUrl(), options);
}

/** Emails designs whose visitor left without pressing a final button. Runs every 10 minutes. */
function sweep() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const all = props.getProperties();
    Object.keys(all).forEach(function (key) {
      if (key.indexOf('r_') !== 0) return;
      const r = JSON.parse(all[key]);
      const age = Date.now() - r.time;
      if (!r.sent && age > WAIT_MINUTES * 60000) {
        send_(key.slice(2), r);
        r.sent = true;
        props.setProperty(key, JSON.stringify(r));
      } else if (r.sent && age > 7 * 86400000) {
        props.deleteProperty(key);      // the files stay in Drive
      }
    });
  } finally { lock.releaseLock(); }
}

/** Run this once from the editor: grants permissions, starts the timer, sends a test email. */
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sweep').timeBased().everyMinutes(10).create();
  if (!DriveApp.getFoldersByName(FOLDER_NAME).hasNext()) DriveApp.createFolder(FOLDER_NAME);
  MailApp.sendEmail(ADMIN_EMAIL, 'Minnie Design notifications are ready', 'Setup worked.');
}

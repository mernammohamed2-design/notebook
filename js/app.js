(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const {COLORS} = Engine;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get() { try { return JSON.parse(localStorage.getItem('minnie2027')) || {}; } catch { return {}; } },
  save() { try { localStorage.setItem('minnie2027', JSON.stringify({name:state.name, color:state.color, photo:state.photo})); } catch {} }
};
const saved = store.get();
const state = {name:saved.name || '', color:saved.color ?? null, photo:saved.photo || null, book:null, assets:null, key:''};

// ─── screens ───
let current = 'welcome';
async function show(id) {
  if (id === current) return;
  const old = $('#'+current), next = $('#'+id);
  current = id;
  old.classList.remove('in'); await sleep(380); old.hidden = true;
  next.hidden = false; void next.offsetWidth; next.classList.add('in');
  window.scrollTo(0,0);
  document.body.dataset.screen = id;
  if (id === 'welcome' || id === 'thanks') FX.start(); else FX.stop();
}
$$('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

// ─── fireworks, stars and confetti ───
const FX = (() => {
  const c = $('#fx'), x = c.getContext('2d');
  const hues = ['#d4969c','#c99a3f','#9caf88','#a9cfe8','#b9a6d9','#f4b393','#7b1e3a'];
  let parts = [], confetti = [], raf = 0, last = 0, W = 0, H = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a,b) => a + Math.random()*(b-a), pick = () => hues[Math.random()*hues.length|0];
  function size() {
    const d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; c.width = W*d; c.height = H*d; x.setTransform(d,0,0,d,0,0);
  }
  addEventListener('resize', size); size();
  function burst(px, py) {
    const col = pick(), n = 46;
    for (let i = 0; i < n; i++) {
      const a = i/n*Math.PI*2, s = rand(1.2,3.6);
      parts.push({x:px, y:py, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:1, col});
    }
  }
  function frame(t) {
    x.clearRect(0,0,W,H);
    if (t - last > (current === 'thanks' ? 480 : 950)) { last = t; burst(rand(W*.08,W*.92), rand(H*.06,H*.45)); }
    parts = parts.filter(p => (p.life -= .012) > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += .022; p.vx *= .985; p.vy *= .985;
      x.globalAlpha = p.life; x.strokeStyle = p.col; x.lineWidth = 2.2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(p.x,p.y); x.lineTo(p.x-p.vx*3, p.y-p.vy*3); x.stroke();
    }
    x.globalAlpha = .85;
    for (const f of confetti) {
      f.y += f.v; f.a += f.s; if (f.y > H+10) { f.y = -10; f.x = rand(0,W); }
      x.save(); x.translate(f.x + Math.sin(f.a)*14, f.y); x.rotate(f.a);
      x.fillStyle = f.col; x.fillRect(-4,-2,8,4*Math.abs(Math.cos(f.a))+1); x.restore();
    }
    x.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (still || raf) return;
      confetti = Array.from({length: W < 600 ? 40 : 80}, () => ({x:rand(0,W), y:rand(-H,H), v:rand(.4,1.3), a:rand(0,6), s:rand(.01,.05), col:pick()}));
      raf = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; parts = []; x.clearRect(0,0,W,H); },
    burst
  };
})();
// floating doodles and stars
for (let i = 0; i < 22; i++) {
  const s = document.createElement('span');
  s.textContent = ['✦','✧','♡','✦'][i%4];
  s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*100}%;font-size:${10+Math.random()*18}px;animation-delay:${-Math.random()*8}s;animation-duration:${6+Math.random()*6}s`;
  $('#doodles').append(s);
}
FX.start();

// ─── name & photo ───
const nameInput = $('#name'), fileInput = $('#photo'), errBox = $('#photoError');
nameInput.value = state.name;
function showPhoto() {
  $('#photoPreview').hidden = !state.photo;
  $('#drop').hidden = !!state.photo;
  if (state.photo) $('#previewImg').src = state.photo;
}
showPhoto();
async function takeFile(file) {
  errBox.textContent = '';
  if (!file) return;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return errBox.textContent = 'Please choose a JPG, PNG or WEBP image.';
  if (file.size > 20e6) return errBox.textContent = 'That photo is over 20 MB. Please choose a smaller one.';
  const url = URL.createObjectURL(file);
  try {
    const img = await Engine.loadImg(url);
    const k = Math.min(1, 1400/Math.max(img.width,img.height));
    const c = Engine.canvas(Math.round(img.width*k), Math.round(img.height*k)), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
    state.photo = c.toDataURL('image/jpeg',.9); store.save(); showPhoto();
  } catch { errBox.textContent = 'We couldn’t open that image. Please try another one.'; }
  finally { URL.revokeObjectURL(url); fileInput.value = ''; }
}
fileInput.addEventListener('change', () => takeFile(fileInput.files[0]));
const drop = $('#drop');
['dragover','dragenter'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => takeFile(e.dataTransfer.files[0]));
$('#replacePhoto').onclick = () => fileInput.click();
$('#removePhoto').onclick = () => { state.photo = null; store.save(); showPhoto(); };
nameInput.addEventListener('input', () => { state.name = nameInput.value; store.save(); $('#nameError').textContent = ''; nameInput.removeAttribute('aria-invalid'); });
$('#personalForm').addEventListener('submit', e => {
  e.preventDefault();
  state.name = nameInput.value.trim();
  if (!state.name) {
    $('#nameError').textContent = 'Please tell us your name — it goes on your cover.';
    nameInput.setAttribute('aria-invalid','true'); nameInput.focus(); return;
  }
  store.save(); show('palette');
});

// ─── colour palette ───
const swatches = $('#swatches');
COLORS.forEach((c,i) => {
  const l = document.createElement('label');
  l.className = 'swatch';
  l.innerHTML = `<input type="radio" name="color" value="${i}"><span style="--c:${c.swatch}"></span><em>${c.name}</em>`;
  swatches.append(l);
});
function pickColor(i) {
  state.color = i; store.save();
  $('#create').disabled = false;
  document.documentElement.style.setProperty('--pick', COLORS[i].swatch);
}
swatches.addEventListener('change', e => pickColor(+e.target.value));
if (state.color !== null && COLORS[state.color]) { swatches.querySelectorAll('input')[state.color].checked = true; pickColor(state.color); }

// ─── build the notebook ───
async function build() {
  const color = COLORS[state.color], key = [state.name, state.color, state.photo?.length, state.photo?.slice(-60)].join('|');
  if (state.assets && state.key === key) return;
  state.assets?.urls.forEach(URL.revokeObjectURL);
  const bar = $('#progress'), unique = [...new Set(PAGES)], done = {};
  bar.style.width = '4%';
  for (let i = 0; i < unique.length; i++) {
    done[unique[i]] = await Engine.recolorPage('assets/pages/' + unique[i], color);
    bar.style.width = 5 + (i+1)/unique.length*70 + '%';
  }
  const coverCanvas = await Engine.drawCover({name:state.name, color, photo:state.photo});
  const cover = await Engine.toBlob(coverCanvas,.92), back = await Engine.solid(color.paper);
  bar.style.width = '85%';
  const all = [cover, ...PAGES.map(p => done[p]), back];
  const pdf = await Engine.makePdf(all, [[1748,2480], ...PAGES.map(() => [874,1240]), [437,620]]);
  const url = new Map();
  all.forEach(b => url.has(b) || url.set(b, URL.createObjectURL(b)));
  const id = 'MD-' + [...crypto.getRandomValues(new Uint8Array(6))].map(v => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('');
  state.assets = {id, pdf, cover:url.get(cover), coverBlob:cover, back:url.get(back), pages:PAGES.map(p => url.get(done[p])), all:all.map(b => url.get(b)), urls:[...url.values()]};
  state.key = key; state.score = null;
  bar.style.width = '100%';
}

$('#create').addEventListener('click', async () => {
  if (!state.name.trim()) return show('personal');
  const color = COLORS[state.color];
  $('#loadError').hidden = true;
  await show('loading');
  try {
    await Promise.all([build(), sleep(2600)]);
  } catch (err) {
    console.error(err);
    $('#loadError').hidden = false; return;
  }
  await show('preview');
  state.book?.destroy();
  state.book = new Book($('#stage'), {cover:state.assets.cover, back:state.assets.back, inner:color.paper, pages:state.assets.pages, onChange:updateControls});
  Mail.create();
});

function updateControls(book) {
  const n = book.leaves.length;
  $('#pageLabel').textContent = book.label();
  $('#prev').disabled = book.pos === 0;
  $('#next').disabled = book.pos === n;
  $('#openClose').textContent = book.pos === 0 ? 'Open notebook' : 'Close notebook';
  if (book.pos > 0) $('#done').hidden = false;
  $('#done').classList.toggle('pulse', book.pos >= n-1);
}
$('#prev').onclick = () => state.book.go(-1);
$('#next').onclick = () => state.book.go(1);
$('#openClose').onclick = () => state.book.pos === 0 ? state.book.go(1,900) : state.book.close();
$('#edit').onclick = () => show('personal');

// ─── rating ───
$('#done').addEventListener('click', async () => {
  await show('rating');
  const el = $('#score'), stars = $$('#stars i');
  $('#choices').classList.remove('in'); $('#taste').classList.remove('in');
  stars.forEach(s => s.classList.remove('on'));
  state.score ??= Math.random() < .5 ? 9 : 10;
  for (let i = 0; i < 24; i++) { el.textContent = 1 + Math.random()*10|0; await sleep(40 + i*i*.45); }
  for (let i = 0; i < state.score; i++) { el.textContent = i+1; stars[i].classList.add('on'); await sleep(90); }
  $('#taste').classList.add('in'); $('#choices').classList.add('in');
  FX.start(); FX.burst(innerWidth/2, innerHeight*.3); setTimeout(() => FX.burst(innerWidth*.25, innerHeight*.25), 250); setTimeout(() => FX.burst(innerWidth*.75, innerHeight*.28), 450);
});

// ─── final choices ───
$('#enjoyed').onclick = () => { Mail.choose('I just enjoyed the experience'); show('thanks'); };
$('#again').onclick = () => show('preview');

// ─── admin notification (the email itself is sent by the backend) ───
const Mail = (() => {
  const sent = new Map();   // design id -> upload promise
  const b64 = blob => new Promise((ok,no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  async function post(body, keepalive) {
    // text/plain keeps this a "simple" request, which Apps Script accepts
    const r = await fetch(CONFIG.BACKEND_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body), keepalive});
    const out = await r.json();
    if (!out.ok) throw new Error(out.error || 'backend error');
  }
  const retry = async fn => { try { return await fn(); } catch { await sleep(3000); return fn(); } };
  return {
    create() {
      const a = state.assets;
      if (!CONFIG.BACKEND_URL) return console.warn('BACKEND_URL is empty: no admin email will be sent.');
      if (sent.has(a.id)) return;
      const data = {action:'create', id:a.id, name:state.name.trim(), color:COLORS[state.color].name, hasPhoto:!!state.photo};
      const job = (async () => {
        const coverImg = await Engine.loadImg(a.cover), small = Engine.canvas(600,851);
        small.getContext('2d').drawImage(coverImg,0,0,600,851);
        data.cover = await b64(await Engine.toBlob(small,.85));
        data.sheet = await b64(await Engine.contactSheet(a.all));
        data.pdf = await b64(a.pdf);
        await retry(() => post(data));
      })();
      job.catch(e => { console.warn('Notification upload failed:', e.message); sent.delete(a.id); });
      sent.set(a.id, job);
    },
    choose(choice) {
      const id = state.assets.id;
      if (!CONFIG.BACKEND_URL) return;
      if (!sent.has(id)) this.create();
      sent.get(id)?.then(() => retry(() => post({action:'choice', id, choice}, true))).catch(e => console.warn('Choice not recorded:', e.message));
    }
  };
})();
})();

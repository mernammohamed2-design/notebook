// Recolouring, cover design, PDF writing
(() => {
// swatch = what the visitor picks · ink = readable print shade · paper = cover background
const COLORS = [
  ['Dusty Pink','#D9B3B6','#A87A80','#FFFFFF'],
  ['Burgundy','#9A6670','#80505A','#FFFFFF'],
  ['Baby Blue','#BCD0DE','#6E8B9F','#FFFFFF'],
  ['Navy Blue','#6B7691','#4E5872','#FFFFFF'],
  ['Lavender','#C3BAD4','#857B9C','#FFFFFF'],
  ['Sage Green','#B5C0A8','#758268','#FFFFFF'],
  ['Butter Yellow','#E8DCAE','#9A8A55','#FFFFFF'],
  ['Peach','#EBC6B0','#B0846C','#FFFFFF'],
  ['Chocolate Brown','#92786A','#715A4E','#FFFFFF'],
  ['Soft Beige','#D9CBB8','#958170','#FFFFFF'],
  ['Charcoal','#77736F','#55514E','#FFFFFF'],
  ['Rose','#D7A3AE','#A4707C','#FFFFFF'],
  ['Brick Rose','#B9807E','#95605F','#FFFFFF'],
  ['Soft Coral','#E2AFA2','#AF7869','#FFFFFF'],
  ['Mint','#BFD8CD','#6F9284','#FFFFFF'],
  ['Dusty Teal','#8FB0AD','#577C7A','#FFFFFF'],
  ['Olive','#AAAD88','#767953','#FFFFFF'],
  ['Mauve','#AD93A6','#826A7C','#FFFFFF'],
  ['Terracotta','#CA9A85','#9E6E5A','#FFFFFF'],
  ['Slate Grey','#A6ADB5','#6B737C','#FFFFFF'],
].map(([name,swatch,ink,paper]) => ({name,swatch,ink,paper}));

const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
const toBlob = (c,q=.9) => new Promise((ok,no) => c.toBlob(b => b ? ok(b) : no(new Error('image export failed')),'image/jpeg',q));
const loadImg = src => new Promise((ok,no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + src.slice(0,60))); i.src = src; });

// Swap only the warm brown pixels (and their pale tints) for the chosen ink.
function recolorPixels(d, ink) {
  const t = rgb(ink), hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const r=d[i], g=d[i+1], b=d[i+2], y=.299*r+.587*g+.114*b;
    if (r-b > 30 && y < 170) hist[y|0]++;
  }
  // typical brown ink lightness on this page
  let total = hist.reduce((a,b) => a+b, 0), acc = 0, ref = 100;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total*.5 && total) { ref = v; break; } }
  const span = 255 - ref;
  for (let i = 0; i < d.length; i += 4) {
    const r=d[i], g=d[i+1], b=d[i+2], y=.299*r+.587*g+.114*b, dark = 255-y;
    if (dark < 2.5) continue;
    const warm = r >= g-3 && g >= b-6 ? (r-b)/dark : 0;
    const w = Math.min(1, Math.max(0, (warm-.07)/.16));
    if (!w) continue;
    const k = dark/span;
    for (let c = 0; c < 3; c++) {
      const v = k <= 1 ? 255 - k*(255-t[c]) : t[c]*Math.max(0, 1-(k-1)*.7);
      d[i+c] = d[i+c] + w*(v - d[i+c]);
    }
  }
}

async function recolorPage(src, color) {
  const img = await loadImg(src), c = canvas(img.naturalWidth, img.naturalHeight);
  const x = c.getContext('2d', {willReadFrequently:true});
  x.drawImage(img,0,0);
  const data = x.getImageData(0,0,c.width,c.height);
  recolorPixels(data.data, color.ink);
  x.putImageData(data,0,0);
  return toBlob(c,.9);
}

// ─── cover ───
let art;
async function loadArt() {
  if (art) return art;
  const names = ['logo-mark','dream','clipboard','cup'];
  const imgs = await Promise.all(names.map(n => loadImg(`assets/art/${n}.png`)));
  await Promise.all(['600 40px Caveat','700 40px Caveat','600 40px Fredoka','600 40px "Baloo Bhaijaan 2"'].map(f => document.fonts.load(f, 'Aا').catch(()=>{})));
  return art = Object.fromEntries(names.map((n,i) => [n,imgs[i]]));
}

function stamp(x, img, color, left, top, width) {
  const h = width*img.height/img.width, c = canvas(img.width*3, img.height*3), o = c.getContext('2d');
  o.drawImage(img,0,0,c.width,c.height);
  o.globalCompositeOperation = 'source-in'; o.fillStyle = color; o.fillRect(0,0,c.width,c.height);
  x.drawImage(c,left,top,width,h);
}
function heart(x, cx, cy, s, color) {
  x.save(); x.translate(cx,cy); x.strokeStyle = color; x.lineWidth = Math.max(2.5,s*.12); x.lineJoin = x.lineCap = 'round';
  x.beginPath(); x.moveTo(0,s*.45);
  x.bezierCurveTo(-s*.9,-s*.1,-s*.45,-s*.75,0,-s*.25);
  x.bezierCurveTo(s*.45,-s*.75,s*.9,-s*.1,0,s*.45);
  x.stroke(); x.restore();
}
function spark(x, cx, cy, s, color) {
  x.fillStyle = color; x.beginPath(); x.moveTo(cx,cy-s);
  x.quadraticCurveTo(cx,cy,cx+s*.75,cy); x.quadraticCurveTo(cx,cy,cx,cy+s);
  x.quadraticCurveTo(cx,cy,cx-s*.75,cy); x.quadraticCurveTo(cx,cy,cx,cy-s); x.fill();
}
// stack of three books, lettered like the ones on the reference cover
function books(x, color, paper, left, top, w) {
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  ['Big Plans ♡','Good Vibes','New Dreams'].forEach((t,i) => {
    const h = w*.27, y = top + i*h*1.05, dx = [4,-3,0][i];
    x.fillStyle = color; x.beginPath(); x.roundRect(left+dx, y, w, h, 7); x.fill();
    x.fillStyle = paper; x.fillRect(left+dx+w*.07, y+3, 3, h-6);
    x.font = `600 ${w*.15}px Caveat`; x.fillText(t, left+dx+w/2+4, y+h/2+1, w*.8);
  });
  x.restore();
}
function fitText(x, text, cx, cy, maxW, size, font) {
  do { x.font = font.replace('#',size); size -= 2; } while (x.measureText(text).width > maxW && size > 18);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text,cx,cy,maxW);
}
function nameBlock(x, name, ink, cy) {
  x.fillStyle = ink;
  fitText(x, 'T H I S   N O T E B O O K   B E L O N G S   T O', 437, cy-66, 520, 20, '500 #px Fredoka');
  fitText(x, name, 437, cy, 660, 100, '700 #px Caveat, "Baloo Bhaijaan 2"');
  x.strokeStyle = ink; x.lineWidth = 5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(230,cy+72); x.bezierCurveTo(360,cy+52,520,cy+88,660,cy+56); x.stroke();
}

function frame(x, ink) {
  x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.roundRect(44,22,808,1196,26); x.stroke();
}
// white logo with a soft edge in the design colour, so it reads on the white cover
function badge(x, mark, ink) {
  const w = 285, h = w*mark.height/mark.width, L = 437-w/2, T = 46;
  for (let i = 0; i < 16; i++) { const a = i*Math.PI/8; stamp(x,mark,ink,L+Math.cos(a)*6,T+Math.sin(a)*6,w); }
  stamp(x,mark,'#FFFFFF',L,T,w);
}

// Coordinates are A5 at 874×1240, drawn at 2× for print quality.
async function drawCover({name, color, photo}) {
  const a = await loadArt(), c = canvas(1748,2480), x = c.getContext('2d');
  x.scale(2,2);
  name = (name||'').trim();
  if (!name && !photo) {
    x.fillStyle = '#fff'; x.fillRect(0,0,874,1240);
    x.fillStyle = '#4a2c20'; fitText(x,'MINNIE DESIGN',437,620,700,70,'600 #px Fredoka');
    return c;
  }
  const ink = color.ink;
  x.fillStyle = color.paper; x.fillRect(0,0,874,1240);
  frame(x,ink);
  x.fillStyle = ink;

  if (photo) {
    const img = await loadImg(photo);
    const L=272, T=380, W=430, H=480, R=W/2;
    const arch = (p) => { x.beginPath(); x.moveTo(L-p,T+H+p); x.lineTo(L-p,T+R); x.arc(L+R,T+R,R+p,Math.PI,0); x.lineTo(L+W+p,T+H+p); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(60,35,20,.22)'; x.shadowBlur = 40; x.shadowOffsetY = 20; arch(16); x.fillStyle = '#fffdf9'; x.fill(); x.restore();
    x.save(); arch(0); x.clip();
    const s = Math.max(W/img.width, H/img.height), sw = W/s, sh = H/s;
    x.drawImage(img, (img.width-sw)/2, (img.height-sh)*.25, sw, sh, L, T, W, H);
    x.restore();
    x.strokeStyle = ink; x.lineWidth = 4; arch(30); x.stroke();
    stamp(x,a.dream,ink,62,350,170);
    stamp(x,a.clipboard,ink,748,520,88);
    stamp(x,a.cup,ink,82,600,112);
    books(x,ink,color.paper,62,815,165);
    nameBlock(x,name,ink,970);
    [[215,290,20],[770,330,28],[790,940,22]].forEach(p => heart(x,p[0],p[1],p[2],ink));
    [[180,130,18],[700,170,14],[800,420,13],[775,740,12]].forEach(p => spark(x,p[0],p[1],p[2],ink));
  } else {
    stamp(x,a.dream,ink,62,360,235);
    stamp(x,a.clipboard,ink,686,360,130);
    x.save(); x.textAlign='center'; x.textBaseline='middle';
    x.font = '600 270px Fredoka'; x.fillStyle = ink; x.fillText('20',437,580);
    x.lineWidth = 7; x.strokeStyle = ink; x.strokeText('27',437,800);
    x.restore();
    stamp(x,a.cup,ink,62,715,125);
    books(x,ink,color.paper,636,765,180);
    nameBlock(x,name||'You',ink,975);
    [[215,620,26],[665,610,38]].forEach(p => heart(x,p[0],p[1],p[2],ink));
    [[170,130,18],[710,165,15],[570,450,20],[755,700,17]].forEach(p => spark(x,p[0],p[1],p[2],ink));
  }
  badge(x,a['logo-mark'],ink);
  return c;
}

async function solid(hex) {
  const c = canvas(437,620), x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0,0,437,620);
  return toBlob(c,.92);
}

// Minimal PDF: one full-bleed JPEG per A5 page. Identical images are stored once.
async function makePdf(blobs, sizes) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let len = 0, n = 2;
  const put = d => { if (typeof d === 'string') d = enc.encode(d); parts.push(d); len += d.byteLength ?? d.size; };
  const obj = (id, head, stream) => { offsets[id] = len; put(`${id} 0 obj\n${head}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
  put('%PDF-1.4\n');
  const ids = new Map(), kids = [], W = 419.53, H = 595.28;
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    if (!ids.has(b)) {
      const id = ++n; ids.set(b,id);
      obj(id, `<</Type/XObject/Subtype/Image/Width ${sizes[i][0]}/Height ${sizes[i][1]}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.size}>>`, b);
    }
    const content = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`, cid = ++n, pid = ++n;
    obj(cid, `<</Length ${content.length}>>`, content);
    obj(pid, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${ids.get(b)} 0 R>>>>/Contents ${cid} 0 R>>`);
    kids.push(`${pid} 0 R`);
  }
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${kids.length}/Kids[${kids.join(' ')}]>>`);
  const xref = len;
  put(`xref\n0 ${n+1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= n; i++) put(String(offsets[i]).padStart(10,'0') + ' 00000 n \n');
  put(`trailer\n<</Size ${n+1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, {type:'application/pdf'});
}

// Grid image of the whole notebook, for the admin email
async function contactSheet(urls) {
  const cols = 8, w = 150, h = 213, g = 10, rows = Math.ceil(urls.length/cols);
  const c = canvas(cols*(w+g)+g, rows*(h+g)+g), x = c.getContext('2d');
  x.fillStyle = '#e9e2dc'; x.fillRect(0,0,c.width,c.height);
  for (let i = 0; i < urls.length; i++) x.drawImage(await loadImg(urls[i]), g+(i%cols)*(w+g), g+Math.floor(i/cols)*(h+g), w, h);
  return toBlob(c,.82);
}

window.Engine = {COLORS, recolorPage, drawCover, solid, makePdf, contactSheet, loadImg, toBlob, canvas};
})();

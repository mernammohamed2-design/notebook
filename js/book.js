// Spiral notebook with 3D page turning (spread on wide screens, single page on phones)
(() => {
class Book {
  constructor(stage, {cover, back, inner, pages, onChange}) {
    Object.assign(this, {stage, cover, back, inner, pages, onChange});
    this.pos = 0; this.busy = false; this.abort = new AbortController();
    const on = (t,e,f) => t.addEventListener(e,f,{signal:this.abort.signal});
    on(window,'resize',() => { clearTimeout(this.rt); this.rt = setTimeout(() => this.layout(), 120); });
    on(stage,'pointerdown',e => this.down(e));
    on(stage,'pointermove',e => this.move(e));
    on(stage,'pointerup',e => this.up(e));
    on(stage,'pointercancel',e => this.up(e,true));
    on(window,'keydown',e => {
      if (!stage.offsetParent) return;
      if (e.key === 'ArrowRight') this.go(1);
      if (e.key === 'ArrowLeft') this.go(-1);
    });
    this.layout();
  }
  destroy() { this.abort.abort(); this.stage.innerHTML = ''; }

  layout() {
    const sw = this.stage.clientWidth, sh = this.stage.clientHeight;
    if (!sw) return;
    const spread = sw >= 760;
    const h = Math.min(sh - 44, (spread ? (sw-90)/2 : sw*.86) * 1.419), w = h/1.419;
    // which reading page we were on, so a rotate/resize keeps the place
    const page = this.leaves ? this.pageAt(this.pos) : -1;
    this.spread = spread; this.W = w; this.H = h;

    const P = this.pages, C = {img:this.cover, cls:'cover'}, B = {img:this.back, cls:'cover'};
    const inside = {color:this.inner, cls:'cover'}, pg = i => ({img:P[i], cls:'sheet'});
    const leaves = [{front:C, back:inside, hard:true}];
    if (spread) for (let i = 0; i < P.length; i += 2) leaves.push({front:pg(i), back:P[i+1] ? pg(i+1) : {cls:'sheet'}});
    else P.forEach((_,i) => leaves.push({front:pg(i), back:{cls:'sheet'}}));
    leaves.push({front:inside, back:B, hard:true});
    this.leaves = leaves;

    this.stage.innerHTML = `<div class="tilt"><div class="book${spread?' spread':' single'}" style="width:${w}px;height:${h}px">
      <div class="shadow"></div><div class="stack right"></div><div class="stack left"></div><div class="leaves"></div>
      <div class="spiral">${'<i></i>'.repeat(Math.max(14, Math.round(h/27)))}</div></div></div>`;
    this.el = this.stage.querySelector('.book');
    const holder = this.el.querySelector('.leaves');
    leaves.forEach(l => {
      const d = document.createElement('div'); d.className = 'leaf' + (l.hard ? ' hard' : '');
      for (const side of ['front','back']) {
        const f = document.createElement('div'), s = l[side];
        f.className = `face ${side} ${s.cls}`;
        if (s.color) f.style.background = s.color;
        if (s.img) { const i = new Image(); i.src = s.img; i.alt = ''; i.draggable = false; f.append(i); }
        f.append(document.createElement('b'));
        d.append(f);
      }
      holder.append(d); l.el = d;
    });
    this.pos = page < 0 ? Math.min(this.pos, leaves.length) : this.posFor(page);
    this.busy = false; this.drag = null;
    this.settle();
  }

  // index of the first interior page visible at a position (-1 front, 99 back)
  pageAt(pos) {
    if (pos <= 0) return -1;
    if (pos >= this.leaves.length) return 99;
    return this.spread ? Math.max(0, (pos-1)*2 - 1) : pos - 1;
  }
  posFor(page) {
    if (page < 0) return 0;
    if (page >= 99) return this.leaves.length;
    return this.spread ? 1 + Math.ceil(page/2) : page + 1;
  }

  angle(leaf, deg) {
    leaf.el.style.transform = `perspective(${this.W*5}px) rotateY(${deg}deg)`;
    const s = Math.sin(Math.abs(deg) * Math.PI/180);
    leaf.el.style.setProperty('--shade', (s*.34).toFixed(3));
    // phones: a turned page slides past the spiral and out of sight
    leaf.el.style.opacity = this.spread ? 1 : Math.min(1, Math.max(0, (178+deg)/55));
  }

  place(pos) {
    const n = this.leaves.length;
    let x = 0;
    // the element is one page wide and its left edge is the spine
    if (this.spread) x = pos === 0 ? 0 : pos === n ? this.W : this.W/2;
    else x = pos === n ? this.W : 0;
    this.el.style.setProperty('--x', x + 'px');
    this.el.classList.toggle('closed', pos === 0 || pos === n);
    this.el.classList.toggle('atback', pos === n);
    this.el.classList.toggle('open', pos > 0 && pos < n);
  }

  settle() {
    const n = this.leaves.length, p = this.pos;
    this.leaves.forEach((l,i) => {
      const turned = i < p;
      l.el.style.zIndex = turned ? i+1 : n-i;
      this.angle(l, turned ? -180 : 0);
      l.el.style.visibility = (i >= p-2 && i <= p+1) ? 'visible' : 'hidden';
      // on phones the finished back cover is the only turned leaf we keep in view
      if (!this.spread && p === n && i === n-1) l.el.style.opacity = 1;
    });
    this.place(p);
    const thick = k => Math.round(Math.min(1, k/n) * 11) + 'px';
    this.el.style.setProperty('--right', p === n ? '0px' : thick(n-p));
    this.el.style.setProperty('--left', p === 0 || !this.spread ? '0px' : thick(p));
    this.onChange?.(this);
  }

  label() {
    const n = this.leaves.length, p = this.pos, total = this.pages.length;
    if (p === 0) return 'Front cover';
    if (p === n) return 'Back cover';
    if (!this.spread) return p > total ? 'Inside back cover' : `Page ${p} of ${total}`;
    const a = (p-1)*2, b = a+1;
    if (p === 1) return `Page 1 of ${total}`;
    return b > total ? `Page ${a} of ${total}` : `Pages ${a}–${b} of ${total}`;
  }

  prep(dir) {
    const i = dir > 0 ? this.pos : this.pos - 1, l = this.leaves[i];
    if (!l) return null;
    [this.pos-2, this.pos-1, this.pos, this.pos+1].forEach(k => this.leaves[k] && (this.leaves[k].el.style.visibility = 'visible'));
    l.el.style.zIndex = 500; l.el.style.opacity = 1;
    return l;
  }

  animate(leaf, from, to, dur, done) {
    const t0 = performance.now();
    const step = now => {
      if (!leaf.el.isConnected) return;
      const k = Math.min(1, (now-t0)/dur), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k+2,3)/2;
      this.angle(leaf, from + (to-from)*e);
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }

  go(dir, dur = 750) {
    if (this.busy) return Promise.resolve(false);
    const l = this.prep(dir);
    if (!l) return Promise.resolve(false);
    this.busy = true;
    this.place(this.pos + dir);
    return new Promise(res => this.animate(l, dir > 0 ? 0 : -180, dir > 0 ? -180 : 0, dur, () => {
      this.pos += dir; this.busy = false; this.settle(); res(true);
    }));
  }

  async close() {
    if (this.busy || !this.pos) return;
    this.pos = 1; this.settle();   // drop the stack back, then swing the cover shut
    await this.go(-1, 800);
  }

  down(e) {
    if (this.busy || e.button > 0) return;
    this.drag = {x:e.clientX, dx:0, dir:0, t:performance.now()};
    try { this.stage.setPointerCapture(e.pointerId); } catch {}
  }
  move(e) {
    const d = this.drag; if (!d) return;
    d.dx = e.clientX - d.x;
    if (!d.dir && Math.abs(d.dx) > 8) {
      d.dir = d.dx < 0 ? 1 : -1;
      d.leaf = this.prep(d.dir);
    }
    if (!d.leaf) return;
    const k = Math.min(1, Math.max(0, -d.dir*d.dx / (this.W*1.3)));
    d.k = k;
    this.angle(d.leaf, d.dir > 0 ? -180*k : -180 + 180*k);
    if (!this.spread) d.leaf.el.style.opacity = Math.max(.15, d.leaf.el.style.opacity);
  }
  up(e, cancelled) {
    const d = this.drag; if (!d) return;
    this.drag = null;
    if (!d.dir) {
      if (cancelled) return;
      const r = this.el.querySelector('.leaves').getBoundingClientRect();
      const n = this.leaves.length;
      let dir;
      if (this.pos === 0) dir = 1;
      else if (this.pos === n) dir = -1;
      else dir = e.clientX < (this.spread ? r.left + r.width/2 : r.left + r.width*.3) ? -1 : 1;
      this.go(dir);
      return;
    }
    if (!d.leaf) return;
    const flick = performance.now() - d.t < 300 && Math.abs(d.dx) > 40;
    const commit = !cancelled && (d.k > .3 || flick);
    const now = d.dir > 0 ? -180*d.k : -180 + 180*d.k;
    const end = commit ? (d.dir > 0 ? -180 : 0) : (d.dir > 0 ? 0 : -180);
    this.busy = true;
    if (commit) this.place(this.pos + d.dir);
    this.animate(d.leaf, now, end, 420, () => { if (commit) this.pos += d.dir; this.busy = false; this.settle(); });
  }
}
window.Book = Book;
})();

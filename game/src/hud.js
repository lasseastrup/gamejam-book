// Everything drawn over the 3D scene: the button tiles, the pocket, speech
// bubbles, the carried item, the caption, the start screen and the menu.

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export class Hud {
  constructor(frame) {
    this.frame = frame;
    this.root = el('div', 'hud');
    frame.appendChild(this.root);
    this.tilesEl = el('div', 'tiles');
    this.pocketEl = el('div', 'pocket', '<div class="pocket-back"></div><div class="pocket-items"></div><div class="pocket-front"><span>pocket</span></div>');
    this.bubblesEl = el('div', 'bubbles');
    this.carryEl = el('div', 'carry');
    this.captionEl = el('div', 'caption');
    this.toastEl = el('div', 'toast');
    this.root.append(this.bubblesEl, this.captionEl, this.tilesEl, this.pocketEl, this.toastEl, this.carryEl);
    this.itemsEl = $('.pocket-items', this.pocketEl);
    this.tiles = [];
    this.items = [];
    this.selected = null;
    this.bubbles = new Set();
    this.onTile = () => {};
    this.onItem = () => {};
    this.mouse = { x: 0, y: 0 };
    frame.addEventListener('pointermove', e => {
      const r = frame.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top;
      if (this.selected) this.carryEl.style.transform = `translate(${this.mouse.x}px, ${this.mouse.y}px)`;
    });
    this.setPocketVisible(false);
  }

  // ---- the button
  // list: [{ id, text, kind: 'word' | 'mark' }]
  setTiles(list, { animate = true } = {}) {
    const keep = new Map(this.tiles.map(t => [t.id, t]));
    const next = [];
    for (const spec of list) {
      let t = keep.get(spec.id);
      if (t) { keep.delete(spec.id); if (t.text !== spec.text) this.setText(t.id, spec.text, false); }
      else t = this._makeTile(spec, animate);
      next.push(t);
    }
    for (const t of keep.values()) this._dropTile(t);
    this.tiles = next;
    for (const t of next) this.tilesEl.appendChild(t.el);
    this.tilesEl.classList.toggle('empty', !next.length);
  }
  _makeTile(spec, animate) {
    const e = el('button', 'tile ' + (spec.kind || 'word'));
    e.innerHTML = `<span class="face">${spec.text}</span>`;
    const t = { id: spec.id, text: spec.text, kind: spec.kind || 'word', el: e };
    e.addEventListener('click', ev => { ev.stopPropagation(); this.press(t.id); this.onTile(t.id, t); });
    e.addEventListener('pointerdown', ev => ev.stopPropagation());
    if (animate) { e.classList.add('enter'); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.remove('enter'))); }
    return t;
  }
  _dropTile(t) {
    t.el.classList.add('leave');
    setTimeout(() => t.el.remove(), 500);
  }
  tile(id) { return this.tiles.find(t => t.id === id); }
  tileIds() { return this.tiles.map(t => t.id); }
  setText(id, text, flip = true) {
    const t = this.tile(id);
    if (!t) return;
    t.text = text;
    if (!flip) { t.el.querySelector('.face').innerHTML = text; return; }
    t.el.classList.add('flip');
    setTimeout(() => { t.el.querySelector('.face').innerHTML = text; t.el.classList.remove('flip'); }, 180);
  }
  press(id) {
    const t = this.tile(id);
    if (!t) return;
    t.el.classList.remove('pressed'); void t.el.offsetWidth; t.el.classList.add('pressed');
  }
  wiggleTile(id) {
    const t = this.tile(id);
    if (!t) return;
    t.el.classList.remove('wiggle'); void t.el.offsetWidth; t.el.classList.add('wiggle');
  }
  setTilesVisible(v) { this.tilesEl.classList.toggle('hidden', !v); }

  // ---- the pocket
  setPocketVisible(v) { this.pocketEl.classList.toggle('hidden', !v); }
  // item: { id, label (html), kind }
  addItem(item, { from } = {}) {
    if (this.items.find(i => i.id === item.id)) return;
    this.setPocketVisible(true);
    const e = el('button', 'item ' + (item.kind || ''), `<span>${item.label}</span>`);
    item.el = e;
    e.addEventListener('click', ev => { ev.stopPropagation(); this.select(this.selected === item ? null : item); this.onItem(item); });
    e.addEventListener('pointerdown', ev => ev.stopPropagation());
    this.items.push(item);
    this.itemsEl.appendChild(e);
    e.classList.add('enter');
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.remove('enter')));
    this.pocketEl.classList.remove('bump'); void this.pocketEl.offsetWidth; this.pocketEl.classList.add('bump');
  }
  removeItem(id) {
    const i = this.items.findIndex(x => x.id === id);
    if (i < 0) return;
    const it = this.items[i];
    if (this.selected === it) this.select(null);
    it.el.remove();
    this.items.splice(i, 1);
    if (!this.items.length) this.setPocketVisible(false);
  }
  hasItem(id) { return !!this.items.find(i => i.id === id); }
  setItemLabel(id, label) {
    const it = this.items.find(i => i.id === id);
    if (!it) return;
    it.label = label;
    it.el.innerHTML = `<span>${label}</span>`;
    if (this.selected === it) this.carryEl.innerHTML = `<span>${label}</span>`;
  }
  clearItems() { for (const it of [...this.items]) this.removeItem(it.id); this.setPocketVisible(false); }
  select(item) {
    for (const i of this.items) i.el.classList.toggle('selected', i === item);
    this.selected = item;
    this.carryEl.innerHTML = item ? `<span>${item.label}</span>` : '';
    this.carryEl.className = 'carry' + (item ? ' on ' + (item.kind || '') : '');
    this.carryEl.style.transform = `translate(${this.mouse.x}px, ${this.mouse.y}px)`;
    this.frame.classList.toggle('carrying', !!item);
  }
  wiggleItem(id) {
    const it = this.items.find(i => i.id === id);
    if (!it) return;
    it.el.classList.remove('wiggle'); void it.el.offsetWidth; it.el.classList.add('wiggle');
  }

  // ---- speech bubbles, pinned to a point in the scene
  // where(): returns { x, y } in frame pixels, or null to hide
  bubble(html, where, { cls = '', dur = 0 } = {}) {
    const e = el('div', 'bubble ' + cls, `<span>${html}</span>`);
    this.bubblesEl.appendChild(e);
    const b = { e, where, remove: () => { e.classList.add('out'); this.bubbles.delete(b); setTimeout(() => e.remove(), 300); } };
    this.bubbles.add(b);
    this._place(b);
    requestAnimationFrame(() => e.classList.add('in'));
    if (dur) setTimeout(b.remove, dur * 1000);
    return b;
  }
  _place(b) {
    const p = b.where();
    if (!p) { b.e.style.opacity = 0; return; }
    b.e.style.opacity = '';
    b.e.style.left = p.x + 'px';
    b.e.style.top = p.y + 'px';
  }
  update() { for (const b of this.bubbles) this._place(b); }
  clearBubbles() { for (const b of [...this.bubbles]) b.remove(); }

  toast(text, dur = 2.5) {
    this.toastEl.innerHTML = text;
    this.toastEl.classList.add('on');
    clearTimeout(this._toast);
    this._toast = setTimeout(() => this.toastEl.classList.remove('on'), dur * 1000);
  }

  // ---- start screen
  startScreen({ title, sub, button, note }) {
    const s = el('div', 'start', `<div class="start-card"><h1>${title}</h1><p class="sub">${sub}</p><button class="go">${button}</button><p class="note">${note}</p></div>`);
    this.root.appendChild(s);
    return new Promise(resolve => {
      $('.go', s).addEventListener('click', ev => {
        ev.stopPropagation();
        s.classList.add('out');
        setTimeout(() => s.remove(), 900);
        resolve();
      });
    });
  }

  // ---- menu: chapters, sound
  menu({ chapters, current, onJump, onMute, muted }) {
    const btn = el('button', 'menu-btn', '<span></span><span></span><span></span>');
    const panel = el('div', 'menu-panel');
    const list = chapters.map((c, i) => `<button class="ch ${c.kind || ''}" data-i="${i}">${c.title}</button>`).join('');
    panel.innerHTML = `<h3>Chapters</h3><div class="ch-list">${list}</div><label class="mute"><input type="checkbox" ${muted ? 'checked' : ''}> Mute</label>` +
      `<p class="credits">Early version. Placeholder voices made with Piper: “Cori” (LibriVox recordings, public domain), VCTK (University of Edinburgh, CC BY 4.0) and Northern English Male (OpenSLR 83, CC BY-SA 4.0). Wood texture: Poly Haven (CC0). Type: Fraunces, Nunito Sans and Caveat (SIL OFL). 3D: three.js (MIT). Sound effects are made in the browser.</p>`;
    this.root.append(btn, panel);
    btn.addEventListener('click', ev => { ev.stopPropagation(); panel.classList.toggle('open'); this.markChapter(current()); });
    panel.addEventListener('click', ev => ev.stopPropagation());
    panel.addEventListener('pointerdown', ev => ev.stopPropagation());
    btn.addEventListener('pointerdown', ev => ev.stopPropagation());
    panel.querySelectorAll('.ch').forEach(b => b.addEventListener('click', () => { panel.classList.remove('open'); onJump(+b.dataset.i); }));
    $('input', panel).addEventListener('change', e => onMute(e.target.checked));
    this.menuPanel = panel;
  }
  markChapter(i) { this.menuPanel?.querySelectorAll('.ch').forEach(b => b.classList.toggle('now', +b.dataset.i === i)); }
}

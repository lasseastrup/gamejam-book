// The words float above the book, never on it: one or two lines at a time.
// A line rises into place in pencil and inks in word by word as it is said.
// When the next line comes, the stack scrolls up together: the older line
// dims and shrinks a little, and the oldest drifts up out of the band,
// fading and blurring as it goes, so lines never cross or overlap. Lines
// that are done fade away where they are, and anything new waits until
// they have gone. Characters' lines come in their own colour.

const MAX_ROWS = 2;
const FADE_MS = 520;   // a line fading out: keep in step with .ln.leave in style.css
const GONE_MS = 950;   // when a line that has left is taken off the page
const CROSS_MS = 330;  // a new line waits this long if an old one leaves from below it
const LINGER = { narr: 2.6, talk: 1.8, title: 99, prompt: 99, words: 99, charge: 99 };

// Light tints of each character's colour, for their lines.
export const VOICE_TINT = {
  narrator: '#F6EEDA', kid: '#A9C8EA', you: '#A9C8EA', you_teen: '#A9C8EA', you_old: '#B9CFE6',
  mum: '#F2B7A2', dad: '#BFD7AE', dad_old: '#BFD7AE', moon: '#F4E3A2', fox: '#F1B07E',
  friend: '#F0C9A4', friends: '#F0C9A4', person: '#F5D58A', staff: '#D8D2C8', uncle_a: '#CDBFE0', uncle_b: '#E6CFAE',
  midwife: '#A9D3CB', your_kid: '#93D2C9', your_kid_grown: '#93D2C9', grandkid: '#CDB3E2',
};

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const trimEnd = s => s.replace(/[.,;:!?…—–-]+$/, '');

export class Lines {
  constructor(el) {
    this.el = el;
    this.rows = [];          // on show, oldest first
    this.cues = new Map();   // cue id -> { cue, opts, rows: Map(line -> row) }
    this.pinned = null;
    this.time = 0;
    this.idle = 0;           // seconds since the newest line finished
    this.active = new Set(); // cues being said right now: nothing fades meanwhile
    this.going = new Set();  // lines on their way out
    this.seq = 0;            // every line gets the next number, so the stack keeps its order
    this.fadeUntil = 0;      // (ms) until then a line is fading where a new one would appear
    this.raf = 0;            // the layout is worked out once a frame, after all of the frame's changes
  }

  // ---------------------------------------------------------------- rows
  _row(kind, { key, speaker, cls = '', tint } = {}) {
    const r = { kind, key, el: el('div', `ln ${kind} ${cls}`.trim()), words: [], speaker };
    const c = tint || VOICE_TINT[speaker] || VOICE_TINT.narrator;
    r.el.style.setProperty('--c', c);
    const top = this.pinned ? 1 : 0, room = MAX_ROWS - top;
    r.el.style.setProperty('--slot', top + Math.min(this.rows.filter(x => x !== this.pinned).length, room - 1));
    r.el.classList.add('enter');
    this.el.appendChild(r.el);
    return r;
  }
  _word(r, text, style = '', cls = '') {
    if (r.words.length) r.el.appendChild(document.createTextNode(' '));
    const s = el('span', `w${style ? ' s-' + style : ''}${cls ? ' ' + cls : ''}`, text);
    r.el.appendChild(s);
    r.words.push(s);
    return s;
  }
  // Show a new row at the bottom. The rows above scroll up one place, and
  // the oldest scrolls up out of the band, unless a row is pinned at the top:
  // then the one under it fades where it is, and the new one waits for it.
  _push(r) {
    r.seq = ++this.seq;
    r.fresh = true;
    this.rows.push(r);
    const room = this.pinned ? MAX_ROWS - 1 : MAX_ROWS;
    const live = this.rows.filter(x => x !== this.pinned);
    while (live.length > room) this._drop(live.shift(), { scroll: !this.pinned });
    this._schedule();
    this.idle = 0;
    return r;
  }
  // A row leaves: scrolling up and out with the stack (scroll), or fading
  // where it is, after delay ms. A row that never got shown just goes.
  _drop(r, { scroll = false, delay = 0 } = {}) {
    const i = this.rows.indexOf(r);
    if (i >= 0) this.rows.splice(i, 1);
    if (this.pinned === r) this.pinned = null;
    if (r.shown == null) { r.el.remove(); return; }
    r.scroll = scroll;
    r.el.style.transitionDelay = delay ? `${delay}ms` : '';
    r.el.classList.remove('enter', 'past');
    r.el.classList.add('leave');
    if (!scroll) {
      r.el.classList.add('fade');
      this.fadeUntil = Math.max(this.fadeUntil, performance.now() + delay + FADE_MS);
    }
    this.going.add(r);
    setTimeout(() => { r.el.remove(); this.going.delete(r); }, delay + GONE_MS);
  }
  _schedule() {
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this._layout(); });
  }
  _slot(r, n) { r.el.style.setProperty('--slot', n); r.shown = n; }
  // Put every row in its place: called once a frame, after all of the
  // frame's changes, so rows always move from where they were last seen.
  _layout() {
    const now = performance.now();
    const live = this.rows.filter(x => x !== this.pinned);
    const top = this.pinned ? 1 : 0;
    const slots = new Map();
    if (this.pinned) slots.set(this.pinned, 0);
    live.forEach((r, i) => slots.set(r, top + i));
    const fresh = [...slots.keys()].filter(r => r.fresh);
    const freshTop = Math.min(Infinity, ...fresh.map(r => slots.get(r)));
    // a new row waits for rows fading where it will be, and for any row that
    // leaves from below it (so they never cross)
    let wait = this.fadeUntil - now - 80;
    const anchor = this.pinned || live[0];
    for (const g of this.going) {
      if (!g.scroll) continue;
      if (!g.left && g.shown >= freshTop) wait = Math.max(wait, CROSS_MS);
      g.left = true;
      if (anchor) this._slot(g, Math.max(-3, Math.min(-1, g.seq - anchor.seq)));
    }
    for (const [r, n] of slots) {
      this._slot(r, n);
      r.el.classList.toggle('past', r !== this.pinned && live.indexOf(r) < live.length - 1);
    }
    for (const r of fresh) {
      r.fresh = false;
      this._fit(r);
      if (wait > 0) {
        r.el.style.transitionDelay = `${Math.round(wait)}ms`;
        setTimeout(() => { if (!r.el.classList.contains('leave')) r.el.style.transitionDelay = ''; }, wait + 900);
      }
      requestAnimationFrame(() => r.el.classList.remove('enter'));
    }
  }
  // Long lines get smaller rather than wrapping, so the band never grows.
  _fit(r) {
    r.el.style.fontSize = '';
    const w = this.el.clientWidth;
    if (!w) return;
    const need = r.el.scrollWidth;
    if (need > w) {
      const base = parseFloat(getComputedStyle(r.el).fontSize);
      r.el.style.fontSize = Math.max(base * 0.6, base * w / need * 0.98) + 'px';
    }
  }
  refit() { for (const r of this.rows) this._fit(r); }

  // ---------------------------------------------------------------- spoken cues
  // A cue starts: its first line appears in pencil. opts: { kind, speaker, cls, keep, trimEnd, morph }
  begin(id, cue, opts = {}) {
    const c = { cue, opts, rows: new Map() };
    this.cues.set(id, c);
    this.active.add(id);
    this._lineRow(id, 0);
    return c;
  }
  _lineRow(id, l) {
    const c = this.cues.get(id);
    if (!c) return null;
    if (c.rows.has(l)) return c.rows.get(l);
    const line = c.cue.lines[l];
    if (!line) return null;
    const kind = c.opts.kind || 'narr';
    const r = this._row(kind, { key: `${id}|${l}`, speaker: c.opts.speaker || c.cue.speaker, cls: c.opts.cls });
    const last = l === c.cue.lines.length - 1;
    const morph = c.opts.morph?.[l];
    line.words.forEach(([text, style], i) => {
      let t = text;
      if (c.opts.trimEnd && last && i === line.words.length - 1) t = trimEnd(t);
      const s = this._word(r, morph?.[i] ?? t, style);
      if (morph?.[i] != null) { s.dataset.real = t; s.classList.add('morph'); }
    });
    if (kind === 'talk') { r.el.insertBefore(el('span', 'q', '“'), r.el.firstChild); r.el.appendChild(el('span', 'q', '”')); }
    c.rows.set(l, r);
    return this._push(r);
  }
  ink(id, l, w) {
    const r = this._lineRow(id, l);
    const s = r?.words[w];
    if (!s || s.classList.contains('ink')) return;
    s.classList.add('ink');
    if (s.dataset.real != null) {
      // a word that was something else a moment ago flips into what is said
      s.classList.add('flip');
      setTimeout(() => { s.textContent = s.dataset.real; s.classList.remove('flip'); this._fit(r); }, 220);
    }
  }
  // The cue has been said. Its rows stay a while, then fade, unless kept.
  done(id) {
    const c = this.cues.get(id);
    this.active.delete(id);
    if (!c) return;
    this.idle = 0;
    this.lingerFor = c.opts.keep ? Infinity : (LINGER[c.opts.kind || 'narr'] ?? 2);
    if (c.opts.pinLast) this.pin(c.rows.get(c.cue.lines.length - 1));
  }
  // The last row of a cue, for adding to it.
  lastRow(id) { const c = this.cues.get(id); return c ? c.rows.get(c.cue.lines.length - 1) : null; }

  // ---------------------------------------------------------------- other kinds of rows
  // Unspoken lines: an act's title, a held phrase. Each item: string or { text, cls }.
  // The first row is the small heading ("ACT I"), unless head is false.
  title(items, { kind = 'title', keep = true, head = true } = {}) {
    const rows = items.map((it, i) => {
      const { text, cls = '' } = typeof it === 'string' ? { text: it } : it;
      const r = this._row(kind, { cls: `${head && i === 0 ? 'head ' : ''}${cls}`.trim() });
      for (const w of text.split(' ')) this._word(r, w, '', 'ink');
      return this._push(r);
    });
    this.lingerFor = keep ? Infinity : LINGER.narr;
    return rows;
  }
  // A line with gaps, waiting for things to be found: blanks are word indices.
  prompt(id, cue, l, blanks) {
    const line = cue.lines[l];
    const r = this._row('prompt', { key: `prompt|${id}|${l}` });
    line.words.forEach(([text, style], i) => {
      const m = text.match(/^(.*?)([.,;:!?—]*)$/);
      const s = this._word(r, blanks.includes(i) ? m[1] : text, style, blanks.includes(i) ? 'blank' : '');
      if (blanks.includes(i) && m[2]) r.el.appendChild(document.createTextNode(m[2]));
    });
    this.lingerFor = Infinity;
    this._push(r);
    return { row: r, fill: i => { const s = r.words[i]; s.classList.remove('blank'); s.classList.add('filled'); this.idle = 0; } };
  }
  // Big words standing in a row (the phrase being put together).
  words(list, { cls = '' } = {}) {
    const r = this._row('words', { cls });
    for (const w of list) this._word(r, w, '', 'ink');
    this.lingerFor = Infinity;
    return this._push(r);
  }
  // A phrase that grows as you hold on: lower case in pencil, capitals as it fills.
  charge(list, { speaker = 'kid' } = {}) {
    const r = this._row('charge', { speaker });
    for (const w of list) this._word(r, w.toLowerCase());
    this.lingerFor = Infinity;
    this._push(r);
    const set = n => r.words.forEach((s, i) => {
      const up = i < n;
      s.textContent = up ? list[i].toUpperCase() : list[i].toLowerCase();
      s.classList.toggle('ink', up);
    });
    return { row: r, set, pulse: () => { r.el.classList.remove('pulse'); void r.el.offsetWidth; r.el.classList.add('pulse'); } };
  }

  // A word (or a mark) flies up out of the book and lands in a row, at its start or end.
  // from: { x, y } in frame pixels. It homes in on its place every frame, so it
  // lands right even while the row is still gliding. Resolves when it has landed.
  fly(row, text, from, { at = 'end', cls = '', dur = 0.9 } = {}) {
    const s = el('span', `w ink landing ${cls}`.trim(), text);
    if (at === 'start') { row.el.insertBefore(document.createTextNode(' '), row.el.firstChild); row.el.insertBefore(s, row.el.firstChild); row.words.unshift(s); }
    else { if (!cls.includes('mark')) row.el.appendChild(document.createTextNode(' ')); row.el.appendChild(s); row.words.push(s); }
    this._fit(row);
    const host = this.el.parentElement;
    const f = el('span', `flyer ${row.kind} ${cls}`.trim(), text);
    f.style.setProperty('--c', row.el.style.getPropertyValue('--c'));
    f.style.fontSize = getComputedStyle(s).fontSize;
    f.style.left = '0px'; f.style.top = '0px';
    // a word starts small and faint; a mark starts as big as the pop-up it was, and shrinks into place
    const mark = cls.includes('mark');
    const k0 = mark ? 3.4 : 0.5;
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const place = (t) => {
      const hb = host.getBoundingClientRect(), tb = s.getBoundingClientRect();
      const tx = tb.left - hb.left + tb.width / 2, ty = tb.top - hb.top + tb.height / 2;
      const k1 = s.offsetWidth ? tb.width / s.offsetWidth : 1;   // the row may be scaled
      const e = ease(t);
      f.style.transform = `translate(${from.x + (tx - from.x) * e}px, ${from.y + (ty - from.y) * e}px) translate(-50%, -50%) scale(${k0 + (k1 - k0) * e})`;
      f.style.opacity = mark ? '1' : String(Math.min(1, t / 0.28));
    };
    place(0);
    host.appendChild(f);
    this.idle = 0;
    return new Promise(resolve => {
      const t0 = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / (dur * 1000));
        place(t);
        if (t < 1) requestAnimationFrame(step);
        else { s.classList.remove('landing'); f.remove(); resolve(); }
      };
      requestAnimationFrame(step);
    });
  }
  // Turn one word of a row into another, with a little flip. warm: tint it.
  swap(row, i, text, warm = false) {
    const s = row?.words[i];
    if (!s) return;
    s.classList.add('flip');
    setTimeout(() => { s.textContent = text; s.classList.toggle('warm', warm); s.classList.remove('flip'); this._fit(row); }, 220);
    this.idle = 0;
  }
  // Add a mark to the end of a row, with a little pop.
  append(row, text, cls = 'mark') {
    if (!row) return;
    const s = el('span', `w ink ${cls} pop`, text);
    row.el.appendChild(s);
    row.words.push(s);
    this.idle = 0;
  }

  // Keep a row at the top. Rows above it scroll out, so nothing crosses it.
  pin(row) {
    if (!row) return;
    this.pinned = row;
    for (const r of this.rows.filter(x => x !== row && x.seq < row.seq)) this._drop(r, { scroll: true });
    this._schedule();
  }
  unpin() { this.pinned = null; this._schedule(); }

  // Fade everything out where it is, top row first (or all but the pinned row).
  clear({ keepPinned = false } = {}) {
    const gone = this.rows.filter(r => !(keepPinned && r === this.pinned));
    gone.forEach((r, i) => this._drop(r, { delay: i * 90 }));
    this._schedule();
    this.lingerFor = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.active.size || !this.rows.length) return;
    this.idle += dt;
    if (this.idle > (this.lingerFor ?? 2)) this.clear({ keepPinned: true });
  }
}

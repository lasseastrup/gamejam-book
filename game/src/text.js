// The words float above the book, never on it: one or two lines at a time.
// A line waits in pencil and inks in word by word as it is said, then moves up
// and dims when the next line comes; a third line pushes the oldest away.
// Characters' lines come in their own colour; the one speaking wobbles.

const MAX_ROWS = 2;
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
  }

  // ---------------------------------------------------------------- rows
  _row(kind, { key, speaker, cls = '', tint } = {}) {
    const r = { kind, key, el: el('div', `ln ${kind} ${cls}`.trim()), words: [], speaker };
    const c = tint || VOICE_TINT[speaker] || VOICE_TINT.narrator;
    r.el.style.setProperty('--c', c);
    r.el.style.setProperty('--slot', 1);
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
  // Show a new row at the bottom; older rows move up, and the oldest goes.
  _push(r) {
    this.rows.push(r);
    const room = this.pinned ? MAX_ROWS - 1 : MAX_ROWS;
    const live = this.rows.filter(x => x !== this.pinned);
    while (live.length > room) this._drop(live.shift());
    this._fit(r);
    this._layout();
    requestAnimationFrame(() => requestAnimationFrame(() => r.el.classList.remove('enter')));
    this.idle = 0;
    return r;
  }
  _drop(r) {
    const i = this.rows.indexOf(r);
    if (i >= 0) this.rows.splice(i, 1);
    if (this.pinned === r) this.pinned = null;
    r.el.classList.add('leave');
    setTimeout(() => r.el.remove(), 700);
  }
  _layout() {
    const live = this.rows.filter(x => x !== this.pinned);
    let slot = 0;
    if (this.pinned) { this.pinned.el.style.setProperty('--slot', 0); this.pinned.el.classList.remove('past'); slot = 1; }
    live.forEach((r, i) => {
      r.el.style.setProperty('--slot', slot + i);
      r.el.classList.toggle('past', i < live.length - 1);
    });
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
  // from: { x, y } in frame pixels. Resolves when it has landed.
  fly(row, text, from, { at = 'end', cls = '', dur = 0.9 } = {}) {
    const s = el('span', `w ink landing ${cls}`.trim(), text);
    if (at === 'start') { row.el.insertBefore(document.createTextNode(' '), row.el.firstChild); row.el.insertBefore(s, row.el.firstChild); row.words.unshift(s); }
    else { if (!cls.includes('mark')) row.el.appendChild(document.createTextNode(' ')); row.el.appendChild(s); row.words.push(s); }
    this._fit(row);
    const host = this.el.parentElement;
    const hb = host.getBoundingClientRect(), tb = s.getBoundingClientRect();
    const f = el('span', `flyer ${row.kind} ${cls}`.trim(), text);
    f.style.setProperty('--c', row.el.style.getPropertyValue('--c'));
    const cs = getComputedStyle(s);
    f.style.fontSize = cs.fontSize;
    f.style.lineHeight = tb.height + 'px';
    f.style.left = (tb.left - hb.left) + 'px';
    f.style.top = (tb.top - hb.top) + 'px';
    const dx = from.x - (tb.left - hb.left + tb.width / 2), dy = from.y - (tb.top - hb.top + tb.height / 2);
    // a word starts small and faint; a mark starts as big as the pop-up it was, and shrinks into place
    const mark = cls.includes('mark');
    f.style.transform = `translate(${dx}px, ${dy}px) scale(${mark ? 3.4 : 0.5})`;
    f.style.opacity = mark ? '1' : '0';
    host.appendChild(f);
    this.idle = 0;
    return new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        f.style.transition = `transform ${dur}s cubic-bezier(.3,.1,.25,1), opacity .25s`;
        f.style.transform = 'translate(0, 0) scale(1)';
        f.style.opacity = '1';
      }));
      setTimeout(() => { s.classList.remove('landing'); f.remove(); resolve(); }, dur * 1000 + 40);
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

  pin(row) { if (!row) return; this.pinned = row; this._layout(); }
  unpin() { this.pinned = null; this._layout(); }

  // Fade everything out (or everything but the pinned row).
  clear({ keepPinned = false } = {}) {
    for (const r of [...this.rows]) if (!(keepPinned && r === this.pinned)) this._drop(r);
    this._layout();
    this.lingerFor = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.active.size || !this.rows.length) return;
    this.idle += dt;
    if (this.idle > (this.lingerFor ?? 2)) this.clear({ keepPinned: true });
  }
}

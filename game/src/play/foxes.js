// The fox on page four gets out. One of him hides on every page, fourteen in all. Tap one and he jumps. Found once, he is
// found for good: a gold star on the cover for each, and on the last page all the ones you found are waiting in the wood.
export const PAGES = [1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 14, 15, 17, 18];       // the spreads they hide on

export class Foxes {
  constructor(st, store) { this.st = st; this.store = store; this.got = new Set((store?.get('foxes') ?? []).filter(i => PAGES.includes(i))); this.seen = null; }
  has(i) { return this.got.has(i); }
  get n() { return this.got.size; }
  get all() { return this.n === PAGES.length; }
  // quiet: he has just jumped by himself, so he has made his noise already
  find(i, { quiet = false } = {}) {
    const st = this.st, fresh = PAGES.includes(i) && !this.got.has(i); if (!quiet) st.sfx('fox'); if (!fresh) return false;
    this.got.add(i); this.store?.set('foxes', [...this.got]); [[74, 0.10], [78, 0.20], [81, 0.30], [86, 0.44]].forEach(([m, w]) => st.wait(w).then(() => st.score?.box?.(m, 0.34, { wet: 0.8 }))); this.seen?.(i); return true;
  }
}
// his face, for the edges of the screen
export const face = on => `<svg class="fox${on ? ' on' : ''}" viewBox="-78 -222 156 152" aria-hidden="true"><path d="M-70-150-66-214-26-176H26L66-214 70-150 30-96 0-78-30-96Z"/><path class="v" d="M-66-150-30-139 0-112 30-139 66-150 29-99 0-82-29-99Z"/><circle class="n" cy="-90" r="11"/></svg>`;

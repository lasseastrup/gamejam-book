// Everything drawn over the 3D scene: the words floating above the book,
// the start screen and the menu. Nothing sits on top of the book itself.

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export class Hud {
  constructor(frame) {
    this.frame = frame;
    this.root = el('div', 'hud');
    frame.appendChild(this.root);
    this.veilEl = el('div', 'veil');
    this.linesEl = el('div', 'lines');
    this.toastEl = el('div', 'toast');
    this.root.append(this.veilEl, this.linesEl, this.toastEl);
  }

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
      `<p class="credits">Early version. Voices: the narrator of the cover and Act I, and mum, by ElevenLabs. The other voices are placeholders made with Piper: “Cori” (LibriVox recordings, public domain), VCTK (University of Edinburgh, CC BY 4.0) and Northern English Male (OpenSLR 83, CC BY-SA 4.0). Wood texture and room HDRI (“Kiara Interior”, warm-graded): Poly Haven (CC0). Type: Fraunces, Nunito Sans, Caveat and Dancing Script (SIL OFL). 3D: three.js (MIT). Sound effects are made in the browser.</p>`;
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

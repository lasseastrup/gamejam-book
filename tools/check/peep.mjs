// What a reader can see through a page while it goes over. Plays a page by itself until it is turned, lays the turning leaf at many angles, and
// takes two pictures of each: as it is, and without the spread that is behind the leaf (its shadows stay). Where the leaf covers it, they have to be the same.
// node tools/check/peep.mjs [page …]   (a name: p4, act2, first; or its number. Needs a web server for game/ : BASE=http://127.0.0.1:8765/). OUT = a folder for pictures of what shows
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PAGES, nr } from '../../game/src/play/pages.js';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', OUT = process.env.OUT, W = +(process.env.W ?? 800), H = +(process.env.H ?? 450); if (OUT) mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), list = (process.argv.length > 2 ? process.argv.slice(2) : PAGES.slice(0, -1)).map(x => isNaN(x) ? nr(x) : +x); let bad = 0;
for (const k of list) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 600)));
  await p.addInitScript(() => { localStorage.setItem('omt.foxes', JSON.stringify(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p13', 'p14'])); });
  await p.goto(`${base}index.html?sim&auto&q=${process.env.Q ?? 0}&p=${k}`); await p.waitForFunction('window.ready', null, { timeout: 90000, polling: 200 });
  const r = await p.evaluate(async ([k, pic, setup]) => {
    const T = await import('three'), st = game, bk = st.book, gfx = st.gfx, gl = gfx.r.getContext(), rest = n => new Promise(r => setTimeout(r, n)); if (setup) (0, eval)(setup); await Promise.all(st.need(k)?.ready ?? []); let n = 0;
    while (bk.at < k + 0.002 && st.t < 400) { st.tick(1 / 30); if (++n % 6 === 0) await rest(0); } if (bk.at < k + 0.002) return { t: st.t, never: true };
    await Promise.all(st.need(k + 1)?.ready ?? []); await rest(50); for (const x of st.hands.grabs) { x.goal = null; x.held = false; } const at0 = bk.at, v = new T.Vector3(), cw = gl.drawingBufferWidth, ch = gl.drawingBufferHeight, out = [];
    const shoot = () => { st.draw(0); st.draw(0); /* the light between papers comes from the picture before: let it settle */ const a = new Uint8Array(cw * ch * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
    for (const q of [0.0045, 0.008, 0.015, 0.03, 0.06, 0.1, 0.16, 0.24, 0.32, 0.4, 0.6, 0.68, 0.76, 0.83, 0.88, 0.92, 0.95, 0.97, 0.982, 0.99, 0.9955]) {
      const step = () => { bk.set(k + q); for (const i of [k, k + 1]) { const S = st.sets[i]; if (S && S.j.g.visible) { S.step(1 / 60, st.ts); S.tick?.(1 / 60, st.ts); } } gfx.scene.updateMatrixWorld(true); }; step(); step(); step();
      const leaf = bk.leaves[k + 1], e = leaf.matrixWorld.elements, cam = st.eyes.cam, c = cam.position, a = Math.atan2(e[1], e[0]), s = -(c.x - e[12]) * Math.sin(a) + (c.y - e[13]) * Math.cos(a); if (Math.abs(s) < 0.15) continue;
      const hid = bk.joints[s > 0 ? k + 1 : k], front = bk.joints[s > 0 ? k : k + 1]; if (!hid.g.visible) continue;
      // the leaf on the screen, a little smaller than it is
      const P = [[0.03, -0.89], [1.29, -0.89], [1.29, 0.89], [0.03, 0.89]].map(([x, y]) => { v.set(x, y, 0).applyMatrix4(leaf.matrixWorld).project(cam); return [(v.x + 1) / 2 * cw, (v.y + 1) / 2 * ch]; }); let area = 0; P.forEach(([x, y], i) => { const [x2, y2] = P[(i + 1) % 4]; area += x * y2 - x2 * y; }); const sg = Math.sign(area), inside = (x, y) => P.every(([x1, y1], i) => { const [x2, y2] = P[(i + 1) % 4], l = Math.hypot(x2 - x1, y2 - y1) || 1; return sg * ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / l > 2.5; });
      const A = shoot(), L = []; hid.g.traverse(o => { if (o.isMesh || o.isPoints) { L.push([o, o.layers.mask]); o.layers.mask &= ~5; } }); const B = shoot(); for (const [o, was] of L) o.layers.mask = was; let m = 0, cnt = 0, sum = 0; const x0 = Math.max(0, Math.floor(Math.min(...P.map(q => q[0])))), x1 = Math.min(cw - 1, Math.ceil(Math.max(...P.map(q => q[0])))), y0 = Math.max(0, Math.floor(Math.min(...P.map(q => q[1])))), y1 = Math.min(ch - 1, Math.ceil(Math.max(...P.map(q => q[1])))), box = [cw, ch, 0, 0];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * cw + x) * 4, d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d < 20 || !inside(x, y)) continue; cnt++; sum += d; if (d > m) m = d; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], ch - 1 - y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], ch - 1 - y); }
      if (cnt < 3) continue; const o = { q, side: s > 0 ? 'next' : 'last', cnt, m, box }; if (pic) { const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'), im = g.createImageData(cw, ch); for (let y = 0; y < ch; y++) im.data.set(A.subarray((ch - 1 - y) * cw * 4, (ch - y) * cw * 4), y * cw * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); o.png = cv.toDataURL('image/png'); } out.push(o);
    }
    return { t: +st.t.toFixed(0), out };
  }, [k, !!OUT, process.env.SETUP ?? '']);
  console.log(`${PAGES[k]} -> ${PAGES[k + 1]}: ${r.never ? 'was never turned' : r.out.length ? '' : 'nothing shows'} (${r.t} s)`); for (const x of r.out ?? []) { console.log(`  turned ${String(x.q).padEnd(6)} something of the ${x.side} spread shows: ${x.cnt} points, up to ${x.m}, in ${x.box.join(' ')}`); if (x.png) writeFileSync(`${OUT}/${PAGES[k]}_${String(x.q).replace('.', '')}.png`, Buffer.from(x.png.split(',')[1], 'base64')); } bad += r.out?.length ?? 1; await p.close();
}
await b.close(); process.exit(bad ? 1 : 0);

// The pad on page 9 has fifteen little leaves, and on each of them something stands up. When a leaf shuts, everything on it lies down,
// and then how high a thing is and how far out it stands lie one behind the other: together they may not be longer than the leaf,
// or it looks out of the shut pad and shows behind the next one. This measures every leaf as it is built, and lists what is too long.
// node tools/check/pad.mjs   (needs a web server for game/ : BASE=http://127.0.0.1:8765/)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), base = process.env.BASE ?? 'http://127.0.0.1:8765/', LONG = 0.796;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 600))); await p.goto(base + 'index.html?sim&auto&q=2&p=p9'); await p.waitForFunction('window.ready', null, { timeout: 90000, polling: 200 });
const leaves = await p.evaluate(async LONG => {
  const { settled } = await import('/src/paper/figure.js'), S = game.here; await Promise.all(S.ready ?? []); for (let i = 0; i < 40; i++) { game.tick(1 / 30); await new Promise(r => setTimeout(r, 5)); } await settled(); const out = [];
  S.j.g.traverse(o => {
    if (o.name !== 'kiri') return; o.updateMatrixWorld(true); const leaf = { name: '', deep: 0, long: [] }, back = o.matrixWorld.clone().invert(), v = o.position.clone();
    const walk = (m, who) => {
      const sheet = m.name?.startsWith?.('leaf '); if (sheet) leaf.name = m.name.slice(5); const id = m.userData?.person ?? m.userData?.id ?? who, P = m.isMesh && m.geometry?.attributes.position;
      if (P) {
        const M = back.clone().multiply(m.matrixWorld), spots = {}; let most = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); leaf.deep = Math.max(leaf.deep, v.z); const over = v.y + v.z - LONG; if (over <= 0) continue; most = Math.max(most, over); const k = v.x.toFixed(1); spots[k] = Math.max(spots[k] ?? 0, over); }
        if (most && !sheet) leaf.long.push(`${id ?? (m.name || m.parent?.name || 'paper')}: ${most.toFixed(3)} too long   ${Object.entries(spots).slice(0, 10).map(([x, q]) => `x ${x} by ${q.toFixed(3)}`).join(', ')}`);
      }
      for (const c of m.children) walk(c, id);
    }; walk(o); if (leaf.deep > 0) out.push(leaf);
  }); return out;
}, LONG);
let bad = 0; for (const l of leaves) { console.log(`${l.name || 'a leaf'}: ${l.long.length ? '' : 'fits'}`); for (const x of l.long) { console.log('  ' + x); bad++; } }
await b.close(); process.exit(bad ? 1 : 0);

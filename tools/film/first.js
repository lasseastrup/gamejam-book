// What happens when on the game's first page, straight out of game/src/spreads/first.js, so that the film never tells it differently: where the camera is,
// which of the nine moves again, and everything that can be heard. Seconds since the first word of the poem
const fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, '../../game/src/spreads/first.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('first.js reads differently now: ' + a); return src.slice(i, j); };
module.exports = new Function(`const track = k => k, PI = Math.PI; const ${cut("LAST = ", ';')}; ${cut('const BEGIN', '// a tune for whoever')}; return { LAST, DARK, EYES, TURNS, ALL, NOISE, SIDE, HEARD, AIR };`)();
if (require.main === module) console.log(JSON.stringify(module.exports));

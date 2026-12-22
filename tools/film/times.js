// what is heard and read, and when. Seconds of the film
const cues = require('../../game/assets/voice/manifest.json').cues, F = require('./first.js');
const take = (id, at, line = 0) => cues[id].lines[line].words.map(w => [w[0], at + w[2], at + w[3]]);
const POEM = 11.0, AGAIN = 20.8;                     // where the long poem starts; and how much later its last sentence comes
const poem = i => take('cover.2', i < 5 ? POEM : AGAIN, i), stop = i => (cues['cover.2'].lines[i - 1].end + cues['cover.2'].lines[i].start) / 2;
module.exports = {
  POEM, AGAIN, F,
  // [file, second of the film, from in the file, to]
  voices: [
    ['cover.1', 1.1], ['cover.2', POEM, 0, stop(5)], ['act1.card', 35.45], ['act2.card', 37.85], ['act3.card', 40.70], ['act4.card', 42.05, 0, 0.75],
    ['cover.2', AGAIN + stop(5), stop(5), 29.6], ['cover.yours', 51.30], ['cover.3', 82.60], ['back.kid', 86.00],
  ],
  // rows of words. out: when it leaves. The ink goes by how bright it is behind them (ink.py)
  lines: [
    { rows: [take('cover.1', 1.1, 0)], out: 5.40 }, { rows: [take('cover.1', 1.1, 1)], out: 8.3 },
    { rows: [poem(0)], out: 13.65 }, { rows: [poem(1).slice(0, 8)], out: 16.38, fast: 0.32 }, { rows: [poem(1).slice(8)], out: 18.55 }, { rows: [poem(2).slice(0, 7), poem(2).slice(7)], out: 23.6 }, { rows: [poem(3)], out: 29.45 }, { rows: [poem(4).slice(0, 4), poem(4).slice(4)], out: 34.0, fast: 0.6 },
    { rows: [poem(5).slice(0, 5), poem(5).slice(5)], out: 50.3, fast: 0.6 },
    { rows: [take('cover.yours', 51.3, 0)], out: 58.2, up: take('cover.yours', 51.3, 1)[0][1] - 1.0, halo: 1.3 }, { rows: [take('cover.yours', 51.3, 1)], out: 58.2 },
    { rows: ['A pop-up book you open with your hands', 'and read with your voice.'].map((r, j) => r.split(' ').map((w, i) => [w, 77.8 + j * 1.0 + i * 0.12, 79])), out: 81.5 },
    { rows: [[...take('cover.3', 82.6, 0), ...take('cover.3', 82.6, 1)]], out: 86.0 },
  ],
  // the three words themselves
  yours: [{ from: 35.25, to: 44.1, says: [take('act1.card', 35.45), take('act2.card', 37.85), take('act3.card', 40.70), take('act4.card', 42.05).slice(0, 3)], cuts: [37.7, 39.8, 41.9] }, { from: 56.5, to: 60.85, says: [[['one', 59.2, 59.6], ['more', 59.75, 60.15], ['time', 60.3, 60.7]]], cuts: [], apart: [[56.5, 0.255], [60.85, 0.283]] },
    // and on the black, after the laugh: three empty words, waiting
    { from: 92.1, to: 95.0, gone: 94.1, card: 1, says: [[['one', 999, 1000], ['more', 999, 1000], ['time', 999, 1000]]], cuts: [] }],
};

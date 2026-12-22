// what is heard and read, and when. Seconds of the film
const cues = require('../../game/assets/voice/manifest.json').cues;
const take = (id, at, line = 0) => cues[id].lines[line].words.map(w => [w[0], at + w[2], at + w[3]]);
const C2 = 10.3, SAME = 17.95;                       // where the long poem starts; and how much later its last sentence comes
const poem = i => take('cover.2', i < 5 ? C2 : SAME, i);
module.exports = {
  // [file, second of the film, from in the file, to, gain dB]
  voices: [
    ['cover.1', 1.1], ['cover.2', C2, 0, 23.9], ['act1.card', 33.35], ['act2.card', 35.75], ['act3.card', 38.60], ['act4.card', 39.95],
    ['cover.2', SAME + 24.2, 24.2, 29.2], ['p13.you.ask', 47.60], ['p13.person.yes', 49.00], ['cover.yours', 51.30],
    ['cover.3', 82.60], ['back.kid', 86.00], ['back.fox', 89.15],
  ],
  // rows of words. n: light letters on a dark room. out: when it leaves
  lines: [
    { rows: [take('cover.1', 1.1, 0)], n: 1, out: 5.55 }, { rows: [take('cover.1', 1.1, 1)], n: 1, out: 8.0 },
    { rows: [poem(0)], out: 12.95 }, { rows: [poem(1).slice(0, 8)], out: 15.68, fast: 0.32 }, { rows: [poem(1).slice(8)], out: 17.85, x: -0.17 }, { rows: [poem(2).slice(0, 7), poem(2).slice(7)], out: 22.9 }, { rows: [poem(3)], out: 28.75 }, { rows: [poem(4).slice(0, 4), poem(4).slice(4)], out: 33.0 },
    { rows: [poem(5).slice(0, 5), poem(5).slice(5)], out: 47.3, halo: 1.35 }, { rows: [take('p13.you.ask', 47.6)], n: 1, out: 48.72, fast: 0.3 }, { rows: [take('p13.person.yes', 49.0)], n: 1, out: 50.2, fast: 0.6 },
    { rows: [take('cover.yours', 51.3, 0)], n: 1, out: 58.2, up: take('cover.yours', 51.3, 1)[0][1] - 1.0, halo: 1.3 }, { rows: [take('cover.yours', 51.3, 1)], n: 1, out: 58.2 },
    { rows: ['A pop-up book you open with your hands', 'and read with your voice.'].map((r, j) => r.split(' ').map((w, i) => [w, 77.8 + j * 1.0 + i * 0.12, 79])), n: 1, out: 81.5 },
    { rows: [[...take('cover.3', 82.6, 0), ...take('cover.3', 82.6, 1)]], n: 1, out: 86.0 }, { rows: [take('back.fox', 89.15)], out: 99, end: 91.4, big: 1 },
  ],
  // how dark the room behind the words is: [second, 0..1]
  night: [[0, 1], [9.7, 1], [10.5, 0], [21.2, 0], [21.8, 1], [24.9, 1], [25.5, 0], [27.0, 0], [27.7, 1], [30.1, 1], [30.7, 0], [45.55, 0], [45.85, 1], [61, 1], [77, 1], [87.1, 1], [87.9, 0], [91.5, 0], [91.6, 1], [99, 1]],
  // the three words themselves
  yours: [{ from: 33.15, to: 42.1, says: [take('act1.card', 33.35), take('act2.card', 35.75), take('act3.card', 38.60), take('act4.card', 39.95).slice(0, 3)], cuts: [35.6, 37.7, 39.8] }, { from: 56.5, to: 60.85, says: [[['one', 59.2, 59.6], ['more', 59.75, 60.15], ['time', 60.3, 60.7]]], cuts: [], apart: [[56.5, 0.255], [60.85, 0.283]] },
    // and on the black, after the laugh: three empty words, waiting
    { from: 92.1, to: 95.0, gone: 94.1, card: 1, says: [[['one', 999, 1000], ['more', 999, 1000], ['time', 999, 1000]]], cuts: [] }],
};

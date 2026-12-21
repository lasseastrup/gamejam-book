// The tune. A waltz: three beats to a bar, three words, three notes. The first two never change,
// and the third is the punctuation: ! leaps, ? hangs, . comes home, , has to go on, and ... never lands.
export const MARK = { '!': [69, 71, 78], '?': [69, 71, 76], '.': [69, 71, 74], ',': [69, 71, 73], '…': [69, 71, 69] };
// [beat, note, how long], D major
export const MEL = [
  [0, 69, 1], [1, 71, 1], [2, 78, 1], [3, 78, 2], [5, 76, 1], [6, 69, 1], [7, 71, 1], [8, 76, 1], [9, 76, 3],
  [12, 69, 1], [13, 71, 1], [14, 74, 1], [15, 74, 1], [16, 73, 1], [17, 71, 1], [18, 71, 1], [19, 69, 1], [20, 66, 1], [21, 69, 3],
  [24, 69, 1], [25, 71, 1], [26, 78, 1], [27, 78, 1], [28, 79, 1], [29, 81, 1], [30, 81, 2], [32, 79, 1], [33, 79, 1], [34, 76, 1], [35, 74, 1],
  [36, 69, 1], [37, 74, 1], [38, 78, 1], [39, 76, 2], [41, 73, 1], [42, 74, 5],
];
// one chord a bar: the bass, and the two notes that answer it
export const BARS = [
  [50, 66, 69], [54, 62, 69], [52, 67, 71], [45, 64, 67], [47, 62, 66], [42, 61, 66], [43, 59, 62], [45, 62, 64],
  [50, 66, 69], [54, 62, 72], [43, 62, 71], [43, 62, 70], [45, 62, 66], [45, 61, 67], [50, 66, 69], [50, 66, 69],
];
export const BEATS = BARS.length * 3;
// every note of it, in order, as a music box has them
export const BOX = [...MEL.map(([b, n]) => [b, n + 12, 1]), ...BARS.flatMap(([r, a, c], i) => i === BARS.length - 1 ? [[i * 3, r + 12, 0.5]] : [[i * 3, r + 12, 0.6], [i * 3 + 1, a, 0.36], [i * 3 + 1, c, 0.36], [i * 3 + 2, a, 0.32], [i * 3 + 2, c, 0.32]])].sort((a, b) => a[0] - b[0]);

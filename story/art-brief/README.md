# Art brief: painting requests

The art brief for painting *One More Time* in ChatGPT or another image tool: 281 pictures, plus 28 optional
ones, each with the game's drawing to paint over and a full brief. Everything here is built by
`game/tools/paint/sheets.py`: to change it, edit `game/tools/paint/brief.py` (style, cast, scenes, how a brief
reads) or `game/tools/paint/prompts.py` (what each picture shows) and run `python3 game/tools/paint/sheets.py`.

- [`art-brief.md`](art-brief.md): everything in one file. The house style, the rules for every picture, the cast,
  a note on each spread, and a brief for every picture with its drawing.
- [`opener.txt`](opener.txt): the first message of each chat, with [`cast-sheet.png`](cast-sheet.png) attached.
- `index.html`: the same as a page with copy buttons and done ticks. Open it in a browser.
- `req/<name>.webp`: the drawing to paint over for each picture, on a canvas of the shape to paint
  (square, 3:2 or 2:3).
- `jobs.json`: the same list as data: name, spread, kind, the picture it follows, brief and colours.

Work through one chat per spread, in order: later states of a card point back at the card's first painting in the
same chat. Each painting is saved as `<name>.png` in `game/tools/paint/raw/` (not committed: paintings are big).
`python3 game/tools/paint/fit.py` then lines them up with the drawings and writes the game's art to
`game/assets/art/`, which is committed. A card switches to its paintings only once all its states are painted.
`fit.py` needs the full-size drawings in `game/tools/paint/guides/`, which are not committed either:
`node game/tools/paint/harvest.js` makes them, with the game served locally (see "Painted art" in `game/README.md`).

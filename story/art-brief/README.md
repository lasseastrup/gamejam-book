# Art brief: painting requests

> This brief was made for the **first version** of the game (now in [`first-version/`](../../first-version/README.md)). The pictures for the game as it is now are described in [art-prompt.md](../art-prompt.md).

The art brief for painting *One More Time* in ChatGPT or another image tool: 288 pictures, plus 28 optional
ones, each with the game's drawing to paint over and a full brief. Everything here is built by
`first-version/tools/paint/sheets.py`: to change it, edit `first-version/tools/paint/brief.py` (style, cast, scenes, how a brief
reads) or `first-version/tools/paint/prompts.py` (what each picture shows) and run `python3 first-version/tools/paint/sheets.py`.

- [`art-brief.md`](art-brief.md): everything in one file. The house style, the rules for every picture, the cast,
  a note on each spread, and a brief for every picture with its drawing.
- [`opener.txt`](opener.txt): the first message of each chat, with [`cast-sheet.png`](cast-sheet.png) attached.
- `index.html`: the same as a page with copy buttons and done ticks. Open it in a browser.
- `req/<name>.webp`: the drawing to paint over for each picture, on a canvas of the shape to paint
  (square, 3:2 or 2:3).
- `jobs.json`: the same list as data: name, spread, kind, the picture it follows, brief and colours.

Work through one chat per spread, in order: later states of a card point back at the card's first painting in the
same chat. Each painting is saved as `<name>.png` in `first-version/tools/paint/raw/` (not committed: paintings are big).
`python3 first-version/tools/paint/fit.py` then lines them up with the drawings and writes the game's art to
`first-version/assets/art/`, which is committed. A card switches to its paintings only once all its states are painted.
`fit.py` needs the full-size drawings in `first-version/tools/paint/guides/`, which are not committed either:
`node first-version/tools/paint/harvest.js` makes them, with the game served locally (see "Painted art" in `first-version/README.md`).

# One More Time

A whole life told in three words, folded out of white paper. A voiced, poetic pop-up book for the browser that you work with your hands and, if you like, with your own voice. It plays from the cover to the back cover in five acts and fourteen pages, in about half an hour.

What the game is about, and why every page does what it does, is in [story/next-level.md](../story/next-level.md). This file is about running it and taking it apart.

## How to play

It plays the same with a mouse and on a phone held sideways. Held upright, the story waits.

- **Read it with your voice, or tap.** The book asks once, at the start. Whenever it is your turn, three words float up: say them, any way you like, or tap them. The microphone is only listened to at those moments, nothing is uploaded, and what it heard is gone when the tab is closed.
- **Drag the cover and the pages.** Take them by the edge and pull them over. They have weight. Let go too early and they fall back.
- **Everything red is yours to pull.** Tabs, flaps, wheels, a crank, a cord. A thing goes as far as you move it and no further. There is never a right order, never a timing, never something to hold down.
- **On a phone or a tablet, tilt it,** and you look round the paper; the gold on the cover catches the light. (An iPhone asks whether it may.)
- **Stuck?** After 30 seconds a soft light shows what the page is waiting for, and which way it goes.
- **A fox hides on every page.** Tap him. Every fox you find becomes a star on the cover.
- **Hard to drag?** The space bar does whatever the book is waiting for, every time you press it. The whole book can be read that way. Escape opens the list of pages.
- **The corner** has the list of pages, your microphone, the sound and, on a computer, the full screen. While the list is open the story waits. Pick a page, and the book falls open there. (An Android phone fills the screen by itself; on an iPhone, adding the page to the home screen does it.)
- **Stop whenever you like.** The next time, the book falls open where you stopped.

## Running it

It is a static page. There is nothing to build.

```sh
cd game
python3 -m http.server 8765
# then open http://localhost:8765
```

Opening `index.html` straight from the disk does not work: browsers don't load modules and sounds that way. The microphone needs `https://` or `localhost`.

Some switches for working on it, in the address (`?p=4&q=1`):

| Switch | What it does |
|---|---|
| `p=5` | starts at a spread: 0 Act I, 1–3 pages 1–3, 4 Act II, 5–7 pages 4–6, 8 Act III, 9–12 pages 7–10, 13 Act IV, 14–15 pages 11–12, 16 Act V, 17–18 pages 13–14, 19 the last page |
| `q=0` … `q=3` | fixes the picture quality: low, phone, good, best |
| `auto` | the book reads and works itself |
| `fast=6` | six times the speed |
| `sim` | time stands still until a script calls `game.tick(dt)`; used by the checks below |

## How it is put together

| Folder | What is in it |
|---|---|
| `src/main.js` | opens the book: the first screen, the corner, quality steps, where you stopped |
| `src/book/` | the book as an object: boards, spine, nineteen thick leaves that bend and dip into the fold, the gold on the cover |
| `src/paper/` | how paper behaves. `fold.js` works out every fold from the angle between two pages; `sheet.js` are the scissors, `kit.js` is the box of cut shapes; `figure.js` the paper people; then ribbons, tape, quilts, lazy tongs, kirigami, honeycomb, light in the fold |
| `src/core/` | the picture: one paper material, one for everything else, soft shadows from sun and lamp, light that bounces between pages and shines through them, the air (beams from the window, with dust in them), the lens, the hours of the day |
| `src/room/` | the table by the window, and the things a family leaves on it over eighty years |
| `src/play/` | the stage (`stage.js`: what a page's script can say), the workbench a page is built on (`set.js`), the reader's hands, the camera, the voices, your voice, the music, the sounds, the foxes |
| `src/spreads/` | the book itself, one file per page. `acts.js` has the five cards between the acts, `cover.js` the beginning and the end, `index.js` the order |
| `assets/` | figures (colour, relief and outline of each), voices, music, sounds, the table's wood, the room |
| `vendor/` | three.js and the two typefaces |

A page is one object: the hour, its light, the first shot, `build(S)`, which cuts and folds it, and `play(st)`, a short script that reads like a stage direction:

```js
await st.say('p10.lift');                 // the narrator speaks, the words float up
await st.reach(tab, 1);                   // wait until the reader has pulled the tab out
st.shot({ p: [0, 1.2, 1.6], t: [0, .4, 0], fov: 30 }, 4);   // lean in, over four seconds
```

### Rules the code keeps

- **Everything that stands up is worked out from the page angle.** Nothing is animated open. Shut the book and all of it lies flat inside, and nothing passes through anything else on the way.
- **Nothing moves by itself.** Air may stir it, a page may carry it, you may pull it.
- **No text in the book.** At most two rows of words float in the top sixth of the picture, above the paper and not over it, in ink or in light, whichever can be read.
- **A thumb must reach.** On a phone nothing to drag starts below 88 % of the picture's height, and no pull needs more than what is left of the screen.
- **What matters is sharp.** The lens has a real depth of field, but faces, what the hand holds and what stands closest to the heart of a page are never more than slightly soft.

### Speed

The picture is drawn at one of four sizes. A phone starts at the second, a computer at the third. If the game runs below 27 pictures a second for a while it goes one step down by itself; a big screen that is never late goes one step up, once. Only the page you are on, its neighbours and what the story needs next are kept folded up in memory, and pages are prepared in small slices, so that turning one never stutters.

## Checks

They need the game served on port 8765, and Node with Playwright and a Chromium.

| Command | What it does |
|---|---|
| `node tools/check/folds.mjs 5 7` | shuts the given spreads in small steps and lists paper that passes through paper, through a page, or sticks out of the shut book (all spreads if none is given) |
| `node tools/check/moves.mjs 5 7` | plays the given spreads from beginning to end by itself, page turn included, and lists paper that cuts through paper on the way |
| `node tools/check/words.mjs 5 7` | plays the given spreads by itself and lists what stands behind the floating words: a wall is fine, a face is not |
| `node tools/check/reader.js 0 19` | a robot reads the book by hand: finds what a page waits for, takes hold of it on the screen, drags it. `W=844 H=390 TOUCH=1 SLOPPY=12` makes it a phone and a clumsy thumb. `-1 0` is the cover, `20 20` the end |
| `node tools/check/thumbs.js 0 19` | the same, and says how low on the screen every drag starts |
| `node tools/check/leaves.mjs` | opens, shuts and riffles the big book, and lists pages that go through the cover, the back or each other, or that jump |
| `node tools/check/keys.mjs` | reads the whole book with nothing but the space bar |
| `node tools/check/jumps.js 7 14` | picks fourteen pages from the list, each at a random moment of another page, and looks for anything left behind |

## Making things

- **The words** are in [story/voice-script.md](../story/voice-script.md), how they are said in [story/performance.md](../story/performance.md), and how they are recorded in [tools/voice/README.md](../tools/voice/README.md).
- **A paper person** starts as one picture of a paper figure on a plain background. `python tools/figures/make.py OUT picture.png` cuts it out, works out how far every layer stands out, takes the baked shadows down and writes the three files the game needs; the file's name is the figure's name. `relief.py` rounds and calms the relief (`make.py` does that by itself), `hands.py` draws the backs of hands, `faces.py` makes your mother on page 1: a head with a window along her fringe and her jaw, and the faces that turn past behind it. A prompt for making such pictures in an image tool is in [story/art-prompt.md](../story/art-prompt.md).
- **The music** is a score in code, performed by recorded instruments: `tools/music` (see its [CREDITS.md](../tools/music/CREDITS.md)).
- **The sounds** are cut and mixed by `tools/sound/build.py` (see its [CREDITS.md](../tools/sound/CREDITS.md)).

## Credits

- Voices by [ElevenLabs](https://elevenlabs.io), directed line by line.
- Music written for this game, played by sampled instruments that their makers gave to the public domain: Versilian Studios, FreePats and a music box from Freesound. Names in [tools/music/CREDITS.md](../tools/music/CREDITS.md).
- Sounds from 49 public-domain recordings on Freesound. Names in [tools/sound/CREDITS.md](../tools/sound/CREDITS.md).
- The wood of the table is "Teak Veneer", and the room that shines back from glass and foil is "Studio Country Hall", both from [Poly Haven](https://polyhaven.com) (CC0).
- Type: Fraunces and Nunito Sans (SIL Open Font License, licences in `vendor/fonts`).
- 3D: [three.js](https://threejs.org) (MIT, licence in `vendor`).

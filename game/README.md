# One More Time

A whole life told in three words, folded out of paper. A voiced, poetic pop-up book for the browser that you work with your hands. It plays from the cover to the back cover, a first page and then five acts with fourteen pages, in about half an hour.

What the game is about, and why every page does what it does, is in [story/next-level.md](../story/next-level.md). This file is about running it and taking it apart.

## How to play

It plays the same with a mouse and on a phone held sideways. Held upright, the story waits.

- **Press *Read it to me*** and turn the sound up. The poem is spoken, and its words float above the book as you hear them. When the voice waits, it is waiting for your hands.
- **Drag the cover and the pages.** Take them by the edge and pull them over. They have weight. Let go too early and they fall back.
- **Everything red is yours to pull.** Tabs, flaps, wheels, a crank, a cord. A thing goes as far as you move it and no further. There is never a right order, never a timing, never something to hold down.
- **On a phone or a tablet, tilt it,** and you look round the paper; the gold on the cover catches the light. (An iPhone asks whether it may.)
- **Stuck?** After 30 seconds without getting any further, a soft light shows what the page is waiting for, and which way it goes.
- **A fox hides on every page.** Tap him. Every fox you find becomes a star on the cover.
- **Hard to drag?** The space bar does whatever the book is waiting for, every time you press it. The whole book can be read that way. Escape opens the list of pages.
- **The corner** has the list of pages, the sound and, on a computer, the full screen. While the list is open the story waits. Pick a page, and the book falls open there. (An Android phone fills the screen by itself; on an iPhone, adding the page to the home screen does it.)
- **Stop whenever you like.** The next time, the book falls open where you stopped.

## Running it

It is a static page. There is nothing to build.

```sh
cd game
python3 -m http.server 8765
# then open http://localhost:8765
```

Opening `index.html` straight from the disk does not work: browsers don't load modules and sounds that way.

Some switches for working on it, in the address (`?p=p3&q=1`):

| Switch | What it does |
|---|---|
| `p=p4` | starts at a page: `first`, `act1` … `act5`, `p1` … `p14`, `again` (the last one). Numbers work too, in the order of `src/play/pages.js` |
| `q=0` … `q=4` | fixes the picture quality: low, phone, good, best, ultra |
| `auto` | the book reads and works itself |
| `fast=6` | six times the speed |
| `sim` | time stands still until a script calls `game.tick(dt)`; used by the checks below |

### On the web

[`.github/workflows/pages.yml`](../.github/workflows/pages.yml) publishes this folder to https://lasseastrup.github.io/gamejam-book/ whenever a push to the main branch changes something in it, without the notes (`*.md`). Every path in the game is relative, so it runs from any folder of a site as it does from `localhost`. A new version is up a minute or two after the push; a browser may keep the old files for up to ten minutes, and then a reload gets the new ones. To publish by hand: Actions → Publish the game to GitHub Pages → Run workflow.

## How it is put together

| Folder | What is in it |
|---|---|
| `src/main.js` | opens the book: the first screen, the corner, quality steps, where you stopped |
| `src/book/` | the book as an object: boards, spine, twenty-two thick leaves that bend and dip into the fold, the gold on the cover |
| `src/paper/` | how paper behaves. `fold.js` works out every fold from the angle between two pages; `sheet.js` are the scissors, `kit.js` is the box of cut shapes; `figure.js` the paper people; then ribbons, tape, quilts, lazy tongs, kirigami, honeycomb, light in the fold |
| `src/core/` | the picture: one paper material, one for everything else, soft shadows from sun and lamp, light that bounces between pages and shines through them, the air (beams from the window, with dust in them), the lens, the hours of the day. `ultra.js` and `view.js` are what the highest quality does differently: light gathered over many pictures, and the room with its window and garden |
| `src/room/` | the table by the window, and the things a family leaves on it over eighty years |
| `src/play/` | the stage (`stage.js`: what a page's script can say), the workbench a page is built on (`set.js`), the reader's hands, the camera, the voices, the music, the sounds, the foxes. `pace.js` finds out what a computer can draw. `pages.js` has the names of the pages in the order they are bound: everything that belongs to a page goes by its name, so a new one can be bound in anywhere |
| `src/spreads/` | the book itself, one file per page. `cover.js` is the beginning and the end, `first.js` the page with the red line, `acts.js` the five cards between the acts, `index.js` puts them in order |
| `assets/` | figures (colour, relief and outline of each; the five parts of mum's face in one file), voices, music, sounds, the table's wood, the room |
| `vendor/` | three.js and the two typefaces |

A page is one object: the hour, its light, the first shot, `build(S)`, which cuts and folds it, and `play(st)`, a short script that reads like a stage direction:

```js
await st.say('p10.lift');                 // the narrator speaks, the words float up
await st.reach(tab, 1);                   // wait until the reader has pulled the tab out
st.shot({ p: [0, 1.2, 1.6], t: [0, .4, 0], fov: 30 }, 4);   // lean in, over four seconds
```

### Rules the code keeps

- **Everything that stands up is worked out from the page angle.** Nothing is animated open. Shut the book and all of it lies flat inside, and nothing passes through anything else on the way.
- **A page in the air covers what is behind it and presses what is under it.** It marks the points where it is seen, and nothing of a spread on its far side is drawn there (`veil` in `book.js`, `renderBufferDirect` in `core/gfx.js`). `book.js` tells the paper material where the pages in the air are, and everything that stands in a spread stays on its own side of the two pages it stands between (`pressed()` in `core/material.js`). So even what is a little too thick or too long for its page never shows through the one that covers it. What stands in the room and not in the book is made with `S.room()`: no page presses it.
- **Somebody with a fold down the middle stays in one piece.** Faces stand out of the paper, so the two halves would tear open along a crease. `Set3.bent()` lays them flat towards the crease as soon as it folds (`crease` in `core/material.js`), and somebody who is glued to a V all the time gets `fold: 0.06`. The halves of every V-fold reach over each other by a hair, so no light comes through the crease.
- **Nothing moves by itself.** Air may stir it, a page may carry it, you may pull it.
- **What you hold is where your finger is.** Hardly anybody follows the bow a page makes: a finger goes straight across. So `Hands.solve()` puts the thing under the finger if the finger is on its way or outside of it, and right above the finger if it is lower. It never runs ahead, never jumps, and it makes no difference where you took hold of it.
- **The eyes never jump.** A shot is a place to go to: position, direction, tilt and focus are all moved there (`play/camera.js`). The view rises with the cover as it opens. The only cuts are behind closed eyes.
- **No text in the book.** At most two rows of words float in the top sixth of the picture, above the paper and not over it, in ink or in light, whichever can be read.
- **A thumb must reach.** On a phone nothing to drag starts below 88 % of the picture's height, and no pull needs more than what is left of the screen.
- **What matters is sharp.** The lens has a real depth of field, but faces, what the hand holds and what stands closest to the heart of a page are never more than slightly soft.

### How good it looks, and how fast it runs

There are five qualities. **A computer starts with the highest, ultra, if its graphics card can do it.** That one doesn't add effects. It takes the picture the way a good camera would take it of a real book:

- **Light** is gathered over many pictures. Shadows are soft and smooth, and red paper tints the white page beside it, even from outside the picture.
- **People** come as larger pictures with rounder outlines, and every curve in the book is cut as a curve.
- **Paper up close** has fibres at its cut edges, its folds crack a little, and held against the light it shows what is behind it.
- **The room** has a real window, with a garden, moving leaves and a thin curtain, and they shine back from glass, mugs and gold.
- **The camera** draws up to 4K, with a fine blur in front of and behind what matters, a touch of it on whatever moves fast, and deeper reds on screens that can show them.

`src/play/pace.js` finds out what a computer can do. A test of a few hundredths of a second, before anything is loaded, says whether ultra is possible at all. Behind the loading screen the game measures how many points a picture may have. While it runs, a computer that falls behind gets fewer points within a second or two (at 70 % of the width you have to look for it), and if that isn't enough, the third quality. What it found out is remembered for this graphics card.

The first picture needs some thirty shader programs, and a browser may take a second or more to build one. `gfx.build()` asks for all of them at once, so that they are built side by side while the loading bar moves. A change of quality (`gfx.change()`) and the next pages (`gfx.warm()`) get theirs in the same way, beside the running game. If you write a new material, nothing needs to be done for it. But a define must not come and go: give it the value `false` instead, because the same defines in another order are another program.

Phones and tablets never get ultra: it would leave them warm and empty in an hour. A phone starts with the second quality; a tablet, and a computer that can't do ultra, with the third. If the game then runs below 27 pictures a second for a while, it goes one step down by itself; a big screen that is never late goes one step up, once.

Only the page you are on, its neighbours and what the story needs next are kept folded up in memory, and pages are prepared in small slices, so that turning one never stutters.

## Checks

They need the game served on port 8765, and Node with Playwright and a Chromium.

| Command | What it does |
|---|---|
| `node tools/check/folds.mjs p4 p6` | shuts the given spreads in small steps and lists paper that passes through paper, through a page, or sticks out of the shut book (all spreads if none is given) |
| `node tools/check/moves.mjs p4 p6` | plays the given spreads from beginning to end by itself, page turn included, and lists paper that cuts through paper on the way |
| `node tools/check/peep.mjs p4 p6` | plays the given spreads to their page turn, stops the page at 21 angles, and lists whatever the reader could see through it. A few faint points at the edges of thin strips come from drawing without a graphics chip |
| `node tools/check/words.mjs p4 p6` | plays the given spreads by itself and lists what stands behind the floating words: a wall is fine, a face is not |
| `node tools/check/reader.js first again` | a robot reads the book by hand: finds what a page waits for, takes hold of it on the screen, drags it. `W=844 H=390 TOUCH=1 SLOPPY=12` makes it a phone and a clumsy thumb. `cover cover` is the beginning, `end end` what comes after the last page |
| `WAY=line node tools/check/reader.js first again` | the same robot, but its finger goes straight from beginning to end instead of the way the thing goes (`BOW=0.12` lets it sag, `BOW=-0.15` goes over the top). Lists the biggest step of every drag, and LEAPT where something ran away from the finger |
| `node tools/check/eyes.mjs` | the book reads itself, and the camera is watched sixty times a second: lists every jump |
| `node tools/check/thumbs.js first again` | the same, and says how low on the screen every drag starts |
| `node tools/check/pad.mjs` | measures the fifteen little leaves on page 9 and lists whatever would look out of the shut pad |
| `node tools/check/leaves.mjs` | opens, shuts and riffles the big book, and lists pages that go through the cover, the back or each other, or that jump |
| `node tools/check/keys.mjs` | reads the whole book with nothing but the space bar |
| `node tools/check/jumps.js 7 14` | picks fourteen pages from the list, each at a random moment of another page, and looks for anything left behind |

## Making things

- **The words** are in [story/voice-script.md](../story/voice-script.md), how they are said in [story/performance.md](../story/performance.md), and how they are recorded in [tools/voice/README.md](../tools/voice/README.md).
- **A paper person** starts as one picture of a paper figure on a plain background. `python tools/figures/make.py OUT picture.png` cuts it out, works out how far every layer stands out, takes the baked shadows down and writes the three files the game needs; the file's name is the figure's name. For ultra, `big.py` makes larger pictures of those who ever come near (`assets/figures/big1.json` …), out of originals that an enlarging network made larger first. `relief.py` rounds and calms the relief (`make.py` does that by itself), `hands.py` draws the backs of hands, `faces.py` makes your mother on page 1: a head with a window along her fringe and her jaw, and the faces that turn past behind it. They always come together, so they travel in one file (`pack.py`). `tint.py` paints white furniture pictures (the armchair, the bookshelf, the lamps) by outlines written down in it, and `patchwork.py` turns the white blanket under the two old people into the quilt of page 13. A prompt for making such pictures in an image tool is in [story/art-prompt.md](../story/art-prompt.md).
- **The music** is a score in code, performed by recorded instruments: `tools/music` (see its [CREDITS.md](../tools/music/CREDITS.md)).
- **The sounds** are cut and mixed by `tools/sound/build.py` (see its [CREDITS.md](../tools/sound/CREDITS.md)).
- **The room behind the book**, as ultra shows it, is cut out of a photo by `tools/room/view.py`.

## Credits

- Voices by [ElevenLabs](https://elevenlabs.io), directed line by line.
- Music written for this game, played by sampled instruments that their makers gave to the public domain: Versilian Studios, FreePats and a music box from Freesound. Names in [tools/music/CREDITS.md](../tools/music/CREDITS.md).
- Sounds from 49 public-domain recordings on Freesound. Names in [tools/sound/CREDITS.md](../tools/sound/CREDITS.md).
- The wood of the table is "Teak Veneer", and the room that shines back from glass and foil is "Studio Country Hall", both from [Poly Haven](https://polyhaven.com) (CC0).
- The large pictures of the paper people were enlarged with [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) (BSD 3-Clause).
- Type: Fraunces and Nunito Sans (SIL Open Font License, licences in `vendor/fonts`).
- 3D: [three.js](https://threejs.org) (MIT, licence in `vendor`).

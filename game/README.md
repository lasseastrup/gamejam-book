# One More Time: early version

The story, played on and inside a 3D pop-up book. It covers the whole thing, from the cover to the back cover, in five acts and fourteen pages. The voices are free Piper placeholders (see [tools/voice](../tools/voice/README.md)).

There are no words in the book. What is said floats above it, one or two lines at a time: a line waits in pencil and inks in word by word as it is spoken, then moves up and fades when the next one comes. Characters' lines are in their own colour, and the one speaking wobbles.

## Playing

- **Click** anything that stands up. Every pop-up does something.
- **Hold** when the page asks you to hold on: a hand, a lift, a breath. On Pages 2 and 12, holding a character makes the floating "one more time" grow into capitals until they shout it.
- **Carry** a thing by clicking it: it lifts off the page and follows the pointer. Click where it goes. Click anywhere else (or press Esc) to put it back. Only things a page is waiting for can be picked up.
- **Turn the page** at the lifted corner, or press Space, Enter or the right arrow.

## Running it

It is a static page with no build step. Serve this folder and open `index.html`:

```sh
cd game
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening the file directly (`file://`) won't work, because the browser blocks the module scripts and the audio fetches.

- **Jump to a chapter:** use the menu (top right), or open the page with a chapter id in the hash: `#p9`, `#act4`, `#back`. The ids are `cover`, `act1`, `p1`–`p3`, `act2`, `p4`–`p6`, `act3`, `p7`–`p10`, `act4`, `p11`, `p12`, `act5`, `p13`, `p14` and `back`.
- **Test switches** (hash, joined with `&`):
  - `auto` skips the start screen and answers every puzzle by itself.
  - `fast` plays at six times speed with silent voices.
  - `speed=2` sets the `fast` speed.

  For example, `#start=p7&auto&fast` plays Act III by itself.

## How it's put together

| File | What it does |
|---|---|
| `src/main.js` | Start-up, the start screen and the chapter loop |
| `src/stage.js` | three.js renderer, camera, light moods (`morning` … `dark`), tweens |
| `src/book.js` | The book: cover, pages, page turns, opening and closing |
| `src/pieces.js` | Pop-up pieces: SVG art cut out as paper cards that fold up from the page |
| `src/director.js` | What the chapters script with: say and bark (voice and floating text), waits for clicks, holds and uses, carrying things, spreads, page ends |
| `src/text.js` | The floating lines: pencil to ink in time with the voice, act titles, found words flying up out of the book, the phrase that grows while you hold |
| `src/hud.js` | The layer over the 3D view: the veil behind the floating lines, the start screen and the menu |
| `src/sfx.js` | Every sound effect and the music box, synthesized with WebAudio |
| `src/art/kit.js` | The drawing kit: people, props and scenery as SVG |
| `src/story/act1.js` … `act5.js` | One file per act: each page's pieces and puzzle, written as a short async script |

Each chapter is an object with `run(d)`, which plays it from its first spread, so you can jump straight to any of them.

## Credits

- Voices: [Piper](https://github.com/OHF-Voice/piper1-gpl) with the “Cori” voice (LibriVox recordings, public domain), VCTK (University of Edinburgh, CC BY 4.0) and Northern English Male (OpenSLR 83, CC BY-SA 4.0)
- Wood texture: “Wood Table 001” from [Poly Haven](https://polyhaven.com) (CC0)
- Type: Fraunces, Nunito Sans and Caveat (SIL Open Font License; licences in `vendor/fonts`)
- 3D: [three.js](https://threejs.org) (MIT; licence in `vendor`)

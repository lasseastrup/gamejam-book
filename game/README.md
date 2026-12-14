# One More Time: early version

The story, played on and inside a 3D pop-up book. It covers the whole thing, from the cover to the back cover, in five acts and fourteen pages. The voices are free Piper placeholders (see [tools/voice](../tools/voice/README.md)), and the text inks in on the page as it is read.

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
| `src/director.js` | What the chapters script with: say and bark (voice and text), waits for clicks, holds, tiles and pocket items, spreads, page ends |
| `src/text.js` | The poem on the page, pencil to ink in time with the voice, and the captions |
| `src/hud.js` | The word-tile button, the pocket, speech bubbles and the menu |
| `src/sfx.js` | Every sound effect and the music box, synthesized with WebAudio |
| `src/art/kit.js` | The drawing kit: people, props and scenery as SVG |
| `src/story/act1.js` … `act5.js` | One file per act: each page's pieces and puzzle, written as a short async script |

Each chapter is an object with `run(d)`, which plays it, and `enter(d)`, which sets up the button and pocket when you jump straight to it.

## Credits

- Voices: [Piper](https://github.com/OHF-Voice/piper1-gpl) with the “Cori” voice (LibriVox recordings, public domain), VCTK (University of Edinburgh, CC BY 4.0) and Northern English Male (OpenSLR 83, CC BY-SA 4.0)
- Wood texture: “Wood Table 001” from [Poly Haven](https://polyhaven.com) (CC0)
- Type: Fraunces, Nunito Sans and Caveat (SIL Open Font License; licences in `vendor/fonts`)
- 3D: [three.js](https://threejs.org) (MIT; licence in `vendor`)

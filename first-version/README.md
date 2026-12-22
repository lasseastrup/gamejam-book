# One More Time: early version

> This is the **first version** of the game, kept here for reference. Nothing in [`game/`](../game/README.md) uses it, so the folder can go whenever nobody needs it any more. In the paths below, `game/` was the folder this version lived in.

The story, played on and inside a 3D pop-up book that works like a real one: you drag the cover open and drag each page over, everything stands up because the page opens, and after that only you move things, with pull-tabs, flaps and paper wheels. It covers the whole thing, from the cover to the back cover, in five acts and fourteen pages. How the paper engineering works, spread by spread, is in [story/pop-up-design.md](../story/pop-up-design.md). The narrator of the cover and Act I, and mum in Act I, are ElevenLabs voices. Every other line is still a free Piper placeholder (see [tools/voice](../tools/voice/README.md)).

**Play it:** https://lasseastrup.github.io/gamejam-book/ (GitHub Pages; see [On GitHub Pages](#on-github-pages)).

There are no words in the book. What is said floats above it, one or two lines at a time: a line rises into place in pencil and inks in word by word as it is spoken. When the next one comes, the lines scroll up together, and the oldest drifts up and fades out. Characters' lines are in their own colour, and the card of whoever is speaking stirs as they speak.

## How it looks

A hand-made pop-up book on a walnut table by a window. The sun comes through the window's panes, so bars of light and shadow lie across the table and the pages, though never across what matters on a spread: as each page goes over, the window's light slides a little so that its bars miss the cards in it, above all the ones you work by hand. Behind the book the room is softly out of focus: the window, with a sky and a treeline and linen curtains, shelves of books, a plant and fairy lights. Dust drifts in the air and glints only in the sunbeam. The light changes with the time of day in the story (`morning`, `noon`, `afternoon`, `golden`, and `lamp` for nights, when a warm lamp lights the scene from the front and the moon comes in cool from the side), and so do the sky, the room and the fairy lights.

- **Each spread is a shot.** The camera frames every spread like a panel in a picture book: a close-up of Mum's face for peekaboo, a wide shot of the whole kitchen, a two-shot at bedtime. It moves as the page goes over. Every shot keeps a strip of table below the book, so the tabs at the foot of a page sit well clear of the bottom of a phone's screen.
- **The book** has a Delft-blue woven cloth cover, with the title, a swallow, and corner foliage stamped in gold foil. It has a thick block of cream pages. Reflections come from a real room (an HDRI), so the foil and the paper's sheen look real.
- **Every spread is a scene.** A painted backdrop stands along the back of each page (a sky with a scalloped, cloud-shaped top, or a papered wall with a picture or two), low hills with trees stand in front of it outdoors, and the pages are printed with a painted ground: grass and flowers, floorboards and rugs, tiles, sand and sea. The scenery is drawn in code in `src/art/scenery.js`; each spread names its scene, for example `d.spread({ scene: 'nursery', … })`.
- **Every picture is a cut-out card** with a thick cream die-cut border, a little paint grain, light from above, and a cut edge that catches the light.
- **Clear acetate** holds up anything that flies, like the toddler thrown up on page 2, as it would in a real book.
- **A lens.** A last pass over the picture focuses on the book, and things nearer or further blur the way they do through a real lens (from the depth of the scene). It also adds a soft glow to bright things, a warm grade and a gentle vignette (`src/post.js`). On a slow device the game first draws at a lower resolution, then drops this pass, and never steps back up.

### Painted art

Every picture in the game starts as a drawing in code, and any of them can be swapped for a painting. Each drawing has a key (a hash of its SVG); `assets/art/manifest.json` lists the paintings by key, so a painted card replaces exactly that drawing in exactly that state, and everything placed on it stays where it was. A drawing with no painting is drawn as before, so paintings can arrive a few at a time. The grounds printed on the pages work the same way.

The tools are in `tools/paint`:

1. `node tools/paint/harvest.js` plays the whole game with `#harvest` and saves every drawing and ground as a guide picture in `tools/paint/guides/`, named after where it first appears (`p01-mum-1`, `p01-mum-2`, `p04-ground-L`, …), plus `tools/paint/harvest.json`. A drawing keeps its name on later harvests. A card that is redrawn takes its card's lowest free numbers, and a painting that no longer fits its name is removed (git still has it). The harvest also lists drawings the game no longer makes. Run it with the game served locally.
2. `jobs.py` turns the guides into the pictures to paint: one per guide, except that a page's two grounds are painted as one spread (`p10-ground`, so a rug across the spine lines up), a state that only flickers reuses another's painting, and two cards with many near-identical steps (`p11-book`, `p07-city`) are optional. Each request picture is the guide on warm paper at a size image models paint (square, 3:2 or 2:3).
3. Paint them, keeping the pose and framing, and save each as `tools/paint/raw/<name>.png`:
   - in ChatGPT or another chat image tool: `python3 tools/paint/sheets.py` writes the art brief to `story/art-brief/` (committed): `art-brief.md` with everything in one file (the house style, the cast, a note on each spread, and a brief for every picture with its drawing), the same as a page with copy buttons and done ticks (`index.html`), the opener and `cast-sheet.png`. It also writes a zip of it to `tools/paint/sheets/` (not committed), a folder per spread with its briefs in order. Every brief is written into the page itself, so it reads without scripts. Send the opener once per chat, with the cast sheet; later states of a card point back at its first painting in the same chat.
   - or with OpenAI's image model: `python3 tools/paint/paint.py [p01-*]` (it needs API credits). It skips anything the game already has painted. A card's later states are painted with its first painting beside them, and a card that shows someone painted elsewhere (`LIKE` in `prompts.py`: Mum's hands, the kid in bed) is painted with that painting beside it.
   - The pull-tabs are left drawn, as printed card is in a real book.

   `prompts.py` says what each thing is and what each state of it shows, and holds the short prompts for the image API (`python3 tools/paint/prompts.py <name>` prints one). `brief.py` builds the chat briefs from it: the house style, the cast and who each card shows, each spread's scene, and the main colours read from each drawing (`python3 tools/paint/brief.py <name>` prints one; with no name, the opener).
4. `python3 tools/paint/fit.py` lines each painting up with its guide (cut-outs by their outline, panels by finding them on their background, grounds by where they sat), takes out a plain or checkerboard background, writes `assets/art/<name>.webp` and rewrites the manifest. A card is listed only once all its states are painted, so the game never mixes painted and drawn looks on one card.

## Playing

It plays the same with a mouse or on a phone held sideways.

- **Open the book and turn the pages by dragging them.** Take the cover or the page by its edge and pull it over; it has weight and swings. A tap only lifts the edge, to show that it wants dragging, and after a few seconds a hand shows how. Space, Enter or the right arrow turns it for you.
- **Work the paper.** The floating words say what the page wants. Pull a tab out of the page's edge, lift a flap, turn a paper wheel, pull a cord. Drag them as you would in a real book, or tap a tab or a flap and it does the whole move. Wheels, and a few others like the fox's strip on page 3, want working by hand: they go only as far as you drag them, and a tap only tugs at them. If the page wants several things, do them in any order.
- **Paper does what paper does.** A flap falls back when you let go, a tab on an elastic springs home, a wheel turns as far as you turn it and clicks into the nearest notch.
- **Paper never passes through paper.** As a page turns, everything on the spread lies down in layers the way a real book shuts: an open flap lies back against its card, the cards at the back lie on top of the ones in front, nothing goes through another card or a page, and nothing sticks out of the shut book. That's why the tall things stand at the back. Not everything lines up with the wall, though: a card glued to the wall by one upright edge, like a door, stands turned (mum, toward the cot), and folds flat against the wall as soon as the page starts to turn.
- **Stuck?** After 30 seconds without doing what the page wants (not counting time while someone speaks), it glows gold and wiggles.
- **Near is close enough.** A tap or a grab just beside the thing the page wants counts, glowing or not, and so does one on it through something in front of it.
- **Everything else** that stands up still does something when you tap it, but you never need it.
- **Keys:** Space, Enter or the right arrow turns the page, or works the first thing the page wants.
- **On a phone,** hold it sideways. Held upright, the game pauses and asks you to turn it. On iPhone, use Safari’s **Share → Add to Home Screen** from the game’s main URL. If an existing shortcut still shows an old icon, remove that shortcut and add it again.

Act I is built this way throughout. Acts II to V play on the same book (you drag their pages, and they rise with the page), but they still have the earlier tap puzzles, and some pieces still pop up on an open page. They are next to be rebuilt; the plan is in [story/pop-up-design.md](../story/pop-up-design.md).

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
  - `dt=0.3` caps one frame's step, for slow headless browsers.
  - `nopost` turns the last pass (glow, soft focus, grade) off.
  - `cam=x,y,z,lx,ly,lz` moves the camera for the `open` shot (position, then the point it looks at).
  - `vector` ignores the paintings and draws everything.
  - `harvest` records every drawing the game makes, in `window.__harvest` (see Painted art).

  `fast` also turns off the automatic step down in quality, so tests always see the full picture.

  For example, `#start=p7&auto&fast` plays Act III by itself.

### Checking the paper

`node tools/check/folds.js [from] [until]` plays the book by itself (`#auto&fast`) and, every time a page turns, folds both spreads (the one being left and the one arriving) from open to shut in small steps. It lists:

- a card that passes through another card, or swaps places with a card it lies parallel to (it tests the shape of each cut-out, not just its box);
- a card that, tapped (or speaking), gives into another card or the card it's glued to: at each open spread it taps every card at the top of its give, one at a time and then all at once;
- a card that goes through a page;
- a card that sticks out of the shut book (tabs and wheel rims that reach past the page's edge on purpose don't count);
- a card the engine found too big for where it stands (`window.__game.layoutIssues`);
- any error on the page.

It ends with "All clear: no paper passes through paper.", or with what it found (and exit code 1). Run it after moving or resizing a card, with the game served locally. A whole run is slow in a headless browser, so run the acts side by side:

```sh
cd game
python3 -m http.server 8765 &
for r in "cover act2" "act2 act3" "act3 act4" "act4 end"; do node tools/check/folds.js $r & done; wait
```

`from` and `until` are chapter ids (`until` can be `end`). It needs Playwright with Chromium (`npx playwright install chromium`). The rule it checks, and how to place a card so it keeps it, is in [story/pop-up-design.md](../story/pop-up-design.md) (The rule).

### On GitHub Pages

[`.github/workflows/pages.yml`](../.github/workflows/pages.yml) publishes this folder to https://lasseastrup.github.io/gamejam-book/ whenever a push to the default branch changes something in it. The site is the game alone: `tools/` and the notes (`*.md`) are left out. Every path in the game is relative, so it runs from the site's `/gamejam-book/` folder as it does from `localhost`.

- **Setting:** the repository's Settings → Pages → Build and deployment → Source must be **GitHub Actions**.
- **Publishing by hand:** Actions → Publish the game to GitHub Pages → Run workflow.
- **After a push,** the new version is up a minute or two later. Browsers may keep the old files for up to ten minutes; reload to get the new ones.

## How it's put together

| File | What it does |
|---|---|
| `src/main.js` | Start-up, the start screen and the chapter loop |
| `src/stage.js` | three.js renderer, camera and shots, the table, the room (window, sky, curtains, shelves, fairy lights), the sun through the window's panes and where to lay it so its bars miss the cards, the room's reflections (HDRI), dust in the air, light moods (`morning` … `dark`), tweens, the automatic quality step |
| `src/post.js` | The last pass: a lens with depth of field from the scene's depth, glow, warm grade, tone mapping, vignette and grain |
| `src/book.js` | The book: the cover and pages as hinged frames that the reader drags over, with weight and inertia; opening and closing |
| `src/paper.js` | Paper, book cloth, page edges, and cover texture creation |
| `src/cover-art.js` | The cover foil design and shared Home Screen icon motif. Serve the game locally and open `tools/cover-icons.html` to export icons. |
| `src/pieces.js` | Pop-up pieces: SVG art cut out as paper cards on V-folds, folded across the gutter, glued flat, standing on another card or hinged to it like a door, all driven by the page's angle; every card folds parallel with the backdrop, so the spread shuts in layers with no card going through another (a card too big for where it stands is listed in `window.__game.layoutIssues`); a tapped card gives a little, only the way there's room and only as far (it measures the room against the cards around it first); clear acetate strips; a picture printed on a card's back |
| `src/movables.js` | The parts the reader works by hand: pull-tabs, cords and chains, flaps (on an elastic if need be), and paper wheels (volvelles) and arms on a pivot, each with a drag and a tap (a tab can be drag-only, and click into place at its ends) |
| `src/director.js` | What the chapters script with: spreads and their shots, tabs, flaps and wheels and waiting for them, say and bark (voice and floating text), taps and what glows, forgiving hit tests, hints, page ends |
| `src/text.js` | The floating lines: pencil to ink in time with the voice, act titles, found words flying up out of the book, the phrase that grows tap by tap |
| `src/hud.js` | The layer over the 3D view: the veil behind the floating lines, the start screen and the menu |
| `src/sfx.js` | Every sound effect and the music box, synthesized with WebAudio |
| `src/art/kit.js` | The drawing kit: people and props as SVG |
| `src/art/painted.js` | Paintings that stand in for drawings, by key, and the harvest of drawings to paint over |
| `src/art/scenery.js` | The scenes: painted skies, walls and hills as SVG, and the grounds painted on the pages |
| `tools/paint/` | Harvest guides, write the art brief and request sheets, paint over them, fit the paintings (see Painted art) |
| `tools/check/` | Checks the paper: plays the book by itself and folds every spread shut at each page turn, looking for paper that passes through paper (see Checking the paper) |
| `src/story/act1.js` … `act5.js` | One file per act: each page's pieces and puzzle, written as a short async script |
| `assets/room/` | The room's reflections: Poly Haven's "Kiara Interior" HDRI, small and warm-graded, as base64 text, because not every host serves `.hdr` files (the artifact host doesn't). The `.hdr` itself is in `tools/room/`; after changing it, run `base64 -w0 tools/room/kiara_interior-warm.hdr > assets/room/kiara_interior-warm.hdr.b64.txt` |
| `vendor/addons/` | three.js add-ons: the HDR loader and rounded boxes |

Each chapter is an object with `run(d)`, which plays it from its first spread, so you can jump straight to any of them.

## Credits

- Voices: the narrator of the cover and Act I, and mum in Act I, by [ElevenLabs](https://elevenlabs.io); the rest by [Piper](https://github.com/OHF-Voice/piper1-gpl) with the “Cori” voice (LibriVox recordings, public domain), VCTK (University of Edinburgh, CC BY 4.0) and Northern English Male (OpenSLR 83, CC BY-SA 4.0)
- Wood texture: “Wood Table 001” from [Poly Haven](https://polyhaven.com) (CC0)
- Room reflections: “Kiara Interior” HDRI from [Poly Haven](https://polyhaven.com) (CC0), shrunk and warm-graded
- Type: Fraunces, Nunito Sans, Caveat and Dancing Script (SIL Open Font License; licences in `vendor/fonts`)
- 3D: [three.js](https://threejs.org) (MIT; licence in `vendor`)

# How the book works: pop-up design

> This belongs to the **first version** of the game (now in [`first-version/`](../first-version/README.md)). The game as it is now is described in [next-level.md](next-level.md).

This is the paper engineering behind *One More Time*: what real movable books do,
how the game copies them, and how each spread is built. It replaces the
"pop-ups appear when you tap" rules in `puzzles.md` wherever they disagree.

## The rule

**Things stand up because the page opens.** A real pop-up is driven by the
page: the reader opens the spread and the paper inside it rises with the
page. After the page has landed, nothing appears, pops or slides by itself.

**After that, only the reader moves things.** Every change on an open page is a
mechanism the reader works by hand: a tab to pull, a flap to lift, a wheel to
turn, or an arm to swing. Each one is big enough for a fingertip.

**Paper does what paper does.** A flap falls back when you let go. A tab with
an elastic springs home, and one without stays where you leave it. A wheel
turns only as far as you turn it, and clicks into the nearest notch when you
let go. Everything folds flat when the book closes, inside the
page edges.

**Paper never passes through paper.** As a spread shuts, every card leans
forward at the backdrop's own angle, so they all stay parallel to the backdrop
and to each other, like the flats of a toy theatre folding down one onto the
next. None of them can pass through another card, through the backdrop or
through a page. That only works if each card fits where it stands:

- It stands in front of the backdrop, and in front of the hills if there are
  any. Nothing stands behind them.
- It stands at least its own height (and a little) behind the page's front
  edge, because that is where its top lands when it lies down. So tall things
  stand at the back, near the wall, and only low things stand at the front.
- It stays on its own page, clear of the gutter and of the outer edge. A card
  that has to stand across the gutter is a V-fold.
- What it carries counts: a child held up on someone's hands makes them taller,
  and the two together must fit.
- A card glued onto a V-fold away from its crease is glued to one half of it,
  and turns with that half as the V closes (the kid in dad's hands). Only a
  card on the crease itself folds down the middle with it.
- Only a low card at the very front (a tuft of grass) may lean back instead,
  where nothing comes down on it.
- Not everything has to line up with the wall: a room where everything faces
  the front looks flat. A card standing on its own can only turn a few degrees
  (turned in toward the gutter, it falls back into the wall; turned further out
  than the wall, it leans slower than the wall, and the wall comes down on it).
  To turn a card properly, glue it to the wall by one upright edge, like a door
  or the side wall of a room (`door`, `swing`). Its fold is creased to stand
  open. The floor pushes it flat against the wall as soon as the spread starts
  to shut, and it springs open again as the page lands. Mum on Peekaboo stands
  like this, turned toward the cot.
- Shut, the cards lie in the order they stand, the one at the back on top. A
  card's `layer` (how high it lies in the stack) must never put a card in front
  above one behind it, or the two change places on the way down.
- An open flap lies back against its card as soon as the spread starts to shut,
  and it never opens so far that it hangs past the page's edge. A leaf of the
  little book is pressed flat between the pages as they close, and a picture
  glued to a card lies flat on it.
- A card you tap, or one that is speaking, gives a little on its fold and
  springs back, only ever the way there's room. A card standing on the page
  nods the way it lies down. A door, or a flap, opens a little further (a flap
  that's wide open closes a little instead). Anything glued on another card
  lifts off it, never further than it stands off it. Nothing gives toward what
  it's glued to: mum's hands never touch her face, and a door that is tapped
  doesn't tip into the floor (the floor would push it shut). The backdrop,
  held at the spine by its other half, doesn't give at all. And it gives only
  as far as there's room: before it moves, the engine turns it through its
  give, in small steps, against the cards around it, and stops it well short
  of the first it would touch. The window that stands close behind you on
  pages 8 and 10 gives a little less, and the pantry door on page 2, with the
  cuckoo clock's corner 3 mm in front of it, hardly gives at all.

A card that doesn't fit is listed in `window.__game.layoutIssues` (and warned
about in the console), and `game/tools/check/folds.js` plays the book and
folds every spread shut at every page turn to prove that nothing passes through
anything, or sticks out of the shut book. At each open spread it also taps
every card, one at a time and then all at once, to prove that no give takes a
card into anything, not even the card it's glued to.

**The reader turns the pages.** You drag the cover open and drag each page
over by its edge, and the page has weight and swing. A tap only lifts the
page's edge a little, to show that it wants dragging; after a few seconds a
hand shows how. Space, Enter or → turns it for you.

## What real paper engineering does

Research notes. The sources are listed at the end.

| Mechanism | How it works in a real book | In the game |
|---|---|---|
| **V-fold** | A card glued across the gutter at an angle. Opening the spread pushes it up and out; the angle of the glue lines sets how far it leans. | `mount: 'vfold'`: a card folded down the middle, straddling the gutter (dad, the act marks). The default, `mount: 'wing'`, is a card on its own small V-fold on one page. Every one folds at the backdrop's angle (100°), so they all lean forward together as the spread shuts and lie down in layers (see The rule). |
| **Parallel fold (layer)** | A box scored parallel to the spine lifts a flat plane off the page. Several of them make layered scenery at different depths. | The backdrops: the sky or wall stands on the crease (`crease: true`), and the hills are a second layer just in front (`layer: 1`). Both rise with the page, and every other card on the spread folds parallel with them, in front of them. |
| **Door / side wall** | A card glued to a wall or a standing card along one upright edge, its fold creased so it stands open at an angle, like a door ajar or the side wall of a room. The pages push it flat against its wall as the book shuts, and the crease opens it again. | `door: 'left'` or `'right'` (the edge that's glued) and `swing` (degrees) on a card with a `parent`. As the spread shuts, the floor pushes it flat against the wall (`_room`), and it springs back open as the page lands. Mum on Peekaboo is glued to the right-hand wall by her near edge, turned 60° toward the cot. |
| **Pull-tab** | A paper strip in a slot. Pulling it slides, turns or changes something. Some have an elastic and spring back; some stay. | `d.tab({ edge, travel, spring, onMove })`: a strip out of the page's edge. `d.tab({ parent })`: a cord or chain hanging off a card. |
| **Lift-the-flap** | A hinged paper door over a hidden picture, printed on both sides. It falls back when let go unless it is folded past upright; one with an elastic behind it springs back shut whichever way it hangs. | `d.flap({ hinge, tapTo, hold, max, spring })`. Gravity, a little stiffness, and a fall back to shut; `spring` is the elastic. The card's art can give a `back` drawing for its other side, drawn in line with the front (each point right behind the same point of the front). |
| **Volvelle** | A paper wheel on a rivet. Turning it shows a new picture through a window, with notches to stop at. | `d.wheel({ stops })`: drag it round and it turns with the finger, only as far as the finger goes; let go and it clicks into the nearest notch. A tap only tugs it the way it turns (`tap: true` lets a tap turn it on a notch). A wheel under the page (`under: true`) is pushed along the rim that shows at the page's edge. |
| **Swinging arm / pivot** | A linkage on a pivot, often driven by the spine, swings a figure across the spread. | `d.wheel({ range })` used as an arm; `d.swing(arm, end)`. |
| **Clear acetate** | Clear plastic strips hold up things that should look like they float: a thrown child, a bird, a cloud. | `strip: { len }` on a card: a clear strip under it, catching the light. |

## The engine

- `book.js`: the cover and pages are hinged frames. The reader drags them
  (`armTurn`), with inertia, a little overshoot and a landing. `newSpread()`
  makes the spread under the page being turned, and its angle drives every
  pop-up in it.
- `pieces.js`: cards on mounts (`wing`, `vfold`, `flat`, or a `parent` card).
  `stand: true` makes a child card stand up with the page, folding with the
  layers (the fox on his strip). `strip` adds clear acetate. Every card folds
  at the backdrop's angle; `_fitAlpha` checks that it fits in the shut book and
  lists it in `layoutIssues` if it doesn't. As a spread shuts, the gaps between
  the layers close up with it (`squeeze`, `_press`), and an open flap, a leaf
  or a door is pushed flat between the pages (`_room`). `door` glues a child
  card to its parent by one upright edge, standing open `swing` degrees; it
  springs back open when there's room again. `poke()` (a tap, a spoken line, a
  hint) makes a card give: `_give` picks the way (away from what it's glued
  to), `_clear` measures how far there's room, at most `SHAKE` (about 4°).
- `movables.js`: `PullTab`, `Flap` and `Wheel`. Each takes a drag. A tap does
  the whole move on a tab or a flap, and only tugs a wheel or a `tap: false`
  tab. Each reports `pulled`, `back`, `opened`, `closed`,
  `stop` or `swung`. A flap lies pressed flat while its page is still turning.
- `director.js`: `d.tab`, `d.flap` and `d.wheel` make them. `d.pull`,
  `d.lift`, `d.turnWheel` and `d.swing` wait for the reader to do it, with the
  hint glow after 30 seconds. `spread({ shot })` picks the camera for the
  spread, and `spread({ onTurn })` runs as the page starts over.
- `stage.js` and `post.js`: the room and the lens (see "The room and the
  light" below).

Page scripts build everything in a spread *before* the reader turns to it, so
it rises with the page. `d.rise()` on an open page is the old way: Acts II to V
still use it in places, and the rebuild below takes it out.

## Shots

Each spread is framed like a panel in a picture book: a close-up, a wide shot,
a two-shot. The camera moves as the page goes over.

| Shot | Used for |
|---|---|
| `close` | Faces and hands: Peekaboo, where mum's face fills the page. |
| `wide` | The whole room or the whole pier: The Top of the World. |
| `two` | Two people and what is between them: bedtime in The Fox on Page Four. |
| `open` | The whole spread from the reader's seat: act cards and most of Acts II to V. |
| `high` | A moment: the camera tilting up for the big throw on page 2. |

Every shot keeps a strip of table below the book's front edge, which sits at
about 75–82% of the way down the frame. So the tabs at the foot of a page are
well clear of the bottom of a phone's screen, and the tabs on the sides clear
of its edges.

## The room and the light

The book lies on a wooden table by a window at golden hour.

- The sun comes through a four-by-four paned window, so the light on the table
  and the pages has bars and a soft edge (`windowCookie`).
- The bars never fall across the things that matter. Before the reader can turn
  to a spread, the director samples the cards in it (what you work by hand
  counts most, then what you can tap, then the rest) and finds the smallest
  slide of the window's light that leaves them in clear sun
  (`stage.lightShiftFor`). As the page goes over, the light slides there
  (`stage.slideLight`), so the bars still cross the table and the open floor of
  the page, but not mum's face or the tab you need.
- Through the window you can see a sky and a treeline, with linen curtains.
  Behind the book are shelves of books, a plant and fairy lights, all softly out
  of focus.
- The room's reflections come from a warm-graded HDRI ("Kiara Interior" from Poly
  Haven, CC0). That is what makes the gold foil and the paper sheen look real.
- Dust drifts in the air. It glints only inside the sunbeam and blurs when it is
  off the focus plane.
- The lens focuses on the book. Depth of field comes from the depth buffer, and
  near and far things blur the way a real lens blurs them. A little colour
  fringing shows only in the deep blur.
- Each mood (morning, noon, golden, lamp, dark) sets the sun, the sky, the room,
  the fairy lights and the dust together.

## The cover and Act I

**The cover.** Drag the red cloth cover open by its edge.

**Act I card: !** The exclamation mark is a V-fold across the gutter, so it
stands up as the cover opens. A pull-tab at the foot of the page (with an
elastic) makes it jump, and you shout it.

**1 · Peekaboo** (close-up, morning)
- Right: mum as a big portrait bust, her face behind her hands. She's glued to
  the wall by her near edge, like a door, and stands turned toward the cot; as
  the spread shuts, the floor folds her flat against the wall. Her forearms
  and hands are a **flap** hinged at her elbows, with an elastic behind it.
  Fold them down and there she is (BOO), her arms out and her palms up (the
  palms are printed on the back of the flap). Let go and the elastic brings
  them back up over her face. Folding them down tips the baby over laughing.
- Left: the crib, with the baby in it. The blanket is a **flap**: lift it for
  the cat. Behind the crib is a mobile, with a night-sky **volvelle** on its
  hub: turn it to bring the moon out from behind the cloud.

**2 · The Top of the World** (wide, morning)
- The fridge door is a **flap**, and the cuckoo clock's chain is a **pull
  cord**: pull it and the bird pops up over the roof and sings. They are toys,
  there to play with, and the story doesn't wait for them. The two new words,
  ONE and TIME, are only said: nothing flies up out of the picture.
- Dad is a V-fold across the gutter. You stand on his hands, on a clear
  **acetate strip**. The **pull-tab** at the foot of the page (with an elastic)
  throws you up. Let go and you land back in his hands.
- For the last throw the camera tilts up to follow you.

**3 · The Fox on Page Four** (close on the left page, then a two-shot; lamp light)
- Left: mum reads the little book, a board book open on a stand. Its three
  leaves are cards of their own, hinged at its spine, and a **volvelle** under
  the page edge turns them: each notch carries one leaf over, the way a cam
  inside the page would, with a swish and a soft slap as it lands. It turns
  only as far as your thumb pushes its rim, so a short push turns one leaf and
  a long one all three; a tap only tugs it. Four
  spreads: cloud and sun, two hills, a hole and a tree, then page four: HELLO
  AGAIN, and the fox's den, empty. Nothing is redrawn. Every picture is printed
  on a leaf (front and back) or on the book under the leaves, and when the
  spread shuts the leaves fold flat with it.
- The fox hides behind the toy box, standing on a long **sliding strip** in a
  slot. Only its tab moves him: drag the tab out of the left edge of the page
  (a tap just tugs it, and he is not a handle himself). The strip does not
  spring back, and it clicks into place at each end. He slides out to stand
  beside the book, by his den.
- Right: you in bed. A **pull-tab** on the right edge sits you up, and springs
  back to lie you down. The lamp's **cord** turns the lamp down for sleep.

## Acts II to V: the rebuild

They play on the new book now: you drag their pages, they rise with the page,
and they are lit and framed the new way. They still have the old tap puzzles,
and some pieces still pop up on an open page. Each act will be rebuilt like
Act I. This is the plan.

| Spread | Shot | Mechanisms |
|---|---|---|
| Act II card: ? | open | The question mark on a V-fold. A tab uncurls it. |
| 4 · The Pier | wide (the reference's pier panel) | A month **volvelle** on the lamp post (APRIL to JUNE, and the ice melts). Your walk to the end of the pier is a **sliding strip** along the boards. The jump is a **pull-tab** on acetate, and your friends are a layer behind. A wave tab makes the splash. |
| 5 · The Bike Shed | close two-shot | The kiss is a **pull-tab** (noses, then not). The bike bell is a **lever**. The shed door is a **flap**. Your hand turns palm up on a **pivot**. |
| 6 · All of Them | wide | The dancers are a V-fold. A **volvelle** in the phone plays the song again. The chairs go up on a **parallel fold** when the page is turned back to. The vow's three words are under **flaps**: the menu card, the speech bubble and the rota. |
| Act III card: . | open | The full stop on a V-fold. |
| 7 · One More Push | close | The hand is a **flap** to hold. The city in the window lights up on a **volvelle**, a window at a time. |
| 8 · The Bottom of the Sky | wide, low | It mirrors page 2: you are the dad now. The **pull-tab** throws, on acetate. A season **volvelle** turns spring to winter. The laptop is a **flap**. The groan is a fold-out bubble. |
| 9 · Nobody Rings a Bell | wide, tracking | A long **pull-tab** runs the road under a window, and each stop is a picture on the strip. The glovebox and the drawer are **flaps**. The swing is a **swinging arm**. |
| 10 · Full Stop | close | The lift is a stiff **pull-tab** that you hold. The fold in the gutter opens a tiny **V-fold** scene. |
| Act IV card: , | open | The full stop and a small hand on a **pull-tab** that tugs out a comma. |
| 11 · Read It Again | two-shot | The fox book's leaves turn on a **volvelle**, as on page 3. A loose page is a **flap** to tape. The roll of tape is handed over on a **sliding strip**. |
| 12 · The Best Lie There Is | wide | The throw on acetate again. The glasses are a **flap**. The speech bubble folds away. |
| Act V card: … | open | Three dots on three V-folds of rising height. |
| 13 · The Last One | close | The window, the lamp, the raincoat and the hand: each one a **flap** with its echo under it. The little box from page 6 is a **flap**, and the kiss is a **pull-tab**. |
| 14 · One More Breath | very close | One **pull-tab** for breathing. Pull it to breathe in, and a memory rises on a **layer**; let go to breathe out. |
| The back cover | open | The fox on a V-fold, and the book closes. |

## Painting new pieces

New drawings are painted with the same pipeline as before:
`node tools/paint/harvest.js`, then `paint.py`, then `fit.py` (see
`game/README.md`). A card that was redrawn gets fresh numbers
(`p01-mum-1`, …). Its old painting is removed, because it no longer fits the
new drawing.

## Sources

- Pop-Up Geometry (Cambridge), V-folds and rotary motion: https://www.cambridge.org/core/books/popup-geometry/vfolds-and-rotary-motion/925307C697415D8F13F12C36906EC4F7
- Pop-Up Geometry, excerpt: https://assets.cambridge.org/97810090/98403/excerpt/9781009098403_excerpt.pdf
- Pop-Up Geometry, parallel folds: https://www.cambridge.org/core/books/abs/popup-geometry/parallel-folds/47EC149622BF66F3A762B62FF53066A4
- Georgia Tech Paper Museum, the physics of paper engineering: https://paper.gatech.edu/index.php/kinetic-joy/physics-paper-engineering
- Georgia Tech Paper Museum, movable mechanisms: https://paper.gatech.edu/index.php/kinetic-joy/movable-mechanisms
- Smithsonian Libraries, Fold, Pop, Pull, Turn (brochure): https://library.si.edu/sites/default/files/pdf/general_pages/FPPT_brochure.pdf
- Books for Keeps, movables and their use in children's books: https://booksforkeeps.co.uk/article/movables-paper-engineering-techniques-and-their-use-and-development-in-childrens-books/
- Tao Ju's group (Washington University), a geometric study of V-style pop-ups: https://www.cs.wustl.edu/~taoju/research/vpopup_small.pdf

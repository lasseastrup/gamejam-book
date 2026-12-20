# Build *One More Time*: a voiced poem played inside a 3D pop-up book

You are going to build a small, finished, beautiful web game from scratch. Everything you need is in this brief. Read all of it before you start. Section 3, "The book must feel real", matters more than anything else, and section 13 lists mistakes that have already been made once, so you don't make them again.

## 1. What it is

*One More Time* is a poetic, voiced story about a whole life, played on and inside a 3D paper pop-up book that lies on a table in a sunlit room.

**The idea in one breath:** three words follow you through your whole life. A kid shouts them. A teenager asks them. A parent hears them go quiet. A grandkid gives them back. And right at the end, you say them one more time.

**The shape:** the words never change. The punctuation does.
**ONE MORE TIME!** → **One more time?** → **One more time.** → **One more time,** → **One more time…** → **ONE MORE TIME!** (the replay)

- A narrator performs the poem out loud, slam-poetry style: rhythmic, funny, warm, and in the end heartbreaking. The jokes are load-bearing.
- It is told in the second person. The player is "you" all the way through, from a baby to a very old person.
- It runs in a web browser, 16:9 and in full 3D (three.js). It plays with a mouse, or by touch on a phone held sideways.
- The guiding word is **realism**. The book should feel like it could exist in real life: a hand-made movable book from a very good children's publisher. The room, the light and the air around it should be real too, and a little magical.
- It's a game-jam game: gentle, never hard, about 20 minutes long, and finished and polished rather than big.

## 2. The story

The full poem is at the end of this brief (Appendix A). If it is there, use it word for word: it is the narration, and every spread is built around it. If it isn't there, write it yourself from this section: a slam poem in five acts, one spread per stanza group, performed by the narrator, with the short character lines given in section 7.

### The chapters

Each chapter is one spread of the book (two facing pages), or an act card. Each has an id the code and the tests use.

| id | Chapter | Setting | Shot | Light |
|---|---|---|---|---|
| `cover` | The cover | The closed book on the table | open | morning |
| `act1` | Act I — **!** *a demand. a delight.* | Card: a spring meadow at dawn | open | morning |
| `p1` | 1 · Peekaboo | The nursery | close | morning |
| `p2` | 2 · The Top of the World | The kitchen and hall | wide, then high | morning |
| `p3` | 3 · The Fox on Page Four | A child's bedroom | close on the left page, then two-shot | lamp |
| `act2` | Act II — **?** *a question. a dare. a held breath.* | Card: a summer day | open | noon |
| `p4` | 4 · The Pier | A wooden pier over the sea | wide | noon |
| `p5` | 5 · The Bike Shed | A tin-roofed bike shed in the rain | close two-shot | afternoon |
| `p6` | 6 · All of Them | A wedding hall at two in the morning | wide | lamp |
| `act3` | Act III — **.** *a decision. a goodbye you finally get to hear.* | Card: sunset | open | golden |
| `p7` | 7 · One More Push | A hospital room at night | close | lamp |
| `p8` | 8 · The Bottom of the Sky | The same kitchen as page 2, more cluttered | wide and low | morning |
| `p9` | 9 · Nobody Rings a Bell | A road looped through a park | wide, tracking | afternoon |
| `p10` | 10 · Full Stop | The kitchen again | close | golden |
| `act4` | Act IV — **,** *a comma. the sentence wasn't over after all.* | Card: autumn | open | afternoon |
| `p11` | 11 · Read It Again | The good armchair by the window | two-shot | afternoon |
| `p12` | 12 · The Best Lie There Is | The kitchen again, three generations | wide | golden |
| `act5` | Act V — **…** *a promise kept. a sentence trailing off into somebody else's mouth.* | Card: night | open | lamp |
| `p13` | 13 · The Last One | An old couple's bedroom at night | close | lamp |
| `p14` | 14 · One More Breath | The same room | very close | lamp |
| `back` | The back cover | Dark, then morning | open | dark, then morning |

### Who's who

- **You**, the player. You grow up through the whole book, and blue is your colour all the way through.
- **Your person**: the one you meet at sixteen in the bike shed and stay with to the end. They never get a name or a pronoun; they are the one in the yellow raincoat, so every player can see their own person in them. The narration never uses a pronoun for them. From page 5 to the last page, that yellow raincoat is the brightest thing in the book.
- **Mum** and **Dad**. **Your kid**, who is "they". **Your grandkid**, who calls you "Granddad".
- **The fox** from the bedtime book, who shouts HELLO AGAIN on page four, every time.

### The threads

- **The kitchen is the spine.** Pages 2, 8, 10 and 12 are the same kitchen and the same paper sky on its stalk, three generations deep. Build it once and age it.
- **The book and the room get older.** The pages start crisp and bright and get softer, creased, yellowed and taped. The room moves through one day: morning for childhood, noon for youth, afternoon for the middle, golden hour for old age, a bedside lamp at the end, then dark, then morning again for the back cover.
- **Echoes** come back so that they can land:
  - "What goes away comes back": pages 1 and 14, and the back cover.
  - "Last one" (he's lying): pages 2, 8, 10 and 12.
  - "Groans like an old door, and does it anyway": pages 2 and 12.
  - "Somebody has to say yes": pages 3, 4, 5, 9 (the no), 11 and 13.
  - The fox on page four: pages 3, 11, 13 and 14, and the back cover.
  - "Every time you've got left": pages 6, 7 and 13.
  - A song that ended: pages 6 and 14.
  - The yellow raincoat: pages 5, 6, 7 and 13.
  - Tuesday: pages 6, 9 and 10.
  - Three little words: the cover and page 13.
- **The player is always the one who lets go,** including the last time.

## 3. The book must feel real

This is the heart of the game. Hold every spread to these rules.

**Things stand up because the page opens.** In a real pop-up book the paper is driven by the page: you open the spread and everything inside it rises with the page. So build each spread completely before the reader turns to it, and drive every pop-up from the angle of its page:

- **V-folds**: cards glued across the gutter, or on a small V of their own on one page, that rise and lean as the spread opens.
- **Parallel folds**: layers that lift flat scenery off the page at different depths (a sky or a papered wall at the back, low hills in front of it).

**Paper never passes through paper.** As a spread shuts, every card leans forward at the backdrop's own angle (a V-fold at about 100°, a little past square to the spine), so they all stay parallel to the backdrop and to each other and lie down in layers, like the flats of a toy theatre folding one onto the next. Nothing passes through another card, through the backdrop or through a page at any moment of a page turn, and nothing pokes out of the closed book. That decides where everything can stand:

- Every card stands in front of the backdrop (and in front of the hills, outdoors). Nothing stands behind it, where it would be hidden anyway.
- A card stands at least its own height (and a little) behind the page's front edge, because that is where its top lands when it lies down. Tall figures stand at the back, near the wall; only low things stand at the front.
- A card stays on its own page, clear of the gutter and the outer edge. Anything that stands across the gutter is a V-fold.
- What a card carries counts: a child held up in someone's hands makes the two of them one tall card, and it must still fit.
- Only a low card at the very front, like a tuft of grass, may lean back instead, where nothing comes down on it.
- Not everything lines up with the backdrop: a room where everything faces the front looks flat. A card standing on its own can only turn a few degrees, so to turn a figure toward someone, glue it to the wall by one upright edge, like a door or the side wall of a room, with its fold creased to stand open. The floor pushes it flat against the wall as soon as the spread starts to shut, and it springs open again as the page lands.
- Shut, the cards lie in the order they stand, the one at the back on top. Whatever sets how high a card lies in the stack must never lift a card in front above one behind it, or the two swap places on the way down.
- An open flap lies back against its card as the spread starts to shut, and never opens so far that it hangs past the page's edge. A leaf of a little book is pressed flat between the pages as they close.
- A card you tap, or one that is speaking, gives a little on its fold and springs back, only ever the way there's room: a standing card nods the way it lies down, a door or a flap opens a little further, and anything glued on a card lifts off it. Nothing gives toward what it's glued to, and nothing gives further than there's room: measure it against the cards around it first, in small steps (a thin card can be passed right through between two looks far apart).

Write a check that proves it: fold every spread from open to shut in small steps, and test every pair of cards, and every card against the pages and the page edges. At the open spread, tap every card too, and test what moves against everything, the card it's glued to included.

**After the page has landed, nothing appears, pops, slides, flips or changes by itself.** Every change on an open page is something the reader does with their own hand to a paper mechanism.

**The mechanisms, and how real paper behaves:**

| Mechanism | How it works | How it behaves |
|---|---|---|
| **Pull-tab** | A paper strip in a slot, sticking out of the page's edge. Pulling it slides, lifts or turns something. | One with an elastic springs home when you let go, and one without stays where you leave it. Pulled further, it goes further. It can be stiff. |
| **Cord or chain** | A tab hanging off a card (a lamp cord, a cuckoo clock's chain). | The same as a pull-tab. |
| **Sliding strip** | A long strip in a printed slot that carries a figure along it. | It moves only when you drag its tab, and it clicks into place at each end. A tap only tugs it. |
| **Flap** | A hinged paper door over a hidden picture, printed on both sides. | It has weight and a little stiffness. It falls back shut when you let go, unless it is folded past upright. One with an elastic behind it springs shut whichever way it hangs. A flap lies pressed flat while its page is still turning. |
| **Volvelle (wheel)** | A paper disc on a rivet. Turning it shows new pictures through a window, or drives something else, with notches to stop at. A wheel can sit under the page, with only its rim showing at the page's edge for a thumb to push. | It turns only as far as the finger turns it: the rim follows the finger. Let go and it clicks into the nearest notch. It never jumps on by itself, and a tap only gives it a small tug the way it turns. |
| **Pivot or swinging arm** | A card on a pivot: an arm, a head, a swing. | It turns as far as you turn it. |
| **Lever** | A small paper lever, like a bike bell's. | A flick, and back. |
| **Acetate** | A clear plastic strip that holds up anything that should look like it floats: a thrown child, a jumping teenager, a bird. | It catches the light. |

**No magic swaps.** A printed picture never redraws itself: no face changing expression, no word changing, no season changing, no page of a little book swapping its picture. If a picture has to change, a mechanism the reader works must change it, in a way a real book could:

- a window in the card with a volvelle behind it;
- a slat that slides behind a window;
- a flap printed on both sides;
- a real leaf that turns over;
- a card that turns on a pivot.

One mechanism may drive several things at once, as in real books. For example, one pull-tab can throw the child and, at the stiff end of its travel, slide Dad's groaning face into his face's window.

**Nothing flies out of the pictures.** No words lift off a fridge or a clock. There is no lettering in the book except what would really be printed on the things in it: magnets on a fridge, a menu card, a month sign, the little fox book's HELLO AGAIN.

**Characters are not handles.** You never drag or tap a figure to move it. You work the tab, strip or flap that moves it, just as you would in a real book. The one thing a tap on a character does is make them say their line, when the page wants them to speak. It never moves the paper.

**The reader turns the pages.** Drag the cover open, and drag each page over by its edge. A page has weight, inertia, a little overshoot and a soft landing, and you can drag it back. A tap on a page only lifts its edge a little, to show that it wants dragging. If nothing happens for a few seconds, a hand shows how. Space, Enter or → turns it for the player.

**The two exceptions.** The book moves by itself only twice:

- At the very end, once the player lets go of the last breath, the pop-ups fold down one by one and the book closes, gently.
- On the back cover, it falls open at the fox's page when the player opens it again.

## 4. How it plays

- **One pointer: mouse or touch.** A drag takes hold of a mechanism and moves it. A tap is a quick press: under about 450 ms, and moving less than about 7 px.
- **Taps:**
  - A tap on a tab or a flap does its whole move, so a tap is never a dead end.
  - A tap on a wheel or a sliding strip only tugs it the way it goes. These want working by hand.
  - A tap on a character makes them speak, when that is what the page wants.
- **One thing at a time, or a few in any order.** Nothing has to be done in a set order across a group. There is no inventory: nothing is picked up and carried.
- **No holding, and no skill tests.** Nothing is timed, nothing needs quick reactions, and nothing needs a finger kept down. Three moments are about holding on: a hand on page 7, the last lift on page 10 and the last breath on page 14. They are played one pull or one tap at a time, and the page waits as long as the player likes before the next one. A player who drags a tab out may keep it there as long as they like, but nobody has to, and letting go never fails.
- **The poem is the hint, and the glow is for when you're stuck.** Nothing glows at first. After 30 seconds without doing what the page wants (not counting time while someone is speaking), the thing it wants glows with a soft gold halo around its outline and wiggles. It wiggles again every six seconds. Missed taps don't bring the hint any sooner.
- **Near is close enough.** A tap or grab within a fingertip of the thing the page wants counts, glowing or not: 44 points, or 4% of the screen height if that's bigger. So does a tap on it through anything standing in front of it.
- **Everything else that stands up** answers a tap with a small sound or a little give, but you never need it.
- **Toys are welcome,** like the fridge door and the cuckoo clock on page 2: there to play with, and never waited for.
- **Page ends.** When a page is done, its corner lifts slightly, and you drag it over.
- **Keys.** Space, Enter or → turns the page, or works the first thing the page wants: a tab's whole pull, or one notch of a wheel.
- **On a phone,** the game plays held sideways. Held upright, it pauses and shows a "turn your phone" picture. Every target is at least a fingertip across.
- **Start screen:** "One more time", *a life in a pop-up book*, a button (Open, or Continue), and "Best with sound". There is a small menu in the top right corner, with the chapters (jump anywhere) and sound on or off.
- **The difficulty curve** is easy at the start, rises gently and is easy again at the end. Out of five, nothing goes above three. Most pages take a minute or two.

```
Act         I          II          III            IV         V
Page     1  2  3    4  5  6     7  8  9  10      11 12     13 14
         ▂  ▂  ▃    ▄  ▅  ▅     ▃  ▆  ▆  ▄       ▃  ▂      ▂  ▁
```

## 5. The words on screen

- **There are no words in the book** (see section 3). What is said floats above the book.
- **One or two lines at a time** hang in the air near the top of the frame, over the room and never over the book. A soft dark veil behind them keeps them readable.
- A line rises into place in pale pencil, then **inks in word by word, in time with the voice**, from each word's start time.
- When the next line comes, the lines **scroll up together**: the older one dims, and the oldest drifts up out of the air, fading and blurring as it goes. Lines that are done fade away the same way, and a new line waits until they have gone. **Lines never overlap and never cover the book.**
- **Who's speaking** shows in the colour of their line (each character has a colour, see section 6), not in any movement of their card.
- **Type:**
  - The narration is in an elegant italic serif (Fraunces Italic).
  - Characters' lines are in the same serif, semibold, in their colour.
  - Shouts are in heavy rounded capitals (Nunito Sans ExtraBold).
  - Soft, sleepy lines are small italics.
  - Act titles are a letterspaced "ACT I" with an italic subtitle under it.
  - The cover's title is a script (Dancing Script) in gold foil.
  - Caveat is a handwriting face for anything handwritten.
  - Self-host the fonts (all are under the SIL Open Font License).

## 6. The look

If reference pictures of the look are attached to this brief, match them. In words: a cosy, golden, painterly pop-up book, photographed in a real room.

**The room.**

- The book lies on a walnut table by a window.
- The sun comes through a window with four-by-four panes, so bars of light and shadow, with soft edges, lie across the table and the pages.
- **The bars never fall across the things that matter.** Before the reader can turn to a spread, look at the cards in it: what you work by hand counts most, then what you can tap, then the rest. Find the smallest slide of the window's light that leaves them in clear sun, and slide the light there as the page goes over.
- Through the window there is a sky and a treeline, with linen curtains. Behind the book are shelves of books, a plant and fairy lights, all softly out of focus.
- Reflections come from a real interior HDRI, small and warm-graded. They are what make the gold foil and the paper's sheen look real.
- Dust drifts in the air. It glints only inside the sunbeam, and blurs when it is off the focus plane.

**The light** has moods that set the sun, the sky, the room, the fairy lights and the dust together:

- morning, noon, afternoon and golden;
- lamp, for nights: a warm lamp lights the scene from the front, and moonlight comes in cool from the side;
- dark.

**The lens.** A last pass over the picture adds:

- depth of field from the scene's depth, focused on the book, so near and far things blur as they do through a real lens;
- a soft glow on bright things;
- a warm grade, gentle tone mapping, a vignette and a little grain;
- a touch of colour fringing, only in the deepest blur.

**The book.** It has a red cloth cover with the title in gold foil script, and a thick block of cream pages with visible edges. The paper ages through the acts.

**The cards.** Every picture is a cut-out card with:

- a thick cream die-cut border;
- real thickness, with a cut edge that catches the light;
- a little paint grain;
- light from above, and soft contact shadows.

**The scenery.** Each spread is a scene:

- a painted backdrop stands along the back of each page: a sky with a scalloped, cloud-shaped top, or a papered wall with a picture or two;
- outdoors, low hills with trees stand just in front of the backdrop;
- each page is printed with a painted ground: grass and flowers, floorboards and rugs, kitchen tiles, sand and sea.

**Shots.** The camera frames each spread like a panel in a picture book, and moves as the page goes over.

| Shot | Use |
|---|---|
| `close` | Faces and hands |
| `wide` | A whole room |
| `two` | Two people and what is between them |
| `open` | The whole spread from the reader's seat (act cards, the covers) |
| `high` | A moment, like tilting up to follow the big throw |

**Every shot keeps a strip of table below the book's front edge,** which sits about 75–82% of the way down the frame. That way the tabs at the foot of a page sit well clear of the bottom of a phone's screen, and the side tabs clear of its edges.

**Speed.** On a slow device, first draw at a lower resolution, then drop the lens pass if needed. Never step back up.

### The art style (for every painting)

- Soft gouache, with visible brush texture and a little paper grain, like a hand-made children's pop-up book.
- Warm golden-hour colours, gentle and slightly muted, never neon.
- Simple rounded shapes, with thin warm dark-brown outlines (#3B2C24).
- Soft shading, with the light coming from the upper left.
- Characters are sweet and chibi-like: big round heads, simple tunic-like clothes, dot eyes with a tiny white highlight, and rosy pink cheeks (#EE9C8C).
- Everything is seen straight on, like a paper figure standing up in a pop-up book.

### The cast and their colours

- **You**, in denim blue (#46719C). Short dark-brown hair (#4A3B30), a round face, dot eyes and rosy cheeks.
  - As a baby: a yellow romper, the one time not in blue.
  - About 3: a toddler in blue.
  - At 16: a blue swimsuit at the pier, and a blue hoodie at the bike shed.
  - At the wedding: a dark navy suit.
  - In your 30s and 40s: a blue top. In your 50s: grey at the temples.
  - In your 70s: grey hair, a blue cardigan and a rust-red armchair.
  - Very old: in bed beside your person.
- **Your person**, in golden yellow (#E5AC2E). Long brown hair.
  - At 16: the yellow hooded raincoat, hood up.
  - At the wedding: a white dress.
  - Giving birth: in a hospital bed.
  - Very old: long white hair, in bed beside you.
- **Mum**, in rust (#B9674C). Long brown hair. A rust-red dress on page 1, and a cardigan when she reads on page 3.
- **Dad**, in moss green (#6F8E62). Short dark hair and a moss-green jumper.
- **Your kid**, in teal (#3F9188). Long brown hair as a little kid. As a grown-up, short dark hair going grey at the temples.
- **Your grandkid**, in purple (#86629E). Small, with brown hair in a top bun.
- **The fox**, in fox orange (#D9782D). Small and cute, from the bedtime picture book: pointed ears, a white muzzle, dot eyes and a bushy tail with a white tip.
- **Others:**
  - a grey cat (page 1);
  - three teenage friends (page 4);
  - two old uncles and a member of staff in black (page 6);
  - a kind midwife in sage-green scrubs (#7FA7A0), with her hair in a bun (page 7);
  - the moon (page 1).

## 7. Spread by spread

This is the target design. The mechanisms are suggestions within the rules of section 3. If you find a better real-book way to do a beat, use it. The cue ids (in brackets) are voice cues; see section 8.

### The cover (open, morning)

- The closed book lies on the table.
- The narrator says the cover's lines while the book waits (`cover.1`, `cover.2`): "Everybody tells you about three little words…"
- Then: "Ready? Open the book." (`cover.3`).
- Drag the cover open. As it opens, the Act I card rises out of the gutter.

### The act cards (open)

Each act opens on a card: a big red paper punctuation mark on a V-fold across the gutter, rising as the page opens, over a painted backdrop for the act. The act's title and subtitle float above the book, and a voice says the act's line.

- **I, !** A pull-tab at the foot of the page (with an elastic) makes the mark jump. A four-year-old shouts "ONE MORE TIME!"
- **II, ?** A tab uncurls the question mark like a fern. A teenager, half dare and half hope: "One more time?"
- **III, .** A single dot: small, round, final. A grown-up, quietly, to nobody: "One more time."
- **IV, ,** Act III's full stop is still standing there. A small hand on a pull-tab tugs a little tail out of it: a comma. A five-year-old: "One more time, Granddad!"
- **V, …** Three dots on three V-folds of rising height, each rising a little later and slower than the last as the page opens. An old voice, in no hurry at all: "One more time…"

### 1 · Peekaboo (close, morning, the nursery)

**On the page:**

- **Right:** Mum as a big portrait bust, her face hidden behind her hands.
  - Her forearms and hands are one **flap**, hinged at her elbows, with an elastic behind it.
  - Fold them down and there she is: BOO! Her arms are out and her palms are up; the palms are printed on the back of the flap.
  - Let go and the elastic brings them back up over her face.
  - They fold down from the elbows, like real arms.
  - Folding them down also tips the baby over laughing, on the same mechanism.
- **Left:** the baby in a wooden crib.
  - A blanket **flap** at the crib's foot, with the cat asleep under it.
  - Behind the crib, a mobile with a night-sky **volvelle** on its hub. Turn it to bring the moon out from behind a cloud.

**Play:**

1. The intro (`p1.intro`).
2. Fold Mum's arms down: BOO (`p1.find`, then mum: "BOO!").
3. Again, as many times as you like (`p1.more`, then mum: "Peekaboo!").
4. Then the moon wheel and the blanket, in either order. The moon says "boo." back.
5. "What goes away / comes back." The page ends on MORE.

### 2 · The Top of the World (wide, morning, the kitchen and hall)

**On the page:**

- The whole kitchen: a fridge, a cuckoo clock on the wall, the hall door, a floor lamp and a window.
- At the back, the paper sky with one cloud, on a stalk.
- Dad stands on a V-fold across the gutter, arms up. You (about 3) stand in his hands, on a clear acetate strip.
- The **pull-tab** at the foot of the page (with an elastic) throws you up: the further you pull, the higher you go. Let go and you land back in his hands. Every time.
- **Toys:**
  - The fridge door is a **flap**, with the milk, the cheese and the eggs inside.
  - The cuckoo clock's chain is a **pull cord**. Pull it and the bird pops up over the clock's roof and sings.
  - Neither is a puzzle.

**Play:**

1. The narrator says the two new words (`p2.words`): "ONE. MORE. TIME." They are only said. Nothing flies out of the picture.
2. Throw (`p2.up`).
3. Kid: "ONE MORE TIME!" Dad: "Last one." (He's lying.) Throw.
4. "Okay. *Last* one. Really." (Lying.)
5. Now say it with every letter a capital. Tap the kid once per word, and each tap turns one word of the kid's floating ONE MORE TIME into capitals. On the third, they shout it.
6. Dad groans like an old door ("Ohhh, go on then"). His groan shows through a mechanism, not a redraw. He does it anyway: the last throw goes highest, and the camera tilts up to follow you past the top of the world (`high`), then down again into his hands.
7. "Last one — and then one more." (`p2.end`)

### 3 · The Fox on Page Four (close on the left page, then a two-shot; lamp light; the child's bedroom)

**Left:** Mum reads in her chair. Beside her is the little fox book: a board book open on a stand.

- **The little book:**
  - Its three leaves are cards of their own, hinged at its spine and printed on both sides.
  - A **volvelle** under the page turns them. Its rim shows at the foot of the page, for a thumb to push.
  - Each notch carries one leaf over, the way a cam inside the page would, with a swish and a soft slap as it lands. A short push turns one leaf, and a long one turns all three.
  - Four spreads: a cloud and a sun; two hills; a hole and a tree; then page four: HELLO AGAIN, and the fox's den, empty.
  - Nothing is redrawn. Every picture is printed on a leaf or on the book under the leaves, and the leaves fold flat when the spread shuts.
- **The fox:**
  - He hides behind the toy box, and his tail gives him away.
  - He stands on a long **sliding strip** in a slot printed on the page.
  - Only its tab moves him: drag it out of the left edge of the page and he slides home, to stand beside the book by his den.
  - The strip doesn't spring back, and it clicks into place at each end. A tap only tugs it, and he is not a handle himself.

**Right:**

- You (4) in bed. A **pull-tab** on the right edge sits you up, and its elastic lies you back down.
- The lamp has a **pull cord** that turns it down for sleep.

**Play:**

1. Turn the wheel to page four. Mum: "And on page four… oh. Where's the fox gone?"
2. Slide the fox home along his strip.
3. Mum reads: "And on page four, the fox jumped up out of his den, and shouted: HELLO AGAIN!" The camera draws back to the two-shot (`p3.fox`).
4. Sit up and ask: "One more time!" Mum reads it again, tired: "And the fox jumped up, and shouted: hello… there." Tap the little book to put her right: "No! AGAIN!" (`p3.again`)
5. Again. Mum: "And the… cat jumped up, and shouted hello again." The little book: "FOX!" (`p3.words`)
6. Once more, sleepier. Mum: "…and said hello again." You: "one more time…" Mum: "The end."
7. Pull the lamp's cord. You're asleep (`p3.sleep`): "Every single time, somebody has to say yes." (`p3.end`)

### 4 · The Pier (wide, noon, a wooden pier over a sea of layered blue paper)

**On the page:**

- A **month volvelle** on the lamp post shows APRIL, MAY or JUNE in a window. The same wheel turns a disc under the sea, so the ice slides out of a window in the water.
- You walk to the end of the pier on a **sliding strip** along the boards.
- The jump is a **pull-tab** that arcs you up and down into the sea on acetate. "Eyes shut, nose pinched" is printed on the jumping card.
- A wave **tab** makes the splash, and the ladder brings you back up.
- Your friends stand on a layer behind, their towels flapping like flags.

**Play:**

1. Walk out to the end. "Nope. Too cold." There's ice in the water.
2. Turn the month wheel to JUNE, and the ice is gone.
3. Walk out and jump: SPLASH.
4. Climb the ladder.
5. Tap yourself, and you shout it like a four-year-old: "ONE MORE TIME!" Friends: "We're not five."
6. Tap again, and this time you ask: "One more time?" Friends: "YES!" Then "Go! Go! Go!", and everybody jumps.

### 5 · The Bike Shed (close two-shot, afternoon, a tin-roofed bike shed in the rain)

**On the page:**

- You (16, a blue hoodie) and your person (the yellow raincoat, hood up), under the shed.
- The kiss is a **pull-tab** that brings your two faces together.
- The bike bell is a **lever**.
- The shed door is a **flap**: a door left open.
- Your hand turns palm up on a **pivot**: a hand held out, palm up.

**Play:**

1. Pull the tab: noses, teeth. The disaster (`p5.disaster`).
2. Ring the bell. Rain on the tin roof like applause, and you both laugh (`p5.bell`).
3. Tap yourself to ask: "One more time?" Your person: "Um…"
4. Open the shed door and turn your hand palm up, in either order (`p5.door`, `p5.palm`).
5. Ask again: "Yes." (`p5.yes`)
6. Pull the tab, and this time your heads tilt and nobody's noses bump. For example, the second pull runs a pivot that tilts your heads.

### 6 · All of Them (wide, lamp, a wedding hall at two in the morning)

**On the page:**

- Paper bunting, a ruined cake, and a phone propped in a pint glass for a speaker.
- Staff stacking chairs around the edges, the chairs on a parallel fold. Two old uncles arguing at a table.
- The two of you dancing in the middle, on a V-fold: you in a navy suit, your person in a white dress.
- A **volvelle** on the phone plays the song again, one notch per play. On its last notch the battery is empty.
- The big lights are on a **pull cord**.
- The dancers sway on a **pivot** that you rock.
- The vow's three words are under **flaps**:
  - the menu card, WEDDING BREAKFAST: *breakfast*;
  - the uncles' speech bubble: *argument* ("That was never a penalty!" "It was a stonewall penalty!");
  - the staff rota behind the bar: *Tuesday*.
- A little paper box with a **flap** lid, to keep the times in.

**Play:**

1. Turn the phone's wheel for one more song ("One more song?"), twice. The third time, the battery dies.
2. Pull the light cord: the big lights, the ugly lights. Staff: "Sorry, folks. We're closing up."
3. Keep dancing anyway: rock the dancers on their pivot, to a song that ended twenty minutes ago (`p6.dance`).
4. The promise (`p6.promise`, `p6.vow`): "every ___, every ___, every ___". Lift the three flaps in any order, and each word fills its gap in the floating vow.
5. Open the box. You: "Every time?" Your person: "Every time." They take all the times, and keep them in the box.

### 7 · One More Push (close, lamp, a hospital room at night)

**On the page:**

- The room is folded out of white and pale-green card.
- A paper city in the window, dark.
- The yellow raincoat over the back of a chair, and a magazine.
- The midwife, and your person in the bed, reaching out.
- Their hand is a **flap** with an elastic. Press it down to squeeze, and the elastic lifts it again; a tap is one whole squeeze.
- The city's windows light up on a **volvelle**, one window at a time.
- The baby is under a blanket **flap**.

**Play:**

1. Offer the raincoat ("I don't want my coat.") or the magazine ("Are you serious?"), if you like. What they want is your hand (`p7.hand`).
2. Midwife: "Push." Squeeze the hand. "And breathe." It eases back. Twice. You can't get it wrong: a missed beat just gets "And again."
3. The third time: "One more time." "One more. Push." Squeeze once more (`p7.brave`).
4. Turn the city's wheel, and the windows light up one by one, "like someone switching on the light in a room you didn't know was dark."
5. Lift the blanket: the baby. "Oh. Hello. Hello, *you.*" (`p7.hello`, `p7.end`)

### 8 · The Bottom of the Sky (wide and low, morning, the kitchen from page 2)

**On the page:**

- The same kitchen, more cluttered now: a high chair, crayon on the wall, and the same paper sky on its stalk.
- This time you're the tall one, on a V-fold across the gutter, and your kid stands in your hands on acetate.
- The same **pull-tab** throws.
- A **season volvelle** in the corner turns one season per throw: spring, summer, autumn, winter.
- The tab gets stiffer each round: the kid comes down a little heavier.

**Play.** Every round your kid shouts "ONE MORE TIME!", and before you can throw you need a yes to give them.

1. **Spring.** The fridge magnets spell YES. "Yes!" Throw. "Last one." (You're lying.)
2. **Autumn.** The kitchen has filled up: bills, a ringing phone, work open on a laptop. The laptop is a **flap**: close it, and the YES is under it. Tap the phone and you say "Not now." Throw. "Okay. *Last* one. Really."
3. **Winter.** Your back files a formal complaint: a fold-out form that you fold away. There's no yes anywhere. Then you groan like an old door ("Ohhh, go on then"), and the groan is a **fold-out speech bubble**. Unfold it, and the YES was in there all along. Throw. "The groan was never the point. The yes was." (`p8.end`)

### 9 · Nobody Rings a Bell (wide, tracking, afternoon, a road looped through a park)

**On the page:**

- A long **pull-tab** runs the road under a window in the page, like a strip in a slot.
- Each stop is a picture printed on the strip, with a little pop-up signpost beside the road: a slide, a cereal bowl, birds at dawn, the car at night, the youngest in the room, the bed with monsters under it, a hand to hold, the story (a torch under the covers), the swing (a **swinging arm**), the run (a chest of drawers whose drawer is a **flap**), and the telephone.
- The car's glovebox is a **flap**, with the torch in it.

**Play:**

1. Pull the road on, one stop at a time. Each stop is one line, and the lines come faster as the road speeds up.
2. At the swing, you push, and push again. Then they pump their own legs, and you sit on the bench and watch: "and you became the audience."
3. At the drawer, you stop, one hand on your back. Open the drawer: inside are the words *next week*. Close it.
4. The telephone rings. Tap it: "Hey, kiddo."
5. Then **you fold it flat yourself**, and it doesn't come back up. There's nothing to solve here, on purpose.

### 10 · Full Stop (close, golden, the kitchen)

**On the page:**

- Your kid, nine now, long and mostly elbows, comes running across the kitchen with their arms up. You have a mug in your hand.
- Put the mug down: your arm is on a **pivot**.
- Bend your knees: a **tab**. They creak.
- The fold in the middle of the book is a tiny **flap** in the gutter. Open it and look down into a tiny V-fold scene: your father putting you down for the last time (`p10.fold`).
- The lift is a **stiff pull-tab** with a ratchet and no elastic: each pull takes it one notch further, and it stays there.

**Play:**

1. Put the mug down and bend your knees (`p10.knees`).
2. Look in the fold.
3. Pull the tab (`p10.lift`). Your kid goes up slowly: past the window, past the lamp, not quite to the top of the world, while the paper trembles.
4. Each pull holds them up a little longer, as the narration goes "as long as your arms will let you", "a little longer", "a little longer than that". The page waits as long as you like between pulls.
5. After the third, push the tab home (or tap it) whenever you choose, and you put them down (`p10.down`). "Full stop." The full stop is only said: nothing flies up into the line.

### 11 · Read It Again (two-shot, afternoon, the good armchair by the window)

**On the page:**

- You (70s, grey hair, a blue cardigan) in the rust-red armchair, with your grandkid on your lap.
- The fox book, mostly tape now.
- Your kid, grey at the temples, in the doorway, pretending not to listen.
- The fox book's leaves turn on a **volvelle**, as on page 3.
- The fox on page four doesn't pop up so much as lean. A **tab** with three clicks gets him up in stages, like an old man getting out of a chair.
- A loose page is a **flap** to tape back. The roll of tape rides on a **sliding strip**.

**Play:**

1. Your grandkid: "Read it one more time, Granddad."
2. Turn to page four, and get the fox up, click by click. You: "And the fox jumped up… and shouted: hello again."
3. Each read, a page comes loose. Slide the tape over to fix it, and the roll gets thinner.
4. When the tape is nearly gone, your grandkid holds out a hand, palm up: "I'll do it!" Slide the roll into it. They tape the next page with far too much tape. "So you give it away. You give it away like a millionaire."

### 12 · The Best Lie There Is (wide, golden, the kitchen again)

**On the page:**

- A new high chair, new crayon on the wall, the same paper sky.
- You, in the chair by the window.
- Your kid throws their kid up on acetate. The throw **tab** is at your kid's side of the page now: it's their job.
- Your glasses are a **flap**.
- A speech bubble, holding everything you could tell them, **folds away**.

**Play:**

1. Throw. Grandkid: "ONE MORE TIME!" Your kid: "Last one." (Lying.)
2. Take your glasses off: you laugh so hard.
3. Fold the bubble shut: "You don't. You let them lie."
4. Then shout it. Tap yourself once per word ("one more time…", soft, turning to capitals) until it's "ONE MORE TIME!"
5. Your kid groans like an old door ("Ohhh, go on then") and does it anyway. Throw once more.

### 13 · The Last One (close, lamp, an old couple's bedroom at night)

**On the page:**

- A window, a lamp and a bed.
- The yellow raincoat on its hook by the door, and the fox book on the bedside table.
- Beside you: the one who has been beside you since the bike shed.
- The window, the lamp, the raincoat and their hand are each a **flap** with an echo under it:
  - behind the window, rain on a tin roof;
  - under the lampshade, the big lights at two in the morning;
  - behind the raincoat, the bike shed;
  - under the hand, the hospital grip.
- The little box from page 6 is a **flap**, with one time left in it.
- Your head turns on the pillow on a **pivot**.
- The kiss is the same **pull-tab** as the bike shed.

**Play:**

1. Lift the four flaps in any order, as the "Here's…" lines come.
2. Open the box (`p13.promise`, `p13.left`).
3. Turn your head and ask: "One more time?" Your person: "Yes."
4. Pull the tab for the kiss, and this time nobody's noses bump.
5. Optional: tap their hand three times, and the floating ONE MORE TIME turns over word by word into I LOVE YOU, then back as the last line is said ("You just said them like this: one more time.").

### 14 · One More Breath (very close, lamp, the same room)

**On the page:** one **pull-tab** with an elastic, for breathing.

**Play:**

1. Pull the tab to breathe in. Every pop-up in the room rises a little, and a memory rises on a layer for a moment: the hands, the top of the world, the pier, the bike shed, the fox.
2. Let go, and the elastic breathes out: everything settles. A tap is one whole breath.
3. The last line, "What goes away…", gets its dots one breath at a time. The third dot is the last breath.
4. The game never takes it for you. It waits, as long as you like, until you pull the tab one last time.
5. When you let it go, the pop-ups fold down one by one, gently, the way they were made to, and the book closes.

### The back cover

1. Dark. White words on black: "Nothing in a pop-up book breaks when you close it…"
2. Silence, long enough to be uncomfortable. Then a knock, knock: small knuckles on a cardboard cover.
3. Morning light again. Drag the cover open, and the book falls open where it always falls open, at the page that's been loved the most.
4. The fox leans up out of it on a V-fold as the page opens. Fox: "HELLO AGAIN." Narrator: "…comes back." A small voice, from outside the book: "ONE MORE TIME!"
5. Pull the tab under the fox to play again from the cover.

## 8. Voices and sound

**The voice script.** Every spoken line is a cue in one Markdown file (`story/voice-script.md`):

- A cue is a `### id · speaker` heading, and its lines are the `-` items under it.
- The narration is the poem, word for word, cut into the cues the pages need.
- A blank line between lines is a stanza break.
- `(pause 1.5)` adds a pause, in seconds.
- `· speed 1.2` after the speaker changes that cue's pace.
- `*italic*` and `**bold**` are kept for the text on screen.

**The character lines:**

- **Act cards:** kid "ONE MORE TIME!"; you as a teen "One more time?"; you "One more time."; grandkid "One more time, Granddad!"; you, old, "One more time…".
- **Page 1:** mum "BOO!", "Peekaboo!"; moon "boo."
- **Page 2:** kid "ONE MORE TIME!", "one more time?"; dad "Last one.", "Okay. *Last* one. Really.", "Really.", "Ohhh, go on then."
- **Page 3:** the four of Mum's readings above, and "The end."; kid "One more time!", "No! AGAIN!", "FOX!", "one more time..."
- **Page 4:** you "ONE MORE TIME!", "One more time?", "Nope. Too cold."; friends "We're not five.", "YES!", "Go! Go! Go!"
- **Page 5:** you "One more time?"; person "Um...", "Yes."
- **Page 6:** you "One more song?", "Every time?"; person "Every time."; staff "Sorry, folks. We're closing up."; uncles "That was never a penalty!", "It was a stonewall penalty!"
- **Page 7:** midwife "Push.", "And breathe.", "And again.", "One more time." / "One more. Push."; person "I don't want my coat.", "Are you serious?"
- **Page 8:** your kid "ONE MORE TIME!"; you "Yes!", "Last one.", "Okay. *Last* one. Really.", "Not now.", "Ohhh, go on then."
- **Page 9:** your kid "I can read it myself."; your father, old, "Hey, kiddo."
- **Page 11:** grandkid "Read it one more time, Granddad.", "One more time, Granddad!", "I'll do it!"; you, old, "And the fox jumped up... and shouted: hello again."
- **Page 12:** grandkid "ONE MORE TIME!"; your kid, grown, "Last one.", "Ohhh, go on then."; you, old, "one more time...", "ONE MORE TIME!"
- **Page 13:** you, old, "One more time?"; person "Yes."
- **Back cover:** fox "HELLO AGAIN."; kid "ONE MORE TIME!"

**The cast of voices:**

- **Narrator:** a warm, unnamed performer. One lovely option: they are the grandkid, grown up, performing the poem for you.
- **You:** as a kid, a teenager, an adult and an old person.
- **The others:** mum, dad, dad when old, your person, the friends, two uncles, the staff, the midwife, your kid (little and grown), your grandkid, the fox and the moon.

**Making the audio.** A script (`tools/voice/generate.py`) turns the voice script into one MP3 per cue, plus `manifest.json` with the text and the start and end time of every line and every word. The game inks the words from those times.

- Use a voice engine that gives timings. ElevenLabs' text-to-speech "with timestamps" endpoint gives the start and end of every character; time each word from its first and last letter.
- If you have ElevenLabs, use the model `eleven_multilingual_v2`, with voice `NOpBlnGInO9m6vDvFkFC` for the narrator and `Qggl4b0xRMiqOwhPtVWT` for mum, and pick fitting voices for the rest.
- Otherwise, use a free local engine such as Piper as a placeholder (its VCTK voices cover the cast). Spread a line's words evenly if the engine gives no word times.
- Keep the engine behind one small backend interface, so that voices can be swapped per speaker without touching the game.
- Say each cue as one take, so it flows, and keep its pauses and stanza breaks.
- Bring every take to the same loudness (about −16.5 LUFS), with a limiter for shouts.
- Cache every paid take, so a rebuild never pays twice. Seed takes from the cue id, and keep a "takes" table, so one bad line can be asked for again.
- Check takes with a speech recogniser (for example faster-whisper). List skipped, changed and added words, and how far each word's ink time is from when it is heard.
- Only regenerate the cues whose text or voice changed.

**Sound effects** are all synthesized with WebAudio, so there are no sound files except the voices. That covers:

- paper: slides, creaks, a tab's tick, a flap's soft thump, a page's swish and slap;
- the room;
- the cuckoo, the bike bell, rain on a tin roof, a splash and a phone ringing;
- a gentle music-box theme.

## 9. Art: from drawings in code to paintings

The game must be complete and playable before a single painting exists.

1. **Every picture starts as a drawing in code.** A small SVG kit draws the people (a `figure()` with body colour, hair, arms, eyes and mouth) and the props, scenery and grounds. Each card's art returns its SVG, its box, and optionally the drawing for its back, in line with the front.
2. **Every drawing has a key:** a hash of its SVG and box. `assets/art/manifest.json` maps keys to painted `.webp` files. A painted card replaces exactly that drawing, in exactly that state, and everything placed on it stays where it was. A drawing with no painting is drawn as before, so paintings can arrive a few at a time. List a card only once all its states are painted, so a card never mixes painted and drawn looks.
3. **Harvest.** A `#harvest` mode, plus a script that plays the whole game by itself, saves every drawing and printed ground as a guide picture (longest side 1024 px). Each is named after where it first appears (`p01-mum-1`, `p01-mum-2`, `p04-ground-L`), and keeps that name on later harvests.
4. **The art brief.** A generator writes one document, and the same as a page with copy buttons. It holds:
   - the house style and the cast (section 6), with a cast sheet;
   - a note on each spread's scene and feeling;
   - a brief for every picture: what it shows, what each state shows, the main colours read from the drawing, the shape to paint (square, 3:2 or 2:3), and the cut-out rules (transparent or white background, whole and uncropped, no border, no shadow, no floor and no text).
   It works in any chat image model: send the opener once per chat, then each picture's guide with its brief. Optionally, also paint through an image API.
5. **Fit.** A script lines each painting up with its guide: cut-outs by their outline, panels by finding them on their background, grounds by where they sat. It takes out a plain or checkerboard background, writes `assets/art/<name>.webp` and rewrites the manifest.
6. The pull-tabs stay drawn, as printed card.

## 10. Tech

- **No build step.** Plain static files: HTML, CSS and ES modules, with three.js vendored locally through an import map. It runs from any static host or `python3 -m http.server`. It won't run from `file://`, because module scripts and audio fetches need a server.
- **Layout:**
  - `game/`: the site;
  - `story/`: the poem, the puzzle and pop-up design notes, the voice script, the asset list and the art brief;
  - `tools/`: voices and painting;
  - a README for each.
- **Modules** (in `game/src/`):

| File | Job |
|---|---|
| `main.js` | Start-up, the start screen and the chapter loop |
| `stage.js` | Renderer, camera and shots, the table and the room, the sun through the window and where to lay it, the HDRI, dust, moods, tweens and quality steps |
| `post.js` | The lens: depth of field, glow, grade, tone mapping, vignette and grain |
| `book.js` | The cover and pages as hinged frames the reader drags, with weight and inertia; making the spread under a turning page |
| `paper.js` | Paper, book cloth, the page edges and the cover title |
| `pieces.js` | SVG art cut out as paper cards on mounts: a V-fold on one page, a V-fold across the gutter, flat, or standing on another card. All driven by the page's angle, with fold-flat angles worked out, acetate strips, and printed backs |
| `movables.js` | Pull-tabs, cords, sliding strips, flaps, wheels and pivots, with the behaviour in section 3 |
| `director.js` | What the chapters script with (below), plus hit testing, hints, the window light and page ends |
| `text.js` | The floating lines and act titles |
| `hud.js` | Everything drawn over the 3D view |
| `sfx.js` | Synthesized sound |
| `art/kit.js` | The drawing kit |
| `art/scenery.js` | Skies, walls, hills and grounds |
| `art/painted.js` | Paintings by key, and the harvest |
| `story/act1.js` … `act5.js` | One file per act |

- **Chapters.** Each chapter is `{ id, title, kind, run(d) }`, and `run` plays it from its first spread, so you can jump straight to any chapter. A page script is a short async function:
  - It builds the whole spread first, so everything rises with the page: `d.spread({ scene, shot, mood, age, cues })`, `d.add(card)`, `d.tab(…)`, `d.flap(…)`, `d.wheel(…)`.
  - Then it waits for the reader: `await d.pull(tab)`, `d.lift(flap)`, `d.turnWheel(wheel, notch)`, `d.click(piece)`.
  - It says lines: `d.say(cue)` for narration, and `d.bark(cue, piece)` for a character.
  - Several waits can be done in any order: `d.each([…])`.
  - Every wait knows how to do itself, for the autoplay and the keyboard.
- **Test switches** in the URL hash:
  - `#start=<id>` (or just `#p9`) starts at a chapter;
  - `auto` answers every wait by itself;
  - `fast` plays at six times speed with the voices silent;
  - `speed=N` sets that speed;
  - `dt=0.3` caps one frame's step, for slow headless browsers;
  - `nopost` turns off the lens pass;
  - `vector` ignores the paintings;
  - `harvest` records every drawing.
  Expose `window.__game` (stage, book, director, current chapter, errors) for tests.
- **Hosting:**
  - A GitHub Actions workflow publishes `game/` to GitHub Pages on every push to the default branch.
  - Every path is relative, so the game also runs from a sub-folder.
  - Some hosts won't serve `.hdr` files, so ship the HDRI as base64 text and decode it in the browser.
- **Assets:** CC0 assets only, for example Poly Haven's "Wood Table 001" texture and a warm interior HDRI shrunk to a few hundred KB. The fonts are self-hosted and OFL.

## 11. Testing: how you know it's done

- **Run it headless.** Use Playwright with Chromium and software WebGL (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`), at 960×540. Frames are slow in software, so use `#fast&dt=0.3`.
- **Autoplay everything.** Play every chapter from the cover to the back cover with `#auto&fast`, with no errors in the console or in `window.__game.errors`.
- **Drag every mechanism like a player,** with mouse and with touch:
  - a short drag on a wheel turns one notch, a long one several, and a tap none;
  - a wheel never jumps to its last notch, whichever way its notches run;
  - a tap on a tab or a flap does its whole move;
  - a sliding strip moves only by its tab;
  - a page turns only when dragged, and a tap on it only lifts its edge.
- **Check for magic.** After each spread lands, record any card whose drawing, visibility or position changes while nobody is touching the paper. The list must be empty, apart from the two exceptions in section 3.
- **Look at it.** Take a screenshot of every spread as it lands, and at the peak of each mechanism's move, and look at them:
  - no floating text over the book;
  - no window bars across faces or tabs;
  - tabs at the foot of the page well clear of the bottom of the screen;
  - every card readable.
- **Phone.** Check landscape by touch (for example 844×390), and the portrait pause.
- **Voices.** Check every take with the speech recogniser.

## 12. Order of work

Each step ends with something playable or readable.

1. **Words first, no code.** Write `story/`:
   - the poem (or take Appendix A);
   - the puzzles for each spread, with the difficulty curve;
   - a storyboard, one panel per beat;
   - the voice script.
2. **The engine, the cover and Act I** as a vertical slice: the book, the room, page turning, all the mechanisms, the floating text, drawings in code and placeholder voices. Deploy it.
3. **Acts II to V and the back cover,** built the same way.
4. **The final voices,** checked.
5. **The painting pipeline:** harvest, brief and fit. Paint Act I first.
6. **Polish:** the phone, speed, the window light, the shots, and the docs.

If a person is following along, show them each step before going on. If not, carry on through all of them.

## 13. Mistakes to avoid

An earlier attempt at this game made each of these mistakes, and each one had to be fixed. Don't repeat them:

- **Pop-ups appearing or popping up after the page had landed.** Everything rises with the page.
- **Paper passing through paper as a page turned.** Each card had its own fold angle, so as the spread shut the cards swept through each other and the backdrop cut through them. Cards stood behind the backdrop, where nobody could see them, and tall figures at the front poked out of the closed book. Every card folds at the backdrop's angle, in front of it, far enough back to lie down inside the page.
- **Everything lined up with the back wall.** Folding every card parallel with the backdrop stopped the clipping, but the rooms looked flat, and mum no longer turned toward her baby. A figure turned toward someone is glued to the wall like a door.
- **Cards that wiggled into what they were glued to.** A tapped or speaking card rocked both ways on its hinge: mum's hands went through her face, and mum, rocked on her door hinge, dipped into the floor, so the floor slammed her shut and she sprang open again every time she spoke. A window nodded into the person standing just in front of it. The check had skipped a card against the card it was glued to, and never tapped anything. A card gives only the way there's room, and only as far.
- **Pictures that changed by themselves:** a face swapping expression, the little book's pictures swapping instead of its leaves really turning. Use mechanisms.
- **Words flying up out of the fridge and the cuckoo clock.** That felt weird, and was cut: the words are just said.
- **Tapping the fox to move him into the book.** Characters aren't handles; his tab moves him.
- **The page wheel jumping to the last leaf the instant it was touched.** Its notches ran downwards (0, −0.85, −1.7…), and the limit on how far it could turn assumed they ran upwards, so any touch pinned it to the end. A tap also turned it. Wheels follow the finger, and a tap only tugs.
- **Hints coming too soon.** 30 seconds, not counting speech.
- **Floating lines overlapping** when one pushed another up, and the top line vanishing abruptly.
- **Words in the book, and too much text covering the book.** Also rejected: words along the bottom of the screen, a row of word-tile buttons, and a "pocket" for carrying things.
- **Hold-to-do puzzles, fixed orders, and tiny or half-hidden targets.**
- **A camera so close that the tabs at the foot of the page were hard to reach on a phone,** and window shadows lying across faces and tabs.
- **Mum's forearms flipping the wrong way.** They fold down from the elbows.
- **Clicking to turn pages.** You drag them.
- **Opening the page from `file://`, and hosts that won't serve `.hdr`.**
- **Paintings that don't line up with the drawings they replace.** Paint over the guides, fit them by outline, and list a card only when all its states are painted.

## Appendix A: the poem

The narration, word for word. "Spread *n*" is chapter `p<n>`. Lines in *[italic brackets]* are stage directions, and lines in *(italic parentheses)* are delivery notes for the voice. Plain lines are the narrator's. Words in quotes are a character's, and section 8 lists who says them. Where a stage direction differs from sections 3 to 7, those sections win.

### THE COVER

*[A closed book on a kitchen table. Morning light, dust floating in it. The title is pressed into the cardboard: ONE MORE TIME. The first thing the player ever does is open the cover.]*  

Everybody tells you about three little words.  
Nobody tells you about these three.  

You'll say them before you can tie your shoes.  
You'll say them with cake on your face and sky in your hair,  
on a pier, in a bike shed, at two in the morning,  
in a hospital, in a kitchen, on a pillow.  
They'll mean something different every time you say them.  
They'll mean the same thing every time you say them.  

Ready?  
Open the book.  

---

### ACT I — !

*[A paper exclamation mark springs up out of the fold, tall as a lamp post. A four-year-old's voice, both arms up:]*  

> **"ONE MORE TIME!"**  
> *a demand. a delight.*  

#### Spread 1 · Peekaboo

You don't have words yet.  
Well. You have one.  
*More.*  
Milk: more.  
Light: more.  
That big warm face that comes and goes: more, more, *more.*  

Lift the flap —  
gone.  
Lift the flap —  
**BOO!**  
Your mother, big as weather,  
hiding behind her own two hands  
like two hands could ever hold all of her.  
Gone —  
**BOO!**  
You laugh so hard you fall over sitting down.  

This is the first thing anyone ever teaches you,  
so listen, it's important:  
what goes away  
comes back.  
What goes away  
comes back.  

You can't say that yet.  
You've only got the one word.  
So you say it with your fists, your feet, your face, your everything:  
**MORE.**  

#### Spread 2 · The Top of the World

Then you learn two more words,  
and you stand them on either side of the first one  
like bookends —  
ONE. MORE. TIME. —  
and now you're dangerous.  

Pull the tab.  
**UP** —  
up past the window, up past the lamp,  
up past the top of your father's head,  
which is the top of the world  
(this is a fact; you checked),  
and for one second,  
one fat, gold, upside-down second,  
nothing is holding you.  
Nothing.  
And then:  
hands.  
Always hands.  

"ONE MORE TIME!"  
"Last one," he says.  
He's lying.  
"ONE MORE TIME!"  
"Okay. *Last* one. Really."  
Lying.  
He'll lie about it for years.  
You say it again with every letter a capital,  
and he groans like an old door,  
and does it anyway.  

Remember this. Write it down somewhere inside you:  
*last one* — and then one more.  
That's what love sounds like  
when you're four.  

#### Spread 3 · The Fox on Page Four

There's a book with a fox in it.  
On page four the fox jumps up out of the paper  
and shouts HELLO AGAIN —  
every time,  
same page, same fox, same hello —  
and you need it to.  
You need the world to keep its promises.  

"One more time."  
So your mother reads it again.  
And again.  
By the fifth time she's not even looking at the words.  
By the eighth you're saying them with her.  
By the eleventh you're asleep,  
the fox crumpled in your fist,  
and she reads it to the end anyway,  
quietly, to nobody,  
just to finish the job.  

That's the secret of one more time.  
It isn't magic.  
It isn't free.  
Every single time,  
somebody has to say yes.  

---

### ACT II — ?

*[A question mark uncurls out of the fold like a fern. A teenager's voice, half dare, half hope:]*  

> **"One more time?"**  
> *a question. a dare. a held breath.*  

#### Spread 4 · The Pier

Nobody throws you anymore.  
So you learn to throw yourself.  

Off the end of the pier in June.  
Off the harbour wall. Off the high board.  
Off the edge of every map they ever gave you,  
eyes shut, nose pinched,  
your friends screaming your name  
like it's the name of a band.  
The water's so cold it's a colour.  
You come up gasping, swearing, laughing, salt in your eyes,  
and you're already halfway up the ladder,  
because something's changed.  
You don't shout it at a grown-up anymore.  
You ask it —  
to your friends, to the sea, to the whole stupid gorgeous summer:  
*"One more time?"*  
And the summer,  
still young enough, still dumb enough, still yours,  
says yes.  

#### Spread 5 · The Bike Shed

The first one is a disaster.  
Noses. Teeth.  
Somebody's bike bell ringing by itself, for no reason.  
Rain on the tin roof like applause from a very small audience.  
You both laugh —  
which is worse —  
which is better —  
which is the best thing that has ever happened to anyone, ever, in history.  

And then one of you —  
it doesn't matter which,  
it matters forever —  
says it.  
Not like a four-year-old in a kitchen.  
Not like an order.  
Like a door left open.  
Like a hand held out, palm up:  
*"One more time?"*  

And the world,  
which has never once in your whole life been asked that nicely,  
says yes.  

#### Spread 6 · All of Them

Your wedding, and it's two a.m.,  
and the band packed up an hour ago,  
and somebody's phone is playing the same song for the fourth time  
through a speaker the size of a biscuit.  
One more song.  
One more dance.  
One more —  
they're stacking chairs around you now.  
They're switching on the big lights, the ugly lights,  
the lights that mean *go home.*  
And the two of you are still dancing  
to a song that ended twenty minutes ago,  
because you can still hear it.  
Because you've decided you can.  

This afternoon you stood up in front of everyone you know  
and made a promise.  
Not *one more time.*  
Bigger than that.  
Every time.  
Every time you've got left —  
every breakfast, every argument, every Tuesday,  
every last one —  
here.  
Take them.  
They're yours.  

---

### ACT III — .

*[A single paper dot rises out of the fold. Small. Round. Final. A grown-up's voice, quietly, to nobody:]*  

> **"One more time."**  
> *a decision. a goodbye you finally get to hear.*  

And then, quietly, the punctuation changes.  

#### Spread 7 · One More Push

"One more time," says the midwife.  
"One more. Push."  
And the clock forgets how to count,  
and the room forgets how to breathe,  
and the one you promised all your times to  
holds your hand so hard you'll feel it for a week,  
and does the bravest thing you have ever seen  
one more time —  
and then  
a sound  
like someone switching on the light  
in a room you didn't know was dark.  

Oh.  
Hello.  
Hello, *you.*  

Somebody said *one more time,*  
and the world got one person bigger.  

#### Spread 8 · The Bottom of the Sky

Now you're the one at the bottom.  
It's a different view from down here.  
From the bottom, the sky isn't a place.  
It's a direction you send the things you love.  

Pull the tab.  
Up goes your kid,  
past the window, past the lamp, past the top of your head,  
which, you are informed, is the top of the world.  

"ONE MORE TIME!"  
"Last one," you say.  
You're lying.  
"ONE MORE TIME!"  
"Okay. *Last* one. Really."  
Lying.  
You'll lie about it for years.  
You'll lie until your arms ache and your back files a formal complaint,  
and you'll do it anyway,  
because now you know what your father knew:  
the groan was never the point.  
The yes was.  

#### Spread 9 · Nobody Rings a Bell

Here's the thing nobody tells you.  
Nobody rings a bell.  
Nobody sends a card.  
No little paper flag pops up and says  
LAST TIME — PAY ATTENTION.  
It just happens.  
On a Tuesday.  
While you're thinking about parking.  

*(faster, one line per footstep)*  

The last time you went down a slide without thinking about your knees.  
The last time you ate cereal for dinner and called it freedom.  
The last time you stayed up until the birds started.  
The last time someone carried you in from the car —  
and you weren't asleep, you were pretending,  
and they knew,  
and they carried you anyway.  
The last time you were the youngest person in the room.  
The last time you checked under the bed for monsters,  
and said there weren't any,  
and were believed.  
The last time your kid held your hand in front of their friends.  
The last time you read them a bedtime story —  
they read on their own now, under the covers, with a torch,  
which is what you wanted,  
which is what you wanted,  
which is what you wanted.  
The last time you pushed them on the swing.  
They learned to pump their own legs,  
and you became the audience.  
The last time you ran five kilometres,  
and you didn't even notice,  
just a small sound in your back  
like a drawer closing in another room,  
and you thought, *next week* —  
and *next week* turned into one of those words  
you stopped using.  

*(stop)*  

The last time your father called you *kiddo.*  

*(beat)*  

The last time your father called.  

*[The telephone folds flat. It doesn't come back up.]*  

#### Spread 10 · Full Stop

Your kid is nine now, and long, and mostly elbows,  
and they come running at you across the kitchen  
the way they used to,  
arms up,  
and this time  
you know.  
You know it the way you know rain is coming.  
Your back knows. Your knees have opinions.  
This is the one.  

Somewhere back near the start of this book,  
in the fold between two pages,  
the place in a book where nobody ever looks,  
your father put you down for the last time,  
and neither of you heard the page turn.  

You hear it.  
That's the only difference between you.  
It's everything.  

*(slow)*  

So you lift them slowly.  
One more time.  
Past the window. Past the lamp. Not quite to the top of the world.  
Close enough.  
They're laughing. They don't know.  
They think it's just a Tuesday —  
let them think it's just a Tuesday —  
and you hold them up there  
as long as your arms will let you,  
and then a little longer,  
and then a little longer than that,  
and then  
you put them down.  

Full stop.  

---

### ACT IV — ,

*[The dot from Act III is still standing there. Something small grabs it and tugs, and it grows a little tail. A five-year-old's voice, pulling at your sleeve:]*  

> **"One more time, Granddad!"**  
> *a comma. the sentence wasn't over after all.*  

#### Spread 11 · Read It Again

You thought that was the end of the sentence.  
Full stop. Done. Close the book.  
And then somebody small climbs into your lap,  
grabs that full stop with both hands,  
and tugs a little tail out of the bottom of it.  
A comma.  
Turns out a five-year-old can do that.  
Turns out the sentence keeps going.  

"Read it one more time, Granddad."  

The book's almost as old as you are.  
It's mostly tape now.  
So are you, more or less.  
The fox on page four doesn't pop up anymore so much as *leans*,  
like an old man getting out of a chair,  
which, fair enough.  
You know this book by heart.  
You knew it by heart in your mother's voice.  
You knew it by heart in your own,  
reading it to a kid who's standing in the doorway right now  
with grey in their hair,  
pretending not to listen.  
Read a book enough times and you end up living in it.  

"One more time, Granddad."  

Here's the other thing nobody tells you:  
you can feel the times running out,  
the way you can feel the end of a roll of tape.  
And when you're running out of something,  
you get a choice.  
Hold on to it,  
or give it away.  

So you give it away.  
You give it away like a millionaire.  
Yes.  
Yes.  
Again.  
*Hello again, fox.*  
One more time.  

#### Spread 12 · The Best Lie There Is

From the chair by the window  
you watch your kid —  
*your kid* —  
throw their kid at the sky.  
Up past the window. Up past the lamp.  
Up past the top of their head,  
which is, apparently, still the top of the world.  
Some facts don't change.  

"ONE MORE TIME!"  
"Last one," your kid says.  
Lying.  
You laugh so hard you have to take your glasses off.  

You could tell them.  
You could tell them about the fold between the pages.  
About drawers closing in other rooms.  
About how one day they'll say *last one*  
and mean it,  
and neither of them will hear it.  

You don't.  
You let them lie.  
It's a good lie.  
It's the best lie there is.  
It's the one that kept you in the air.  

So you cup your hands around your mouth  
and shout it with them,  
every letter a capital:  
**"ONE MORE TIME!"**  
And your kid groans like an old door,  
and does it anyway.  

---

### ACT V — …

*[Three paper dots rise out of the fold, one after another, each a little slower than the last. An old voice, in no hurry at all:]*  

> **"One more time…"**  
> *a promise kept. a sentence trailing off into somebody else's mouth.*  

#### Spread 13 · The Last One

Here's the room.  
Here's the window. Here's the lamp.  
Here's the yellow raincoat on the hook by the door,  
fifty years out of fashion  
and still the brightest thing in the room.  
Here's the hand that has held yours across every page of this book:  
the bike shed, the two a.m. dance floor,  
the hospital, the school gate, the long grey middle,  
the good chair, the bad hip,  
all of it.  

Remember what you promised, all those pages ago?  
Not one more time.  
All of them.  
Every time you had left.  
And you kept it.  
You kept it longer than your hair.  
Longer than your knees.  
Longer than the fox on page four.  

There aren't many left now.  
You both know.  
So you turn your head on the pillow,  
and you don't have to ask —  
you've never had to ask —  
but you ask anyway,  
because some questions are better than their answers:  
*"One more time?"*  

And the world,  
which has been saying *no* to you so much lately,  
your back, your eyes, the stairs, the car keys,  
leans in close,  
and says yes.  

*[The kiss.]*  

Everybody told you about three little words.  
Turns out you'd been saying them all along,  
in a kitchen, on a pier, in a bike shed, on a pillow.  
You just said them like this:  
*one more time.*  

#### Spread 14 · One More Breath

*(one line per breath)*  

In.  
The whole book rises.  
Out.  
It settles.  

In —  
that's all a pop-up book is, really:  
a thing that breathes when somebody opens it.  
Out.  

In —  
a face behind two hands.  
Out.  
In —  
the top of the world. Hands. Always hands.  
Out.  
In —  
salt water, a bike bell, rain on a tin roof,  
a song that ended fifty years ago  
that you can still hear.  
You can still hear it.  
Out.  
In —  
a fox on page four.  
Out.  

In.  
One more.  
Out.  

In.  
One more.  
Out.  

In…  

Close your eyes.  
Remember the very first thing anyone ever taught you?  
Before words. Before *more.*  
A face behind two hands.  
What goes away…  

*[Let go. The pop-ups fold down one by one, gently, the way they were made to. The book closes.]*  

---

### THE BACK COVER — !

*[Dark. White words on black:]*  

Nothing in a pop-up book breaks when you close it.  
That's how they're made.  
Everything folds down flat,  
and waits.  

*[Silence, long enough to be uncomfortable. Then: knock, knock. Small knuckles on a cardboard cover. Morning light again. Small hands. The book falls open where it always falls open, at the page that's been loved the most, and a paper fox leans up out of it.]*  

**HELLO AGAIN.**  

…comes back.  

*[And a small voice, from outside the book:]*  

**"ONE MORE TIME!"**  

*[The title rises out of the page. The book is back at the beginning.]*  

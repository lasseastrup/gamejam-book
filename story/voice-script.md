# ONE MORE TIME: Voice script

*Every spoken line in the game, cut into cues: 176 of them, just over twenty minutes.*

The narration is the poem from [the story](one-more-time.md). The other lines belong to the people in it, and one of them is "you", who gets older from page to page (`act1.card`, `p1.you`, `p4.you.ask` …). Nobody who plays has to say anything.

## How this file works

- This file says **which words** belong to a cue and who says them. How they are said, with stage directions, is in [performance.md](performance.md). When the words change, change them in both.
- `tools/voice/record.py` reads both files and records every cue whose words or directions have changed, with the time of every word, so that the words can float up as they are spoken (see `tools/voice/README.md`).
- A cue starts with `### id · speaker`, and its lines are the `-` items under it. Anything else in the file (like this) is ignored.
- The speaker names a voice in `tools/voice/voices.json`.
- An empty line between items is a new stanza: a longer breath, and the words on screen start afresh.
- `*italic*` and `**bold**` are kept for the words on screen. Shouted words in capitals are fine.
- `· speed`, `· gap` and `(pause …)` come from the first version's generator. The actors of this version take their pace from the stage directions instead.
- The game calls cues by their id, so renaming a cue means changing `game/src/spreads/` too.

---

## The cover

### cover.1 · narrator
- Everybody tells you about three little words.
- Nobody tells you about these three.

### cover.3 · narrator
- Ready?
- Open the book.

---

## The first page

(Its cue kept the name it had when it was still spoken over the cover.)

### cover.2 · narrator
- You'll say them before you can tie your shoes.
- You'll say them with cake on your face and sky in your hair,
- on a pier, in a bike shed, at two in the morning,
- in a hospital, in a kitchen, on a pillow.

- They'll mean something different every time you say them.
- They'll mean the same thing every time you say them.

---

## Act I — !

### act1.card · kid
- ONE MORE TIME!

### act1.say · narrator
- Say it like you're four.

### Page 1 · Peekaboo

### p1.intro · narrator
- You don't have words yet.
- Well. You have one.
- *More.*

- Milk: more.
- Light: more.
- That big warm face that comes and goes: more, more, *more.*

### p1.find · narrator
- Lift the flap —
- gone.
- Lift the flap —
- **BOO!**

- Your mother, big as weather,
- hiding behind her own two hands
- like two hands could ever hold all of her.

### p1.more · narrator
- Gone —
- **BOO!**
- You laugh so hard you fall over sitting down.

### p1.back · narrator
- This is the first thing anyone ever teaches you,
- so listen, it's important:
- what goes away
- comes back.
- What goes away
- comes back.

### p1.end · narrator
- You can't say that yet.
- You've only got the one word.
- So you say it with your fists, your feet, your face, your everything:
- **MORE.**

### p1.you · kid
- MORE!

### p1.boo · mum
- BOO!

### p1.boo2 · mum
- Peekaboo!

### p1.boo4 · mum
- Boo.

### p1.laugh · mum
- Oh, you.

### Page 2 · The Top of the World

### p2.words · narrator
- Then you learn two more words,
- and you stand them on either side of the first one
- like bookends —
- ONE. MORE. TIME. —
- and now you're dangerous.

### p2.up · narrator
- Pull the tab.
- **UP** —
- up past the window, up past the lamp,
- up past the top of your father's head,
- which is the top of the world
- (this is a fact; you checked),
- and for one second,
- one fat, gold, upside-down second,
- nothing is holding you.
- Nothing.
- And then:
- hands.
- Always hands.

### p2.lying1 · narrator
- He's lying.

### p2.lying2 · narrator
- Lying.
- He'll lie about it for years.

### p2.capital · narrator
- You say it again with every letter a capital,
- and he groans like an old door,
- and does it anyway.

### p2.end · narrator
- Remember this. Write it down somewhere inside you:
- *last one* — and then one more.
- That's what love sounds like
- when you're four.

### p2.kid · kid
- ONE MORE TIME!

### p2.dad.last1 · dad
- Last one.

### p2.dad.last2 · dad
- Okay. *Last* one. Really.

### p2.dad.groan · dad · speed 1.2
- Ohhh, go on then.

### p2.dad.catch · dad
- Hup! Got you.

### Page 3 · The Fox on Page Four

### p3.intro · narrator
- There's a book with a fox in it.

### p3.fox · narrator
- On page four the fox jumps up out of the paper
- and shouts HELLO AGAIN —
- every time,
- same page, same fox, same hello —
- and you need it to.
- You need the world to keep its promises.

### p3.again · narrator
- *“One more time.”*
- So your mother reads it again.
- And again.

### p3.words · narrator
- By the fifth time she's not even looking at the words.
- By the eighth you're saying them with her.

### p3.sleep · narrator
- By the eleventh you're asleep,
- the fox crumpled in your fist,
- and she reads it to the end anyway,
- quietly, to nobody,
- just to finish the job.

### p3.end · narrator
- That's the secret of one more time.
- It isn't magic.
- It isn't free.
- Every single time,
- somebody has to say yes.

### p3.mum.one · mum
- Once there was a wood, and nobody was in it.

### p3.mum.two · mum
- And in the wood there was a hill, and nobody was on it.

### p3.mum.three · mum
- And in the hill there was a hole...

### p3.mum.read · mum
- And on page four, the fox jumped up out of his den, and shouted: HELLO AGAIN!

### p3.mum.five · mum
- And the fox jumped up, and shouted: hello again.

### p3.mum.sleepy · mum · speed 1.25
- And the fox jumped up... and said hello again.

### p3.mum.end · mum · speed 1.3
- The end.

### p3.kid · kid
- One more time!

### p3.kid.fox · kid
- FOX!

### p3.kid.sleepy · kid · speed 1.3
- one more time...

---

## Act II — ?

### act2.card · you_teen
- One more time?

### act2.say · narrator
- Say it like a question.

### Page 4 · The Pier

### p4.intro · narrator
- Nobody throws you anymore.
- So you learn to throw yourself.

### p4.june · narrator
- Off the end of the pier in June.
- Off the harbour wall.
- Off the high board.
- Off the edge of every map they ever gave you,

### p4.jump · narrator
- eyes shut, nose pinched,
- your friends screaming your name
- like it's the name of a band.

### p4.splash · narrator
- The water's so cold it's a colour.
- You come up gasping, swearing, laughing, salt in your eyes,
- and you're already halfway up the ladder,
- because something's changed.

### p4.ask · narrator
- You don't shout it at a grown-up anymore.
- You ask it —
- to your friends, to the sea, to the whole stupid gorgeous summer:

### p4.yes · narrator
- And the summer,
- still young enough, still dumb enough, still yours,
- says yes.

### p4.you.ask · you_teen
- One more time?

### p4.friends.yes · friends
- YES!

### p4.friends.go · friends
- Go! Go! Go!

### Page 5 · The Bike Shed

### p5.disaster · narrator
- The first one is a disaster.
- Noses. Teeth.

### p5.bell · narrator
- Somebody's bike bell ringing by itself, for no reason.
- Rain on the tin roof like applause from a very small audience.
- You both laugh —
- which is worse —
- which is better —
- which is the best thing that has ever happened to anyone, ever, in history.

### p5.saysit · narrator
- And then one of you —
- it doesn't matter which,
- it matters forever —
- says it.
- Not like a four-year-old in a kitchen.
- Not like an order.

### p5.door · narrator
- Like a door left open.

### p5.palm · narrator
- Like a hand held out, palm up:

### p5.yes · narrator
- And the world,
- which has never once in your whole life been asked that nicely,
- says yes.

### p5.you.ask · you_teen
- One more time?

### p5.person.um · person
- Um...

### p5.person.yes · person
- Yes.

### p5.laugh · both
- Ha! Ha ha ha! Oh no.

### Page 6 · All of Them

### p6.intro · narrator
- Your wedding, and it's two a.m.,
- and the band packed up an hour ago,
- and somebody's phone is playing the same song for the fourth time
- through a speaker the size of a biscuit.

### p6.lights · narrator
- One more song.
- One more dance.
- One more —
- they're stacking chairs around you now.
- They're switching on the big lights, the ugly lights,
- the lights that mean *go home.*

### p6.dance · narrator
- And the two of you are still dancing
- to a song that ended twenty minutes ago,
- because you can still hear it.
- Because you've decided you can.

### p6.promise · narrator
- This afternoon you stood up in front of everyone you know
- and made a promise.
- Not *one more time.*
- Bigger than that.
- Every time.

### p6.vow · narrator
- Every time you've got left —
- every breakfast, every argument, every Tuesday,
- every last one —
- here.
- Take them.
- They're yours.

### p6.staff · staff
- Sorry, folks. We're closing up.

### p6.uncle.a · uncle_a
- That was never a penalty!

### p6.uncle.b · uncle_b
- It was a stonewall penalty!

### p6.you.every · you
- Every time?

### p6.person.every · person
- Every time.

---

## Act III — .

### act3.card · you
- One more time.

### act3.change · narrator
- And then, quietly, the punctuation changes.

### Page 7 · One More Push

### p7.hand · narrator
- And the clock forgets how to count,
- and the room forgets how to breathe,
- and the one you promised all your times to
- holds your hand so hard you'll feel it for a week,

### p7.brave · narrator
- and does the bravest thing you have ever seen
- one more time —
- and then
- a sound
- like someone switching on the light
- in a room you didn't know was dark.

### p7.hello · narrator
- Oh.
- Hello.
- Hello, *you.*

### p7.end · narrator
- Somebody said *one more time,*
- and the world got one person bigger.

### p7.mw.push · midwife
- Push.

### p7.mw.breathe · midwife
- And breathe.

### p7.mw.again · midwife
- And again.

### p7.mw.omt · midwife
- One more time.
- One more. Push.

### p7.person.push · person
- Nnnngh!

### Page 8 · The Bottom of the Sky

### p8.intro · narrator
- Now you're the one at the bottom.
- It's a different view from down here.
- From the bottom, the sky isn't a place.
- It's a direction you send the things you love.

### p8.up · narrator
- Pull the tab.
- Up goes your kid,
- past the window, past the lamp, past the top of your head,
- which, you are informed, is the top of the world.

### p8.lying1 · narrator
- You're lying.

### p8.lying2 · narrator
- Lying.
- You'll lie about it for years.

### p8.complaint · narrator
- You'll lie until your arms ache and your back files a formal complaint,
- and you'll do it anyway,

### p8.end · narrator
- because now you know what your father knew:
- the groan was never the point.
- The yes was.

### p8.kid · your_kid
- ONE MORE TIME!

### p8.kid2 · your_kid
- Again! One more time!

### p8.you.last1 · you
- Last one.

### p8.you.last2 · you
- Okay. *Last* one. Really.

### p8.you.groan · you · speed 1.2
- Ohhh, go on then.

### Page 9 · Nobody Rings a Bell

### p9.intro · narrator
- Here's the thing nobody tells you.
- Nobody rings a bell.
- Nobody sends a card.
- No little paper flag pops up and says
- LAST TIME — PAY ATTENTION.
- It just happens.
- On a Tuesday.
- While you're thinking about parking.

### p9.slide · narrator · speed 0.88
- The last time you went down a slide without thinking about your knees.

### p9.cereal · narrator · speed 0.88
- The last time you ate cereal for dinner and called it freedom.

### p9.birds · narrator · speed 0.88
- The last time you stayed up until the birds started.

### p9.car · narrator · speed 0.88
- The last time someone carried you in from the car —
- and you weren't asleep, you were pretending,
- and they knew,
- and they carried you anyway.

### p9.youngest · narrator · speed 0.88
- The last time you were the youngest person in the room.

### p9.monsters · narrator · speed 0.88
- The last time you checked under the bed for monsters,
- and said there weren't any,
- and were believed.

### p9.handhold · narrator · speed 0.88
- The last time your kid held your hand in front of their friends.

### p9.story · narrator · speed 0.88
- The last time you read them a bedtime story —
- they read on their own now, under the covers, with a torch,
- which is what you wanted,
- which is what you wanted,
- which is what you wanted.

### p9.swing · narrator · speed 0.88
- The last time you pushed them on the swing.
- They learned to pump their own legs,
- and you became the audience.

### p9.run · narrator · speed 0.92
- The last time you ran five kilometres,
- and you didn't even notice,
- just a small sound in your back
- like a drawer closing in another room,
- and you thought, *next week* —
- and *next week* turned into one of those words
- you stopped using.

### p9.kiddo · narrator · speed 1.1
- The last time your father called you *kiddo.*

### p9.called · narrator · speed 1.15
- The last time your father called.

### p9.kid.read · your_kid
- I can read it myself.

### p9.dad.kiddo · dad_old
- Hey, kiddo.

### Page 10 · Full Stop

### p10.intro · narrator
- Your kid is nine now, and long, and mostly elbows,
- and they come running at you across the kitchen
- the way they used to,
- arms up,
- and this time
- you know.

### p10.knees · narrator
- You know it the way you know rain is coming.
- Your back knows. Your knees have opinions.
- This is the one.

### p10.fold · narrator
- Somewhere back near the start of this book,
- in the fold between two pages,
- the place in a book where nobody ever looks,
- your father put you down for the last time,
- and neither of you heard the page turn.

- You hear it.
- That's the only difference between you.
- It's everything.

### p10.lift · narrator · speed 1.12 · gap 1.3
- So you lift them slowly.
- One more time.
- Past the window. Past the lamp. Not quite to the top of the world.
- Close enough.
- They're laughing. They don't know.
- They think it's just a Tuesday —
- let them think it's just a Tuesday —
- and you hold them up there

### p10.hold1 · narrator · speed 1.15
- as long as your arms will let you,

### p10.hold2 · narrator · speed 1.15
- and then a little longer,

### p10.hold3 · narrator · speed 1.15
- and then a little longer than that,

### p10.down · narrator · speed 1.15
- and then
- you put them down.

### p10.stop · narrator · speed 1.2
- Full stop.

### p10.kid · your_kid
- ONE MORE TIME!

---

## Act IV — ,

### act4.card · grandkid
- One more time, Granddad!

### act4.comma · narrator
- You thought that was the end of the sentence.
- Full stop. Done. Close the book.
- And then somebody small climbs into your lap,
- grabs that full stop with both hands,
- and tugs a little tail out of the bottom of it.
- A comma.
- Turns out a five-year-old can do that.
- Turns out the sentence keeps going.

### Page 11 · Read It Again

### p11.fox · narrator
- The book's almost as old as you are.
- It's mostly tape now.
- So are you, more or less.
- The fox on page four doesn't pop up anymore so much as *leans*,
- like an old man getting out of a chair,
- which, fair enough.

### p11.heart · narrator
- You know this book by heart.
- You knew it by heart in your mother's voice.
- You knew it by heart in your own,
- reading it to a kid who's standing in the doorway right now
- with grey in their hair,
- pretending not to listen.
- Read a book enough times and you end up living in it.

### p11.tape · narrator
- Here's the other thing nobody tells you:
- you can feel the times running out,
- the way you can feel the end of a roll of tape.
- And when you're running out of something,
- you get a choice.
- Hold on to it,
- or give it away.

### p11.give · narrator
- So you give it away.
- You give it away like a millionaire.
- Yes.
- Yes.
- Again.
- *Hello again, fox.*
- One more time.

### p11.gk.read · grandkid
- Read it one more time, Granddad.

### p11.gk.omt · grandkid
- One more time, Granddad!

### p11.gk.me · grandkid
- I'll do it!

### p11.you.fox · you_old
- And the fox jumped up... and shouted: hello again.

### Page 12 · The Best Lie There Is

### p12.intro · narrator
- From the chair by the window
- you watch your kid —
- *your kid* —
- throw their kid at the sky.
- Up past the window. Up past the lamp.
- Up past the top of their head,
- which is, apparently, still the top of the world.
- Some facts don't change.

### p12.lying · narrator
- Lying.

### p12.glasses · narrator
- You laugh so hard you have to take your glasses off.

### p12.tell · narrator
- You could tell them.
- You could tell them about the fold between the pages.
- About drawers closing in other rooms.
- About how one day they'll say *last one*
- and mean it,
- and neither of them will hear it.

### p12.dont · narrator
- You don't.
- You let them lie.
- It's a good lie.
- It's the best lie there is.
- It's the one that kept you in the air.

### p12.shout · narrator
- So you cup your hands around your mouth
- and shout it with them,
- every letter a capital:

### p12.end · narrator
- And your kid groans like an old door,
- and does it anyway.

### p12.gk · grandkid
- ONE MORE TIME!

### p12.kid.last · your_kid_grown
- Last one.

### p12.kid.groan · your_kid_grown · speed 1.2
- Ohhh, go on then.

### p12.you.shout · you_old
- ONE
- MORE
- TIME!

---

## Act V — …

### act5.card · you_old · speed 1.2
- One more time…

### act5.say · narrator
- Say it like there's all the time in the world.

### Page 13 · The Last One

### p13.room · narrator
- Here's the room.

### p13.window · narrator
- Here's the window.

### p13.lamp · narrator
- Here's the lamp.

### p13.coat · narrator
- Here's the yellow raincoat on the hook by the door,
- fifty years out of fashion
- and still the brightest thing in the room.

### p13.hand · narrator
- Here's the hand that has held yours across every page of this book:
- the bike shed, the two a.m. dance floor,
- the hospital, the school gate, the long grey middle,
- the good chair, the bad hip,
- all of it.

### p13.promise · narrator
- Remember what you promised, all those pages ago?
- Not one more time.
- All of them.
- Every time you had left.
- And you kept it.
- You kept it longer than your hair.
- Longer than your knees.
- Longer than the fox on page four.

### p13.left · narrator
- There aren't many left now.
- You both know.

### p13.ask · narrator
- So you turn your head on the pillow,
- and you don't have to ask —
- you've never had to ask —
- but you ask anyway,
- because some questions are better than their answers:

### p13.yes · narrator
- And the world,
- which has been saying *no* to you so much lately,
- your back, your eyes, the stairs, the car keys,
- leans in close,
- and says yes.

### p13.words · narrator
- Everybody told you about three little words.
- Turns out you'd been saying them all along,
- in a kitchen, on a pier, in a bike shed, on a pillow.
- You just said them like this:
- *one more time.*

### p13.you.ask · you_old · speed 1.15
- One more time?

### p13.person.yes · person_old · speed 1.2
- Yes.

### Page 14 · One More Breath

### p14.in1 · narrator · speed 1.1
- In.
- The whole book rises.

### p14.out1 · narrator · speed 1.1
- Out.
- It settles.

### p14.in2 · narrator · speed 1.1
- In —
- that's all a pop-up book is, really:
- a thing that breathes when somebody opens it.

### p14.in3 · narrator · speed 1.1
- In —
- a face behind two hands.

### p14.in4 · narrator · speed 1.1
- In —
- the top of the world. Hands. Always hands.

### p14.in5 · narrator · speed 1.1
- In —
- salt water, a bike bell, rain on a tin roof,
- a song that ended fifty years ago
- that you can still hear.
- You can still hear it.

### p14.in6 · narrator · speed 1.1
- In —
- a fox on page four.

### p14.in7 · narrator · speed 1.15
- In.
- One more.

### p14.in8 · narrator · speed 1.2
- In.
- One more.

### p14.in9 · narrator · speed 1.3
- In…

### p14.go · narrator · speed 1.15
- Go on.
- As many as you like.

### p14.enough · narrator · speed 1.15 · gap 1.3
- Not one of them will ever say *enough.*
- That word is yours.
- So when you're ready —
- and only when you're ready —
- close the book.

### p14.ready · narrator · speed 1.15 · gap 1.3
- Ready?
- Close the book.

### p14.out · narrator · speed 1.15
- Out.

### p14.closer · narrator · speed 1.15
- The more you close it,
- the closer the two of you get.

### p14.near · narrator · speed 1.2
- Close enough.

### p14.close · narrator · speed 1.15 · gap 1.3
- Close your eyes.
- Remember the very first thing anyone ever taught you?
- Before words. Before *more.*
- A face behind two hands.
- What goes away

---

## The back cover — !

### back.1 · narrator · gap 1.4
- Nothing in a pop-up book breaks when you close it.
- That's how they're made.
- Everything folds down flat,
- and waits.

### back.fox · fox
- HELLO AGAIN.

### back.comes · narrator
- …comes back.

### back.kid · kid
- ONE MORE TIME!

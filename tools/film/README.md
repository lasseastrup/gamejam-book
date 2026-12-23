# The film

A minute and a half, cut from the game itself. Nothing in it is drawn or animated for the film: `shoot.js` opens the game, puts the camera somewhere, moves the paper the way a hand would, and takes the pictures one by one. So when the game gets new pictures or people, the film can be shot again with them.

It doesn't give the story away. It shows the cover, the first page, the punctuation marks between the chapters, the three red dots, and a few seconds of pages 1 to 4. Of everything that comes after page 4, and of the end, it shows nothing. Please keep it that way.

```sh
OUT=/tmp/film PLAYERS=~/instruments sh tools/film/make.sh
```

| File | What it does |
|---|---|
| `film.js` | the cut: which clip comes when, where the camera is, and what moves. From the gold letters to the first chapter it is one unbroken take |
| `first.js` | what happens when on the game's first page, read straight out of the game (`game/src/spreads/first.js`): camera, movements, sounds |
| `shoot.js`, `lib.js` | take the clips out of the game, picture by picture, each into its own folder. `node shoot.js film.js out 480 270 2 4 D F5` makes small, quick ones of two clips to look at; `B:120-240` takes only those pictures of a clip, so that several can share a long one; `DRAWS=2` draws every picture twice before it is taken, which ultra (quality 4) needs for its light; `GAME=http://localhost:8767` shoots a copy of the game that is served there, so that the game itself can go on changing during a long shoot |
| `times.js` | what is said and what is read, and when |
| `ink.py` | how bright it is behind the words in the finished pictures, and so whether they are written in dark or in light ink |
| `words.js` | the floating words, as transparent pictures |
| `music.py` | the film's own score, played by the same orchestra as the game's (`../music`); under the poem it is the game's own piece for the first page |
| `mix.py` | voices, paper, the air in the room, and the music, which steps back for whoever is speaking |
| `lines.py`, `lines/` | what the narrator says in the film and nowhere in the book, with the time of every word |
| `cast.py`, `voice/` | twelve people saying the three words one at a time, and a laugh |
| `assemble.py` | lays it all on top of each other. `SIZE=480x270 FPS=12` for a small, rough version |

`media/one-more-time.mp4` on the front page of the repository is a smaller copy:

```sh
ffmpeg -i /tmp/film/one-more-time.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart media/one-more-time.mp4
```

All times are seconds of the film. If you move something, it is written down in up to four places: `film.js` (seen), `times.js` (said), `music.py` and the paper sounds in `mix.py` (heard).

It needs Node with Playwright and its Chromium, `ffmpeg`, and Python with `numpy`, `scipy` and `pillow`.

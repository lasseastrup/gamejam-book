# The film

A minute and a half, cut from the game itself. Nothing in it is drawn or animated for the film: `shoot.js` opens the game, puts the camera somewhere, moves the paper the way a hand would, and takes the pictures one by one. So when the game gets new pictures or people, the film can be shot again with them.

```sh
OUT=/tmp/film PLAYERS=~/instruments sh tools/film/make.sh
```

| File | What it does |
|---|---|
| `film.js` | the cut: which clip comes when, where the camera is, and what moves. The first thirty seconds after the title are one unbroken take through the whole book |
| `shoot.js`, `lib.js` | take the clips out of the game, picture by picture, each into its own folder. `node shoot.js film.js out 480 270 1 4 B D1` makes small, quick ones of two clips to look at |
| `times.js` | what is said and what is read, and when |
| `words.js` | the floating words, as transparent pictures |
| `music.py` | the film's own score, played by the same orchestra as the game's (`../music`) |
| `mix.py` | voices, paper, the air in the room, and the music, which steps back for whoever is speaking |
| `cast.py`, `voice/` | twelve people saying the three words one at a time, and a laugh |
| `assemble.py` | lays it all on top of each other |

`media/one-more-time.mp4` on the front page of the repository is a smaller copy:

```sh
ffmpeg -i /tmp/film/one-more-time.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart media/one-more-time.mp4
```

All times are seconds of the film. If you move something, it is written down in up to four places: `film.js` (seen), `times.js` (said), `music.py` and the paper sounds in `mix.py` (heard).

It needs Node with Playwright and its Chromium, `ffmpeg`, and Python with `numpy`, `scipy` and `pillow`.

# Where the music comes from

The score is written for this game: one waltz in D, sixteen bars, that every page plays its own way. It lives as notes in `pieces.py`, is played by `players.py` and `score.py`, and ends up as recordings in `game/assets/music/`.

The players are sampled instruments. Every one of them was given to the public domain (Creative Commons Zero 1.0). CC0 asks for no credit. They get it anyway.

| Instruments | From | Recorded and made by |
|---|---|---|
| Strings, harp, woodwinds, brass, upright piano, glockenspiel, marimba, timpani, cymbals, triangle, tambourine | [VSCO 2, Community Edition](http://vis.versilstudios.net/vsco-community.html) 1.1.0, Versilian Studios | Sam Gossner and Simon Dalzell, cut by Elan Hickler |
| Button accordion (a Hohner) | [FreePats](http://freepats.zenvoid.org/), version 2024-03-21 | recorded by Jeff Stauffer, made by michael02022, with help from Piotr Barz |
| Spanish classical guitar | [FreePats](http://freepats.zenvoid.org/Guitar/acoustic-guitar.html), version 2019-06-18 | Roberto, FreePats |
| The tooth of a music box, all other teeth are made from it | [Freesound 157263](https://freesound.org/s/157263/) | baujahr66 |

The recordings are not in this repository, apart from the music box tooth. To render the music again, put them in a folder, point `$PLAYERS` at it and run `python score.py`.

The music box in the game itself (the notes that answer when someone says the three words) is played live, from the same tooth. The room it all sounds in is made from nothing, in `score.py`.

#!/bin/sh
# The whole film again, out of the game as it is now.
#   OUT=<a folder with 3 GB to spare> PLAYERS=<the instruments, see ../music/players.py> sh tools/film/make.sh
set -e
cd "$(dirname "$0")"; : "${OUT:?a folder for the pictures}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
python3 -m http.server 8765 -d ../../game > "$OUT/http.log" 2>&1 & trap "kill $!" EXIT
DRAWS=2 node shoot.js film.js "$OUT/clips" 1920 1080 4 24               # in ultra: a few hours without a graphics card
python3 ink.py "$OUT/clips" "$OUT/ink.json"
node words.js "$OUT/ink.json" "$OUT/words" 1920 1080 24
python3 music.py "$OUT/music.npy"
python3 mix.py "$OUT/music.npy" "$OUT/mix.wav"
python3 assemble.py "$OUT/clips" "$OUT/words" "$OUT/mix.wav" "$OUT/one-more-time.mp4"

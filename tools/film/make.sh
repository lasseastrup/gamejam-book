#!/bin/sh
# The whole film again, out of the game as it is now.
#   OUT=<a folder with 3 GB to spare> PLAYERS=<the instruments, see ../music/players.py> sh tools/film/make.sh
set -e
cd "$(dirname "$0")"; : "${OUT:?a folder for the pictures}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
python3 -m http.server 8765 -d ../../game > "$OUT/http.log" 2>&1 & trap "kill $!" EXIT
node shoot.js film.js "$OUT/clips" 1920 1080 3 24                       # an hour or two without a graphics card
node words.js "$OUT/words" 1920 1080 24
python3 music.py "$OUT/music.npy"
python3 mix.py "$OUT/music.npy" "$OUT/mix.wav"
python3 assemble.py "$OUT/clips" "$OUT/words" "$OUT/mix.wav" "$OUT/one-more-time.mp4"

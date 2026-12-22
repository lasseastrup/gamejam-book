# Voices

Every line in the game is acted by an [ElevenLabs](https://elevenlabs.io) voice, one take per cue, in one go, so that it keeps its breath and its phrasing. `record.py` makes the recordings and writes down when every word is said, so that the words can float up as they are spoken.

| File | What it says |
|---|---|
| [`story/voice-script.md`](../../story/voice-script.md) | the words of every cue, and who says them |
| [`story/performance.md`](../../story/performance.md) | the same words with stage directions in `[square brackets]`, which are never spoken |
| `voices.json` | which voice plays whom. A list of voices is a crowd. `pitch` moves a whole voice up, throat and all (in semitones), for smaller people; `gain` makes it louder or softer |
| `takes.json` | which take of a cue is used, counted from 0 |

It writes `game/assets/voice/<cue>.mp3` and `game/assets/voice/manifest.json`.

## Recording

You need Python 3.10 or later with `numpy`, `ffmpeg`, and an ElevenLabs key that may use text to speech in `ELEVENLABS_API_KEY`.

```sh
python tools/voice/record.py                   # every cue whose words, directions or voice have changed
python tools/voice/record.py 'p1.*' --check    # these, and have a speech recogniser listen to them
python tools/voice/record.py --retake p2.up    # another take of this one
```

- **Changing a line:** change it in both story files. If the two don't agree, the recording stops and says where.
- **Changing how it is said:** change the directions in `performance.md`. A take that doesn't work is usually a direction that says too much. Short ones, in plain words, work best: `[hushed, amused, tender]`.
- **Listening:** `--check` runs [faster-whisper](https://github.com/SYSTRAN/faster-whisper) over the takes and takes a cue again, twice at most, when words are missing. It mishears shouts and giggles, so listen to a flagged cue yourself before you worry.
- **Nothing is paid for twice.** Every take is kept in `tools/voice/cache/` (or `$VOICE_CACHE`) on the machine that asked for it, and is not committed.
- **Pauses:** never less than a tenth of a second between lines, a third after a full stop, three quarters between stanzas. Longer ones come from the actor.
- **Level:** every cue is brought to the same loudness, with a soft limit for shouts.

The cue ids are used in the game (`game/src/spreads/*.js`). If you rename one, change it there too.

## What is left from the first version

`generate.py`, `cast.json`, `elevenlabs.json`, `check.py` and `requirements.txt` made the voices of the first version, partly with [Piper](https://github.com/OHF-Voice/piper1-gpl). `record.py` still uses `generate.py` to read the script.

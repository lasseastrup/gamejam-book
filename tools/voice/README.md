# Voices

`generate.py` turns [`story/voice-script.md`](../../story/voice-script.md) into the game's audio: one MP3 per cue in `game/assets/voice/`, plus `manifest.json` with the text and the start and end time of every line and word. The game uses those times to ink the words on the page as they are spoken.

Two engines make the voices:

- **ElevenLabs** says the cues that [`elevenlabs.json`](elevenlabs.json) lists, for the speakers it gives a voice. For now that is the narrator of the cover and Act I, and mum in Act I.
- **[Piper](https://github.com/OHF-Voice/piper1-gpl)** says everything else. Its voices are free and run locally, and they are placeholders until the game gets better ones.

## Setup

You need Python 3.10 or later and `ffmpeg`.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r tools/voice/requirements.txt
```

The first run downloads each Piper voice it needs from Hugging Face (`rhasspy/piper-voices`) into `tools/voice/models/`. That folder is about 500 MB and is not committed.

For ElevenLabs, put an API key that may use text to speech in `ELEVENLABS_API_KEY`. The script calls the API itself, so there is nothing more to install.

## Making the audio

```sh
python tools/voice/generate.py                # remake every cue whose text or voice changed
python tools/voice/generate.py --only 'p4.*'  # just these cues
python tools/voice/generate.py --force        # remake everything
python tools/voice/generate.py --list         # list the cues, and which engine says each
python tools/voice/generate.py --audition en_GB-cori-high en_US-ryan-high   # try Piper voices on the audition cue
```

- **What is said:** `story/voice-script.md`. A cue is a `### id · speaker` heading, and its lines are the `-` items under it. The top of that file explains pauses, stanzas, speed and emphasis.
- **Who says it:** `cast.json` gives every speaker a Piper voice: a model, plus a speaker id for multi-speaker models (`en_GB-vctk-medium`), `pitch` in semitones and `length_scale` (above 1 is slower). `elevenlabs.json` then hands some cues to ElevenLabs (below).
- **Cue ids are used in the game code** (`game/src/story/*.js`). If you rename a cue, change it there too.

## ElevenLabs

```json
"model": "eleven_multilingual_v2",
"loudness": -16.5,
"cues": ["cover.*", "act1.*", "p1.*", "p2.*", "p3.*"],
"voices": { "narrator": "NOpBlnGInO9m6vDvFkFC", "mum": "Qggl4b0xRMiqOwhPtVWT" },
"takes": { "p1.more": 2, "p1.boo": 2 }
```

- **Which cues:** a cue goes to ElevenLabs when its id matches one of `cues` and its speaker has a voice in `voices`. To voice more of the game, add to `cues` (`"p4.*"`, or `"*"` for all of it). To voice a character, add their speaker name from the script with a voice id. A voice can also be `{"voice": "<id>", "model": "eleven_v3", "voice_settings": {"stability": 0.4}, "volume": 1.0}`. Without `voice_settings`, the voice's own settings in ElevenLabs apply.
- **How a cue is said:** each cue is one take. Its lines are joined by line breaks and its stanzas by blank lines, so the voice reads it as one piece, and its own pauses are kept. A stanza break is held for at least the stanza gap. A `(pause N)` splits a cue into separate takes with N seconds between them, and each take is told what comes before and after it. Capitals stay, as emphasis. `· speed` in the script becomes ElevenLabs' speed (0.7 to 1.2).
- **Timings:** ElevenLabs gives the start and end of every character it says, so each word is timed from its first and last letter.
- **Level:** every take is brought to `loudness` (in LUFS), with a limiter for shouts, so the narration sits at the same level as the Piper lines.
- **Takes and the cache:** every take ElevenLabs sends is kept in `tools/voice/cache/` on the machine that asked for it (not committed), so a rebuild there never pays for the same take twice. Takes are seeded from the cue id. To try a fresh take of a cue you don't like, give it a new number in `takes` (`"p2.up": 2`) and run the script: only that cue is asked for again. Set it back to go back to an earlier take, from the cache.
- **Cost:** ElevenLabs bills by the character. The narration of the cover and Act I is about 2,200 characters, mum's Act I lines about 300, and the whole script about 12,000.

### Checking takes

```sh
pip install faster-whisper
python tools/voice/check.py                  # every cue ElevenLabs says
python tools/voice/check.py 'p1.*' cover.2   # just these
python tools/voice/check.py --all            # every cue, Piper's too
```

`check.py` runs the built audio through a speech recogniser, Whisper. It lists the words a take skipped, changed or added, and how far each word's ink time is from when it is heard. It downloads its model (about 500 MB) the first time. A word heard split up ("peek a boo" for "Peekaboo!") counts as said. A recogniser mishears too: it often misses a short shout like "BOO!" and hears a quick "a" as "of". So listen to a flagged cue before asking for another take.

## Other engines

Only `generate.py` knows which engine is in use. The script, the manifest and the game stay the same.

- **An engine that gives character or word timings for a whole take**, like ElevenLabs, can follow `ElevenLabsBackend`: a `take(text, settings, seed, previous_text, next_text)` that returns the audio and the start and end of every character, with `render_takes` cutting it into lines and words.
- **An engine that says a sentence at a time**, like Piper, can follow `PiperBackend`, with these four members:
  - `name`: a short string.
  - `sample_rate(settings)`: the sample rate of the audio it returns.
  - `synthesize(text, settings, speaker)`: returns `(audio, sample_rate, words)`. `audio` is a mono float32 NumPy array. `words` has one `[start_sample, end_sample, spoken]` entry per word the engine spoke.
  - `phoneme_count(text, settings)`: the size of one word, measured the same way the script measures `spoken`. For an engine without phonemes, `return pcount(text)` counts letters on both sides. The sizes let the script match the engine's words to the words on screen, even when the two split words differently.

  If an engine gives no word timings, return an empty `words` list. The script then spreads the words evenly over each line. That works, but the inking won't follow the voice as closely.
- **Recorded voice actors:** name each take after its cue (`p4.jump.mp3`), and write a backend that loads the file instead of calling an engine.

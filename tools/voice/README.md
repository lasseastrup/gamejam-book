# Voices

`generate.py` turns [`story/voice-script.md`](../../story/voice-script.md) into the game's audio: one MP3 per cue in `game/assets/voice/`, plus `manifest.json` with the text and the start and end time of every line and word. The game uses those times to ink the words on the page as they are spoken.

The voices in this early version are [Piper](https://github.com/OHF-Voice/piper1-gpl) voices: free, and run locally. They are placeholders until the game gets better ones.

## Setup

You need Python 3.10 or later and `ffmpeg`.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r tools/voice/requirements.txt
```

The first run downloads each voice model it needs from Hugging Face (`rhasspy/piper-voices`) into `tools/voice/models/`. That folder is about 500 MB and is not committed.

## Making the audio

```sh
python tools/voice/generate.py                # remake every cue whose text or voice changed
python tools/voice/generate.py --only 'p4.*'  # just these cues
python tools/voice/generate.py --force        # remake everything
python tools/voice/generate.py --list         # list the cues
python tools/voice/generate.py --audition en_GB-cori-high en_US-ryan-high   # try voices on the audition cue
```

- **What is said:** `story/voice-script.md`. A cue is a `### id · speaker` heading, and its lines are the `-` items under it. The top of that file explains pauses, stanzas, speed and emphasis.
- **Who says it:** `cast.json` maps each speaker to a Piper model, plus a speaker id for multi-speaker models (`en_GB-vctk-medium`), `pitch` in semitones and `length_scale` (above 1 is slower).
- **Cue ids are used in the game code** (`game/src/story/*.js`). If you rename a cue, change it there too.

## Swapping in better voices

Only `generate.py` knows which voice engine is in use. The script, the manifest and the game stay the same.

1. Write a class next to `PiperBackend` with the same four members:
   - `name`: a short string. It is stored in the manifest.
   - `sample_rate(settings)`: the sample rate of the audio it returns.
   - `synthesize(text, settings, speaker)`: returns `(audio, sample_rate, words)`. `audio` is a mono float32 NumPy array. `words` has one `[start_sample, end_sample, spoken]` entry per word the engine spoke, where `spoken` is that word's text.
   - `phoneme_count(text, settings)`: the size of one word, measured the same way the script measures `spoken`. For an engine without phonemes, `return pcount(text)` counts letters on both sides. The sizes let the script match the engine's words to the words on screen, even when the two split words differently.
2. Create that class where the script makes `PiperBackend(MODELS)`, in `build()` and `audition()`.
3. Put the new engine's voice ids in `cast.json`, then run `generate.py --force`.

If an engine gives no word timings, return an empty `words` list. The script then spreads the words evenly over each line. That works, but the inking won't follow the voice as closely.

Two engines that give timings:

- **ElevenLabs:** the `/v1/text-to-speech/{voice_id}/with-timestamps` endpoint returns the audio and the start and end time of every character. Group the characters into words at the spaces.
- **OpenAI TTS:** `gpt-4o-mini-tts` takes an `instructions` prompt for the delivery (good for the shouted and whispered lines). It returns audio only. Get word times by running the audio through a forced aligner, or use the even spread described above.

The game also takes recorded voice actors. Name each take after its cue (`p4.jump.mp3`), and write a backend that loads the file instead of calling an engine.

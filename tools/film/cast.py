"""Twelve people say three words, one at a time; and somebody laughs. Their takes are in voice/.

    ELEVENLABS_API_KEY=... python cast.py [who ...]
"""
import base64, json, os, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); WHO = json.load(open(HERE + '/../voice/voices.json'))['voices']
HOW = {'kid': '[shouting happily]', 'your_kid': '[shouting happily]', 'grandkid': '[shouting happily]', 'you_teen': '[excited]', 'you': '[joyful, loud]', 'you_old': '[joyful, loud]', 'person': '[joyful]', 'person_old': '[joyful]', 'mum': '[joyful, loud]', 'dad': '[joyful, loud]', 'your_kid_grown': '[joyful, loud]', 'narrator': '[warm, joyful]'}


def say(voice, text, seed, stability):
    r = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128', data=json.dumps({'text': text, 'model_id': 'eleven_v3', 'seed': seed, 'voice_settings': {'stability': stability, 'similarity_boost': 0.8, 'use_speaker_boost': True}}).encode(), headers={'Content-Type': 'application/json', 'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', '')}, method='POST')
    return base64.b64decode(json.load(urllib.request.urlopen(r, timeout=90))['audio_base64'])


for w in sys.argv[1:] or [*HOW, 'laugh']:
    x = say(WHO['kid']['voice'], '[excited giggle] [laughs happily] Hahahaha!', 14, 0.0) if w == 'laugh' else say(WHO[w]['voice'], HOW[w] + ' ONE! ... MORE! ... TIME!', 7, 0.5); open(f'{HERE}/voice/{w}.mp3', 'wb').write(x); print(w, len(x) // 1024, 'KB')

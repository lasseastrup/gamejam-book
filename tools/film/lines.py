"""What the narrator says in the film and nowhere in the book. Recorded like every other line (../voice/record.py), into lines/, with the time of every word in lines/lines.json.

    WORDS_MODEL=... python lines.py [take]        ($WORDS_MODEL: see ../voice/words.py)
"""
import json, os, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / 'voice'))
import record  # noqa: E402

LINES = {'three': "[soft, close, as if it were a secret] Three small words.\n\n[pause] [warm, tender, unhurried, with a smile] You've been saying them all your life."}
record.OUT = HERE / 'lines'; record.OUT.mkdir(exist_ok=True); take = int(sys.argv[1]) if len(sys.argv) > 1 else 0; out = {}
for id_, text in LINES.items():
    out[id_] = record.build({'id': id_, 'speaker': 'narrator', 'text': text}, {}, take); print(id_, out[id_]['duration'], [(w[0], round(float(w[2]), 2), round(float(w[3]), 2)) for l in out[id_]['lines'] for w in l['words']])
(HERE / 'lines/lines.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')

"""Several figures in one file, because they always come together: one thing to wait for instead of fifteen.

    python tools/figures/pack.py game/assets/figures mum face-away face-boo face-tender face-tongue mum-head

puts <id>.json, <id>.webp and <id>_n.webp of everybody named into mum.json and takes the single files away:

    {"<id>": [<its outline>, "<its colours>", "<its slopes>"], ...}      webp, base64

Who comes in which file: FAMILIES in game/src/paper/figure.js. small() finds a figure wherever it is.
"""
import base64, io, json, os, sys


def pack(folder, name, ids):
    f, one = f'{folder}/{name}.json', {}; read = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
    for i in ids: one[i] = [json.load(open(f'{folder}/{i}.json')), read(f'{folder}/{i}.webp'), read(f'{folder}/{i}_n.webp')]
    json.dump(one, open(f, 'w'), separators=(',', ':'))
    for i in ids:
        for e in ('.json', '.webp', '_n.webp'): os.remove(f'{folder}/{i}{e}')
    print(f, len(one), 'figures', os.path.getsize(f) // 1024, 'KB')


def small(folder, i):                       # its outline, its colours and its slopes, as files
    if os.path.exists(f'{folder}/{i}.json'): return json.load(open(f'{folder}/{i}.json')), open(f'{folder}/{i}.webp', 'rb'), open(f'{folder}/{i}_n.webp', 'rb')
    for f in sorted(os.listdir(folder)):
        if f.endswith('.json') and not f.startswith('big') and not os.path.exists(f'{folder}/{f[:-5]}.webp'):
            j = json.load(open(f'{folder}/{f}'))
            if i in j: return j[i][0], *(io.BytesIO(base64.b64decode(s)) for s in j[i][1:])
    raise FileNotFoundError(f'{folder}/{i}')


if __name__ == '__main__': pack(sys.argv[1], sys.argv[2], sys.argv[3:])

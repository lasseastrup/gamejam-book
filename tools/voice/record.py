#!/usr/bin/env python3
"""Record the whole cast, acted.

Reads story/performance.md (the words with stage directions) and
story/voice-script.md (the words as they are shown), and writes for every cue

    game/assets/voice/<cue>.mp3
    game/assets/voice/manifest.json    what is said, and when each word is

Every cue is one take in one go by an ElevenLabs voice (model eleven_v3), so it
keeps its breath and its phrasing. Takes are kept in tools/voice/cache/v3, so
nothing is paid for twice. --check has a speech recogniser listen to every cue
and take it again if a word is missing.

    python tools/voice/record.py                  # what has changed
    python tools/voice/record.py 'p1.*' --check   # these, and listen to them
    python tools/voice/record.py --retake p2.up   # another take
    python tools/voice/record.py --rebuild p2.up  # the same take, cut again

Set WORDS_MODEL (see words.py): then it listens where every word really is, and
puts the breathing space between two lines where nobody is speaking. Without it
no space is put in, and the words float up a little early or late.

The key is read from ELEVENLABS_API_KEY.
"""
import argparse, base64, concurrent.futures as cf, fnmatch, hashlib, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from generate import parse_script, display_tokens  # noqa: E402  the same reading of the script as before
import words as ear  # noqa: E402

OUT = ROOT / "game/assets/voice"; CACHE = Path(os.environ.get("VOICE_CACHE", HERE / "cache" / "v3")); SR = 44100
CONF = json.loads((HERE / "voices.json").read_text()); PICK = HERE / "takes.json"
VERSION = 3


def performance():
    cues, cur = {}, None
    for raw in (ROOT / "story/performance.md").read_text().splitlines():
        m = re.match(r"^### (\S+)(?:\s*\|\s*(\S+))?", raw)
        if m: cur = cues[m[1]] = {"id": m[1], "speaker": m[2] or "narrator", "text": []}
        elif cur is not None: cur["text"].append(raw.rstrip())
    for c in cues.values(): c["text"] = "\n".join(c["text"]).strip()
    return cues


def norm(w): return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'").replace("‘", "'")).strip("'")


def shown(cue, script):
    """The lines as they are shown: [[stanza, [[word, style], ...]], ...]."""
    if cue["id"] in script:
        out, st = [], 0
        for it in script[cue["id"]].items:
            if it.kind == "stanza": st += 1
            elif it.kind == "line": out.append([st, display_tokens(it.text)])
        return out
    out, st = [], 0
    for l in re.sub(r"\[[^\]]*\]", "", cue["text"]).splitlines():
        if not l.strip(): st += 1; continue
        out.append([st, display_tokens(l.strip())])
    return out


def ask(voice, text, seed, conf):
    body = {"text": text, "model_id": conf.get("model", "eleven_v3"), "seed": seed, "voice_settings": {"stability": conf.get("stability", 0.5), "similarity_boost": 0.8, "use_speaker_boost": True}}
    key = hashlib.sha1(json.dumps([voice, body], sort_keys=True).encode()).hexdigest()[:20]; f = CACHE / f"{key}.json"
    if f.exists(): return json.loads(f.read_text())
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_192"
    for fmt in ("mp3_44100_192", "mp3_44100_128"):
        for n in range(6):
            r = urllib.request.Request(url.replace("mp3_44100_192", fmt), data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "set-by-the-proxy")}, method="POST")
            try:
                d = json.loads(urllib.request.urlopen(r, timeout=300).read()); CACHE.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(d)); return d
            except urllib.error.HTTPError as e:
                msg = e.read()[:300]
                if e.code in (401, 402, 403) and fmt.endswith("192"): break
                if e.code in (429, 500, 502, 503, 504) and n < 5: time.sleep(3 * 2 ** n); continue
                raise SystemExit(f"ElevenLabs answered {e.code}: {msg!r}")
            except (urllib.error.URLError, TimeoutError, ConnectionError): time.sleep(3 * 2 ** n)
    raise SystemExit("ElevenLabs did not answer")


def pcm(mp3): return np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=mp3, check=True, capture_output=True).stdout, dtype="<f4").copy()


def spoken_words(al):
    """[text, start, end] for every spoken word: what stands in brackets is a direction."""
    out, cur, deep = [], None, 0
    for ch, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if ch == "[": deep += 1; cur = None; continue
        if ch == "]": deep -= 1; cur = None; continue
        if deep: continue
        if ch.isspace(): cur = None; continue
        if cur is None: cur = [ch, a, b]; out.append(cur)
        else: cur[0] += ch; cur[2] = b
    return [w for w in out if norm(w[0])]


def level(x, target=-19.0):
    n = SR // 20; k = len(x) // n; r = np.sqrt((x[: k * n].reshape(k, n) ** 2).mean(1) + 1e-12); loud = r[r > r.max() * 0.12]; g = 10 ** (target / 20) / (np.sqrt((loud ** 2).mean()) + 1e-9)
    y = x * g; lim = 0.89; return np.where(np.abs(y) > lim * 0.7, np.sign(y) * (lim * 0.7 + lim * 0.3 * np.tanh((np.abs(y) - lim * 0.7) / (lim * 0.3))), y)


def to16(x): return np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], input=x.astype("<f4").tobytes(), check=True, capture_output=True).stdout, dtype="<f4").copy()


def hush(x, lo, hi):
    """The quietest moment between two words, and how loud it still is there, next to the voice."""
    n = SR // 100; a = int(lo * SR); e = {i: float((x[max(0, i - n): i + n] ** 2).mean()) for i in range(a, max(a + 1, int(hi * SR)), n // 4)}; i = min(e, key=e.get); return i / SR, (e[i] / (2 * float((x ** 2).mean()) + 1e-12)) ** 0.5


def build(cue, script, take):
    who = CONF["voices"][cue["speaker"]]; people = who if isinstance(who, list) else [who]; lines = shown(cue, script); mix = None; words = None
    for i, p in enumerate(people):
        d = ask(p["voice"], cue["text"], take * 10 + i + p.get("seed", 1), {**CONF, **p}); x = pcm(base64.b64decode(d["audio_base64"])); w = spoken_words(d["alignment"])
        if p.get("pitch"):                                        # smaller or bigger people: the whole voice moves, throat and all
            k = 2 ** (p["pitch"] / 12); x = np.interp(np.arange(0, len(x), k), np.arange(len(x)), x).astype(np.float32); w = [[a, b / k, c / k] for a, b, c in w]
        if mix is None: mix, words = x, w
        else:
            o = int(SR * (0.03 + 0.05 * i)); n = max(len(mix), len(x) + o); m = np.zeros(n, np.float32); m[: len(mix)] += mix; m[o: o + len(x)] += x * 0.85; mix = m
    x = mix; toks = [(li, t) for li, (_, ts) in enumerate(lines) for t in ts]
    want = [norm(t[0]) for _, t in toks]; got = [norm(w[0]) for w in words]
    # one shown word can be several spoken ones ("two a.m.,") and the other way round
    spans, j = [], 0
    for k, (li, t) in enumerate(toks):
        parts = [norm(q) for q in re.split(r"[\s—–-]+", t[0]) if norm(q)] or [""]; s = None; e = None
        if j < len(got) and "".join(parts) == got[j]: spans.append([words[j][1], words[j][2]]); j += 1; continue
        for q in parts:
            if j < len(got) and (got[j] == q or got[j].startswith(q) or q.startswith(got[j])): s = words[j][1] if s is None else s; e = words[j][2]; j += 1
            elif j < len(got) and "".join(parts) == got[j]: s = words[j][1]; e = words[j][2]; j += 1; break
            else: raise SystemExit(f"{cue['id']}: script says {t[0]!r}, performance says {got[j] if j < len(got) else 'nothing'!r} (word {k + 1})")
        spans.append([s, e])
    if j != len(got): raise SystemExit(f"{cue['id']}: performance goes on: {got[j:j + 4]}")
    # the times that come with a take are wrong around a pause, a laugh or a breath: silence put in there would cut a word in two. So listen first
    if ear.MODEL and any(ear.letters(t[0]) for _, t in toks): spans = [list(r) for r in ear.listen(to16(x), [t[0] for _, t in toks])[0]]
    # breathing space: never less than this between lines, sentences and stanzas. Where the voice runs straight on, it is left alone
    cuts = []
    for k in range(1, len(toks)):
        a, b = toks[k - 1], toks[k]
        if a[0] == b[0] or not ear.MODEL: continue
        gap = spans[k][0] - spans[k - 1][1]; st = lines[a[0]][0] != lines[b[0]][0]; need = 0.75 if st else 0.32 if re.search(r"[.!?…][\"'”’)]*$", a[1][0]) else 0.10
        if not 0.05 < gap < need: continue
        at, loud = hush(x, spans[k - 1][1], spans[k][0])
        if loud < 0.032: cuts.append((at, need - gap))            # 30 dB under the voice, or it is no pause
    if cuts:
        y, last, shift, r = [], 0, [], np.linspace(0, 1, SR // 250, dtype=np.float32)
        for at, more in cuts: i = int(at * SR); p = x[last:i].copy(); p[-len(r):] *= r[::-1][-len(p):]; y += [p, np.zeros(int(more * SR), np.float32)]; last = i; shift.append((at, more))
        p = x[last:].copy(); p[: len(r)] *= r[: len(p)]; x = np.concatenate(y + [p]); spans = [[s + sum(m for a, m in shift if a <= s), e + sum(m for a, m in shift if a <= s)] for s, e in spans]
    # trim the ends
    n = SR // 100; r = np.sqrt((x[: len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12); on = np.where(r > max(r.max() * 0.012, 6e-4))[0]; first = min([s for s, _ in spans], default=9e9); a = max(0, min(on[0] * n / SR - 0.04, first - 0.02)); b = min(len(x) / SR, on[-1] * n / SR + 0.16)
    x = x[int(a * SR): int(b * SR)]; spans = [[max(0.0, s - a), max(0.0, e - a)] for s, e in spans]; f = int(SR * 0.012); x[:f] *= np.linspace(0, 1, f); x[-f * 4:] *= np.linspace(1, 0, f * 4)
    x = level(x, CONF.get("level", -19.0) + (people[0].get("gain", 0) if people else 0)); dur = len(x) / SR
    res, k = [], 0
    for st, ts in lines: ws = [[t[0], t[1], round(spans[k + i][0], 3), round(spans[k + i][1], 3)] for i, t in enumerate(ts)]; k += len(ts); res.append({"stanza": st, "start": ws[0][2], "end": ws[-1][3], "words": ws})
    f = OUT / f"{cue['id']}.mp3"; subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "4", str(f)], input=x.astype("<f4").tobytes(), check=True)
    return {"speaker": cue["speaker"], "file": f.name, "duration": round(dur, 3), "lines": res}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument("cues", nargs="*"); ap.add_argument("--check", action="store_true"); ap.add_argument("--retake", action="store_true"); ap.add_argument("--rebuild", action="store_true"); ap.add_argument("--jobs", type=int, default=3); a = ap.parse_args()
    perf = performance(); script = {c.id: c for c in parse_script(ROOT / "story/voice-script.md")}; takes = json.loads(PICK.read_text()) if PICK.exists() else {}
    mf = OUT / "manifest.json"; man = json.loads(mf.read_text()) if mf.exists() else {}; man = man if man.get("version") == VERSION else {"version": VERSION, "cues": {}}; old = man["cues"]; OUT.mkdir(parents=True, exist_ok=True)
    ids = [i for i in perf if not a.cues or any(fnmatch.fnmatch(i, p) for p in a.cues)]
    if a.retake:
        for i in ids: takes[i] = takes.get(i, 0) + 1
    def one(i):
        c = perf[i]; k = hashlib.sha1(json.dumps([VERSION, c, CONF, takes.get(i, 0), shown(c, script)], sort_keys=True).encode()).hexdigest()[:16]
        if not a.rebuild and old.get(i, {}).get("key") == k and (OUT / f"{i}.mp3").exists(): return i, old[i], False
        r = build(c, script, takes.get(i, 0)); r["key"] = k; return i, r, True
    new, bad = [], []
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        for f in cf.as_completed([ex.submit(one, i) for i in ids]):
            try: i, r, fresh = f.result()
            except SystemExit as e: bad.append(str(e)); print("!", e, flush=True); continue
            old[i] = r
            if fresh: new.append(i); print(f"{i:18} {r['speaker']:14} {r['duration']:6.2f} s", flush=True)
    ids = [i for i in ids if i in old]
    if a.check and ids:
        from faster_whisper import WhisperModel
        import difflib
        m = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2)
        for i in ids:
            want = [norm(q) for l in old[i]["lines"] for w in l["words"] for q in re.split(r"[\s—–-]+", w[0]) if norm(q)]
            if not want: continue
            for go in range(3):
                x = pcm((OUT / f"{i}.mp3").read_bytes()); x = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32); s, _ = m.transcribe(x, language="en", beam_size=3); heard = [norm(q) for g in s for q in re.split(r"[\s—–-]+", g.text) if norm(q)]
                q = difflib.SequenceMatcher(a=want, b=heard, autojunk=False).ratio()
                if q > 0.8 or go == 2: print(f"{'  ' if q > 0.93 else '? '}{i:18} {q:.2f}" + ("" if q > 0.93 else f"   heard: {' '.join(heard)}"), flush=True); break
                takes[i] = takes.get(i, 0) + 1; _, old[i], _ = one(i)
    man["cues"] = {i: old[i] for i in perf if i in old}; mf.write_text(json.dumps(man, ensure_ascii=False, separators=(",", ":"))); PICK.write_text(json.dumps(takes, indent=1, sort_keys=True) + "\n")
    for f in OUT.glob("*.mp3"):
        if f.stem not in man["cues"] and len(man["cues"]) == len(perf): f.unlink()
    print(f"{len(new)} new, {len(man['cues'])} of {len(perf)} cues, {sum(c['duration'] for c in man['cues'].values()) / 60:.1f} minutes")
    if new and not ear.MODEL: print("Now run words.py --write, so that every word floats up when it is really said.")


if __name__ == "__main__": main()

"""Builds src/organ.json and the bundled files in public/samples/organ for the recorded organs (src/organ.js).

  python3 tools/organ-samples.py <folder with the downloaded recordings>

The folder holds harm (evanyerburgh/euterpea-harmonium, Harmonium_*.wav; recorded by donyaquick, freesound.org 330410, CC0)
and ren (VCSL "Renaissance Organ", RenOrgan_*.wav, CC0). Each note is cut to its start, its pitch is measured against its
name (the app tunes the deviation away), and a seamless loop is baked in, so a held chord sounds for as long as it is held.
Table: {organ: {note: [file, cents, loop start (s), loop end (s)]}}
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 48000
N = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public/samples/organ')
FADE = int(.35 * SR)


def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)


def highpass(x, fc):
    X = np.fft.rfft(x)
    r = (np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1e-3) / fc) ** 4
    return np.fft.irfft(X * r / np.sqrt(1 + r * r), len(x))


def onset(x):
    h = SR // 200
    n = len(x) // h
    e = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1))
    return max(0, int(np.argmax(e > np.median(e) * .12)) * h - h)


def cents(x, f0):
    """Deviation from f0 of the strongest low harmonics, each from its interpolated spectral peak."""
    s = x[int(.8 * SR):int(3.2 * SR)]
    n = 1 << 19
    X = np.abs(np.fft.rfft(s * np.hanning(len(s)), n))
    out = []
    for h in (1, 2, 3, 4):
        a, b = (int(f0 * h * 2 ** (k / 1200) * n / SR) for k in (-70, 70))
        i = a + int(np.argmax(X[a:b]))
        out.append((X[i], 1200 * np.log2(i * SR / n / (f0 * h))))
    w = sum(p for p, _ in out)
    return round(sum(p * c for p, c in out) / w)


def loop(x):
    """Best matching pair of places 1.6-3.2 s apart; the join is crossfaded into the end of the loop."""
    a = int(1.0 * SR)
    ref = x[a - FADE:a]
    lo, hi = a + int(1.6 * SR), min(a + int(3.2 * SR), len(x) - int(.45 * SR))
    seg = x[lo - FADE:hi]
    n = 1 << int(np.ceil(np.log2(len(seg) + FADE)))
    c = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(ref, n)), n)[:hi - lo]
    e = np.concatenate([[0], np.cumsum(seg ** 2)])
    r = c / np.sqrt((e[FADE:FADE + hi - lo] - e[:hi - lo]) * (ref ** 2).sum() + 1e-12)
    k = int(np.argmax(r))
    b, q = lo + k, float(r[k])
    y = x[:b + SR // 10].copy()
    w = np.linspace(0, 1, FADE)
    g = 1 / np.sqrt(w * w + (1 - w) ** 2 + 2 * w * (1 - w) * max(0, q))  # keeps the level through the crossfade
    y[b - FADE:b] = (x[b - FADE:b] * (1 - w) + ref * w) * g
    y[b:] = x[a:a + len(y) - b]
    return y, a / SR, b / SR, q


def build(j):
    kind, f, name, key, pitch = j
    x = highpass(load(f), min(120, .7 * 440 * 2 ** ((pitch - 69) / 12)))
    x = x[onset(x):]
    c = cents(x, 440 * 2 ** ((pitch - 69) / 12))
    y, a, b, q = loop(x)
    y *= (.1 / np.sqrt((y[int(.5 * SR):] ** 2).mean()))
    y[:48] *= np.linspace(0, 1, 48)
    out = f'{key}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, kind, out)], input=y.astype(np.float32).tobytes(), check=True)
    return kind, key, [out, c, round(a, 6), round(b, 6)], q, float(np.abs(y).max())


jobs = []
for f in sorted(glob.glob(f'{SRC}/harm/**/Harmonium_*.wav', recursive=True)):
    k = re.search(r'Harmonium_([A-G]#?)(\d)\.wav$', f)
    if k and os.path.getsize(f):
        m = 12 * (int(k[2]) + 2) + N[k[1]]  # named one octave below its sounding pitch
        jobs.append(('harmonium', f, k[0], m, m))
for f in sorted(glob.glob(f'{SRC}/ren/RenOrgan_*.wav')):
    k = re.search(r'RenOrgan_(8foot|4foot|Full)_Room_([A-G]#?)(\d)_rr1\.wav$', f)
    m = 12 * (int(k[3]) + 2) + N[k[2]]
    jobs.append(({'8foot': 'ren8', '4foot': 'ren4', 'Full': 'renfull'}[k[1]], f, k[0], m, m + (12 if k[1] == '4foot' else 0)))
T = {}
for d in {j[0] for j in jobs}:
    os.makedirs(os.path.join(OUT, d), exist_ok=True)
with ThreadPoolExecutor() as pool:
    for kind, key, row, q, pk in pool.map(build, jobs):
        T.setdefault(kind, {})[key] = row
        if q < .9 or abs(row[1]) > 25 or pk > .95:
            print(f'check {kind} {key}: loop match {q:.2f}, {row[1]} cents, peak {pk:.2f}')
json.dump({k: dict(sorted(v.items())) for k, v in sorted(T.items())}, open(os.path.join(ROOT, 'src/organ.json'), 'w'), separators=(',', ':'))
print({k: (len(v), min(v), max(v)) for k, v in T.items()})

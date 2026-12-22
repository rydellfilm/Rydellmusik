"""Builds src/pluck.json and the bundled files in public/samples/pluck for the plucked folk instruments (src/pluck.js).

  python3 tools/pluck-samples.py <folder with the downloaded recordings>

The folder holds one sub-folder per library: phil (Philharmonia mandolin + banjo mp3), uke_fp (FreePats ukulele1 samples),
hz (sfzinstruments/hungarian_zither, *_mel_rr1/rr2.flac) and jm (JustMog bouzouki), each only if present.
Every note's pitch is measured against its name, the deviation (cents) goes in the table and the app tunes it away.
CC0 recordings are trimmed, high-passed under their own pitch and stored as Ogg here. The Philharmonia recordings may be used
freely but not passed on as samples, so they are NOT copied into this repo: only their file names are listed.
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 48000
N = {'c': 0, 'c#': 1, 'db': 1, 'd': 2, 'd#': 3, 'eb': 3, 'e': 4, 'f': 5, 'f#': 6, 'gb': 6, 'g': 7, 'g#': 8, 'ab': 8, 'a': 9, 'a#': 10, 'bb': 10, 'b': 11}
SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public/samples/pluck')
# Philharmonia mandolin notes from another, much shorter and duller take: left out, the neighbour a semitone or two away plays them
SKIP = {'mandolin': {'Cs5', 'Gs5', 'C6', 'Cs6', 'D6'}}


def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32)


def save(f, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '6', f], input=x.astype(np.float32).tobytes(), check=True)


def highpass(x, fc):
    X = np.fft.rfft(x)
    r = (np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1e-3) / fc) ** 4
    return np.fft.irfft(X * r / np.sqrt(1 + r * r), len(x))


def onset(x):
    h = SR // 1000
    n = len(x) // h
    e = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1))
    i = int(np.argmax(e > e.max() * .2))
    while i > 0 and e[i] > e.max() * .02 and e[i - 1] < e[i] * 1.1:
        i -= 1
    return i * h


def cents(x, m):
    n = 1 << 18
    s = x[int(.08 * SR):int(SR)]
    X = np.abs(np.fft.rfft(s * np.hanning(len(s)), n))
    best = (0, 0)
    for c in np.arange(-70, 71, 1.):
        f = 440 * 2 ** ((m - 69 + c / 100) / 12)
        best = max(best, (sum(X[int(round(f * h * n / SR))] / h ** .3 for h in range(1, 5)), c))
    return int(best[1])


def clean(f, m):
    x = highpass(load(f), min(250, .75 * 440 * 2 ** ((m - 69) / 12)))
    return x[onset(x):]


def note(name):
    k = re.match(r'([A-Ga-g])(s|#|%23|b)?(-?\d)$', name)
    return 12 * (int(k[3]) + 1) + N[k[1].lower() + {'s': '#', '%23': '#'}.get(k[2], k[2] or '')]


def store(d, name, x, sec):
    x = x[:int(sec * SR)].copy()
    n = min(len(x), int(.3 * SR))
    x[-n:] *= np.linspace(1, 0, n) ** 2
    save(os.path.join(OUT, d, name), x / np.abs(x).max() * .8)


T = {}
with ThreadPoolExecutor() as pool:
    for inst in ('mandolin', 'banjo'):
        jobs = []
        for f in sorted(glob.glob(f'{SRC}/phil/{inst}_*normal.mp3')):
            k = os.path.basename(f).split('_')
            if k[1] not in SKIP.get(inst, ()):
                jobs.append((f, note(k[1]), 'f' if k[3] == 'forte' or inst == 'mandolin' else 'p'))
        if jobs:
            T[inst] = {'f': {}, 'p': {}}
            for (f, m, l), c in zip(jobs, pool.map(lambda j: cents(clean(j[0], j[1]), j[1]), jobs)):
                T[inst][l][m] = [[os.path.basename(f), c]]

    def local(j):
        d, f, m, out, sec = j
        x = clean(f, m)
        store(d, out, x, sec)
        return m, out, cents(x, m)

    jobs = [('ukulele', f, note(os.path.basename(f)[:-5]), f'{note(os.path.basename(f)[:-5])}.ogg', 3.2) for f in sorted(glob.glob(f'{SRC}/uke_fp/*.flac')) if re.match(r'[A-G]', os.path.basename(f))]
    jobs += [('zither', f, note(k[1]), f'{note(k[1])}_{k[2]}.ogg', 5) for f in sorted(glob.glob(f'{SRC}/hz/*_mel_rr[12].flac')) for k in [re.search(r'zither_([a-g]b?\d)_mel_rr(\d)', f)]]
    # JustMog's bouzouki: 4 courses (G D A E, open and at the octave), pick, 4 strengths; see BZ below
    BZ = {'G open': 43, 'D open': 50, 'A open': 57, 'E open': 64, 'G octave': 55, 'D octave': 62, 'A octave': 69, 'E octave': 76}
    BZL = {}
    for f in sorted(glob.glob(f'{SRC}/jm/*')):
        k = re.search(r'([GDAE])[ -](open|octave)[ -]pick[ -](mid[ -]soft|mid[ -]hard|soft|hard)', os.path.basename(f), re.I)
        if k:
            m, s = BZ[f'{k[1].upper()} {k[2].lower()}'], k[3].lower().replace(' ', '').replace('-', '')
            BZL[f'{m}_{s}.ogg'] = s
            jobs.append(('bouzouki', f, m, f'{m}_{s}.ogg', 4.5))
    for d in {j[0] for j in jobs}:
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
        T[d] = {'f': {}, 'p': {}}
    for j, (m, out, c) in zip(jobs, pool.map(local, jobs)):
        if j[0] == 'bouzouki':
            l = {'midhard': 'f', 'hard': 'ff', 'soft': 'p', 'midsoft': 'mp'}[BZL[out]]
        else:
            l = 'f'
        T[j[0]].setdefault(l, {}).setdefault(m, []).append([out, c])
json.dump(T, open(os.path.join(ROOT, 'src/pluck.json'), 'w'), separators=(',', ':'))
print({k: {l: len(v) for l, v in t.items()} for k, t in T.items()})

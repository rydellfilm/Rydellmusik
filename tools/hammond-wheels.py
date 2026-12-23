"""Builds the Hammond sounds of src/organ.js from a real Hammond M100 (run after tools/organ-samples.py).

  python3 tools/hammond-wheels.py <folder with hammond_organ_SM57_close_*.flac>

Source: Chris Beckstrom, "Hammond M100 organ drones" (archive.org, CC BY 4.0): held chords, close microphone at the organ's
speaker. In a Hammond every pitch is one spinning tonewheel, so in a held chord each wheel stands alone at its own exact
frequency. Each wheel is cut out of the recording (a narrow band round its pitch, with its own unevenness), looped, and the
notes are put together the way the organ does it: one wheel per drawbar. Nothing is generated: every partial is recorded
sound. Wheels that no take holds are the nearest recorded wheel played faster or slower. Not in the recording, and made here:
the key contacts closing a few ms apart (that is what gives the click) and the fade of the percussion.
"""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 48000
L = 4 * SR  # loop length: every wheel makes a whole number of turns in it (moved at most 0.125 Hz)
SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public/samples/organ')
BARS = [-12, 7, 0, 12, 19, 24, 28, 31, 36]  # 16' 5 1/3' 8' 4' 2 2/3' 2' 1 3/5' 1 1/3' 1', in semitones from the key
# registration: drawbars, percussion (which drawbar's wheel fades: 3 = 4', 4 = 2 2/3'), click spread in ms
REG = {'hjazz': ('888000000', 4, 3), 'hgospel': ('888800008', None, 3.5), 'hrock': ('888888888', None, 4), 'hballad': ('008600000', None, 2),
       'hblues': ('888800000', None, 3.5), 'hsoul': ('838000000', 4, 3)}
NOTES = range(36, 97, 2)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32)
    return x[int(8 * SR):int(8 * SR) + int(22 * SR)]  # the steady middle, all keys down


TAKES = [(os.path.basename(f), np.fft.rfft(x)) for f in sorted(glob.glob(f'{SRC}/hammond_organ_SM57_close_*.flac')) for x in [load(f)] if len(x) == 22 * SR]
RES = 1 / 22  # Hz per bin


def quality(X, f):
    """How alone the wheel stands: its line against everything else within 3 %, and its level."""
    c, w = int(f / RES), max(3, int(.7 / RES))
    p = np.abs(X[c - w:c + w + 1]) ** 2
    k = c - w + int(np.argmax(p))
    line = (np.abs(X[k - 8:k + 9]) ** 2).sum()
    b = int(f * .03 / RES)
    return 10 * np.log10(line / ((np.abs(X[c - b:c + b]) ** 2).sum() - line + 1e-9)), line, k * RES


WH = {}
for m in range(28, 109):
    q = [(quality(X, hz(m)), i) for i, (_, X) in enumerate(TAKES)]
    top = max(z[0][1] for z in q)
    q = [z for z in q if z[0][1] > top * .003]  # not a faint copy when another take holds the key
    (r, lv, f), i = max(q)
    if r > 9 and abs(1200 * np.log2(f / hz(m))) < 8:
        WH[m] = (i, f, r)
print(len(WH), 'wheels found:', ' '.join(f'{m}({r:.0f}dB)' for m, (i, f, r) in WH.items()))


def wheel(m):
    """One wheel as a loop of L samples, level 1 (peak), at the pitch of note m."""
    k = min(WH, key=lambda q: (abs(q - m), q))
    i, f, _ = WH[k]
    X, n = TAKES[i][1], 22 * SR
    fr = np.arange(len(X)) * RES
    bw = min(max(f * .022, 2), 30)
    win = np.clip((bw * 1.3 - np.abs(fr - f)) / (bw * .3), 0, 1)
    A = np.zeros(n, complex)
    A[:len(X)] = X * win * 2
    e = np.fft.ifft(A) * np.exp(-2j * np.pi * f * np.arange(n) / SR)  # the wheel's own unevenness, without its pitch
    e = e[SR:SR + L + SR]
    w = np.linspace(0, 1, SR)
    # take out slow drift of the phase between start and end, then close the loop with a crossfade
    d = np.angle((e[L:L + SR] * np.conj(e[:SR])).sum())
    e = e * np.exp(-1j * d * np.arange(len(e)) / L)
    y = e[:L].copy()
    y[:SR] = e[:SR] * w + e[L:L + SR] * (1 - w)
    y /= np.abs(y).mean()
    turns = round(hz(m) * L / SR)
    return (y * np.exp(2j * np.pi * turns * np.arange(L) / L)).real


CACHE = {}


def swing(m):
    s = CACHE[m] if m in CACHE else wheel(m)
    a = np.abs(np.fft.ifft(np.concatenate([np.fft.fft(s)[:L // 2] * 2, np.zeros(L // 2)])))
    return 20 * np.log10(np.percentile(a, 97) / np.percentile(a, 3))


# a wheel that wavers more than 4 dB is not a held key but something leaking in: its neighbour plays instead
for m in [m for m in WH if swing(m) > 4]:
    print('left out, not steady:', m)
    del WH[m]


def fold(m, bar):
    w = m + BARS[bar]
    while w < 36:
        w += 12
    while w > 114:  # F#8, the highest wheel
        w -= 12
    return w


for m in NOTES:
    for b in range(9):
        w = fold(m, b)
        if w not in CACHE:
            CACHE[w] = wheel(w)


def tone(w):  # the organ's own top end: wheels above 2 kHz get gradually softer, as through its speaker
    f = hz(w)
    return 10 ** (-(3 * max(0, np.log2(f / 2000)) + 2.0 * max(0, np.log2(90 / f))) / 20)


def note(j):
    kind, m = j
    bars, perc, click = REG[kind]
    rnd = np.random.default_rng(m * 31 + len(kind) * 7 + ord(kind[1]))
    head = SR if perc is not None else int(.25 * SR)
    n = head + L + SR // 10
    y = np.zeros(n)
    t = np.arange(n)
    for b, c in enumerate(bars):
        p = perc == b
        if c == '0' and not p:
            continue
        w = fold(m, b)
        g = 10 ** ((int(c) - 8) * 3 / 20) * tone(w) if c != '0' else 0
        s = CACHE[w][(t + int(rnd.integers(L))) % L]
        on = np.clip((t - rnd.uniform(0, click) * SR / 1000) / (.0004 * SR), 0, 1)  # the contact closes
        a = g + (.9 * tone(w) * np.exp(-t / (.16 * SR)) * (t < head) * np.clip((head - t) / (.1 * SR), 0, 1) if p else 0)
        y += s * on * a
    y *= .1 / np.sqrt((y[head:head + L] ** 2).mean())
    f = f'{m}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, kind, f)], input=y.astype(np.float32).tobytes(), check=True)
    return kind, m, [f, 0, round(head / SR, 6), round((head + L) / SR, 6)], float(np.abs(y).max())


for k in REG:
    os.makedirs(os.path.join(OUT, k), exist_ok=True)
J = os.path.join(ROOT, 'src/organ.json')
T = json.load(open(J))
with ThreadPoolExecutor() as pool:
    for kind, m, row, pk in pool.map(note, [(k, m) for k in REG for m in NOTES]):
        if m == 36:
            T[kind] = {}
        T[kind][str(m)] = row
        if pk > .9:
            print('loud', kind, m, round(pk, 2))
json.dump(T, open(J, 'w'), separators=(',', ':'))

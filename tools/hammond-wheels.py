"""Builds the Hammond sounds of src/organ.js from a real Hammond M100 .

  python3 tools/hammond-wheels.py <folder with hammond_organ_SM57_close_*.flac>

Source: Chris Beckstrom, "Hammond M100 organ drones" (archive.org, CC BY 4.0): held chords, close microphone at the organ's
speaker. In a Hammond every pitch is one spinning tonewheel, so in a held chord each wheel stands alone at its own exact
frequency. Each wheel is cut out of the recording (a narrow band round its pitch, with its own unevenness), looped, and the
notes are put together the way the organ does it: one wheel per drawbar. Nothing is generated: every partial is recorded
sound. Wheels that no take holds are the nearest recorded wheel played faster or slower. Not in the recording, and made here:
the key contacts closing a few ms apart (that is what gives the click) and the fade of the percussion.
"""
import functools, glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 48000
RATE = 16000  # of the finished files: the highest wheel is 5.9 kHz
SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public/samples/organ')
BARS = [-12, 7, 0, 12, 19, 24, 28, 31, 36]  # 16' 5 1/3' 8' 4' 2 2/3' 2' 1 3/5' 1 1/3' 1', in semitones from the key
# registration: drawbars, percussion (which drawbar's wheel fades: 3 = 4', 4 = 2 2/3'), how far apart the contacts close in ms
REG = {'hjazz': ('888000000', 4, 3), 'hgospel': ('888800008', None, 3.5), 'hrock': ('888888888', None, 4), 'hballad': ('008600000', None, 2),
       'hblues': ('888800000', None, 3.5), 'hsoul': ('838000000', 4, 3)}
NOTES = range(36, 97)  # every key its own file: nothing is stretched while playing, that dirties a pure tone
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


@functools.cache
def held(k):
    """The unevenness of recorded wheel k over 4 s, without its pitch."""
    i, f, _ = WH[k]
    X, n = TAKES[i][1], 22 * SR
    bw = min(max(f * .004, 1.2), 2.2)  # narrow: hum, vibrato and neighbouring wheels stay out, only the slow life of the wheel stays
    a, b = int((f - 1.4 * bw) / RES), int((f + 1.4 * bw) / RES) + 1
    A = np.zeros(n, complex)
    A[a:b] = X[a:b] * np.clip((bw * 1.3 - np.abs(np.arange(a, b) * RES - f)) / (bw * .3), 0, 1) * 2
    return (np.fft.ifft(A) * np.exp(-2j * np.pi * f * np.arange(n) / SR))[SR:5 * SR]


def wheel(m, L):
    """One wheel as a loop of L samples, level 1 (peak), at the pitch of note m (moved so that it makes whole turns)."""
    e = held(min(WH, key=lambda q: (abs(q - m), q)))
    w = np.linspace(0, 1, SR)
    # take out the slow drift of the phase between start and end, then close the loop with a crossfade
    d = np.angle((e[L:L + SR] * np.conj(e[:SR])).sum())
    e = e[:L + SR] * np.exp(-1j * d * np.arange(L + SR) / L)
    y = e[:L].copy()
    y[:SR] = e[:SR] * w + e[L:L + SR] * (1 - w)
    y /= np.abs(y).mean()
    return (y * np.exp(2j * np.pi * round(hz(m) * L / SR) * np.arange(L) / L)).real


def swing(m):
    L = 3 * SR
    s = wheel(m, L)
    a = np.abs(np.fft.ifft(np.concatenate([np.fft.fft(s)[:L // 2] * 2, np.zeros(L // 2)])))
    return 20 * np.log10(np.percentile(a, 97) / np.percentile(a, 3))


# a wheel that wavers more than 1.5 dB has something else leaking in: its neighbour plays instead
for m in [m for m in WH if swing(m) > 1.5]:
    print('left out, not steady:', m)
    del WH[m]


def fold(m, bar):
    w = m + BARS[bar]
    while w < 36:
        w += 12
    while w > 114:  # F#8, the highest wheel
        w -= 12
    return w


def length(ws):
    """The loop length (2 to 3 s, a whole number of samples at both rates) that keeps the wheels closest to their pitch."""
    n = np.arange(2 * RATE, 3 * RATE, 20)
    t = n[:, None] / RATE * np.array([hz(w) for w in ws])
    off = np.abs(1200 * np.log2(np.round(t) / t)).max(1)
    k = int(np.argmin(off))
    return int(n[k]) * (SR // RATE), off[k]


def tone(w):  # the organ's own top end: wheels above 2 kHz get gradually softer, as through its speaker
    f = hz(w)
    return 10 ** (-(3 * max(0, np.log2(f / 2000)) + 2.0 * max(0, np.log2(90 / f))) / 20)


def note(j):
    kind, m = j
    bars, perc, click = REG[kind]
    rnd = np.random.default_rng(m * 31 + len(kind) * 7 + ord(kind[1]))
    use = [(b, fold(m, b)) for b, c in enumerate(bars) if c != '0' or perc == b]
    L, off = length([w for _, w in use])
    head = int(.7 * SR) if perc is not None else int(.1 * SR)
    n = head + L + SR // 10
    y = np.zeros(n)
    t = np.arange(n)
    for b, c in enumerate(bars):
        p = perc == b
        if c == '0' and not p:
            continue
        w = fold(m, b)
        g = 10 ** ((int(c) - 8) * 3 / 20) * tone(w) if c != '0' else 0
        s = wheel(w, L)[(t + int(rnd.integers(L))) % L]
        on = np.clip((t - rnd.uniform(0, click) * SR / 1000) / (.002 * SR), 0, 1)
        on = on * on * (3 - 2 * on)  # the contact closes, softly: a hint of click, no crackle
        a = g + (1.2 * tone(w) * np.exp(-t / (.13 * SR)) * (t < head) * np.clip((head - t) / (.2 * SR), 0, 1) if p else 0)
        y += s * on * a
    y *= .1 / np.sqrt((y[head:head + L] ** 2).mean())
    y *= min(1, .9 / np.abs(y).max())
    f = f'{m}.flac'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-ar', str(RATE), '-sample_fmt', 's16', '-c:a', 'flac', '-compression_level', '12', os.path.join(OUT, kind, f)], input=y.astype(np.float32).tobytes(), check=True)
    return kind, m, [f, 0, round(head / SR, 6), round((head + L) / SR, 6)], float(np.abs(y).max()), off


for k in REG:
    os.makedirs(os.path.join(OUT, k), exist_ok=True)
J = os.path.join(ROOT, 'src/organ.json')
T = {}
with ThreadPoolExecutor() as pool:
    worst = 0
    for kind, m, row, pk, off in pool.map(note, [(k, m) for k in REG for m in NOTES]):
        if m == 36:
            T[kind] = {}
        T[kind][str(m)] = row
        worst = max(worst, off)
        if pk > .9:
            print('loud', kind, m, round(pk, 2))
json.dump(T, open(J, 'w'), separators=(',', ':'))
print('largest pitch correction for the loops: %.1f cents' % worst)

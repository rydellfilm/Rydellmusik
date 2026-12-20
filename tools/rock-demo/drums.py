# Render a real drummer's MIDI performance (Magenta GMD) through every mic of DrumGizmo DRSKit (CC BY 4.0).
# Output: one mono 48 kHz float wav per mic in OUT dir, plus hits.json (times of each piece for gating).
import sys, os, json, glob, random
import numpy as np, soundfile as sf, mido
from scipy.signal import resample_poly

SR = 48000
KIT = '/home/user/dl/drs/DrumGizmo/DRSKit/Samples'
MICS = ['Kdrum_back', 'Kdrum_front', 'Snare_top', 'Snare_bottom', 'Hihat', 'Tom1', 'Tom2', 'Tom3', 'Ride', 'OHL', 'OHR', 'AmbL', 'AmbR']
# TD-11 note -> (DRS piece, velocity scale)
NOTE = {36: ('Kdrum_with_contact', 1), 35: ('Kdrum_with_contact', 1), 38: ('Snare', 1), 40: ('Snare', 1.08), 37: ('Snare_rim', 1),
        42: ('Hihat_closed', 1), 22: ('Hihat_closed', 1.05), 44: ('Hihat_foot', 1), 46: ('Hihat_open', 1), 26: ('Hihat_semi_open', 1),
        48: ('Tom1', 1), 50: ('Tom1', 1), 45: ('Tom2', 1), 47: ('Tom2', 1), 43: ('Tom3', 1), 58: ('Tom3', 1),
        49: ('Crash_left_shank', 1), 55: ('Crash_left_shank', 1), 57: ('Crash_right_shank', 1), 52: ('Crash_right_shank', 1),
        51: ('Ride_tip', 1), 59: ('Ride_tip', 1), 53: ('Ride_tip_bell', 1)}
HAT_OPEN = {'Hihat_open', 'Hihat_semi_open'}
HAT_CLOSE = {'Hihat_closed', 'Hihat_foot'}

cache = {}


def load(piece, n):
    k = (piece, n)
    if k not in cache:
        sig = {}
        for m in MICS:
            p = f'{KIT}/{piece}/{n}-{piece}-{m}.flac'
            if os.path.exists(p):
                x, sr = sf.read(p, dtype='float32')
                if x.ndim > 1:
                    x = x.mean(1)
                sig[m] = resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x
        cache[k] = sig
    return cache[k]


def hits_of(piece):
    # all hit numbers, sorted by loudness of the loudest close/overhead mic in the first 60 ms
    ns = sorted({int(os.path.basename(f).split('-')[0]) for f in glob.glob(f'{KIT}/{piece}/*.flac')})
    lv = []
    for n in ns:
        s = load(piece, n)
        e = max(float(np.sqrt(np.mean(v[:int(.06 * SR)] ** 2))) for v in s.values())
        lv.append((e, n))
    lv.sort()
    return lv


def main(midi, bpm, b0, b1, out, seed=7, play=None):
    play = play or bpm
    random.seed(seed)
    os.makedirs(out, exist_ok=True)
    m = mido.MidiFile(midi)
    t = 0; ev = []
    for msg in m:
        t += msg.time
        if msg.type == 'note_on' and msg.velocity > 0 and msg.note in NOTE:
            beat = t * bpm / 60
            if b0 * 4 - .15 <= beat < b1 * 4 - .15:
                ev.append(((beat - b0 * 4) * 60 / play, msg.note, msg.velocity))
    t0 = min(0, min(e[0] for e in ev))
    pre = .25  # seconds of lead-in so early hits fit
    levels = {}
    total = max(e[0] for e in ev) + pre + 6
    N = int(total * SR)
    bus = {mi: np.zeros(N, np.float32) for mi in MICS}
    hits = {}
    last = {}
    open_voices = []  # (start, piece, sig, gain) of open hats for choke
    for tm, note, vel in sorted(ev):
        piece, vs = NOTE[note]
        if piece not in levels:
            levels[piece] = hits_of(piece)
        lv = levels[piece]
        v = min(1, vel * vs / 127)
        # pick a layer: loudness percentile follows velocity (slightly compressed curve) with a little spread
        pos = (v ** 1.35) * (len(lv) - 1)
        cands = [i for i in range(len(lv)) if abs(i - pos) <= max(1.5, len(lv) * .04)]
        cands = [i for i in cands if lv[i][1] != last.get(piece)] or cands
        i = random.choice(cands)
        last[piece] = lv[i][1]
        fine = (v ** 1.35 * (len(lv) - 1) + 1) / (i + 1)
        g = float(np.clip(fine, .8, 1.25))
        sig = load(piece, lv[i][1])
        st = int((tm + pre) * SR)
        if piece in HAT_CLOSE:
            # choke ringing open hats
            for ost, osig, og in open_voices:
                for mi, x in osig.items():
                    a, b = st, min(N, ost + len(x))
                    if b > a:
                        fl = int(.03 * SR)
                        env = np.zeros(b - a, np.float32)
                        env[:min(fl, b - a)] = np.linspace(1, 0, fl, dtype=np.float32)[:b - a]
                        seg = x[a - ost:b - ost] * (env - 1)  # subtract the part after choke
                        bus[mi][a:b] += seg * og
            open_voices = []
        for mi, x in sig.items():
            n = min(len(x), N - st)
            bus[mi][st:st + n] += x[:n] * g
        if piece in HAT_OPEN:
            open_voices.append((st, sig, g))
        hits.setdefault(piece, []).append([tm + pre, v])
    for mi in MICS:
        sf.write(f'{out}/{mi}.wav', bus[mi], SR, subtype='FLOAT')
    json.dump({'pre': pre, 'hits': hits, 'len': total}, open(f'{out}/hits.json', 'w'))
    print('drums', len(ev), 'hits', round(total, 1), 's')


if __name__ == '__main__':
    main(sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), sys.argv[5], play=float(sys.argv[6]) if len(sys.argv) > 6 else None)

# v3: tight, straight rock like Dary's reference: steady straight-eighth bass up front, clean/edge guitars, everything on the beat.
# The band follows the drummer's beat (smoothed, max +-12 ms) so it sits with him without wobbling; notes ring into each other, no chopped tails.
import sys, os, json, random
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.dirname(__file__))
from band import Inst, BLACK, GREEN, place, SR
EMILY = GREEN  # every semitone recorded: no pitch shifting at all on guitars

BPM = 120
BEAT = 60 / BPM
BASS = Inst('karoryfer.growlybass/sustain', '{n}_{d}_rr{r}.wav', 'db2 e2 gb2 a2 c3 eb3 gb3 a3 c4'.split(), 1, ['p', 'p', 'f', 'f'], 4)
POWER = {'E5': [40, 47, 52], 'G5': [43, 50, 55], 'A5': [45, 52, 57], 'D5': [50, 57, 62], 'B5': [47, 54, 59], 'F#5': [42, 49, 54]}
OPEN3 = {'A5': [45, 52, 57, 61], 'D5': [50, 57, 62, 66], 'E5': [40, 47, 52, 56], 'F#5': [42, 49, 54, 57]}  # 4-string chords for the clean guitar
ROOT = {'E5': 40, 'A5': 33, 'D5': 38, 'B5': 35, 'F#5': 42, 'G5': 43}


def groove(out):
    H = json.load(open(f'{out}/hits.json'))
    pre = H['pre']
    by = {}
    for p in ('Kdrum_with_contact', 'Snare', 'Hihat_closed', 'Ride_tip'):
        for t, v in H['hits'].get(p, []):
            g = (t - pre) / BEAT * 2  # eighths
            s = round(g); d = (g - s) * BEAT / 2
            if abs(d) < .03:
                by.setdefault(s, []).append(d)
    n = max(by) + 40
    dev = np.zeros(n); have = np.zeros(n, bool)
    for s, l in by.items():
        dev[s] = np.median(l); have[s] = True
    idx = np.arange(n)
    dev = np.interp(idx, idx[have], dev[have])
    dev = np.convolve(np.pad(dev, 4, mode='edge'), np.ones(9) / 9, 'valid')  # smooth: follow his push, not his jitter
    return pre, np.clip(dev, -.012, .012)


def render(out, seed=5, tail=5.0):
    rng = random.Random(seed)
    pre, dev = groove(out)
    T = lambda e: pre + e * BEAT / 2 + dev[min(int(e), len(dev) - 1)]
    verse = [['A5'], ['A5'], ['D5'], ['A5'], ['A5'], ['A5'], ['E5', 'D5'], ['A5']]
    chorus = [['D5'], ['E5'], ['A5'], ['A5'], ['D5'], ['E5'], ['F#5', 'E5'], ['A5']]
    bars = verse + chorus
    nb = len(bars)
    N = int((pre + (nb + 1) * BEAT * 4 + tail) * SR)
    tr = {k: np.zeros(N, np.float32) for k in ('gtrL', 'gtrR', 'bass')}
    ch = lambda b, e: (bars[b][0] if len(bars[b]) == 1 or e < 4 else bars[b][1]) if b < nb else 'A5'

    def note(trk, inst, m, t, vel, dur, fade=.06, soft=0.0):
        # every note different: neighbouring velocity layer, a few cents off, a softer or harder pick attack, its own level
        v = min(1, max(.05, vel + rng.gauss(0, .08)))
        x = inst.get(m, v, rng)
        cents = rng.gauss(0, 4)
        if abs(cents) > 1.5:
            from fractions import Fraction
            from scipy.signal import resample_poly as rp
            r = Fraction(2 ** (cents / 1200)).limit_denominator(400)
            x = rp(x, r.denominator, r.numerator).astype(np.float32)
        skip = int(rng.uniform(0, .003) * SR)
        x = x[skip:].copy()
        a = int(rng.uniform(.0005, .004 + soft) * SR)
        x[:a] *= np.linspace(0, 1, a, dtype=np.float32) ** .7
        g = vel ** 1.4 * 10 ** (rng.gauss(0, 1.2) / 20)
        place(tr[trk], x, int(t * SR), g, max(1, int(dur * SR)), fade=fade * rng.uniform(.7, 1.6))

    def strum(trk, inst, chord, t, vel, dur, shape=POWER, up=False, fade=.07):
        ns = shape[chord]
        ns = ns[::-1][:2] if up else ns
        sp = rng.uniform(.008, .022)
        for k, m in enumerate(ns):
            note(trk, inst, m, t + k * sp, vel * rng.uniform(.92, 1.0) * (.75 if up else 1), dur - k * sp, fade)

    # bass: its own line, not the guitar's rhythm: long notes on 1, pushes, rests, octaves, walks; laid back behind the beat
    PAT = [  # (eighth, length in eighths, vel, what) what: r root, o octave, f fifth, w walk to next chord
        [(0, 1.9, 1.0, 'r'), (2, .9, .75, 'r'), (3, .9, .85, 'r'), (4, 1.9, .95, 'r'), (6, .9, .8, 'r'), (7, .9, .85, 'w')],
        [(0, 1.5, 1.0, 'r'), (2, .9, .7, 'r'), (3, .9, .9, 'o'), (4, .9, .9, 'r'), (5, .9, .7, 'r'), (6, 1.9, .9, 'f')],
        [(0, 2.9, 1.0, 'r'), (3, .9, .85, 'r'), (4, 1.4, .9, 'r'), (6, .9, .8, 'f'), (7, .9, .85, 'w')],
        [(0, .9, 1.0, 'r'), (1, .9, .75, 'r'), (2, .9, .85, 'r'), (3, .9, .75, 'r'), (4, .9, .95, 'r'), (5, .9, .75, 'o'), (6, .9, .85, 'r'), (7, .9, .8, 'w')],
    ]
    for b in range(nb):
        pat = PAT[(b * 3 + (b // 4)) % 4] if b not in (7, 15) else [(0, 3.8, 1.0, 'r'), (6, .9, .8, 'r'), (7, .9, .9, 'w')]
        for e, ln, vel, what in pat:
            c = ch(b, e)
            r = ROOT[c] if ROOT[c] < 40 else ROOT[c] - 12
            m = {'r': r, 'o': r + 12, 'f': r + 7}.get(what, r)
            nxt = ch(b + 1, 0)
            if what == 'w':
                nr = ROOT[nxt] if ROOT[nxt] < 40 else ROOT[nxt] - 12
                m = r if nr == r else (nr - 2 if nr > r else nr + 2)
            if len(bars[b]) > 1 and e >= 4:
                m = ROOT[c] if ROOT[c] < 40 else ROOT[c] - 12
            t = T(b * 8 + e) + .011 + rng.gauss(0, .005)
            note('bass', BASS, m, t, min(1, vel * rng.uniform(.9, 1.05)), BEAT / 2 * ln, fade=.05, soft=.006)
    # end: one long A, the band lets it ring out
    tend = T(nb * 8)
    note('bass', BASS, 33, tend + .004, 1.0, tail + 1, fade=2.0)

    # guitars
    for b in range(nb):
        chorus_ = b >= 8
        fill = b in (7, 15)
        if not chorus_:
            # left: short clean chord stabs on 2 and 4 (with the snare); right: one ringing chord per bar
            for e in (2, 6):
                if fill and e == 6:
                    continue
                strum('gtrL', EMILY, ch(b, e), T(b * 8 + e) + .003, .85, BEAT * .55, shape=OPEN3, fade=.05)
            for e in ([0, 4] if len(bars[b]) > 1 else [0]):
                strum('gtrR', BLACK, ch(b, e), T(b * 8 + e) + .008, .9, BEAT * (2 if len(bars[b]) > 1 else 4) - .02, fade=.12)
        else:
            # chorus: left drives straight eighths (down strokes), right holds big chords on 1 and 3
            # a rock rhythm with air (not punk down-strokes on every eighth): 1 rings, push on 2&, 3, a light 4&
            for e, ln in ((0, 2.8), (3, .9), (4, 1.8), (7, .9)):
                if fill and e >= 6:
                    break
                v = (.95 if e in (0, 3) else .8) * rng.uniform(.95, 1)
                strum('gtrL', EMILY, ch(b, e), T(b * 8 + e) - .004 + rng.gauss(0, .006), v, BEAT / 2 * ln - .01, fade=.06)
            for e in (0, 4):
                strum('gtrR', BLACK, ch(b, e), T(b * 8 + e) + .008, .95 if e == 0 else .85, BEAT * 2 - .02, fade=.12)
    strum('gtrL', EMILY, 'A5', tend, 1.0, tail + 1, fade=2.0)
    strum('gtrR', BLACK, 'A5', tend + .006, 1.0, tail + 1, fade=2.0)
    for k, v in tr.items():
        sf.write(f'{out}/{k}_di.wav', v / np.abs(v).max() * .5, SR, subtype='FLOAT')
    print('band v3', nb, 'bars')


if __name__ == '__main__':
    render(sys.argv[1])

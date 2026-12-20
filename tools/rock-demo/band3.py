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

    def note(trk, inst, m, t, vel, dur, fade=.06):
        x = inst.get(m, vel, rng)
        place(tr[trk], x, int(t * SR), vel ** 1.4, max(1, int(dur * SR)), fade=fade)

    def strum(trk, inst, chord, t, vel, dur, shape=POWER, up=False, fade=.07):
        ns = shape[chord]
        ns = ns[::-1][:2] if up else ns
        sp = rng.uniform(.007, .011)
        for k, m in enumerate(ns):
            note(trk, inst, m, t + k * sp, vel * rng.uniform(.92, 1.0) * (.75 if up else 1), dur - k * sp, fade)

    # bass: straight eighths, every note, the root with a pickup into each new chord; accents on the beat
    for b in range(nb):
        for e in range(8):
            c = ch(b, e)
            r = ROOT[c] if ROOT[c] < 40 else ROOT[c] - 12
            m = r
            nxt = ch(b + 1, 0)
            if e == 7 and nxt != c and b + 1 < nb:
                nr = ROOT[nxt] if ROOT[nxt] < 40 else ROOT[nxt] - 12
                m = nr - 2 if nr > r else nr + 2  # step into the next chord
            elif e == 6 and b % 2 == 1:
                m = r + 12  # octave lift every other bar
            vel = (1.0 if e % 2 == 0 else .8) * (1.05 if e == 0 else 1) * rng.uniform(.95, 1.02)
            t = T(b * 8 + e) + .004 + rng.gauss(0, .002)
            dur = BEAT / 2 * .92  # picked, slightly separated eighths: punchy, not choppy
            note('bass', BASS, m, t, min(1, vel), dur, fade=.03)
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
            for e in range(8):
                if fill and e >= 6:
                    break
                v = (.95 if e % 2 == 0 else .8) * rng.uniform(.95, 1)
                strum('gtrL', EMILY, ch(b, e), T(b * 8 + e) + .003, v, BEAT / 2 - .01, fade=.04)
            for e in (0, 4):
                strum('gtrR', BLACK, ch(b, e), T(b * 8 + e) + .008, .95 if e == 0 else .85, BEAT * 2 - .02, fade=.12)
    strum('gtrL', EMILY, 'A5', tend, 1.0, tail + 1, fade=2.0)
    strum('gtrR', BLACK, 'A5', tend + .006, 1.0, tail + 1, fade=2.0)
    for k, v in tr.items():
        sf.write(f'{out}/{k}_di.wav', v / np.abs(v).max() * .5, SR, subtype='FLOAT')
    print('band v3', nb, 'bars')


if __name__ == '__main__':
    render(sys.argv[1])

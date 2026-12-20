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

    # guitars: each bar played differently: stabs, ringing chords, arpeggios, pushes, up-strokes, ghost mutes, and licks in the drum fills
    LICKS = [[(4, 64, .5), (5, 67, .5), (6, 69, .9), (7, 67, .5), (7.5, 64, .9)],
             [(4, 69, .5), (4.5, 67, .5), (5, 64, .5), (6, 62, .5), (6.5, 64, 1.5)],
             [(4, 57, .5), (5, 60, .5), (5.5, 62, .5), (6, 64, 1), (7, 67, 1)]]

    def ghost(trk, inst, chord, e, b):  # fretting hand muted strum: a short percussive chk
        strum(trk, inst, chord, T(b * 8 + e) + rng.gauss(0, .004), .45, .07, fade=.02)

    def arp(trk, inst, chord, b, start, step, n, vel=.8, ring=True):
        ns = OPEN3[chord]
        order = [0, 1, 2, 3, 2, 1, 2, 3]
        for k in range(n):
            e = start + k * step
            m = ns[order[k % len(order)]]
            dur = (8 - e) * BEAT / 2 + .3 if ring else step * BEAT / 2
            note(trk, inst, m, T(b * 8 + e) + rng.gauss(0, .006), vel * rng.uniform(.85, 1.0) * (1 if k % 2 == 0 else .85), dur, fade=.15)

    def lick(trk, inst, b, which):
        for e, m, ln in LICKS[which % len(LICKS)]:
            note(trk, inst, m, T(b * 8 + e) + rng.gauss(0, .007), .85 * rng.uniform(.85, 1.0), ln * BEAT / 2 + .05, fade=.08)

    for b in range(nb):
        chorus_ = b >= 8
        fill = b in (3, 7, 11, 15)
        c0 = ch(b, 0)
        split = len(bars[b]) > 1
        if not chorus_:
            k = b % 4
            if fill:
                strum('gtrL', EMILY, c0, T(b * 8) - .003, .9, BEAT * 2, shape=OPEN3, fade=.2)
                lick('gtrL', EMILY, b, b // 4)
                strum('gtrR', BLACK, c0, T(b * 8) + .008, .92, BEAT * 3.8, fade=.3)
                continue
            if k == 0:
                for e in (2, 6):
                    strum('gtrL', EMILY, ch(b, e), T(b * 8 + e) + rng.gauss(0, .005), .85, BEAT * .55, shape=OPEN3, fade=.05)
                strum('gtrR', BLACK, c0, T(b * 8) + .008, .9, BEAT * 4 - .02, fade=.25)
            elif k == 1:
                arp('gtrL', EMILY, c0, b, 0, 1, 8, .75)
                strum('gtrR', BLACK, c0, T(b * 8) + .008, .85, BEAT * 1.5, fade=.1)
                strum('gtrR', BLACK, ch(b, 3), T(b * 8 + 3) + .008, .8, BEAT * 2.5 - .02, fade=.25)
            else:
                strum('gtrL', EMILY, ch(b, 2), T(b * 8 + 2), .85, BEAT * .4, shape=OPEN3, fade=.05)
                strum('gtrL', EMILY, ch(b, 3), T(b * 8 + 3), .7, BEAT * .4, shape=OPEN3, up=True, fade=.05)
                strum('gtrL', EMILY, ch(b, 4), T(b * 8 + 4), .8, BEAT * .9, shape=OPEN3, fade=.08)
                ghost('gtrL', EMILY, ch(b, 6), 6, b)
                strum('gtrL', EMILY, ch(b, 6), T(b * 8 + 6.5) if False else T(b * 8 + 7), .7, BEAT * .4, shape=OPEN3, up=True, fade=.05)
                for e in ([0, 4] if split else [0, 3]):
                    strum('gtrR', BLACK, ch(b, e), T(b * 8 + e) + .008, .9 if e == 0 else .82, BEAT * (2 if split or e else 1.5) - .02, fade=.2)
                if not split:
                    strum('gtrR', BLACK, c0, T(b * 8 + 3) + .008, .8, BEAT * 2.5, fade=.25)
        else:
            k = b % 3
            if fill:
                strum('gtrL', EMILY, c0, T(b * 8) - .004, .95, BEAT * 2, fade=.2)
                strum('gtrL', EMILY, ch(b, 3), T(b * 8 + 3) - .004, .85, BEAT * .9, fade=.1)
                lick('gtrL', EMILY, b, 2 if b == 15 else 0)
                strum('gtrR', BLACK, c0, T(b * 8) + .008, .95, BEAT * 2, fade=.2)
                strum('gtrR', BLACK, ch(b, 4), T(b * 8 + 4) + .008, .9, BEAT * 2, fade=.3)
                continue
            pats = [[(0, 2.8, 'D'), (3, .9, 'D'), (4, 1.8, 'D'), (7, .9, 'U')],
                    [(0, 1.8, 'D'), (2, .9, 'U'), (3, .9, 'D'), (4, .5, 'G'), (5, 1.4, 'D'), (6, .9, 'D'), (7, .9, 'U')],
                    [(0, 3.8, 'D'), (4, .5, 'G'), (5, .9, 'D'), (6, 1.9, 'D')]]
            for e, ln, kind in pats[k]:
                c = ch(b, e)
                if kind == 'G':
                    ghost('gtrL', EMILY, c, e, b); continue
                v = (.95 if e in (0, 3) else .82) * rng.uniform(.93, 1)
                strum('gtrL', EMILY, c, T(b * 8 + e) - .004 + rng.gauss(0, .006), v, BEAT / 2 * ln - .01, up=kind == 'U', fade=.08)
            if b in (9, 13):
                arp('gtrR', BLACK, c0, b, 0, 1, 4 if split else 8, .8)
                if split:
                    arp('gtrR', BLACK, ch(b, 4), b, 4, 1, 4, .8)
            else:
                for e in ([0, 4] if (split or b % 2) else [0]):
                    strum('gtrR', BLACK, ch(b, e), T(b * 8 + e) + .008, .95 if e == 0 else .85, BEAT * (2 if (split or b % 2) else 4) - .02, fade=.25)
    strum('gtrL', EMILY, 'A5', tend, 1.0, tail + 1, fade=2.0)
    strum('gtrR', BLACK, 'A5', tend + .006, 1.0, tail + 1, fade=2.0)
    for k, v in tr.items():
        sf.write(f'{out}/{k}_di.wav', v / np.abs(v).max() * .5, SR, subtype='FLOAT')
    print('band v3', nb, 'bars')


if __name__ == '__main__':
    render(sys.argv[1])

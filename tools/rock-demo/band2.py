# v2: the band plays WITH the real drummer: every note sits on the drummer's own timing (his kick, snare and hi-hat hits),
# bass with accents, ghost notes, slides, walk-ups and varied note lengths; guitars with down/up strums, pushes, rings and stops.
import sys, os, json, random, functools
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
sys.path.insert(0, os.path.dirname(__file__))
from band import Inst, BLACK, EMILY, wav, place, SR, D, midi_of

BPM = 135
BEAT = 60 / BPM
BASS = Inst('karoryfer.growlybass/sustain', '{n}_{d}_rr{r}.wav', 'db2 e2 gb2 a2 c3 eb3 gb3 a3 c4'.split(), 1, ['p', 'f', 'f', 'ff'], 4)
BSTAC = Inst('karoryfer.growlybass/staccato', '{n}_staccato_rr{r}.wav', 'db2 e2 gb2 a2 c3 eb3 gb3 a3 c4'.split(), 1, [''], 5)
POWER = {'E5': [40, 47, 52], 'G5': [43, 50, 55], 'A5': [45, 52, 57], 'D5': [50, 57, 62], 'B5': [47, 54, 59], 'F#5': [42, 49, 54]}
ROOT = {'E5': 28, 'G5': 31, 'A5': 33, 'D5': 38, 'B5': 35, 'F#5': 30}


def groove(out):
    H = json.load(open(f'{out}/hits.json'))
    pre = H['pre']
    pts = []
    for p in ('Kdrum_with_contact', 'Snare', 'Hihat_closed', 'Hihat_open', 'Ride_tip', 'Crash_left_shank', 'Crash_right_shank'):
        for t, v in H['hits'].get(p, []):
            g = (t - pre) / BEAT * 4  # in 16ths
            s = round(g)
            d = (g - s) * BEAT / 4
            if abs(d) < .035:
                pts.append((s, d, p))
    by = {}
    for s, d, p in pts:
        by.setdefault(s, []).append((d, p))
    smax = max(by) + 64
    dev = np.zeros(smax + 1)
    have = np.zeros(smax + 1, bool)
    for s, l in by.items():
        ks = [d for d, p in l if p.startswith('Kdrum')]
        dev[s] = np.mean(ks) if ks else np.median([d for d, _ in l])
        have[s] = True
    idx = np.arange(smax + 1)
    dev = np.where(have, dev, np.interp(idx, idx[have], dev[have]))
    kicks = {s for s, l in by.items() if any(p.startswith('Kdrum') for _, p in l)}
    return pre, dev, kicks


def T(pre, dev, s):  # time (s) of 16th number s, as the drummer played it
    i = int(np.floor(s)); f = s - i
    d = dev[i] * (1 - f) + dev[min(i + 1, len(dev) - 1)] * f
    return pre + s * BEAT / 4 + d


def glide(x, semis_from, semis_to, dur):
    # pitch-bend a sample: start at semis_from, reach semis_to after dur seconds (a slide on the fretboard)
    n = len(x)
    out_len = n
    st = np.linspace(semis_from, semis_to, int(dur * SR))
    tail = np.full(out_len, semis_to)
    tail[:len(st)] = st[:out_len]
    ratio = 2 ** (tail / 12)
    pos = np.cumsum(ratio)
    pos = pos[pos < n - 1]
    i0 = pos.astype(int); fr = pos - i0
    return (x[i0] * (1 - fr) + x[i0 + 1] * fr).astype(np.float32)


def bass_line():
    # per bar: list of (16th pos, chord or explicit midi, len16, vel, kind) kind: n=normal s=staccato/ghost o=octave sl=slide-in
    E, G, A, D, B = 28, 31, 33, 38, 35
    def groove_bar(r, var=0):
        b = [(0, r, 3.5, .95, 'n'), (4, r, 1, .45, 's'), (6, r, 2, .7, 'n'), (8, r, 2, .9, 'n'), (10, r, 2.6, .85, 'n'), (13, r, 3, .8, 'n')]
        if var == 1:
            b[3] = (8, r + 12, 1.6, .75, 'n')  # octave pop
        if var == 2:
            b[-1] = (13, r + 10, 1.5, .7, 'n'); b.append((15, r + 12, 1, .6, 's'))
        return b
    v = [groove_bar(E), groove_bar(E, 1),
         [(0, G, 3.5, .95, 'n'), (4, G, 1, .45, 's'), (6, G, 2, .7, 'n'), (8, A, 2, .9, 'n'), (10, A, 2.6, .85, 'n'), (13, A, 3, .8, 'n')],
         [(0, E, 7.6, 1.0, 'n'), (12, E + 3, 1.7, .75, 'n'), (14, E + 2, 1.6, .7, 'n')],  # drum fill: hold, then walk G-F# down to E
         groove_bar(E), groove_bar(E, 2),
         [(0, G, 3.5, .95, 'n'), (4, G, 1, .45, 's'), (6, G, 2, .7, 'n'), (8, A, 2, .9, 'n'), (10, A, 2.6, .85, 'n'), (13, A, 3, .8, 'n')],
         [(0, E, 7.6, 1.0, 'n'), (9, E, 1, .5, 's'), (11, E + 2, 1, .65, 'n'), (12, E + 3, 1.7, .75, 'n'), (14, E + 4, 1.6, .8, 'n')],
         groove_bar(E), groove_bar(E, 1),
         [(0, G, 3.5, .95, 'n'), (4, G, 1, .45, 's'), (6, G, 2, .7, 'n'), (8, A, 2, .9, 'n'), (10, A, 2.6, .85, 'n'), (13, A, 3, .8, 'n')],
         [(0, E, 3.7, 1.0, 'n'), (4, E, 1, .5, 's'), (6, E + 12, 1.5, .7, 'n'), (8, E + 3, 1.6, .8, 'n'), (10, E + 5, 1.6, .85, 'n'), (12, E + 7, 1.7, .9, 'n'), (14, A - 2, 2, .9, 'n')]]
    # chorus: more drive, eighths locked to the kick, slides into the new chord
    def ch(r, nxt=None, var=0):
        b = [(0, r, 1.8, 1.0, 'n'), (2, r, 1.6, .7, 'n'), (4, r, 1.8, .85, 'n'), (6, r, 1.6, .7, 'n'), (8, r, 1.8, .95, 'n'), (10, r, 1.7, .85, 'n'), (12, r, 1, .7, 'n'), (13, r, 1.6, .85, 'n')]
        if var == 1:
            b[5] = (10, r + 12, 1.5, .8, 'n')
        if nxt is not None and nxt != r:
            b[-1] = (14, nxt - 2 if nxt > r else nxt + 1, 1.8, .8, 'n')
        else:
            b.append((15, r, 1, .55, 's'))
        return b
    c = [[(0, A, 1.8, 1.0, 'sl')] + ch(A)[1:], ch(E, D, 1), ch(D, A), ch(A, A, 1), ch(A, E), ch(E, D, 1),
         [(0, D, 1.8, 1.0, 'n'), (2, D, 1.6, .7, 'n'), (4, D, 1.8, .85, 'n'), (6, D, 1.6, .7, 'n'), (8, B, 1.8, .95, 'n'), (10, B, 1.7, .85, 'n'), (12, B, 1, .7, 'n'), (13, B + 1, 1.2, .8, 'n'), (14, B + 3, 1.6, .85, 'n')],
         [(0, E, 3.5, 1.0, 'n'), (4, E + 12, 1.5, .75, 'n'), (6, E, 1.5, .7, 'n'), (8, E, 1.8, .9, 'n'), (10, E + 3, 1.6, .8, 'n'), (12, E + 2, 1.6, .85, 'n'), (14, E + 1, 1.6, .9, 'n')]]
    return v + c


def gtr_parts():
    # chords per bar
    vch = [['E5'], ['E5'], ['G5', 'A5'], ['E5']] * 3
    cch = [['A5'], ['E5'], ['D5'], ['A5'], ['A5'], ['E5'], ['D5', 'B5'], ['E5']]
    return vch, cch


def render(out, seed=11, tail=4.5):
    rng = random.Random(seed)
    pre, dev, kicks = groove(out)
    vch, cch = gtr_parts()
    chords = vch + cch
    nb = len(chords)
    N = int((pre + (nb + 1) * BEAT * 4 + tail) * SR)
    tr = {k: np.zeros(N, np.float32) for k in ('gtrL', 'gtrR', 'bass')}
    lp_mute = butter(2, 1300, 'low', fs=SR, output='sos')

    def chord_at(bar, pos):
        c = chords[bar] if bar < nb else ['E5']
        return c[0] if (len(c) == 1 or pos < 8) else c[1]

    def strum(trk, inst, ch, s, vel, len16, muted=False, up=False, strings=None, lag=0.0):
        notes = POWER[ch]
        if strings:
            notes = notes[-strings:] if up else notes[:strings]
        order = notes[::-1] if up else notes
        spread = (.016 - .009 * vel) * (.5 if muted else 1) * rng.uniform(.8, 1.2)
        t = T(pre, dev, s) + lag + rng.gauss(0, .004)
        end = T(pre, dev, s + len16)
        for k, mn in enumerate(order):
            x = inst.get(mn, vel * rng.uniform(.88, 1.0), rng)
            if muted:
                d = np.exp(-np.arange(len(x)) / (SR * rng.uniform(.06, .1))).astype(np.float32)
                x = sosfilt(lp_mute, x * d).astype(np.float32) * 1.3
            st = t + k * spread
            g = vel ** 1.3 * (.8 if up else 1) * (1 if k == 0 or not up else .9)
            place(tr[trk], x, int(st * SR), g, max(1, int((end - st) * SR)), fade=rng.uniform(.015, .04))

    # ---------- guitars ----------
    for bar in range(nb):
        b16 = bar * 16
        fill = bar in (3, 7, 11)
        chorus = bar >= 12
        if not chorus:
            # left: palm-muted eighths, open accents where the kick pushes; right: big ringing chords with space
            for e in range(8):
                pos = e * 2
                if fill and pos >= 8:
                    break
                ch = chord_at(bar, pos)
                acc = (b16 + pos) in kicks
                open_ = pos == 0 or (acc and pos in (10, 13))
                vel = (.95 if pos == 0 else .82 if acc else .66) * rng.uniform(.93, 1.0)
                strum('gtrL', EMILY, ch, b16 + pos, vel, 1.8 if not open_ else (6 if fill and pos == 0 else 1.9), muted=not open_, lag=.003)
            if bar % 2 == 0 or fill:
                strum('gtrR', BLACK, chord_at(bar, 0), b16, .98, 8 if (fill or len(chords[bar]) > 1) else 10, lag=.009)
            if len(chords[bar]) > 1:
                strum('gtrR', BLACK, chords[bar][1], b16 + 8, .93, 8, lag=.008)
            elif bar % 2 == 0 and not fill:
                strum('gtrR', BLACK, chord_at(bar, 10), b16 + 10, .8, 6, lag=.01)
                strum('gtrR', BLACK, chord_at(bar, 10), b16 + 14, .6, 2, up=True, strings=2, lag=.008)
            if bar % 2 == 1 and not fill:
                strum('gtrR', BLACK, chord_at(bar, 8), b16 + 8, .85, 5, lag=.01)
                strum('gtrR', BLACK, chord_at(bar, 13), b16 + 13, .78, 3, lag=.009)
            if fill:  # pickup into the next bar while the drummer fills
                for p in (13, 14, 15):
                    strum('gtrL', EMILY, 'E5', b16 + p, .6 + .1 * (p - 13), .9, muted=True, lag=.002)
        else:
            # chorus: both open, a rock strum pattern with pushes; the push before a chord change plays the new chord
            nxt = chords[bar + 1][0] if bar + 1 < nb else 'E5'
            patL = [(0, 'D', 1.0, 3.8), (4, 'D', .8, 1.8), (6, 'U', .6, 1.8), (8, 'D', .92, 1.9), (10, 'D', .86, 2.8), (13, 'D', .84, 3)]
            patR = [(0, 'D', 1.0, 5.8), (6, 'U', .62, 1.9), (8, 'D', .95, 1.9), (10, 'D', .88, 2.8), (13, 'D', .86, 2.6), (15, 'U', .55, 1)]
            for trk, inst, pat, lag in (('gtrL', EMILY, patL, .004), ('gtrR', BLACK, patR, .01)):
                for pos, dr, vel, ln in pat:
                    ch = chord_at(bar, pos)
                    if pos >= 13 and nxt != ch and bar != 19:
                        ch = nxt
                    strum(trk, inst, ch, b16 + pos, vel * rng.uniform(.92, 1.0), ln, up=dr == 'U', strings=2 if dr == 'U' else None, lag=lag)
    end = nb * 16
    strum('gtrL', EMILY, 'E5', end, 1.0, 40, lag=0)
    strum('gtrR', BLACK, 'E5', end, 1.0, 40, lag=.012)

    # ---------- bass ----------
    rel = {}
    for bar, notes in enumerate(bass_line()):
        for pos, m, ln, vel, kind in notes:
            s = bar * 16 + pos
            t = T(pre, dev, s) + .007 + rng.gauss(0, .004)  # a touch laid back
            if s in kicks:
                t -= .004  # lock to the kick
            v = vel * rng.uniform(.9, 1.05)
            if kind == 's':
                x = BSTAC.get(m, v, rng) * .9
            else:
                x = BASS.get(m, v, rng)
            if kind == 'sl':
                x = glide(BASS.get(m - 2, v, rng), 0, 2, .07)
            endt = T(pre, dev, s + ln) - rng.uniform(.005, .03)
            place(tr['bass'], x, int(t * SR), (v ** 1.6) * 1.1, max(1, int((endt - t) * SR)), fade=.02)
    # final note: ring, then slide down the neck (a bass player's ending)
    t = T(pre, dev, end) + .006
    x = BASS.get(28 + 12, 1.0, rng)
    hold = int(2.2 * SR)
    sl = glide(x[hold:], 0, -10, 1.3)
    xx = np.concatenate([x[:hold], sl * np.linspace(1, 0, len(sl)) ** 1.5])
    place(tr['bass'], BASS.get(28, 1.0, rng), int(t * SR), 1.0, int(5 * SR), fade=2.5)

    for k, v in tr.items():
        v = v / np.abs(v).max() * .5
        sf.write(f'{out}/{k}_di.wav', v, SR, subtype='FLOAT')
    print('band v2', nb, 'bars')


if __name__ == '__main__':
    render(sys.argv[1])

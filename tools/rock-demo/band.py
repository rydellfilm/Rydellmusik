# DI tracks for the rock demo: two recorded electric guitars (Karoryfer Emily + Black, CC0) and recorded bass (Karoryfer Growlybass, CC0).
# Played like a band: down-strummed power chords with string spread, palm mutes in the verse, ringing chords in the chorus, bass eighths.
import sys, os, random, functools
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
D = '/home/user/dl'
NN = {'c': 0, 'db': 1, 'd': 2, 'eb': 3, 'e': 4, 'f': 5, 'gb': 6, 'g': 7, 'ab': 8, 'a': 9, 'bb': 10, 'b': 11}


def midi_of(name, shift):
    n, o = name.rstrip('0123456789'), int(name[len(name.rstrip('0123456789')):])
    return 12 * (o + 1) + NN[n] - 12 * shift


@functools.lru_cache(None)
def wav(path):
    x, sr = sf.read(path, dtype='float32')
    if x.ndim > 1:
        x = x.mean(1)
    x = resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x
    if 'black-and-green' in path:  # these recordings start with ~22 ms of silence: trim to the pick attack so chords land on the beat
        on = int(np.argmax(np.abs(x) > np.abs(x).max() * .05))
        x = x[max(0, on - int(.001 * SR)):]
    return x


def pitched(path, semis):
    x = wav(path)
    if abs(semis) < 1e-3:
        return x
    from fractions import Fraction
    from scipy.signal import resample_poly as rp
    r = Fraction(2 ** (semis / 12)).limit_denominator(120)  # band-limited resampling: no aliasing (linear interpolation sounded metallic)
    return rp(x, r.denominator, r.numerator, window=('kaiser', 8.0)).astype(np.float32)


class Inst:
    def __init__(self, folder, pat, notes, shift, dyns, rr):
        self.folder, self.pat, self.shift, self.dyns, self.rr = folder, pat, shift, dyns, rr
        self.notes = sorted((midi_of(n, shift), n) for n in notes)

    def get(self, midi, vel, rng):
        # nearest sampled note (prefer the one at or below for natural timbre), dyn by velocity
        m, n = min(self.notes, key=lambda x: (abs(x[0] - midi), x[0] > midi))
        dyn = self.dyns[min(len(self.dyns) - 1, int(vel * len(self.dyns)))]
        r = rng.randint(1, self.rr)
        return pitched(f'{D}/{self.folder}/{self.pat.format(n=n, d=dyn, r=r)}', midi - m)


BLACK = Inst('karoryfer.black-and-green-guitars/Samples/black/ord', 'twang_{n}_{d}_rr{r}.wav',
             'e3 f3 gb3 g3 ab3 a3 bb3 b3 c4 db4 d4 eb4 e4 f4 gb4 g4 ab4 a4 bb4 b4 c5 db5 d5 eb5 e5'.split(), 1, ['mf', 'mf', 'f', 'f'], 2)
GREEN = Inst('karoryfer.black-and-green-guitars/Samples/green/ord', 'twang_{n}_{d}_rr{r}.wav',
             'e3 f3 gb3 g3 ab3 a3 bb3 b3 c4 db4 d4 eb4 e4 f4 gb4 g4 ab4 a4 bb4 b4 c5 db5 d5 eb5 e5'.split(), 1, ['mf', 'mf', 'f', 'f'], 2)
EMILY = Inst('karoryfer.emilyguitar/notes', '{n}_{d}_rr{r}.wav', 'e2 gb2 a2 c3 eb3 gb3 a3 c4 eb4 gb4 a4'.split(), 0, ['mp', 'mf', 'f', 'f'], 3)
BASS = Inst('karoryfer.growlybass/sustain', '{n}_{d}_rr{r}.wav', 'e2 gb2 a2 c3 eb3 gb3 a3 c4'.split(), 1, ['p', 'f', 'f', 'ff'], 4)

# power chords: (root midi on low string, shape) -> strings
POWER = {'E5': [40, 47, 52], 'G5': [43, 50, 55], 'A5': [45, 52, 57], 'D5': [50, 57, 62], 'B5': [47, 54, 59], 'C5': [48, 55, 60]}
BASSROOT = {'E5': 28, 'G5': 31, 'A5': 33, 'D5': 38, 'B5': 35, 'C5': 36}


def arrangement(bpm):
    # list of bars: each bar = list of (beat, chord, beats long); 21 bars (verse 12, chorus 8, end hit)
    v = [[(0, 'E5', 4)], [(0, 'E5', 4)], [(0, 'G5', 2), (2, 'A5', 2)], [(0, 'E5', 4)]] * 3
    c = [[(0, 'A5', 4)], [(0, 'E5', 4)], [(0, 'D5', 4)], [(0, 'A5', 4)], [(0, 'A5', 4)], [(0, 'E5', 4)], [(0, 'D5', 2), (2, 'B5', 2)], [(0, 'E5', 4)]]
    return v, c


def place(buf, x, st, gain, length=None, fade=.012):
    if length is not None:
        n = min(len(x), length)
        x = x[:n].copy()
        f = min(n, int(fade * SR))
        x[n - f:] *= np.linspace(1, 0, f, dtype=np.float32) ** 2
    n = min(len(x), len(buf) - st)
    if n > 0 and st >= 0:
        buf[st:st + n] += x[:n] * gain


def render(out, bpm=135, pre=.25, seed=3, tail=4.0):
    rng = random.Random(seed)
    beat = 60 / bpm
    bar = 4 * beat
    verse, chorus = arrangement(bpm)
    nbars = len(verse) + len(chorus)
    N = int((pre + (nbars + 1) * bar + tail) * SR)
    tracks = {k: np.zeros(N, np.float32) for k in ('gtrL', 'gtrR', 'bass')}
    lp_mute = butter(2, 1400, 'low', fs=SR, output='sos')

    def strum(trk, inst, chord, t, vel, length, muted, up=False, late=0.0):
        strings = POWER[chord]
        order = strings[::-1] if up else strings
        spread = rng.uniform(.006, .011) * (0.6 if muted else 1)
        for k, mn in enumerate(order):
            x = inst.get(mn, vel * rng.uniform(.9, 1.0), rng)
            if muted:
                # palm mute: the picking hand dampens the strings near the bridge: fast decay, fewer highs
                d = np.exp(-np.arange(len(x)) / (SR * rng.uniform(.07, .09))).astype(np.float32)
                x = sosfilt(lp_mute, x * d).astype(np.float32) * 1.25
            st = int((pre + t + late + k * spread + rng.gauss(0, .003)) * SR)
            place(tracks[trk], x, st, vel * (0.85 + .15 * (k == 0)), int(length * SR))

    bars = [(i, b, 'v') for i, b in enumerate(verse)] + [(len(verse) + i, b, 'c') for i, b in enumerate(chorus)]
    for bi, chords, sec in bars:
        t0 = bi * bar
        for (b0, ch, nb) in chords:
            for e in range(int(nb * 2)):
                pos = b0 + e / 2
                t = t0 + pos * beat
                on = (e % 2 == 0)
                acc = 1.0 if (pos % 2 == 0) else (.9 if on else .8)
                if sec == 'v':
                    first = (bi % 2 == 0 and pos == 0)
                    muted = not first
                    ln = (beat * 4 if first else beat * .5) + .01
                    for trk, inst, lt in (('gtrL', EMILY, .002), ('gtrR', BLACK, .009)):
                        strum(trk, inst, ch, t, acc * (1 if first else .9), beat * .5 + .01, muted, late=lt + rng.gauss(0, .002))
                else:
                    for trk, inst, lt in (('gtrL', EMILY, .003), ('gtrR', BLACK, .008)):
                        strum(trk, inst, ch, t, acc, beat * .5 + .02, False, up=False, late=lt + rng.gauss(0, .002))
                # bass: picked root eighths, slightly behind the kick for weight
                x = BASS.get(BASSROOT[ch], .7 + .25 * acc, rng)
                st = int((pre + t + .004 + rng.gauss(0, .002)) * SR)
                place(tracks['bass'], x, st, .75 + .25 * acc, int((beat * .5 - .02) * SR), fade=.02)
    # ending: one big ringing E5 on the downbeat of the bar after the chorus
    t = nbars * bar
    for trk, inst, lt in (('gtrL', EMILY, .0), ('gtrR', BLACK, .01)):
        strum(trk, inst, 'E5', t, 1.0, tail + bar, False, late=lt)
    x = BASS.get(28, .95, rng)
    place(tracks['bass'], x, int((pre + t + .004) * SR), 1.0, int((tail + 1) * SR), fade=1.0)
    os.makedirs(out, exist_ok=True)
    for k, v in tracks.items():
        pk = np.abs(v).max()
        v = v / pk * 0.5  # DI at -6 dBFS peak, like a real interface input
        sf.write(f'{out}/{k}_di.wav', v, SR, subtype='FLOAT')
    print('band', nbars, 'bars', round(N / SR, 1), 's')


if __name__ == '__main__':
    render(sys.argv[1])

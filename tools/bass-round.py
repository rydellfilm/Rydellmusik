# The round basses of Pulse 16 (Dary 27 Dec: "basen har fortfarande ett metalliskt och lite odistinkt ljud"; picked number 3 of three recordings).
# The old finger bass had +6 dB at 2.5 kHz baked in and a string tone above 700 Hz that kept ringing. These have neither:
#   bassround  Karoryfer Black And Blue Basses, darkblack: 5-string, fingers, neck pickup, the SOFTER takes (mp, mf) with no treble lift   <- the standard
#   bassflat   Karoryfer Swagbass: old flatwound strings, fingers, neck pickup (dry and clear)
#   bassflat6  Karoryfer Pastabass "fetuccine": Bass VI with flatwounds, fingers, neck pickup (deepest)
# All three CC0 / royalty-free (sfzinstruments/karoryfer.black-and-blue-basses, .swagbass, .pastabass). The files are named an octave above what they sound.
# One Opus file per semitone E1-G3 (MIDI 28-55), the layout src/jbass.js reads: m<midi>_<p|f|st>_rr<1|2>.ogg. Tone: EQ and a soft tube curve per note, no compressor.
# Usage: bass-round.py <dir with darkblack_*.wav> <unpacked swagbass> <unpacked pastabass> <out public/samples>
import glob, os, subprocess, sys
import numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import lfilter, resample_poly

DB, SW, PA, OUT = sys.argv[1:5]
SR = 48000
NN = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']


def eq(x, bands):
    for t, f, q, *g in bands:
        w = 2 * np.pi * f / SR; c = np.cos(w); al = np.sin(w) / 2 / q; A = 10 ** ((g[0] if g else 0) / 40)
        b, a = {'pk': ([1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]), 'lp': ([(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]),
                'hp': ([(1 + c) / 2, -1 - c, (1 + c) / 2], [1 + al, -2 * c, 1 - al])}[t]
        x = lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
    return x


def lib(files):
    d = {}
    for f in files:
        n = os.path.basename(f).replace('darkblack_', '').split('_')[0]; i = len(n.rstrip('0123456789'))
        d.setdefault(NN.index(n[:i]) + 12 * int(n[i:]), []).append(f)
    return {k: sorted(v) for k, v in d.items()}


SETS = {  # folder: (soft takes, normal takes, EQ, drive of the tube curve)
    'bassround': (lib(glob.glob(f'{DB}/*_mp_rr*.wav')), lib(glob.glob(f'{DB}/*_mf_rr*.wav')), [('pk', 70, .7, 4), ('pk', 220, .8, -2), ('pk', 800, .7, 9), ('lp', 2400, .7)], .5),
    'bassflat': (lib(f for f in glob.glob(f'{SW}/**/notes/*_p_rr*.wav', recursive=True) if 'open' not in f), lib(f for f in glob.glob(f'{SW}/**/notes/*_f_rr*.wav', recursive=True) if 'open' not in f),
                 [('pk', 65, .7, 10), ('pk', 170, .8, -2), ('pk', 420, .9, -2), ('pk', 800, .9, 3)], 1.1),
    'bassflat6': (lib(glob.glob(f'{PA}/**/fetuccine/*_vl2_rr*.wav', recursive=True)), lib(glob.glob(f'{PA}/**/fetuccine/*_vl3_rr*.wav', recursive=True)),
                  [('pk', 75, .8, 1), ('pk', 170, .8, 1), ('pk', 800, .7, 13), ('lp', 2800, .7)], 1.1)}


def one(job):
    name, m, lay, r = job; soft, hard, bands, dr = SETS[name]; L = soft if lay == 'p' else hard
    k = min(L, key=lambda q: (abs(q - m), q)); x, s = sf.read(L[k][(r - 1) % len(L[k])]); x = x.mean(1) if x.ndim > 1 else x
    if s == 44100: x = resample_poly(x, 160, 147)
    st = 2 ** ((m - k) / 12); x = np.interp(np.arange(int(len(x) / st)) * st, np.arange(len(x)), x)
    a = np.abs(x); on = int(np.argmax(a > a[:SR].max() * .06)); x = x[max(0, on - 90):][:int((.6 if lay == 'st' else 4) * SR)]
    x = eq(x, [('hp', 32, .7)] + bands); x = np.tanh(x / np.abs(x).max() * dr * 2); x = eq(x, [('lp', 4200, .7)])
    f = min(len(x) // 2, int((.25 if lay == 'st' else .6) * SR)); x[-f:] *= np.linspace(1, 0, f) ** 2; x = x / np.abs(x).max() * .9
    os.makedirs(f'{OUT}/{name}', exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '64k', f'{OUT}/{name}/m{m}_{lay}_rr{r}.ogg'],
                   input=x.astype(np.float32).tobytes(), check=True)


with ThreadPoolExecutor(4) as ex:
    list(ex.map(one, [(n, m, l, r) for n in SETS for m in range(28, 56) for l in ('p', 'f', 'st') for r in (1, 2)]))

#!/usr/bin/env python3
# Lead guitar played through a real amp (Dary, 27 Dec: the lead "låter som om man spelar helt utan förstärkare"; standard amp = a Marshall).
# Every note E3-D6 of the Karoryfer black guitar (CC0, DI) at p, mf and f, 2 takes, is sent through a Neural Amp Modeler capture of a real
# amp with its speaker cabinet (pelennor2170/NAM_models, GPL-3) and cut apart again. Unlike the rhythm sets, every note keeps its level:
# the DI gets one gain per amp (half the recorded dB difference between strengths, as glide.js does for DI), the amp's own drive
# does the rest, and the output gets one gain per amp. Nothing is normalized per note and there is no compressor.
#   public/samples/leadjvm/   Marshall JVM, OD2 channel (red), with cab: the standard lead
#   public/samples/leadjvmc/  Marshall JVM, clean channel (green), with cab
#   public/samples/leadbug/   Bugera 333, lead channel, with cab: high gain
# Needs: karoryfer.black-and-green-guitars, NAM_models, NeuralAmpModelerCore tools/render (see tools/rock-demo/README.md).
# Usage: lead-amp-samples.py <black-and-green repo> <NAM_models dir> <nam render binary> <out public/samples>
import os, sys, json, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, HighpassFilter, LowpassFilter, PeakFilter

BG, NAMD, NAMR, OUT = sys.argv[1:5]
SR = 48000
NN = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
name = lambda m: NN[m % 12] + str(m // 12 - 1)
NOTES = [int(x) for x in os.environ['NOTES'].split(',')] if os.environ.get('NOTES') else range(52, 87)
ONLY = os.environ.get('ONLY')
AMPS = {'leadjvm': 'Phillipe P JVM-OD2-RD-NoDrive-Cab-ESR0,006.nam',
        'leadjvmc': 'Phillipe P JVM-CL-GR-NoDrive-Cab-ESR0,007.nam',
        'leadbug': 'Phillipe P Bug333-Lead-NoDrive-Cab-ESR0,007.nam'}
REF, IN = .125, .2  # median DI peak of the black guitar at mf; the level it reaches the amp with
pre = Pedalboard([LowpassFilter(float(os.environ.get('PRELP', 20000))), PeakFilter(float(os.environ.get('PREF', 300)), float(os.environ.get('PREG', 0)), .8)])
eq = Pedalboard([HighpassFilter(80)] + [PeakFilter(f, g, q) for f, g, q in json.loads(os.environ.get('POST', '[[250,-2,1],[1500,1.5,0.8]]'))] + [LowpassFilter(float(os.environ.get('POSTLP', 8000)))])
MAXD, FADE = 5.0, .8


def rd(p):  # through ffmpeg: some of the Karoryfer WAVs have chunks libsndfile refuses
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()


def onset(x):
    a = np.abs(x); return max(0, int(np.argmax(a > a.max() * .02)) - int(.001 * SR))


tmp = tempfile.mkdtemp()
items, seg, pos, gap = [], [], 0, int((MAXD + .8) * SR)
for m in NOTES:
    for d in ('p', 'mf', 'f'):
        for r in (1, 2):
            x = rd(f'{BG}/Samples/black/ord/twang_{name(m + 12)}_{d}_rr{r}.wav')  # file names sound an octave lower than written
            x = x[onset(x):][:int(MAXD * SR)]
            pk = np.abs(x).max() + 1e-9
            x = pre(x[None], SR)[0]; x = x * (IN * (pk / REF) ** .5 / pk)  # half the recorded difference, as for DI in glide.js
            buf = np.zeros(gap, np.float32); buf[:len(x)] = x
            seg.append(buf); items.append((m, d, r, pos)); pos += gap
sf.write(f'{tmp}/di.wav', np.concatenate(seg), SR, subtype='FLOAT')
lv = {}
for out, model in AMPS.items():
    if ONLY and out not in ONLY.split(','): continue
    subprocess.run([NAMR, f'{NAMD}/{model}', f'{tmp}/di.wav', f'{tmp}/{out}.wav'], check=True, capture_output=True)
    y, _ = sf.read(f'{tmp}/{out}.wav', dtype='float32')
    y = eq(y[None], SR)[0]
    cuts = []
    for m, d, r, p in items:
        z = y[p:p + int(MAXD * SR)].copy(); f = int(FADE * SR); z[-f:] *= np.linspace(1, 0, f) ** 2
        cuts.append(z)
    g = .9 / max(np.abs(z).max() for z in cuts)  # one gain for the whole amp: the loudest note at -1 dB
    os.makedirs(f'{OUT}/{out}', exist_ok=True)
    pks = {}
    for (m, d, r, p), z in zip(items, cuts):
        z = z * g; pks.setdefault(d, []).append(float(np.abs(z).max()))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '96k',
                        f'{OUT}/{out}/m{m}_{d}_rr{r}.ogg'], input=z.astype(np.float32).tobytes(), check=True)
    lv[out] = {d: round(float(np.median(v)), 3) for d, v in pks.items()}
    print(out, 'done', lv[out], flush=True)
json.dump(lv, open(f'{tmp}/levels.json', 'w'))
print('median peak per strength', json.dumps(lv))

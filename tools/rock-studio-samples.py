#!/usr/bin/env python3
# Sample sets for the approved Rock sound (Dary, 20 Dec, demo v7, tools/rock-demo/):
#  public/samples/rockbass/   Karoryfer Growlybass (CC0), one file per semitone E1-G3 (band-limited pitch shift, no metallic aliasing),
#                             the demo's bass EQ baked in (round, no clank, 501/825 Hz rings notched); p + f, 2 takes; staccato 2 takes.
#  public/samples/gtrcrunch/  Karoryfer green guitar (CC0) through a Neural Amp Modeler capture of a Bugera 333 crunch channel with cab
#                             (pelennor2170/NAM_models, GPL-3), demo guitar EQ baked in. mf + f, 2 takes, E2-E5.
#  public/samples/gtrclean/   Karoryfer black guitar (CC0) through a NAM capture of a Marshall JVM clean channel with cab, same EQ.
# Needs: the Karoryfer repos, NAM_models and NeuralAmpModelerCore tools/render (see tools/rock-demo/README.md).
# Usage: rock-studio-samples.py <dl dir> <nam render binary> <out public/samples>
import os, sys, json, subprocess, tempfile
from fractions import Fraction
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter

DL, NAMR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 48000
NN = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
name = lambda m: NN[m % 12] + str(m // 12 - 1)


def rd(p):
    x, sr = sf.read(p, dtype='float32')
    x = x.mean(1) if x.ndim > 1 else x
    return resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x


def shift(x, semis):
    if abs(semis) < 1e-6:
        return x
    r = Fraction(2 ** (semis / 12)).limit_denominator(240)
    return resample_poly(x, r.denominator, r.numerator, window=('kaiser', 8.0)).astype(np.float32)


def trim(x, maxd, fade=.6):
    a = np.abs(x); on = int(np.argmax(a > a.max() * .02)); x = x[max(0, on - int(.001 * SR)):]
    n = min(len(x), int(maxd * SR)); x = x[:n].copy()
    if n == int(maxd * SR):
        f = int(fade * SR); x[-f:] *= np.linspace(1, 0, f) ** 2
    return x


def enc(x, path, br='96k'):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = x / (np.abs(x).max() + 1e-9) * .9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', br, path],
                   input=x.astype(np.float32).tobytes(), check=True)


# ---------- bass ----------
GB = f'{DL}/karoryfer.growlybass'
SRCB = {37: 'db2', 40: 'e2', 42: 'gb2', 45: 'a2', 48: 'c3', 51: 'eb3', 54: 'gb3', 57: 'a3', 60: 'c4'}  # file name -> sounding midi is name - 12
notch = Pedalboard([PeakFilter(501, -15, 25), PeakFilter(825, -9, 8)])
beq = Pedalboard([HighpassFilter(42), LowShelfFilter(90, 1.5, .7), PeakFilter(250, -4.5, 1), PeakFilter(800, -6, .7), LowpassFilter(1100)])
for m in range(28, 56):
    src = min(SRCB, key=lambda k: (abs(k - 12 - m), k - 12 > m))
    for lay, pat in (('p', 'sustain/{n}_p_rr{r}.wav'), ('f', 'sustain/{n}_f_rr{r}.wav'), ('st', 'staccato/{n}_staccato_rr{r}.wav')):
        for r in (1, 2):
            x = rd(f'{GB}/' + pat.format(n=SRCB[src], r=r))
            x = notch(x[None], SR)[0]
            x = shift(x, m - (src - 12))
            x = beq(x[None], SR)[0]
            enc(trim(x, 4.0 if lay != 'st' else 1.0, .8 if lay != 'st' else .1), f'{OUT}/rockbass/m{m}_{lay}_rr{r}.ogg', '64k')
print('bass done', flush=True)

# ---------- guitars ----------
geq = Pedalboard([HighpassFilter(110), PeakFilter(200, -4.5, 1), PeakFilter(900, 2, .9), PeakFilter(3300, -4, 1.0), HighShelfFilter(2800, -4, .7), LowpassFilter(6500)])
BG = f'{DL}/karoryfer.black-and-green-guitars/Samples'
AMPS = {'gtrcrunch': ('green', 'Phillipe P Bug333-Crunch-NoDrive-Cab-ESR0,005.nam'), 'gtrclean': ('black', 'Phillipe P JVM-CL-GR-NoDrive-Cab-ESR0,007.nam')}
LVL = {'mf': .18, 'f': .25}  # pick strength at the amp input, as in the demo's DI tracks
tmp = tempfile.mkdtemp()
for out, (gt, model) in AMPS.items():
    # all notes of one guitar in one long DI file with gaps, through the amp in one go (fast), then cut apart
    items, seg, pos = [], [], 0
    gap = int(4.6 * SR)
    for m in range(40, 77):
        for d in ('mf', 'f'):
            for r in (1, 2):
                x = trim(rd(f'{BG}/{gt}/ord/twang_{name(m + 12)}_{d}_rr{r}.wav'), 4.0, .5)
                x = x / (np.abs(x).max() + 1e-9) * LVL[d]
                buf = np.zeros(gap, np.float32); buf[:len(x)] = x
                seg.append(buf); items.append((m, d, r, pos)); pos += gap
    di = np.concatenate(seg)
    sf.write(f'{tmp}/di.wav', di, SR, subtype='FLOAT')
    subprocess.run([NAMR, f'{DL}/nam/{model}', f'{tmp}/di.wav', f'{tmp}/amp.wav'], check=True, capture_output=True)
    y, _ = sf.read(f'{tmp}/amp.wav', dtype='float32')
    y = geq(y[None], SR)[0]
    for m, d, r, p in items:
        enc(trim(y[p:p + int(4.4 * SR)], 3.8, .6), f'{OUT}/{out}/m{m}_{d}_rr{r}.ogg', '96k')
    print(out, 'done', flush=True)

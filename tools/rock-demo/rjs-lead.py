#!/usr/bin/env python3
# Lead phrase from RJS Classic Electric (Pianobook, Risto Sipola; free to use in music, no redistribution: keep the pack local, never in the repo).
# Unlike single picked notes, the pack has REAL recorded legato transitions (hammer-on/pull-off, 1 and 2 semitones), slides and the player's own
# vibrato. The phrase is built the way the pack's Decent Sampler preset plays it: a picked note = 'normal' group; a 1-2 semitone step = the
# recorded transition, started at the preset's start= offset (the pick is skipped, only the change of note plays) and the previous sound
# silenced; a slide = 'slide up'. The whole dry DI line then goes through a Neural Amp Modeler capture of a Marshall JVM OD2 with cab
# (pelennor2170/NAM_models, GPL-3) in one go, with the EQ that matched real recorded leads (tools/rock-demo/lead-references.txt).
# Usage: rjs-lead.py <unzipped pack dir> <.nam file> <out dir>     needs numpy scipy soundfile, and either the NAM python package
# (pip install neural-amp-modeler) or a NeuralAmpModelerCore tools/render binary in env NAMR.
import os, sys, re, glob, subprocess, xml.etree.ElementTree as ET
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, sosfilt

PACK, NAM, OUT = sys.argv[1:4]
SR = 48000
os.makedirs(OUT, exist_ok=True)
pre = glob.glob(os.path.join(PACK, '**', '*Classic Electric (DS).dspreset'), recursive=True)[0]
samples_root = os.path.dirname(glob.glob(os.path.join(PACK, '**', 'RJS Classic Electric Samples'), recursive=True)[0])
G = {}
for g in ET.parse(pre).getroot().iter('group'):
    G[g.get('name')] = [(s.get('path'), int(s.get('rootNote')), int(s.get('loNote')), int(s.get('hiNote')), int(s.get('loVel')), int(s.get('hiVel')),
                         int(s.get('start') or 0), float((s.get('volume') or '0dB').replace('dB', ''))) for s in g.iter('sample')]
print('groups', {k: len(v) for k, v in G.items()}, flush=True)


def find(group, m, vel):
    c = [s for s in G[group] if s[2] <= m <= s[3] and s[4] <= vel <= s[5]] or [s for s in G[group] if s[2] <= m <= s[3]]
    if not c:
        c = sorted(G[group], key=lambda s: abs(s[1] - m))[:1]
    return c[0]


cache = {}


def load(s, m):
    path, root, lo, hi, lv, hv, start, vol = s
    if path not in cache:
        x, sr = sf.read(os.path.join(samples_root, path), dtype='float32')
        x = x.mean(1) if x.ndim > 1 else x
        cache[path] = resample_poly(x, SR, sr).astype(np.float32) if sr != SR else x
    x = cache[path][int(start * SR / 48000):] * 10 ** (vol / 20)
    if m != root:  # a zone covers 1-3 keys: shift the few semitones by resampling
        r = 2 ** ((m - root) / 12); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)
    return x


q = 60 / 92 / 4
# step, midi, 16ths, velocity 1-127, how: 'p' picked, 'l' legato (1-2 semitones, recorded hammer-on/pull-off), 's' slide into the note
ph = [[0, 69, 2, 70, 'p'], [2, 71, 2, 80, 'l'], [4, 72, 2, 90, 'l'], [6, 74, 6, 110, 'l'], [12, 72, 2, 80, 'l'], [14, 71, 2, 80, 'l'],
      [16, 69, 8, 100, 'l'], [26, 67, 2, 60, 'p'], [28, 69, 2, 70, 'l'], [30, 72, 4, 95, 'p'], [34, 74, 2, 115, 'l'], [36, 76, 2, 120, 'l'],
      [38, 76, 12, 110, 's'], [52, 69, 2, 50, 'p'], [54, 71, 2, 50, 'l'], [56, 69, 10, 60, 'l']]
GRP = {(1, 1): 'semitone up', (1, -1): 'semitone down', (2, 1): 'wholetone up', (2, -1): 'wholetone down'}
y = np.zeros(int((66 * q + 4) * SR), np.float32); rng = np.random.default_rng(5)
prev_m, cur = None, None  # cur = (start index, signal) of the sound now ringing
pieces = []
for i, (st, m, d, vel, how) in enumerate(ph):
    t = int((.3 + st * q + rng.uniform(-.006, .006)) * SR)
    iv = None if prev_m is None else m - prev_m
    if how == 'l' and iv is not None and abs(iv) in (1, 2):
        x = load(find(GRP[(abs(iv), 1 if iv > 0 else -1)], m, vel), m)
    elif how == 's':
        x = load(find('slide up', m, vel), m)
    else:
        x = load(find('normal', m, vel), m)
    pieces.append((t, x, how)); prev_m = m
for k, (t, x, how) in enumerate(pieces):
    nxt = pieces[k + 1][0] if k + 1 < len(pieces) else len(y)
    xf = int((.012 if k + 1 < len(pieces) and pieces[k + 1][2] in 'ls' else .04) * SR)  # legato: the string keeps sounding, a tiny crossfade only
    L = min(len(x), nxt - t + xf, len(y) - t); z = x[:L].copy()
    if k + 1 < len(pieces) and L > xf:
        z[-xf:] *= np.cos(np.linspace(0, np.pi / 2, xf)) ** 2
    if how in 'ls':
        f = int(.006 * SR); z[:f] *= np.sin(np.linspace(0, np.pi / 2, f)) ** 2
    y[t:t + L] += z
y = y / (np.abs(y).max() + 1e-9) * .2 / .6  # DI peak around .33 at the loudest note, as with the black guitar
y += rng.normal(0, 2e-4, len(y)).astype(np.float32)


def bq(kind, f, g=0, Q=.707):  # RBJ biquads (no pedalboard needed)
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * Q); c = np.cos(w)
    if kind == 'lp': b = [(1 - c) / 2, 1 - c, (1 - c) / 2]; a_ = [1 + a, -2 * c, 1 - a]
    elif kind == 'hp': b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a_ = [1 + a, -2 * c, 1 - a]
    else: b = [1 + a * A, -2 * c, 1 - a * A]; a_ = [1 + a / A, -2 * c, 1 - a / A]
    return np.array([[*(np.array(b) / a_[0]), 1, a_[1] / a_[0], a_[2] / a_[0]]])


def eq(x, chain):
    for c in chain: x = sosfilt(bq(*c), x)
    return x.astype(np.float32)


sf.write(f'{OUT}/rjs_di.wav', y / np.abs(y).max() * .8, SR, subtype='PCM_16')
di = y  # this DI is already darker than the black guitar: nothing before the amp (measured on the PC: 99 % of DI energy under 1 kHz)
sf.write(f'{OUT}/_di_in.wav', di, SR, subtype='FLOAT')
if os.environ.get('NAMR'):
    subprocess.run([os.environ['NAMR'], NAM, f'{OUT}/_di_in.wav', f'{OUT}/_amp.wav'], check=True)
    z, _ = sf.read(f'{OUT}/_amp.wav', dtype='float32')
else:
    import torch, json
    from nam.models import init_from_nam
    model = init_from_nam(json.load(open(NAM))); model.eval()
    with torch.no_grad():
        z = model(torch.from_numpy(di.copy())).numpy()  # the whole line in one go, like a cable into one amp
z = eq(z, [('hp', 80), ('pk', 150, 6, .7), ('pk', 380, -3, .8), ('pk', 1400, 4, .8), ('pk', 3000, -4, .7), ('lp', 6500)])
# first try (the black guitar's EQ: +6 dB at 380 Hz, -10 dB at 3 kHz) put 81 % of the energy in 250-500 Hz, boxy; this one aims at the reference leads' bands
# small room: a few early reflections and a short diffuse tail
rv = np.zeros(int(.6 * SR), np.float32)
for dt, g in ((.011, .3), (.017, .25), (.023, .2), (.031, .15)): rv[int(dt * SR)] = g
rv[int(.04 * SR):] += rng.normal(0, 1, len(rv) - int(.04 * SR)).astype(np.float32) * .02 * np.exp(-np.arange(len(rv) - int(.04 * SR)) / (.12 * SR))
from scipy.signal import fftconvolve
z = z + .5 * fftconvolve(z, rv)[:len(z)]
z = z / np.abs(z).max() * .8
sf.write(f'{OUT}/rjs_marshall.wav', z, SR, subtype='PCM_16')
print('done', OUT, flush=True)

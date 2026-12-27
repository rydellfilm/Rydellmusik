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
# A guitarist's blues phrase, not a keyboard line: slides into notes, bends (the string pushed up from a lower fret), pull-offs and
# hammer-ons in runs, a quarter-tone "curl", notes of uneven length, laid back behind the beat, held notes left to ring and vibrate.
# step (16ths, fractions = off the grid), midi, 16ths, velocity, how: 'p' picked, 'l' legato (recorded 1-2 semitone transition),
# 's' slide into the note, 'b' bend: picked a whole tone below and pushed up, 'h' half-step bend, 'c' curl (+30 cents, let back)
ph = [[0, 76, 5, 105, 's'], [5.3, 74, 1.7, 70, 'l'], [7, 72, 1.5, 65, 'l'], [8.6, 69, 3.5, 80, 'l'],
      [12.4, 72, 1.6, 85, 'c'], [14.2, 74, 5.5, 115, 'b'], [20, 72, 1.2, 70, 'p'], [21.3, 69, 1.4, 60, 'l'], [22.8, 67, 1.8, 55, 'l'], [24.7, 69, 8, 90, 'l'],
      [34.5, 79, 2, 120, 'b'], [36.6, 76, 1.6, 90, 'l'], [38.4, 74, 1.5, 85, 'l'], [40, 76, 1.2, 80, 'l'], [41.4, 74, 1.4, 70, 'l'], [43, 72, 2.5, 80, 'l'],
      [46, 69, 1.5, 60, 'p'], [47.6, 72, 2, 75, 'c'], [50, 69, 12, 85, 'h']]
GRP = {(1, 1): 'semitone up', (1, -1): 'semitone down', (2, 1): 'wholetone up', (2, -1): 'wholetone down'}
y = np.zeros(int((66 * q + 4) * SR), np.float32); rng = np.random.default_rng(5)


def bendcurve(n, how, dl):  # cents over the note, the finger pushing the string at an even speed and stopping at pitch
    c = np.zeros(n)
    if how in 'bh':
        dn = 200 if how == 'b' else 100; pre = int(rng.uniform(.03, .07) * SR); ru = int(rng.uniform(.13, .2) * SR)
        c[:pre] = -dn; c[pre:pre + ru] = -dn * np.cos(np.linspace(0, np.pi / 2, len(c[pre:pre + ru])))
        c[pre + ru:] = rng.uniform(-8, -3)  # bent notes sit a hair under pitch
    elif how == 'c':
        ru = int(.12 * SR); k = min(n, int(dl * .7 * SR)); c[ru:k] = 30; c[:ru] = np.linspace(0, 30, ru); c[k:k + int(.08 * SR)] = np.linspace(30, 0, len(c[k:k + int(.08 * SR)]))
    return c


def pitch(x, c):
    r = 2 ** (np.concatenate([c, np.full(max(0, len(x) - len(c)), c[-1] if len(c) else 0)])[:len(x)] / 1200)
    idx = np.cumsum(r); idx = idx[idx < len(x) - 1]
    return np.interp(idx, np.arange(len(x)), x).astype(np.float32)


prev_m = None; pieces = []
for i, (st, m, d, vel, how) in enumerate(ph):
    t = int((.3 + st * q + rng.uniform(.004, .022)) * SR)  # laid back: a little behind the beat, never ahead
    iv = None if prev_m is None else m - prev_m
    if how == 'l' and iv is not None and abs(iv) in (1, 2):
        x = load(find(GRP[(abs(iv), 1 if iv > 0 else -1)], m, vel), m)
    elif how == 's':
        x = load(find('slide up', m, vel), m)
    elif how in 'bh':
        lo = m - (2 if how == 'b' else 1); x = pitch(load(find('normal', lo, vel), lo), bendcurve(int(d * q * SR) + SR, how, d * q) + (200 if how == 'b' else 100))
    else:
        x = load(find('normal', m, vel), m)
        if how == 'c': x = pitch(x, bendcurve(len(x), 'c', d * q))
    pieces.append((t, x, how, d * q)); prev_m = m
for k, (t, x, how, dl) in enumerate(pieces):
    nxt = pieces[k + 1][0] if k + 1 < len(pieces) else len(y)
    leg = k + 1 < len(pieces) and pieces[k + 1][2] in 'ls'
    # a picked next note: the old one is damped by the pick and finger (40 ms); short notes are sometimes let go a bit early, as players do
    stop = nxt if leg or dl > .35 or rng.random() < .5 else min(nxt, t + int(dl * rng.uniform(.75, .95) * SR))
    xf = int((.012 if leg else .04) * SR)
    L = min(len(x), stop - t + xf, len(y) - t); z = x[:L].copy()
    if k + 1 < len(pieces) and L > xf:
        z[-xf:] *= np.cos(np.linspace(0, np.pi / 2, xf)) ** 2
    if how in 'ls':
        f = int(.006 * SR); z[:f] *= np.sin(np.linspace(0, np.pi / 2, f)) ** 2
    y[t:t + L] += z
    if how in 'pbc' and rng.random() < .5 and 'noises' in G:  # now and then a little pick/finger noise from the pack
        nz = [s for s in G['noises'] if 1 <= s[1] <= 27]
        if nz:
            w = load(nz[rng.integers(len(nz))], nz[0][1])[:int(.25 * SR)] * .25; w = w * np.linspace(1, 0, len(w)); j = max(0, t - int(.03 * SR)); y[j:j + len(w)] += w[:len(y) - j]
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
di = eq(y, [('lp', 4500), ('pk', 300, 3, .8)])  # Dary 27 Dec picked this tone (clip 1) over the brighter one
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
z = eq(z, [('hp', 80), ('pk', 140, 3, .7), ('pk', 380, 6, .8), ('pk', 1500, -2, 1), ('pk', 3000, -10, .6), ('lp', 5000)])
# Dary chose this (clip 1, "bäst") over a brighter EQ (hp 80, +6@150, -3@380, +4@1400, -4@3000, lp 6500)
# small room: a few early reflections and a short diffuse tail
rv = np.zeros(int(.6 * SR), np.float32)
for dt, g in ((.011, .3), (.017, .25), (.023, .2), (.031, .15)): rv[int(dt * SR)] = g
rv[int(.04 * SR):] += rng.normal(0, 1, len(rv) - int(.04 * SR)).astype(np.float32) * .02 * np.exp(-np.arange(len(rv) - int(.04 * SR)) / (.12 * SR))
from scipy.signal import fftconvolve
z = z + .5 * fftconvolve(z, rv)[:len(z)]
z = z / np.abs(z).max() * .8
sf.write(f'{OUT}/rjs_marshall.wav', z, SR, subtype='PCM_16')
print('done', OUT, flush=True)

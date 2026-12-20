#!/usr/bin/env python3
# "Rock studio kit (DRS)": DrumGizmo DRSKit (CC BY 4.0) mixed like the approved Rock demo (tools/rock-demo/mix3.py, Dary 20 Dec):
# every hit is built from all 13 mics with the demo's channel strips (kick in/out, snare top/bottom, hi-hat, toms, ride,
# overheads, crushed room) and drum-bus glue, then stored as one stereo file per hit like the other kits.
# Usage: drs-studio-premix.py <DRSKit dir with Samples/ and Data/> <out dir, e.g. public/samples/drsst>  (then move kit.json to src/drsstudio.json)
import os, re, sys, json, subprocess, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, Compressor, Gain

KIT, OUT = sys.argv[1], sys.argv[2]
SR = 48000
MICS = ['Kdrum_back', 'Kdrum_front', 'Snare_top', 'Snare_bottom', 'Hihat', 'Tom1', 'Tom2', 'Tom3', 'Ride', 'OHL', 'OHR', 'AmbL', 'AmbR']
P = {'kick': ('Kdrum_with_contact', 1.2), 'snare': ('Snare', 1.6), 'rim': ('Snare_rim', 1.4), 'ch': ('Hihat_closed', .9), 'oh': ('Hihat_open', 3.0),
     'ht': ('Tom1', 2.2), 'lt': ('Tom3', 2.8), 'ride': ('Ride_tip', 4.0), 'crash': ('Crash_right_shank', 3.2)}
db = lambda x: 10 ** (x / 20)
C = {
    'kick': Pedalboard([HighpassFilter(50), PeakFilter(75, 2, .9), PeakFilter(380, -7, 1.3), PeakFilter(3800, 5, 1.0), Compressor(-16, 4, 6, 90), Gain(4)]),
    'snare': Pedalboard([HighpassFilter(80), PeakFilter(200, 3, 1.2), PeakFilter(1000, -3, 1.4), HighShelfFilter(5500, 3.5, .7), Compressor(-20, 4, 4, 110), Gain(5)]),
    'hat': Pedalboard([HighpassFilter(280), PeakFilter(600, -3, 1), HighShelfFilter(9000, 1.5)]),
    'tom': Pedalboard([HighpassFilter(60), PeakFilter(450, -6, 1.2), PeakFilter(4000, 3, 1), Compressor(-18, 3, 10, 150), Gain(3)]),
    'ride': Pedalboard([HighpassFilter(300)]),
    'oh': Pedalboard([HighpassFilter(180), PeakFilter(450, -2.5, 1), HighShelfFilter(10000, 2)]),
    'amb': Pedalboard([HighpassFilter(90), LowpassFilter(9000), Compressor(-28, 4, 10, 260), Gain(7)]),
    'bus': Pedalboard([HighpassFilter(42), HighpassFilter(42), Compressor(-14, 2, 25, 160), Gain(2)]),  # two HPFs: the reference has almost nothing under 50 Hz
}


def load(folder, n):
    s = {}
    for m in MICS:
        p = f'{KIT}/Samples/{folder}/{n}-{folder}-{m}.flac'
        x, sr = sf.read(p, dtype='float32')
        x = x.mean(1) if x.ndim > 1 else x
        s[m] = resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x
    return s


def pan(x, p):
    a = (p + 1) / 2 * np.pi / 2
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)


def layers(folder):
    txt = open(f'{KIT}/Data/region/{folder}.txt').read()
    L, order = {}, []
    for m in re.finditer(r'lovel=\$v(\d+)l.*?region_label=(\d+)', txt):
        v, n = m.group(1), int(m.group(2))
        if v not in L:
            L[v] = []; order.append(v)
        L[v].append(n)
    return [L[v] for v in order]


# which overhead hears the hi-hat: put the close mics on that side
h = load('Hihat_closed', layers('Hihat_closed')[-1][0])
HS = -1 if np.dot(h['OHL'], h['Hihat']) ** 2 > np.dot(h['OHR'], h['Hihat']) ** 2 else 1


def mix(s):
    run = lambda c, x: C[c](x.astype(np.float32), SR)
    kb, kf = s['Kdrum_back'], s['Kdrum_front']
    if np.dot(kb, kf) < 0: kf = -kf
    st, sb = s['Snare_top'], s['Snare_bottom']
    if np.dot(st, sb) < 0: sb = -sb
    tp = [(-.25, 'Tom1'), (.15, 'Tom2'), (.5, 'Tom3')]
    y = (pan(run('kick', kb + .7 * kf), 0) + pan(run('snare', st + .45 * sb), 0) + pan(run('hat', s['Hihat']), .45 * HS) * db(-9)
         + sum(pan(run('tom', s[t] * .6), p * (-HS)) for p, t in tp) * db(-2) + pan(run('ride', s['Ride']), -.45 * HS) * db(-10)
         + np.stack([run('oh', s['OHL']), run('oh', s['OHR'])], 1) * db(-3) + np.stack([run('amb', s['AmbL']), run('amb', s['AmbR'])], 1) * db(-8))
    return C['bus'](y.astype(np.float32), SR)


os.makedirs(OUT, exist_ok=True)
kit = {}
for tid, (folder, maxd) in P.items():
    os.makedirs(f'{OUT}/{tid}', exist_ok=True)
    table = []
    for li, hits in enumerate(layers(folder)):
        row = []
        for n in hits:
            y = mix(load(folder, n))
            mono = np.abs(y).sum(1)
            st0 = max(0, int(np.argmax(mono > mono.max() * .02)) - int(SR * .002))
            ln = min(len(y) - st0, int(maxd * SR))
            y = y[st0:st0 + ln].copy()
            f = min(ln, int(SR * (.6 if maxd > 2 else .08)))
            if ln == int(maxd * SR):
                y[-f:] *= np.linspace(1, 0, f)[:, None]
            name = f'{tid}/{li + 1}_{len(row) + 1}.ogg'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', '160k', f'{OUT}/{name}'],
                           input=(y * .5).astype(np.float32).tobytes(), check=True)
            row.append(name)
        table.append(row)
    kit[tid] = table
    print(tid, [len(r) for r in table], flush=True)
json.dump(kit, open(f'{OUT}/kit.json', 'w'), indent=0)

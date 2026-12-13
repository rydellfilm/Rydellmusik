#!/usr/bin/env python3
# Build a stereo premix of DrumGizmo DRSKit (CC BY 4.0) for Pulse 16: one file per hit, close mic + overheads + room.
import os, re, sys, json, subprocess, urllib.request, concurrent.futures as cf
import numpy as np

BASE = 'https://raw.githubusercontent.com/sfzinstruments/DrumGizmo.DRSKit/master/DrumGizmo/DRSKit/'
DL = '/tmp/drsdl'
OUT = sys.argv[1]  # public/samples/drs (then move kit.json to src/drskit.json)
SR = 44100
OH, AMB = ('OHL', 'OHR'), ('AmbL', 'AmbR')
# piece: (folder, region file, [(mic, gain, pan)], max seconds)
P = {
 'kick':  ('Kdrum_without_contact', [('Kdrum_front', 1.0, 0), ('Kdrum_back', .8, 0)], 1.2),
 'snare': ('Snare', [('Snare_top', 1.0, 0), ('Snare_bottom', .45, 0)], 1.6),
 'rim':   ('Snare_rim', [('Snare_top', 1.0, 0), ('Snare_bottom', .35, 0)], 1.4),
 'ch':    ('Hihat_closed', [('Hihat', .45, -.45)], .9),
 'oh':    ('Hihat_open', [('Hihat', .45, -.45)], 3.0),
 'ht':    ('Tom1', [('Tom1', 1.0, -.25)], 2.2),
 'lt':    ('Tom3', [('Tom3', 1.0, .35)], 2.8),
 'ride':  ('Ride_tip', [('Ride', .4, .45)], 4.0),
 'crash': ('Crash_right_shank', [], 4.0),
}
ROOM = [('OHL', .75, -.85), ('OHR', .75, .85), ('AmbL', .45, -1), ('AmbR', .45, 1)]


def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    for k in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                data = r.read()
            with open(path, 'wb') as f:
                f.write(data)
            return path
        except Exception as e:
            err = e
    raise err


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def layers(region):
    txt = urllib.request.urlopen(BASE + 'Data/region/' + region + '.txt', timeout=60).read().decode()
    L = {}
    order = []
    for m in re.finditer(r'lovel=\$v(\d+)l.*?region_label=(\d+)', txt):
        v, n = m.group(1), int(m.group(2))
        if v not in L:
            L[v] = []
            order.append(v)
        L[v].append(n)
    return [L[v] for v in order]


def build(tid):
    folder, close, maxd = P[tid]
    os.makedirs(f'{DL}/{folder}', exist_ok=True)
    os.makedirs(f'{OUT}/{tid}', exist_ok=True)
    lay = layers(folder)
    mics = close + ROOM
    jobs = []
    for hits in lay:
        for n in hits:
            for mic, _, _ in mics:
                jobs.append((f'{BASE}Samples/{folder}/{n}-{folder}-{mic}.flac', f'{DL}/{folder}/{n}-{mic}.flac'))
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(lambda j: fetch(*j), jobs))
    table = []
    for li, hits in enumerate(lay):
        row = []
        for n in hits:
            sig = {mic: decode(f'{DL}/{folder}/{n}-{mic}.flac') for mic, _, _ in mics}
            N = max(len(s) for s in sig.values())
            L = np.zeros(N, np.float32)
            R = np.zeros(N, np.float32)
            for mic, g, pan in mics:
                s = sig[mic]
                a = (pan + 1) / 2  # constant-power pan
                L[:len(s)] += s * g * np.cos(a * np.pi / 2)
                R[:len(s)] += s * g * np.sin(a * np.pi / 2)
            mono = np.abs(L) + np.abs(R)
            pk = mono.max()
            st = int(np.argmax(mono > pk * .02))
            st = max(0, st - int(SR * .002))
            ln = min(N - st, int(maxd * SR))
            L, R = L[st:st + ln], R[st:st + ln]
            fade = min(ln, int(SR * (.6 if maxd > 2 else .08)))
            if ln == int(maxd * SR):
                w = np.linspace(1, 0, fade, dtype=np.float32)
                L[-fade:] *= w
                R[-fade:] *= w
            st2 = np.stack([L, R], 1).astype(np.float32)
            name = f'{tid}/{li + 1}_{len(row) + 1}.ogg'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', '160k', f'{OUT}/{name}'], input=st2.tobytes(), check=True)
            row.append(name)
            table_peak = float(np.abs(st2).max())
        table.append(row)
        print(tid, 'layer', li + 1, len(row), 'hits, last peak', round(table_peak, 3), flush=True)
    return tid, table


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    res = dict(build(t) for t in (sys.argv[2:] or P))
    old = {}
    jf = f'{OUT}/kit.json'
    if os.path.exists(jf):
        old = json.load(open(jf))
    old.update(res)
    json.dump(old, open(jf, 'w'), indent=0)
    print('wrote', jf)

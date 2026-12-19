#!/usr/bin/env python3
# Stereo premix of Karoryfer "Big Rusty Drums" (CC0) for Pulse 16: one file per hit, close mic(s) + stereo overheads.
# Usage: rusty-premix.py <file list from `git ls-tree -r --name-only HEAD Samples`> <out dir> [piece ...]
import os, re, sys, json, subprocess, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np

BASE = 'https://raw.githubusercontent.com/sfzinstruments/karoryfer.big-rusty-drums/master/'
DL = '/tmp/rustydl'
LIST, OUT = sys.argv[1], sys.argv[2]
SR = 44100
RRMAX = 3
# piece: (folder, [(mic, gain, pan)], max seconds). pan None = the file is stereo (overheads)
P = {
 'kick':  ('kick_24/kick', [('kick', 1.0, 0), ('sn', .15, 0), ('oh', .55, None)], 1.4),
 'snare': ('snare_14/center', [('top', 1.0, 0), ('btm', .35, 0), ('oh', .7, None)], 1.6),
 'rim':   ('snare_14/sidestick', [('top', .8, 0), ('oh', .7, None)], .6),
 'ch':    ('hihat_14/tc', [('cl', .45, -.45), ('oh', .8, None)], .9),
 'oh':    ('hihat_14/open', [('cl', .45, -.45), ('oh', .8, None)], 3.0),
 'ride':  ('ride_22/rd', [('cl', .35, .45), ('oh', .8, None)], 4.0),
 'crash': ('crash_17/cr', [('cl', .3, -.3), ('oh', .85, None)], 4.0),
 'ht':    ('tom_14/center', [('cl', 1.0, -.2), ('oh', .65, None)], 2.2),
 'lt':    ('tom_18/center', [('cl', 1.0, .3), ('oh', .65, None)], 2.8),
}
FILES = [l.strip() for l in open(LIST) if l.strip()]


def layout(folder, mic):
    """[layer][rr] of sample paths for one mic, soft to loud"""
    pre = f'Samples/{folder}/{mic}/'
    t = {}
    for f in FILES:
        if not f.startswith(pre):
            continue
        m = re.search(r'_vl(\d+)_rr(\d+)\.flac$', f)
        if m:
            t.setdefault(int(m.group(1)), {})[int(m.group(2))] = f
    return [[t[v][r] for r in sorted(t[v])[:RRMAX]] for v in sorted(t)]


def fetch(path):
    p = f'{DL}/{path.replace("/", "_")}'
    if not (os.path.exists(p) and os.path.getsize(p) > 0):
        for k in range(4):
            try:
                with urllib.request.urlopen(BASE + urllib.parse.quote(path), timeout=60) as r:
                    open(p, 'wb').write(r.read())
                break
            except Exception as e:
                if k == 3:
                    raise
    return p


def decode(p):
    ch = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip() or 1)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32)
    return a.reshape(-1, ch) if ch > 1 else a


def build(tid):
    folder, mics, maxd = P[tid]
    os.makedirs(DL, exist_ok=True)
    os.makedirs(f'{OUT}/{tid}', exist_ok=True)
    M = [(layout(folder, mic), gain, pan) for mic, gain, pan in mics]
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(fetch, [n for m in M for row in m[0] for n in row]))
    lay = M[0][0]
    table = []
    for li in range(len(lay)):
        row = []
        for ri in range(len(lay[li])):
            sig = []
            for files, gain, pan in M:
                if li < len(files) and ri < len(files[li]):
                    sig.append((decode(fetch(files[li][ri])), gain, pan))
            N = max(len(s) for s, _, _ in sig)
            L = np.zeros(N, np.float32)
            R = np.zeros(N, np.float32)
            for s, gain, pan in sig:
                if s.ndim == 2:
                    L[:len(s)] += s[:, 0] * gain
                    R[:len(s)] += s[:, 1] * gain
                else:
                    a = ((pan or 0) + 1) / 2
                    L[:len(s)] += s * gain * np.cos(a * np.pi / 2)
                    R[:len(s)] += s * gain * np.sin(a * np.pi / 2)
            mono = np.abs(L) + np.abs(R)
            pk = mono.max()
            st = max(0, int(np.argmax(mono > pk * .02)) - int(SR * .002))
            ln = min(N - st, int(maxd * SR))
            L, R = L[st:st + ln].copy(), R[st:st + ln].copy()
            if ln == int(maxd * SR):
                f = min(ln, int(SR * (.6 if maxd > 2 else .08)))
                w = np.linspace(1, 0, f, dtype=np.float32)
                L[-f:] *= w
                R[-f:] *= w
            name = f'{tid}/{li + 1}_{ri + 1}.ogg'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', '160k', f'{OUT}/{name}'],
                           input=np.stack([L, R], 1).astype(np.float32).tobytes(), check=True)
            row.append(name)
        table.append(row)
        print(tid, 'layer', li + 1, len(row), 'hits, peak', round(float(pk), 3), flush=True)
    return tid, table


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    jf = f'{OUT}/kit.json'
    old = json.load(open(jf)) if os.path.exists(jf) else {}
    for t in (sys.argv[3:] or P):
        old.update([build(t)])
        json.dump(old, open(jf, 'w'), indent=0)
    print('wrote', jf)

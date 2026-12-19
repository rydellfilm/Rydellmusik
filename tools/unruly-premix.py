#!/usr/bin/env python3
# Stereo premix of Karoryfer "Unruly Drums" (CC0) for Pulse 16: one file per hit, close mic(s) + overheads, played with sticks.
# Usage: unruly-premix.py <file list from `git ls-tree -r --name-only HEAD Samples`> <out dir> [piece ...]
# Small vintage kit: 20" kick, 14" snare, 13" and 22" snares played as toms with the wires off, 14" hi-hat, 20" ride, 16" crash.
import os, re, sys, json, subprocess, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np

BASE = 'https://raw.githubusercontent.com/sfzinstruments/karoryfer.unruly-drums/master/'
DL = '/tmp/unrulydl'
LIST, OUT = sys.argv[1], sys.argv[2]
SR = 44100
RRMAX = 3
# piece: (folder, articulation, [(mic, gain, pan)], max seconds). pan None = the file is stereo. Close mics carry the drums, overheads low.
P = {
 'kick':  ('k20', 'kick_clean', [('in', 1.0, 0), ('out', .5, 0), ('oh', .15, None)], 1.0),
 'snare': ('s14', 's14_center', [('top', 1.0, 0), ('btm', .25, 0), ('ohl', .2, -.8), ('ohr', .2, .8)], 1.2),
 'rim':   ('s14', 's14_sstick', [('top', .8, 0), ('ohl', .25, -.8), ('ohr', .25, .8)], .5),
 'ch':    ('h14', 'hh_closed_tip', [('cl', .5, -.45), ('ohl', .5, -.8), ('ohr', .5, .8)], .9),
 'oh':    ('h14', 'hh_open_tip', [('cl', .5, -.45), ('ohl', .5, -.8), ('ohr', .5, .8)], 3.0),
 'ride':  ('r20', 'ride_bow', [('cl', .4, .45), ('oh', .8, None)], 4.0),
 'crash': ('c16', 'cr_edge', [('cl', .35, -.3), ('oh', .85, None)], 4.0),
 'ht':    ('s13', 's13_tom_clean', [('top', 1.0, -.2), ('ohl', .2, -.8), ('ohr', .2, .8)], 1.6),
 'lt':    ('s22', 's22_tom_clean', [('top', 1.0, .3), ('ohl', .2, -.8), ('ohr', .2, .8)], 2.0),
}
# Balance between the drums (dB), matched to DRS/Naked relative to the kick (loudest layer, first 250 ms rms).
TRIM = {'kick': 4, 'snare': 1.5, 'rim': 1.5, 'ch': -6, 'oh': 3, 'ride': 0, 'crash': 1, 'ht': -1.5, 'lt': 11}
# Tone matched band by band to the DRS and Naked kits (first measurement 19 Dec): kick 10-20 dB too much 250 Hz-5 kHz (small 20" drum + bleed),
# snare 4 dB hot at 1.5-3 kHz, open hat with low-end wash, crash dull on top, 13" tom one boomy tone with little stick.
EQ = {
 'kick':  'lowpass=f=6500,equalizer=f=60:t=q:w=1:g=5,equalizer=f=400:t=q:w=1.2:g=-7,equalizer=f=1500:t=q:w=1:g=-7,equalizer=f=3800:t=q:w=1.5:g=2',
 'snare': 'equalizer=f=200:t=q:w=1.4:g=2,equalizer=f=2200:t=q:w=1:g=-4',
 'rim':   'equalizer=f=2200:t=q:w=1:g=-3',
 'oh':    'highpass=f=300:p=2,highshelf=f=9000:g=2',
 'ride':  'highpass=f=250:p=2',
 'crash': 'highpass=f=250:p=2,equalizer=f=1000:t=q:w=1:g=-3,highshelf=f=8000:g=6',
 'ht':    'equalizer=f=4000:t=q:w=1:g=4',
 'lt':    'equalizer=f=70:t=q:w=1:g=3,equalizer=f=4000:t=q:w=1:g=2',
}
FILES = [l.strip() for l in open(LIST) if l.strip()]


def layout(folder, art, mic):
    """[layer][rr] of sample paths for one mic, soft to loud"""
    rx = re.compile(rf'^Samples/{folder}/{mic}/rr\d+/{re.escape(art)}_vl(\d+)_rr(\d+)\.flac$')
    t = {}
    for f in FILES:
        m = rx.match(f)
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
    folder, art, mics, maxd, *af = P[tid]
    os.makedirs(DL, exist_ok=True)
    os.makedirs(f'{OUT}/{tid}', exist_ok=True)
    M = [(layout(folder, art, mic), gain, pan) for mic, gain, pan in mics]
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
            tg = 10 ** (TRIM.get(tid, 0) / 20)
            L, R = L * tg, R * tg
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
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', ','.join([*af, EQ.get(tid, 'anull'), 'volume=-4dB']), '-c:a', 'libopus', '-b:a', '160k', f'{OUT}/{name}'],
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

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
# Close mics carry the drums; the overheads (which hold the whole kit ringing: cymbal wash, snare buzz) are kept low on drums
# and only carry the hi-hat and cymbals. Dary, 19 Dec: with overheads up on every drum the kit sounded "huller om buller".
# piece: (folder, [(mic, gain, pan)], max seconds). pan None = the file is stereo (overheads)
# The rusty 14" hi-hat rings at a fixed 3.58 kHz (17-24 dB above its own noise) on every hit: played as 8ths it became a constant whistle.
RING = 'equalizer=f=3580:t=q:w=5:g=-15,equalizer=f=7160:t=q:w=5:g=-6'
P = {
 'kick':  ('kick_24/kick', [('kick', 1.0, 0), ('oh', .2, None)], 1.2),
 'snare': ('snare_14/center', [('top', 1.0, 0), ('btm', .25, 0), ('oh', .3, None)], 1.3),
 'rim':   ('snare_14/sidestick', [('top', .8, 0), ('oh', .3, None)], .5),
 'ch':    ('hihat_14/tc', [('cl', .45, -.45), ('oh', .8, None)], .9, RING),
 'oh':    ('hihat_14/open', [('cl', .45, -.45), ('oh', .8, None)], 3.0, RING),
 'ride':  ('ride_22/rd', [('cl', .35, .45), ('oh', .8, None)], 4.0),
 'crash': ('crash_17/cr', [('cl', .3, -.3), ('oh', .6, None)], 2.8),
 'ht':    ('tom_14/center', [('cl', 1.0, -.2), ('oh', .25, None)], 1.8),
 'lt':    ('tom_18/center', [('cl', 1.0, .3), ('oh', .25, None)], 2.2),
}
# Balance between the drums (dB), matched to the DRS and Naked kits measured on their loudest layers (first 250 ms, rms, relative to the kick).
# Raw Big Rusty had the snare ~7 dB under the kick and the hi-hat/ride 4 dB hot: in a song the snare vanished under the band while the hats and ride
# stuck out (Dary, 19 Dec: "låter fortfarande skit" in a song).
TRIM = {'kick': -5, 'snare': 8, 'rim': 4, 'ch': -2.5, 'oh': 2.5, 'ride': -4, 'crash': -3, 'ht': 6.5, 'lt': 3}
# Tone (ffmpeg EQ after the mic mix), matched band by band to the DRS and Naked kits (Dary, 19 Dec: still "skit" in a song).
# Raw Big Rusty: kick ~8 dB short of low end with cymbal/snare bleed in its mids, snare thin (little 200 Hz body) and honky at 1.5-5 kHz,
# hi-hat clangy in the low mids and dull on top, toms full of cymbal bleed above 600 Hz.
EQ = {
 'kick':  'lowpass=f=7000,equalizer=f=60:t=q:w=1:g=10,equalizer=f=120:t=q:w=1:g=3,equalizer=f=420:t=q:w=1.2:g=-7,equalizer=f=1800:t=q:w=1:g=-6,equalizer=f=4000:t=q:w=1.5:g=3',
 'snare': 'equalizer=f=200:t=q:w=1.4:g=7,equalizer=f=480:t=q:w=1.4:g=-3,equalizer=f=2600:t=q:w=0.9:g=-6,equalizer=f=6500:t=q:w=1:g=2',
 'rim':   'equalizer=f=2600:t=q:w=0.9:g=-4',
 'ch':    'highpass=f=350:p=2,equalizer=f=900:t=q:w=1:g=-5,highshelf=f=8000:g=6',
 'oh':    'highpass=f=300:p=2,equalizer=f=900:t=q:w=1:g=-4,highshelf=f=8000:g=5',
 'ride':  'highpass=f=250:p=2,equalizer=f=900:t=q:w=1:g=-3,highshelf=f=9000:g=3',
 'crash': 'highpass=f=250:p=2,equalizer=f=900:t=q:w=1:g=-2,highshelf=f=9000:g=2',
 'ht':    'equalizer=f=900:t=q:w=1:g=-6,equalizer=f=3000:t=q:w=1:g=-6,lowpass=f=9000',
 'lt':    'equalizer=f=900:t=q:w=1:g=-6,equalizer=f=3000:t=q:w=1:g=-6,lowpass=f=9000',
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
    folder, mics, maxd, *af = P[tid]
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
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', ','.join([*af, EQ[tid], 'volume=-4dB']), '-c:a', 'libopus', '-b:a', '160k', f'{OUT}/{name}'],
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

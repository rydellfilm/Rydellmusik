#!/usr/bin/env python3
# Stereo premix of Wilkinson Audio "Naked Drums" (CC BY 4.0, SFZ port by kinwie) for Pulse 16.
# One file per hit: close mic(s) + overheads + close room + far rooms. Usage: naked.py <out dir> [piece ...]
import os, re, sys, json, subprocess, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np

BASE = 'https://raw.githubusercontent.com/sfzinstruments/WilkinsonAudio.NakedDrums/master/Wilkinson%20Audio/Naked%20Drums/'
DL = '/tmp/nakeddl'
OUT = sys.argv[1]
SR = 44100
RRMAX = 4
WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
# piece: key, [(group file, gain, pan)], max seconds   (pan None = the file is stereo)
ROOMS = lambda p: [(p + '_oh', .7, None), (p + '_cr', .45, None), (p + '_fr', .3, None)]
P = {
 'kick':  ('KEY_KICK', [('kick_in', 1.0, 0), ('kick_sub', .5, 0)] + ROOMS('kick'), 1.2),
 'snare': ('KEY_SNR1', [('snare_top1', 1.0, 0), ('snare_bot', .4, 0)] + ROOMS('snare'), 1.6),
 'ch':    ('KEY_HH_CLS', [('hats_ch', .35, -.45)] + ROOMS('hats'), .9),
 'oh':    ('KEY_HH_OPN', [('hats_ch', .35, -.45)] + ROOMS('hats'), 3.0),
 'ride':  ('KEY_RD_BOW', [('ride_ch', .3, .45)] + ROOMS('ride'), 4.0),
 'crash': ('KEY_CRS1_EDG', ROOMS('crash1'), 4.0),
 'ht':    ('KEY_TOM1', [('tom1_di', 1.0, -.25)] + ROOMS('tom1'), 2.2),
 'lt':    ('KEY_TOM5', [('tom5_di', 1.0, .35)] + ROOMS('tom5'), 2.8),
}


def get(path):
    url = BASE + urllib.parse.quote(path)
    for k in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except Exception as e:
            err = e
    raise err


def text(path):
    return get('Data/' + path).decode()


def defs(t):
    return dict(re.findall(r'#define\s+(\$\w+)\s+(\S+)', t))


def files_for(group, key):
    """sample names [layer][rr] for the first <group> in group file whose key matches"""
    t = text('group/' + group + '.txt')
    for blk in t.split('<group>')[1:]:
        if f'key=${key}' not in blk.split('\n')[1] and not re.search(rf'key=\${key}\b', blk):
            continue
        fi = re.search(r'file/(\w+)\.txt', blk).group(1)
        rv = int(re.search(r'region/v(\d)\.txt', blk).group(1))
        d = defs(text(f'file/{fi}.txt'))
        out = []
        for li in range(rv):
            row = []
            for ri in range(min(RRMAX, 10)):
                code = d.get('$CODE_%02d' % (ri * rv + li + 1))
                if not code:
                    continue
                row.append(f"{d['$MIC']}_{d['$ART']}_{d['$VEL%d' % (li + 1)]}_{WORDS[ri]}-{code}.flac")
            out.append(row)
        return out
    raise KeyError(group + ' ' + key)


def fetch(name):
    p = f'{DL}/{name}'
    if not (os.path.exists(p) and os.path.getsize(p) > 0):
        data = get('Samples/' + name)
        open(p, 'wb').write(data)
    return p


def decode(p):
    ch = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip() or 1)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32)
    return a.reshape(-1, ch) if ch > 1 else a


def build(tid):
    key, mics, maxd = P[tid]
    os.makedirs(DL, exist_ok=True)
    os.makedirs(f'{OUT}/{tid}', exist_ok=True)
    M = [(files_for(g, key), g, gain, pan) for g, gain, pan in mics]
    names = [n for m in M for row in m[0] for n in row]
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(fetch, names))
    lay = M[0][0]
    table = []
    for li in range(len(lay)):
        row = []
        for ri in range(len(lay[li])):
            sig = []
            for files, g, gain, pan in M:
                if li >= len(files) or ri >= len(files[li]):
                    continue
                sig.append((decode(f'{DL}/{files[li][ri]}'), gain, pan))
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
    for t in (sys.argv[2:] or P):
        old.update([build(t)])
        json.dump(old, open(jf, 'w'), indent=0)
    print('wrote', jf)

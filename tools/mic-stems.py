#!/usr/bin/env python3
# The drum kits' own microphones as separate files, for the Mics faders (Dary, 27 Dec: "borde också gå att ställa in hur trummorna är uppmickade").
# Every hit of a kit becomes three files that start at the same sample as the ready mix the app plays by default: close mics, overheads and room.
# They are the same recordings with the same levels, panning and EQ as the kit's premix script, so close + overheads + room at 100 % = the ready mix
# (checked here for every hit: the "null" column). Big Rusty and Unruly have no room mics; the Rock studio kit's bus compressor is baked into each mic
# as the gain it gave the whole mix.
# Usage: mic-stems.py <kit: drs|drsst|naked|rusty|unruly|virt> [piece ...]   writes public/samples/mics/<kit>/ and src/drummics.json
#   rusty, unruly: LIST=<file list from `git ls-tree -r --name-only HEAD`>
import os, sys, json, subprocess, importlib.util, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIT, ONLY = sys.argv[1], sys.argv[2:]
OUT = f'{ROOT}/public/samples/mics/{KIT}'
RATE = {'close': 80, 'oh': 112, 'room': 80}


def script(name, *argv):
    sys.argv = [name, *argv]
    sp = importlib.util.spec_from_file_location(name.replace('-', '_'), f'{ROOT}/tools/{name}.py')
    m = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(m)
    return m


def stereo(s, g, pan):
    if s.ndim == 2:
        return s * g
    a = ((pan or 0) + 1) / 2 * np.pi / 2
    return np.stack([s * g * np.cos(a), s * g * np.sin(a)], 1)


def add(L):
    if not L:
        return None
    y = np.zeros((max(len(x) for x in L), 2), np.float32)
    for x in L:
        y[:len(x)] += x
    return y


def cut(st, sr, maxd, pre=1.0):
    """the premix scripts' own trimming, found on the sum and applied to every mic"""
    N = max(len(x) for x in st.values())
    st = {k: np.pad(x, ((0, N - len(x)), (0, 0))) for k, x in st.items()}
    mono = np.abs(sum(st.values())).sum(1)
    a = max(0, int(np.argmax(mono > mono.max() * .02)) - int(sr * .002))
    ln = min(N - a, int(maxd * sr))
    f = min(ln, int(sr * (.6 if maxd > 2 else .08)))
    for k in st:
        st[k] = st[k][a:a + ln].copy() * pre
        if ln == int(maxd * sr):
            st[k][-f:] *= np.linspace(1, 0, f, dtype=np.float32)[:, None]
    return st


def ff(y, sr, path, rate, af=None):
    mono = np.array_equal(y[:, 0], y[:, 1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', *(['-af', af] if af else []), *(['-ac', '1'] if mono else []),
                    '-c:a', 'libopus', '-b:a', f'{rate * (.7 if mono else 1):.0f}k', path], input=y.astype(np.float32).tobytes(), check=True)


def read(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


# each source: pieces(), hits(tid) -> [layer][take] of a function that gives ({mic: stereo}, rate, ffmpeg filter)
def src_drs():
    m = script('drs-premix', '/tmp/mic/x')
    def hits(tid):
        folder, close, maxd = m.P[tid]
        os.makedirs(f'{m.DL}/{folder}', exist_ok=True)
        lay = m.layers(folder)
        M = [*close, *m.ROOM]
        with cf.ThreadPoolExecutor(16) as ex:
            list(ex.map(lambda j: m.fetch(*j), [(f'{m.BASE}Samples/{folder}/{n}-{folder}-{c}.flac', f'{m.DL}/{folder}/{n}-{c}.flac') for h in lay for n in h for c, _, _ in M]))
        def one(n):
            g = {'close': [], 'oh': [], 'room': []}
            for mic, gain, pan in M:
                g['oh' if mic in m.OH else 'room' if mic in m.AMB else 'close'].append(stereo(m.decode(f'{m.DL}/{folder}/{n}-{mic}.flac'), gain, pan))
            return cut({k: add(v) for k, v in g.items() if v}, m.SR, maxd), m.SR, None
        return [[(lambda n=n: one(n)) for n in h] for h in lay]
    return list(m.P), hits, 'drs'


def src_naked():
    m = script('naked-premix', '/tmp/mic/x')
    def hits(tid):
        key, mics, maxd = m.P[tid]
        os.makedirs(m.DL, exist_ok=True)
        M = [(m.files_for(g, key), g, gain, pan) for g, gain, pan in mics]
        with cf.ThreadPoolExecutor(16) as ex:
            list(ex.map(m.fetch, [n for x in M for row in x[0] for n in row]))
        def one(li, ri):
            g = {'close': [], 'oh': [], 'room': []}
            for files, name, gain, pan in M:
                if li < len(files) and ri < len(files[li]):
                    g['oh' if name.endswith('_oh') else 'room' if name[-3:] in ('_cr', '_fr') else 'close'].append(stereo(m.decode(f'{m.DL}/{files[li][ri]}'), gain, pan))
            return cut({k: add(v) for k, v in g.items() if v}, m.SR, maxd), m.SR, None
        return [[(lambda a=li, b=ri: one(a, b)) for ri in range(len(r))] for li, r in enumerate(M[0][0])]
    return list(m.P), hits, 'naked'


def src_karo(name):
    m = script(name + '-premix', os.environ['LIST'], '/tmp/mic/x')
    def hits(tid):
        if name == 'rusty':
            folder, mics, maxd, *af = m.P[tid]
            lay = lambda mic: m.layout(folder, mic)
        else:
            folder, art, mics, maxd, *af = m.P[tid]
            lay = lambda mic: m.layout(folder, art, mic)
        os.makedirs(m.DL, exist_ok=True)
        M = [(lay(mic), mic, gain, pan) for mic, gain, pan in mics]
        with cf.ThreadPoolExecutor(16) as ex:
            list(ex.map(m.fetch, [n for x in M for row in x[0] for n in row]))
        flt = ','.join([*af, m.EQ.get(tid, 'anull'), 'volume=-4dB'])
        def one(li, ri):
            g = {'close': [], 'oh': []}
            for files, mic, gain, pan in M:
                if li < len(files) and ri < len(files[li]):
                    g['oh' if mic.startswith('oh') else 'close'].append(stereo(m.decode(m.fetch(files[li][ri])), gain, pan))
            return cut({k: add(v) for k, v in g.items() if v}, m.SR, maxd, 10 ** (m.TRIM.get(tid, 0) / 20)), m.SR, flt
        return [[(lambda a=li, b=ri: one(a, b)) for ri in range(len(r))] for li, r in enumerate(M[0][0])]
    return list(m.P), hits, name


def src_drsst():
    # its script builds the whole kit when it is loaded: take only the part above that
    dl = os.environ.get('DRSDIR', '/tmp/mic/DRSKit')
    code = open(f'{ROOT}/tools/drs-studio-premix.py').read()
    pieces = eval(code[code.index('P = {') + 4:code.index('db = lambda')])
    base = 'https://raw.githubusercontent.com/sfzinstruments/DrumGizmo.DRSKit/master/DrumGizmo/DRSKit/'
    d = script('drs-premix', '/tmp/mic/x')
    MICS = ['Kdrum_back', 'Kdrum_front', 'Snare_top', 'Snare_bottom', 'Hihat', 'Tom1', 'Tom2', 'Tom3', 'Ride', 'OHL', 'OHR', 'AmbL', 'AmbR']
    jobs = []
    for tid, (folder, _) in pieces.items():
        os.makedirs(f'{dl}/Samples/{folder}', exist_ok=True)
        os.makedirs(f'{dl}/Data/region', exist_ok=True)
        d.fetch(f'{base}Data/region/{folder}.txt', f'{dl}/Data/region/{folder}.txt')
        jobs += [(f'{base}Samples/{folder}/{n}-{folder}-{c}.flac', f'{dl}/Samples/{folder}/{n}-{folder}-{c}.flac') for h in d.layers(folder) for n in h for c in MICS]
    with cf.ThreadPoolExecutor(24) as ex:
        list(ex.map(lambda j: d.fetch(*j), jobs))
    sys.argv = ['x', dl, '/tmp/mic/x']
    E = {}
    exec(compile(code[:code.index('os.makedirs(OUT')], 'drs-studio-premix', 'exec'), E)
    SR, C, pan, db, HS = E['SR'], E['C'], E['pan'], E['db'], E['HS']
    run = lambda c, x: C[c](x.astype(np.float32), SR)
    hpf = lambda y: E['Pedalboard']([E['HighpassFilter'](42), E['HighpassFilter'](42)])(y.astype(np.float32), SR)

    def one(folder, n, maxd):
        s = E['load'](folder, n)
        kb, kf = s['Kdrum_back'], s['Kdrum_front']
        if np.dot(kb, kf) < 0: kf = -kf
        st, sb = s['Snare_top'], s['Snare_bottom']
        if np.dot(st, sb) < 0: sb = -sb
        tp = [(-.25, 'Tom1'), (.15, 'Tom2'), (.5, 'Tom3')]
        g = {'close': (pan(run('kick', kb + .7 * kf), 0) + pan(run('snare', st + .45 * sb), 0) + pan(run('hat', s['Hihat']), .45 * HS) * db(-9)
                       + sum(pan(run('tom', s[t] * .6), p * (-HS)) for p, t in tp) * db(-2) + pan(run('ride', s['Ride']), -.45 * HS) * db(-10)),
             'oh': np.stack([run('oh', s['OHL']), run('oh', s['OHR'])], 1) * db(-3),
             'room': np.stack([run('amb', s['AmbL']), run('amb', s['AmbR'])], 1) * db(-8)}
        out, g = E['mix'](s), {k: hpf(v) for k, v in g.items()}
        # what the bus compressor did, sample by sample and per side: the mix after it divided by the mix before it
        dry = sum(g.values())
        k = np.where(np.abs(dry) > 1e-4, np.divide(out, dry, out=np.ones_like(out), where=np.abs(dry) > 1e-4), np.nan)
        for c in range(2):
            ok = ~np.isnan(k[:, c])
            k[:, c] = np.interp(np.arange(len(k)), np.flatnonzero(ok), k[ok, c]) if ok.any() else 1.26
        k = np.clip(k, .1, 1.5)
        return cut({m: v * k for m, v in g.items()}, SR, maxd, .5), SR, None

    def hits(tid):
        folder, maxd = pieces[tid]
        return [[(lambda n=n: one(folder, n, maxd)) for n in h] for h in E['layers'](folder)]
    return list(pieces), hits, 'drsst'


def src_virt():
    # Studio drums (Virtuosity, CC0) already plays its close mics and overheads from the source: only the room microphone is added
    base = 'https://raw.githubusercontent.com/sfzinstruments/virtuosity_drums/master/'
    names = set(l.strip() for l in open(os.environ['LIST']))
    kit = json.load(open(f'{ROOT}/src/drumkit.json'))
    m = script('drs-premix', '/tmp/mic/x')
    m.SR = 48000
    room = lambda p: p.replace('Samples/kickmic/kick/kickmic_', 'Samples/room/kick/room_').replace('Samples/snaremic/snare/snaremic_', 'Samples/room/snare/room_').replace('Samples/oh/', 'Samples/room/').replace('/oh_', '/room_')
    def hits(tid):
        lay = kit[tid][0]
        for l in lay:
            for p in l:
                assert room(p) in names, room(p)
        os.makedirs('/tmp/mic/virt', exist_ok=True)
        def dec(p):
            q = '/tmp/mic/virt/' + p.replace('/', '_')
            m.fetch(base + urllib.parse.quote(p), q)
            return read(q)
        def one(p):
            y = dec(room(p))
            maxd = 4.0
            y = y[:int(maxd * 48000)].copy()
            if len(y) == int(maxd * 48000): y[-48000:] *= np.linspace(1, 0, 48000, dtype=np.float32)[:, None]
            return {'room': y}, 48000, None
        return [[(lambda p=p: one(p)) for p in l] for l in lay]
    return [t for t in ('kick', 'snare', 'ch', 'oh', 'lt', 'ht', 'rim', 'ride', 'crash') if t in kit], hits, None


pieces, hits, premix = {'drs': src_drs, 'drsst': src_drsst, 'naked': src_naked, 'rusty': lambda: src_karo('rusty'), 'unruly': lambda: src_karo('unruly'), 'virt': src_virt}[KIT]()
JF = f'{ROOT}/src/drummics.json'
cov, nulls = [], []
for tid in ONLY or pieces:
    H = hits(tid)
    def job(a):
        li, ri, f = a
        st, sr, af = f()
        for mic, y in st.items():
            os.makedirs(f'{OUT}/{mic}/{tid}', exist_ok=True)
            ff(y, sr, f'{OUT}/{mic}/{tid}/{li + 1}_{ri + 1}.ogg', RATE[mic], af)
        d = {mic: read(f'{OUT}/{mic}/{tid}/{li + 1}_{ri + 1}.ogg') for mic in st}
        null = None
        if premix:
            p = read(f'{ROOT}/public/samples/{premix}/{tid}/{li + 1}_{ri + 1}.ogg')
            n = min(len(p), *(len(x) for x in d.values()))
            e = sum(x[:n] for x in d.values()) - p[:n]
            null = 10 * np.log10((e ** 2).sum() / ((p[:n] ** 2).sum() + 1e-12) + 1e-9)
            lv = 10 * np.log10((sum(x[:n] for x in d.values()) ** 2).sum() / ((p[:n] ** 2).sum() + 1e-12) + 1e-9)
            null = (null, lv)
        return li, ri, d, null
    with cf.ThreadPoolExecutor(4) as ex:
        R = list(ex.map(job, [(li, ri, f) for li, r in enumerate(H) for ri, f in enumerate(r)]))
    if premix:
        nulls = [r[3][0] for r in R]; lv = [r[3][1] for r in R]
        print(tid, len(R), 'hits, null dB: median %.1f worst %.1f, level %.2f..%.2f' % (np.median(nulls), max(nulls), min(lv), max(lv)), flush=True)
    else:
        print(tid, len(R), 'hits', flush=True)
    if tid in ('kick', 'snare', 'ch') and premix:  # how loud each mic is, and how alike: keeps a mic setup as loud as the ready mix
        d = R[-1][2]
        n = 19200
        g = [np.pad(d[m][:n], ((0, max(0, n - len(d[m]))), (0, 0))).ravel() if m in d else np.zeros(2 * n) for m in ('close', 'oh', 'room')]
        c = np.array([[float(np.dot(a, b)) for b in g] for a in g])
        cov.append(c / c.sum())
import fcntl; LK = open('/tmp/mic-stems.lock', 'w'); fcntl.flock(LK, fcntl.LOCK_EX)  # several kits can be built at once
J = json.load(open(JF)) if os.path.exists(JF) else {}
if cov:
    c = np.mean(cov, 0)
    J[KIT] = {'mics': [m for m in ('close', 'oh', 'room') if os.path.isdir(f'{OUT}/{m}')], 'cov': [round(float(c[i][j]), 4) for i, j in ((0, 0), (1, 1), (2, 2), (0, 1), (0, 2), (1, 2))]}
elif not premix:
    J[KIT] = {'mics': ['room']}
for k in J:  # drums without a mic of their own (a crash is only in the overheads)
    d = f'{ROOT}/public/samples/mics/{k}/'
    every = {t for m in J[k]['mics'] for t in os.listdir(d + m)}
    J[k]['no'] = [f'{m}/{t}' for m in J[k]['mics'] for t in sorted(every - set(os.listdir(d + m)))]
json.dump(J, open(JF, 'w'), separators=(',', ':'))
print(KIT, J[KIT], subprocess.run(['du', '-sh', OUT], capture_output=True, text=True).stdout.split()[0])

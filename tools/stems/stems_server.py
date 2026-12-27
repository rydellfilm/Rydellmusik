"""Pulse 16 stem separation helper: splits a song into vocals, drums, bass and other with Demucs.

Runs locally (Windows now, Linux later) on http://127.0.0.1:5199. The app sends a 16-bit WAV;
the Vite dev server forwards /stems-api/* here. Nothing leaves the computer: the only download is
the Demucs model itself, the first time.

  POST /separate[?stems=6|hq]  body = WAV  -> {"job": id}  (stems=6: htdemucs_6s, guitar + piano too;
                            stems=hq: BS-RoFormer SW, 6 tracks with the least leakage, slow; needs the "cleanest" install;
                            stems=all: every instrument the song has on a track of its own, see mega_sep.py; same install. The
                            job then has "stems" (vocals, drums, bass ..., added up) and "tracks" [{k, name, g, db, plays}])
  POST /instrument?kind=bass|guitar|piano|keys|voice|other  body = 4-channel WAV (track L/R, rest of the band L/R)
                            -> job; result: inst.wav + "result" {zones, report}: a multi-sampled instrument
  POST /drumkit[?split=1]   body = 4-channel WAV (drum track L/R, rest of the band L/R) -> job; result: one WAV per
                            drum (kick.wav, snare.wav, ...) + "result" {drum: {zones, info}}
  GET  /job/<id>            -> {"state": "queued|running|done|error", "progress": 0..1, "stems": [...], "error": "..."}
  GET  /job/<id>/<stem or track>.wav -> the sound as 16-bit WAV (.flac instead of .wav: the same, smaller, for a track of ?stems=all)
  GET  /job/<id>/heard      -> {track: {name, sure, or: [...]}}: is each track of ?stems=all what the split called it (instrument_id.py)
  POST /taught?job=&k=&name= -> remember that this track is that instrument (no name: forget it), for the next songs too
  GET  /health              -> {"ok": true, "model": "htdemucs"}
  GET  /rec/devices         -> the computer's own inputs (Stereo Mix, mics, interfaces), no browser permission needed
  POST /rec/start?dev=N     -> start recording input N natively
  GET  /rec/level           -> {"peak": 0..1} since the last call
  POST /rec/stop            -> the take as 16-bit WAV

STEMS_FAKE=1 skips Demucs and splits by frequency (only to test the app without the model).
"""
import hashlib, io, json, os, re, sys, threading, time, uuid, wave, tempfile, shutil, traceback
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import numpy as np

PORT = int(os.environ.get('STEMS_PORT', '5199'))
MODEL_NAME = os.environ.get('STEMS_MODEL', 'htdemucs')
FAKE = os.environ.get('STEMS_FAKE') == '1'
WORK = os.path.join(tempfile.gettempdir(), 'pulse16-stems')
os.makedirs(WORK, exist_ok=True)
# finished splits are kept by the sound's own fingerprint, so the same song is never split twice, and a split that the
# page stopped (Stop listening, reload) keeps running here and is picked up again (Dary, Dec 20). Newest KEEP songs stay.
CACHE = os.environ.get('STEMS_CACHE', os.path.join(os.path.expanduser('~'), 'pulse16-stems-cache'))
KEEP = int(os.environ.get('STEMS_KEEP', '8'))
os.makedirs(CACHE, exist_ok=True)


def job_dir(job):
    return os.path.join(CACHE if job.startswith('h') else WORK, job)


def cache_trim():
    try:
        ds = [os.path.join(CACHE, d) for d in os.listdir(CACHE) if d.startswith('h')]
        ds.sort(key=os.path.getmtime)
        for d in ds[:-KEEP] if len(ds) > KEEP else []:
            if os.path.basename(d) not in JOBS or JOBS[os.path.basename(d)].get('state') in ('done', 'error'):
                JOBS.pop(os.path.basename(d), None); shutil.rmtree(d, ignore_errors=True)
    except Exception:
        traceback.print_exc()


def sound_file(path, small=True):
    """path without its ending -> the file there is. A split into every instrument is kept as .flac only: the same sound in a seventh of the space (Dary, Dec 27)."""
    return next((path + e for e in (('.flac', '.wav') if small else ('.wav', '.flac')) if os.path.isfile(path + e)), None)


def cached_job(job):
    """A finished split on disk from an earlier run (the helper restarts with the app)."""
    try:
        with open(os.path.join(CACHE, job, 'done.json')) as f:
            d = json.load(f)
        st, tr = d['stems'], d.get('tracks')
        if all(sound_file(os.path.join(CACHE, job, k)) for k in st + [t['k'] for t in tr or []]):
            os.utime(os.path.join(CACHE, job), None)
            return {'state': 'done', 'progress': 1, 'stems': st, **({'tracks': tr} if tr else {}), 't': time.time()}
    except Exception:
        pass
    return None
JOBS = {}
LOCK2 = threading.Lock()
LOCK = threading.Lock()  # one separation at a time: Demucs uses all CPU cores
_model = None
HOME = os.path.expanduser('~')
HQ_DIR = os.environ.get('STEMS_HQ_DIR', os.path.join(HOME, 'pulse16-stems-hq'))
HQ_PY = os.environ.get('STEMS_HQ_PY', os.path.join(HQ_DIR, 'Scripts', 'python.exe') if os.name == 'nt' else os.path.join(HQ_DIR, 'bin', 'python'))
HQ_MODELS = os.path.join(HQ_DIR, 'models')
HQ_SEP = 'BS-Roformer-SW.ckpt'                      # 6 tracks: vocals, drums, bass, guitar, piano, other
HQ_DRUMS = 'MDX23C-DrumSep-aufr33-jarredou.ckpt'    # kick, snare, toms, hh, ride, crash
MEGA_URL = 'https://github.com/ZFTurbo/Music-Source-Separation-Training/releases/download/v1.0.21/'
MEGA = {'mvsep_mega_model_bs_roformer_53_stems_v1.ckpt': 'c62820893bbf86d4e734f966bd142d9157cfc8bb8e79e9d8f9ea553f3ff3519f',   # 1.4 GB, MIT
        'mvsep_mega_model_bs_roformer_53_stems.yaml': '7e198062a251587088adb91215a4f44ab59e67bd62fcc805cf54d6e7dfc51103'}
# every track of the full split belongs to one of the six stems the rest of the app works with
GROUP = {'lead vocals': 'vocals', 'backing vocals': 'vocals', 'kick': 'drums', 'snare': 'drums', 'toms': 'drums', 'hi-hat': 'drums', 'percussion': 'drums',
         'cymbals': 'drums', 'bass': 'bass', 'electric guitar': 'guitar', 'acoustic guitar': 'guitar', 'piano': 'piano'}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def hq_ok():
    return os.path.isfile(HQ_PY)


def hq_run(model, wav_in, out_dir, prog=None, lo=0.0, hi=1.0):
    """Runs audio-separator (its own venv, so it can never break Demucs or the voice tools) and returns
    {stem name: path}. Progress comes from its tqdm bar on stderr."""
    import subprocess, re
    os.makedirs(out_dir, exist_ok=True)
    code = 'import sys; from audio_separator.utils.cli import main; sys.argv[0] = "audio-separator"; sys.exit(main())'
    cmd = [HQ_PY, '-c', code, wav_in, '-m', model, '--model_file_dir', HQ_MODELS, '--output_dir', out_dir, '--output_format', 'WAV']
    env = dict(os.environ)
    env['PYTHONUNBUFFERED'] = '1'  # else the progress bar arrives only at the end through the pipe (no % or time left while it runs)
    ff = os.path.join(HQ_DIR, 'ffbin')  # the installer puts an ffmpeg there (audio-separator writes WAV through it)
    if os.path.isdir(ff):
        env['PATH'] = ff + os.pathsep + env.get('PATH', '')
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0) | getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0))
    buf, tail = b'', []
    while True:
        ch = os.read(p.stdout.fileno(), 4096)  # whatever has arrived: read(256) waited for 256 bytes, so the % only came at the end
        if not ch:
            break
        buf += ch
        parts = re.split(rb'[\r\n]', buf)
        buf = parts[-1]
        for line in parts[:-1]:
            t = line.decode('utf-8', 'replace')
            if t.strip():
                tail = (tail + [t])[-15:]
            m = re.search(r'(\d+)%\|', t)
            if m and prog and 'iB' not in t:  # the separation bar, not the model download
                prog(lo + (hi - lo) * int(m.group(1)) / 100 * 0.99)
    if p.wait() != 0:
        raise RuntimeError('The cleanest separation failed: ' + ' | '.join(tail[-4:]))
    out = {}
    for f in os.listdir(out_dir):
        m = re.search(r'_\(([^)]+)\)_[^()]*\.wav$', f, re.I)
        if m:
            out[m.group(1).lower()] = os.path.join(out_dir, f)
    return out


def mega_get(prog):
    """Fetches the 53-instrument model the first time (checked by its fingerprint) and returns the paths of model and settings."""
    import urllib.request
    os.makedirs(HQ_MODELS, exist_ok=True)
    out = []
    for name, sha in MEGA.items():
        path = os.path.join(HQ_MODELS, name)
        if not os.path.isfile(path):
            tmp, h = path + '.part', hashlib.sha256()
            with urllib.request.urlopen(MEGA_URL + name, timeout=60) as r, open(tmp, 'wb') as f:
                size, got = int(r.headers.get('Content-Length') or 0), 0
                while True:
                    b = r.read(1 << 20)
                    if not b:
                        break
                    f.write(b); h.update(b); got += len(b)
                    if size > 1e6:
                        prog(got / size)
            if h.hexdigest() != sha:
                os.remove(tmp)
                raise RuntimeError('The separation model did not arrive whole. Try again.')
            os.replace(tmp, path)
        out.append(path)
    return out


def mega_run(wav_in, out_dir, prog):
    """Every instrument on a track of its own (mega_sep.py, in the "cleanest" install). Returns its list of tracks."""
    import subprocess
    have = all(os.path.isfile(os.path.join(HQ_MODELS, n)) for n in MEGA)
    lo = 0.0 if have else 0.1
    ckpt, conf = mega_get(lambda v: prog(v * 0.1))
    cmd = [HQ_PY, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mega_sep.py'), wav_in, ckpt, conf, out_dir, '--threads', str(WORKERS)]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env={**os.environ, 'PYTHONUNBUFFERED': '1'}, text=True, encoding='utf-8', errors='replace',
                         creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0) | getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0))
    tail = []
    for line in p.stdout:
        if line.startswith('progress '):
            prog(lo + (0.98 - lo) * float(line.split()[1]))
        elif line.strip():
            tail = (tail + [line.strip()])[-4:]
    if p.wait() != 0:
        raise RuntimeError('The full separation failed: ' + ' | '.join(tail))
    with open(os.path.join(out_dir, 'tracks.json'), encoding='utf-8') as f:
        return json.load(f)


TAUGHT = os.path.join(CACHE, 'taught.json')
EAR = threading.Lock()


def ear(job, tracks):
    """{track: fingerprints}, worked out once for each split and kept with it. Singing, drums and bass have the right name already."""
    import instrument_id as iid
    file = os.path.join(job_dir(job), 'heard.npz'); own = [t['k'] for t in tracks if t.get('g') not in ('vocals', 'drums', 'bass')]
    with EAR:
        try:
            with np.load(file) as z:
                got = {k: z[k] for k in z.files}
            if set(got) == set(own) or not all(os.path.isfile(os.path.join(job_dir(job), k + '.wav')) for k in own):
                return got
        except (OSError, ValueError):
            pass
        got = {k: iid.listen(*read_wav_file(os.path.join(job_dir(job), k + '.wav'))) for k in own}
        np.savez(file, **{k: v.astype('float16') for k, v in got.items()})
        return got


def read_wav_file(path):
    with open(path, 'rb') as f:
        return read_wav_any(f.read())


def read_wav_any(data):
    """16-bit, 24-bit, 32-bit int or 32-bit float WAV with any number of channels -> (ch, N) float32, sr."""
    import struct
    if data[:4] != b'RIFF' or data[8:12] != b'WAVE':
        raise ValueError('Send a WAV file')
    i, fmt, raw = 12, None, None
    while i + 8 <= len(data):
        cid, n = data[i:i + 4], struct.unpack('<I', data[i + 4:i + 8])[0]
        if cid == b'fmt ':
            fmt = struct.unpack('<HHIIHH', data[i + 8:i + 24])
        elif cid == b'data':
            raw = data[i + 8:i + 8 + n]
        i += 8 + n + (n & 1)
    tag, ch, sr, _, _, bits = fmt
    if tag == 0xFFFE:
        tag = 3 if bits == 32 and data.find(b'\x03\x00\x00\x00\x00\x00\x10\x00') > 0 else 1
    if bits == 16:
        a = np.frombuffer(raw[:len(raw) // 2 * 2], '<i2').astype(np.float32) / 32768
    elif bits == 24:
        b = np.frombuffer(raw[:len(raw) // 3 * 3], np.uint8).reshape(-1, 3).astype(np.int32)
        a = ((b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)) << 8 >> 8).astype(np.float32) / 8388608
    elif bits == 32 and tag == 3:
        a = np.frombuffer(raw[:len(raw) // 4 * 4], '<f4').astype(np.float32)
    else:
        a = np.frombuffer(raw[:len(raw) // 4 * 4], '<i4').astype(np.float32) / 2147483648
    a = a[:len(a) // ch * ch].reshape(-1, ch).T
    return a, sr


def read_wav(data):
    with wave.open(io.BytesIO(data)) as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if sw != 2:
        raise ValueError('Send 16-bit WAV')
    a = np.frombuffer(raw, dtype='<i2').astype(np.float32).reshape(-1, ch).T / 32768.0
    if ch == 1:
        a = np.vstack([a, a])
    return a[:2], sr


def write_wav(path, a, sr):
    a = np.clip(a, -1, 1)
    pcm = (a.T * 32767).astype('<i2').tobytes()
    with wave.open(path, 'wb') as w:
        w.setnchannels(a.shape[0]); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)


def resample(a, sr, to):
    if sr == to:
        return a
    n = int(round(a.shape[1] * to / sr))
    x = np.linspace(0, a.shape[1] - 1, n)
    return np.vstack([np.interp(x, np.arange(a.shape[1]), c) for c in a]).astype(np.float32)


try:
    import sounddevice as sd  # native recording, independent of the browser
except Exception:
    sd = None
REC = {'stream': None, 'chunks': [], 'peak': 0.0, 'sr': 48000}
REC_LOCK = __import__('threading').RLock()  # a preview start and a Record start can arrive together: one at a time, in order


def rec_devices():
    if sd is None:
        return []
    apis = sd.query_hostapis()
    pref = next((i for i, a in enumerate(apis) if 'WASAPI' in a['name']), None)
    out = []
    for i, d in enumerate(sd.query_devices()):
        if d['max_input_channels'] > 0 and (pref is None or d['hostapi'] == pref):
            out.append({'id': i, 'name': d['name'], 'loop': bool(__import__('re').search(r'stereo ?mix|what u hear|wave out|loopback|monitor', d['name'], 2))})
    return out


def _com():  # PortAudio WASAPI needs COM on the calling thread (each HTTP request runs in its own thread)
    if os.name == 'nt':
        try:
            __import__('ctypes').windll.ole32.CoInitializeEx(None, 0)
        except Exception:
            pass


def rec_start(dev, preview=False):
    with REC_LOCK:
        return _rec_start(dev, preview)


def _rec_start(dev, preview=False):
    _com()
    rec_stop()
    d = sd.query_devices(dev)
    ch = min(2, int(d['max_input_channels'])) or 1
    sr = int(d['default_samplerate'] or 48000)
    REC.update(chunks=[], peak=0.0, sr=sr, rl=[], preview=preview)

    def cb(indata, frames, t, status):
        if not REC.get('preview'):  # a preview only feeds the meter, nothing is kept
            REC['chunks'].append(indata.copy())
        p = float(np.abs(indata).max()) if len(indata) else 0.0
        if p > REC['peak']:
            REC['peak'] = p
        if len(indata):  # loudness per small block; the median ignores single clicks and spikes
            REC.setdefault('rl', []).append(float(np.sqrt(np.mean(np.square(indata, dtype=np.float64)))))
    st = sd.InputStream(device=dev, channels=ch, samplerate=sr, dtype='float32', callback=cb, blocksize=int(sr * .01))
    st.start()
    REC['stream'] = st


WHISPER = {}


def transcribe(wav_bytes):
    """Sung words of a vocal stem as lines with start/end seconds. faster-whisper 'small' on the CPU (int8), language found by ear."""
    from faster_whisper import WhisperModel  # ImportError when not installed
    m = WHISPER.get('m')
    if m is None:
        m = WHISPER['m'] = WhisperModel('small', device='cpu', compute_type='int8')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        f.write(wav_bytes)
        path = f.name
    try:
        segs, _ = m.transcribe(path, vad_filter=True, beam_size=5)
        return [{'start': round(x.start, 2), 'end': round(x.end, 2), 'text': x.text.strip()} for x in segs if x.text.strip()]
    finally:
        try:
            os.remove(path)
        except OSError:
            pass


def rec_stop():
    with REC_LOCK:
        return _rec_stop()


def _rec_stop():
    _com()
    st = REC.get('stream')
    REC['stream'] = None
    if st is not None:
        try:
            st.stop(); st.close()
        except Exception:
            pass
    if not REC['chunks']:
        return None
    a = np.concatenate(REC['chunks']).T
    REC['chunks'] = []
    if a.shape[0] == 1:
        a = np.vstack([a, a])
    bio = io.BytesIO()
    write_wav(bio, a[:2], REC['sr'])
    return bio.getvalue()


_models = {}


def model(name=None):
    # 'htdemucs' = vocals, drums, bass, other; 'htdemucs_6s' also gives guitar and piano their own stems
    name = name or MODEL_NAME
    if name not in _models:
        from demucs.pretrained import get_model
        m = get_model(name)
        m.eval()
        _models.clear()  # keep only one model in memory
        _models[name] = m
    return _models[name]


def separate(job):
    j = JOBS[job]
    try:
        with LOCK:
            j['state'] = 'running'
            a, sr = read_wav(j.pop('data'))
            out = job_dir(job)
            os.makedirs(out, exist_ok=True)
            tracks, how = None, j.get('model')
            if how == 'all' and not FAKE:
                src, tmp = os.path.join(out, 'mix.wav'), os.path.join(out, 'all')
                write_wav(src, resample(a, sr, 44100), 44100)
                try:
                    info = mega_run(src, tmp, lambda v: j.__setitem__('progress', v))
                except Exception as e:  # say so, and give the six tracks instead of nothing
                    traceback.print_exc()
                    j['note'] = 'The split into every instrument did not work on this computer (%s). These are the 6 tracks instead.' % str(e)[:200]
                    how = 'hq'; j['progress'] = 0; shutil.rmtree(tmp, ignore_errors=True)
                os.remove(src)
            if how == 'all':
                if FAKE:
                    spec = np.fft.rfft(a, axis=1); f = np.fft.rfftfreq(a.shape[1], 1 / sr); names = list(GROUP) + ['synth', 'organ', 'other']; edge = np.geomspace(60, 12000, len(names) - 1)
                    got = {n: np.fft.irfft(spec * (np.digitize(f, edge) == i), n=a.shape[1], axis=1) for i, n in enumerate(names)}; info = [{'name': n, 'db': -10, 'plays': 1} for n in names]
                else:
                    sr = 44100
                stems, tracks = {}, []
                if not FAKE:  # the small files as they are. The big ones are read once, to hear which instrument each is, and not kept
                    heard = {}
                    for t in info:
                        g, k = GROUP.get(t['name'], 'other'), 't-' + t['name'].replace(' ', '-')
                        tracks.append({**t, 'k': k, 'g': g}); os.replace(os.path.join(tmp, t['name'] + '.flac'), os.path.join(out, k + '.flac'))
                        if g not in ('vocals', 'drums', 'bass'):
                            try:
                                import instrument_id as iid
                                heard[k] = iid.listen(*read_wav_file(os.path.join(tmp, t['name'] + '.wav')))
                            except Exception:  # only the hint about its name is lost
                                traceback.print_exc()
                    np.savez(os.path.join(out, 'heard.npz'), **{k: v.astype('float16') for k, v in heard.items()})
                    for g in dict.fromkeys(t['g'] for t in tracks):
                        os.replace(os.path.join(tmp, g + '.sum.flac'), os.path.join(out, g + '.flac')); stems[g] = None
                    shutil.rmtree(tmp, ignore_errors=True)
                for t in info if FAKE else ():
                    g, k = GROUP.get(t['name'], 'other'), 't-' + t['name'].replace(' ', '-')
                    x = got.pop(t['name'])
                    stems[g] = stems[g] + x if g in stems else x
                    write_wav(os.path.join(out, k + '.wav'), x, sr)
                    tracks.append({**t, 'k': k, 'g': g})
                j['progress'] = 1
            elif how == 'hq' and not FAKE:
                src = os.path.join(out, 'mix.wav')
                write_wav(src, a, sr)
                got = hq_run(HQ_SEP, src, os.path.join(out, 'hq'), lambda v: j.__setitem__('progress', v))
                stems = {}
                for k, path in got.items():
                    x, sr2 = read_wav_file(path)
                    stems[k] = resample(x, sr2, sr) if sr2 != sr else x
                os.remove(src)
                shutil.rmtree(os.path.join(out, 'hq'), ignore_errors=True)
                j['progress'] = 1
            elif FAKE:
                spec = np.fft.rfft(a, axis=1); f = np.fft.rfftfreq(a.shape[1], 1 / sr)
                bands = {'bass': (0, 200), 'drums': (5000, 1e9), 'vocals': (300, 3400), 'other': (200, 300)}
                if j.get('model') in ('htdemucs_6s', 'hq'):
                    bands.update(other=(200, 250), guitar=(250, 300), piano=(3400, 5000))
                for i in range(10):
                    time.sleep(0.3); j['progress'] = (i + 1) / 10 * 0.99
                stems = {k: np.fft.irfft(spec * ((f >= lo) & (f < hi)), n=a.shape[1], axis=1) for k, (lo, hi) in bands.items()}
                j['progress'] = 1
            else:
                import torch
                from demucs.apply import apply_model
                m = model(j.get('model'))
                x = torch.from_numpy(resample(a, sr, m.samplerate))
                ref = x.mean(0)
                x = (x - ref.mean()) / (ref.std() + 1e-8)
                torch.set_num_threads(WORKERS)  # leaves cores free for the music, see background()
                # progress: demucs walks the song in chunks behind a tqdm loop; a small stand-in counts them
                import demucs.apply as dap
                nsub = len(getattr(m, 'models', [None]))
                run = {'k': 0}

                class _Prog:
                    @staticmethod
                    def tqdm(it, **kw):
                        it = list(it); n = max(1, len(it)); k = run['k']; run['k'] += 1
                        for i, x in enumerate(it):
                            yield x
                            j['progress'] = min(0.99, (min(k, nsub - 1) + (i + 1) / n) / nsub)
                old = getattr(dap, 'tqdm', None)
                dap.tqdm = _Prog
                try:
                    with torch.no_grad():
                        y = apply_model(m, x[None], shifts=1, split=True, overlap=0.25, progress=True)[0]
                finally:
                    if old is not None:
                        dap.tqdm = old
                y = y * (ref.std() + 1e-8) + ref.mean()
                stems = {name: y[i].numpy() for i, name in enumerate(m.sources)}
                sr = m.samplerate
            for name, s in stems.items():
                if s is not None: write_wav(os.path.join(out, name + '.wav'), s, sr)
            if job.startswith('h') and not j.get('note'):  # a split that fell short is tried again next time
                with open(os.path.join(out, 'done.json'), 'w') as f:
                    json.dump({'stems': sorted(stems), **({'tracks': tracks} if tracks else {})}, f)
            if tracks:
                j['tracks'] = tracks
            j.update(state='done', progress=1, stems=sorted(stems))
            if job.startswith('h'):
                cache_trim()
    except Exception as e:
        traceback.print_exc()
        j.update(state='error', error=str(e) or e.__class__.__name__)


DRUM_WIN = 40.0


def drum_window(x, sr, win=DRUM_WIN):
    """The stretch of the drum track (win seconds) where kick, snare/toms and cymbals all play the most."""
    n = x.shape[1]
    if n <= win * sr * 1.2:
        return 0, n
    m = x.mean(axis=0)
    hop = sr
    fr = [m[i:i + hop] for i in range(0, n - hop + 1, hop)]
    f = np.fft.rfftfreq(hop, 1 / sr)
    bands = [(f < 150), (f >= 150) & (f < 2000), (f >= 5000)]
    E = np.array([[np.sum(np.abs(np.fft.rfft(c)[b]) ** 2) + 1e-9 for b in bands] for c in fr])
    L = np.log(E)
    w = int(win)
    sc = [L[i:i + w].mean(axis=0).sum() for i in range(0, len(fr) - w + 1)]
    i = int(np.argmax(sc))
    return i * hop, min(n, (i + w) * hop)


def build_job(job):
    """/instrument and /drumkit: the heavy work in the background, the result as WAV files + JSON."""
    import stem_inst as si
    j = JOBS[job]
    try:
        with LOCK:
            j['state'] = 'running'
            a, sr = read_wav_any(j.pop('data'))
            if a.shape[0] < 4:
                raise ValueError('Send the track and the rest of the band as one 4-channel WAV')
            tgt, rest = a[:2], a[2:4]
            out = os.path.join(WORK, job)
            os.makedirs(out, exist_ok=True)
            logs = []
            log = lambda t: logs.append(t)
            if j['what'] == 'instrument':
                j['progress'] = 0.1
                audio, zones, rep = si.build_instrument(tgt, rest, sr, j['kind'], clean=True, log=log)
                if audio is None:
                    raise ValueError(rep.get('error', 'No clean notes were found'))
                write_wav(os.path.join(out, 'inst.wav'), audio, sr)
                j.update(stems=['inst'], result={'zones': zones, 'report': rep, 'sr': sr})
            else:
                parts, how = {'drums': tgt}, 'bands'
                if j.get('split') and hq_ok() and not FAKE:
                    src = os.path.join(out, 'drums.wav')
                    a0, a1 = drum_window(tgt, sr)  # only the busiest ~40 s go through the drum splitter: plenty of hits, a fraction of the time (Dary, Dec 19 "varför tar det så lång tid")
                    write_wav(src, tgt[:, a0:a1], sr)
                    got = hq_run(HQ_DRUMS, src, os.path.join(out, 'ds'), lambda v: j.__setitem__('progress', v), 0, 0.9)
                    parts = {}
                    for k, path in got.items():
                        x, sr2 = read_wav_file(path)
                        x = resample(x, sr2, sr) if sr2 != sr else x
                        full = np.zeros_like(tgt)
                        n = min(x.shape[1], a1 - a0)
                        full[:x.shape[0], a0:a0 + n] = x[:, :n]
                        parts[k] = full
                    how = 'split'
                j['progress'] = 0.92
                kit = si.build_kit(parts, sr, rest, log=log, full=tgt)
                if not kit:
                    raise ValueError('No clean drum hits were found in this track.')
                res = {}
                for d, (audio, zones, info) in kit.items():
                    write_wav(os.path.join(out, d + '.wav'), audio, sr)
                    res[d] = {'zones': zones, 'info': info}
                j.update(stems=sorted(kit), result={'kit': res, 'how': how, 'sr': sr})
            j.update(state='done', progress=1, log=logs)
    except Exception as e:
        traceback.print_exc()
        j.update(state='error', error=str(e) or e.__class__.__name__)


def cleanup():  # forget old jobs after two hours
    for d in os.listdir(WORK):  # left over from an earlier run of this helper, which nobody can ask for any more
        p = os.path.join(WORK, d)
        if os.path.isdir(p) and d not in JOBS and len(d) == 12 and time.time() - os.path.getmtime(p) > 86400:
            shutil.rmtree(p, ignore_errors=True)
    while True:
        time.sleep(600)
        for k, j in list(JOBS.items()):
            if time.time() - j['t'] > 7200 and not k.startswith('h'):  # saved splits (h…) stay on disk, see cache_trim
                JOBS.pop(k, None); shutil.rmtree(os.path.join(WORK, k), ignore_errors=True)


class H(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype='application/json'):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def path_parts(self):
        p = self.path.split('?')[0]
        if p.startswith('/stems-api'):
            p = p[len('/stems-api'):]
        return [x for x in p.split('/') if x]

    def do_GET(self):
        parts = self.path_parts()
        if parts == ['rec', 'devices']:
            return self._send(200, {'ok': sd is not None, 'devices': rec_devices()})
        if parts == ['rec', 'level']:
            p = REC['peak']; REC['peak'] = 0.0
            rl = REC.get('rl') or []
            REC['rl'] = []
            rms = float(np.median(rl)) if rl else None  # None = no new sound blocks yet, not silence
            return self._send(200, {'peak': p, 'rms': rms, 'on': REC['stream'] is not None, 'preview': bool(REC.get('preview'))})
        if parts == ['health']:
            return self._send(200, {'ok': True, 'model': 'fake' if FAKE else MODEL_NAME, 'hq': hq_ok() or FAKE, 'inst': True, 'all': hq_ok() or FAKE})
        if len(parts) >= 2 and parts[0] == 'job' and parts[1] not in JOBS and parts[1].startswith('h'):
            c = cached_job(parts[1])
            if c:
                JOBS[parts[1]] = c
        if len(parts) >= 2 and parts[0] == 'job' and parts[1] in JOBS:
            j = JOBS[parts[1]]
            if len(parts) == 2:
                return self._send(200, {k: v for k, v in j.items() if k not in ('data', 't')})
            if parts[2] == 'heard':
                try:
                    import instrument_id as iid
                    known, tr = iid._taught(TAUGHT), {t['k']: t['name'] for t in j.get('tracks') or []}
                    return self._send(200, {k: iid.name_it(v, tr[k], [t for t in known if t['job'] != parts[1] or t['k'] == k]) for k, v in ear(parts[1], j.get('tracks') or []).items()} if j['state'] == 'done' else {})
                except Exception as e:
                    traceback.print_exc()
                    return self._send(500, {'error': str(e)})
            name, small = parts[2].replace('.wav', '').replace('.flac', ''), parts[2].endswith('.flac')
            if j['state'] == 'done' and (name in j.get('stems', []) or any(t['k'] == name for t in j.get('tracks', []))):
                path = sound_file(os.path.join(job_dir(parts[1]), name), small)  # whichever there is: a browser opens both
                if path:
                    with open(path, 'rb') as f:
                        return self._send(200, f.read(), 'audio/flac' if path.endswith('.flac') else 'audio/wav')
        self._send(404, {'error': 'not found'})

    def do_POST(self):
        parts = self.path_parts()
        if parts == ['rec', 'start']:
            try:
                q = dict(x.split('=', 1) for x in (self.path.split('?', 1)[1] if '?' in self.path else '').split('&') if '=' in x)
                rec_start(int(q.get('dev', '-1')), q.get('preview') == '1')
                return self._send(200, {'ok': True, 'sr': REC['sr']})
            except Exception as e:
                return self._send(500, {'error': str(e)})
        if parts == ['rec', 'stop']:
            w = rec_stop()
            return self._send(200, w, 'audio/wav') if w else self._send(200, {'empty': True})
        if parts == ['forget']:  # the song is notes now, so its split tracks are not needed (Dary, Dec 27). Only a finished split's own folder in the cache, never the song's file
            job = self.path.split('?', 1)[-1].replace('job=', '', 1); d = os.path.join(CACHE, job)
            if not re.fullmatch(r'h[0-9a-f]{8,40}', job) or not os.path.isfile(os.path.join(d, 'done.json')) or JOBS.get(job, {}).get('state') not in (None, 'done'):
                return self._send(404, {'error': 'not found'})
            size = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d))
            JOBS.pop(job, None); shutil.rmtree(d, ignore_errors=True)
            return self._send(200, {'ok': not os.path.isdir(d), 'freed': size})
        if parts == ['taught']:
            from urllib.parse import parse_qs
            q = {k: v[0] for k, v in parse_qs(self.path.split('?', 1)[-1]).items()}; job = q.get('job', ''); j = JOBS.get(job)
            if not j or not any(t['k'] == q.get('k') for t in j.get('tracks') or []):
                return self._send(404, {'error': 'not found'})
            try:
                import instrument_id as iid
                fp = ear(job, j['tracks']).get(q['k'])
                if fp is not None:
                    iid.teach(TAUGHT, job, q['k'], fp, q.get('name', ''))
                return self._send(200, {'ok': fp is not None})
            except Exception as e:
                traceback.print_exc()
                return self._send(500, {'error': str(e)})
        if parts == ['transcribe']:  # sung words to timed lines (karaoke), on this PC with faster-whisper; nothing leaves the computer
            n = int(self.headers.get('Content-Length') or 0)
            if not n or n > 600_000_000:
                return self._send(400, {'error': 'Send a WAV file'})
            data = self.rfile.read(n)
            try:
                return self._send(200, {'lines': transcribe(data)})
            except ImportError:
                return self._send(501, {'error': 'Lyrics transcription is not installed yet: run "Installera stem-separering.bat" once more (adds faster-whisper, about 0.5 GB).'})
            except Exception as e:
                traceback.print_exc()
                return self._send(500, {'error': str(e)})
        if parts in (['instrument'], ['drumkit']):
            n = int(self.headers.get('Content-Length') or 0)
            if not n or n > 1_500_000_000:
                return self._send(400, {'error': 'Send a WAV file'})
            data = self.rfile.read(n)
            q = dict(x.split('=', 1) for x in (self.path.split('?', 1)[1] if '?' in self.path else '').split('&') if '=' in x)
            job = uuid.uuid4().hex[:12]
            JOBS[job] = {'state': 'queued', 'progress': 0, 'data': data, 't': time.time(), 'what': parts[0],
                         'kind': q.get('kind', 'other'), 'split': q.get('split') == '1'}
            threading.Thread(target=build_job, args=(job,), daemon=True).start()
            return self._send(200, {'job': job})
        if parts != ['separate']:
            return self._send(404, {'error': 'not found'})
        n = int(self.headers.get('Content-Length') or 0)
        if not n or n > 1_500_000_000:
            return self._send(400, {'error': 'Send a WAV file'})
        data = self.rfile.read(n)
        q = dict(x.split('=', 1) for x in (self.path.split('?', 1)[1] if '?' in self.path else '').split('&') if '=' in x)
        mname = 'htdemucs_6s' if q.get('stems') == '6' else q['stems'] if q.get('stems') in ('hq', 'all') else None  # ?stems=6: guitar and piano get their own stems
        if mname in ('hq', 'all') and not (hq_ok() or FAKE):
            return self._send(501, {'error': 'The cleanest separation is not installed yet: run "Installera stem-separering.bat" once more (adds BS-RoFormer, about 3 GB).'})
        h = hashlib.sha1(data); h.update(('|%s|%s|%s' % (mname or MODEL_NAME, FAKE, 1)).encode())
        job = 'h' + h.hexdigest()[:20]
        with LOCK2:
            j = JOBS.get(job)
            if j and j.get('state') != 'error':  # the same song is being split or is done: carry on with it
                return self._send(200, {'job': job, 'cached': j.get('state') == 'done', 'resumed': j.get('state') != 'done'})
            c = cached_job(job)
            if c:
                JOBS[job] = c
                return self._send(200, {'job': job, 'cached': True})
            JOBS[job] = {'state': 'queued', 'progress': 0, 'data': data, 't': time.time(), 'model': mname}
        threading.Thread(target=separate, args=(job,), daemon=True).start()
        self._send(200, {'job': job})

    def log_message(self, fmt, *args):
        pass


# Splitting and note finding used every core at normal priority: while Dary played, the browser's audio thread then got
# too little time and the sound crackled (Dec 20). The helper now runs below normal priority and leaves two cores free.
WORKERS = max(1, (os.cpu_count() or 2) - 2)


def background():
    try:
        if os.name == 'nt':
            import ctypes
            ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)  # BELOW_NORMAL
        else:
            os.nice(10)
    except Exception:
        pass
    for k in ('OMP_NUM_THREADS', 'MKL_NUM_THREADS', 'OPENBLAS_NUM_THREADS'):
        os.environ.setdefault(k, str(WORKERS))


if __name__ == '__main__':
    background()
    threading.Thread(target=cleanup, daemon=True).start()
    if not FAKE and '--no-preload' not in sys.argv:
        threading.Thread(target=model, daemon=True).start()  # fetch/load the model while the app starts
    print(f'Pulse 16 stem separation on http://127.0.0.1:{PORT} ({"fake" if FAKE else MODEL_NAME})', flush=True)
    # Windows lets a second helper bind the same port when address reuse is on; two were running on Dary's PC (Dec 20),
    # each splitting at full speed and each knowing only its own jobs. Exclusive binding: a second copy exits at once.
    class Server(ThreadingHTTPServer):
        allow_reuse_address = os.name != 'nt'
    try:
        srv = Server(('127.0.0.1', PORT), H)
    except OSError as e:
        print(f'Port {PORT} is already used (the helper is probably running already): {e}', flush=True)
        sys.exit(0)
    srv.serve_forever()

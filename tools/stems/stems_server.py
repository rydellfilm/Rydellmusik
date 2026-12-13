"""Pulse 16 stem separation helper: splits a song into vocals, drums, bass and other with Demucs.

Runs locally (Windows now, Linux later) on http://127.0.0.1:5199. The app sends a 16-bit WAV;
the Vite dev server forwards /stems-api/* here. Nothing leaves the computer: the only download is
the Demucs model itself, the first time.

  POST /separate[?stems=6]  body = WAV  -> {"job": id}  (stems=6: htdemucs_6s, guitar + piano too)
  GET  /job/<id>            -> {"state": "queued|running|done|error", "progress": 0..1, "stems": [...], "error": "..."}
  GET  /job/<id>/<stem>.wav -> the stem as 16-bit WAV
  GET  /health              -> {"ok": true, "model": "htdemucs"}
  GET  /rec/devices         -> the computer's own inputs (Stereo Mix, mics, interfaces), no browser permission needed
  POST /rec/start?dev=N     -> start recording input N natively
  GET  /rec/level           -> {"peak": 0..1} since the last call
  POST /rec/stop            -> the take as 16-bit WAV

STEMS_FAKE=1 skips Demucs and splits by frequency (only to test the app without the model).
"""
import io, json, os, sys, threading, time, uuid, wave, tempfile, shutil, traceback
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import numpy as np

PORT = int(os.environ.get('STEMS_PORT', '5199'))
MODEL_NAME = os.environ.get('STEMS_MODEL', 'htdemucs')
FAKE = os.environ.get('STEMS_FAKE') == '1'
WORK = os.path.join(tempfile.gettempdir(), 'pulse16-stems')
os.makedirs(WORK, exist_ok=True)
JOBS = {}
LOCK = threading.Lock()  # one separation at a time: Demucs uses all CPU cores
_model = None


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
            out = os.path.join(WORK, job)
            os.makedirs(out, exist_ok=True)
            if FAKE:
                spec = np.fft.rfft(a, axis=1); f = np.fft.rfftfreq(a.shape[1], 1 / sr)
                bands = {'bass': (0, 200), 'drums': (5000, 1e9), 'vocals': (300, 3400), 'other': (200, 300)}
                if j.get('model') == 'htdemucs_6s':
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
                torch.set_num_threads(max(1, os.cpu_count() or 1))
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
                write_wav(os.path.join(out, name + '.wav'), s, sr)
            j.update(state='done', progress=1, stems=sorted(stems))
    except Exception as e:
        traceback.print_exc()
        j.update(state='error', error=str(e) or e.__class__.__name__)


def cleanup():  # forget old jobs after two hours
    while True:
        time.sleep(600)
        for k, j in list(JOBS.items()):
            if time.time() - j['t'] > 7200:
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
            return self._send(200, {'ok': True, 'model': 'fake' if FAKE else MODEL_NAME})
        if len(parts) >= 2 and parts[0] == 'job' and parts[1] in JOBS:
            j = JOBS[parts[1]]
            if len(parts) == 2:
                return self._send(200, {k: v for k, v in j.items() if k not in ('data', 't')})
            name = parts[2].replace('.wav', '')
            if j['state'] == 'done' and name in j.get('stems', []):
                with open(os.path.join(WORK, parts[1], name + '.wav'), 'rb') as f:
                    return self._send(200, f.read(), 'audio/wav')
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
        if parts != ['separate']:
            return self._send(404, {'error': 'not found'})
        n = int(self.headers.get('Content-Length') or 0)
        if not n or n > 1_500_000_000:
            return self._send(400, {'error': 'Send a WAV file'})
        data = self.rfile.read(n)
        job = uuid.uuid4().hex[:12]
        q = dict(x.split('=', 1) for x in (self.path.split('?', 1)[1] if '?' in self.path else '').split('&') if '=' in x)
        mname = 'htdemucs_6s' if q.get('stems') == '6' else None  # ?stems=6: guitar and piano get their own stems
        JOBS[job] = {'state': 'queued', 'progress': 0, 'data': data, 't': time.time(), 'model': mname}
        threading.Thread(target=separate, args=(job,), daemon=True).start()
        self._send(200, {'job': job})

    def log_message(self, fmt, *args):
        pass


if __name__ == '__main__':
    threading.Thread(target=cleanup, daemon=True).start()
    if not FAKE and '--no-preload' not in sys.argv:
        threading.Thread(target=model, daemon=True).start()  # fetch/load the model while the app starts
    print(f'Pulse 16 stem separation on http://127.0.0.1:{PORT} ({"fake" if FAKE else MODEL_NAME})', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()

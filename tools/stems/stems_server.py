"""Pulse 16 stem separation helper: splits a song into vocals, drums, bass and other with Demucs.

Runs locally (Windows now, Linux later) on http://127.0.0.1:5199. The app sends a 16-bit WAV;
the Vite dev server forwards /stems-api/* here. Nothing leaves the computer: the only download is
the Demucs model itself, the first time.

  POST /separate            body = WAV  -> {"job": id}
  GET  /job/<id>            -> {"state": "queued|running|done|error", "progress": 0..1, "stems": [...], "error": "..."}
  GET  /job/<id>/<stem>.wav -> the stem as 16-bit WAV
  GET  /health              -> {"ok": true, "model": "htdemucs"}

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


def model():
    global _model
    if _model is None:
        from demucs.pretrained import get_model
        _model = get_model(MODEL_NAME)
        _model.eval()
    return _model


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
                stems = {k: np.fft.irfft(spec * ((f >= lo) & (f < hi)), n=a.shape[1], axis=1) for k, (lo, hi) in bands.items()}
                j['progress'] = 1
            else:
                import torch
                from demucs.apply import apply_model
                m = model()
                x = torch.from_numpy(resample(a, sr, m.samplerate))
                ref = x.mean(0)
                x = (x - ref.mean()) / (ref.std() + 1e-8)
                torch.set_num_threads(max(1, os.cpu_count() or 1))
                with torch.no_grad():
                    y = apply_model(m, x[None], shifts=1, split=True, overlap=0.25, progress=False)[0]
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
        if self.path_parts() != ['separate']:
            return self._send(404, {'error': 'not found'})
        n = int(self.headers.get('Content-Length') or 0)
        if not n or n > 1_500_000_000:
            return self._send(400, {'error': 'Send a WAV file'})
        data = self.rfile.read(n)
        job = uuid.uuid4().hex[:12]
        JOBS[job] = {'state': 'queued', 'progress': 0, 'data': data, 't': time.time()}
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

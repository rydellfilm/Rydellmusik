"""Pulse 16 voice helper: sing new words yourself and hear them in another singer's voice (RVC).

Runs locally on http://127.0.0.1:5200 (the Vite dev server forwards /voice-api/* here). Nothing
leaves the computer. The heavy lifting is done by Applio (MIT licence, github.com/IAHispano/Applio),
installed with "Installera rostomvandling.bat" into %USERPROFILE%\\Applio (APPLIO_DIR overrides).

Only voices the user has the right to use: every model carries a consent record (whose voice, who
confirmed it, when). The helper refuses to convert without one. Voices are trained in an app of its own
(moved out Dec 28) and come here as .p16voice files.

  GET    /health                     -> {"ok", "applio": bool, "fake": bool}
  GET    /models                     -> [{"name","owner","source","consent","has_index","epochs","created"}]
  POST   /import?replace=1           body = a .p16voice file from the voice training app (format: voicefile.py) -> {"name","owner",...};
                                        409 when the voice exists and replace is not 1
  POST   /models/<name>/meta         body = JSON {"owner","consent":true,"source"} (creates the model folder)
  POST   /models/<name>/pth          body = the .pth file
  POST   /models/<name>/index        body = the .index file
  DELETE /models/<name>
  POST   /convert/<name>?pitch=0&index_rate=0.5&protect=0.33&f0=rmvpe   body = WAV -> {"job"}
  GET    /job/<id>                   -> {"state","progress","msg","error"}
  GET    /job/<id>/out.wav           -> the converted singing

VOICE_FAKE=1 skips Applio (conversion = pitch shift) to test the app.
"""
import io, json, os, re, sys, shutil, subprocess, tempfile, threading, time, uuid, wave, glob, traceback
import voicefile
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

PORT = int(os.environ.get('VOICE_PORT', '5200'))
FAKE = os.environ.get('VOICE_FAKE') == '1'
HOME = os.path.expanduser('~')
APPLIO = os.environ.get('APPLIO_DIR', os.path.join(HOME, 'Applio'))
ROOT = os.environ.get('VOICE_DIR', os.path.join(HOME, 'pulse16-voice'))
MODELS = os.path.join(ROOT, 'models')
DATA = os.path.join(ROOT, 'datasets')  # from the time when voices were trained here; only cleared when a voice is deleted
LOGS = os.path.join(ROOT, 'applio-logs')  # APPLIO_LOGS_DIR; training runs from before are here too
WORK = os.path.join(tempfile.gettempdir(), 'pulse16-voice')
for d in (MODELS, LOGS, WORK):
    os.makedirs(d, exist_ok=True)
JOBS = {}
BUSY = threading.Lock()  # one heavy job at a time: both use every CPU core
NAME = re.compile(r'^[A-Za-z0-9 _\-À-ɏ]{1,40}$')


def applio_python():
    for p in (os.path.join(APPLIO, 'env', 'python.exe'), os.path.join(APPLIO, 'env', 'bin', 'python'),
              os.path.join(APPLIO, '.venv', 'bin', 'python')):
        if os.path.isfile(p):
            return p
    return None


def have_applio():
    return FAKE or (applio_python() is not None and os.path.isfile(os.path.join(APPLIO, 'core.py')))


def mdir(name):
    if not NAME.match(name or ''):
        raise ValueError('Use letters, digits, space, - or _ in the voice name (max 40)')
    return os.path.join(MODELS, name)


def meta(name):
    try:
        with open(os.path.join(mdir(name), 'meta.json'), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None


def consented(m):
    return bool(m and m.get('consent') is True and (m.get('owner') or '').strip())


def save_meta(name, m):
    os.makedirs(mdir(name), exist_ok=True)
    with open(os.path.join(mdir(name), 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(m, f, ensure_ascii=False, indent=1)


def files(name):
    d = mdir(name)
    pth = sorted(glob.glob(os.path.join(d, '*.pth')), key=os.path.getmtime)
    idx = sorted(glob.glob(os.path.join(d, '*.index')), key=os.path.getmtime)
    return (pth[-1] if pth else None), (idx[-1] if idx else None)


def list_models():
    out = []
    for d in sorted(glob.glob(os.path.join(MODELS, '*'))):
        n = os.path.basename(d)
        m = meta(n)
        if not m:
            continue
        p, i = files(n)
        out.append({'name': n, 'owner': m.get('owner', ''), 'source': m.get('source', ''), 'consent': consented(m),
                    'ready': bool(p), 'has_index': bool(i), 'epochs': m.get('epochs'), 'created': m.get('created')})
    return out


# ---------------- audio helpers (16-bit WAV in and out) ----------------
def read_wav(data):
    import numpy as np
    with wave.open(io.BytesIO(data)) as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if sw != 2:
        raise ValueError('Send 16-bit WAV')
    a = np.frombuffer(raw, dtype='<i2').astype(np.float32).reshape(-1, ch).mean(axis=1) / 32768.0
    return a, sr


def write_wav(path, a, sr):
    import numpy as np
    pcm = (np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)


# ---------------- jobs ----------------
ACTIVE = ('queued', 'running')


def new_job(kind, name):
    jid = uuid.uuid4().hex[:12]
    JOBS[jid] = {'id': jid, 'kind': kind, 'name': name, 'state': 'queued', 'progress': 0.0, 'msg': '', 'error': '',
                 'out': None, 't': time.time()}
    return JOBS[jid]


def run(job, args):
    """Runs Applio's core.py with the given command, streaming its output into the job."""
    e = dict(os.environ, APPLIO_LOGS_DIR=LOGS, PYTHONIOENCODING='utf-8')
    p = subprocess.Popen([applio_python(), 'core.py', *args], cwd=APPLIO, env=e, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace',
                         creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    tail = []
    for line in p.stdout:
        line = line.rstrip()
        if line:
            tail = (tail + [line])[-25:]
    p.wait()
    if p.returncode != 0:
        raise RuntimeError('Applio stopped: ' + ' | '.join(tail[-6:]))


def do_convert(job, src, q):
    m = meta(job['name'])
    pth, idx = files(job['name'])
    out = os.path.join(WORK, job['id'] + '-out.wav')
    with BUSY:
        job['state'] = 'running'; job['msg'] = 'Converting…'
        if FAKE:
            import numpy as np
            a, sr = read_wav(open(src, 'rb').read())
            k = 2 ** (float(q.get('pitch', 0)) / 12)
            x = np.arange(0, len(a) - 1, k)
            write_wav(out, np.interp(x, np.arange(len(a)), a) * 0.9, sr)
            time.sleep(1)
        else:
            run(job, ['infer', '--input-path', src, '--output-path', out, '--pth-path', pth, '--index-path', idx or '',
                      '--pitch', str(int(float(q.get('pitch', 0)))), '--index-rate', str(float(q.get('index_rate', 0.5))),
                      '--protect', str(float(q.get('protect', 0.33))), '--f0-method', q.get('f0', 'rmvpe'),
                      '--volume-envelope', str(float(q.get('env', 1))), '--export-format', 'WAV'])
        if not os.path.isfile(out):
            raise RuntimeError('No output was written')
        job['out'] = out


def start(job, fn, *a):
    def go():
        try:
            fn(job, *a)
            job['state'] = 'done'
        except Exception as e:
            traceback.print_exc()
            job['state'] = 'error'; job['error'] = str(e)
    threading.Thread(target=go, daemon=True).start()


class H(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype='application/json'):
        if not isinstance(body, (bytes, bytearray)):
            body = json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def parts(self):
        from urllib.parse import urlsplit, parse_qs, unquote
        u = urlsplit(self.path)
        p = u.path[len('/voice-api'):] if u.path.startswith('/voice-api') else u.path
        return [unquote(x) for x in p.strip('/').split('/') if x], {k: v[0] for k, v in parse_qs(u.query).items()}

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 1024 * 1024 * 1024:
            raise ValueError('File too large')
        return self.rfile.read(n) if n else b''

    def handle_err(self, f):
        try:
            f()
        except ValueError as e:
            self._send(400, {'error': str(e)})
        except Exception as e:
            traceback.print_exc()
            self._send(500, {'error': str(e)})

    def do_GET(self):
        self.handle_err(self.get)

    def do_POST(self):
        self.handle_err(self.post)

    def do_DELETE(self):
        self.handle_err(self.delete)

    def get(self):
        p, q = self.parts()
        if p == ['health']:
            return self._send(200, {'ok': True, 'applio': have_applio(), 'fake': FAKE, 'dir': ROOT})
        if p == ['models']:
            return self._send(200, list_models())
        if len(p) >= 2 and p[0] == 'job' and p[1] in JOBS:
            j = JOBS[p[1]]
            if len(p) == 3 and p[2] == 'out.wav':
                if not j['out']:
                    return self._send(404, {'error': 'not ready'})
                with open(j['out'], 'rb') as f:
                    return self._send(200, f.read(), 'audio/wav')
            return self._send(200, {k: j[k] for k in ('state', 'progress', 'msg', 'error', 'kind', 'name')})
        self._send(404, {'error': 'not found'})

    def post(self):
        p, q = self.parts()
        if p == ['import']:
            v, pth, idx = voicefile.read_voice(self.body())
            name = v['name'].strip()
            if any(j['name'] == name and j['state'] in ACTIVE for j in JOBS.values()):
                raise ValueError('That voice is in use right now. Try again when it is done')
            if files(name)[0] and q.get('replace') != '1':
                return self._send(409, {'error': f'There is already a voice called "{name}"', 'exists': True})
            os.makedirs(mdir(name), exist_ok=True)
            for ext, data in (('pth', pth), ('index', idx)):
                for old in glob.glob(os.path.join(glob.escape(mdir(name)), '*.' + ext)):
                    os.remove(old)
                if data:
                    with open(os.path.join(mdir(name), name + '.' + ext), 'wb') as f:
                        f.write(data)
            save_meta(name, {'owner': v['owner'].strip()[:80], 'source': v['source'], 'consent': True, 'consent_text': v['consent_text'][:600],
                             'consent_at': v['consent_at'][:40], 'created': str(v.get('created') or time.strftime('%Y-%m-%d'))[:40],
                             'epochs': v.get('epochs') if isinstance(v.get('epochs'), int) else None, 'imported': time.strftime('%Y-%m-%d %H:%M')})
            return self._send(200, {'ok': True, 'name': name, 'owner': v['owner'], 'source': v['source'], 'has_index': bool(idx)})
        if len(p) == 3 and p[0] == 'models':
            name, what = p[1], p[2]
            if what == 'meta':
                m = json.loads(self.body() or b'{}')
                if m.get('consent') is not True or not (m.get('owner') or '').strip():
                    raise ValueError('Confirm whose voice it is and that you may use it')
                old = meta(name) or {}
                old.update({'owner': m['owner'].strip()[:80], 'source': (m.get('source') or '')[:200], 'consent': True,
                            'consent_text': (m.get('consent_text') or old.get('consent_text') or '')[:600], 'consent_at': time.strftime('%Y-%m-%d %H:%M'),
                            'created': old.get('created') or time.strftime('%Y-%m-%d')})
                save_meta(name, old)
                return self._send(200, {'ok': True})
            if what in ('pth', 'index'):
                if not consented(meta(name)):
                    raise ValueError('Confirm the consent first')
                data = self.body()
                if len(data) < 1000 and not FAKE:
                    raise ValueError('That does not look like an RVC ' + what + ' file')
                for old in glob.glob(os.path.join(mdir(name), '*.' + what)):
                    os.remove(old)
                with open(os.path.join(mdir(name), name + '.' + what), 'wb') as f:
                    f.write(data)
                return self._send(200, {'ok': True})
        if len(p) == 2 and p[0] == 'convert':
            name = p[1]
            if not consented(meta(name)):
                raise ValueError('This voice has no consent record')
            if not files(name)[0]:
                raise ValueError('This voice has no model yet')
            if not have_applio():
                raise ValueError('Applio is not installed')
            j = new_job('convert', name)
            src = os.path.join(WORK, j['id'] + '-in.wav')
            data = self.body(); read_wav(data)
            with open(src, 'wb') as f:
                f.write(data)
            start(j, do_convert, src, q)
            return self._send(200, {'job': j['id']})
        self._send(404, {'error': 'not found'})

    def delete(self):
        p, q = self.parts()
        if len(p) == 2 and p[0] == 'models':
            shutil.rmtree(mdir(p[1]), ignore_errors=True)
            shutil.rmtree(os.path.join(DATA, p[1]), ignore_errors=True)
            shutil.rmtree(os.path.join(LOGS, p[1]), ignore_errors=True)
            return self._send(200, {'ok': True})
        self._send(404, {'error': 'not found'})

    def log_message(self, fmt, *args):
        pass


def cleanup():
    while True:
        time.sleep(600)
        for k, j in list(JOBS.items()):
            if j['kind'] == 'convert' and time.time() - j['t'] > 7200:
                for f in glob.glob(os.path.join(WORK, k + '-*')):
                    try:
                        os.remove(f)
                    except OSError:
                        pass
                JOBS.pop(k, None)


if __name__ == '__main__':
    threading.Thread(target=cleanup, daemon=True).start()
    print(f'Pulse 16 voice helper on http://127.0.0.1:{PORT}  (Applio: {"test mode" if FAKE else (APPLIO if have_applio() else "not installed")})')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()

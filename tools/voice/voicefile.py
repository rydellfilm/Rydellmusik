"""One finished voice in one file: <name>.p16voice. The voice training app writes it, Pulse 16 (Voice tab) reads it.

A .p16voice is an ordinary ZIP file (stored or deflated) with exactly these entries at the top level:

  voice.json    UTF-8 JSON, see below (always)
  model.pth     the trained RVC v2 voice, as Applio writes it: <name>_<epoch>e_<step>s.pth (always)
  model.index   the FAISS index that belongs to it (optional, gives a better likeness)

voice.json
  format        "pulse16-voice"                    required
  version       1                                  required
  name          1-40 letters, digits, space, - _   required
  owner         whose voice it is                  required
  source        "own" or "permission"              required
  consent       true                               required, Pulse 16 refuses the file without it
  consent_text  the sentence that was confirmed    required
  consent_at    "2026-12-27 13:20"                 required
  sha256        {"model.pth": hex, "model.index": hex}   required for every model entry in the file
  epochs, sample_rate, minutes, created, made_with       optional, for information

Needs only the Python standard library, so both apps can use this very file.
"""
import hashlib, io, json, re, zipfile

FORMAT, VERSION, EXT = 'pulse16-voice', 1, '.p16voice'
NAME = re.compile(r'^[A-Za-z0-9 _\-À-ɏ]{1,40}$')
LIMIT = {'voice.json': 1 << 20, 'model.pth': 1 << 30, 'model.index': 1 << 30}


def check_info(v):
    if not isinstance(v, dict) or v.get('format') != FORMAT:
        raise ValueError('This is not a Pulse 16 voice file')
    if v.get('version') != VERSION:
        raise ValueError('This voice file was made by a newer app. Update Pulse 16 first')
    if not isinstance(v.get('name'), str) or not NAME.match(v['name']) or not v['name'].strip():
        raise ValueError('The voice in the file has no usable name')
    for k in ('owner', 'consent_text', 'consent_at'):
        if not isinstance(v.get(k), str) or not v[k].strip():
            raise ValueError('The file does not say whose voice it is and that it may be used')
    if v.get('consent') is not True or v.get('source') not in ('own', 'permission'):
        raise ValueError('The file does not say whose voice it is and that it may be used')
    return v


def write_voice(path, info, pth, index=None):
    """info: the fields above except format, version and sha256. pth, index: paths."""
    parts = {'model.pth': open(pth, 'rb').read()}
    if index:
        parts['model.index'] = open(index, 'rb').read()
    v = check_info(dict(info, format=FORMAT, version=VERSION, sha256={k: hashlib.sha256(b).hexdigest() for k, b in parts.items()}))
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_STORED) as z:
        z.writestr('voice.json', json.dumps(v, ensure_ascii=False, indent=1))
        for k, b in parts.items():
            z.writestr(k, b)
    return v


def read_voice(data):
    """data: the bytes of a .p16voice file -> (info, pth bytes, index bytes or None). Raises ValueError with a plain reason."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            names = z.namelist()
            if 'voice.json' not in names or 'model.pth' not in names or len(names) != len(set(names)):
                raise ValueError('This is not a Pulse 16 voice file')
            out = {}
            for k, most in LIMIT.items():  # only the known entries are read, nothing is unpacked to disk
                if k in names:
                    with z.open(k) as f:
                        out[k] = f.read(most + 1)
                    if len(out[k]) > most:
                        raise ValueError('The voice file is too large')
        v = check_info(json.loads(out['voice.json'].decode('utf-8')))
    except (zipfile.BadZipFile, UnicodeDecodeError, json.JSONDecodeError, EOFError, RuntimeError, NotImplementedError):
        raise ValueError('The voice file is damaged or is not a voice file')
    for k in ('model.pth', 'model.index'):
        if k in out and hashlib.sha256(out[k]).hexdigest() != (v.get('sha256') or {}).get(k):
            raise ValueError('The voice file is damaged. Save it again from the voice training app')
    return v, out['model.pth'], out.get('model.index')

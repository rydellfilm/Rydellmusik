"""Which instrument is this? Listens to one separated track and says if the name it got from the split is right, or that it is not sure.

  1. The sound is turned into fingerprints, one for every 10 seconds, by YAMNet (Google, Apache 2.0): a small network that has heard millions of recordings.
  2. instrument_id.npz has, for each instrument, what its fingerprints look like. Learnt from OpenMIC-2018 (20 000 pieces of real music, marked by people, CC BY 4.0),
     from NSynth (single notes of about 950 instruments and synths, CC BY 4.0) and from small songs made of those notes, and pieces of OpenMIC, separated by the app's own model.
  3. What the user has corrected is kept as examples of their own (teach), and a track that is very like one of them gets that name.

Only numpy and torch, both in the helper's install. Runs on this computer, nothing is sent anywhere."""
import json, os
import numpy as np

FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instrument_id.npz')
SR, PATCH, HOP = 16000, 96, 48                # YAMNet's own: 16 kHz, pieces of 0.96 s, here one every 0.48 s
STRIDE = [2] + [s for q in (1, 2, 1, 2, 1, 2, 1, 1, 1, 1, 1, 2, 1) for s in (q, 1)]
NEAR = 0.85                                   # how like one of the user's own examples a track must be to get its name (the same track in its two halves: 0.85 to 0.99; tracks of other songs: mostly under 0.75)
SURE = 0.75
SAME = {'piano': ('piano', 'electric piano'), 'organ': ('organ', 'accordion'), 'synth': ('synth',), 'strings': ('strings',), 'brass': ('brass', 'sax or clarinet'), 'wind': ('flute', 'sax or clarinet'),
        'bells': ('bells or vibes',), 'plucked': ('plucked',), 'electric guitar': ('electric guitar',), 'acoustic guitar': ('acoustic guitar',)}  # the split's names, and which of the names here say the same
_w = None


def _net():
    global _w
    if _w is None:
        import torch
        z = np.load(FILE)
        _w = {k: torch.from_numpy(z[k].astype('float32')) for k in z.files if z[k].dtype.kind == 'f'}
        _w['names'] = [str(n) for n in z['names']]
    return _w


def _to16k(x, sr):
    if sr == SR:
        return x
    n = int(len(x) * SR / sr); f = np.fft.rfft(x)[:n // 2 + 1]
    return np.fft.irfft(f, n=n) * (n / len(x))


def fingerprint(x):
    """x: one channel, 16 kHz, about 10 s -> 2048 numbers."""
    import torch
    import torch.nn.functional as F
    w = _net()
    x = np.pad(x, (0, max(0, 15600 - len(x)))).astype('float32')
    x = torch.from_numpy(np.clip(x * (0.1 / max(float(np.sqrt((x ** 2).mean())), 1e-5)), -1, 1))
    with torch.inference_mode():
        m = torch.log(torch.fft.rfft(F.pad(x.unfold(0, 400, 160) * w['win'], (0, 112))).abs() @ w['mel'].T + w['add'])
        h = m.unfold(0, PATCH, HOP).transpose(1, 2)[:, None]
        for n in range(27):
            k, deep = w['w%d' % n], n % 2 == 1
            k = k.permute(3, 0, 1, 2) if deep else k.permute(0, 3, 1, 2)
            if k.shape[-1] == 3:
                h = F.pad(h, (0, 1, 0, 1) if STRIDE[n] == 2 else (1, 1, 1, 1))
            h = F.conv2d(h, k.contiguous(), w['b%d' % n], STRIDE[n], groups=h.shape[1] if deep else 1).clamp(0, 6)
        e = (h.mean((2, 3)) / 0.02232835 - 128).clamp(-128, 127).numpy()  # on the scale of the small (8-bit) YAMNet, which instrument_id.npz was made with
    lv = x.unfold(0, 15600, 160 * HOP).pow(2).mean(1).sqrt().numpy()[:len(e)]
    e = e[lv > max(lv.max() * .1, 1e-4)] if lv.max() > 1e-4 else e
    return np.concatenate([e.mean(0), e.std(0)])


def listen(x, sr):
    """x: channels x samples. The fingerprints of the parts of the track where it really plays, at most 12 of them."""
    x = np.asarray(x, 'float32').mean(0); n = sr * 10
    cut = [x[i:i + n] for i in range(0, max(1, len(x) - n // 2), n)]; lv = np.array([float((c ** 2).mean()) for c in cut])
    on = [i for i in range(len(cut)) if lv[i] > max(lv.max() * .0064, 1e-10)]
    if len(on) > 12:
        on = [on[int(k)] for k in np.linspace(0, len(on) - 1, 12)]
    if not on:
        return np.zeros((0, 2048), 'float32')
    import torch
    had = torch.get_num_threads(); torch.set_num_threads(1)  # so small a network is many times slower when it is shared between cores
    try:
        return np.array([fingerprint(_to16k(cut[i], sr)) for i in on], 'float32')
    finally:
        torch.set_num_threads(had)


def _taught(file):
    try:
        with open(file, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return []


def _flat(fp):
    """One fingerprint for the whole track, on the same scale for every number in it."""
    w = _net(); return (np.asarray(fp, 'float32').mean(0) - w['mu'].numpy()) / w['sd'].numpy()


def name_it(fp, called, taught=()):
    """called: what the split called the track. -> {name, sure, or: [names to choose from], taught: true if it is from the user's own examples}, or None if there is nothing to say.

    Sure means that the split and this listening, which work in different ways, came to the same answer: measured on 98 separated tracks with a known answer, 30 were sure and all 30 right.
    Where they differ neither was right often enough to change a name by itself, so the user is asked."""
    if not len(fp) or called == 'other':
        return None
    w = _net(); v = _flat(fp); near = [(float(v @ np.asarray(t['fp']) / (np.linalg.norm(v) * np.linalg.norm(t['fp']) + 1e-9)), t['name']) for t in taught]
    s = ((np.asarray(fp, 'float32') - w['mu'].numpy()) / w['sd'].numpy()) @ w['head'].numpy().T + w['bias'].numpy()
    s = s.mean(0); p = np.exp(s - s.max()); p /= p.sum(); names = w['names']
    pick = [names[i] for i in np.argsort(-p)[:3] if p[i] > .1]
    if near and max(near)[0] >= NEAR:
        n = max(near)[1]; return {'name': n, 'sure': True, 'taught': True, 'or': []}
    sure = sum(p[names.index(n)] for n in SAME.get(called, ()))
    return {'name': called, 'sure': bool(sure >= SURE), 'p': round(float(sure), 2), 'or': [n for n in dict.fromkeys(pick + ['synth']) if n != called][:3]}  # a synth can be made to sound like anything: always one of the choices


def teach(file, job, k, fp, name):
    """Keep what the user said this track is. An empty name takes it back."""
    got = [t for t in _taught(file) if (t['job'], t['k']) != (job, k)]
    if name and len(fp):
        got.append({'job': job, 'k': k, 'name': name[:30], 'fp': [round(float(q), 2) for q in _flat(fp)]})
    with open(file + '.new', 'w', encoding='utf-8') as f:
        json.dump(got[-200:], f)
    os.replace(file + '.new', file)

"""Pulse 16: a playable instrument (or a one-shot drum kit) from one separated stem of a song.

Only numpy. Used by stems_server.py (/instrument and /drumkit jobs) and by tools/stems/test_stem_inst.py.

How leakage is kept out, step by step (it can be made very small, never exactly zero):
  0. The best separation available on the PC (BS-RoFormer SW in the "cleanest" mode, see stems_server.py).
  1. leak_gate(): time-frequency points where this track is only a small part of all the separated tracks are lowered.
  2. Notes are only taken where the instrument plays one clear note: steady pitch (YIN), most of the energy on
     the note's own harmonics, a clean start (the previous note has died away) and the rest of the band quiet
     or at least much quieter on this note's harmonics. Every candidate gets a bleed figure in dB.
  3. Each chosen note is cleaned once more: after the attack, energy between the harmonics is lowered
     (comb mask), so drum hiss and other instruments between the partials go down; the attack stays natural.
  4. Notes that still look leaky are skipped, and the report says which notes are real and which are filled.

Full range: each instrument kind has its usual range. Missing notes play from the nearest real note
(same strength preferred, small shifts preferred, shifting down slightly preferred over up). The map of which
real note plays each key ("km" on the first zone) is what the app uses, so filled notes are marked, never invented.
"""
import numpy as np

RANGES = {'bass': (28, 67), 'guitar': (40, 88), 'piano': (21, 108), 'keys': (36, 96), 'voice': None, 'other': None}
MAXLEN = {'bass': 2.5, 'guitar': 3.0, 'piano': 4.0, 'keys': 3.0, 'voice': 2.0, 'other': 3.0}
BUDGET = 45.0  # seconds of audio in one instrument at most (~8 MB mono, ~16 MB stereo in the browser): light to play and keep
FMIN = {'bass': 35, 'guitar': 75, 'piano': 26, 'keys': 60, 'voice': 70, 'other': 40}
FMAX = {'bass': 420, 'guitar': 1400, 'piano': 4200, 'keys': 2100, 'voice': 1100, 'other': 2000}
NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']


def nn(m):
    m = int(round(m))
    return NN[m % 12] + str(m // 12 - 1)


def mono(a):
    return a.mean(0) if a.ndim == 2 else a


def resample(x, sr, to):
    if sr == to:
        return x
    n = int(round(len(x) * to / sr))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


# ---------------------------------------------------------------- STFT
def stft(x, n=4096, hop=1024):
    w = np.hanning(n).astype(np.float32)
    pad = np.concatenate([np.zeros(n // 2, np.float32), x.astype(np.float32), np.zeros(n, np.float32)])
    k = 1 + (len(pad) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(k)[:, None]
    return np.fft.rfft(pad[idx] * w, axis=1)


def istft(S, length, n=4096, hop=1024):
    w = np.hanning(n).astype(np.float32)
    fr = np.fft.irfft(S, n=n, axis=1).astype(np.float32) * w
    out = np.zeros(hop * (len(fr) - 1) + n, np.float32)
    norm = np.zeros_like(out)
    for i, f in enumerate(fr):
        out[i * hop:i * hop + n] += f
        norm[i * hop:i * hop + n] += w * w
    out /= np.maximum(norm, 1e-6)
    return out[n // 2:n // 2 + length]


# ---------------------------------------------------------------- 1. leakage gate
def leak_gate(tgt, others, lo=0.02, hi=0.2, floor=0.1, n=2048, hop=512):
    """Lower the time-frequency points where this track holds only a small share of what the separated tracks
    together hold there: that is where leakage lives. The track keeps its own sound (its own phase and level)
    everywhere it is clearly the main sound. Measured on a test song (BS-RoFormer SW stems): leakage of the other
    instruments in a guitar track went from -33 dB to -39 dB, with some loss of the guitar's own quiet details.
    (Re-masking every track against the mix, the classic Wiener step, made these new models WORSE, so it is not used.)"""
    out = np.empty_like(tgt)
    L = tgt.shape[1]
    for c in range(tgt.shape[0]):
        S = stft(tgt[c], n, hop)
        O = np.abs(stft(others[min(c, others.shape[0] - 1), :L], n, hop)) ** 2 if others is not None else 0
        r = np.abs(S) ** 2 / (np.abs(S) ** 2 + O + 1e-12)
        g = floor + (1 - floor) * np.clip((r - lo) / (hi - lo), 0, 1)
        out[c] = istft(S * g, L, n, hop)
    return out


def min_spec(a, b, n=4096, hop=1024):
    """Two separations of the same stem: keep, per time and frequency, the quieter one. Bleed that only one model
    lets through is dropped (the 'min spec' ensemble from UVR)."""
    N = min(a.shape[1], b.shape[1])
    out = np.zeros((a.shape[0], N), np.float32)
    for c in range(a.shape[0]):
        A = stft(a[c, :N], n, hop); B = stft(b[min(c, b.shape[0] - 1), :N], n, hop)
        out[c] = istft(np.where(np.abs(A) <= np.abs(B), A, B), N, n, hop)
    return out


# ---------------------------------------------------------------- pitch (YIN) and onsets
def yin(x, sr, fmin, fmax, frame=2048, win=1024, hop=256, chunk=600):
    """f0 (Hz, 0 = none) and aperiodicity per frame, vectorised YIN."""
    x = np.concatenate([np.zeros(frame // 2, np.float32), x.astype(np.float32), np.zeros(frame, np.float32)])
    nfr = 1 + (len(x) - frame) // hop
    tmin = max(2, int(sr / fmax)); tmax = min(frame - win, int(sr / fmin) + 1)
    f0 = np.zeros(nfr, np.float32); ap = np.ones(nfr, np.float32)
    taus = np.arange(tmax + 1)
    for s in range(0, nfr, chunk):
        idx = np.arange(frame)[None, :] + hop * np.arange(s, min(nfr, s + chunk))[:, None]
        F = x[idx]
        a = np.zeros_like(F); a[:, :win] = F[:, :win]
        c = np.fft.irfft(np.conj(np.fft.rfft(a, 2 * frame, axis=1)) * np.fft.rfft(F, 2 * frame, axis=1), 2 * frame, axis=1)[:, :tmax + 1]
        cs = np.concatenate([np.zeros((len(F), 1), np.float32), np.cumsum(F * F, axis=1)], axis=1)
        e0 = cs[:, win][:, None]
        et = cs[:, taus + win] - cs[:, taus]
        d = np.maximum(e0 + et - 2 * c, 0)
        d[:, 0] = 0
        cm = np.cumsum(d[:, 1:], axis=1)
        dn = np.ones_like(d)
        dn[:, 1:] = d[:, 1:] * np.arange(1, tmax + 1)[None, :] / np.maximum(cm, 1e-12)
        sub = dn[:, tmin:tmax]
        below = sub < 0.15
        first = np.where(below.any(1), below.argmax(1), sub.argmin(1))
        # walk down to the bottom of that dip
        for r in range(len(F)):
            t = first[r]
            while t + 1 < sub.shape[1] and sub[r, t + 1] < sub[r, t]:
                t += 1
            first[r] = t
        rows = np.arange(len(F))
        t = first + tmin
        y0 = dn[rows, np.maximum(t - 1, 1)]; y1 = dn[rows, t]; y2 = dn[rows, np.minimum(t + 1, tmax)]
        den = y0 - 2 * y1 + y2
        sh = np.where(np.abs(den) > 1e-9, np.clip(0.5 * (y0 - y2) / np.where(np.abs(den) > 1e-9, den, 1), -.5, .5), 0)
        f0[s:s + len(F)] = sr / (t + sh)
        ap[s:s + len(F)] = y1
    return f0, ap


def frame_rms(x, frame=1024, hop=256):
    x = np.concatenate([np.zeros(frame // 2, np.float32), x, np.zeros(frame, np.float32)])
    cs = np.concatenate([[0], np.cumsum(x.astype(np.float64) ** 2)])
    nfr = 1 + (len(x) - frame) // hop
    s = np.arange(nfr) * hop
    return np.sqrt((cs[s + frame] - cs[s]) / frame).astype(np.float32)


def onsets(x, sr, hop=256, n=1024, sens=1.0):
    """Frames where a new sound starts: positive spectral flux on a log spectrum, adaptive threshold."""
    S = np.abs(stft(x, n, hop))
    L = np.log1p(100 * S)
    fl = np.maximum(L[1:] - L[:-1], 0).sum(1)
    fl = np.concatenate([[0], fl])
    k = max(3, int(0.25 * sr / hop))
    pad = np.pad(fl, (k, k), mode='edge')
    med = np.array([np.median(pad[i:i + 2 * k + 1]) for i in range(len(fl))])
    thr = np.maximum(med * 1.5 * sens + 0.1 * fl.mean(), 0.04 * sens * np.percentile(fl, 99.5))  # tiny wobbles in a quiet track are no onsets
    pk = [i for i in range(1, len(fl) - 1) if fl[i] > thr[i] and fl[i] >= fl[i - 1] and fl[i] > fl[i + 1]]
    out = []
    gap = int(0.045 * sr / hop)
    for i in pk:
        if not out or i - out[-1] > gap:
            out.append(i)
        elif fl[i] > fl[out[-1]]:
            out[-1] = i
    return np.array(out, int), fl


# ---------------------------------------------------------------- spectral checks of one note
def harm_share(seg, sr, f0, fmax=9000.0):
    """Share of the energy (from 0.7*f0 to fmax) that sits on the note's own harmonics. ~1 = one clean note."""
    if len(seg) < 2048 or f0 <= 0:
        return 0.0, None
    n = 1 << int(np.ceil(np.log2(min(len(seg), 16384))))
    seg = seg[:n] * np.hanning(min(len(seg), n))
    P = np.abs(np.fft.rfft(seg, n)) ** 2
    f = np.fft.rfftfreq(n, 1 / sr)
    band = (f >= 0.7 * f0) & (f <= fmax)
    tot = P[band].sum() + 1e-18
    h = np.zeros_like(f, bool)
    k = 1
    while k * f0 <= fmax:
        tol = f0 * (0.03 + 0.004 * k) + 1.5 * sr / n
        h |= np.abs(f - k * f0 * np.sqrt(1 + 0.0003 * k * k)) <= tol  # a little stretch for piano strings
        h |= np.abs(f - k * f0) <= tol
        k += 1
    return float(P[band & h].sum() / tot), (P, f, band & h)


def comb_clean(data, sr, f0, attack=0.04, depth_db=14.0, n=4096, hop=512):
    """After the attack, lower everything that lies between the note's harmonics by depth_db. The attack and the
    harmonics themselves are left alone, so the note keeps its character."""
    out = np.empty_like(data)
    f = np.fft.rfftfreq(n, 1 / sr)
    keep = np.zeros_like(f)
    k = 1
    while k * f0 < sr / 2:
        tol = f0 * (0.03 + 0.004 * k) + sr / n
        for c in (k * f0, k * f0 * np.sqrt(1 + 0.0003 * k * k)):
            keep = np.maximum(keep, np.clip(1 - (np.abs(f - c) - tol) / (tol + 1e-9), 0, 1))
        k += 1
    keep[f < 0.7 * f0] = np.maximum(keep[f < 0.7 * f0], 0)  # rumble below the note is not part of it
    floor = 10 ** (-depth_db / 20)
    g = floor + (1 - floor) * keep
    L = data.shape[1]
    for c in range(data.shape[0]):
        S = stft(data[c], n, hop)
        t = np.arange(len(S)) * hop / sr - n / 2 / sr
        ramp = np.clip((t - attack) / 0.03, 0, 1)[:, None]
        S *= (1 - ramp) + ramp * g[None, :]
        out[c] = istft(S, L, n, hop)
    return out


# ---------------------------------------------------------------- 2. find the clean notes
def find_notes(tgt, rest, sr, kind='other', log=None):
    """tgt, rest: (ch, N) at sr. Returns candidate notes with quality figures."""
    asr = 22050
    x = resample(mono(tgt), sr, asr)
    r = resample(mono(rest), sr, asr) if rest is not None else None
    hop = 256
    f0, ap = yin(x, asr, FMIN.get(kind, 40), FMAX.get(kind, 2000), hop=hop)
    rms = frame_rms(x, hop=hop)
    rrms = frame_rms(r, hop=hop) if r is not None else np.zeros_like(rms)
    nf = min(len(f0), len(rms), len(rrms))
    f0, ap, rms, rrms = f0[:nf], ap[:nf], rms[:nf], rrms[:nf]
    on, _ = onsets(x, asr, hop=hop)
    top = np.percentile(rms[rms > 0], 98) if (rms > 0).any() else 1
    floor = top * 10 ** (-38 / 20)
    midi = np.where(f0 > 0, 69 + 12 * np.log2(np.maximum(f0, 1e-3) / 440), 0)
    voiced = (ap < 0.25) & (rms > floor)
    onset_set = set(on.tolist())
    segs = []
    cur = None
    for i in range(nf):
        ok = voiced[i]
        # a new onset splits a held pitch only when the sound really starts again (a repeated note), not on a wobble
        newon = i in onset_set and rms[min(nf - 1, i + 3)] > 1.4 * rms[max(0, i - 2)]
        if ok and cur is not None and abs(midi[i] - cur['med']) < 0.45 and not (newon and i - cur['s'] > 4):
            cur['m'].append(midi[i]); cur['e'] = i
            cur['med'] = float(np.median(cur['m'][-12:]))
        else:
            if cur is not None:
                segs.append(cur)
            cur = {'s': i, 'e': i, 'm': [midi[i]], 'med': midi[i]} if ok else None
    if cur is not None:
        segs.append(cur)
    fps = asr / hop
    minlen = 0.12 if kind != 'voice' else 0.25
    seg_ok = [g for g in segs if (g['e'] - g['s'] + 1) / fps >= minlen]
    on_arr = np.array(sorted(onset_set)) if onset_set else np.array([10 ** 9])
    notes = []
    xs = mono(tgt)
    rs = mono(rest) if rest is not None else None
    prev_end = -1
    for g in segs:
        g['pe'] = prev_end
        prev_end = g['e']
    for g in seg_ok:
        ms = np.array(g['m'])
        root = float(np.median(ms))
        steady = float(np.std(ms))
        # the attack: the onset at or just before the voiced part (a plucked or struck note settles into its
        # pitch up to ~200 ms after the attack), but not before the previous note ended
        before = on_arr[(on_arr <= g['s'] + 2) & (on_arr >= max(g['pe'] - int(0.1 * fps), g['s'] - int(0.2 * fps)))]
        # of several onsets there (a note's end can click too), the one where the sound really rises
        a = int(max(before, key=lambda o: rms[min(nf - 1, o + 3)] / (rms[max(0, o - 2)] + 1e-9))) if len(before) else g['s']
        nxt = on_arr[on_arr > g['s'] + 3]
        stop = int(nxt[0]) if len(nxt) else nf - 1
        stop = min(stop, a + int(MAXLEN.get(kind, 4) * fps))
        # where it has rung out (or the next sound starts)
        w = rms[a:max(a + 1, min(stop, a + int(.15 * fps)))]
        pk = w.max()
        e = a + int(w.argmax()) + 1  # from the top of the attack until it has rung out
        while e < stop and rms[e] > pk * 10 ** (-42 / 20):  # rung out: 42 dB below its attack
            e += 1
        dur = (e - a) / fps
        cut = e >= stop - 1 and rms[min(e, nf - 1)] > pk * 10 ** (-30 / 20)  # still sounding when the next note came
        if dur < minlen:
            continue
        # clean start: what still sounds just before the attack (an earlier note ringing on)
        pre = rms[max(0, a - int(.04 * fps)):max(1, a - 1)]
        pre_db = 20 * np.log10((pre.max() if len(pre) else 0) / (pk + 1e-12) + 1e-6)
        s0 = int(a * hop * sr / asr); s1 = int(e * hop * sr / asr)
        st = s0 + int(0.04 * sr); seg = xs[st:min(s1, st + int(0.5 * sr))]
        hs, spec = harm_share(seg, sr, 440 * 2 ** ((root - 69) / 12))
        bleed_db = -60.0
        if rs is not None and spec is not None:
            rseg = rs[st:st + len(seg)]
            hs_r, spec_r = harm_share(rseg, sr, 440 * 2 ** ((root - 69) / 12))
            if spec_r is not None:
                Pt = spec[0][spec[2]].sum(); Pr = spec_r[0][spec_r[2]].sum()
                bleed_db = float(10 * np.log10((Pr + 1e-18) / (Pt + 1e-18)))  # band on this note's harmonics vs the note
        band_db = float(20 * np.log10((rrms[a:e].mean() + 1e-9) / (rms[a:e].mean() + 1e-9)))
        loud = float(20 * np.log10(pk + 1e-9))
        q = (4 * hs - 0.04 * max(0, bleed_db + 30) - 0.02 * max(0, band_db + 6) - 0.6 * min(steady, 1)
             - 0.04 * max(0, pre_db + 30) + 0.6 * min(dur, 1.5))
        notes.append({'s0': s0, 's1': s1, 'root': root, 'dur': dur, 'loud': loud, 'harm': hs, 'bleed': bleed_db,
                      'band': band_db, 'pre': pre_db, 'steady': steady, 'q': float(q), 'cut': bool(cut)})
    if log:
        log(f'{len(notes)} note candidates')
    return notes


RING = {'bass': 1.6, 'guitar': 2.2, 'piano': 3.0, 'keys': 1.6, 'voice': 0.0, 'other': 1.6}  # seconds a note may ring out


def ring_out(d, sr, f0, want, cut):
    """Natural ring-out (efterklang, Dary Dec 19) for a note that the next note or a muting hand cut short: the
    note's own last steady part is repeated with phase-matched crossfades and fades on at the note's own measured
    decay rate. Only its own recorded sound is used, never a synthesized one."""
    L = d.shape[1]
    if want <= L / sr + 0.05 or L < int(0.12 * sr):
        return d
    x = d.mean(0)
    hop = int(0.01 * sr)
    env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, L - hop, hop)])
    db = 20 * np.log10(env + 1e-9)
    k0 = len(db) // 3
    k1 = len(db)
    for i in range(max(4, len(db) // 4), len(db) - 4):
        if db[i] - db[i + 4] > 6:
            k1 = i
            break
    k0 = min(k0, max(0, k1 - 6))
    slope = np.polyfit(np.arange(k0, k1) * 0.01, db[k0:k1], 1)[0] if k1 - k0 > 3 else -12.0
    rate = float(np.clip(-slope, 6.0, 30.0))  # dB per second, as the note was dying away
    per = sr / f0
    end = L - int(0.02 * sr)  # leave out the very end (the next note may begin there)
    for i in range(max(4, len(db) // 4), len(db) - 4):  # the player muted the string: loop from before that
        if db[i] - db[i + 4] > 6:
            end = min(end, (i - 1) * hop)
            break
    if end < int(0.15 * sr):
        return d  # too little steady sound to continue from: leave the note as recorded
    # Continue the note with short grains of its own steady part (Hann windows, 50 % overlap). Each grain is
    # taken a random whole number of pitch periods back, so it lines up in phase with where it is placed: no repeating
    # loop (a short loop rings like a comb filter and sounds metallic, Dary Dec 19), no beating between grains.
    G = int(round(max(2, round(0.12 * sr / per)) * per))
    if G > end // 2:
        G = int(round(max(1, (end // 2) // per) * per))
    H = G // 2
    lo_src = max(int(0.06 * sr), end - int(0.35 * sr))
    total = int(want * sr)
    tail = np.zeros((d.shape[0], total + G), np.float32)
    tail[:, :end] = d[:, :end]
    win = (np.sin(np.pi * (np.arange(G) + 0.5) / G) ** 2).astype(np.float32)  # Hann: grains in phase add up to exactly 1
    fo = np.ones(end, np.float32)
    fo[end - H:] = np.cos(np.linspace(0, np.pi / 2, H)) ** 2  # the recorded part fades out under the first grain
    tail[:, :end] *= fo
    rng = np.random.default_rng(int(f0 * 100) % 2 ** 31)
    ref_lev = float(np.sqrt(np.mean(d[:, end - G:end] ** 2)) + 1e-9)
    pos = end - H
    while pos < total:
        kmax = int((pos - lo_src) // per)
        kmin = int(np.ceil((pos + G - end) / per))  # the grain must come from before 'end'
        if kmax < kmin:
            break
        k = int(rng.integers(kmin, kmax + 1))
        src = int(round(pos - k * per))
        if src < 0 or src + G > end:
            break
        g = d[:, src:src + G]
        lev = float(np.sqrt(np.mean(g ** 2)) + 1e-9)
        tail[:, pos:pos + G] += g * win * (ref_lev / lev)  # every grain at the level the note had at 'end': no flutter
        pos += H
    tail = tail[:, :total]
    # a string loses its high overtones faster than its fundamental: per frequency a faster fade, as in the recording
    n, hop2 = 2048, 512
    start = max(0, end - n)
    f = np.fft.rfftfreq(n, 1 / sr)
    out = tail.copy()
    for c in range(tail.shape[0]):
        S = stft(tail[c, start:], n, hop2)
        t = np.maximum(0, np.arange(len(S)) * hop2 / sr - (end - start) / sr - n / 2 / sr)
        r = rate + 12.0 * f / 1000.0  # dB per second
        S *= 10 ** (-np.outer(t, r) / 20)
        out[c, start:] = istft(S, tail.shape[1] - start, n, hop2)
    return out


def strengths(notes):
    """1, 2 or 3 strengths (soft / medium / hard), from how loud the notes were played."""
    if not notes:
        return 1, []
    L = np.array([n['loud'] for n in notes])
    spread = np.percentile(L, 90) - np.percentile(L, 10)
    n = 3 if (len(notes) >= 24 and spread > 9) else 2 if (len(notes) >= 10 and spread > 5) else 1
    cuts = [np.percentile(L, 100 * j / n) for j in range(1, n)]
    return n, cuts


def build_instrument(tgt, rest, sr, kind='other', clean=True, log=None):
    """Returns (audio (ch, total) float32, zones, report). zones follow the app's format:
    {off,len,root,nt,vi,vn,lr,q,bleed}; zones[0]['km'] = {lo, hi, map: [[zone index per key] per strength], shift: [[semitones]]}."""
    # light to play: mono unless the track is really stereo (a stem is mostly centred: then mono halves the memory)
    if tgt.shape[0] > 1:
        l, r = tgt[0].astype(np.float64), tgt[1].astype(np.float64)
        side = np.sum((l - r) ** 2) / (np.sum((l + r) ** 2) + 1e-12)
        if kind == 'bass' or side < 0.01:  # side 20 dB below mid
            tgt = tgt.mean(0, keepdims=True)
            rest = rest.mean(0, keepdims=True) if rest is not None else None
    notes = find_notes(tgt, rest, sr, kind, log)
    # only clean notes: one note sounding (most energy on its own harmonics: what is between them is leakage or
    # noise), steady pitch, not buried under the band, not started while an earlier note was still loud.
    # The best of these per pitch and strength is chosen by the quality score q (less band, cleaner start, longer).
    good = [n for n in notes if n['harm'] >= 0.85 and n['bleed'] <= 3 and n['steady'] < 0.35 and n['pre'] <= -3]
    if len(good) < 6:  # a dense or noisy part: accept a little more, but never notes drowned by the band
        good = [n for n in notes if n['harm'] >= 0.6 and n['bleed'] <= 6 and n['steady'] < 0.5]
    vn, cuts = strengths(good)
    for n in good:
        n['vi'] = int(sum(n['loud'] > c for c in cuts))
    best = {}
    for n in good:
        k = (int(round(n['root'])), n['vi'])
        if k not in best or n['q'] > best[k]['q']:
            best[k] = n
    pick = sorted(best.values(), key=lambda n: (n['root'], n['vi']))[:160]
    if not pick:
        return None, [], {'error': 'No clean single notes were found in this track.', 'candidates': len(notes)}
    # keep the whole instrument within BUDGET seconds: shorten the longest notes first (never below 0.6 s)
    lens = {id(n): max((n['s1'] - n['s0']) / sr, RING.get(kind, 1.6)) for n in pick}
    cap = max(lens.values())
    while sum(min(v, cap) for v in lens.values()) > BUDGET and cap > 0.6:
        cap -= 0.1
    for n in pick:
        n['s1'] = n['s0'] + int(min((n['s1'] - n['s0']) / sr, cap) * sr)
        n['ring'] = min(lens[id(n)], cap)
    ch = tgt.shape[0]
    pieces = []
    for n in pick:
        d = tgt[:, n['s0']:n['s1']].copy()
        f0 = 440 * 2 ** ((n['root'] - 69) / 12)
        if clean:
            if rest is not None:
                d = leak_gate(d, rest[:, n['s0']:n['s1']])
            if n['harm'] < 0.95:  # only when there is something between the harmonics to take away, and gently
                d = comb_clean(d, sr, f0, depth_db=8.0)
        d = ring_out(d, sr, f0, n['ring'], n.get('cut', False))
        fi = int(sr * .002); fo = min(int(sr * .12), d.shape[1] // 3)  # a soft end, like a string being let go
        d[:, :fi] *= np.linspace(0, 1, fi)
        d[:, -fo:] *= np.linspace(1, 0, fo)
        pk = np.abs(d).max() + 1e-9
        pieces.append((n, d))
    top = {}
    for n, d in pieces:
        r = float(np.sqrt(np.mean(d[:, :int(.3 * sr)] ** 2)))
        n['rms'] = r
        m = int(round(n['root'])); top[m] = max(top.get(m, 0), r)
    total = sum(d.shape[1] for _, d in pieces)
    audio = np.zeros((ch, total), np.float32)
    zones = []
    off = 0
    for n, d in pieces:
        audio[:, off:off + d.shape[1]] = d
        m = int(round(n['root']))
        zones.append({'off': off, 'len': d.shape[1], 'root': round(n['root'], 2), 'nt': m, 'vi': n['vi'], 'vn': vn,
                      'lr': round(min(1, n['rms'] / (top[m] or n['rms'])), 3), 'q': round(n['q'], 2), 'bleed': round(n['bleed'], 1),
                      'at': round(n['s0'] / sr, 3)})
        off += d.shape[1]
    # ---- full range: which real note plays each key
    reals = sorted({z['nt'] for z in zones})
    rg = RANGES.get(kind)
    lo, hi = rg if rg else (max(21, reals[0] - (3 if kind == 'voice' else 12)), min(108, reals[-1] + (3 if kind == 'voice' else 12)))
    lo = min(lo, reals[0]); hi = max(hi, reals[-1])
    km = {'lo': lo, 'hi': hi, 'map': [], 'shift': []}
    for k in range(vn):
        row, sh = [], []
        for m in range(lo, hi + 1):
            def cost(i):
                z = zones[i]; s = m - z['root']
                return abs(s) + (0.3 * s if s > 0 else 0) + 1.2 * abs(z['vi'] - k) - 0.15 * z['q']
            i = min(range(len(zones)), key=cost)
            row.append(i); sh.append(round(m - zones[i]['root'], 1))
        km['map'].append(row); km['shift'].append(sh)
    zones[0]['km'] = km
    filled = [m for j, m in enumerate(range(lo, hi + 1)) if all(abs(km['shift'][k][j]) >= 0.5 for k in range(vn))]
    far = [m for j, m in enumerate(range(lo, hi + 1)) if min(abs(km['shift'][k][j]) for k in range(vn)) > 4]
    rep = {'kind': kind, 'strengths': vn, 'candidates': len(notes), 'clean': len(good), 'real': [nn(m) for m in reals],
           'realCount': len(reals), 'zones': len(zones), 'range': [nn(lo), nn(hi)], 'keys': hi - lo + 1,
           'filled': len(filled), 'far': [nn(m) for m in far], 'bleedMedian': round(float(np.median([z['bleed'] for z in zones])), 1),
           'worstBleed': round(max(z['bleed'] for z in zones), 1), 'seconds': round(total / sr, 1), 'channels': ch,
           'mb': round(total * ch * 4 / 1e6, 1)}
    return audio, zones, rep


# ---------------------------------------------------------------- drums: one-shot kit
DRUMS = ['kick', 'snare', 'ch', 'oh', 'lt', 'ht', 'ride', 'crash']


def _bands(seg, sr):
    n = 4096
    P = np.abs(np.fft.rfft(seg[:n] * np.hanning(min(n, len(seg))), n)) ** 2 if len(seg) >= 256 else np.zeros(n // 2 + 1)
    f = np.fft.rfftfreq(n, 1 / sr)
    tot = P.sum() + 1e-18
    b = lambda a, c: P[(f >= a) & (f < c)].sum() / tot
    cen = float((P * f).sum() / tot)
    return {'low': b(20, 150), 'lowmid': b(150, 500), 'mid': b(500, 3000), 'high': b(5000, 20000), 'cen': cen}


def classify(seg, sr, decay):
    b = _bands(seg, sr)
    if b['low'] > 0.45 and b['cen'] < 1500:
        return 'kick'
    if b['high'] > 0.5 and b['cen'] > 5000:
        if decay > 1.0:
            return 'crash' if b['high'] > 0.7 else 'ride'
        return 'oh' if decay > 0.3 else 'ch'
    if (b['low'] + b['lowmid']) > 0.55 and b['cen'] < 1200 and decay > 0.25:
        return 'tom'
    return 'snare'


def drum_onsets(x, sr, hop=128):
    """Drum hits: the level jumps at least 9 dB above where it was just before, and is not far below the
    track's loudest hits. Steadier than spectral flux on a lone kick drum, whose low boom wobbles."""
    rms = frame_rms(x, frame=1024, hop=hop)  # 23 ms: a kick's low boom no longer ripples the level
    db = 20 * np.log10(rms + 1e-9)
    top = np.percentile(db, 99.5)
    back = int(0.05 * sr / hop)
    mn = np.array([db[max(0, i - back):max(1, i - 1)].min() for i in range(len(db))])
    rise = db - mn
    gap = int(0.04 * sr / hop)
    out = []
    i = 1
    while i < len(db) - 1:
        if rise[i] > 9 and db[i] > top - 40:
            j = i
            while j + 1 < len(db) and db[j + 1] > db[j]:
                j += 1  # to the top of the attack
            out.append(i)
            i = j + gap
        else:
            i += 1
    return np.array(out, int)


def hits_in(x, sr, others=None, maxlen=1.5, band=None):
    """Hits in one drum signal: start, length until it has died away or the next hit, loudness, and how much else
    sounds at the same time (other drums + the rest of the band) in dB."""
    hop = 128
    on = np.maximum(drum_onsets(x, sr, hop) - 4, 0)
    rms = frame_rms(x, frame=512, hop=hop)
    orms = frame_rms(others, frame=512, hop=hop) if others is not None else np.zeros_like(rms)
    brms = frame_rms(band, frame=512, hop=hop) if band is not None else None
    nf = min(len(rms), len(orms)); fps = sr / hop
    out = []
    for j, a in enumerate(on):
        nxt = on[j + 1] if j + 1 < len(on) else nf - 1
        if a >= nf - 3:
            continue
        lim = min(nxt, a + int(maxlen * fps), nf - 1)
        if lim - a < 3:
            continue
        w = rms[a:min(lim, a + int(.03 * fps)) + 1]
        pk = w.max(); pi = a + int(w.argmax())
        e = pi + 1  # from the top of the attack until it has died away
        while e < lim and rms[e] > pk * 10 ** (-42 / 20):
            e += 1
        dec = pi + 1
        while dec < e and rms[dec] > pk * 10 ** (-20 / 20):
            dec += 1
        dec = a + (dec - pi)
        pre = rms[max(0, a - int(.03 * fps)):max(1, a)]
        out.append({'s0': a * hop, 's1': e * hop, 'pk': float(20 * np.log10(pk + 1e-9)), 'decay': (dec - a) / fps,
                    'cut': nxt <= e + 1,  # stopped by the next hit before it died away
                    'over': float(20 * np.log10((orms[a:e].mean() + 1e-9) / (rms[a:e].mean() + 1e-9))),
                    'band': float(20 * np.log10((brms[a:e].mean() + 1e-9) / (rms[a:e].mean() + 1e-9))) if brms is not None else None,
                    'pre': float(20 * np.log10((pre.max() if len(pre) else 0) / (pk + 1e-12) + 1e-6))})
    if out:  # only real hits: within 36 dB of this drum's loudest hits (quiet leakage and noise make tiny 'hits')
        top = np.percentile([h['pk'] for h in out], 98)
        out = [h for h in out if h['pk'] > top - 30]
    return out


def band_parts(drums, sr):
    """Without the drum splitter: the drum track cut into low (kick, floor tom), mid (snare, toms) and high
    (hi-hat, cymbals) bands, so a snare is found even while the kick still booms. Samples are cut from the whole track."""
    x = mono(drums)
    S = stft(x, 2048, 512)
    f = np.fft.rfftfreq(2048, 1 / sr)
    out = {}
    for name, lo, hi in (('low', 20, 150), ('mid', 180, 4000), ('high', 6000, sr / 2)):
        out['band:' + name] = istft(S * ((f >= lo) & (f < hi))[None, :], len(x), 2048, 512)[None, :]
    return out


def build_kit(parts, sr, rest=None, log=None, full=None):
    """parts: {class: (ch, N)} from a drum-separation model (kick, snare, toms, hh, ride, crash) or {'drums': stem}.
    full: the whole drum track. A hit that sounds alone (the other drums quiet at that moment) is cut from the whole
    drum track, so it keeps everything the drum splitter may have lost; otherwise it is cut from the drum's own split track.
    Returns {track id: (audio (ch, total), zones, info)} with up to 3 strengths per drum."""
    if list(parts) == ['drums']:  # no drum splitter on this PC: find the hits band by band
        full = parts['drums']
        parts = band_parts(full, sr)
    names = list(parts)
    N = min(p.shape[1] for p in parts.values())
    ch = max(p.shape[0] for p in parts.values())
    M = {k: mono(parts[k][:, :N]) for k in names}
    restm = mono(rest[:, :N]) if rest is not None else np.zeros(N, np.float32)
    cands = {d: [] for d in DRUMS}
    full_m = mono(full[:, :N]) if full is not None else None
    gtop = max(20 * np.log10(np.percentile(np.abs(M[k]), 99.99) + 1e-9) for k in names)  # the loudest drum
    for k in names:
        split = not k.startswith('band:')
        others = sum(M[o] for o in names if o != k)  # the other drums (or the other bands of the drum track)
        for h in hits_in(M[k], sr, others, maxlen=2.5 if k in ('crash', 'ride', 'band:high') else 1.2, band=restm):
            if (split and h['pk'] < gtop - 42) or h['s1'] - h['s0'] < int(.03 * sr):
                continue  # a drum this song hardly has (or leakage into an empty drum track): no sample
            seg = M[k][h['s0']:h['s0'] + int(.08 * sr)]
            if k == 'kick':
                c = 'kick'
            elif k == 'snare':
                c = 'snare'
            elif k in ('hh', 'hihat', 'hi-hat'):
                c = 'oh' if h['decay'] > 0.3 else 'ch'
            elif k == 'toms':
                c = 'tom'
            elif k in ('ride', 'crash'):
                c = k
            elif k == 'band:low':
                c = 'kick'
            elif k == 'band:high':
                c = 'crash' if h['decay'] > 1.0 else 'oh' if h['decay'] > 0.3 else 'ch'
            elif k == 'band:mid':  # snare or tom: a tom rings low and long, a snare is brighter and short
                c = 'tom' if (h['decay'] > 0.35 and _bands(seg, sr)['cen'] < 700) else 'snare'
            else:
                c = classify(seg, sr, h['decay'])
            if c == 'tom':
                b = _bands(seg, sr); h['tomlow'] = b['low'] / (b['low'] + b['lowmid'] + 1e-9)
            # other drums at the same moment are fine (they are on their own tracks); much louder = this is leakage of them
            h['over'], h['odr'] = h['band'], (h['over'] if split else -30.0)  # frequency bands overlap in time by nature
            h['q'] = -0.08 * max(0, h['over'] + 20) - 0.05 * max(0, h['odr'] + 15) - 0.05 * max(0, h['pre'] + 30) - (1.5 if h['cut'] else 0) + 0.3 * min(h['decay'], 1)
            h['src'] = k
            h['split'] = split
            (cands['lt'] if c == 'tom' else cands[c]).append(h)
    # toms: lower half -> low tom, upper half -> high tom
    toms = cands['lt']
    if len(toms) > 1:
        med = np.median([t['tomlow'] for t in toms])
        cands['lt'] = [t for t in toms if t['tomlow'] >= med]
        cands['ht'] = [t for t in toms if t['tomlow'] < med]
    kit = {}
    for d in DRUMS:
        # from the drum splitter each drum is already on its own track, so other drums hitting at the same moment
        # only matter as possible leakage (lenient); from the whole drum track they would be IN the sample (strict)
        # a clean hit sounds like this drum's typical hit: its spectrum is compared with the median of all its hits.
        # Leakage (a guitar chord, a cymbal from another track, a second drum) makes it differ.
        C = cands[d]
        if len(C) < 3:
            continue  # one or two 'hits' are more likely leakage than a drum the song really has
        src = parts
        def lspec(h):
            p = M[h['src']][h['s0']:h['s0'] + int(.12 * sr)]
            P = np.abs(np.fft.rfft(p * np.hanning(len(p)), 4096))[:1500] ** 2  # up to ~16 kHz
            B = np.add.reduceat(P, np.unique(np.geomspace(1, 1499, 48).astype(int)))  # log-spaced bands
            return np.log10(B + 1e-12)
        S = np.array([lspec(h) for h in C])
        tmpl = np.median(S, 0)
        for h, v in zip(C, S):
            h['sim'] = float(np.corrcoef(v, tmpl)[0, 1]) if np.std(v) > 0 else 0
            h['q'] += 3 * h['sim']
        ok = lambda h, x: h['sim'] >= 0.9 - x and h['odr'] <= 20 + 50 * x
        hs = [h for h in C if ok(h, 0) and h['pre'] <= -12 and not h['cut']] or [h for h in C if ok(h, .1) and h['pre'] <= -6]
        if not hs:
            continue
        L = np.array([h['pk'] for h in hs])
        vn = 3 if len(hs) >= 12 and np.ptp(L) > 8 else 2 if len(hs) >= 5 and np.ptp(L) > 4 else 1
        cuts = [np.percentile(L, 100 * j / vn) for j in range(1, vn)]
        pick = {}
        for h in hs:
            vi = int(sum(h['pk'] > c for c in cuts))
            if vi not in pick or h['q'] > pick[vi]['q']:
                pick[vi] = h
        chunks, zones, off = [], [], 0
        for vi in sorted(pick):
            h = pick[vi]
            alone = full is not None and (not h['split'] or h['odr'] <= -25)
            p = full if alone else parts[h['src']]
            seg = p[:, h['s0']:h['s1']].astype(np.float32).copy()
            h['from'] = 'drum track (hit alone)' if alone or not h['split'] else 'split ' + h['src']
            if seg.shape[0] < ch:
                seg = np.vstack([seg] * ch)[:ch]
            fo = min(int(sr * .03), seg.shape[1] // 2)
            seg[:, -fo:] *= np.linspace(1, 0, fo)
            chunks.append(seg)
            zones.append({'off': off, 'len': seg.shape[1], 'root': 60, 'vi': vi, 'vn': vn, 'bleed': round(h['over'], 1),
                          'at': round(h['s0'] / sr, 3), 'from': h['from']})
            off += seg.shape[1]
        audio = np.concatenate(chunks, axis=1)
        top = max(float(np.sqrt(np.mean(c[:, :int(.05 * sr)] ** 2))) for c in chunks) + 1e-9
        for z, c in zip(zones, chunks):
            z['lr'] = round(min(1.0, float(np.sqrt(np.mean(c[:, :int(.05 * sr)] ** 2))) / top), 3)
        kit[d] = (audio, zones, {'hits': len(cands[d]), 'clean': len(hs), 'strengths': vn,
                                 'bleed': round(max(z['bleed'] for z in zones), 1), 'from': sorted({z['from'] for z in zones})})
        if log:
            log(f'{d}: {len(hs)} clean of {len(cands[d])} hits, {vn} strengths')
    return kit

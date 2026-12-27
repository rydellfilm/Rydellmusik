"""Split a song into as many instruments as it has: BS-RoFormer "MVSep Mega 53 stems" (ZFTurbo, MIT, github.com/ZFTurbo/Music-Source-Separation-Training v1.0.21).

The heavy part of the model is shared by all instruments, so it runs once per piece of the song, and every instrument's own small part is run on that result, one at a time.
The model answers for one instrument at a time, so its answers overlap (a synth can be in "synth", "keys" and "strings"). Here they are made into tracks that add up to the song exactly:
  1. singing, drums, bass and guitars are taken as the model gives them, and what is left of the song is "the rest";
  2. each of those is shared out between its own instruments (drums: kick, snare ...; the rest: piano, organ, synth, strings ...) after how strongly each one answers at every pitch and moment.
So no sound is lost and none is in two tracks. An instrument that is hardly in the song is not given a track of its own: its little sound goes to the group's "other" track.

Run by the Python of the "cleanest" install (audio-separator, for its BSRoformer class):  python mega_sep.py in.wav model.ckpt model.yaml outdir [--raw]
Writes outdir/<track>.wav, <track>.flac, <vocals, drums, bass, guitar, piano, other>.sum.flac (the tracks of each kind added up) and outdir/tracks.json ({name, level under the song in dB, part of the song it plays in}). --raw writes the model's own answers instead (for measuring). Prints "progress 0.xx"."""
import argparse, json, os, shutil, sys, tempfile, time
import numpy as np

# track: the instruments of the model that make it up. "*" is what the group's own instruments leave over.
GROUPS = [
    ('vocal', {'lead vocals': ['lead-vocal'], 'backing vocals': ['back-vocal']}, None),
    ('drums', {'kick': ['kick'], 'snare': ['snare'], 'toms': ['toms'], 'hi-hat': ['hh'], 'percussion': ['percussion', 'congas', 'tambourine', 'triangle', 'timpani']}, 'cymbals'),
    ('bass', {'bass': ['bass']}, None),
    ('guitar', {'electric guitar': ['electric-guitar'], 'acoustic guitar': ['acoustic-guitar']}, None),
    (None, {'piano': ['piano', 'digital-piano', 'harpsichord'], 'organ': ['organ', 'accordion', 'harmonica'], 'synth': ['synth'], 'strings': ['strings'],
            'brass': ['brass', 'saxophone'], 'wind': ['wind'], 'bells': ['bells', 'glockenspiel', 'marimba', 'wind-chimes'], 'plucked': ['banjo', 'mandolin', 'ukulele', 'dobro', 'sitar', 'harp']}, 'other'),
]
QUIET = -28          # dB under the song: a track weaker than this over the whole song is mostly leakage from the others
QUIET_DRUM = -16     # dB under all the drums: a hi-hat is weak next to a loud song and still real


def tidy(acc, ref, sr):
    """Which tracks are real. The sound of the others goes to the track it belongs with, so that nothing is lost. acc: {track: samples x 2}, changed in place."""
    db = lambda z: 10 * float(np.log10(float((np.asarray(z) ** 2).mean()) + 1e-14)); keep = []
    h = sr // 40; env = lambda z: np.sqrt((np.asarray(z)[:len(z) // h * h].reshape(-1, h * 2) ** 2).mean(1))
    if len(acc['toms']) > sr * 4:  # a deep kick is often heard as kick and toms at once. Toms are for fills: "toms" that go on through the whole song are the kick and the snare
        k, s, t = env(acc['kick']), env(acc['snare']), env(acc['toms']); w = 80; n = len(t) // w * w  # 2 seconds at a time
        big = lambda v: v[:n].reshape(-1, w).max(1); beat = big(k + s + t) > .15 * max(float((k + s + t).max()), 1e-9); strong = big(t) > .3 * float(np.percentile(big(t), 90) if n else 0)
        if n and t.max() > 1e-5 and (strong & beat).sum() > .65 * beat.sum():
            at = (np.arange(len(t)) + .5) * h; part = np.interp(np.arange(len(acc['toms'])), at, k ** 2 / (k ** 2 + s ** 2 + 1e-12)).astype('float32')[:, None]
            acc['kick'] += acc['toms'] * part; acc['snare'] += acc['toms'] * (1 - part); acc['toms'][:] = 0
    for grp, tracks, rest in GROUPS:
        mine = list(tracks) + ([rest] if rest else []); level = {q: db(acc[q]) - ref for q in mine}; home = rest or max(mine, key=level.get)
        limit = min(QUIET, 10 * np.log10(sum(10 ** (v / 10) for v in level.values())) + QUIET_DRUM) if grp == 'drums' else QUIET
        for q in mine:
            if q == home: continue
            if level[q] < limit: acc[home] += acc[q]
            else: keep.append(q)
        if grp and db(acc[home]) - ref < QUIET: acc['other'] += acc[home]  # no drums, or no guitar, in this song
        else: keep.append(home)
    return [q for q in acc if q in keep]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('ckpt'); ap.add_argument('yaml'); ap.add_argument('out')
    ap.add_argument('--raw', action='store_true'); ap.add_argument('--hop', type=float, default=8.0); ap.add_argument('--threads', type=int, default=0); ap.add_argument('--bf16', action='store_true')
    a = ap.parse_args()
    import soundfile as sf, torch, yaml
    from audio_separator.separator.uvr_lib_v5.roformer.bs_roformer import BSRoformer
    if a.threads: torch.set_num_threads(a.threads)

    class L(yaml.SafeLoader): pass
    L.add_constructor('tag:yaml.org,2002:python/tuple', lambda l, n: tuple(l.construct_sequence(n)))
    with open(a.yaml, encoding='utf-8') as fh: cfg = yaml.load(fh, L)
    m = cfg['model']; names = cfg['training']['instruments']
    need = names if a.raw else [q for g, t, _ in GROUPS for q in ([g] if g else []) + [i for v in t.values() for i in v]]
    need = list(dict.fromkeys(need))
    sd = torch.load(a.ckpt, map_location='cpu', weights_only=True); sd = sd.get('state', sd.get('state_dict', sd))
    skip = ('use_torch_checkpoint', 'skip_connection', 'num_stems')
    net = BSRoformer(**{k: v for k, v in m.items() if k not in skip}, num_stems=1).eval()
    heads = {q: {} for q in need}
    for k, v in sd.items():
        if k.startswith('mask_estimators.'):
            _, i, rest = k.split('.', 2)
            if names[int(i)] in heads: heads[names[int(i)]][rest] = v
    miss, extra = net.load_state_dict({k: v.float() for k, v in sd.items() if not k.startswith('mask_estimators.')}, strict=False)
    if extra or any(not k.startswith('mask_estimators.') for k in miss): sys.exit('the model file does not fit this version of audio-separator')
    del sd
    head = net.mask_estimators[0]

    x, sr = sf.read(a.src, dtype='float32', always_2d=True)
    if sr != 44100: sys.exit('44.1 kHz expected')
    x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
    lv = float(np.sqrt((x ** 2).mean())); g = 0.1 / lv if lv > 1e-5 else 1.0; x = x * g  # a quiet recording is lifted to the level the model was taught on
    N = len(x); C = int(cfg['audio']['chunk_size']); H = int(a.hop * sr); ov = C - H
    ramp = np.ones(C, 'float32'); ramp[:ov] = (np.arange(ov) + .5) / ov; ramp[-ov:] = ramp[:ov][::-1]
    out = need if a.raw else [n for _, t, r in GROUPS for n in list(t) + ([r] if r else [])]
    os.makedirs(a.out, exist_ok=True); tmp = tempfile.mkdtemp(dir=a.out)
    acc = {s: np.memmap(os.path.join(tmp, s), 'float32', 'w+', shape=(N, 2)) for s in out}
    pad = np.concatenate([np.zeros((ov, 2), 'float32'), x, np.zeros((C, 2), 'float32')]); starts = list(range(0, N + ov, H)); win = net.stft_window_fn(); t0 = time.time()

    def share(whole, tracks, rest, ans):
        """The sound of a group, split between its tracks after how strongly each answers."""
        w = {n: sum(ans[i].abs() ** 2 for i in v) for n, v in tracks.items()}
        if rest: w[rest] = (whole.abs() - sum(v.sqrt() for v in w.values())).clamp(min=0) ** 2
        s = sum(w.values()); one = next(iter(tracks)) if not rest else rest
        return {n: whole * torch.where(s > 1e-12, v / s.clamp(min=1e-12), torch.full_like(s, float(n == one))) for n, v in w.items()}

    with torch.inference_mode():
        for n, i in enumerate(starts):
            c = torch.from_numpy(pad[i:i + C].T.copy()); c = torch.nn.functional.pad(c, (0, C - c.shape[1]))
            if float(c.abs().max()) > 1e-5:
                X = torch.stft(c, **net.stft_kwargs, window=win, return_complex=True); s, f, t = X.shape  # channel, pitch, time
                S = torch.view_as_real(X).permute(1, 0, 2, 3).reshape(f * s, t, 2)
                y = net.band_split(S.permute(1, 0, 2).reshape(1, t, -1))
                with torch.autocast('cpu', torch.bfloat16, enabled=a.bf16):  # --bf16: twice as fast on new server processors, the same sound within -30 to -48 dB
                    for tt, ff in net.layers:  # in small batches: a third faster than all at once
                        b, T, F, D = y.shape
                        y = torch.cat([tt(z) for z in y.permute(0, 2, 1, 3).reshape(b * F, T, D).split(4)]).reshape(b, F, T, D).permute(0, 2, 1, 3)
                        y = torch.cat([ff(z) for z in y.reshape(b * T, F, D).split(64)]).reshape(b, T, F, D)
                y = net.final_norm(y.float()); ans = {}
                for q in need:
                    head.load_state_dict(heads[q])
                    ans[q] = X * torch.view_as_complex(head(y)[0].reshape(t, f, s, 2).contiguous()).permute(2, 1, 0)
                if a.raw: got = ans
                else:
                    got = {}; left = X
                    for grp, tracks, rest in GROUPS:
                        whole = ans[grp] if grp else left
                        if grp: left = left - whole
                        got.update(share(whole, tracks, rest, ans))
                k = i - ov; lo = max(0, -k); hi = min(C, N - k)
                for q in out: acc[q][k + lo:k + hi] += torch.istft(got[q], **net.stft_kwargs, window=win, length=C).numpy().T[lo:hi] * ramp[lo:hi, None]
            print('progress %.3f' % ((n + 1) / len(starts)), flush=True)

    db = lambda e: 10 * float(np.log10(e + 1e-14)); ref = db(float((x ** 2).mean()))
    keep = list(out) if a.raw else tidy(acc, ref, sr)
    info = []
    for q in keep:
        z = np.asarray(acc[q]); sec = np.array([float((z[k:k + sr] ** 2).mean()) for k in range(0, N, sr)]); top = sec.max() if len(sec) else 0
        info.append({'name': q, 'db': round(db(float((z ** 2).mean())) - ref, 1), 'plays': round(float((sec > max(top * .003, 1e-9)).mean()), 2)})
        sf.write(os.path.join(a.out, q + '.wav'), z / g, sr, subtype='PCM_24')
        if not a.raw: sf.write(os.path.join(a.out, q + '.flac'), z / g, sr, subtype='PCM_16')  # a third of the size, to keep in a song file
    fam = {q: n for n, (_, t, r) in zip(('vocals', 'drums', 'bass', 'guitar', 'other'), GROUPS) for q in list(t) + ([r] if r else [])}; fam['piano'] = 'piano'
    for name in () if a.raw else dict.fromkeys(fam.values()):  # added up to the few tracks the rest of the app reads: all the singing, the whole kit ...
        own = [q for q in keep if fam[q] == name]
        if own: sf.write(os.path.join(a.out, name + '.sum.flac'), sum(np.asarray(acc[q]) for q in own) / g, sr, subtype='PCM_16')
    for q in list(acc): acc[q]._mmap.close()
    shutil.rmtree(tmp)
    with open(os.path.join(a.out, 'tracks.json'), 'w', encoding='utf-8') as fh: json.dump(info, fh)
    print('done %.0f s for %.0f s of music' % (time.time() - t0, N / sr), flush=True)


if __name__ == '__main__':
    main()

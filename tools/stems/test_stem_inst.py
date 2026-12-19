"""Self-test for stem_inst.py (instrument and drum kit from a separated track). Synthetic sounds only, no downloads.
Run: python tools/stems/test_stem_inst.py   (exit code 1 on failure; npm run check runs it when python + numpy exist)"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stem_inst as si

SR = 44100
rng = np.random.default_rng(7)


def note(m, dur, amp):
    t = np.arange(int(dur * SR)) / SR
    f = 440 * 2 ** ((m - 69) / 12)
    x = sum((0.6 ** k) * np.sin(2 * np.pi * f * (k + 1) * t) for k in range(8))
    return (amp * x * np.exp(-t * 2.5) * np.minimum(1, t / 0.003)).astype(np.float32)


def place(buf, x, t):
    s = int(t * SR); buf[s:s + len(x)] += x[:len(buf) - s]


def test_instrument():
    N = int(24 * SR)
    tgt = np.zeros(N, np.float32); rest = np.zeros(N, np.float32)
    plan = []
    t = 0.2
    for i, m in enumerate([33, 36, 38, 40, 43, 45, 33, 36, 38, 40, 43, 45, 47, 35]):
        amp = 0.5 if i % 2 else 0.12
        place(tgt, note(m, 0.7, amp), t); plan.append(m); t += 0.8
    # the band: a chord the bass must not be confused with, and drum-like noise bursts as leakage risk
    for k in range(20):
        place(rest, (rng.standard_normal(int(.05 * SR)) * .2 * np.exp(-np.arange(int(.05 * SR)) / 400)).astype(np.float32), 0.6 + k * 1.1)
    for m in (60, 64, 67):
        place(rest, note(m, 3, .05), 14)
    tgt += rest * 0.01  # a little leakage, as after a real separation
    audio, zones, rep = si.build_instrument(tgt[None], rest[None], SR, 'bass')
    assert audio is not None, rep
    got = sorted({z['nt'] for z in zones})
    assert set(got) <= set(plan), ('found notes that were never played', got)
    assert len(got) >= 7, ('too few real notes', got)
    for z in zones:
        assert abs(z['root'] - round(z['root'])) < 0.2, ('out of tune', z['root'])
    assert rep['strengths'] >= 2, ('soft and hard notes not told apart', rep)
    km = zones[0]['km']
    assert km['lo'] <= 28 and km['hi'] >= 67, ('range not covered', km['lo'], km['hi'])
    for row in km['map']:
        assert len(row) == km['hi'] - km['lo'] + 1 and all(0 <= i < len(zones) for i in row)
    real = {z['nt'] for z in zones}
    for j, m in enumerate(range(km['lo'], km['hi'] + 1)):  # a key with a real note plays that note itself
        if m in real:
            assert min(abs(r[j]) for r in km['shift']) < 0.5, ('real note not used for its own key', m)
    print('instrument ok:', rep['realCount'], 'notes', rep['real'], rep['strengths'], 'strengths, range', rep['range'])


def test_kit():
    N = int(16 * SR)
    drums = np.zeros(N, np.float32); rest = np.zeros(N, np.float32)
    tt = np.arange(int(.4 * SR)) / SR
    kick = (np.sin(2 * np.pi * (50 * tt + 60 * (1 - np.exp(-tt * 30)) / 30)) * np.exp(-tt * 9)).astype(np.float32)
    sn = (rng.standard_normal(len(tt)) * np.exp(-tt * 18) * .6).astype(np.float32)
    S = np.fft.rfft(rng.standard_normal(int(.08 * SR)))
    S[:int(len(S) * 0.35)] = 0
    hat = (np.fft.irfft(S, int(.08 * SR)) * np.exp(-np.arange(int(.08 * SR)) / SR * 60) * .5).astype(np.float32)
    for b in range(8):
        t0 = 0.1 + b * 1.8
        place(drums, kick * (1 if b % 2 else .5), t0)
        place(drums, sn * (1 if b % 3 else .4), t0 + 0.9)
        for e in range(4):
            place(drums, hat * (.6 + .4 * (e % 2)), t0 + 0.45 * e + 0.22)
    kit = si.build_kit({'drums': drums[None]}, SR, rest[None])
    assert 'kick' in kit and 'snare' in kit and ('ch' in kit or 'oh' in kit), ('drums missing', sorted(kit))
    for d, (a, zones, info) in kit.items():
        assert a.shape[1] == sum(z['len'] for z in zones) and all(z['len'] > SR * .02 for z in zones), d
    print('kit ok:', {d: v[2]['strengths'] for d, v in kit.items()})


if __name__ == '__main__':
    test_instrument()
    test_kit()
    print('stem_inst: all ok')

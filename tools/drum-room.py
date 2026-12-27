# Makes public/samples/drumroom/room.ogg: the room the acoustic kits play in (src/drummics.js makeRoom). Dary 27 Dec: "trummorna för torra"; the clip with this room was approved.
# The DRS kit's real room mics (16 dB up) and its overheads in a slightly larger room are what the approved clip added to the kit. This finds the one impulse that turns the
# ready mix into that, so every kit can have the same room for one convolver: the real room's first reflections, then an even tail (its own tail drowns in noise).
# Input: four recordings of the same bars from the app (Rock, Rock kit (DRS)), 48 kHz: the ready mix, and close / overhead / room mics alone.
# Usage: drum-room.py mix.wav close.wav oh.wav room.wav out.wav   then: ffmpeg -i out.wav -c:a libopus -b:a 160k room.ogg   (the printed peak is RG in drummics.js)
import sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, lfilter

SR = 48000; rs = np.random.default_rng(4)
rms = lambda x: np.sqrt((x ** 2).mean()); db = lambda v: 10 ** (v / 20)


def eq(x, bands):
    for t, f, q, *g in bands:
        w = 2 * np.pi * f / SR; c = np.cos(w); al = np.sin(w) / 2 / q; A = 10 ** ((g[0] if g else 0) / 40)
        b, a = {'pk': ([1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]), 'lp': ([(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]),
                'hp': ([(1 + c) / 2, -1 - c, (1 + c) / 2], [1 + al, -2 * c, 1 - al])}[t]
        x = lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
    return x


def tail(T, pre, lo, hi, early):  # even noise tail with a few early reflections
    n = int(T * 1.3 * SR); t = np.arange(n) / SR; h = np.zeros((n, 2))
    for c in (0, 1):
        x = eq(rs.normal(size=n) * np.exp(-6.9 * t / T) * np.minimum(1, t / .018), [('hp', lo, .7), ('lp', hi, .6)]); h[:, c] = x / np.sqrt((x ** 2).sum())
        for k in range(8): h[int(SR * (.004 + .0055 * k + rs.uniform(0, .004))), c] += early * (-1) ** k * (.9 - .09 * k)
    return np.vstack([np.zeros((int(pre * SR), 2)), h])


def onset(x):
    return x[np.where(abs(x).max(1) > abs(x).max() * .1)[0][0] - 960:]


mix, close, oh, room = [onset(sf.read(f)[0]) for f in sys.argv[1:5]]; N = min(map(len, (mix, close, oh, room))); mix, close, oh, room = [x[:N] for x in (mix, close, oh, room)]
close = eq(close, [('pk', 180, .8, -3), ('pk', 380, 1, -3), ('pk', 4200, .8, 3)]); oh = eq(oh, [('hp', 110, .7), ('pk', 200, .8, -4), ('pk', 9000, .7, 4)])
room = eq(room, [('hp', 45, .7), ('pk', 170, .8, -2), ('pk', 5000, .6, 4)])
conv = lambda x, h: np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in (0, 1)], 1)
big = conv(oh * db(4) + room * db(16) + close * db(-8), tail(1.1, .018, 160, 7000, .3))
wet = room * (rms(close) * db(-4) / rms(room)) + big * (rms(close) * db(-9) / rms(big))
M = np.repeat(mix.mean(1)[:, None], 2, 1); n = 2 ** 20; F = np.fft.rfft(M[:, 0], n); P = abs(F) ** 2; L = int(1.25 * SR)
h = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], n) * F.conj() / (P + P.mean() * .02), n)[:L] for c in (0, 1)], 1)
t = np.arange(L) / SR; h *= np.where(t < .06, 1, np.exp(-(t - .06) * 14))[:, None]
T = tail(.95, .014, 120, 9000, .2); T = np.vstack([T, np.zeros((max(0, L - len(T)), 2))])[:L]
H = eq(h / rms(conv(M, h)) + .6 * T / rms(conv(M, T)), [('pk', 1500, .6, 2), ('pk', 4500, .5, 5), ('pk', 9000, .6, 4)])
H *= rms(mix) / rms(conv(M, H)); f = int(.15 * SR); H[-f:] *= np.linspace(1, 0, f)[:, None]
print('peak (RG = this / .9):', abs(H).max()); sf.write(sys.argv[5], H / abs(H).max() * .9, SR)

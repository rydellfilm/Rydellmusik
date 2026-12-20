# Recorded electric basses for Pulse 16 (Dary 20 Dec: "alla basar utom stand up suger", wants tough, rhythmic music).
# Source: Karoryfer "Black And Blue Basses" (CC0), two real 5-string basses, every semitone recorded:
#   darkblack = Washburn AB-95, played with the fingers, neck pickup; 4 strengths, staccato (short, muted by the hand)
#   babyblue  = Thunderbird-shaped bass, played with a pick, bridge pickup; 2 strengths, 8 takes of the loud one
# Writes one Opus file per semitone E1-G3 (MIDI 28-55), same layout as public/samples/rockbass (src/jbass.js reads it):
#   m<midi>_p_rr<1|2>.ogg  soft layer   m<midi>_f_rr<1|2>.ogg  hard layer   m<midi>_st_rr<1|2>.ogg  short notes (< 0.16 s)
# Sets:
#   bassfinger   finger bass DI, studio EQ                      bassfdrive  finger bass DI + Tech21 dUg capture (parallel blend)
#   basspick     pick bass DI, studio EQ                        basspdrive  pick bass DI + Tech21 dUg capture (parallel blend)
#   basspmute    pick bass, palm-muted: the real picked note damped by the hand after ~0.1 s (fast decay + top end gone)
# The dUg is a real bass preamp pedal (Doug Pinnick's), captured with Neural Amp Modeler (pelennor2170/NAM_models, GPL-3 collection;
# capture by Jason Z). Pre-rendered here, the browser only plays recordings.
# Files named by Karoryfer one octave above sounding pitch (darkblack_e2 = E1 = 41.2 Hz, checked by autocorrelation).
# Usage: bass-samples.py <dir with the downloaded wavs> <nam render binary> <dUg .nam> <out public/samples>
import os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from pedalboard import Pedalboard, HighpassFilter, LowpassFilter, LowShelfFilter, HighShelfFilter, PeakFilter

DL, NAMR, DUG, OUT = sys.argv[1:5]
SR = 48000
NN = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
fname = lambda m: NN[m % 12] + str(m // 12)  # Karoryfer name of sounding midi m (one octave up)


def rd(p):
    x, sr = sf.read(p, dtype='float32')
    x = x.mean(1) if x.ndim > 1 else x
    return resample_poly(x, 160, 147).astype(np.float32) if sr == 44100 else x


def trim(x, maxd, fade=.6):
    a = np.abs(x); on = int(np.argmax(a > a.max() * .03)); x = x[max(0, on - int(.0015 * SR)):]  # cut the ~25 ms of finger noise before the note: plays on time
    n = min(len(x), int(maxd * SR)); x = x[:n].copy()
    f = min(int(fade * SR), n // 2)
    if n == int(maxd * SR):
        x[-f:] *= np.linspace(1, 0, f) ** 2
    return x


def enc(x, path, br='64k'):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = x / (np.abs(x).max() + 1e-9) * .9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', br, path],
                   input=x.astype(np.float32).tobytes(), check=True)


# studio EQ: tight low end (no rumble under 35 Hz), less boxiness at 250 Hz, string definition at 2.5-2.8 kHz (the raw DI was 8 dB darker there than the approved Rock bass)
eq_f = Pedalboard([HighpassFilter(35), LowShelfFilter(80, 1.5, .7), PeakFilter(250, -3, 1), PeakFilter(800, 2, 1), PeakFilter(2500, 6, .8), LowpassFilter(8000)])
eq_p = Pedalboard([HighpassFilter(38), LowShelfFilter(80, 2, .7), PeakFilter(300, -3, 1), PeakFilter(1200, 2, 1), PeakFilter(2800, 6, .8), LowpassFilter(9000)])
eq_drive = Pedalboard([HighpassFilter(45), PeakFilter(500, -2, 1), LowpassFilter(5000)])
SETS = {  # set: (bass, {layer: (source layer, takes)})
    'bassfinger': ('darkblack', {'p': ('mp', (1, 2)), 'f': ('f', (1, 2)), 'st': ('stac', (1, 2))}),
    'basspick': ('babyblue', {'p': ('f', (1, 2)), 'f': ('ff', (1, 2)), 'st': ('ff', (3, 4))}),
}


def src(bass, m, lay, r):
    d = 'stac' if lay == 'stac' else 'reg'
    return f'{DL}/{bass}_{fname(m)}_{lay}_rr{r}.wav'


def mute(x):  # palm mute: the picked attack stays, the hand stops the string (fast decay), the top end goes first
    n = len(x); t = np.arange(n) / SR
    env = np.where(t < .06, 1.0, np.exp(-(t - .06) / .09)).astype(np.float32)
    y = Pedalboard([LowpassFilter(1400), PeakFilter(120, 2, .8)])(x[None], SR)[0]
    k = int(.012 * SR); mix = np.ones(n, np.float32); mix[:k] = np.linspace(0, 1, k)  # the first 12 ms keep the full pick click
    return (x * (1 - mix) + y * mix) * env


tmp = tempfile.mkdtemp()
for out, (bass, lays) in SETS.items():
    eq = eq_f if bass == 'darkblack' else eq_p
    di_items, seg, pos = [], [], 0
    gap = int(4.2 * SR)
    for m in range(28, 56):
        for lay, (sl, takes) in lays.items():
            for i, r in enumerate(takes):
                x = trim(rd(src(bass, m, sl, r)), 4.0 if lay != 'st' else 1.0, .8 if lay != 'st' else .12)
                if lay == 'st' and sl != 'stac':
                    x = x[:int(.3 * SR)] * np.r_[np.ones(int(.12 * SR)), np.linspace(1, 0, int(.18 * SR)) ** 2][:len(x)].astype(np.float32)  # pick bass: a short note, stopped by the hand
                y = eq(x[None], SR)[0]
                enc(y, f'{OUT}/{out}/m{m}_{lay}_rr{i + 1}.ogg')
                buf = np.zeros(gap, np.float32); buf[:len(x)] = x / (np.abs(x).max() + 1e-9) * (.35 if lay != 'p' else .22)  # DI level into the pedal
                seg.append(buf); di_items.append((m, lay, i + 1, pos, len(x))); pos += gap
                if bass == 'babyblue' and lay in ('p', 'f'):
                    enc(eq(mute(trim(x, .6, .05))[None], SR)[0], f'{OUT}/basspmute/m{m}_{lay}_rr{i + 1}.ogg')
                    if lay == 'f':
                        enc(eq(mute(trim(x, .25, .05))[None], SR)[0], f'{OUT}/basspmute/m{m}_st_rr{i + 1}.ogg')
    print(out, 'DI done', flush=True)
    di = np.concatenate(seg)
    sf.write(f'{tmp}/di.wav', di, SR, subtype='FLOAT')
    subprocess.run([NAMR, DUG, f'{tmp}/di.wav', f'{tmp}/amp.wav'], check=True, capture_output=True)
    y, _ = sf.read(f'{tmp}/amp.wav', dtype='float32')
    y = y.mean(1) if y.ndim > 1 else y
    dout = 'bassfdrive' if bass == 'darkblack' else 'basspdrive'
    for m, lay, r, p, n in di_items:
        dry = di[p:p + n] / (np.abs(di[p:p + n]).max() + 1e-9)
        wet = y[p:p + n] / (np.abs(y[p:p + n]).max() + 1e-9)
        mixd = .45 * eq(dry[None], SR)[0] + .75 * eq_drive(wet[None], SR)[0]  # a real rig: clean low end under the pedal's grind
        enc(mixd, f'{OUT}/{dout}/m{m}_{lay}_rr{r}.ogg')
    print(dout, 'done', flush=True)

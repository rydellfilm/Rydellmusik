# Mix the rock demo like a studio session: multi-mic drums (close + overheads + room), amped guitars (NAM captures), bass DI + drive.
import sys, json, subprocess, os
import numpy as np, soundfile as sf, pyloudnorm as pyln
from pedalboard import (BrickwallLimiter, Pedalboard, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter, Compressor,
                        Gain, Reverb, Limiter, Distortion)

SR = 48000
O = sys.argv[1]
CFG = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
NAMR = '/home/user/dl/namcore/b/tools/render'
NAMD = '/home/user/dl/nam/'
meter = pyln.Meter(SR)


def rd(n):
    x, _ = sf.read(f'{O}/{n}.wav', dtype='float32')
    return x


def run(chain, x):
    return chain(x.astype(np.float32), SR)


def pan(x, p):  # constant power, p -1..1
    a = (p + 1) / 2 * np.pi / 2
    return np.stack([x * np.cos(a), x * np.sin(a)], 1)


def fit(x, n):
    y = np.zeros((n,) + x.shape[1:], np.float32)
    y[:min(n, len(x))] = x[:n]
    return y


def lufs(x):
    return meter.integrated_loudness(x if x.ndim > 1 else np.stack([x, x], 1))


def to_lufs(x, target):
    return x * 10 ** ((target - lufs(x)) / 20)


def polarity(a, b):
    # flip b if it is mostly out of phase with a
    n = min(len(a), len(b))
    return b if np.dot(a[:n], b[:n]) >= 0 else -b


def hit_gate(x, times, hold, rel=.08, floor=.1):
    env = np.full(len(x), floor, np.float32)
    for t, v in times:
        s = int((t - .004) * SR); h = int(hold * SR); r = int(rel * SR)
        if s >= len(x):
            continue
        env[s:s + h] = 1
        e = min(len(x), s + h + r)
        if e > s + h:
            env[s + h:e] = np.maximum(env[s + h:e], np.linspace(1, floor, e - s - h))
    return x * env


def nam(src, model, dst):
    subprocess.run([NAMR, NAMD + model, f'{O}/{src}.wav', f'{O}/{dst}.wav'], check=True, capture_output=True)
    return rd(dst)


H = json.load(open(f'{O}/hits.json'))['hits']
hk = lambda *ps: sorted(sum((H.get(p, []) for p in ps), []))

# ---------------- drums ----------------
kb, kf = rd('Kdrum_back'), rd('Kdrum_front')
kf = polarity(kb, kf)
kick = kb + .7 * kf
kick = run(Pedalboard([HighpassFilter(50), PeakFilter(75, 2, .9), PeakFilter(380, -7, 1.3), PeakFilter(3800, 5, 1.0),
                       Compressor(-16, 4, 6, 90), Gain(4)]), kick)
st, sb = rd('Snare_top'), rd('Snare_bottom')
sb = polarity(st, sb)
snare = st + .45 * sb
snare = run(Pedalboard([HighpassFilter(80), PeakFilter(200, 3, 1.2), PeakFilter(1000, -3, 1.4), HighShelfFilter(5500, 3.5, .7),
                        Compressor(-20, 4, 4, 110), Gain(5)]), snare)
hat = run(Pedalboard([HighpassFilter(280), PeakFilter(600, -3, 1), HighShelfFilter(9000, 1.5)]), rd('Hihat'))
toms = []
for n, p, piece in (('Tom1', -.25, 'Tom1'), ('Tom2', .15, 'Tom2'), ('Tom3', .5, 'Tom3')):
    x = rd(n) * .6
    x = run(Pedalboard([HighpassFilter(60), PeakFilter(450, -6, 1.2), PeakFilter(4000, 3, 1), Compressor(-18, 3, 10, 150), Gain(3)]), x)
    toms.append(pan(x, p))
ride = run(Pedalboard([HighpassFilter(300)]), rd('Ride'))
ohl, ohr = rd('OHL'), rd('OHR')
ohc = Pedalboard([HighpassFilter(180), PeakFilter(450, -2.5, 1), HighShelfFilter(10000, 2)])
oh = np.stack([run(ohc, ohl), run(ohc, ohr)], 1)
amc = Pedalboard([HighpassFilter(90), LowpassFilter(9000), Compressor(-28, 4, 10, 260), Gain(7)])
amb = np.stack([run(amc, rd('AmbL')), run(amc, rd('AmbR'))], 1)
N = len(kick)
# where is the hi-hat in the overheads?  put close mics on the same side
hl, hr = np.dot(rd('OHL'), rd('Hihat')), np.dot(rd('OHR'), rd('Hihat'))
hs = -1 if abs(hl) > abs(hr) else 1
if hs > 0:
    toms = [t[:, ::-1] for t in toms]
g = CFG.get
snare_rev = run(Pedalboard([HighpassFilter(250), Reverb(room_size=.35, damping=.6, wet_level=1, dry_level=0, width=1)]), np.stack([snare, snare], 1))
drums = (pan(kick, 0) * 10 ** (g('kick', 0) / 20) + pan(snare, 0) * 10 ** (g('snare', 0) / 20) + pan(hat, .45 * hs) * 10 ** (g('hat', -9) / 20)
         + sum(toms) * 10 ** (g('toms', -2) / 20) + pan(ride, -.45 * hs) * 10 ** (-10 / 20)
         + oh * 10 ** (g('oh', -3) / 20) + amb * 10 ** (g('amb', -8) / 20) + snare_rev * 10 ** (g('srev', -22) / 20))
drums = run(Pedalboard([Compressor(-14, 2, 25, 160), Gain(2)]), drums)

# ---------------- guitars ----------------
gl = nam('gtrL_di', CFG.get('ampL', 'Phillipe P Bug333-Crunch-NoDrive-Cab-ESR0,005.nam'), 'gtrL_amp')
gr = nam('gtrR_di', CFG.get('ampR', 'Phillipe P JVM-CL-GR-NoDrive-Cab-ESR0,007.nam'), 'gtrR_amp')
gc = Pedalboard([HighpassFilter(110), PeakFilter(200, -4.5, 1), PeakFilter(900, 2, .9), PeakFilter(3300, -4, 1.0), HighShelfFilter(2800, -4, .7), LowpassFilter(6500),
                 Compressor(-18, 2, 15, 120)])
gl, gr = run(gc, gl), run(gc, gr)
gtrs = pan(gl, -.6) + pan(gr, .6)
# guitar ambience: a real-sounding room/plate (generated stereo impulse response, 1.9 s, darker tail) + a soft slapback
from pedalboard import Convolution, Delay
rs = np.random.RandomState(4)
L = int(2.4 * SR); tt = np.arange(L) / SR
env = np.exp(-6.9 * tt / 1.9) * np.minimum(1, tt / .012)
from scipy.signal import butter as _b, sosfilt as _sf
ir = np.stack([_sf(_b(2, 5200, 'low', fs=SR, output='sos'), rs.randn(L)) * env for _ in range(2)], 1)
ir[:int(.022 * SR)] = 0  # pre-delay
for d, gg in ((.031, .5), (.047, .4), (.063, .35), (.089, .3)):  # early reflections
    ir[int(d * SR), 0] += gg; ir[int((d + .004) * SR), 1] += gg
ir /= np.sqrt((ir ** 2).sum(0)).max()
sf.write(f'{O}/gtr_ir.wav', ir.astype(np.float32), SR, subtype='FLOAT')
wet = run(Pedalboard([HighpassFilter(250), Convolution(f'{O}/gtr_ir.wav', 1.0), LowpassFilter(6000)]), gtrs)
slap = run(Pedalboard([HighpassFilter(300), Delay(.105, .12, 1.0), LowpassFilter(3500)]), gtrs[:, ::-1])
gtrs = gtrs + wet * 10 ** (g('grev', -9) / 20) / (np.sqrt(np.mean(wet ** 2)) / np.sqrt(np.mean(gtrs ** 2)) + 1e-9) + slap * 10 ** (-16 / 20)

# ---------------- bass ----------------
bdi = rd('bass_di')
bclean = run(Pedalboard([LowpassFilter(1500)]), bdi)
bdrive = run(Pedalboard([HighpassFilter(350), LowpassFilter(3500)]), nam('bass_di', 'Jason Z Tech21 dUg DP3X bass preamp pedal all dimed no shift.nam', 'bass_amp'))
bdrive *= np.sqrt(np.mean(bclean ** 2)) / (np.sqrt(np.mean(bdrive ** 2)) + 1e-9)
bass = bclean + .15 * bdrive
bass = run(Pedalboard([HighpassFilter(42), LowShelfFilter(90, 1.5, .7), PeakFilter(250, -4.5, 1), PeakFilter(800, -6, .7), LowpassFilter(1100), PeakFilter(501, -15, 25), PeakFilter(825, -9, 8), Compressor(-16, 3, 20, 140), Gain(3)]), bass)
bass = pan(bass, 0)

# ---------------- balance ----------------
n = max(len(drums), len(gtrs), len(bass))
drums, gtrs, bass = fit(drums, n), fit(gtrs, n), fit(bass, n)
drums = to_lufs(drums, -16)
bass = to_lufs(bass, -16 + g('bass', -3.5))
gtrs = to_lufs(gtrs, -16 + g('gtr', -1.5))
for k, v in (('stem_drums', drums), ('stem_bass', bass), ('stem_gtrs', gtrs)):
    sf.write(f'{O}/{k}.wav', v, SR, subtype='FLOAT')
mix = drums + bass + gtrs
mix = run(Pedalboard([HighpassFilter(32), Compressor(-14, 1.5, 40, 250), HighShelfFilter(9000, 1.5)]), mix)
REF = CFG.get('ref')
if REF:
    from scipy.signal import sosfilt
    rx, _ = sf.read(REF)
    B = [(40, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]
    def share(x):
        m = x.mean(1); X = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); t = X.sum()
        return np.array([10 * np.log10(X[(f >= a) & (f < b)].sum() / t) for a, b in B])
    diff = np.clip(share(rx) - share(mix), -CFG.get('cap', 4), CFG.get('cap', 4)) * CFG.get('amt', .6)
    eq = [PeakFilter(float(np.sqrt(a * b)), float(d), 1.0) for (a, b), d in zip(B, diff)]
    print('match eq', [round(float(d), 1) for d in diff])
    mix = run(Pedalboard(eq), mix)
pre_m = mix
tgt = g('lufs', -14)
gain = tgt - lufs(pre_m)
for it in range(6):
    mix = run(Pedalboard([Gain(gain), BrickwallLimiter(-1.0, 120, 5.0, True)]), pre_m)
    d = tgt - lufs(mix)
    if abs(d) < .1:
        break
    gain += d
mix = np.clip(mix, -.98, .98)
# trim silence at start (0.2 s lead-in kept short), fade end
mix = mix[int(.15 * SR):]
f = int(1.5 * SR)
mix[-f:] *= np.linspace(1, 0, f)[:, None]
sf.write(f'{O}/mix.wav', mix, SR, subtype='PCM_24')
print('LUFS', round(lufs(mix), 1), 'peak', round(20 * np.log10(np.abs(mix).max()), 1), 'len', round(len(mix) / SR, 1))

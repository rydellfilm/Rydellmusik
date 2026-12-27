# Offline tool for src/realamps.json: cab.py (cabinet), fit.py (one amp), export.py (json). Needs jax, optax, scipy, soundfile, the .nam files in /tmp/nam and black guitar notes in ./di
import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from namjax import *;import numpy as np,soundfile as sf
sr=48000;from scipy.signal import lfilter;r=np.random.RandomState(5).randn(sr*12);r=lfilter([1],[1,-.93],r);r=(r/r.std()*.12).astype(np.float32)
def H(f):
    M=load(f);return nam(M,r)-float(nam(M,np.zeros(9000,np.float32))[-1])
a=H('/tmp/nam/Phillipe_P_JVM-CL-GR-NoDrive-ESR0_005.nam');b=H('/tmp/nam/Phillipe_P_JVM-CL-GR-NoDrive-Cab-ESR0_007.nam')
from scipy.signal import csd,welch
F,P=csd(a,b,sr,nperseg=8192);_,W=welch(a,sr,nperseg=8192);_,B=welch(b,sr,nperseg=8192)
G=P/W;co=abs(P)**2/(W*B);h=np.fft.irfft(G);k=int(np.argmax(abs(h)));print('peak at',k,'coh',[round(float(np.interp(q,F,co)),2) for q in (80,150,400,1000,3000,6000,10000)])
h=np.roll(h,8-k if k<4096 else 8+8192-k)[:2048];h[1500:]*=np.hanning(1096)[548:]
print([ '%d:%.0f'%(q,20*np.log10(abs(np.interp(q,np.fft.rfftfreq(8192,1/sr),abs(np.fft.rfft(h,8192)))))) for q in (60,80,110,200,400,800,1500,2500,4000,5000,6500,8000,12000)])
e=np.cumsum(h[::-1]**2)[::-1];print('energy left at 5,10,20,30ms',[round(10*np.log10(e[int(.048*1000*m)]/e[0]),1) for m in (5,10,20,30)])
np.save('/tmp/fit/cab.npy',h/np.sqrt((h**2).sum()))

# The film orchestra's singing Stratocaster (Agents style, Dary's recipe of 27 Dec: Strat with the bridge pickup, light compressor, Vox AC30 on the edge of breaking up).
# FreePats Electric Guitar FSBS direct (CC0) -> light compressor -> Neural Amp Modeler capture of a 1964 Vox AC30 Top Boost with its own cabinet -> WAV for tools/film-world.py.
# The capture (by amalgamaudio, TONE3000) is only played through here; it is not in this repo.
# python3 -I tools/film-strat.py <samples/bridge> <capture.nam> <out folder>
import sys,json,glob,os,re
import numpy as np,soundfile as sf,jax,jax.numpy as jnp
from scipy.signal import lfilter
I,CAP,O=sys.argv[1:4];os.makedirs(O,exist_ok=True)
D=json.load(open(CAP))['config']['submodels'][-1]['model'];C=D['config']['layers'][0];W=np.array(D['weights'],np.float32);P=0
def take(*s):
    global P
    n=int(np.prod(s));r=W[P:P+n].reshape(s);P+=n;return jnp.asarray(r)
ch=C['channels'];RE=take(ch,1,1);L=[]
for k,d in zip(C['kernel_sizes'],C['dilations']):L.append((d,take(ch,ch,k),take(ch),take(ch,1,1),take(ch,ch,1),take(ch)))
HK=C['head']['kernel_size'];HW,HB,HS=take(1,ch,HK),take(1),take(1);assert P==len(W)
def conv(x,w,d=1):return jax.lax.conv_general_dilated(x[None],w,(1,),[((w.shape[2]-1)*d,0)],rhs_dilation=(d,))[0]
@jax.jit
def amp(c):
    x=conv(c[None],RE);h=0
    for d,w,b,m,o,ob in L:
        t=conv(x,w,d)+b[:,None]+conv(c[None],m);t=jnp.where(t>0,t,.01*t);h=h+t;x=x+conv(t,o)+ob[:,None]
    return HS[0]*(conv(h,HW)[0]+HB[0])
N=48000*6;PAD=12000
def comp(x):
    # 1.7:1 from 10 dB below the note's own peak level, 12 ms in, 250 ms out: evens the note out and lets it sing longer
    e=np.zeros(len(x));a,r=np.exp(-1/(48*12)),np.exp(-1/(48*250));v=0.
    for i,s in enumerate(np.abs(x)):v=(a if s>v else r)*v+(1-(a if s>v else r))*s;e[i]=v
    t=e.max()*.3;return x*np.minimum(1,(np.maximum(e,1e-9)/t)**(1/1.7-1))
F=sorted(f for f in glob.glob(f'{I}/*.wav') if re.search(r'_0[12]\.wav$',f))
for f in F:
    x,s=sf.read(f);x=x.mean(1) if x.ndim>1 else x
    if s!=48000:
        from scipy.signal import resample_poly;from math import gcd;g=gcd(s,48000);x=resample_poly(x,48000//g,s//g)
    x=x[:N];x=comp(x-x.mean());x*=(.09 if '_soft_' in f else .17)/abs(x).max()
    y=np.asarray(amp(jnp.asarray(np.pad(x,(PAD,N-len(x))),jnp.float32)))
    y=(y-y[PAD-2000:PAD].mean())[PAD:PAD+len(x)];y[-4800:]*=np.linspace(1,0,min(4800,len(y)))
    sf.write(f'{O}/{os.path.basename(f)}',y,48000,subtype='FLOAT')
print(len(F),'notes')

# The film orchestra's singing Stratocaster (Agents style, Dary's recipe of 27 Dec: Strat, light compressor, clean Vox AC30, warm echo, spring reverb).
# Witch's Strat (NeoSoundFonts/witch-strat, CC0, recorded without a preamp) -> Neural Amp Modeler capture of a 1964 Vox AC30 Top Boost with its own cabinet -> tone knob far down ->
# compressor that listens to the string and not to the pick -> the pick's click held back -> WAV for tools/film-world.py.
# The numbers were set until harmonics, sustain and click matched what was measured in a recording Dary sent of the sound (sound audit, 27 Dec). That recording is not in this repo and nothing of it is used.
# The capture (by amalgamaudio, TONE3000) is only played through here; it is not in this repo either.
# python3 -I tools/film-strat.py <Witch's Strat folder> <capture.nam> <out folder>
import sys,json,os,re
import numpy as np,soundfile as sf,jax,jax.numpy as jnp
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from scipy.signal import butter,fftconvolve,firwin2,lfilter,resample_poly,sosfilt,sosfiltfilt
I,CAP,O=sys.argv[1:4];os.makedirs(O,exist_ok=True);SR=48000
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
def ac30(x):
    y=np.asarray(amp(jnp.asarray(np.pad(x,(12000,0)),jnp.float32)));return (y-y[11000:12000].mean())[12000:]
HZ=[80,200,350,600,750,950,1300,1700,2100,2600,4000,8000,24000];DB=[0,0,0,.5,-8,-10,-4.5,-5.5,-6,-5.5,-5.5,-8.5,-25]
FF=np.linspace(0,SR/2,4097);KNOB=firwin2(2049,FF,10**(np.interp(np.log(np.maximum(FF,20)),np.log(HZ),DB)/20),fs=SR)
lp=lambda x,f:sosfilt(butter(2,f,fs=SR,output='sos'),x)
def compress(x,ratio,th,f):
    e=sosfiltfilt(butter(2,[f*.7,f*1.35],'bp',fs=SR,output='sos'),x);e=uniform_filter1d(maximum_filter1d(abs(e),int(1.1*SR/f)),int(SR/f));o=np.empty(len(e));v=0.;R=np.exp(-1/(SR*.07))
    for i,s in enumerate(e):v=max(s,v*R);o[i]=v
    return x*(np.maximum(o,.012)/th)**(1/ratio-1)
def click(y,th):
    l=sosfiltfilt(butter(2,800,fs=SR,output='sos'),y);h=y-l;e=uniform_filter1d(maximum_filter1d(abs(h),int(.006*SR)),int(.004*SR));return l+h*np.minimum(1,(np.maximum(e,1e-9)/th)**-.85)
SHAPE=np.interp(np.arange(SR*7)/SR,[0,.1,.4,2,6],[1.3,1.15,1,.8,.45])
hz=lambda m:440*2**((m-69)/12)
TT=[.03,.12,.25,.4,.6,.8,1,1.3,1.6,2,2.5,3,3.5]
def steady(x,m):
    """a real string starts a little sharp and wanders: held flat here, the player's own vibrato is added when it plays"""
    c=[];n=1<<19
    for t in TT:
        y=x[int(t*SR):int((t+.25)*SR)];F=np.abs(np.fft.rfft(y*np.hanning(len(y)),n));q=np.arange(-80,81,2);c.append(q[np.argmax([sum(F[int(hz(m)*2**(a/1200)*h*n/SR)] for h in (1,2,3)) for a in q])])
    c=np.array(c,float);c[1:-1]=np.median([c[:-2],c[1:-1],c[2:]],0);p=np.cumsum(2**(-np.interp(np.arange(len(x)+SR//20)/SR,np.array(TT)+.12,c)/1200));p=p[p<len(x)-1];return np.interp(p,np.arange(len(x)),x)
if __name__=='__main__':
    n=0;seen=set()
    for r in open(f'{I}/001_Strat Lead.sfz',encoding='utf8',errors='ignore').read().split('<region>')[1:]:
        k={a:b.strip() for a,b in re.findall(r'(\w+)=([^\n\r=]+?)(?=\s+\w+=|[\r\n]|$)',r)};f=k['sample'].split('\\')[-1]
        if 'strat SF' not in f:continue
        hard=int(k.get('hivel',127))==127;to=(int(k['pitch_keycenter']),hard)
        if to in seen or not hard and (to[0],True) in seen and f in seen:continue
        seen|={to,f};x,s=sf.read(f'{I}/samples/{f}');x=x if x.ndim==1 else x.mean(1)
        if s!=SR:x=resample_poly(x,160,147)
        x=x-x[-2000:].mean();x=x[max(0,int(np.argmax(abs(x)>.04*abs(x).max()))-60):][:SR*6];x=steady(x,to[0]);x*=(.07 if hard else .055)/abs(x).max()
        y=fftconvolve(ac30(x),KNOB)[1024:1024+len(x)];y/=np.percentile(abs(lp(y,700)),99.5);y=compress(y,8,.3,hz(to[0]))*SHAPE[:len(y)];y/=np.percentile(abs(lp(y,700)),99);y=click(y,.09 if hard else .06)*.4
        y[-9600:]*=np.linspace(1,0,9600);sf.write(f'{O}/{to[0]}_{int(hard)}.wav',y,SR,subtype='FLOAT');n+=1
    print(n,'notes')

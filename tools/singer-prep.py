#!/usr/bin/env python3
"""Cut the singers' recordings for src/singer.js and mark every period of the voice in them.
Source: VocalSet 1.1 (Wilkins, Seetharaman, Wahl, Pardo 2018, https://zenodo.org/records/1193957), CC BY 4.0, VocalSet11.zip.
  python3 tools/singer-prep.py <folder with the VocalSet wav files>        (needs numpy, scipy, soundfile, librosa and ffmpeg)
Writes public/samples/singers/*.flac and src/singers.json."""
import sys,os,json,subprocess,tempfile
import numpy as np,soundfile as sf,librosa,scipy.signal as ss
SR=44100;ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
# voice: singer 1 leads, singer 2 sings under. Two recordings each: around C4 and around F4. file, from, to (s), pitch (MIDI, with cents)
TAKES={'aah1':[('f5_long_pp_a.wav',1.05,4.06,60.06),('f5_arpeggios_f_slow_piano_a.wav',.68,1.37,64.64)],
 'aah2':[('f1_long_forte_a.wav',1.12,3.62,59.96),('f1_scales_straight_a.wav',7.83,8.47,65.01)],
 'ooh1':[('f3_long_pp_u.wav',.53,3.26,60.31),('f3_arpeggios_c_slow_piano_u.wav',6.48,7.68,64.64)],
 'ooh2':[('f1_long_straight_u.wav',.84,2.51,60.07),('f1_scales_straight_u.wav',8.21,8.83,65.18)]}
def clean(x,E,per,sig=7):
    """the hiss of the room and the microphone taken out (Dary, Dec 25: "ett jävla brus"): every period is the average of itself and its neighbours. The voice repeats, the noise does not"""
    out=np.zeros(len(x));H=int(per[E].max()*1.25)+2;G=np.stack([np.pad(x,(H,H))[e:e+2*H] for e in E]);K=np.arange(len(E))
    # sub-sample alignment against the running average, so the brightness of the voice survives
    F=np.fft.rfft(G,axis=1);w=2*np.pi*np.arange(F.shape[1])/(2*H);sh=np.zeros(len(E))
    for _ in range(3):
        A=np.stack([(np.exp(-.5*((K-k)/sig)**2)[:,None]*F*np.exp(1j*w*sh[:,None])).sum(0) for k in K[::8]])
        for k in K:
            c=np.arange(-1.5,1.51,.1);z=(F[k]*np.conj(A[min(k//8,len(A)-1)]))[1:200];sh[k]=c[np.argmax([(z*np.exp(1j*w[1:200]*d)).sum().real for d in c])]
    F=F*np.exp(1j*w*sh[:,None])
    for k in K:
        g=np.exp(-.5*((K-k)/sig)**2)
        g[abs(per[E]/per[E[k]]-1)>.04]=0;m=np.fft.irfft((g[:,None]*F).sum(0)/g.sum()*np.exp(-1j*w*sh[k]),2*H)
        r=np.sqrt((G[k]**2).mean()/((m**2).mean()+1e-12));m=m*min(r,1.3)
        l=(E[k]-E[k-1]) if k else int(per[E[k]]);n=(E[k+1]-E[k]) if k+1<len(E) else int(per[E[k]]);W=np.concatenate([np.linspace(0,1,l,endpoint=False),np.linspace(1,0,n,endpoint=False)]);W=.5-.5*np.cos(np.pi*W)
        a=E[k]-l
        for q in range(len(W)):
            if 0<=a+q<len(x):out[a+q]+=m[H-l+q]*W[q]
    return out.astype('f4')
def take(path,a,b,m):
    x,r=sf.read(path,always_2d=True);x=x.mean(1).astype('f4')
    if r!=SR:x=librosa.resample(x,orig_sr=r,target_sr=SR)
    x=x[int(max(0,a-.12)*SR):int((b-.05)*SR)];c=440*2**((m-69)/12)
    p=librosa.yin(librosa.resample(x,orig_sr=SR,target_sr=22050),fmin=c*.75,fmax=c*1.35,sr=22050,frame_length=1024,hop_length=110)
    per=SR/np.interp(np.arange(len(x)),np.arange(len(p))*220,np.clip(p,c*.94,c*1.06))
    k,q=ss.butter(2,[c*.6/(SR/2),c*1.5/(SR/2)],'band');y=ss.filtfilt(k,q,x)
    i=int(per[0]);i+=int(np.argmax(y[i:i+int(per[0])]));E=[]          # one mark per period, at the top of the fundamental
    while i<len(x)-3*per[-1]:
        E.append(i);lo,hi=int(i+.8*per[i]),int(i+1.2*per[i]);i=lo+int(np.argmax(y[lo:hi]))
    E=np.array(E);x=clean(x,E,per);n=int(.05*SR);e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same'));lv=np.median(e[int(.2*SR):])
    s0=max(.16,np.where(e>.6*lv)[0][0]/SR+.06);bad=np.where(e[int(s0*SR):]<.45*lv)[0]
    z=min(E[-1]/SR-.03,s0+bad[0]/SR-.03 if len(bad) else 99);on=max(0,np.where(e>.3*lv)[0][0]/SR-.01)
    return x,dict(hz=round(float(c),3),level=round(float(lv),5),on=round(float(on),4),a=round(float(s0),4),z=round(float(z),4),
        marks=[int(v) for v in E],per=[round(float(per[v]),1) for v in E],amp=[round(float(e[v]),5) for v in E])
# breaths taken in: file, from, length (s)
BREATHS=[('f7_scales_f_slow_forte_o.wav',7.70,.34),('f7_scales_straight_a.wav',6.15,.44),('f7_scales_breathy_a.wav',5.35,.42)]
if __name__=='__main__':
    out={}
    for voice,T in TAKES.items():
        out[voice]=[]
        for k,(f,a,b,m) in enumerate(T):
            x,d=take(os.path.join(sys.argv[1],f),a,b,m);g=.5/np.abs(x).max();x=x*g;d['level']=round(float(d['level']*g),5);d['amp']=[round(float(v*g),5) for v in d['amp']]
            d['file']=f'{voice}-{"cf"[k]}4.flac';d['from']=f;w=tempfile.mktemp('.wav');sf.write(w,x,SR,subtype='PCM_16')
            subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','flac','-compression_level','12',os.path.join(ROOT,'public/samples/singers',d['file'])],check=True);os.remove(w);out[voice].append(d)
            print(voice,d['file'],f'{len(x)/SR:.2f} s, calm {d["a"]:.2f}-{d["z"]:.2f}, {len(d["marks"])} periods')
    out['breath']=[]
    for k,(f,a,d) in enumerate(BREATHS):
        x,r=sf.read(os.path.join(sys.argv[1],f),always_2d=True);x=x.mean(1).astype('f4');x=librosa.resample(x,orig_sr=r,target_sr=SR) if r!=SR else x;x=x[int(a*SR):int((a+d)*SR)]
        b,q=ss.butter(2,300/(SR/2),'high');x=ss.lfilter(b,q,x);n=int(.06*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);x*=.1/np.sqrt((x**2).mean());x=np.clip(x,-.9,.9)
        w=tempfile.mktemp('.wav');sf.write(w,x,SR,subtype='PCM_16');n=f'breath-{k+1}.flac';subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','flac',os.path.join(ROOT,'public/samples/singers',n)],check=True);os.remove(w);out['breath'].append(dict(file=n));print(n,len(x)/SR)
    json.dump(out,open(os.path.join(ROOT,'src/singers.json'),'w'),separators=(',',':'))

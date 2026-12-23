#!/usr/bin/env python3
"""Upright piano from VCSL "Upright Piano, Knight" (Simon Dalzell / Ivy Audio, CC0).
Sampled every whole tone from the low A, two strengths, with release noises.
File tags are an octave low (A-1 = the piano's low A, MIDI 21); measured 23 Dec 2026.
Writes public/samples/knight/*.ogg (Opus) and knight.sfz for the app's SFZ player (src/sfz.js).
usage: tools/knight-piano.py <path to VCSL>/Chordophones/Zithers/Upright Piano, Knight"""
import sys,os,re,subprocess,numpy as np
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(__file__),'..','public','samples','knight');os.makedirs(OUT,exist_ok=True)
PC={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def midi(tag):m=re.match(r'([A-G]#?)(-?\d)$',tag);return 12*(int(m.group(2))+1)+PC[m.group(1)]+12
def pcm(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32)
def enc(src,dst,maxd):
    x=pcm(src);w=2205;e=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)]);top=e.max()
    end=len(e)-1-np.argmax(e[::-1]>top*10**(-54/20)) # where it has died 54 dB below its loudest
    d=min(maxd,(end+1)*w/44100+.2);fade=min(.5,d*.25)
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-t',f'{d:.2f}','-af',f'afade=t=out:st={d-fade:.2f}:d={fade:.2f}','-c:a','libopus','-b:a','96k',dst],check=True)
    return d
sfz=['// Upright piano: VCSL "Upright Piano, Knight" (CC0), sampled by Simon Dalzell of Ivy Audio. Made by tools/knight-piano.py',
     '<control>','default_path=./','<global>','ampeg_release=0.45','amp_veltrack=80']
LV={};REG=[]
sus=sorted({midi(re.search(r'_(-?[A-G]#?-?\d)\.wav$',f).group(1)):f for f in os.listdir(os.path.join(SRC,'Sustains')) if 'vl2' in f}.items())
keys=[k for k,_ in sus]
for i,k in enumerate(keys):
    tag=re.search(r'rr1_(.+)\.wav$',dict(sus)[k]).group(1);lo=k;hi=k+1 if i<len(keys)-1 else 108
    maxd=10 if k<60 else 8 if k<84 else 5
    for v,(lv,hv) in ((1,(1,80)),(2,(81,127))):
        f=os.path.join(SRC,'Sustains',f'Player_vl{v}_rr1_{tag}.wav');enc(f,os.path.join(OUT,f'{k}_v{v}.ogg'),maxd)
        x=pcm(f)[:int(44100*.8)];w=882;fr=np.array([(x[j:j+w]**2).mean() for j in range(0,len(x)-w,w)]);fr=fr[fr>fr.max()*.01];LV.setdefault(v,[]).append((k,10*np.log10(fr.mean())))
        REG.append((v,k,f'<region> sample={k}_v{v}.ogg lokey={lo} hikey={hi} pitch_keycenter={k} lovel={lv} hivel={hv}'))
    r=os.path.join(SRC,'Releases',f'Player_rel_rr1_{tag}.wav')
    if os.path.exists(r):enc(r,os.path.join(OUT,f'rel_{k}.ogg'),2);sfz.append(f'<region> sample=rel_{k}.ogg trigger=release lokey={lo} hikey={hi} pitch_keycenter={k} volume=-14 amp_veltrack=0')
def even(P): # same rule as src/levels.js evenOut: steps from the piano's own line (slope at most 0.15 dB per key) are taken away
    def fit(Q):
        k=np.array([q[0] for q in Q],float);d=np.array([q[1] for q in Q]);sl=np.clip(((k-k.mean())*(d-d.mean())).sum()/((k-k.mean())**2).sum(),-.15,.15);return lambda x:d.mean()+sl*(x-k.mean())
    L=fit(P);core=[q for q in P if abs(q[1]-L(q[0]))<6];L=fit(core) if len(core)>=3 else L;return {k:float(np.clip(L(k)-d,-12,12)) for k,d in P}
COR={v:even(P) for v,P in LV.items()}
regs=[r+f' volume={COR[v][k]:.1f}' for v,k,r in REG]
sfz=sfz[:6]+regs+[x for x in sfz[6:]]
open(os.path.join(OUT,'knight.sfz'),'w').write('\n'.join(sfz)+'\n');print(len(keys),'notes')

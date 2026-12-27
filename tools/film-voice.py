#!/usr/bin/env python3
"""A real singer for the film orchestra (`joik` in src/filmorch.js: Sápmi, "Yoik (sung) and drum"). Nothing here is synthetic: every sound is a stretch of a recorded voice, on one note.
Source: VocalSet 1.1 (J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo, zenodo.org/records/1442513, CC BY 4.0): trained singers on open vowels. Singer male6, scales, "belt" (a pressed, strong voice).
He is no yoiker and sings no words: the syllables are his own vowels, and "jo", "ja", "je" are his i sliding into the next vowel on the same note.
Writes <out>/<key x 100>_<syllable>_<loop start>_<loop end>.wav (loop in samples) for tools/film-world.py.
usage: python3 -I tools/film-voice.py <folder with the VocalSet files, names with __ for /> <out>"""
import sys,os,glob
import numpy as np,soundfile as sf
from scipy.signal import resample_poly
SRC,OUT=sys.argv[1],sys.argv[2];SR=48000;WHO='FULL__male6__scales__belt__m6_scales_belt_'
def track(x,lo=75,hi=500):
    """pitch (as a key, 0 = none) and strength every 10 ms"""
    n,h,L=int(.046*SR),SR//100,SR//lo;o=[]
    for i in range(0,len(x)-n*2-L,h):
        a=x[i:i+n]-x[i:i+n].mean();e=float(np.sqrt((a*a).mean()))
        if e<.004:o.append((0,e));continue
        b=x[i:i+n+L];N=1<<13;c=np.fft.irfft(np.fft.rfft(b,N)*np.conj(np.fft.rfft(a,N)))[:L+1];q=np.concatenate([[0],np.cumsum(b*b)]);d=2*c/(q[n:n+L+1]-q[:L+1]+(a*a).sum()+1e-9);m0=SR//hi;w=d[m0:L];p=m0+int(np.argmax(w>.92*w.max()))
        while p+1<L and d[p+1]>d[p]:p+=1
        u=(d[p+1]-d[p-1])/(2*(2*d[p]-d[p+1]-d[p-1])+1e-9) if p+1<=L else 0;o.append((69+12*np.log2(SR/(p+u)/440),e) if w.max()>.6 else (0,e))
    return np.array(o)
def notes(T):
    """stretches where the pitch stands still"""
    o=[];i=0
    while i<len(T):
        j=i+1
        while T[i,0] and j<len(T) and T[j,0] and abs(T[j,0]-np.median(T[i:j,0]))<.4:j+=1
        if j-i>=38:o.append((i*SR//100,j*SR//100,float(np.median(T[i:j,0]))))
        i=max(j,i+1)
    return o
def loop(x):
    """two places a while apart where the voice's wave is the same: from the second it can go on at the first"""
    W=int(.03*SR);best=(9,0,0)
    for a in range(int(.13*SR),max(int(.13*SR)+1,len(x)-int(.24*SR)),int(.01*SR)):
        A=x[a-W:a]
        for b in range(a+int(.2*SR),len(x)-int(.02*SR),24):
            B=x[b-W:b];q=float(((A-B)**2).sum()/((A**2).sum()+(B**2).sum()+1e-9))-.25*(b-a)/SR
            if q<best[0]:best=(q,a,b)
    q,a,b0=best;A=x[a-W:a];r=[(float(((A-x[b-W:b])**2).sum()),b) for b in range(b0-24,min(len(x),b0+25))];return a,min(r)[1]
def at(x,cents):
    t=np.arange(0,len(x)-1,2**(cents/1200));return np.interp(t,np.arange(len(x)),x)
def main():
    os.makedirs(OUT,exist_ok=True);V={}
    for v in 'aeoi':
        x,s=sf.read(f'{SRC}/{WHO}{v}.wav');x=x if x.ndim==1 else x.mean(1);x=resample_poly(x,160,147) if s==44100 else x;V[v]=(x,notes(track(x)))
    for v,rr in (('o',0),('a',1),('e',2)):
        x,N=V[v];best={}
        for a,b,k in N:
            if round(k) not in best or b-a>best[round(k)][1]-best[round(k)][0]:best[round(k)]=(a,b,k)
        for a,b,k in best.values():
            y=x[a:b].copy();ls,le=loop(y)
            for j in (0,1):
                z=y;off=0
                if j:# "j": the same man's i on the nearest note, brought to this pitch, runs into the vowel wave on wave
                    c,d,q=min(V['i'][1],key=lambda n:abs(n[2]-k)+0);w=at(V['i'][0][c+int(.04*SR):d],(k-q)*100);X,H=int(.07*SR),int(.075*SR);y0=y[int(.03*SR):];y0=y0*1
                    r=[(float((w[H+p:H+p+X]*y0[:X]).sum()),p) for p in range(int(SR/440/2**((k-69)/12))+2)];p=max(r)[1];w=w[p:p+H+X]*np.sqrt((y0[:X]**2).mean()/((w[H+p:H+p+X]**2).mean()+1e-12))*.8;u=.5-.5*np.cos(np.linspace(0,np.pi,X))
                    z=np.concatenate([w[:H],w[H:H+X]*(1-u)+y0[:X]*u,y0[X:]]);off=H-int(.03*SR)
                n=int(.012*SR);z=z.copy();z[:n]*=np.linspace(0,1,n);sf.write(f'{OUT}/{k*100:.0f}_{rr*2+j}_{ls+off}_{le+off}.wav',z,SR,subtype='FLOAT')
        print(v,' '.join(f'{k:.2f}:{(b-a)/SR:.2f}' for a,b,k in sorted(best.values(),key=lambda n:n[2])))
main()

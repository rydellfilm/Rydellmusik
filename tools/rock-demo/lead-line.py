# the phrase as ONE dry guitar line (one string at a time, notes overlap 40 ms, legato notes softly attacked), then through the amp in one go
import subprocess,sys,os,json,numpy as np
from pedalboard import Pedalboard,Reverb,LowpassFilter,PeakFilter,HighpassFilter
SR=48000;BG='/tmp/bgdl/karoryfer.black-and-green-guitars/Samples/black/ord';NAMR='/tmp/nam/core/build/tools/render';M='/tmp/nam/models/Phillipe P JVM-OD2-RD-NoDrive-Cab-ESR0,006.nam'
NN=['c','db','d','eb','e','f','gb','g','ab','a','bb','b'];name=lambda m:NN[m%12]+str(m//12-1)
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy()
pre=Pedalboard([LowpassFilter(2500),PeakFilter(300,5,.8)])
post=Pedalboard([HighpassFilter(80),PeakFilter(140,3,.7),PeakFilter(380,6,.8),PeakFilter(3000,-10,.6),PeakFilter(1500,-2,1),LowpassFilter(5000)])
q=60/92/4
# step, midi, len, strength, legato (hammer-on/pull-off: no new pick)
ph=[[0,69,2,.45,0],[2,72,2,.55,1],[4,74,2,.65,0],[6,76,6,.9,1],[12,74,2,.5,1],[14,72,2,.5,1],[16,69,8,.75,0],[26,67,2,.35,0],[28,69,2,.45,1],[30,72,4,.6,0],[34,76,2,.95,0],[36,79,2,1,1],[38,76,12,.85,1],[52,69,2,.3,0],[54,72,2,.3,1],[56,69,10,.3,1]]
y=np.zeros(int((66*q+4)*SR),np.float32);rng=np.random.default_rng(3)
for i,(s,m,d,v,leg) in enumerate(ph):
 dyn='p' if v<.4 or leg else 'mf' if v<.7 else 'f'
 x=rd(f'{BG}/twang_{name(m+12)}_{dyn}_rr{1+i%2}.wav');a=np.abs(x);on=int(np.argmax(a>a.max()*.02));x=x[max(0,on-int(.004*SR)):]
 x=pre(x[None],SR)[0]*(.2/.125)*(.6+.5*v)*(1+rng.uniform(-.08,.08))
 if leg: # hammer-on/pull-off: the pick attack is missing, the string just changes pitch
  k=int(.012*SR);x[:k]*=np.linspace(.15,1,k)**1.5;x*=.8
 t0=int((.3+s*q+rng.uniform(-.008,.008))*SR);nxt=int((.3+ph[i+1][0]*q)*SR) if i+1<len(ph) else len(y)
 ov=int(.04*SR);L=min(len(x),nxt-t0+ov,len(y)-t0);x=x[:L].copy()
 if L>int(.6*SR):
  n=np.arange(L)/SR;dep=np.clip((n-.38)/.5,0,1)*14/1200;r=2**(dep*np.sin(2*np.pi*5.2*n));idx=np.cumsum(r);idx=idx[idx<L-1];x=np.interp(idx,np.arange(L),x).astype(np.float32);L=len(x)
 if i+1<len(ph):x[-ov:]*=np.cos(np.linspace(0,np.pi/2,ov))**2 # the next note damps the string, smoothly
 y[t0:t0+L]+=x
y+=rng.normal(0,2e-4,len(y)).astype(np.float32) # pickup hum/hiss floor, so the amp never drops to digital silence between notes
import soundfile as sf;sf.write('/tmp/lick/di.wav',y,SR,subtype='FLOAT')
subprocess.run([NAMR,M,'/tmp/lick/di.wav','/tmp/lick/amp.wav'],check=True,capture_output=True)
z,_=sf.read('/tmp/lick/amp.wav',dtype='float32');z=post(z[None],SR)[0]
z=Pedalboard([Reverb(room_size=.4,wet_level=.14,dry_level=.95,damping=.5)])(z[None],SR)[0];z=z/np.abs(z).max()*.8
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-q:a','2',sys.argv[1]],input=z.astype(np.float32).tobytes(),check=True)

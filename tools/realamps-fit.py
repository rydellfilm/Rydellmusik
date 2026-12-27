# Offline tool for src/realamps.json: cab.py (cabinet), fit.py (one amp), export.py (json). Needs jax, optax, scipy, soundfile, the .nam files in /tmp/nam and black guitar notes in ./di
import sys;import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import glob,numpy as np,soundfile as sf,optax,time,json;from namjax import *
from scipy.signal import resample_poly,minimum_phase
name,out,T=sys.argv[1],sys.argv[2],float(sys.argv[3]);sr=48000;rs=np.random.RandomState(3)
def rd(f):
    x,s=sf.read(f);x=x.mean(1) if x.ndim>1 else x
    if s!=sr:
        from math import gcd;g=gcd(s,sr);x=resample_poly(x,sr//g,s//g)
    i=np.argmax(abs(x)>abs(x).max()*.05);return x[max(0,i-100):]
D={f.split('/')[-1][:-4]:rd(f) for f in glob.glob('di/*.wav')}
pk={'p':.09,'mf':.2,'f':.42}
N=sr*3//2;S=[]
ks=sorted(D);nn=['e3','a3','b3','d4','e4','g4','a4','b4','d5','e5','g5','a5','b5','d6','e6','g6','a6']
def note(k,n,off=0):
    x=D[k][off:off+n];x=np.pad(x,(0,n-len(x)));return x/abs(D[k]).max()*pk[k.split('_')[1]]
for q in range(46):
    d=['p','mf','f'][q%3];x=np.zeros(N)
    if q%5==4: # power / open chords
        i=rs.randint(0,6)
        for j,st in zip((i,i+1 if i else 2,i+3),(0,300,700)): x[st:]+=note(nn[j]+'_'+d,N-st)*.8
    elif q%5==3: x=note(nn[rs.randint(17)]+'_'+d,N,sr//2) # tail of the note
    else:
        for j in range(3): x[j*N//3:(j+1)*N//3]=note(nn[rs.randint(17)]+'_'+['p','mf','f'][rs.randint(3)],N//3)
    S.append(x*2**rs.uniform(-1,.7))
for a in (.002,.01,.05,.2): S.append(rs.randn(N)*a)
X=np.array(S,np.float32);np.save('/tmp/fit/X.npy',X[:46]);M=load(f'/tmp/nam/{name}.nam');z=float(nam(M,np.zeros(20000,np.float32))[-100:].mean())
np.save('/tmp/fit/X.npy',X[:46]);Y=np.array([nam(M,x)-z for x in X]);tr=[i for i in range(50) if i%7!=6];te=[i for i in range(46) if i%7==6]
rng=lambda a:float(np.sqrt((a**2).mean()));ys=rng(Y[tr]);Y/=ys
def dirac(n,g=1):h=np.zeros(n,np.float32);h[0]=g;return h
# start: h1 = small-signal response of the capture, minimum phase, half of it (in dB)
from scipy.signal import csd,welch
r=rs.randn(sr*3).astype(np.float32)*.002;yy=(nam(M,r)-z)/ys;F,P=csd(r,yy,sr,nperseg=2048);_,W=welch(r,sr,nperseg=2048);H=abs(P/W);H=np.maximum(H,H.max()*1e-3)
def mp(H,n):
    L=np.log(np.concatenate([H,H[-2:0:-1]]));c=np.fft.ifft(L).real;m=len(c);w=np.zeros(m);w[0]=1;w[1:m//2]=2;w[m//2]=1;return np.fft.ifft(np.exp(np.fft.fft(c*w))).real[:n].astype(np.float32)
R3='3' in sys.argv
P0={'h1':mp(H**.75,1024),'h2':dirac(512),'h3':mp(H**.25/np.exp(np.log(H**.25).mean()),1024),
 'f1':jnp.array([[1.,.5,.2],[1.,2.,.3],[.1,-.1,.3]]),'f2':jnp.array([[1.,.5,.2],[1.,2.,.3],[.05,.1,-.2]])}
if R3:P0['h4']=dirac(512);P0['f3']=P0['f2']
def nl(p,x):
    a,b,c=p;return sum(a[k]*(jnp.tanh(b[k]*x+c[k])-jnp.tanh(c[k])) for k in range(3))
def fc(x,h):
    n=x.shape[-1]+h.shape[-1];n=1<<int(np.ceil(np.log2(n)));return jnp.fft.irfft(jnp.fft.rfft(x,n)*jnp.fft.rfft(h,n),n)[...,:x.shape[-1]]
def hpdc(x):return x
def mod(p,x):
    a=nl(p['f2'],fc(nl(p['f1'],fc(x,p['h1'])),p['h2']))
    if R3:a=nl(p['f3'],fc(a,p['h4']))
    return fc(a,p['h3'])
win=jnp.hanning(1024)
def st(x):
    n=(x.shape[-1]-1024)//512;ix=np.arange(1024)[None]+512*np.arange(n)[:,None];return jnp.abs(jnp.fft.rfft(x[:,ix]*win))+1e-3
pe=lambda x:x[:,1:]-.85*x[:,:-1]
def loss(p,x,y):
    o=mod(p,x);w=1/(jnp.mean(y**2,1)+1e-3);e=jnp.mean(jnp.mean((o-y)[:,2000:]**2,1)*w)
    d,q=pe(o),pe(y);e2=jnp.mean(jnp.mean((d-q)[:,2000:]**2,1)/(jnp.mean(q**2,1)+1e-4));A,B=st(o),st(y)
    return e+e2+.15*jnp.mean(jnp.abs(jnp.log(A)-jnp.log(B)))
import os
if os.path.exists(f'{out}.npz') and 'warm' in sys.argv:
    q=np.load(f'{out}.npz');P0={k:jnp.asarray(q[k]) for k in P0}
sch=optax.exponential_decay(4e-3,500,.7);op=optax.multi_transform({'h':optax.adam(lambda i:sch(i)*.4),'f':optax.adam(lambda i:sch(i)*3)},{k:k[0] for k in P0});s=op.init(P0);p=P0
@jax.jit
def step(p,s,x,y):
    l,g=jax.value_and_grad(loss)(p,x,y);u,s=op.update(g,s,p);return optax.apply_updates(p,u),s,l
ev=jax.jit(mod);t=time.time();i=0;best=(9,P0)
def esr():
    o=np.asarray(ev(p,X[te]));return float(np.mean(((o-Y[te])[:,2000:]**2).mean(1)/(Y[te]**2).mean(1)))
while time.time()-t<T:
    b=rs.choice(tr,8,replace=False);p,s,l=step(p,s,X[b],Y[b]);i+=1
    if i%100==0:
        e=esr()
        if e<best[0]:best=(e,jax.tree_util.tree_map(np.asarray,p))
        if i%300==0:print(out,i,'%.3f'%float(l),'test ESR %.4f'%e,flush=True)
p=best[1];np.savez(f'{out}.npz',ys=ys,**p);print(out,'BEST %.4f'%best[0],'steps',i)
o=np.asarray(ev(p,X[te]));z=lambda a:(a/abs(a).max()*.7)
sf.write(f'{out}_nam.wav',z(np.concatenate(Y[te])),sr);sf.write(f'{out}_fit.wav',z(np.concatenate(o)),sr)

# Offline tool for src/realamps.json: cab.py (cabinet), fit.py (one amp), export.py (json). Needs jax, optax, scipy, soundfile, the .nam files in /tmp/nam and black guitar notes in ./di
import numpy as np,json,base64,sys,os
E=lambda h:base64.b64encode(np.asarray(h,'<f4').tobytes()).decode()
def fc(x,h):
    n=1<<int(np.ceil(np.log2(x.shape[-1]+len(h))));return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[...,:x.shape[-1]]
nl=lambda p,x:sum(p[0][k]*(np.tanh(p[1][k]*x+p[2][k])-np.tanh(p[2][k])) for k in range(3))
X=np.load('/tmp/fit/X.npy');J={'cab':E(np.load('/tmp/fit/cab.npy')),'amps':{}}
def tail(h):
    h=h.copy();n=len(h);h[n*3//4:]*=np.hanning(n//2)[n//4:];return h
for n in sys.argv[1:]:
    p=np.load(f'/tmp/fit/{n}.npz');st=[('h1','f1'),('h2','f2')]+([('h4','f3')] if 'h4' in p else []);x=X;S=[]
    for h,f in st:
        x=fc(x,tail(p[h]));R=float(min(60,np.percentile(abs(x),99.99)*1.6));print(n,h,'R %.2f'%R);S.append({'h':E(tail(p[h])/R),'r':round(R,3),'f':[[round(float(v),5) for v in r] for r in p[f]]});x=nl(p[f],x)
    J['amps'][n]={'stages':S,'out':E(tail(p['h3']))}
json.dump(J,open('/home/user/rydellmusik/src/realamps.json','w'),separators=(',',':'));print(os.path.getsize('/home/user/rydellmusik/src/realamps.json'))

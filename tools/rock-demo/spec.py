import sys,numpy as np,soundfile as sf
B=[(20,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]
def bands(x,sr):
    if x.ndim>1:x=x.mean(1)
    X=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/sr);tot=X.sum()
    return [10*np.log10(X[(f>=a)&(f<b)].sum()/tot+1e-12) for a,b in B]
print('file'.ljust(34),' '.join(f'{a:>6}' for a,b in B),'  rms  peak')
for p in sys.argv[1:]:
    x,sr=sf.read(p);m=x if x.ndim==1 else x.mean(1)
    print(p.split('/')[-1][:34].ljust(34),' '.join(f'{v:6.1f}' for v in bands(x,sr)),f'{20*np.log10(np.sqrt(np.mean(m**2))):5.1f} {20*np.log10(abs(x).max()):5.1f}')

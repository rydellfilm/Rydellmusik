import subprocess,sys,numpy as np
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout,np.float32)
B=[(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]
print('file'.ljust(34),' '.join(f'{a}-{b}'.rjust(9) for a,b in B))
for p in sys.argv[1:]:
 x=rd(p);n=8192;w=np.hanning(n);S=np.zeros(n//2+1)
 fr=[x[i:i+n] for i in range(0,len(x)-n,n//2)];fr=[f for f in fr if np.sqrt(np.mean(f**2))>np.sqrt(np.mean(x**2))*.3]
 for f in fr:S+=np.abs(np.fft.rfft(f*w))**2
 hz=np.fft.rfftfreq(n,1/44100);e=[S[(hz>=a)&(hz<b)].sum() for a,b in B];t=sum(e)
 print(p.split('/')[-1][:34].ljust(34),' '.join(f'{10*np.log10(v/t):9.1f}' for v in e))

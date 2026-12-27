# Offline tool for src/realamps.json: cab.py (cabinet), fit.py (one amp), export.py (json). Needs jax, optax, scipy, soundfile, the .nam files in /tmp/nam and black guitar notes in ./di
import json,numpy as np,jax,jax.numpy as jnp
def load(f):
    j=json.load(open(f));w=np.array(j['weights'],np.float32);p=0
    def tk(*s):
        nonlocal p
        n=int(np.prod(s));r=w[p:p+n].reshape(s);p+=n;return r
    A=[]
    for c in j['config']['layers']:
        ch=c['channels'];a={'re':tk(ch,c['input_size'],1),'L':[],'d':c['dilations']}
        for d in c['dilations']:a['L'].append((tk(ch,ch,3),tk(ch),tk(ch,1,1),tk(ch,ch,1),tk(ch)))
        a['h']=tk(c['head_size'],ch,1);a['hb']=tk(c['head_size']) if c['head_bias'] else np.zeros(c['head_size'],np.float32);A.append(a)
    hs=tk(1)[0];assert p==len(w);return A,hs
def conv(x,w,d=1):
    return jax.lax.conv_general_dilated(x[None],w,(1,),[((w.shape[2]-1)*d,0)],rhs_dilation=(d,))[0]
def run(M,x):
    A,hs=M;c=jnp.asarray(x,jnp.float32)[None];x=c;head=0
    for a in A:
        x=conv(x,a['re'])
        for d,(w,b,m,o,ob) in zip(a['d'],a['L']):
            t=jnp.tanh(conv(x,w,d)+b[:,None]+conv(c,m));head=head+t;x=x+conv(t,o)+ob[:,None]
        head=conv(head,a['h'])+a['hb'][:,None]
    return np.asarray(hs*head[0])
def nam(M,x):
    pad=np.zeros(8192,np.float32);return run(M,np.concatenate([pad,x]))[8192:]

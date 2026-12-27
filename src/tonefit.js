// What sounds when in a track, once its own tone is known (ownsound.js): every moment of the track is put together from the tone at every pitch, as few and as
// strong as it takes. A held chord then stays one held chord, and an overtone is not taken for a note, because the tone already contains it.
// The listener (bp-worker.js) still says where notes are struck and which weak ones are real.
import {hz,SR,N,HOP} from './trackread.js';
import {frameTime} from './wellplayed.js';
const LO=36,HI=96,ST=2,db=v=>20*Math.log10(v+1e-9);
/* the tone of pitch m as a list of (bin, share) */
function shape(T,m,K){let q=T.keys[0];for(const k of T.keys)if(Math.abs(k.m-m)<Math.abs(q.m-m))q=k;const f=hz(m)*N/SR,w=2**(T.wide/1200)-1,v=new Map();for(let h=0;h<q.L.length;h++){const c=f*(h+1);if(c>K-3)break;const s=Math.hypot(.9,c*w),a=Math.hypot(q.L[h],q.R[h])/Math.sqrt(s);if(a<1e-3)continue;for(let k=Math.max(1,Math.ceil(c-2.6*s));k<=Math.min(K-1,c+2.6*s);k++)v.set(k,(v.get(k)||0)+a*Math.exp(-((k-c)**2)/(2*s*s)))}
 const e=Math.sqrt([...v.values()].reduce((a,x)=>a+x*x,0))||1;return {k:Int32Array.from(v.keys()),a:Float32Array.from(v.values(),x=>x/e)}}
/* strength of every pitch, 21 times a second: [pitch][frame], relative to the strongest */
export function strengths(P,T,{turns=40,thin=.08}={}){const K=Math.floor(5500*N/SR),F=Math.floor(P.F/ST),W=[];for(let m=LO;m<=HI;m++)W.push(shape(T,m,K));const M=W.length,A=Array.from({length:M},()=>new Float32Array(F)),v=new Float32Array(K),y=new Float32Array(K),sum=W.map(w=>w.a.reduce((a,x)=>a+x,0)+thin),flat=1/Math.sqrt(K);let top=0;
 for(let i=0;i<F*ST;i+=7)for(let k=1;k<K;k++)top=Math.max(top,P.o[i*P.K+k]);top=Math.sqrt(top)||1;
 const a=new Float32Array(M+1);for(let f=0;f<F;f++){let any=0;for(let k=0;k<K;k++){v[k]=Math.sqrt(P.o[f*ST*P.K+k])/top;any=Math.max(any,v[k])}if(any<2e-4)continue;if(!f)a.fill(.05);else for(let j=0;j<=M;j++)a[j]=Math.max(.003,a[j]); /* from the moment before: quicker, and steadier */
  for(let r=0;r<(f?Math.round(turns*.6):turns*2);r++){y.fill(a[M]*flat+1e-7);for(let j=0;j<M;j++){const {k,a:s}=W[j],x=a[j];if(x>1e-6)for(let i=0;i<k.length;i++)y[k[i]]+=x*s[i]}for(let k=1;k<K;k++)y[k]=v[k]/y[k];for(let j=0;j<M;j++){const {k,a:s}=W[j];let g=0;for(let i=0;i<k.length;i++)g+=s[i]*y[k[i]];a[j]*=g/sum[j]}let g=0;for(let k=1;k<K;k++)g+=y[k];a[M]*=g*flat/(flat*K+thin)}
  for(let j=0;j<M;j++)A[j][f]=a[j]}
 return {A,F,at:f=>(f*ST*HOP+N/2)/SR}}
/* strengths + what the listener heard -> notes */
export function fitNotes(P,T,{fr,on},{under=26,min=.12,X=strengths(P,T)}={}){const {A,F,at}=X,all=[];for(const r of A)for(let f=0;f<F;f+=3)if(r[f]>0)all.push(r[f]);all.sort((a,b)=>a-b);const top=db(all[Math.floor(all.length*.995)]||1),HF=Math.floor(fr.length/88),ear=(X,m,a,b)=>{const k=m-21;let x=0;for(let i=Math.max(0,Math.round(a/frameTime(1000)*1000));i<Math.min(HF,Math.round(b/frameTime(1000)*1000));i++)x=Math.max(x,X[i*88+k]);return x},out=[],dt=at(1)-at(0);
 for(let j=0;j<A.length;j++){const m=LO+j,r=A[j],L=Float32Array.from(r,(v,f)=>db(((r[f-1]??v)+2*v+(r[f+1]??v))/4)-top);
  for(let f=0;f<F;f++){if(L[f]<-under)continue;let e=f,gap=0,pk=L[f];const s=f;for(;e<F&&gap<5;e++){if(L[e]<Math.max(-under-6,pk-24))gap++;else{gap=0;pk=Math.max(pk*.98+L[e]*.02,L[e])}
     if(e-s>4&&L[e+1]!==undefined){const was=Math.min(L[e-2],L[e-1],L[e]),now=Math.max(L[e+1],L[e+2]??-99);let was4=-99;for(let q=Math.max(s,e-9);q<=e;q++)was4=Math.max(was4,L[q]);const up=now-was,o=ear(on,m,at(e)-.12,at(e)+.16); /* struck again: it gets louder than it has been, or it was nearly gone. A pad that only waves up and down is one note */
      if(up>5&&now>was4+3&&o>90||up>8&&o>200||up>14){e++;break}}}
   const z=e-gap,t0=at(s),d=(z-s)*dt;f=Math.max(s,e-1);if(d<min)continue;
   /* the exact start: where the listener is surest near by */
   let t=t0;{let b=90;for(let i=Math.max(0,Math.round((t0-.12)*HF/frameTime(HF)));i<Math.min(HF,Math.round((t0+.14)*HF/frameTime(HF)));i++)if(on[i*88+m-21]>b){b=on[i*88+m-21];t=frameTime(i)}}
   let q=0,c=0,mx=-99;for(let i=s;i<z;i++){q+=L[i];c++;mx=Math.max(mx,L[i])}const heard=ear(fr,m,t0-.05,t0+d);if(!(heard>110||heard>70&&mx>-8))continue;out.push({t,d:Math.max(.06,t0+d-t),m,l:mx,mean:q/c,heard})}}
 out.sort((a,b)=>a.t-b.t||a.m-b.m);
 /* a waving tone leaks into the key beside it, and a strong note into the ones an octave or more below, which have it as an overtone */
 const over=(q,n)=>Math.min(q.t+q.d,n.t+n.d)-Math.max(q.t,n.t);return out.filter(n=>{const up=out.filter(q=>[12,19,24].includes(q.m-n.m)&&q.mean>n.mean+7&&over(q,n)>0);return up.reduce((a,q)=>a+over(q,n),0)<n.d*.5}).filter(n=>!out.some(q=>Math.abs(q.m-n.m)===1&&q.l>n.l+5&&q.heard>n.heard&&Math.min(q.t+q.d,n.t+n.d)-Math.max(q.t,n.t)>n.d*.6))}

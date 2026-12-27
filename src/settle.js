// The rebuilt sound is played back and laid beside the recording's own track, and what differs is put right: how loud it is and how much there is of every pitch region
// (Dary, Dec 27: "musikstämman för svag", "gitarren inte fullt utvecklad"). Measuring overtone by overtone is careful and always ends up a little thin; this closes the gap.
import {fft} from './analyze.js';
import {hz} from './trackread.js';
import {makeTone} from './ownsound.js';
const N=2048,HOP=1024,EDGE=Array.from({length:15},(_,i)=>80*2**(i/2)).filter(f=>f<10500),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* the notes played with the tone, two sides, from second a and so long */
export function render(T,notes,level,a,len,sr){const need=new Set(notes.filter(n=>n.t<a+len&&n.t+n.d+3>a).map(n=>T.keys.reduce((b,k)=>Math.abs(k.m-n.m)<Math.abs(b.m-n.m)?k:b).m)),S=makeTone({...T,keys:need.size?T.keys.filter(k=>need.has(k.m)):T.keys.slice(0,1)}),L=Math.round(len*sr),Y=[new Float32Array(L),new Float32Array(L)];for(const n of notes){if(n.t>a+len||n.t+n.d+S.rel*5<a)continue;const z=S.zones[S.row[clamp(Math.round(n.m)-S.lo,0,S.row.length-1)]],r=2**((n.m-z.root)/12)*S.sr/sr,g=n.v*level,i0=Math.round((n.t-a)*sr),e=Math.round((n.d+S.rel*5)*sr),ls=z.ls-z.off,le=z.le-z.off;
  for(let j=Math.max(0,-i0);j<e&&i0+j<L;j++){let p=j*r;if(p>=le)p=ls+(p-ls)%(le-ls);const k=Math.floor(p),f=p-k,t=j/sr,q=g*Math.min(1,t/.004)*(T.fall?10**(-T.fall*Math.min(t,n.d)/20):1)*(t>n.d?Math.exp(-(t-n.d)/S.rel):1);for(let c=0;c<2;c++)Y[c][i0+j]+=q*(S.data[c][z.off+k]*(1-f)+S.data[c][z.off+k+1]*f)}}return Y}
/* power in every half octave */
function bands(chans,sr,o0=0,n=chans[0].length){const P=new Float64Array(EDGE.length),re=new Float64Array(N),im=new Float64Array(N),X=[chans[0],chans[1]||chans[0]];for(let o=o0;o+N<=o0+n;o+=HOP){for(let i=0;i<N;i++){const w=.5-.5*Math.cos(2*Math.PI*i/N);re[i]=(X[0][o+i]||0)*w;im[i]=(X[1][o+i]||0)*w}fft(re,im);for(let k=1;k<N/2;k++){const f=k*sr/N;if(f<EDGE[0])continue;let b=0;while(b<EDGE.length-1&&f>=EDGE[b+1])b++;P[b]+=re[k]**2+im[k]**2+re[N-k]**2+im[N-k]**2}}return P}
/* parts: [{notes,timbre,level}] that together are this track. Changes timbre and level in place. Gives how far off it was and is, in dB, over the regions that matter */
export function settle(chans,sr,parts,{len=12,turns=2}={}){let was=null,now=null;
 for(const p of parts){const end=Math.max(...p.notes.map(n=>n.t+n.d));let a=0,best=-1;for(let t=0;t<Math.max(1,end-len/2);t+=4){let s=0;for(const q of parts){let x=0;for(const n of q.notes)x+=Math.max(0,Math.min(n.t+n.d,t+len)-Math.max(n.t,t))*n.v*q.level;s+=q===p?x:-x}if(best<0||s>best){best=Math.max(0,s);a=t}}
  p.at=a;p.goal=bands(chans,sr,Math.round(a*sr),Math.min(Math.round(len*sr),chans[0].length-Math.round(a*sr)))}
 const hear=(q,p)=>bands(render(q.timbre,q.notes,q.level*2.5,p.at,len,sr),sr);
 for(let r=0;r<turns;r++){const H=parts.map(p=>parts.map(q=>hear(q,p)));parts.forEach((p,pi)=>{const mine=H[pi][pi],goal=[...p.goal].map((v,b)=>Math.max(v*.1,v-H[pi].reduce((s,x,i)=>i===pi?s:s+x[b],0))),top=Math.max(...goal),d=[...goal].map((v,b)=>v<top*1e-4?0:clamp(10*Math.log10((v+top*1e-7)/(mine[b]+top*1e-7)),-12,12)),off=d.reduce((s,x,b)=>s+Math.abs(x)*(goal[b]>top*1e-3?1:0),0)/(goal.filter(v=>v>top*1e-3).length||1);
   if(!r)was=Math.max(was??0,off);if(r===turns-1)now=Math.max(now??0,off);
   /* evenly over the pitch: no steps between the regions, and at most 14 dB in all */
   p.eq=(p.eq||d.map(()=>0)).map((v,b)=>clamp(v+(d[b]*2+(d[b-1]??d[b])*.5+(d[b+1]??d[b])*.5)/3,-14,14));const step=p.eq.map((v,b)=>v-(p.was?.[b]||0));p.was=p.eq;
   const at=f=>{const x=clamp(Math.log2(f/EDGE[0])*2-.5,0,EDGE.length-1),i=Math.floor(x);return 10**((step[i]+(x-i)*((step[i+1]??step[i])-step[i]))/20)};
   for(const k of p.timbre.keys){const f=hz(k.m);k.L=k.L.map((v,h)=>+(v*at(f*(h+1))).toPrecision(3));k.R=k.R.map((v,h)=>+(v*at(f*(h+1))).toPrecision(3));if(k.X)k.X=k.X.map(([q,l,s])=>[q,+(l*at(f*q)).toPrecision(3),+(s*at(f*q)).toPrecision(3)])}
   if(p.timbre.pick)p.timbre.pick={...p.timbre.pick,g:p.timbre.pick.g.map((v,i)=>+(v*Math.max(1,at(p.timbre.pick.f[i]*1.2))).toPrecision(3))}})}
 for(const p of parts){delete p.at;delete p.goal;delete p.eq;delete p.was}return {was,now}}

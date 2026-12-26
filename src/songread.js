// The form of a whole song, read from its split tracks: where every beat is, which beat is "one", the key (also when it changes on the way),
// and one chord per bar. For the guide's "the band plays its chords" (Dary, Dec 26: "automatisera att appens band spelar in låtens ackord").
// analyze.js reads a short loop well. A whole song needs three things more, and they are here:
//   1. "one" is chosen by reading the chords four times, once from each beat, and keeping the reading that fits best (plus the backbeat)
//   2. bars that come back (the next verse, the next chorus, also in another key) are heard together, so one unclear bar does not get a chord of its own
//   3. the key is followed through the song, so a last chorus a semitone up is read in its own key
// Pure functions on arrays at analyze.js' SR (no browser parts), so tools/songread-check.mjs can test it in node.
import {analyze,SR,FPS,TPL,norm,sumIn,findKey,stft,onsets,fft} from './analyze.js';
const W={low:1,key:.12,fifth:.3,bass:.35,chg:.09,beat:.12,kick:.02};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s},rot=(c,k)=>c.map((_,i)=>c[(i-k+120)%12]);
const MAJ=[0,2,4,5,7,9,11],MIN=[0,2,3,5,7,8,10];
/* does a chord belong to a key: 1 = all its notes do (and the major fifth of a minor key), 0 = not */
const inKey=(T,k,mi)=>{const s=mi?MIN:MAJ,r=(T.root-k+12)%12,h=n=>s.includes((r+n)%12);if(mi&&r===7&&T.q==='maj')return .7;if(T.q==='min'&&mi&&r===2||!mi&&r===11)return .3;return h(0)&&h(T.q==='maj'?4:3)&&h(7)?1:h(0)?.25:0};
const rmsIn=(x,a,b)=>{if(!x)return 0;let s=0,n=0;for(let i=Math.max(0,Math.round(a*SR)),e=Math.min(x.length,Math.round(b*SR));i<e;i+=2){s+=x[i]*x[i];n++}return n?Math.sqrt(s/n):0};
const quant=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[clamp(Math.floor(q*(s.length-1)),0,s.length-1)]??0};

/* the bass note, frame by frame: a note counts with its overtones. (A small speaker's worth of bass has hardly any fundamental, and its third
   overtone is a fifth: taken for the note itself, an A chord became an E chord.) */
function lowNotes(x){const N=4096,hop=1024,lo=28,hi=55,H=[1,.9,.75,.55,.4,.3],bin=f=>f*N/SR,out=[],q=[];for(let p=lo;p<=hi;p++)q.push(H.map((w,h)=>[bin(440*2**((p-69)/12)*(h+1)),w]));
 stft(x,N,hop,(i,m)=>{const c=new Float32Array(12),s=q.map(L=>{let a=0;for(const [b,w] of L){const k=Math.round(b);a+=w*Math.sqrt(Math.max(m[k]||0,.7*(m[k+(b>k?1:-1)]||0)))}return a}),M=Math.max(...s);if(M>0){for(let k=0;k<s.length;k++){const v=s[k]/M;if(v>.6&&s[k]>=(s[k-1]||0)&&s[k]>=(s[k+1]||0))c[(k+lo)%12]=Math.max(c[(k+lo)%12],v**6*Math.min(1,M))}}out.push(c)});
 return {fr:out,t0:(N/2)/SR,fps:SR/hop}}
/* how much of each note sounds on every beat: the chords (n), the lowest notes (b), and how strong it is (e) */
function beatsOf(F,t){return t.slice(0,-1).map((a,i)=>{const b=t[i+1],d=(b-a)*.08,n=sumIn(F.C,a+d,b),l=sumIn(F.CB,a+d,b);let e=0;for(const v of n.c)e+=v*v;return {n:norm(n.c),b:norm(l.c),e:n.n?Math.sqrt(e)/n.n:0}})}
function barsOf(B,p,W=[1.1,1,1.1,.8]){const o=[];for(let i=p;i+2<=B.length;i+=4){const n=new Float32Array(12),b=new Float32Array(12);let e=0;for(let k=0;k<4;k++){const x=B[i+k];if(!x)continue;const g=W[k]*Math.sqrt(x.e||0);e+=x.e/4;for(let j=0;j<12;j++){n[j]+=x.n[j]*g;b[j]+=x.b[j]*g*(k?.7:1.3)}}o.push({n:norm(n),b:norm(b),e})}return o}

/* bars that come back: the same stretch of bars somewhere else in the song, in any key. Each bar borrows from its best matches */
function together(bars,W=3){const N=bars.length,D=bars.map(x=>norm(Float32Array.from([...x.n,...x.b.map(v=>.6*v)]))),R=[];for(let k=0;k<12;k++)R.push(bars.map(x=>norm(Float32Array.from([...rot(x.n,k),...rot(x.b,k).map(v=>.6*v)]))));
 return bars.map((x,i)=>{const M=[];
  for(let j=0;j<N;j++){if(Math.abs(j-i)<4)continue;let best=0,bk=0;for(let k=0;k<12;k++){let s=0,w=0;for(let d=-W;d<=W;d++){const a=D[i+d],b=R[k][j+d];if(!a||!b)continue;const g=1-Math.abs(d)/(W+2);s+=g*dot(a,b);w+=g}if(w<2.2)continue;s/=w;if(k)s-=.015;if(s>best){best=s;bk=k}}M.push([best,j,bk])}
  M.sort((a,b)=>b[0]-a[0]);const n=Float32Array.from(x.n,v=>1.6*v),b=Float32Array.from(x.b,v=>1.6*v),top=M[0]?.[0]||0;
  for(const [s,j,k] of M.slice(0,5)){if(s<.8||s<top-.06)break;const g=(s-.7)*3;const p=rot(bars[j].n,k),q=rot(bars[j].b,k);for(let z=0;z<12;z++){n[z]+=g*p[z];b[z]+=g*q[z]}}
  return {...x,n:norm(n),b:norm(b)}})}

/* the key of every bar: one key as long as possible, a new one only where the notes clearly ask for it */
function keysOf(bars,K0){const N=bars.length,KS=[];for(let k=0;k<12;k++)KS.push(k);const sc=K0.minor?MIN:MAJ,E=bars.map(b=>KS.map(k=>{let s=0;for(let i=0;i<12;i++)s+=b.n[i]*b.n[i]*(sc.includes((i-k+12)%12)?1:-1.6);return s*Math.min(1,b.w??1)}));
 let V=E[0].map((e,k)=>e+(k===K0.key?1.5:0)),bk=[];const CH=6;
 for(let i=1;i<N;i++){const m=Math.max(...V)-CH,mi=V.indexOf(m+CH),nv=[],pb=[];for(let k=0;k<12;k++){const st=V[k]>=m;nv.push((st?V[k]:m)+E[i][k]);pb.push(st?k:mi)}V=nv;bk.push(pb)}
 let s=V.indexOf(Math.max(...V));const o=[s];for(let i=bk.length-1;i>=0;i--){s=bk[i][s];o.unshift(s)}return o}

/* one chord per bar. Returns the path and how well it fits (per bar) */
function chordsOf(bars,keys,mi,bw,CHG=W.chg){const N=bars.length,nT=TPL.length,E=bars.map((B,i)=>TPL.map(T=>{return dot(B.n,T.t)+bw*B.b[T.root]+W.fifth*bw*B.b[(T.root+7)%12]+W.key*inKey(T,keys[i],mi)}));
 let V=E[0].slice();const bk=[];for(let b=1;b<N;b++){const m=Math.max(...V),q=V.indexOf(m),nv=[],pb=[];for(let j=0;j<nT;j++){const st=V[j]>=m-CHG;nv.push((st?V[j]:m-CHG)+E[b][j]);pb.push(st?j:q)}V=nv;bk.push(pb)}
 const fit=Math.max(...V)/N;let s=V.indexOf(Math.max(...V));const p=[s];for(let b=bk.length-1;b>=0;b--){s=bk[b][s];p.unshift(s)}return {p,fit}}

export function readSong(S,o={}){ /* o = {mul, shift}: put right by hand, the tempo doubled or halved, or "one" moved by so many beats */
 const A0=o.A||analyze(S),A={...A0};if(o.mul)A.bpm*=o.mul;const F={...A.feat,CB:W.low?lowNotes(S.bass||S.other||S.mix):A.feat.CB},P=60/A.bpm,dur=A.dur,O=F.O;
 let first=A.beat0;while(first-P>-.06)first-=P;const t=[];for(let x=first;x<dur+P;x+=P)t.push(x);
 const B=beatsOf(F,t),K0={key:A.key,minor:A.minor},bw=S.bass&&rmsIn(S.bass,0,dur)>.15*rmsIn(S.other,0,dur)?W.bass:.2,loud=clamp((20*Math.log10((rmsIn(S.drums,0,dur)+1e-6)/(Math.hypot(rmsIn(S.other,0,dur),rmsIn(S.vocals,0,dur),rmsIn(S.bass,0,dur))+1e-6))+22)/14,0,1); /* drums that can hardly be heard say nothing about where "one" is */
 /* the backbeat: a snare is bright and lands on 2 and 4, a kick is low and lands on 1 and 3 */
 const at=(a,x)=>{let m=0;const p=(x-O.t0)*FPS;for(let k=-2;k<=2;k++)m=Math.max(m,a[Math.round(p+k)]||0);return m},lo=[0,0,0,0],hi=[0,0,0,0];t.forEach((x,i)=>{const l=at(O.low,x),e=at(O.env,x);lo[i%4]+=l;hi[i%4]+=Math.max(0,e-.6*l)});
 const pct=(a,p)=>(a[p]+a[(p+2)%4])/((a[0]+a[1]+a[2]+a[3])||1)-.5;
 const tries=[0,1,2,3].map(p=>{const raw=barsOf(B,p),keys=keysOf(raw,K0),c=chordsOf(raw,keys,K0.minor,bw);return {p,raw,fit:c.fit,beat:pct(lo,p)-pct(hi,p),kick:lo[p]/(Math.max(...lo)||1)}});
 const mf=Math.max(...tries.map(x=>x.fit));for(const x of tries)x.score=(x.fit-mf)+loud*(W.beat*x.beat+W.kick*x.kick);
 let T=tries.reduce((a,b)=>b.score>a.score?b:a);if(o.shift)T=tries[(T.p+o.shift+400)%4];
 const bars0=T.raw,eM=quant(bars0.map(b=>b.e),.9)||1;bars0.forEach(b=>b.w=Math.min(1,b.e/eM*2));
 const bars=together(bars0),keys=keysOf(bars,K0),C=chordsOf(bars,keys,K0.minor,bw);
 const chords=C.p.map((j,b)=>bars0[b].e<eM*.04?null:{root:TPL[j].root,q:TPL[j].q});
 const barT=bars0.map((_,b)=>t[T.p+4*b]);
 return {bpm:A.bpm,beats:t,down:T.p,d0:barT[0],dur,key:keys[0],minor:K0.minor,keys,chords,barT,tries:tries.map(({raw,...x})=>x),loud,A:A0}}

/* ---- the singer ---- */
/* where a new syllable or note starts, and how clearly */
export function starts(x){const O=onsets(x),e=O.env,o=[];for(let i=2;i<e.length-2;i++)if(e[i]>.12&&e[i]>=e[i-1]&&e[i]>e[i+1]&&e[i]>=e[i-2]&&e[i]>=e[i+2]){const t=O.t0+i/FPS;if(o.length&&t-o.at(-1)[0]<.09){if(e[i]>o.at(-1)[1])o[o.length-1]=[t,e[i]]}else o.push([t,e[i]])}return o}
/* the shape of a phrase that sinks in tempo: later and later over the first three quarters (s = how much per beat), then caught up on the way to the next downbeat. y and n in beats */
export const sinkAt=(y,s,n)=>{if(y<=0||y>=n)return 0;const a=2,z=n*.75,r=Math.max(0,y-a),up=s*(r<1?r*r/2:r-.5);if(y<=z)return up;const pk=s*(z-a-.5),u=(y-z)/(n-z);return pk*(1-(3*u*u-2*u*u*u))};
/* stretches of whole bars where the singer slows down against a steady beat, although everything around them keeps it. Only clear ones: every syllable has to fall into place on the bent beat */
export function sinks(ons,t0,P,bars,chords){const X=ons.map(([t,v])=>[(t-t0)/P,Math.min(1,.4+v)]),near=d=>Math.exp(-.5*(d/.07)**2),L=[];
 const lagAll=(()=>{let b=0,bs=-1;for(let d=-.15;d<=.15;d+=.005){let s=0;for(const [y,v] of X)s+=v*near(y-d-Math.round((y-d)*2)/2);if(s>bs){bs=s;b=d}}return b})();
 for(const n of [4,5,6])for(let b=0;b+n<=bars;b++){const x=X.filter(([y])=>y>b*4+2&&y<b*4+n*4-1.5).map(([y,v])=>[y-b*4-lagAll,v]);if(x.length<7)continue;const W=x.reduce((a,q)=>a+q[1],0),fit=s=>{let z=0;for(const [y,v] of x){let m=9;const c=Math.round(y*2);for(let k=c-2;k<=c+1;k++){const g=k/2+sinkAt(k/2,s,n*4),d=Math.abs(y-g);if(d<m)m=d}z+=v*near(m)}return z/W};
  const f0=fit(0);let best=0,bs=0;for(let s=.012;s<=.056;s+=.002){const f=fit(s);if(f>best){best=f;bs=s}}L.push({b,n,s:bs,f0,f:best,gain:best-f0,m:x.length})}
 /* one clear case is enough. Weaker ones count together where the same chords come back (every bridge, say) and the singer does the same thing there each time */
 L.sort((p,q)=>q.gain-p.gain);const at=(b,n)=>L.filter(c=>c.n===n&&Math.abs(c.b-b)<=1).reduce((p,c)=>!p||c.gain>p.gain?c:p,null),free=(o,c)=>!o.some(q=>c.b<q.b+q.n&&q.b<c.b+c.n);
 const like=(i,j,n)=>{if(!chords)return false;let ok=0,d=null;for(let k=0;k<n;k++){const p=chords[i+k],q=chords[j+k];if(!p||!q||p.q!==q.q)continue;const e=(q.root-p.root+12)%12;if(d==null)d=e;if(d===e)ok++}return ok>=n-1};
 let out=[];for(const c of L){if(c.gain<.18||c.f<.5)break;if(!free(out,c))continue;
  const G=[c];for(let j=0;j+c.n<=bars;j++)if(G.every(g=>Math.abs(g.b-j)>=c.n)&&like(c.b,j,c.n)){const q=at(j,c.n);if(q&&q.gain>.1&&G.every(g=>Math.abs(g.b-q.b)>=c.n))G.push(q)}
  const mg=G.reduce((x,g)=>x+g.gain,0)/G.length,mf=G.reduce((x,g)=>x+g.f,0)/G.length;if(c.gain>=.3&&c.f>=.6||G.length>1&&mg>=.2&&mf>=.52)for(const g of G)if(free(out,g)&&(G.length>1||g===c))out.push(g)}
 return Object.assign(out.sort((p,q)=>p.b-q.b),{lag:lagAll*P,all:L})}

/* the same recording's singing in two files (the split track, and a vocals file of your own): how many seconds later it comes in the first. conf: how sure, 0 to 1 */
export function offsetOf(a,b){const A=onsets(a).env,B=onsets(b).env,n=2**Math.ceil(Math.log2(A.length+B.length)),pad=x=>{const m=x.reduce((p,v)=>p+v,0)/x.length,o=new Float64Array(n);let s=0;for(let i=0;i<x.length;i++){o[i]=x[i]-m;s+=o[i]*o[i]}return [o,Math.sqrt(s)||1]};
 const [ar,sa]=pad(A),[br,sb]=pad(B),ai=new Float64Array(n),bi=new Float64Array(n);fft(ar,ai);fft(br,bi);const r=new Float64Array(n),q=new Float64Array(n);for(let i=0;i<n;i++){r[i]=ar[i]*br[i]+ai[i]*bi[i];q[i]=-(ai[i]*br[i]-ar[i]*bi[i])}fft(r,q); /* the conjugate turned round: a forward transform gives the answer */
 let m=-1e9,k=0;for(let i=0;i<n;i++)if(r[i]>m){m=r[i];k=i}const y0=r[(k-1+n)%n],y2=r[(k+1)%n],d=(y0-y2)/(2*(y0-2*m+y2)||1);return {at:((k<n/2?k:k-n)+d)/FPS,conf:m/n/(sa*sb)}}
/* how far from concert pitch the singing or playing is, in cents (-50 to 50) */
export function centsOf(x){const N=8192,hop=1024,H=new Float64Array(100);let last=[];stft(x,N,hop,(i,m)=>{let M=0;const lo=Math.round(180*N/SR),hi=Math.round(1100*N/SR),now=[];for(let b=lo;b<hi;b++)M=Math.max(M,m[b]);if(M>=1)
  for(let b=lo;b<hi;b++){if(m[b]<.15*M||m[b]<m[b-1]||m[b]<=m[b+1])continue;const p=Math.log(m[b-1]+1e-9),q=Math.log(m[b]+1e-9),r=Math.log(m[b+1]+1e-9),c=69+12*Math.log2((b+.5*(p-r)/(p-2*q+r))*SR/N/440);now.push(c);
   if(last.some(l=>Math.abs(l-c)<.04)){const u=((c-Math.round(c))*100+150)%100;H[Math.floor(u)]+=Math.sqrt(m[b]/M)}} /* held tones only: a slide or a vibrato says nothing */
  last=now});
 let best=0,bs=-1,all=0;for(let c=0;c<100;c++){let s=0;for(let d=-15;d<=15;d++)s+=H[(c+d+100)%100]*Math.exp(-.5*(d/7)**2);all+=H[c];if(s>bs){bs=s;best=c}}const share=all?H.reduce((a,v,c)=>a+(Math.min(Math.abs(c-best),100-Math.abs(c-best))<=15?v:0),0)/all:0;return share>.345?best-50:0}
/* how loud somebody sings while they sing, in dB */
export function sungDb(x){const n=Math.round(.4*SR),e=[];for(let i=0;i+n<=x.length;i+=n){let s=0;for(let j=i;j<i+n;j++)s+=x[j]*x[j];e.push(s/n)}const top=quant(e,.95),on=e.filter(v=>v>top*.05);return 10*Math.log10(on.reduce((a,b)=>a+b,0)/(on.length||1)+1e-12)}
/* the big parts of the song: bars where the players (without the singer) are clearly louder than in the rest, at least four together. null when it is even all through */
export function bigParts(S,barT,P){const X=['drums','bass','other','mix'].filter(k=>S[k]&&(k!=='mix'||!S.other)),db=barT.map(t=>10*Math.log10(X.reduce((a,k)=>a+rmsIn(S[k],t,t+4*P)**2,0)+1e-9)),N=db.length;
 const sm=db.map((_,i)=>{const a=db.slice(Math.max(0,i-2),i+3).sort((x,y)=>x-y);return a[a.length>>1]}),s=[...sm].filter(v=>v>-60).sort((a,b)=>a-b);if(s.length<16)return null;
 let c0=s[Math.floor(s.length*.25)],c1=s[Math.floor(s.length*.8)];for(let k=0;k<12;k++){const m=(c0+c1)/2,a=s.filter(v=>v<m),b=s.filter(v=>v>=m);if(!a.length||!b.length)return null;c0=a.reduce((x,y)=>x+y)/a.length;c1=b.reduce((x,y)=>x+y)/b.length}
 if(c1-c0<2)return null;const o=sm.map(v=>v>(c0+c1)/2);for(const v of [false,true])for(let i=0;i<N;){let j=i;while(j<N&&o[j]===o[i])j++;if(o[i]===v&&j-i<4&&i>0&&j<N)for(let k=i;k<j;k++)o[k]=!v;i=j}
 const n=o.filter(Boolean).length;return n<4||n>N-4?null:Object.assign(o,{gap:c1-c0})}

// What was heard in a recording -> parts that sound like somebody played them.
// audio2song.js used to write down every sound the listener reported, one by one: hundreds of short stray notes, a little early or
// late, never the same twice. Here all of it is read against the song's own beat instead:
//   1. a beat grid that follows the recording (tempo drift included), straight or triplet
//   2. the evidence for every note is collected per grid step, and bars that repeat vote together, so a stray sound in one bar
//      disappears and a note missed in one bar comes back
//   3. notes are chosen with the bar's chord and the key as a hint, overtones are removed, lengths are tied to what really sounds
//   4. the player's own timing and strength are kept, within reason
// Pure functions on arrays (no browser parts), so tools/wellplayed-check.mjs can test it in node.
import {readChords,findUpbeat} from './songband.js';
export const SR=22050;
const HOP=256,WIN=142,WSTEP=36164; /* the listener (bp-worker.js) gives 142 frames per window, windows are 36164 samples apart */
export const frameTime=i=>(Math.floor(i/WIN)*WSTEP+(i%WIN)*HOP)/SR;
const frameAt=t=>{const s=Math.max(0,t*SR),w=Math.floor(s/WSTEP);return w*WIN+Math.min(WIN-1,Math.round((s-w*WSTEP)/HOP))};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),h=s.length>>1;return s.length%2?s[h]:(s[h-1]+s[h])/2};
const quant=(a,q)=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(q*s.length))]};

/* ---- short-time spectra for the drums and for how hard things are played ---- */
export function fftReal(N){const cos=new Float32Array(N/2),sin=new Float32Array(N/2),rev=new Uint32Array(N),bits=Math.log2(N);
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N)}
 for(let i=0;i<N;i++){let r=0;for(let b=0;b<bits;b++)r|=((i>>b)&1)<<(bits-1-b);rev[i]=r}
 const re=new Float32Array(N),im=new Float32Array(N);
 return (x,o,w,mag)=>{for(let i=0;i<N;i++){const j=rev[i];re[i]=(x[o+j]||0)*w[j];im[i]=0}
  for(let len=2;len<=N;len<<=1){const h=len>>1,st=N/len;for(let i=0;i<N;i+=len)for(let j=0,k=0;j<h;j++,k+=st){const a=i+j,b=a+h,tr=re[b]*cos[k]+im[b]*sin[k],ti=im[b]*cos[k]-re[b]*sin[k];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}
  for(let i=0;i<=N/2;i++)mag[i]=Math.hypot(re[i],im[i])}}
/* energy per band and frame: hop 128 samples (5.8 ms) */
const DH=128,DN=512;
function bands(x,B){const f=fftReal(DN),w=new Float32Array(DN).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/DN)),m=new Float32Array(DN/2+1),n=Math.max(1,Math.floor(x.length/DH)),out=B.map(()=>new Float32Array(n)),R=B.map(([a,b])=>[Math.max(1,Math.round(a*DN/SR)),Math.min(DN/2,Math.round(b*DN/SR))]);
 for(let i=0;i<n;i++){f(x,i*DH-DN/2,w,m);for(let k=0;k<B.length;k++){let s=0;for(let b=R[k][0];b<=R[k][1];b++)s+=m[b]*m[b];out[k][i]=Math.sqrt(s)}}
 return out}
const DT=DH/SR;
/* how suddenly a band gets louder: the level just after minus just before */
const rise=e=>{const o=new Float32Array(e.length);for(let i=2;i<e.length-2;i++)o[i]=Math.max(0,Math.max(e[i],e[i+1],e[i+2])-Math.min(e[i-1],e[i-2]));return o};

/* ---- 1. the beat grid. bpm and d0 (bar 1) come from analyze.js; each beat may lean with the players, never jump ---- */
export function beatGrid(audio,bpm,d0,dur){
 const P=60/bpm,n=Math.ceil((dur-d0)/P)+1,env=new Float32Array(Math.ceil(dur/DT)+4);
 for(const [k,g] of [['drums',1],['bass',.6],['guitar',.35],['piano',.35],['other',.35],['mix',.8]]){const a=audio[k];if(!a||k==='mix'&&audio.drums)continue;
  for(const r of bands(a,[[30,160],[160,1500],[1500,9000]]).map(rise)){const q=quant(Array.from(r).filter(v=>v>0),.98)||1;for(let i=0;i<r.length&&i<env.length;i++)env[i]+=g*Math.min(1,r[i]/q)}}
 /* the chain of beats that hits the most starts while keeping the pace: a band without a click may be a whole beat off a fixed tempo after a minute */
 const p=P/DT,N=Math.min(env.length,Math.ceil(dur/DT)),sm=new Float32Array(N),mean=env.reduce((x,y)=>x+y,0)/env.length||1e-9;
 for(let i=0;i<N;i++)sm[i]=((env[i-2]||0)*.3+(env[i-1]||0)*.7+env[i]+(env[i+1]||0)*.7+(env[i+2]||0)*.3)/mean;
 const lo=Math.round(p*.86),hi=Math.round(p*1.16),pen=Float32Array.from({length:hi+1},(_,j)=>j>=lo?900*Math.log(j/p)**2:0),D=new Float32Array(N),from=new Int32Array(N).fill(-1);
 for(let i=0;i<N;i++){let m=0,at=-1;for(let j=lo;j<=hi&&j<=i;j++){const v=D[i-j]-pen[j];if(v>m){m=v;at=i-j}}D[i]=sm[i]+m;from[i]=at}
 let e=N-1;for(let i=Math.max(0,N-Math.round(p*1.2));i<N;i++)if(D[i]>D[e])e=i;const ch=[];for(let i=e;i>=0;i=from[i]){ch.unshift(i*DT);if(from[i]<0)break}
 if(ch.length<8){ch.length=0;for(let k=0;k<n;k++)ch.push(d0+k*P)}
 const stp=k=>(ch[Math.min(ch.length-1,k+8)]-ch[Math.max(0,k-8)])/(Math.min(ch.length-1,k+8)-Math.max(0,k-8));
 while(ch[0]-stp(0)>-.05)ch.unshift(ch[0]-stp(0));while(ch.at(-1)<dur)ch.push(ch.at(-1)+stp(ch.length-1));
 /* a clear beat stays where it was played; the ones between lie on a straight line through their neighbours */
 const K=ch.length,str=ch.map(t=>{const i=Math.round(t/DT);let m=0;for(let j=i-3;j<=i+3;j++)m=Math.max(m,env[j]||0);return m}),th=quant(str,.35),beats=[];
 for(let k=0;k<K;k++){let sw=0,sx=0,sy=0,sxx=0,sxy=0;for(let j=Math.max(0,k-8);j<Math.min(K,k+9);j++){if(str[j]<=th)continue;const w=str[j]*Math.exp(-.5*((j-k)/3)**2),x=j-k,y=ch[j]-ch[k]-x*P;sw+=w;sx+=w*x;sy+=w*y;sxx+=w*x*x;sxy+=w*x*y}
  let o=0;if(sw>0){const det=sw*sxx-sx*sx;o=det>1e-3*sw*sw?(sxx*sy-sx*sxy)/det:sy/sw}beats.push(ch[k]+clamp(o,-.05,.05))}
 /* bar 1: the beat nearest to where analyze.js heard it, or a whole number of bars before that */
 let i0=0;beats.forEach((t,i)=>{if(Math.abs(t-d0)<Math.abs(beats[i0]-d0))i0=i});return barFrom(beats,i0%4)}
/* bar 1 at beat k (0-3): an upbeat before it becomes a bar of its own, started before the recording does, so nothing played there is lost */
const barFrom=(beats,k)=>{const o=beats.slice();if(k){const s=o[1]-o[0];for(let i=k;i<4;i++)o.unshift(o[0]-s)}return o};
/* time of a place on the grid (in beats) and back */
export const timeOf=(beats,x)=>{const k=clamp(Math.floor(x),0,beats.length-2);return beats[k]+(x-k)*(beats[k+1]-beats[k])};
const beatOf=(beats,t)=>{let lo=0,hi=beats.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(beats[m]<=t)lo=m;else hi=m-1}return lo+(t-beats[lo])/(beats[lo+1]-beats[lo])};

/* straight sixteenths or triplets: which grid the starts of notes really sit on */
function division(beats,starts){let e4=0,e3=0,w=0;for(const [t,v] of starts){const x=beatOf(beats,t);if(x<0)continue;const f=x-Math.floor(x);if(f<.1||f>.9||Math.abs(f-.5)<.06)continue; /* beats and halves say nothing (a half is no triplet, but strummed eighths over a shuffle are common) */
  e4+=v*Math.min(Math.abs(f-.25),Math.abs(f-.75),Math.abs(f-.5));e3+=v*Math.min(Math.abs(f-1/3),Math.abs(f-2/3));w+=v}
 return w>0&&e3<e4*.8?3:4}

/* ---- 2. bars that repeat vote together ---- */
function vote(E,bars,size,own=.5,min=.72){ /* E: Float32Array bars*size of evidence 0..1 -> the same, each bar mixed with the bars most like it */
 const nrm=new Float32Array(bars),c=new Float32Array(E.length);
 for(let b=0;b<bars;b++){let s=0;for(let i=b*size;i<(b+1)*size;i++){const v=E[i]>.15?E[i]:0;c[i]=v;s+=v*v}nrm[b]=Math.sqrt(s)}
 const out=new Float32Array(E.length),reps=new Float32Array(bars);
 for(let b=0;b<bars;b++){const L=[];if(nrm[b]>0)for(let a=0;a<bars;a++){if(a===b||!nrm[a])continue;let d=0;for(let i=0;i<size;i++)d+=c[b*size+i]*c[a*size+i];d/=nrm[a]*nrm[b];if(d>min)L.push([a,d])}
  L.sort((x,y)=>y[1]-x[1]);L.length=Math.min(L.length,6);const W=L.reduce((s,[,d])=>s+d,0),o=L.length?own+(1-own)/(1+L.length):1;reps[b]=L.length;
  for(let i=0;i<size;i++){let m=0;for(const [a,d] of L)m+=E[a*size+i]*d;out[b*size+i]=o*E[b*size+i]+(L.length?(1-o)*m/W:0)}}
 return {E:out,reps}}

/* ---- 3. pitched parts ---- */
const SCALE=m=>m?[0,2,3,5,7,8,10,11]:[0,2,4,5,7,9,11];
const TONES={maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],min7:[0,3,7,10]};
/* kind -> range (MIDI), what counts as a start / as sounding, how many voices */
const KIND={bass:{lo:26,hi:60,on:.36,fr:.24,off:.2,poly:1},vocals:{lo:45,hi:88,on:.36,fr:.3,off:.24,poly:1},backing:{lo:45,hi:88,on:.36,fr:.3,off:.24,poly:1},guitar:{lo:38,hi:88,on:.36,fr:.26,off:.2,poly:6},piano:{lo:28,hi:100,on:.36,fr:.26,off:.2,poly:6},other:{lo:33,hi:96,on:.38,fr:.28,off:.22,poly:5}};
export function pitched(kind,{fr,on},G,audio){
 const K=KIND[kind]||KIND.other,{beats,div,bars,chords,key,minor}=G,S=4*div,n=fr.length/88,slots=bars*S,Eon=new Float32Array(slots*88),Efr=new Float32Array(slots*88),At=new Float32Array(slots*88);
 const st=Array.from({length:slots+1},(_,s)=>timeOf(beats,s/div));
 for(let s=0;s<slots;s++){const h0=s?(st[s]-st[s-1])/2:.05,h1=(st[s+1]-st[s])/2,a=Math.max(0,frameAt(st[s]-h0)),b=Math.min(n-1,frameAt(st[s]+h1)-1),c=Math.max(0,frameAt(st[s])),d=Math.min(n-1,frameAt(st[s+1])-1);
  for(let p=K.lo-21;p<=K.hi-21;p++){let m=0,at=0;for(let i=a;i<=b;i++){const v=on[i*88+p];if(v>m){m=v;at=i}}Eon[s*88+p]=m;At[s*88+p]=m?frameTime(at)-st[s]:0;
   let q=0;for(let i=c;i<=d;i++)q+=fr[i*88+p];Efr[s*88+p]=d>=c?q/(d-c+1):0}}
 /* the two grid steps on each side of one start both see it: only the stronger keeps it */
 for(let p=0;p<88;p++)for(let s=1;s<slots;s++){const i=s*88+p,j=i-88;if(Eon[i]>.1&&Eon[j]>.1&&st[s]+At[i]-(st[s-1]+At[j])<.045){if(Eon[i]>Eon[j])Eon[j]=0;else Eon[i]=0}}
 const V=vote(Eon,bars,S*88),F=vote(Efr,bars,S*88,.6),eo=V.E,ef=F.E;
 const sc=new Set(SCALE(minor).map(i=>(i+key)%12)),notes=[],lv=audio?bands(audio,[[60,6000]])[0]:null;
 /* what a real start looks like in this track: the listener is sure of the played notes and half sure of rattle and overtones */
 const TH=(()=>{const c=[];for(let s=0;s<slots;s++)for(let p=K.lo-21;p<=K.hi-21;p++){const i=s*88+p;if(eo[i]>.25&&ef[i]>.12)c.push(eo[i])}return clamp(split2(c,.3,.9),K.on+.1,.62)})();
 const hint=(m,s)=>{const c=chords[Math.floor(s/S)],pc=m%12;return c&&(TONES[c.q]||TONES.maj).some(i=>(c.root+i)%12===pc)?.07:sc.has(pc)?0:-.12};
 for(let s=0;s<slots;s++){
  const cand=[];for(let p=K.lo-21;p<=K.hi-21;p++){const i=s*88+p,o=eo[i]+hint(p+21,s),f=Math.max(ef[i],s+1<slots?ef[i+88]*.8:0)+hint(p+21,s)*.5;const ring=s>0&&s%S&&ef[i-88]>K.off&&ef[i]>K.off;if(o<TH+(ring?.1:0)||f<K.fr)continue; /* a note that already sounds needs a clear new start */if(Eon[i]<.12&&Efr[i]<.12)continue; /* nothing at all here in this bar: the others may not invent it */cand.push({p,o,f,x:o+f})}
  cand.sort((a,b)=>b.x-a.x);const keep=[];
  for(const c of cand){ /* overtones of a stronger note starting at the same time (octave, twelfth, two octaves) */
   if(K.poly>1&&keep.some(k=>[12,19,24,28,31].includes(c.p-k.p)&&c.x<k.x*(c.p-k.p===12?.72:.8)))continue;
   if(K.poly>1&&keep.some(k=>Math.abs(k.p-c.p)===1&&c.x<k.x*.9))continue;
   if(keep.length<K.poly)keep.push(c)}
  if(K.poly===1&&keep.length&&cand.length>1){ /* one voice: the bass's root, not its octave; the singer's nearest octave */
   const b=keep[0],alt=cand.find(c=>kind==='bass'?c.p===b.p-12&&c.x>b.x*.92:false);if(alt)keep[0]=alt;}
  if(kind==='bass'&&keep.length){const p=keep[0].p,q=p-7,x=audio;if(x&&q>=K.lo-21&&sc.has((q+21)%12)&&Math.max(Efr[s*88+q],Eon[s*88+q])>.05){const hz=m=>440*2**((m-48)/12),t=st[s]+.02;if(toneAt(x,t,hz(q))>.5*toneAt(x,t,hz(p)))keep[0]={...keep[0],p:q}}} /* a bass string with its fifth ringing: the root below is the note */
  for(const c of keep){const i=s*88+c.p;let e=s+1;while(e<slots&&ef[e*88+c.p]>K.off&&!(eo[e*88+c.p]+hint(c.p+21,e)>=TH+.1))e++;
   notes.push({s,e,m:c.p+21,o:c.o,x:c.x,dev:Eon[i]>.15?At[i]:null,t0:st[s]})}}
 let top=null;if(kind==='bass'){const c={};notes.forEach(x=>c[x.m]=(c[x.m]||0)+1);notes.forEach(x=>{for(const d of [-12,12])if((c[x.m]||0)<.08*(c[x.m+d]||0)){x.m+=d;break}})} /* a note that now and then lands an octave away was misheard: a player who really jumps does it often */
 if(K.poly>1){steady(notes,{S,div,slots,st,ef,lo:K.lo-21,hi:K.hi-21,lv,hint});if(kind!=='piano'){if(isPicked(Eon,{lo:K.lo-21,hi:K.hi-21,slots,div})){picked(notes,{S,div,slots,bars,st,Eon,Efr,chords,sc});top=melody(notes,{S,div,slots,st,Eon,Efr,At,sc,x:audio})}else strokes(notes,{S,div,slots,st,ef,chords})}}
 /* how late or early each step of the bar usually comes: a missed or unclear start gets that, and wild ones are pulled in */
 const lean=Array.from({length:S},()=>[]);notes.forEach(x=>{if(x.dev!=null)lean[x.s%S].push(x.dev)});const all=median(lean.flat()),L=lean.map(a=>a.length>3?median(a):all);
 let out=notes.map(x=>{const l=L[x.s%S],dv=K.poly>1?clamp(l,all-.006,all+.006):x.dev==null?l:clamp(.5*x.dev+.5*l,l-.01,l+.01),t=Math.max(0,x.t0+dv-.7*all),end=timeOf(beats,x.e/div)+.3*all;
  let v=.7;if(lv){const i=Math.round((x.t0+(x.dev??l))/DT);let a=0;for(let j=i;j<i+12;j++)a=Math.max(a,lv[j]||0);v=a}return {t,d:Math.max(.05,end-t-.012),m:x.m,v,s:x.s,o:x.o,one:x.one}});
 if(lv&&out.length){const r=median(out.map(x=>x.v))||1;out.forEach(x=>x.v=+clamp(.72*(x.v/r)**.45,x.one?.8:.38,1).toFixed(3))} /* the first beat is never the weak one */
 if(K.poly===1){out.sort((a,b)=>a.t-b.t);for(let i=1;i<out.length;i++){const a=out[i-1],b=out[i];if(a.t+a.d>b.t-.005)a.d=Math.max(.05,b.t-a.t-.005)}}
 if(top?.length)out.top=top;
 return out}

/* Dary, Dec 25: "det ska inte vara strumming utan en sträng i taget". A picked chord: at each start one string clearly speaks first, and it is another string nearly every time.
   In a strummed part (or a riff) the same strongest string comes back about every other time, and the strings of a stroke are about equally sure. Measured: picked .70 / .90, strummed .77-.98 / .47-.65 */
const kin=d=>d%12===0||d===19||d===28||d===31;
function isPicked(on,{lo,hi,slots,div}){const R=[];let ch=0,n=0,prev=-1;hi=Math.min(hi,59);
 for(let s=0;s<slots;s+=div===4?2:1){let a=-1,m=0;for(let p=lo;p<=hi;p++)if(on[s*88+p]>m){m=on[s*88+p];a=p}if(m<.5)continue;let q=0;for(let p=lo;p<=hi;p++){const d=Math.abs(p-a);if(d>2&&!kin(d))q=Math.max(q,on[s*88+p])}R.push(q/m);if(prev>=0){n++;if(prev!==a)ch++}prev=a}
 return R.length>=24&&ch>=.8*n&&median(R)<=.78}
/* a melody played on top of a picked chord in the same track (Dary's song: the lead in the intro, before the singing). Only notes that ring clearly above the hand's own strings, one at a time,
   and only where they make a phrase: a single high note is an overtone or another instrument passing by */
function melody(chord,{S,div,slots,st,Eon,Efr,At,sc,x}){const by=Array.from({length:slots},()=>[]);chord.forEach(n=>{for(let s=n.s;s<Math.min(slots,n.e+1);s++)by[s].push(n.m)});
 const inBar=new Set(chord.map(n=>Math.floor(n.s/S)*128+n.m));
 /* how strong this tone usually is when that string is struck: a real note on top is far stronger than the string's own overtone */
 const hz=m=>440*2**((m-69)/12),mem={},rel=(s,q,m)=>toneAt(x,st[s]+.04,hz(m))/(toneAt(x,st[s]+.04,hz(q))+1e-9),usual=(q,m)=>mem[q*128+m]??=median(chord.filter(n=>n.m===q).filter((_,i,a)=>i%Math.ceil(a.length/24)===0).map(n=>rel(n.s,q,m)));
 const find=(oMin,fMin,k,ok)=>{const C=[];for(let p=62-21;p<=88-21;p++){let on=-1;for(let s=0;s<slots;s++){const i=s*88+p,o=Eon[i],f=Math.max(Efr[i],s+1<slots?Efr[i+88]:0),m=p+21;
   if(on>=0&&Efr[i]<.22&&(s+1>=slots||Efr[i+88]<.3))on=-1;
   if(inBar.has(Math.floor(s/S)*128+m)||!sc.has(m%12)||o<oMin||f<fMin||ok&&!ok.has(Math.floor(s/S)))continue;const over=by[s].filter(q=>m>q&&kin(m-q));if(f<.42&&over.some(q=>!x||rel(s,q,m)<k*usual(q,m)))continue;
   if(on>=0&&(s-on<div||o<.7))continue; /* an echo of a note that still sounds is no new note */
   on=s;let e=s+(div>>1);while(e<slots&&Efr[e*88+p]>.22)e++;C.push({s,e,m,o,f,x:o+f+.1*Math.min(4,e-s)/4})}}
 C.sort((a,b)=>a.s-b.s||b.x-a.x);const L=[];for(const c of C){const l=L.at(-1);if(l&&c.s===l.s){if(c.m>l.m&&c.x>.85*l.x)L[L.length-1]=c;continue}if(l&&c.m<l.m-2&&c.s<l.e&&c.o<.75&&Efr[c.s*88+l.m-21]>.3)continue; /* the melody is the upper voice */if(l&&c.s-l.s<div>>1&&c.x<l.x)continue;if(l&&c.s-l.s<div>>1)L.pop();L.push(c)}
 const out=[];let g=[];const flush=()=>{if(g.length>=5&&new Set(g.map(n=>n.m)).size>=3)out.push(...g);g=[]};for(const c of L){if(g.length&&c.s-g.at(-1).s>S)flush();g.push(c)}flush();return out};
 const sure=find(.4,.28,2),out=sure.length?find(.35,.25,1.6,new Set(sure.map(n=>Math.floor(n.s/S)))):[]; /* first where there is a melody, then all of it */
 out.forEach((n,i)=>{const nx=out[i+1]?.s??slots;n.e=Math.min(nx,Math.max(n.e,nx-n.s<=S?nx:n.s+(S>>1)))}); /* sung, not plucked: a tone is held until the next one (Dary: "alldeles för plonkig") */
 const lvl=(s,m)=>{if(!x)return 1;const f=440*2**((m-69)/12);return Math.hypot(toneAt(x,st[s]+.03,f),toneAt(x,st[s]+.03,2*f),toneAt(x,st[s]+.03,3*f))},r=median(chord.filter((_,i)=>i%3===0).map(n=>lvl(n.s,n.m)))||1;
 return out.map(n=>{const t=Math.max(0,st[n.s]+clamp(At[n.s*88+n.m-21],-.03,.03));return {t,d:Math.max(.08,st[Math.min(slots,n.e)]-t-.01),m:n.m,v:+clamp(.72*(lvl(n.s,n.m)/r)**.3,.5,.9).toFixed(3),s:n.s,o:n.o}})}
/* ...then every start is one string. Which one: what is heard there, together with the same place in the bars most like it (the hand repeats its pattern), so another
   instrument that comes by in one bar does not become a string of this chord. The strings ring over each other, but only within their own chord */
function picked(notes,{S,div,slots,bars,st,Eon,Efr,chords,sc}){const own=new Set(notes.map(x=>x.s)),at=Array.from({length:slots},(_,s)=>s).filter(s=>own.has(s)||div===4&&s%2===0),N=S*88,LO=20,HI=58,last=notes.length?Math.max(...own):0;notes.length=0; /* F2-G5: below is the bass's */
 const isC=(c,m)=>(TONES[c.q]||TONES.maj).some(i=>i<10&&(c.root+i)%12===m%12),same=(a,b)=>a&&b&&a.root===b.root&&/^min/.test(a.q)===/^min/.test(b.q);
 const nr=Array.from({length:bars},(_,b)=>{let e=0;for(let i=b*N;i<(b+1)*N;i++)e+=Eon[i]**2;return Math.sqrt(e)}),W=Array.from({length:bars},(_,b)=>{const L=[];
  for(let a=0;a<bars;a++){if(a===b||!nr[a]||!nr[b]||!same(chords[a],chords[b]))continue;let d=0;for(let i=0;i<N;i++)d+=Eon[a*N+i]*Eon[b*N+i];d/=nr[a]*nr[b];if(d>.65)L.push([a,d**6])}return L.sort((x,y)=>y[1]-x[1]).slice(0,8)});
 const E=(b,i)=>{const L=W[b];if(!L.length)return Eon[b*N+i];let e=0,w=0;for(const [a,d] of L){e+=d*Eon[a*N+i];w+=d}return .45*Eon[b*N+i]+.55*e/w};
 /* the hand often moves to the next chord an eighth before the bar line: heard, not assumed */
 const cAt=at.map(s=>{const b=Math.floor(s/S),c=chords[b],n=chords[b+1];if(s%S<S-(div>>1)||!c||!n||same(c,n))return c;let x=0,y=0;for(let p=LO;p<=HI;p++){const v=Eon[s*88+p]*(Efr[s*88+p]>.2?1:.3),i=isC(c,p+21),j=isC(n,p+21);if(i&&!j)x+=v;if(j&&!i)y+=v}return y>1.25*x+.1?n:c});
 at.forEach((s,k)=>{const b=Math.floor(s/S),i=(s%S)*88,c=cAt[k],early=c!==chords[b];let best=-1,v=0;const L=[];
  for(let p=LO;p<=HI;p++){const o=early?Eon[s*88+p]:E(b,i+p),f=Math.max(Efr[s*88+p],s+1<slots?Efr[(s+1)*88+p]:0);if(o<.2||f<.2||!own.has(s)&&(s>last||o<.45||Eon[s*88+p]<.2))continue;const rang=s>1&&Efr[(s-1)*88+p]>.3&&Efr[(s-2)*88+p]>.3,again=notes.length&&notes.at(-1).m===p+21&&s-notes.at(-1).s<=div>>1;const up=rang&&[12,24].some(d=>p+d<=HI&&Eon[s*88+p+d]>=Math.max(.8,1.05*Eon[s*88+p]));L.push([p,o+.1*f-(up?.25:0)-(again?.25:0)+(c?isC(c,p+21)?.15:-.25:sc.has((p+21)%12)?0:-.2),rang])}
  for(const [p,x] of L){const over=L.some(([q,y,r])=>p>q&&kin(p-q)&&x<y*(r?.85:1.12));if(!over&&x>v){v=x;best=p}} /* an overtone is no string; a clear new start an octave over a string that only rings on, is one */
  if(best>=0)notes.push({s,e:s+1,m:best+21,o:Math.min(1,v),x:v,dev:null,t0:st[s],c})});
 const r=Math.round(1.5*div);for(let k=0;k<notes.length;k++){const x=notes[k];let e=Math.min(slots,x.s+r);
  for(let j=k+1;j<notes.length&&notes[j].s<e;j++){const y=notes[j];if(Math.abs(y.m-x.m)<3||x.c&&y.c&&!same(x.c,y.c)&&!isC(y.c,x.m)){e=y.s;break}} /* the same string struck again, or the next chord */
  const w=(Math.floor(x.s/S)+1)*S,n=chords[w/S];if(e>w&&n&&!isC(n,x.m))e=Math.max(x.s+1,w);x.e=e;x.one=x.s%S===0}}
/* Dary, Dec 25: the guitar "är lite odistinkt på ettorna i takten". Bass, kick and voice cover the guitar there, so the listener hears one soft, short note
   where a chord was struck: the strings of a stroke ring together, the first beat gets the chord tones that do sound, and nothing down in the bass's range */
function strokes(notes,{S,div,slots,st,ef,chords}){if(notes.length<16)return;const by=new Map();notes.forEach(x=>{if(!by.has(x.s))by.set(x.s,[]);by.get(x.s).push(x)});const drop=new Set(),at=[...by.keys()].sort((a,b)=>a-b);
 const isC=(c,m)=>!c||(TONES[c.q]||TONES.maj).some(i=>(c.root+i)%12===m%12);
 at.forEach((s,k)=>{const a=by.get(s),one=s%S===0,c=chords[Math.floor(s/S)];
  if(one&&a.filter(x=>x.m>=48).length>1)for(const x of a)if(x.m<45)drop.add(x);
  /* "lite odistinkt i ackorden, på gränsen till falskt": a tone beside the chord (a step from one of its tones) stays only when it is clearly the played one */
  if(c)for(const x of a)if(!isC(c,x.m)&&a.some(y=>y!==x&&!drop.has(y)&&isC(c,y.m)&&[1,2,10,11].includes(Math.abs(y.m-x.m)%12)&&x.o<1.3*y.o))drop.add(x);
  const L=a.filter(x=>!drop.has(x));
  if(c&&L.some(x=>isC(c,x.m)))for(let n=L.length;n<3;n++){let b=-1,v=one?.08:.3;for(let m=50;m<=67;m++){if(!isC(c,m)||L.some(x=>Math.abs(x.m-m)<3))continue;const f=Math.max(ef[s*88+m-21],s+1<slots?ef[(s+1)*88+m-21]:0);if(f>v){v=f;b=m}} /* the chord tones that sound in the recording are struck with it */
    if(b<0)break;const x={s,e:s+1,m:b,o:v,x:v,dev:null,t0:st[s]};L.push(x);notes.push(x)}
  const nx=at[k+1]??slots,e=Math.max(...L.map(x=>x.e),Math.min(nx,s+(one?div:div>>1)));for(const x of L){x.e=Math.min(e,slots);x.one=one;
   const w=(Math.floor(s/S)+1)*S;if(x.e>w&&chords[w/S]&&!isC(chords[w/S],x.m))x.e=w}}); /* and no tone hangs over into a chord it does not belong to */
 for(let i=notes.length-1;i>=0;i--)if(drop.has(notes[i]))notes.splice(i,1);
 const last=new Map();notes.sort((a,b)=>a.s-b.s||a.m-b.m);for(const x of notes){const p=last.get(x.m);if(p&&p.e>x.s)p.e=x.s;last.set(x.m,x)}}
/* Dary, Dec 25: "håller inte gittaren takten". A chord player keeps one steady pulse: all strings of a stroke start together (above), a few lone notes
   between the eighths of a part that plays eighths are strokes heard a little early or late, and a stroke the listener missed is played when the recording has one there */
function steady(notes,{S,div,slots,st,ef,lo,hi,lv,hint}){if(div!==4||notes.length<16)return;
 const odd=notes.filter(x=>x.s%2).length;if(odd>notes.length*.15)return; /* this player really plays sixteenths */
 const on=Array.from({length:slots},()=>new Set());notes.forEach(x=>{if(!(x.s%2))on[x.s].add(x.m)});
 for(let i=notes.length-1;i>=0;i--){const x=notes[i];if(!(x.s%2))continue;const near=[x.s-1,x.s+1].filter(s=>s>=0&&s<slots),to=near.find(s=>on[s].size)??near[(x.dev||0)>0&&near[1]!=null?1:0];
  if(on[to].has(x.m)||[...on[to]].some(m=>Math.abs(m-x.m)<3)){notes.splice(i,1);continue}on[to].add(x.m);x.s=to;x.t0=st[to];x.dev=null;x.e=Math.max(x.e,to+1)}
 if(!lv)return;const rs=rise(lv),hit=s=>{const c=Math.round(st[s]/DT);let m=0;for(let j=Math.max(0,c-6);j<=c+7;j++)m=Math.max(m,rs[j]||0);return m},H=[];for(let s=0;s<slots;s+=2)if(on[s].size)H.push(hit(s));const need=.5*median(H);
 for(let s=2;s<slots;s+=2){if(on[s].size)continue;let n=0,k=0;for(let j=s-S;j<=s+S;j+=2)if(j!==s&&j>=0&&j<slots){n++;if(on[j].size)k++}if(k<.65*n||hit(s)<need)continue; /* only where the player keeps going on both sides and something is struck */
  let b=-1,v=0;for(let p=lo;p<=hi;p++){const f=ef[s*88+p]+hint(p+21,s);if(f>v){v=f;b=p}}if(b<0||v<.18)continue;
  for(const x of notes)if(x.m===b+21&&x.s<s&&x.e>s)x.e=s; /* struck again */
  on[s].add(b+21);notes.push({s,e:s+2,m:b+21,o:v,x:v,dev:null,t0:st[s]})}
 notes.sort((a,b)=>a.s-b.s||a.m-b.m)}

/* ---- 4. drums: how suddenly the low, middle and high sounds start on each grid step ---- */
const split2=(v,floor,ceil=.5)=>{ /* the level between "hit" and "leakage": two groups, split where they are most apart */
 const a=v.filter(x=>x>.02).sort((x,y)=>x-y);if(a.length<4)return floor;const pre=[0];a.forEach((x,i)=>pre.push(pre[i]+x));let best=-1,th=floor;
 for(let i=2;i<a.length-1;i++){const n0=i,n1=a.length-i,m0=pre[i]/n0,m1=(pre[a.length]-pre[i])/n1,s=n0*n1*(m1-m0)**2;if(s>best){best=s;th=(a[i-1]+a[i])/2}}
 return clamp(th,floor,ceil)};
/* strength of one frequency just after a moment */
function toneAt(x,t,f,l=.18){const n=Math.round(l*SR),i0=Math.round(t*SR),w=2*Math.PI*f/SR;let re=0,im=0;for(let i=0;i<n;i++){const v=(x[i0+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));re+=v*Math.cos(w*i);im+=v*Math.sin(w*i)}return Math.hypot(re,im)}
/* how much of a drum hit lies at the kick's bottom (50-65 Hz), where a deep snare has little */
function subAt(x,t,l=.12){const n=Math.round(l*SR),i0=Math.round(t*SR)-Math.round(.01*SR);let e=0;for(const f of [50,57,65]){let re=0,im=0;const w=2*Math.PI*f/SR;for(let i=0;i<n;i++){const v=(x[i0+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));re+=v*Math.cos(w*i);im+=v*Math.sin(w*i)}e+=re*re+im*im}return Math.sqrt(e)}
export function drums(x,G){
 const {beats,div,bars}=G,S=4*div,slots=bars*S,B=bands(x,[[30,115],[130,320],[320,1200],[1500,5000],[7000,11000]]),R=B.map(rise);
 const Q=R.map(r=>{const p=[];for(let i=1;i<r.length-1;i++)if(r[i]>r[i-1]&&r[i]>=r[i+1])p.push(r[i]);p.sort((a,b)=>b-a);return p[Math.min(p.length-1,Math.floor(slots/40))]||1e-9}); /* what a full hit looks like in each band */
 const st=Array.from({length:slots+1},(_,s)=>timeOf(beats,s/div)),raw=R.map(()=>new Float32Array(slots)),at=R.map(()=>new Float32Array(slots));
 for(let s=0;s<slots;s++){const a=Math.max(1,Math.round((s?st[s]-(st[s]-st[s-1])/2:st[s]-.04)/DT)),b=Math.min(R[0].length-1,Math.round((st[s]+(st[s+1]-st[s])/2)/DT)-1);
  for(let k=0;k<5;k++){let m=0,i0=a;for(let i=a;i<=b;i++)if(R[k][i]>m){m=R[k][i];i0=i}raw[k][s]=Math.min(1.3,m/Q[k]);at[k][s]=i0*DT-st[s]}}
 const E=new Float32Array(slots*5);for(let s=0;s<slots;s++)for(let k=0;k<5;k++)E[s*5+k]=raw[k][s];
 const V=vote(E,bars,S*5,.55,.8).E,v=k=>Float32Array.from({length:slots},(_,s)=>V[s*5+k]),lo=v(0),lm=v(1),mid=v(2),sn=v(3),hi=v(4);
 /* kick = low without the snare's body, snare = body and rattle together, tom = both low and body but little rattle, cymbals = what is left of the high end when the click of the kick and the rattle of the snare are taken away */
 const dec=(s,k)=>{const i=Math.round((st[s]+at[k][s])/DT);let p=1e-9;for(let j=i;j<i+4;j++)p=Math.max(p,B[k][j]||0);return [(B[k][i+Math.round(.11/DT)]||0)/p,(B[k][i+Math.round(.3/DT)]||0)/p]};
 const ks=lo.map((x,s)=>Math.max(0,x-.35*Math.max(lm[s],mid[s])*(mid[s]>.45*lm[s]?1:.3))),ss=mid.map((x,s)=>Math.cbrt(x*lm[s]*sn[s]));
 const tk=split2(Array.from(ks),.14,.3),ts=split2(Array.from(ss),.22,.42),KS=Array.from({length:slots},(_,s)=>ks[s]>tk&&raw[0][s]>.1),SS=Array.from({length:slots},(_,s)=>ss[s]>ts&&mid[s]>(KS[s]?.55:.3)*lm[s]&&raw[3][s]>.12),isK=s=>KS[s],isS=s=>SS[s];
 /* a deep snare is no kick, and the click of a kick no snare (Dary, Dec 25: "trummorna väldigt stereotypisk": we played a kick on every beat). Where both were heard together
    each must be nearly as strong as when it is alone: the kick below 70 Hz, the snare in its rattle and body */
 {const low=s=>subAt(x,st[s]+at[0][s]),rat=s=>Math.sqrt(raw[2][s]*raw[3][s]),K0=[],both=[];for(let s=0;s<slots;s++)if(KS[s])(SS[s]?both:K0).push(s);
  if(both.length){const kOnly=K0.length>=8?median(K0.map(low)):0,top=quant([...both,...SS.flatMap((v,s)=>v&&!KS[s]?[s]:[])].map(rat),.75);
   for(const s of both)if(low(s)<.35*kOnly)KS[s]=false;else if(rat(s)<.65*top)SS[s]=false}}
 const rk=[],rs=[];for(let s=0;s<slots;s++){if(isK(s)&&!isS(s))rk.push(hi[s]/lo[s]);if(isS(s))rs.push(hi[s]/ss[s])}
 const ck=rk.length>3?quant(rk,.1):.3,cs=rs.length>3?quant(rs,.15):.8,hx=hi.map((x,s)=>Math.max(0,x-Math.max(isK(s)?ck*lo[s]*1.15:0,isS(s)?cs*ss[s]*1.1:0)));
 const th=Math.exp(split2(Array.from(hx).filter((x,s)=>!isS(s)&&x>.012).map(x=>Math.log(x)+5),Math.log(.04)+5,Math.log(.14)+5)-5),sure=s=>s>=0&&s<slots&&hx[s]>th&&raw[4][s]>.03,grp=s=>div===4?s%2:s%3===1?1:0,hidden=s=>{if(!isS(s)&&!isK(s))return false;let n=0,y=0;for(let j=Math.max(0,s-S);j<=Math.min(slots-1,s+S);j++)if(grp(j)===grp(s)&&!isS(j)&&!isK(j)){n++;if(sure(j))y++}return n>1&&y>=.6*n}; /* a tick under a kick or snare is heard only through the pattern around it */
 const loud=(x,r)=>+clamp(.72*(x/(r||1))**.5,.3,1).toFixed(3),hits=[],refK=median(Array.from(ks).filter(x=>x>tk)),refS=median(Array.from(ss).filter(x=>x>ts)),refH=median(Array.from(hx).filter(x=>x>th));
 for(let s=0;s<slots;s++){const K1=isK(s),S1=isS(s);
  if(K1)hits.push([s,36,loud(ks[s],refK),0]);if(S1)hits.push([s,38,loud(ss[s],refS),3]);
  if(s&&isS(s-1)&&!isS(s)&&!isK(s)&&hx[s]<.6*refH)continue; /* the snare's own rattle dying away is no hi-hat */
  if(sure(s)||hidden(s)){const [d1,d3]=dec(s,4),big=hx[s]>Math.max(.45,2.2*refH);
   hits.push([s,big&&(s%S===0||d3>.35)?49:d1>.55&&!K1&&!S1?46:42,sure(s)?loud(hx[s],refH)*.9:.55,4])}}
 /* how long each drum rings: the time to a tenth of its peak, cut off by the next hit of its kind of sound; most hits must show it, or the drum is left to ring */
 const all0=[...new Set(hits.map(h=>h[0]))].sort((a,b)=>a-b),nxt=new Map(all0.map((s,i)=>[s,all0[i+1]??slots])),t20=(s,ks)=>{const i=Math.round((st[s]+at[ks[0]][s])/DT),e=j=>Math.hypot(...ks.map(k=>B[k][j]||0)),end=Math.round((st[nxt.get(s)]-.02)/DT);let p=0;for(let j=i;j<i+5;j++)p=Math.max(p,e(j));for(let j=i+3;j<end;j++)if(e(j)<.1*p)return (j-i)*DT;return null};
 const RG={36:[0,1],38:[1,2,3],42:[4]},ringOf={},own=new Map();for(const m of [36,38,42]){const L=hits.filter(h=>h[1]===m&&(m!==42||!isK(h[0])&&!isS(h[0]))).map(h=>{const r=t20(h[0],RG[m]);own.set(h,r);return r}),y=L.filter(r=>r!=null);ringOf[m]=L.length>7&&y.length>.4*L.length?median(y):0}
 for(const h of hits)if(h[1]===42&&own.has(h)&&ringOf[42]){const r=own.get(h);if(r==null||r>Math.max(.13,2.2*ringOf[42]))h[1]=46} /* rings much longer than this drummer's closed hi-hat: opened */
 const out=[],med=[0,3,4].map(k=>{const L=Array.from({length:S},()=>[]);hits.forEach(([s,,,b])=>{if(b===k)L[s%S].push(at[k][s])});const all=median(L.flat());return L.map(a=>clamp(a.length>3?median(a):all,all-.007,all+.007))});
 for(const h of hits){const [s,m,x,k]=h,l=med[[0,3,4].indexOf(k)][s%S],dv=clamp(.5*at[k][s]+.5*l,l-.006,l+.006);const r=(m===42||m===46)&&ringOf[42]?own.get(h)||(m===42?ringOf[42]:0):ringOf[m]||0;out.push({t:Math.max(0,st[s]+dv),d:.1,m,v:x,...(r?{r:+clamp(r,.04,2).toFixed(3)}:{})})}
 return out.sort((a,b)=>a.t-b.t)}

/* how far a track sinks (dB) within .6 s of its loud moments: an organ or strings hardly do, plucked and struck instruments do */
export function sinks(x){const h=Math.round(.03*SR),e=[];for(let i=0;i+h<=x.length;i+=h){let s=0;for(let j=i;j<i+h;j++)s+=x[j]*x[j];e.push(10*Math.log10(s/h+1e-10))}
 const top=quant(e,.95),d=[];for(let i=0;i+20<=e.length;i+=20){const w=e.slice(i,i+20),m=Math.max(...w);if(m>top-15)d.push(m-quant(w,.15))}return d.length?median(d):99}
/* a player who holds the keys down (Dary, Dec 25: "orgel"): the tremble of an organ was heard as the same key struck again and again. A tone that comes back within a beat goes on sounding,
   until the harmony moves to a chord it does not belong to */
function held(notes,G){const o=[],last=new Map(),bar=t=>G.chords[Math.max(0,Math.floor(beatOf(G.beats,t+.03)/4))],P=(G.beats.at(-1)-G.beats[0])/(G.beats.length-1),same=(a,b)=>!a||!b||a.root===b.root&&a.q===b.q,fits=(c,m)=>!c||(TONES[c.q]||TONES.maj).some(i=>(c.root+i)%12===m%12);
 for(const n of notes.slice().sort((a,b)=>a.t-b.t)){const p=last.get(n.m);if(p&&n.t-p.t-p.d<P&&(same(bar(p.t),bar(n.t))||fits(bar(n.t),n.m))&&n.t+n.d-p.t<8*P){p.d=Math.max(p.d,n.t+n.d-p.t);continue}const q={...n};last.set(n.m,q);o.push(q)}
 const r=o.filter(n=>n.d>.45*P);r.held=true;return r.length>8?r:notes}

/* ---- all of it. audio: {track: mono at 22050 Hz}, heard: {track: {fr,on}} from bp-worker.js, A: analyze()'s answer ---- */
export function fromHeard({audio,heard,A,dur}){
 const G={key:A.key,minor:A.minor,chords:A.chords},parts={};
 const all=beatGrid(audio,A.bpm,A.d0,dur),lay=k=>{const beats=barFrom(all,k),bars=Math.max(1,Math.ceil((beats.length-1)/4));while(beats.length<bars*4+2)beats.push(2*beats.at(-1)-beats.at(-2));Object.assign(G,{beats,bars,d0:beats[0]})};
 lay(0);
 const starts=[];for(const h of Object.values(heard)){const n=h.on.length/88;for(let i=1;i<n-1;i++)for(let p=0;p<88;p++){const v=h.on[i*88+p];if(v>.7&&v>=h.on[(i-1)*88+p]&&v>h.on[(i+1)*88+p])starts.push([frameTime(i),v])}}
 G.div=division(G.beats,starts);
 const hear=()=>{for(const [k,h] of Object.entries(heard)){if(k==='drums')continue;parts[k]=pitched(k,h,G,audio[k])}};
 /* twice: the chords are read again from the notes of the first round (surer than from the sound), and then help the second round */
 hear();const inBeats=()=>({bpm:60,qpb:4,parts:Object.entries(parts).filter(([k])=>k!=='vocals').map(([k,ns])=>({slot:k==='bass'?'bass':'gtr',notes:ns.map(n=>({t:beatOf(G.beats,n.t),d:Math.max(.1,beatOf(G.beats,n.t+n.d)-beatOf(G.beats,n.t)),m:n.m,v:n.v}))}))});
 const again=()=>{const S=inBeats();if(S.parts.some(p=>p.notes.length>8)){const c=readChords(S,{k:G.key,minor:G.minor});if(c.some(Boolean))G.chords=Array.from({length:G.bars},(_,b)=>c[b]||null)}};
 /* is bar 1 really bar 1? The chords fit the bars clearly best when it is */
 {const S=inBeats();if(S.parts.some(p=>p.notes.length>8)){const f=[0,1,2,3].map(x=>readChords(S,{k:G.key,minor:G.minor},x).fit),b=f.indexOf(Math.max(...f));if(f[b]>f[0]+.04){lay(b);G.chords=[];hear()}}}
 again();hear();again();
 for(const k of ['guitar','other'])if(parts[k]?.top){const vb=new Map(),br=t=>Math.floor(beatOf(G.beats,t+.03)/4);(parts.vocals||[]).forEach(n=>vb.set(br(n.t),(vb.get(br(n.t))||0)+1));const L=parts[k].top.filter(n=>(vb.get(br(n.t))||0)<3); /* where somebody sings, the voice is the melody */if(L.length>=8){parts.lead=L;G.leadOf=k}break}
 if(!audio.drums&&parts.guitar?.length&&parts.other?.length>8&&sinks(audio.other)<9)parts.other=held(parts.other,G);
 if(audio.drums)parts.drums=drums(audio.drums,G);
 return {...G,parts}}

/* ---- which of the app's recorded instruments suits each track: how long its notes ring, how fast they start, how bright and how driven they are ---- */
export function traits(x,notes){const [lo,mid,hi,air]=bands(x,[[80,800],[800,2200],[2200,5500],[7000,11000]]),n=lo.length,tot=new Float32Array(n);let sl=0,sm=0,sh=0,sa=0;
 for(let i=0;i<n;i++){tot[i]=Math.hypot(lo[i],mid[i],hi[i]);sl+=lo[i]**2;sm+=mid[i]**2;sh+=hi[i]**2;sa+=air[i]**2}
 const st=[...new Set(notes.map(o=>+o.t.toFixed(2)))].sort((a,b)=>a-b),ring=[],att=[];
 for(let k=0;k<st.length;k++){const t=st[k],nx=st[k+1]??t+9,gap=nx-t,d=Math.max(...notes.filter(o=>Math.abs(o.t-t)<.02).map(o=>o.d),0);if(gap<.3||d<.28)continue; /* only notes with room to show how they ring */
  const i=Math.round(t/DT),W=Math.min(Math.round(.12/DT),Math.round(gap/DT));let p=0,at=0;for(let j=0;j<W;j++)if((tot[i+j]||0)>p){p=tot[i+j];at=j}if(!p)continue;
  const w=Math.min(gap,d,.6)*.85,e0=i+Math.round(w/DT);let e=0,c=0;for(let j=e0-4;j<=e0+4;j++){e+=tot[j]||0;c++}ring.push((e/c/p)**(.5/w));let h=0;while(h<at&&tot[i+h]<.5*p)h++;att.push(h*DT)}
 const T=sl+sm+sh||1;return {ring:median(ring),n:ring.length,attack:median(att),mid:Math.sqrt(sm/T),hi:Math.sqrt(sh/T),air:Math.sqrt(sa/T)}}
/* names are the app's own recorded sounds (CAT in main.js; tools/wellplayed-check.mjs checks that they exist). Any of them can be changed by hand */
export const SOUND={bass:'Finger bass (5-string, neck pickup)',picked:'Picked bass (rock, dUg pedal)',clean:'Recorded solid-body clean',crunch:'Studio crunch guitar (amp capture)',driven:'Recorded solid-body distortion',acoustic:'Acoustic steel',piano:'Grand piano',ep:'Rhodes-style',organ:'Hammond M100 (ballad)',strings:'String orchestra (legato)',lead:'Clean lead guitar'};
export function pickSounds(audio,parts){const o={};
 for(const k of Object.keys(parts)){const ns=parts[k];if(k==='drums'||k==='backing'||!ns.length||!audio[k])continue;const t=traits(audio[k],ns),low=median(ns.map(n=>n.m)),strum=k==='other'&&!parts.guitar&&low>=48&&low<67&&quant(ns.map(n=>n.m),.95)<=81&&quant(ns.map(n=>n.m),.03)>=38&&!(t.n>5&&t.ring>.78);let s,slot; /* strum: the quick split has no guitar track; what is left after voice, bass and drums, in a guitar's range and with notes that die away, is most often the guitar */
  if(k==='bass')s=t.hi+t.mid>.3?'picked':'bass';
  else if(k==='vocals')s='lead';
  else if(k==='guitar'||strum){if(strum)slot='gtr';s=t.hi>.6&&low<60?'driven':t.hi>.4&&low<62?'crunch':t.air>.06&&t.hi<.35?'acoustic':'clean'}
  else{const held=ns.held||t.n>5&&t.ring>.78;s=held?(!ns.held&&t.attack>.06?'strings':'organ'):k==='piano'?'piano':t.hi+t.mid<.3?'ep':'piano'}
  o[k]={snd:SOUND[s],...(slot?{slot}:{})}}
 return o}
/* the chord of every bar, in the form song files use (b = quarter notes from the start of the recording) */
export const songChords=X=>{const P=(X.beats.at(-1)-X.beats[0])/(X.beats.length-1),up=X.beats[0]/P,o=[];X.chords.forEach((c,b)=>{if(c)o.push({b:Math.max(0,up+b*4),root:c.root,q:c.q})});return o};
/* the recording's own balance between the players, carried over most of the way (100 = the part's normal level). REF: how loud the app's parts are at 100, measured in dB */
const REF={drums:-18,bass:-25,guitar:-23.3,other:-23.3,piano:-23.3,vocals:-24.2};
export function balance(audio,parts){const L={},o={};for(const k of Object.keys(parts)){const x=audio[k];if(!x||!parts[k].length)continue;let s=0;for(let i=0;i<x.length;i+=3)s+=x[i]*x[i];L[k]=10*Math.log10(s/(x.length/3)+1e-9)-REF[k]}
 const m=Object.values(L).reduce((a,b)=>a+b,0)/(Object.keys(L).length||1);for(const k in L)o[k]=Math.round(100*10**(clamp(.6*(L[k]-m),-6,5)/32));return o}

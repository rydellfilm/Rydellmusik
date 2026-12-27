// Plucked folk instruments: mandolin, banjo, ukulele, zither and bouzouki. Real recordings only, one file per note:
//  - Mandolin, banjo: Philharmonia Orchestra sound samples (free to use in any music, not to be passed on as samples), so they
//    are fetched from their public backup on GitHub and never copied into this project.
//  - Ukulele: FreePats "Ukulele", a Flight Fireball tenor recorded by Mateusz Dąbrowski (CC0).
//  - Zither: sfzinstruments "Hungarian zither", the melody strings of a prime zither (CC0).
//  - Bouzouki: JustMog's "Bouzouki" (CC0), four courses open and at the 12th fret, played with a pick at four strengths.
// File table with each note's measured tuning error: src/pluck.json, built by tools/pluck-samples.py.
// Every file is trimmed to the pick, cleared of room rumble and brought to the same level as it loads, so notes start on the beat.
import T from './pluck.json';
const PHIL=k=>`https://raw.githubusercontent.com/skratchdot/philharmonia-samples/master/audio/${k}/`,HERE=k=>`${import.meta.env.BASE_URL}samples/pluck/${k}/`;
// lo/hi: the notes the instrument has (others move by octaves into it), sec: longest ring kept, done: files already trimmed and cleared of rumble by the tool, min: a string rings at least this long, rel: how fast it is damped (s)
export const PLUCK={
 mandolin:{url:PHIL,lo:55,hi:93,sec:1.7,min:.5,rel:.12},
 banjo:{url:PHIL,lo:48,hi:89,sec:1.7,min:.45,rel:.09},
 ukulele:{url:HERE,done:1,lo:60,hi:86,sec:3.2,min:.5,rel:.12},
 zither:{url:HERE,done:1,lo:62,hi:96,sec:5,min:2.2,rel:.5},
 bouzouki:{url:HERE,done:1,lo:43,hi:82,sec:4.5,min:.5,rel:.15},
};
const STR={p:.25,mp:.5,f:.75,ff:1}; // which strength a recording is, soft to hard

function clean(ac,b,m,sec,done){
 const sr=b.sampleRate,x=Float32Array.from(b.getChannelData(0)),fc=Math.min(250,.75*440*2**((m-69)/12));
 if(!done){const w=2*Math.PI*fc/sr,c=Math.cos(w),a=Math.sin(w)/Math.SQRT2,a0=1+a,b0=(1+c)/2/a0,b1=-(1+c)/a0,a1=-2*c/a0,a2=(1-a)/a0; /* high-pass under the note itself, twice: room rumble goes, the string stays */
  for(let k=0;k<2;k++){let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b0*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}}}
 const h=Math.round(sr/1000),n=Math.floor(x.length/h),e=new Float32Array(n);let mx=0;
 for(let i=0;i<n;i++){let s=0;for(let j=i*h;j<(i+1)*h;j++)s+=x[j]*x[j];e[i]=Math.sqrt(s/h);if(e[i]>mx)mx=e[i]}
 if(!(mx>0))throw new Error('silent recording');
 let o=e.findIndex(v=>v>mx*.2);while(o>0&&e[o]>mx*.02&&e[o-1]<e[o]*1.1)o--;
 const s0=o*h,L=Math.min(x.length-s0,Math.round(sec*sr)),r=ac.createBuffer(1,L,sr),d=r.getChannelData(0),q=Math.min(L,Math.round(.4*sr));let s=0;for(let i=0;i<q;i++)s+=x[s0+i]**2;
 const g=.1/Math.sqrt(s/q||1),fi=Math.round(.001*sr),fo=Math.min(L,Math.round(.25*sr));for(let i=0;i<L;i++)d[i]=x[s0+i]*g*Math.min(1,i/fi)*Math.min(1,(L-i)/fo)**2;
 return r}

/* the app decodes one file at a time while it plays: the line and its order are in src/decodeline.js */
const decode=(ac,ab,tag)=>ac.__gate?ac.__gate(()=>BaseAudioContext.prototype.decodeAudioData.call(ac,ab),tag):ac.decodeAudioData(ab);
const CACHE=new WeakMap(); // one copy per audio context, shared by every part that plays the instrument
function load(ac,kind){let C=CACHE.get(ac);if(!C)CACHE.set(ac,C={});if(C[kind])return C[kind];
 const P=PLUCK[kind],t=T[kind],set={n:{},done:0,total:0},cb=new Set();
 const one=async(l,m,[f,c],i)=>{let err;for(let k=0;k<3;k++)try{const r=await fetch(P.url(kind)+encodeURIComponent(f));if(!r.ok)throw new Error(r.status+' '+f);
   const b=clean(ac,await decode(ac,await r.arrayBuffer(),{k:'pk:'+kind,later:!(l==='f'&&!i)}),m,P.sec,P.done);((set.n[m]=set.n[m]||{})[l]=set.n[m][l]||[]).push({b,c});set.done++;cb.forEach(x=>x(set));return}catch(e){err=e;await new Promise(r=>setTimeout(r,400*(k+1)))}throw err};
 const jobs=ls=>ls.flatMap(l=>Object.entries(t[l]||{}).flatMap(([m,fs])=>fs.map((f,i)=>[l,+m,f,i]))),run=async(J,w)=>{const bad=[];let i=0;await Promise.all(Array.from({length:w},async()=>{while(i<J.length){const j=J[i++];try{await one(...j)}catch(e){bad.push(j)}}}));return bad};
 const all=jobs(['f','ff','mp','p']),main=all.filter(j=>j[0]==='f'&&!j[3]),rest=all.filter(j=>!main.includes(j));set.total=main.length;
 /* one take of the normal strength first, the rest while it already plays. A note that would not download is played by its neighbour and tried once more at the end */
 const ready=run(main,8).then(bad=>{if(!Object.keys(set.n).length)throw new Error(kind+' could not be downloaded');run([...rest,...bad],2).then(b=>b.length&&console.warn('pluck: '+kind+' misses '+b.length+' files'))});
 ready.catch(()=>{delete C[kind]}); /* a failed download is tried again next time */
 return C[kind]={set,ready,cb}}

export const pluckFree=(ac,kind)=>{const C=CACHE.get(ac);if(C)delete C[kind]}; /* memory (src/letgo.js): no part has this instrument any more */
// Same shape as a smplr instrument: ready, start({note,velocity,time,duration}) -> stop(time), stop(), disconnect()
export function Pluck(ac,{kind,destination,onLoadProgress}){
 const P=PLUCK[kind],L=load(ac,kind),{set}=L,on=new Map(),rr={},prog=()=>onLoadProgress?.({loaded:Math.min(set.done,set.total),total:set.total});L.cb.add(prog);
 let keys=null,kn=0;const near=m=>{const c=Object.keys(set.n);if(!keys||c.length!==kn){keys=c.map(Number);kn=c.length}return keys.reduce((a,k)=>Math.abs(k-m)<Math.abs(a-m)?k:a,keys[0])};
 const damp=(v,t,rel)=>{if(v.end<=t)return;v.end=t+rel*6;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,rel);try{v.s.stop(t+rel*6)}catch(e){}};
 function start({note,velocity=90,time,duration,detune=0}){
  let m=Math.round(note);while(m<P.lo)m+=12;while(m>P.hi)m-=12;const t=Math.max(ac.currentTime,time??0),vel=Math.min(1,velocity/127);
  const old=on.get(m);if(old&&Math.abs(old.t-t)<.045)return ()=>{}; /* two chord notes that land on the same string: one pluck */
  const k=near(m),n=set.n[k];if(!n)return ()=>{};
  const l=Object.keys(n).reduce((a,x)=>Math.abs(STR[x]-vel)<Math.abs(STR[a]-vel)?x:a),z=n[l],i=rr[k]=((rr[k]??-1)+1),f=z[i%z.length];
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=f.b;s.playbackRate.value=2**((m-k+(detune-f.c)/100)/12);g.gain.setValueAtTime(2.4*vel**1.5,t);s.connect(g);g.connect(destination);
  const v={s,g,t,end:t+f.b.duration/s.playbackRate.value};s.onended=()=>{g.disconnect();if(on.get(m)===v)on.delete(m)};if(old&&old.t<t)damp(old,t,.012);on.set(m,v);s.start(t); /* the string is struck again: its old ring stops */
  if(duration!=null)damp(v,t+(duration<=.125?duration:Math.max(P.min,duration)),duration<=.125?.02:P.rel);
  return at=>damp(v,Math.max(at??ac.currentTime,t+.06),P.rel)}
 return {ready:L.ready,start,stop(o){const t=o?.time??ac.currentTime;for(const v of on.values())damp(v,t,.05)},disconnect(){L.cb.delete(prog)}}}

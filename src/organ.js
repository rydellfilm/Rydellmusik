// Recorded organs: a real Hammond M100, a harmonium and a Renaissance pipe organ. One looped recording per note, so a chord sounds as long as it is held.
//  - Hammond: Chris Beckstrom, "Hammond M100 organ drones" (CC BY 4.0). Each tonewheel is cut out of his held chords and the notes are put
//    together one wheel per drawbar, as the organ does it (tools/hammond-wheels.py). The rotating speaker is main.js rotary().
//  - Harmonium: every key of a harmonium at Yale's Euterpea Studio, recorded by donyaquick (CC0).
//  - Renaissance organ: Versilian Community Sample Library (CC0), its 8' stop, 4' stop and all stops together.
// File table with tuning and loop points: src/organ.json, built by tools/organ-samples.py and tools/hammond-wheels.py.
import T from './organ.json';
// lo/hi: the notes the instrument has (others move by octaves into it), rel: how fast a released key goes quiet (s), g: level
const H={lo:36,hi:97,rel:.012,g:1};
export const ORGANS={hjazz:H,hgospel:H,hrock:H,hballad:H,hblues:H,hsoul:H,
 harmonium:{lo:36,hi:77,rel:.05,g:1},ren8:{lo:36,hi:90,rel:.09,g:1},ren4:{lo:36,hi:90,rel:.09,g:1},renfull:{lo:36,hi:90,rel:.09,g:1}};

/* the app decodes one file at a time while it plays: the line and its order are in src/decodeline.js */
const decode=(ac,ab,tag)=>ac.__gate?ac.__gate(()=>BaseAudioContext.prototype.decodeAudioData.call(ac,ab),tag):ac.decodeAudioData(ab);
/* the loop's two ends hold the same sound, but the packed file leaves a small step between them (up to 15 % of the level, a tick every 4 s): 12 ms before the end the sound slides over to what comes before the start */
export function join(b,c,a,z){const sr=b.sampleRate,A=Math.round(a*sr),Z=Math.min(b.length,Math.round(z*sr)),n=Math.round(.012*sr);
 for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=1;i<=n;i++){const w=(1-(i-1)/n);d[Z-i]=d[Z-i]*(1-w)+d[A-i]*w}}
 return {b,c,a:A/sr,z:Z/sr}}
const CACHE=new WeakMap(); // one copy per audio context, shared by every part that plays the instrument
function load(ac,kind){let C=CACHE.get(ac);if(!C)CACHE.set(ac,C={});if(C[kind])return C[kind];
 const set={n:{},done:0,total:0},cb=new Set(),keys=Object.keys(T[kind]).map(Number);
 const one=async(m,later)=>{let err;for(let k=0;k<3;k++)try{const [f,c,a,b]=T[kind][m],r=await fetch(`${import.meta.env.BASE_URL}samples/organ/${kind}/${f}`);if(!r.ok)throw new Error(r.status+' '+f);
   set.n[m]=join(await decode(ac,await r.arrayBuffer(),{k:'pk:'+kind,later}),c,a,b);set.done++;cb.forEach(x=>x());return}catch(e){err=e;await new Promise(r=>setTimeout(r,400*(k+1)))}throw err};
 const run=async(J,w,later)=>{const bad=[];let i=0;await Promise.all(Array.from({length:w},async()=>{while(i<J.length){const m=J[i++];try{await one(m,later)}catch(e){bad.push(m)}}}));return bad};
 /* every third key first (a neighbour covers the rest), the others while it already plays */
 const first=keys.filter((_,i)=>i%3===1),rest=keys.filter((_,i)=>i%3!==1);set.total=first.length;
 const ready=run(first,6,false).then(bad=>{if(!Object.keys(set.n).length)throw new Error(kind+' could not be loaded');run([...rest,...bad],2,true).then(b=>b.length&&console.warn('organ: '+kind+' misses '+b.length+' files'))});
 ready.catch(()=>{delete C[kind]}); /* a failed load is tried again next time */
 return C[kind]={set,ready,cb}}

// Same shape as a smplr instrument: ready, start({note,velocity,time,duration}) -> stop(time), stop(), disconnect()
export function Organ(ac,{kind,destination,onLoadProgress}){
 const P=ORGANS[kind],L=load(ac,kind),{set}=L,on=new Map(),prog=()=>onLoadProgress?.({loaded:Math.min(set.done,set.total),total:set.total});L.cb.add(prog);
 const end=(v,t)=>{if(v.end<=t)return;v.end=t;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,P.rel);try{v.s.stop(t+P.rel*8)}catch(e){}};
 function start({note,velocity=90,time,duration,detune=0}){
  let m=Math.round(note);while(m<P.lo)m+=12;while(m>P.hi)m-=12;const t=Math.max(ac.currentTime,time??0);
  const old=on.get(m);if(old&&Math.abs(old.t-t)<.045&&old.end>t){if(duration!=null&&old.d!=null&&duration>old.d)old.again(duration);return at=>old.off(at)} /* two chord notes that land on the same key: one key */
  if(old)end(old,t); /* a key can only be down once */
  let k=-1;for(const q in set.n)if(k<0||Math.abs(q-m)<Math.abs(k-m))k=+q;const n=set.n[k];if(!n)return ()=>{};
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=n.b;s.loop=true;s.loopStart=n.a;s.loopEnd=n.z;s.playbackRate.value=2**((m-k+(detune-n.c)/100)/12);
  g.gain.setValueAtTime(P.g*(.7+.3*Math.min(1,velocity/127)),t);s.connect(g);g.connect(destination); /* organ keys have no touch: how hard you play hardly matters */
  const v={s,g,t,d:duration,end:Infinity,off:at=>end(v,Math.max(at??ac.currentTime,t+.03)),again(d){v.d=d;v.end=Infinity;g.gain.cancelScheduledValues(t+.001);s.stop(t+d+P.rel*8);end(v,t+d)}};
  s.onended=()=>{g.disconnect();if(on.get(m)===v)on.delete(m)};on.set(m,v);s.start(t);
  if(duration!=null)end(v,t+Math.max(.04,duration));
  return v.off}
 return {ready:L.ready,start,stop(o){const t=o?.time??ac.currentTime;for(const v of on.values())end(v,t)},disconnect(){for(const v of on.values())end(v,ac.currentTime);L.cb.delete(prog)}}}

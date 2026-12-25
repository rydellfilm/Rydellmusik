// Recorded or synth, per band part (Dary, Dec 21 2026: "skulle vara bra om alla musikgrupper gick att välja analog eller synth på samma sätt som basen").
// Every band part (bass, guitars, keys, leads, voices and the extra instruments) has a switch: Recorded | Synth. Recorded is always the default.
// On Synth the part plays its own notes on one of the app's own synths (Poly D, OB-X8, Juno, FM, and the famous ones), each part with its own engine,
// so two parts can use the same synth with different sounds and the keyboard's own panels are never touched.
// Part of the hand-picked synth island (tools/no-synth-check.mjs, part 8): only the Sound picker or the switch may choose a synth. The part's recorded
// sound stays stored underneath (S.snd), and picking a genre, a style or a sound preset always goes back to it.
import {makeSynth,HOOK} from './vsynth.js';
import {patchOf} from './synthfit.js';
import {AUDIT as PDA} from './polyd.js';
import {AUDIT as OBA} from './obx.js';
import {SYN as JSYN} from './juno.js';
import {AUDIT as MTA} from './montage.js';
import {ICON_SOUNDS,ICONIC_PROC} from './iconic.js';
import TRIM from './bandsynth-levels.json';

export const PFX='__syn:';
/* categories, shown in the Sound pickers and as Category in the mixer */
const G={bass:'Synth bass',lead:'Synth leads',pad:'Synth pads and strings',brass:'Synth brass',keys:'Synth keys and plucks',my:'My synth sounds'};
const group=n=>/bass|acid|reese/i.test(n)?'bass':/lead|sync/i.test(n)&&!/brass/i.test(n)?'lead':/brass|braam/i.test(n)?'brass':/pad|string|swell|sweep|wind/i.test(n)?'pad':'keys';
const LIST=new Map(); /* value -> {g, name, kind, patch()} */
const add=(kind,label,name,g,patch)=>LIST.set(`${PFX}${kind}:${name}`,{g,name:`${label}: ${name}`,kind,patch});
for(const [n,p] of Object.entries(PDA.PRE))add('polyd','Poly D',n,group(n),()=>patchOf('polyd',p));
for(const [n,p] of Object.entries(OBA.PRE))add('obx','OB-X8',n,group(n),()=>patchOf('obx',p));
for(const [c,l] of Object.entries(JSYN))for(const n of Object.keys(l))add('juno','Juno',n,group(c+' '+n),()=>patchOf('juno',{up:`syn:${c}:${n}`}));
for(const n of Object.keys(MTA.FM))add('montage','Montage',n,group(n),()=>patchOf('montage',{tone:'syn:FM:'+n}));
for(const [k,d] of Object.entries(ICON_SOUNDS))for(const [n,p] of Object.entries(d.pre))add(k,d.name,n,/bass/.test(k)?'bass':group(n+' '+(k==='synclead'?'sync':'')),()=>({...p}));
export const CATALOG=LIST;
/* what a part gets the first time its switch is set to Synth */
const FIRST={bass:PFX+'obx:Deep bass (4-pole)',gtr:PFX+'obx:Big poly stab',ep:PFX+'obx:Vintage keys',harp:PFX+'polyd:Fat 3-osc lead',vox:PFX+'juno:Juno-106 string machine'};
const BEATS=[.25,.5,1,2,4]; /* tempo-synced wobble, as on the panels */
const OCT=p=>{const on=(p.on||[]).map((x,i)=>x?i:-1).filter(i=>i>=0);if(!on.length||!p.r)return 0;const m=on.reduce((a,i)=>p.l[i]>p.l[a]?i:a,on[0]);return p.r[m]===1?12:0}; /* a patch made an octave down (16') sounds as written in the band */

export function initBandSynth(api){
 const E={}; /* part id -> {vs, ic: engines; out: the part's own gain; v: loaded choice} */
 const mySounds=()=>{try{return JSON.parse(localStorage.getItem('pulse16mysounds')||'{}').sounds||[]}catch(e){return []}};
 const PAN={polyd:'Poly D',obx:'OB-X8',juno:'Juno'},panelState=k=>HOOK.fit.get(k)?.get?.();
 const stPatch=(kind,st)=>{if(!st)return null;if(ICON_SOUNDS[kind])return st.p?{...st.p}:null;
  if(kind==='montage'){const on=(st.parts||[]).filter(p=>p.on);return on.length===1&&/^syn:/.test(on[0].tone)?patchOf(kind,{tone:on[0].tone}):null}
  if(kind==='juno'&&!/^syn:/.test(st.up||''))return null; /* a recorded tone: the part's own recorded sound plays */
  return patchOf(kind,st)};
 const find=v=>{if(typeof v!=='string'||!v.startsWith(PFX))return null;const s=LIST.get(v);if(s)return s;const [t,...r]=v.slice(PFX.length).split(':'),id=r.join(':');
  if(t==='my'){const m=mySounds().find(x=>x.id===id);return m&&stPatch(m.kind,m.state)?{g:'my',name:m.name,kind:m.kind,patch:()=>stPatch(m.kind,m.state)}:null}
  if(t==='panel'&&(PAN[id]||ICON_SOUNDS[id]))return stPatch(id,panelState(id))?{g:'my',name:`${PAN[id]||ICON_SOUNDS[id].name}: as its panel is set`,kind:id,live:1,patch:()=>stPatch(id,panelState(id))}:null;return null};
 const options=()=>[...[...LIST].map(([v,s])=>[v,s.name]),...mySounds().map(m=>PFX+'my:'+m.id).concat([...Object.keys(PAN),...Object.keys(ICON_SOUNDS)].map(k=>PFX+'panel:'+k)).map(v=>[v,find(v)?.name]).filter(x=>x[1])];
 window.__synName=v=>find(v)?.name||''; /* src/names.js: the app's own name of a choice */
 window.__synCat=v=>G[find(v)?.g]||'Synths'; /* src/instcat.js: the category of a choice */
 /* per part: how much louder the recorded sounds play than the evened-out synths, measured in the app at the part's own channel, so the switch keeps the balance */
 const PART={bass:6.5,gtr:9,ep:2,harp:7.5,vox:5},trim=(id,v,s)=>10**(((TRIM[v]??TRIM['*'+s.kind]??-6)+(PART[api.role(id)]||5))/20);
 const slot=(id,s)=>{const ac=api.ctx(),e=E[id]||(E[id]={});if(!e.out){e.out=ac.createGain();e.out.connect(api.dest(id))}const k=ICON_SOUNDS[s.kind]?'ic':'vs';
  if(!e[k])e[k]=makeSynth(api,{voices:8,dest:e.out,proc:k==='ic'?ICONIC_PROC:null});return e[k]};
 const params=(id,v,s,poly)=>{const p=s.patch();const b=BEATS[Math.round(p.lhzSync??-1)];if(b)p.lhz=(api.bpm()||120)/60/b;delete p.lhzSync;if(poly&&p.mode!==2)Object.assign(p,{mode:2,glide:0});return {...p,bend:0,modw:0,rev:0,vol:trim(id,v,s)}};
 /* the part's engine, set to its choice (again only when something changed) */
 const ready=(id,v,poly)=>{const s=find(v);if(!s||!api.ctx())return null;const y=slot(id,s),e=E[id],k=(poly||e.v===v&&e.poly)?1:0; /* a mono sound turns polyphonic the first time the part plays a chord */
  if(e.v!==v||e.poly!==k||e.bpm!==api.bpm()||s.live){const p=params(id,v,s,k),j=s.live?JSON.stringify(p):'';if(e.v!==v||e.poly!==k||e.bpm!==api.bpm()||e.j!==j){if(e.v!==v){e.vs?.panic();e.ic?.panic()}y.reset(p);e.oct=OCT(p);e.p=p}Object.assign(e,{v,poly:k,bpm:api.bpm(),j})}
  return y};
 setInterval(()=>{for(const id in E){const v=api.pick(id);if(v&&E[id].v===v)ready(id,v,E[id].poly)}},250); /* tempo and "as its panel is set" follow while notes ring */
 return {
  has:v=>!!find(v),options,first:role=>FIRST[role]||FIRST.ep,name:v=>find(v)?.name||'',
  load:(id,v)=>{ready(id,v)?.load().catch(()=>{})},
  /* one band event; false = this choice is gone (a deleted My sound): the recorded sound plays instead */
  play(id,v,e,t,sd){const poly=e.n.length>1||!!e.o8,y=ready(id,v,poly);if(!y)return false;const short=e.mute||e.chuck,d=short?Math.min(.12,e.d*sd):e.d*sd;
   const n=e.n.length;y.play(e.n.map(m=>m+E[id].oct),t,Math.max(.05,Math.min(1,e.v*(e.chuck?.5:1)*(n>2?.75:1)))).off(t+Math.max(.03,d));return true},
  /* the engine itself, for a sequencer that also changes knobs per step (src/synthtracks.js): {y: engine, p: the sound's own parameters, oct} */
  raw(id,v,poly){const y=ready(id,v,poly);return y?{y,p:E[id].p,oct:E[id].oct,ic:!!ICON_SOUNDS[find(v).kind]}:null},
  /* listening to a sound in the All instruments window (main.js HEAR, a click there): on that window's own channel. No notes = load it */
  hear(v,ns,t,d,vel){const y=ready('pv',v,1);if(!y)throw new Error('this sound is gone');if(!ns)return y.load();const h=y.play(ns.map(m=>m+E.pv.oct),t,vel*(ns.length>2?.75:1));h.off(t+d);return h},
  key(id,v,m,t,vel){const y=ready(id,v,1);return y?y.play([m+E[id].oct],t,vel):null},
  /* Stop: held pads fade at once */
  stop(){const ac=api.ctx();if(!ac)return;const t=ac.currentTime;for(const e of Object.values(E)){if(!e.out||!(e.vs?.sounding()||e.ic?.sounding()))continue;const g=e.out.gain;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.03);setTimeout(()=>{e.vs?.panic();e.ic?.panic();g.setTargetAtTime(1,ac.currentTime+.05,.005)},150)}},
  dbg:()=>E};
}

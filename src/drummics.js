// How the drums are miked (Dary, 27 Dec: "borde också gå att ställa in hur trummorna är uppmickade").
// close: a mic at each drum. oh: the pair above the kit. room: mics further away. 100 = as the kit was mixed.
// Six kits have their microphones as separate recordings (tools/mic-stems.py). A ready-mixed kit has only the mix: there overheads and room are
// imitated from it, and the panel says so.
import MK from './drummics.json';

const REC='rec',IMI='imi';
export const micKit=src=>src==='virtuosity'?'virt':MK[src]?src:null;
/* what each fader moves on this kit, and where it stands in the kit's own mix */
export function micCaps(src){const k=micKit(src),room=k&&MK[k].mics.includes('room');
 return {k,close:k?REC:'mix',oh:k?REC:IMI,room:room?REC:IMI,def:{close:100,oh:k?100:0,room:room&&k!=='virt'?100:0}}}
export const SETUPS=[['','Close mics and the room','The standard: every drum close, in a real room'],
 ['big','Bigger room','The same mics with the room turned up'],
 ['mix','As the kit was mixed','The kit as it was mixed, without the added room'],
 ['dry','Close and dry','Mostly the mics at the drums: tight, no room'],
 ['live','Live kit','More overheads and room, like standing by the kit'],
 ['few','Two overheads and a little close','The old way with few mics: the kit as one instrument'],
 ['far','Far away in the room','Almost only the room: big, distant, lo-fi']];
const SV={dry:[100,45,0],live:[80,115,160],few:[35,140,50],far:[8,45,200]},SM={dry:[100,0,0],live:[85,60,60],few:[45,140,30],far:[12,45,170]};
/* The room (Dary, 27 Dec: "trummorna för torra", approved on clips): the kits' own room mics were almost silent in their mixes, so the acoustic kits play in a room of their
   own: public/samples/drumroom/room.ogg, an impulse made from the DRS kit's real room mics (tools/drum-room.py). It comes after the drum bus, and the Room fader sets it.
   d/w: the kit itself and the room, level-matched to the kit's mix. A drum machine stays dry until Bigger room is picked */
const ACOU=['virtuosity','smdrums','drsst','drs','naked','rusty','unruly','heavy','acoustic'];
export const roomy=(mic,src)=>!mic?.set?ACOU.includes(src):mic.set==='big';
export function micRoom(mic,src){const s=mic?.set||'',R=roomy(mic,src),ac=ACOU.includes(src);if(!R&&!(ac&&(s==='live'||s==='few')))return null;
 const k=(src==='drsst'?.7:1)*(R?micG(mic?.room??100):s==='live'?1.2:.5),[d,w]=s==='big'?[.77,.8]:[.96,.63];return w*k<.004?{d:1,w:0}:{d,w:w*k}}
export function setupVals(name,src){const c=micCaps(src);if(!SV[name])return {...c.def};const v=(c.k?SV:SM)[name];
 /* Studio drums: cymbals and toms exist only in the overheads */
 return {close:v[0],oh:c.k==='virt'?Math.max(75,v[1]):v[1],room:v[2]}}
/* S.mic as this kit reads it, or null = the ready mix. Before the panel (no v:2) only Studio drums had mic faders, and they did nothing on the other kits */
export function micVals(mic,src){if(!mic)return null;const c=micCaps(src);
 if(mic.v!==2)return c.k==='virt'&&((mic.close??100)!==100||(mic.oh??100)!==100)?{close:mic.close??100,oh:mic.oh??100,room:0,old:1}:null;
 const d=mic.set?setupVals(mic.set,src):c.def,rm=roomy(mic,src),o={};let same=1;for(const k of ['close','oh','room']){o[k]=k==='room'&&rm?d[k]:mic[k]??d[k];if(o[k]!==c.def[k])same=0}
 return same?null:o}
export const micG=v=>(Math.max(0,v)/100)**1.5;
/* a setup plays about as loud as the ready mix; the faders after that are plain levels. cov: how loud each mic is and how much they share, measured per kit */
const COV0=[1,.45,.05,.12,0,0],COVV=[.62,.09,.09,.04,0,0];
export function micTrim(mic,src){if(!mic||mic.v!==2||!SV[mic.set])return 1;const c=micCaps(src),v=setupVals(mic.set,src),C=(c.k&&MK[c.k].cov)||(c.k?COVV:COV0),C2=c.k&&c.room===IMI?[C[0],C[1],.05,C[3],0,0]:C;
 const g=['close','oh','room'].map(k=>micG(v[k])),e=C2[0]*g[0]**2+C2[1]*g[1]**2+C2[2]*g[2]**2+2*(C2[3]*g[0]*g[1]+C2[4]*g[0]*g[2]+C2[5]*g[1]*g[2]);
 return Math.max(.4,Math.min(6,(c.k&&mic.set==='few'?1.6:c.k==='naked'&&mic.set==='dry'?.65:1)/Math.sqrt(Math.max(.02,e))))}
/* a room imitated from separate mics hears the faders' balance, not the ready mix: turned up as much as those faders took down, or "Far away" would be nearly silent */
export function roomUp(v,src){const c=micCaps(src),C=(c.k&&MK[c.k].cov)||COVV,f=micFeed(v,src),a=micG(f.close),b=micG(f.oh);return 2.1/Math.sqrt(Math.max(.0008,C[0]*a*a+C[1]*b*b+2*C[3]*a*b))}
/* and with both of them all the way down, a trace of the overheads still feeds it */
export function micFeed(v,src){const c=micCaps(src);return v&&!v.old&&c.k&&c.room===IMI&&v.room>0&&v.close<15&&v.oh<15?{...v,oh:15}:v}

/* the imitated mics of a ready-mixed kit, between the drum bus and the drums' mixer channel. Not wired in at all while they are not used */
export function makeMicBus(ac,plug,room){let X=null,on=false,to=0;
 const build=()=>{const f=(t,q,g)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=q;b.gain.value=g||0;return b},c=ac.createGain(),oi=f('highpass',220),os=f('highshelf',7000,3),og=ac.createGain(),rd=ac.createDelay(.05),cv=ac.createConvolver(),rl=f('lowpass',6500),rg=ac.createGain();
  oi.Q.value=.5;oi.connect(os);for(const [dl,pn] of [[.0026,-.8],[.0039,.8]]){const d=ac.createDelay(.02),p=ac.createStereoPanner();d.delayTime.value=dl;p.pan.value=pn;os.connect(d);d.connect(p);p.connect(og)}
  rd.delayTime.value=.011;cv.buffer=room();rd.connect(cv);cv.connect(rl);rl.connect(rg);[c,og,rg].forEach(g=>g.gain.value=0);X={c,oi,og,rd,rg}};
 return {set(bus,dst,v){ /* v: {close, oh, room} as gains, or null = straight through */
  const t=ac.currentTime,G=(p,x)=>{p.cancelScheduledValues(t);p.setTargetAtTime(x,t,.02)};clearTimeout(to);
  if(!v){if(!on)return;G(X.c.gain,1);G(X.og.gain,0);G(X.rg.gain,0);to=setTimeout(()=>{on=false;bus.connect(dst);for(const n of [X.c,X.oi,X.rd])plug(bus,n,0);for(const n of [X.c,X.og,X.rg])plug(n,dst,0)},250);return}
  if(!X)build();if(!on){on=true;X.c.gain.cancelScheduledValues(t);X.c.gain.value=1;for(const n of [X.c,X.og,X.rg])n.connect(dst);plug(bus,dst,0);for(const n of [X.c,X.oi,X.rd])bus.connect(n)}
  G(X.c.gain,v.close);G(X.og.gain,v.oh*.8);G(X.rg.gain,v.room*.9)},on:()=>on}}
/* the kit in its room: one stereo convolver after the drum bus (and after the imitated mics). in/out are always in the path, the rest only while the room is on */
const RG=.10444/.9; /* the level the impulse had before it was written to the file */
export function makeRoom(ac,plug,load){const i=ac.createGain(),o=ac.createGain(),th=ac.createGain();i.connect(th);th.connect(o);let X=null,on=false,to=0,want=null;
 const G=(p,x)=>{const t=ac.currentTime;p.cancelScheduledValues(t);p.setTargetAtTime(x,t,.03)};
 const build=b=>{const f=(t,q,g,Q)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=q;n.gain.value=g;n.Q.value=Q;return n},e=[f('peaking',190,-1.5,.8),f('peaking',380,-1,1),f('peaking',4500,2.5,.7),f('peaking',9500,1.5,.7)],d=ac.createGain(),c=ac.createConvolver(),w=ac.createGain();
  c.normalize=false;c.buffer=b;e.reduce((a,n)=>(a.connect(n),n)).connect(d);c.connect(w);d.gain.value=w.gain.value=0;return X={e:e[0],d,c,w}};
 async function set(v){want=v;if(!v){if(!on)return;on=false;G(th.gain,1);G(X.d.gain,0);G(X.w.gain,0);clearTimeout(to);to=setTimeout(()=>{plug(i,X.e,0);plug(i,X.c,0);plug(X.d,o,0);plug(X.w,o,0)},400);return}
  if(!X){let b=null;try{b=await load()}catch(e){}if(!b||X){if(X&&want)set(want);return}build(b);v=want;if(!v)return}
  clearTimeout(to);if(!on){on=true;i.connect(X.e);i.connect(X.c);X.d.connect(o);X.w.connect(o)}G(th.gain,0);G(X.d.gain,v.d);G(X.w.gain,v.w*RG)}
 return {in:i,out:o,set,on:()=>on}}
/* a small studio room: a few early reflections, then a short dense tail */
export function roomIR(ac){const sr=ac.sampleRate,n=Math.floor(sr*.55),b=ac.createBuffer(2,n,sr);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/1073741823.5-1;
 for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){const t=i/sr;d[i]=rnd()*Math.exp(-t*11)*Math.min(1,t/.012)*.5}for(let k=0;k<7;k++){const i=Math.floor(sr*(.0013+(k+rnd()*.3+.4)*.0061));if(i<n)d[i]+=(k%2?-1:1)*(.9-.1*k)}}return b}

const URL0=(base,k,mic,tid,li,ri)=>`${base}samples/mics/${k}/${mic}/${tid}/${li+1}_${ri+1}.ogg`;
/* loads a kit's microphones the first time they are needed. K.mk[tid][mic][layer][take]; the first take of every strength comes first, loud ones before soft */
export function loadMics(K,{get,base,gone,done}){if(K.mkQ||!K.mkit||!K.layers)return;K.mkQ=1;K.mk={};const jobs=[];
 for(const tid in K.layers){const L=K.layers[tid][0];if(!K.mkT.includes(tid))continue;K.mk[tid]={};
  for(const mic of MK[K.mkit].mics){if(MK[K.mkit].no?.includes(mic+'/'+tid))continue; /* for example no close mic on the crash */
   K.mk[tid][mic]=L.map(l=>l.map(()=>null));L.forEach((l,li)=>l.forEach((_,ri)=>{const pri=ri===0?0:1;jobs.push({pri,ord:pri*9+(li>=L.length-2?0:1),run:()=>get(URL0(base,K.mkit,mic,tid,li,ri),pri).then(b=>{K.mk[tid][mic][li][ri]=b})})}))}}
 jobs.sort((a,b)=>a.ord-b.ord);let i=0,bad=0,left=jobs.filter(j=>!j.pri).length;
 /* mkFirst: one take of every strength is here, so the setup is heard on every hit; the other takes follow quietly in the background */
 const w=()=>{if(i>=jobs.length||gone())return null;const j=jobs[i++];return j.run().catch(()=>{bad++}).then(()=>{if(!j.pri&&!--left&&!gone()){K.mkFirst=true;done?.(0)}}).then(w)};
 Promise.all(Array.from({length:4},w)).then(()=>{if(gone())return;K.mkDone=true;if(bad)console.warn('drum mics: '+bad+' files missing');done?.(bad)})}

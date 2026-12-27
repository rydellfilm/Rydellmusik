// Recorded guitars, all real recordings (CC0, Karoryfer Samples, played by D. Smolken):
//  - "Black And Green Guitars": black solid-body and green hollow-body. Every semitone from the low E string (E2) to D6,
//    three picking strengths (p, mf, f) and up to four takes of each. The note names in the file names sit an octave
//    above the sounding pitch (measured: twang_g4 sounds G3).
//  - "Emilyguitar": an Epiphone solid-body with two humbuckers and flatwound strings, recorded direct. Notes every minor
//    third, four strengths, three takes.
//  - "Shinyguitar": an archtop, recorded through its pickup (electric) and with a microphone (acoustic). Notes every minor
//    third, four strengths, four takes.
// Loading: the middle strength of every note first (the guitar plays within seconds), then the loud and soft strengths and
// more takes one file at a time in the background. Files are decoded at 32 kHz (a guitar has nothing above 16 kHz that
// survives the amp) and cut to a few seconds, so a whole guitar stays around 60-80 MB.
import TUNE from './guitartune.json'; /* cents each recording is sharp (+) or flat (-), measured (docs/sound-audit.md, 25 and 26 Dec): black and green notes 40-86, the amp-captured studio guitars (scrunch, sclean) notes 40-76. Up to 25 cents apart, so chords sounded nearly false. play() takes it off */
const ROOT='https://raw.githubusercontent.com/sfzinstruments/karoryfer.black-and-green-guitars/main/Samples/';
const SHINY='https://raw.githubusercontent.com/sfzinstruments/karoryfer.shinyguitar/master/Samples/';
const EMILY='https://raw.githubusercontent.com/sfzinstruments/karoryfer.emilyguitar/master/notes/';
const PC={c:0,db:1,d:2,eb:3,e:4,f:5,gb:6,g:7,ab:8,a:9,bb:10,b:11},NM=['c','db','d','eb','e','f','gb','g','ab','a','bb','b'];
const nameOf=m=>NM[m%12]+(Math.floor(m/12)-1);
const midiOf=l=>{const m=l.match(/^([a-g]b?)(\d)$/);return 12*(+m[2]+1)+PC[m[1]]-12}; // black and green: the file name is an octave high
const range=(a,b,step=1)=>{const o=[];for(let m=a;m<=b;m+=step)o.push(m);return o};
const BG=gt=>({notes:range(40,86),url:(m,d,r)=>`${ROOT}${gt}/ord/twang_${nameOf(m+12)}_${d}_rr${r}.wav`,
 dyn:['p','mf','f'],plan:[['mf',1],['f',1],['mf',2],['p',1]],g:1.08});
const LIB={black:BG('black'),green:BG('green'),
 emily:{notes:[37,40,42,45,48,51,54,57,60,63,66,69,72,75,78,81,84,86],url:(m,d,r)=>`${EMILY}${nameOf(m)}_${d}_rr${r}.wav`,
  dyn:['p','mp','mf','f'],plan:[['mf',1],['f',1],['mp',1],['mf',2],['p',1]],g:1.88},
 shinyE:{notes:[37,40,...range(42,84,3)],url:(m,d,r)=>`${SHINY}electric/${nameOf(m)}_vl${d}_rr${r}_2.wav`,
  dyn:[1,2,3,4],plan:[[3,1],[4,1],[2,1],[3,2],[1,1]],g:2.63},
 shinyA:{notes:[37,40,...range(42,84,3)],url:(m,d,r)=>`${SHINY}acoustic/${nameOf(m)}_vl${d}_rr${r}_1.wav`,
  dyn:[1,2,3,4],plan:[[3,1],[4,1],[2,1],[3,2],[1,1]],g:1.72},
 /* the approved Rock demo's guitars (Dary, 20 Dec): the green and black recordings played through Neural Amp Modeler captures of real amps with their cabinets
    (Bugera 333 crunch, Marshall JVM clean; pelennor2170/NAM_models, GPL-3) and the demo's EQ, rendered per note by tools/rock-studio-samples.py. Already amped: play them Direct */
 scrunch:{notes:range(40,76),url:(m,d,r)=>`${import.meta.env.BASE_URL}samples/gtrcrunch/m${m}_${d}_rr${r}.ogg`,dyn:['mf','f'],plan:[['mf',1],['f',1],['mf',2],['f',2]],g:1},
 sclean:{notes:range(40,76),url:(m,d,r)=>`${import.meta.env.BASE_URL}samples/gtrclean/m${m}_${d}_rr${r}.ogg`,dyn:['mf','f'],plan:[['mf',1],['f',1],['mf',2],['f',2]],g:1}}; /* g: measured so every guitar plays as loud as the black solid-body at the same strength */
const PEAK={p:.36,mp:.43,mf:.5,f:.58,1:.36,2:.43,3:.5,4:.58};
/* Picking strength (Dary 27 Dec: lead "alldeles för plonkig", "för komprimerade"): the black and Emily guitars used to be scaled note by note to the levels above,
   only 4 dB from soft to hard, although the recordings span ~27 dB (black: median peak p .025, mf .125, f .545; Emily p .086, mp .25, mf .50, f .81).
   Now each note keeps half of its recorded difference to the guitar's mf level (in dB): soft is 7 dB under mf, hard 6 dB over, and notes that ring out
   louder or softer than their neighbours keep half of that too. Compression is left to the compressor */
const REF={black:.125,emily:.495},NAT=.5; // each strength sits at its own level, a little apart, so loud picking is louder without jumping out
const WHICH=k=>k==='lead'||k==='sing'||k==='rblack'||k==='rmute'?'black':k==='remily'||k==='elead'?'emily':k==='rshiny'?'shinyE':k==='racou'?'shinyA':k==='rscrunch'?'scrunch':k==='rsclean'?'sclean':'green';
const RHY=new Set(['rblack','rgreen','rmute','remily','rshiny','racou','rscrunch','rsclean']); // rhythm guitars play in the guitar's real range, down to the low E string
/* how long a note may ring (Dary 20 Dec: "gitarrerna har överlag för kort klang"). Measured per recording (docs/sound-audit.md, 20 Dec): black and Emily files
   end by 4.2 s, the green hollow-body and the Shiny archtop ring 5-7 s and were cut at 3.6 s while still -15 to -28 dB loud. The amp-captured studio notes were rendered 3.8 s long */
const MAXD={black:4.4,emily:4.4,green:5,shinyE:5,shinyA:5,scrunch:4,sclean:4};
/* time from a recording's first sample to a tenth of its peak (cached on the buffer): the palm-muted takes are played as recorded, 4-23 ms of pick noise before they speak */
const ON=b=>{if(b.__on!=null)return b.__on;const d=b.getChannelData(0),sr=b.sampleRate,n=Math.min(d.length,Math.floor(sr*.3));let pk=0;for(let i=0;i<n;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}
 let j=0;const lim=Math.min(n,Math.floor(sr*.04));while(j<lim&&Math.abs(d[j])<pk*.1)j++;return b.__on=j<lim?Math.max(0,j/sr-.002):0};
/* 'sing': a soft, singing lead (Dary, Dec 25, on the intro melody: "alldeles för plonkig gitarr"). The softest picking of the black guitar, the pick taken off,
   and a sustain pedal: the gain follows the recording's own decay upwards (at most 14 dB), so a held note stays level instead of dying away. One quiet echo */
const SING={hz:2400,amp:1.4,echo:.36,eg:.3,up:5,att:.035};
const ENV=b=>{if(b.__env)return b.__env;const d=b.getChannelData(0),n=Math.floor(b.sampleRate*.05),e=[];for(let i=0;i+n<=d.length;i+=n){let s=0;for(let j=i;j<i+n;j++)s+=d[j]*d[j];e.push(Math.sqrt(s/n))}
 return b.__env=e.map((_,i)=>{const a=e.slice(Math.max(0,i-1),i+2);return a.reduce((x,y)=>x+y,0)/a.length})};
function sustain(P,b,t,L,rate){const e=ENV(b),ref=e[2]||1,at=x=>{const v=e[Math.min(e.length-1,Math.floor(x*rate/.05))]||0;return Math.min(SING.up,Math.max(.4,ref/(v+1e-5)))};
 P.setValueAtTime(0,t);P.linearRampToValueAtTime(at(SING.att),t+SING.att);for(let x=.1;x<Math.min(L+.4,4);x+=.1)P.linearRampToValueAtTime(at(x),t+x)}
export function initGlide({ctx,dest,status}){
 const SM={},loading={},done={},full={},USED={};let last={m:0,t:-9},lastLead={}, /* per slot: a lead in one slot never cuts another slot's notes */lastBendT=-9;const lastRR={};
 let OFF=null;const off=()=>{if(OFF)return OFF;try{OFF=new OfflineAudioContext(1,1,32000)}catch(e){OFF=null}return OFF};
 function shape(b,ac,norm,maxd=4.4,ref=0){ // cut silence before the pick, fade out the last 0.8 s before maxd (a natural-sounding decay, not a cut), scale to the strength's level
  const d=b.getChannelData(0),n=b.length,sr=b.sampleRate;let pk=0,s=0;
  for(let c=0;c<b.numberOfChannels;c++){const x=b.getChannelData(c);for(let i=0;i<n;i++){const a=Math.abs(x[i]);if(a>pk)pk=a}}
  if(!(pk>0))return null;while(s<n&&Math.abs(d[s])<pk*.02)s++;s=Math.max(0,s-Math.floor(sr*.002));
  const cut=n-s>Math.floor(maxd*sr),len=cut?Math.floor(maxd*sr):n-s,f=Math.floor(sr*.8),o=ac.createBuffer(1,len,sr),y=o.getChannelData(0),k=ref?norm*(pk/ref)**NAT/pk:norm/pk;
  for(let i=0;i<len;i++){let v=0;for(let c=0;c<b.numberOfChannels;c++)v+=b.getChannelData(c)[s+i];y[i]=v/b.numberOfChannels*k*(cut&&i>len-f?((len-i)/f)**2:1)}
  {let j=0;const lim=Math.min(len,Math.floor(sr*.04));while(j<lim&&Math.abs(y[j])<norm*.1)j++;o.__on=j<lim?Math.max(0,j/sr-.002):0} /* tight timing (Dary 20 Dec: "tuff och rytmisk"): how long the pick takes to speak (time to a tenth of the peak, measured 0-18 ms); play() starts the note that much earlier so the attack lands on the beat */
  return o}
 async function get(u,ac,tag){for(let k=0;k<3;k++){try{const r=await fetch(u);if(!r.ok)throw 0;const ab=await r.arrayBuffer();const o=off();if(!o||ac instanceof OfflineAudioContext)return await ac.decodeAudioData(ab);return await (ac.__gate?ac.__gate(()=>o.decodeAudioData(ab),tag):o.decodeAudioData(ab)) /* one at a time while the music plays, like every other sound; whose turn it is: src/decodeline.js */}catch(e){await new Promise(z=>setTimeout(z,1200))}}return null}
 function load(kind='slide'){const gt=WHICH(kind);USED[gt]=Date.now();if(loading[gt])return loading[gt];const ac=ctx();if(!ac)return null;const L=LIB[gt],smp=SM[gt]=SM[gt]||[];
  const first=L.notes.map(m=>[m,...L.plan[0]]),rest=L.plan.slice(1).flatMap(([d,r])=>L.notes.map(m=>[m,d,r]));let n=0;const tot=first.length;status(`Loading guitar 0/${tot}`);
  const one=async([m,d,r],later)=>{const b=await get(L.url(m,d,r),ac,{k:'gl:'+gt,later});const s=b&&shape(b,ac,REF[gt]?PEAK.mf*(L.g||1):PEAK[d]*(L.g||1),MAXD[gt],REF[gt]||0);if(s)smp.push({m,d,r,b:s,c:TUNE[gt]?.[d+r]?.[m-40]||0})};
  let i=0;const worker=async()=>{while(i<first.length){await one(first[i++]);n++;status(`Loading guitar ${n}/${tot}`)}};
  loading[gt]=Promise.all([worker(),worker(),worker()]).then(()=>{done[gt]=smp.length>0;status(done[gt]?'':'Guitar could not load, retrying');if(!done[gt]){setTimeout(()=>{loading[gt]=null},4000);return}
   (async()=>{for(const j of rest){await one(j,true);await new Promise(z=>setTimeout(z,30))}full[gt]=true})()}); // the other strengths and takes: one at a time, never a burst while the music plays
  return loading[gt]}
 function pick(gt,m,v){ /* nearest note, then the strength that matches how hard it is played, then a take that was not the last one */
  const L=LIB[gt],smp=SM[gt];let bm=null;for(const s of smp)if(bm===null||Math.abs(s.m-m)<Math.abs(bm-m))bm=s.m;
  const here=smp.filter(s=>s.m===bm),dyn=L.dyn,TH=dyn.length>3?[.2,.38,.62]:[.28,.62],want=TH.filter(x=>v>=x).length;
  let cand=[];for(let k=0;k<dyn.length&&!cand.length;k++)for(const dd of [want-k,want+k]){if(dd<0||dd>=dyn.length)continue;const c=here.filter(s=>s.d===dyn[dd]);if(c.length){cand=c;break}}
  if(!cand.length)cand=here;const key=gt+bm,pl=cand.length>1?cand.filter(s=>s.r!==lastRR[key]):cand,s=pl[Math.floor(Math.random()*pl.length)];lastRR[key]=s.r;return s}
 const ST={green:[],black:[]},stl={};const CH=[];let chl=null;
 const STL=['e3','f3','gb3','g3','ab3','a3','bb3','b3','c4','db4','d4','eb4','e4','f4','gb4','g4','ab4','a4','bb4','b4','c5','db5','d5','eb5','e5','f5','gb5','g5','ab5','a5','bb5','b5','c6'];
 async function fetchBuf(u){const ac=ctx();for(let k=0;k<3;k++){try{const r=await fetch(u);if(!r.ok)throw 0;return await ac.decodeAudioData(await r.arrayBuffer())}catch(e){await new Promise(z=>setTimeout(z,1200))}}return null}
 function loadMuted(kind){const gt=WHICH(kind);if(!ctx())return; /* palm-muted notes: the guitar's own staccato recordings (strings damped right after the pick) */
  if(!stl[gt])stl[gt]=Promise.all(STL.flatMap(l=>[1,2].map(async r=>{const b=await fetchBuf(`${ROOT}${gt}/stac/staccato_${l}_rr${r}.wav`);if(b)ST[gt].push({m:midiOf(l),r,b})})));
  if(!chl)chl=Promise.all([1,2,3,4].flatMap(k=>[1,2,3].map(async r=>{const b=await fetchBuf(`https://raw.githubusercontent.com/sfzinstruments/karoryfer.shinyguitar/master/Samples/electric/mute_strings${k}_rr${r}_2.wav`);if(b)CH.push(b)})))} /* dead strums: Karoryfer Shiny Guitar (CC0), all strings muted by the fretting hand */
 function chuck(id,t,v,eq){const ac=ctx();if(!ac||!CH.length){loadMuted('rblack');return}const b=CH[Math.floor(Math.random()*CH.length)],s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.5+.7*v;s.connect(g);g.connect(dest(eq,id));s.start(t)}
 function play(kind,id,t,m,dur,v,eq,mute,bend,ring,kv){ /* kv: which held key of a chord on the Keyboard (null = the band, or one key at a time) */  /* bend: undefined = the guitar's own habit, 0 = none, {a:1|2 semitones, pre, wide} = a real string bend */const ac=ctx();if(!ac)return;const gt=WHICH(kind),smp=SM[gt];USED[gt]=Date.now();if(!done[gt]){load(kind);return} // silent until the recordings are in, never a synth stand-in
  const L0=LIB[gt].notes,lo=RHY.has(kind)?L0[0]:gt==='green'?55:52,hi=RHY.has(kind)?L0[L0.length-1]:gt==='green'?84:gt==='emily'?86:83;while(m<lo)m+=12;while(m>hi)m-=12; /* leads stay in the range their melodies were written for */
  const pm=(mute||kind==='rmute')&&(gt==='black'||gt==='green');if(pm&&!ST[gt].length)loadMuted(kind);const usePm=pm&&ST[gt].length;
  let best=null;if(usePm){for(const s of ST[gt])if(!best||Math.abs(s.m-m)<Math.abs(best.m-m)||(s.m===best.m&&Math.random()<.5))best=s}else best=pick(gt,m,kind==='sing'?.1:v);const pool=usePm?ST[gt]:smp;
  if(!Number.isFinite(m)||!best)return;const src=ac.createBufferSource(),g=ac.createGain(),tone=ac.createBiquadFilter();src.buffer=best.b;const cents=(m-best.m)*100-(best.c||0);src.detune.value=cents;t=Math.max(ac.currentTime,t-ON(best.b)/Math.pow(2,cents/1200));
  tone.type='lowpass';tone.frequency.value=kind==='steel'?5200:kind==='slide'?4200:kind==='sing'?SING.hz:kind==='lead'||kind==='elead'||kind==='rblack'||kind==='rmute'||kind==='remily'?7500:kind==='racou'?11000:6000;tone.Q.value=.5;
  if(kind==='rmute'||mute)ring=0; /* a muted guitar never rings */
  const L=Math.max(.12,kind==='rmute'?Math.min(dur,.35):dur),LE=ring?Math.max(L,best.b.duration-.05):(kind==='lead'||kind==='elead')?Math.min(best.b.duration-.05,Math.max(L,L+1.5)):L, /* a lead note rings on through its own decay until the next note stops it (one string at a time, below): no plonk at the written end */lfos=[],amp=Math.min(1.8,(.25+v*.85)*({slide:1.9,steel:2,clean:1.8,lead:eq?1:1.4,sing:SING.amp,rgreen:1.1,rblack:eq==='sc'?1.2:eq?.8:1.35,rmute:eq?.8:1.35,elead:1.25,remily:eq==='sc'?1.2:eq?.8:1.35,rshiny:1.1,racou:1.1}[kind]||1)); /* level-matched to the other leads (measured) */
  if(kind==='slide'){ // bottleneck: slide into the note from below (or from the last note), then a wide, slow vibrato
   const from=t-last.t<.6&&Math.abs(last.m-m)<=7&&last.m!==m?last.m:m-2,gt=Math.min(.12,L*.4);
   src.detune.setValueAtTime(cents+(from-m)*100,t);src.detune.linearRampToValueAtTime(cents,t+gt);
   if(L>.3){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(22,t+Math.min(.45,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+LE+.5);lfos.push(lfo)}
   g.gain.setValueAtTime(amp,t)}
  else if(kind==='steel'){ // pedal steel: volume-pedal swell, some notes bent up by the pedal, gentle vibrato
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.16,L*.5));
   if(Math.random()<.35&&L>.25){src.detune.setValueAtTime(cents-200,t);src.detune.linearRampToValueAtTime(cents,t+Math.min(.28,L*.6))}
   if(L>.35){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+Math.min(.6,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+LE+.5);lfos.push(lfo)}}
  else if(kind==='lead'||kind==='elead'||kind==='sing'){g.gain.setValueAtTime(amp,t); /* electric lead, played like a guitarist: the note as picked (bends only where the melody asks for one), finger vibrato only on long held notes, coming in late and narrow */
   if(L>.6&&!bend){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t+.38);lg.gain.linearRampToValueAtTime(11,t+Math.min(.9,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+LE+.5);lfos.push(lfo)}
   else if(L>.5&&bend?.wide){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5;lg.gain.setValueAtTime(0,t+.3);lg.gain.linearRampToValueAtTime(22,t+Math.min(.8,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+LE+.5);lfos.push(lfo)}
   const lk=kv==null?id:id+'|key'+kv,LL=lastLead[lk];if(LL&&t-LL.t<.07&&t>=LL.t){LL.gs.push(g);LL.ss.push(src);LL.L=Math.max(LL.L,t-LL.t+LE)} /* notes of one strummed chord ring together (Dary Dec 20: a lead guitar in the rhythm slot played minor chords as one note) */
   else{if(LL&&LL.t<t&&LL.t+LL.L>t){LL.gs.forEach(x=>{x.gain.cancelScheduledValues(t);x.gain.setTargetAtTime(0,t,kind==='sing'?.05:.02)});LL.ss.forEach(x=>{try{x.stop(t+.3)}catch(e){}})} /* one string at a time: the new note stops the ringing one, like a real single-note line (no smeared, out-of-tune overlap through the drive) */
    lastLead[lk]={gs:[g],ss:[src],t,L:LE}}}
  else if(RHY.has(kind)){g.gain.setValueAtTime(amp,t);if(mute){tone.frequency.value=pool===smp?1800:3200;}} /* rhythm guitar: a plain picked or strummed string, palm-muted when asked */
  else{g.gain.setValueAtTime(amp,t); // plain picked hollow-body, a little finger vibrato on long notes
   if(L>.5){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.5;lg.gain.setValueAtTime(0,t+.2);lg.gain.linearRampToValueAtTime(12,t+Math.min(.7,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+LE+.5);lfos.push(lfo)}}
  if(bend&&bend.a>0&&(kind==='lead'||kind==='elead')){ /* a guitarist bends now and then, not every note: at most one bend every 1.6 s, a whole step only on long notes */
   if(t-lastBendT<1.6||L<.28)bend=bend.wide?{a:0,wide:1}:0;else{if(bend.a>1&&L<.45)bend={...bend,a:1};lastBendT=t}}
  if(bend&&bend.a>0&&kind!=='slide'&&kind!=='steel'){const dn=bend.a*100,P=src.detune;P.cancelScheduledValues(t); /* a real string bend: picked on the lower fret, pushed up over ~0.15-0.25 s and settling just under pitch; or pre-bent and let down */
   const ru=.12+.05*bend.a; /* the finger pushes the string at an even speed and stops at pitch (no slow gliding tail, which is what made bends sound like a toy synth) */
   if(bend.pre){const rt=t+Math.min(L*.5,.4);P.setValueAtTime(cents+dn,t);P.setValueAtTime(cents+dn,rt);P.linearRampToValueAtTime(cents+dn*.2,rt+ru*.7);P.linearRampToValueAtTime(cents,rt+ru)}
   else{const hold=Math.min(.04,L*.12);P.setValueAtTime(cents-dn,t);P.setValueAtTime(cents-dn,t+hold);P.linearRampToValueAtTime(cents-dn*.22,t+hold+ru*.7);P.linearRampToValueAtTime(cents-4,t+hold+ru)}}
  g.gain.setTargetAtTime(0,t+LE,.09);if(kind==='sing'){const su=ac.createGain(),dl=ac.createDelay(1),dg=ac.createGain(),out=dest(eq,id);sustain(su.gain,best.b,t,LE,Math.pow(2,cents/1200));dl.delayTime.value=SING.echo;dg.gain.value=SING.eg;chain(src,tone,su,g,out);chain(g,dl,dg,out)}
  else chain(src,tone,g,dest(eq,id));src.start(t);src.stop(t+LE+.6);last={m,t};
  const h={off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.09);try{src.stop(t2+.6)}catch(e){}for(const o of lfos)try{o.stop(t2+.6)}catch(e){}}};
  if(ring){const r=RG[ring]||(RG[ring]={v:[],s:[]}),nx=r.s.filter(x=>x>t+.001);let end=t+LE; /* an event that was scheduled before this one but starts later still stops it */
   if(nx.length){const at=Math.max(t+L,Math.min(...nx));if(at<end){h.off(at);end=at}}r.v.push({t,we:t+L,end,h})}
  return h}
 /* Let it ring (Dary 20 Dec): a strummed or picked guitar keeps sounding after the written note, through its natural decay, until the player's next
    stroke on that part stops it, like a real guitarist who only damps the strings by playing the next chord. A note is never made shorter than written;
    palm mutes, stabs, skanks and chucks stay short (the caller decides which notes ring). choke(key,t) = the part plays something at t. */
 const RG={};
 function choke(key,t){const r=RG[key]||(RG[key]={v:[],s:[]}),ac=ctx(),now=ac?ac.currentTime:0;r.s.push(t);if(r.s.length>64)r.s=r.s.filter(x=>x>now-.5);
  for(const v of r.v)if(v.t<t-.001&&v.end>t){const at=Math.max(t,v.we);if(at<v.end){v.h.off(at);v.end=at}}
  r.v=r.v.filter(v=>v.end>now-.1)}
 function damp(t){for(const r of Object.values(RG)){for(const v of r.v)if(v.end>t){const at=Math.max(t,v.we);if(at<v.end){v.h.off(at);v.end=at}}r.v=[];r.s=[]}} /* Stop: ringing notes end where they were written, as before */
 function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])}
 /* memory (src/letgo.js): a guitar is let go whole, and only once all its takes are in */
 const rest={list:()=>Object.keys(full).map(k=>({k:'gl:'+k,used:USED[k]})),free(k){k=k.slice(3);for(const o of [SM,loading,done,full])delete o[k];if(ST[k]){ST[k]=[];delete stl[k]}}};
 return {rest,play,choke,damp,load,loadMuted,kind:WHICH,chuck,ready:k=>!!done[WHICH(k)],stats:()=>Object.fromEntries(Object.entries(SM).map(([k,v])=>[k,{n:v.length,full:!!full[k],mb:+(v.reduce((a,s)=>a+s.b.length*4,0)/1e6).toFixed(1)}]))}}

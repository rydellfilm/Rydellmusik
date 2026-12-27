/* Lead guitar played like a guitarist, from RJS Classic Electric (Pianobook, Risto Sipola; free for music, not to be passed on: the samples
   stay on this computer, built by tools/rjs-lead.mjs into public/local-samples/rjslead + src/local/rjslead.json, both ignored by git).
   Dary 27 Dec: single picked notes sounded "like keys"; the clip built from this pack's REAL recorded hammer-ons/pull-offs, slides and the
   player's own vibrato through a Marshall "börjar likna nåt". This plays it the same way, live:
   - one string at a time per part; a step of 1 or 2 semitones while the string still rings = the recorded legato transition (started where
     the preset starts it, so only the change of note is heard), a 12 ms hand-over, no new pick;
   - now and then a held note is slid into (recorded slide) or bent up from a lower fret (the string pushed up at an even speed);
   - laid back: 4-22 ms behind the beat, never ahead; short notes are sometimes let go a little early;
   - vibrato is the player's own (in the recordings), no LFO; every note keeps its recorded level (no per-note normalizing, no compressor).
   The dry DI goes to the part's amp (the app's amp stage, a Marshall by default for this sound). */
export function initRjsLead({ctx,dest,status,data}){
 const D=data||null,BUF={},LOAD={},LB={};let all=null,full=false,used=0;const cur={},lastBend={};
 const url=f=>`${import.meta.env.BASE_URL}local-samples/rjslead/${f}`;
 let OFF=null;const off=()=>{if(OFF)return OFF;try{OFF=new OfflineAudioContext(1,1,32000)}catch(e){OFF=null}return OFF};
 async function get(s){if(BUF[s.f])return BUF[s.f];if(LOAD[s.f])return LOAD[s.f];const ac=ctx();if(!ac)return null;
  return LOAD[s.f]=(async()=>{for(let k=0;k<3;k++){try{const r=await fetch(url(s.f));if(!r.ok)throw 0;const ab=await r.arrayBuffer();const o=off()||ac;
   const b=await (ac.__gate&&o!==ac?ac.__gate(()=>o.decodeAudioData(ab),{k:'rjs'}):o.decodeAudioData(ab));return BUF[s.f]=b}catch(e){await new Promise(z=>setTimeout(z,1500))}}return null})()}
 const groups=()=>D?[D.normal,D.leg?.['1'],D.leg?.['-1'],D.leg?.['2'],D.leg?.['-2'],D.slide].filter(Boolean):[];
 function load(){used=Date.now();if(all||!D)return all;const ac=ctx();if(!ac)return null;const list=groups().flat(),first=D.normal.filter(s=>s.hv>=44&&s.lv<=85);let n=0;
  status?.('Loading lead guitar 0/'+first.length);
  all=(async()=>{let i=0;await Promise.all([0,1,2].map(async()=>{while(i<first.length){await get(first[i++]);status?.(`Loading lead guitar ${++n}/${first.length}`)}}));status?.('');
   for(const s of list){if(!BUF[s.f]){await get(s);await new Promise(z=>setTimeout(z,20))}}full=true})();return all} // the rest one at a time, never a burst while the music plays
 const ready=()=>!!D&&D.normal.some(s=>BUF[s.f]);
 function find(g,m,vel){if(!g)return null;let c=g.filter(s=>s.lo<=m&&m<=s.hi&&s.lv<=vel&&vel<=s.hv&&BUF[s.f]);if(!c.length)c=g.filter(s=>s.lo<=m&&m<=s.hi&&BUF[s.f]);
  if(!c.length){let b=null;for(const s of g)if(BUF[s.f]&&(!b||Math.abs(s.root-m)<Math.abs(b.root-m)))b=s;c=b&&Math.abs(b.root-m)<=3?[b]:[]}return c[0]||null}
 /* where the pick speaks in a picked recording (to a tenth of its peak, cached): the recordings have silence and pick noise before the note,
    so a picked note started at 0 came in late while a legato step (started at the preset's point) came on time: the first two notes sounded
    "onödigt tajt" (Dary 27 Dec). A picked note now starts 2 ms before its pick, on the beat */
 const ON=b=>{if(b.__on!=null)return b.__on;const d=b.getChannelData(0),sr=b.sampleRate,n=Math.min(d.length,Math.floor(sr*.5));let pk=0;for(let i=0;i<n;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}
  let j=0;while(j<n&&Math.abs(d[j])<pk*.1)j++;return b.__on=Math.max(0,j/sr-.002)};
 function voice(id,s,t,m,vel,off0){const ac=ctx(),b=BUF[s.f];const src=ac.createBufferSource(),g=ac.createGain(),lp=ac.createBiquadFilter(),pk=ac.createBiquadFilter();
  src.buffer=b;src.detune.value=(m-s.root)*100+(s.tune||0);lp.type='lowpass';lp.frequency.value=4500;lp.Q.value=.707;pk.type='peaking';pk.frequency.value=300;pk.gain.value=3;pk.Q.value=.8; /* before the amp: Dary's pick of 27 Dec (clip 1) */
  const amp=Math.pow(10,(s.vol||0)/20)*(D.gain||1)*(.55+.55*vel/127);g.gain.setValueAtTime(amp,t);src.connect(lp);lp.connect(pk);pk.connect(g);g.connect(dest(id));
  src.start(t,Math.min(b.duration-.05,off0?off0/(D.sr||48000):ON(b)));return {src,g,amp}}
 function stop(v,t,ft){if(!v)return;v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value||v.amp,t);v.g.gain.setTargetAtTime(0,t,ft/3);try{v.src.stop(t+ft*4+.05)}catch(e){}}
 /* bend: undefined = the player's own habit, 0 = none, {a:1|2, pre} = the melody asks for a bend */
 /* sus: how long a note keeps sounding (Dary 27 Dec: "den har ju mycket sustain så den borde finnas i varianter med mindre sustain"):
    'long' rings through its own decay, 'mid' is damped soon after the written end and fades a little faster, 'short' is damped at the end and dies like a lightly palm-touched string */
 const SUS={long:{hold:.6,tau:.12,dec:0},mid:{hold:.12,tau:.07,dec:1.6},short:{hold:0,tau:.035,dec:.7}};
 function play(id,t,m,dur,v,bend,sus='long'){const ac=ctx();if(!ac||!D)return null;used=Date.now();if(!ready()){load();return null}
  const vel=Math.max(1,Math.min(127,Math.round(v*127)));
  if(t<ac.currentTime-.15){if(window.__rjsLog)window.__rjsLog.push({id,m,t0:t,now:ac.currentTime,how:'late-skip'});return null} /* a note that is already late (a song starting, the page busy) is left out: never a pile of notes at once */
  const C=cur[id];
  /* Dary 27 Dec "nån dubbelton": notes that start together on one part (a chord, the Lead harmony, an octave layer) are NOT a melody step:
     they ring together as picked notes with the first one, never as a legato transition from one to the other */
  if(C&&(Math.abs(t-C.t0)<.025||(Math.abs(t-C.t0)<.06&&Math.abs(m-C.m)>2))){ /* a grace note 1-2 semitones away 25-60 ms later is a hammer-on, played as legato below */
  if(window.__rjsLog)window.__rjsLog.push({id,m,t0:t,now:ac.currentTime,how:'together'});const s2=find(D.normal,m,vel);if(!s2)return null;const xv=voice(id,s2,C.t,m,vel,0);const U=SUS[sus]||SUS.long;if(U.dec)xv.g.gain.setTargetAtTime(xv.amp*.05,C.t+.08,U.dec);
   xv.g.gain.setTargetAtTime(0,C.end+U.hold,U.tau);try{xv.src.stop(C.end+U.hold+U.tau*8+.1)}catch(e){}C.extra.push(xv);return {off(t2){stop(xv,Math.max(t2,ac.currentTime),.06)}}}
  /* laid back by one steady amount per part that drifts slowly (8-16 ms), not a new random amount per note: random 4-22 ms per note
     squeezed some gaps by almost 20 ms (Dary 27 Dec: "onödigt tajt mellan de första två tonerna") */
  const lb=LB[id]=Math.min(.016,Math.max(.008,(LB[id]??.012)+(Math.random()-.5)*.003));
  const t0=t;t=Math.max(ac.currentTime,t+lb,C?C.t+.03:0);
  const first=!C||t-C.end>.5; /* logged only: clip 3 (liked) opened with a slide, so the first note may slide or bend too */
  const iv=C?m-C.m:99,ringing=C&&t<C.end+.03&&t-C.t<3;let s=null,how='pick',off0=0;
  /* a guitarist slurs quick notes (hammer-on/pull-off) and picks the slower ones: legato only when the step comes within 0.22 s
     (Dary 27 Dec on the listen tune, steps 0.28 s apart all slurred: "onödigt tajt"); measured on the PC: in these recordings the new note
     arrives at the preset's start point (median -2..+6 ms), so the slur itself is on time */
  const quick=C&&t-C.t<=.35; /* clip 3 (liked) slurred steps up to ~0.3 s apart */
  if(ringing&&quick&&Math.abs(iv)>=1&&Math.abs(iv)<=2&&bend!==0&&(t-C.t<=.2||Math.random()<.75)){s=find(D.leg?.[String(iv)],m,vel);if(s){how='leg';off0=s.start||0}}
  if(!s&&dur>.3&&Math.random()<.14&&!bend){s=find(D.slide,m,vel);if(s)how='slide'}
  if(!s)s=find(D.normal,m,vel);if(!s)return null;
  stop(C?.v,t,how==='pick'?.04:.012);for(const x of C?.extra||[])stop(x,t,.04);
  const nv=voice(id,s,t,m,vel,off0);if(how!=='pick'){nv.g.gain.setValueAtTime(0,t);nv.g.gain.linearRampToValueAtTime(nv.amp,t+.006)}
  /* a bend: picked a whole or half step lower and pushed up at an even speed, stopping a hair under pitch */
  let b=bend;if(b===undefined&&how==='pick'&&dur>.4&&Math.random()<.2&&t-(lastBend[id]||-9)>1.6)b={a:Math.random()<.5?2:1};
  if(b&&b.a>0&&how==='pick'&&dur>.22){lastBend[id]=t;const P=nv.src.detune,base=P.value,dn=b.a*100,pre=.03+Math.random()*.04,ru=.13+Math.random()*.07;
   if(b.pre){P.setValueAtTime(base,t);P.setValueAtTime(base,t+Math.min(dur*.5,.4));P.linearRampToValueAtTime(base-dn,t+Math.min(dur*.5,.4)+ru)}
   else{P.setValueAtTime(base-dn,t);P.setValueAtTime(base-dn,t+pre);P.linearRampToValueAtTime(base-5,t+pre+ru)}}
  const len=dur<.3&&Math.random()<.5?dur*(.75+Math.random()*.2):dur,end=t+Math.max(.1,len);
  const h={v:nv,m,t,t0,end,extra:[]};cur[id]=h;if(window.__rjsLog)window.__rjsLog.push({id,m,t0,t,now:ac.currentTime,how,dur,first});
  /* the note rings on until the next note or until the hand damps it (SUS) */
  const U=SUS[sus]||SUS.long;if(U.dec)nv.g.gain.setTargetAtTime(nv.amp*.05,t+.08,U.dec); /* less sustain: the note decays faster on its own (time constant in s) */
  nv.g.gain.setTargetAtTime(0,end+U.hold,U.tau);try{nv.src.stop(end+U.hold+U.tau*8+.1)}catch(e){}
  return {off(t2){stop(nv,Math.max(t2,ac.currentTime),.06);if(cur[id]===h)cur[id]=null}}}
 function damp(id){const ac=ctx();if(!ac)return;for(const k of Object.keys(cur))if(!id||k===id){stop(cur[k]?.v,ac.currentTime,.05);for(const x of cur[k]?.extra||[])stop(x,ac.currentTime,.05);cur[k]=null}}
 const rest={list:()=>full?[{k:'gl:rjs',used}]:[],free(){for(const o of [BUF,LOAD])for(const f in o)delete o[f];all=null;full=false}}; /* memory: src/letgo.js */
 return {rest,play,load,ready,damp,has:()=>!!D,stats:()=>({n:Object.keys(BUF).length,mb:+(Object.values(BUF).reduce((a,b)=>a+b.length*4,0)/1e6).toFixed(1)})}}

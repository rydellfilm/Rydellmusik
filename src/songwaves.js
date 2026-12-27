// The sound waves of a loaded song's instruments on the Timeline (Dary, Dec 27: "låt mig se riktiga ljudvågor för instrumenten").
// The instruments play notes, so there is no recording to look at: a second copy of the app, out of sight, plays the song on an offline clock (public/p16render.js) and the
// highest and lowest point of every 1/400 s are read where each part enters its mixer channel. It works only while nothing plays: Play stops it at once, what it has
// come to is kept, and it goes on from there after Stop. A part is played again only when its notes or its instrument change. Finished waves are kept between visits.
export const HZ=400; /* fine enough to see the swings of a low note when zoomed in (Dary, Dec 27: "mer detaljerad ljudvåg") */
const SR=8000,STEP=.02,nap=t=>new Promise(r=>setTimeout(r,t));
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)|0;b=(b*31+c)|0}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length.toString(36)};

/* kept between visits: one small file per part, the oldest go when there are many */
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-waves',1);r.onupgradeneeded=()=>r.result.createObjectStore('w');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const load=async k=>{try{const d=await db();return await new Promise(r=>{const q=d.transaction('w').objectStore('w').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})}catch(e){return null}};
const keep=async(k,u)=>{try{const s=(await db()).transaction('w','readwrite').objectStore('w');s.put({t:Date.now(),u},k);const c=s.count();c.onsuccess=()=>{if(c.result>200)s.clear()}}catch(e){}};

/* H: {song(), state(), len() (seconds, as written), kit(p) (what else its sound hangs on), idle(), changed(), say(text)} */
export function songWaves(H){const W=new Map();let job=null,timer=0; /* W: part -> {sig,u (0-255, up and down per 1/HZ s),done (seconds)} */
 const sigOf=p=>{const s=H.song();return hash(JSON.stringify([HZ,2,p.notes.map(n=>[n.t,n.d,n.m,n.v]),p.slot,p.snd,p.inst,p.timbre,p.patch,p.patchKind,p.cc,p.band,p.early,s.bpm,s.tune,H.kit(p)]))};
 async function look(){const s=H.song();if(!s)return [];const need=[];
  for(const p of s.parts){if(p.slot==='off'||p.hush||!p.notes.length||!p.tid)continue;const sig=sigOf(p);let w=W.get(p);if(w?.sig!==sig){const k=await load(sig);if(H.song()!==s)return [];w={sig,u:k?.u||new Uint8Array(2*Math.ceil((H.len()+1)*HZ)),done:k?Infinity:0};W.set(p,w);if(k)H.changed()}if(w.done<H.len())need.push(p)}
  return need}
 function want(ms=1200){clearTimeout(timer);timer=setTimeout(go,ms)}
 async function go(){if(job||!H.idle())return;const me=job={stop:false};try{const need=await look();if(need.length&&!me.stop&&H.idle())await run(me,need)}catch(e){if(!me.stop){console.warn('Sound waves',e);me.bad=true;H.say('The sound waves could not be drawn: '+(e?.message||e))}}
  me.end?.();const again=!me.stop&&!me.bad;if(job===me)job=null;if(again&&me.f){H.say('');want(300)}}
 function stop(){clearTimeout(timer);if(!job)return;job.stop=true;job.end?.();job=null;H.say('')}
 async function run(me,need){me.live=new Set();
  /* the parts that have come equally far are played together */
  const from=Math.min(...need.map(p=>W.get(p).done)),now=need.filter(p=>W.get(p).done<from+.5),byTid=new Map(now.map(p=>[p.tid,p])),len=H.len(),start=Math.max(0,from-.5); /* half a second early: notes that already sound */
  const src=JSON.parse(JSON.stringify(window.__songFile.get())),state=H.state();src.rate='100';src.band=null;if(src.song.tl)src.song.tl.on=false;delete src.song.arr;src.song.parts.forEach(p=>{if(byTid.has(p.tid))p.own=true;else p.hush=true});
  state.tfeel={};state.tmv={};state.turns='';
  const id='w'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);(window.__p16rcfg||(window.__p16rcfg={}))[id]={sr:SR,sec:len-start+.6,ch:1};
  const f=me.f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;left:-10000px;top:0;width:1280px;height:900px;border:0;visibility:hidden;pointer-events:none';
  me.end=()=>{me.end=null;try{f.remove()}catch(e){}delete window.__p16rcfg[id]};
  H.say('Drawing the sound waves: loading the instruments…');
  await new Promise((ok,no)=>{f.onload=ok;f.onerror=()=>no(new Error('the player could not start'));f.src=import.meta.env.BASE_URL+'?p16render='+id;document.body.append(f)});
  const w=f.contentWindow,t0=Date.now(),late=(s,t)=>{if(me.stop)throw new Error('stopped');if(Date.now()-t0>s*1000)throw new Error(t)};
  while(!(w.__p16&&w.__p16renderGo&&w.__songFile&&w.__songTl&&w.__mixer)){late(60,'the player could not start');await nap(150)}
  w.__p16.openState(state);w.__p16.init();w.__songFile.set(src);w.__songFile.load();
  let ok=0;const t1=Date.now();while(ok<4&&Date.now()-t1<40000){late(120,'the instruments did not load');await nap(150);ok=w.__songFile.waits()?0:ok+1}
  const all=ok>=4; /* some recordings can be missing (no network): the rest is drawn, and tried again the next time the app is opened */
  const taps=[];await w.__p16renderGo(()=>{const seen=new Set(),ac=w.__p16.ctx();w.__p16.deaf(); /* only the parts themselves are worked out: no reverb, no mixer */
    for(const t of w.__songTl.taps()){const p=byTid.get(t.tid);if(!p)continue;if(seen.has(t.ch)){t.mute();continue} /* shares its player with another part: it gets a turn of its own */seen.add(t.ch);
     const a=ac.createAnalyser(),z=ac.createGain();a.fftSize=512;z.gain.value=0;t.node.connect(a);a.connect(z);z.connect(ac.destination);const x=W.get(p);taps.push({a,w:x,sig:x.sig,was:x.done});me.live.add(x)}
    /* the offline clock stops only at whole blocks of 128 samples, so what is new since the last look is counted, not taken for granted */
    const F=512,B=new Float32Array(F),lev=m=>m>1e-4?Math.max(1,Math.min(255,Math.round((20*Math.log10(m)+72)/84*255))):0;let shown=0,next=-1;
    w.setInterval(()=>{const at=w.__songFile.at(),end=Math.floor(at*HZ+1e-6),a=Math.max(0,next<0||next>end?end-Math.floor(F/SR*HZ)+1:next,Math.ceil((at-F/SR)*HZ));if(end<=a)return;next=end;
     for(const x of taps){x.a.getFloatTimeDomainData(B);for(let i=a;i<end;i++){let m=0,l=0;for(let q=Math.max(0,Math.round(F-(at-i/HZ)*SR)),z=Math.min(F,Math.round(F-(at-(i+1)/HZ)*SR));q<z;q++){const v=B[q];if(v>m)m=v;else if(v<l)l=v}if(2*i+1<x.w.u.length&&at>=x.was){x.w.u[2*i]=lev(m);x.w.u[2*i+1]=lev(-l)}}}
     me.at=at;if(at-shown>4){shown=at;H.changed();H.say(`Drawing the sound waves… ${Math.round(at/len*100)} %`)}},STEP*1000);
    w.__songFile.play(start)},STEP,()=>{if(me.stop)throw new Error('stopped')});
  if(me.stop)return;for(const x of taps){x.w.done=Infinity;x.w.none=!x.w.u.some(Boolean);if(all&&!x.w.none)keep(x.sig,x.w.u)}H.changed()}
 return {want,stop(){const me=job;if(me?.at)for(const x of me.live)if(x.done<me.at)x.done=Math.max(x.done,me.at-.1); /* goes on from here later */stop()},busy:()=>!!job,
  /* what there is of a part's wave: level 0..1 against its own loudest moment */
  of(p){const w=W.get(p);if(!w)return null;return {u:w.u,none:!!w.none,done:w.done===Infinity?Infinity:Math.max(w.done,job?.live?.has(w)?(job.at||0)-.1:0)}}}}
export const amp=v=>v?10**((v/255*84-72)/20):0;

// Slide, steel and hollow-body lead guitar from real recordings:
// Karoryfer "Black And Green Guitars" (CC0), the green hollow-body, plucked notes, two takes each.
// The note names in the file names sit an octave above the sounding pitch (measured: twang_g4 sounds G3).
// The black solid-body from the same set is the electric lead guitar: run through pickup voicings and the amp models.
const ROOT='https://raw.githubusercontent.com/sfzinstruments/karoryfer.black-and-green-guitars/main/Samples/';
const GTR={green:['g4','a4','bb4','b4','c5','db5','d5','e5','f5','g5','a5','bb5','b5','c6','db6','d6','e6','f6','g6'],
 black:['e4','gb4','ab4','bb4','c5','d5','e5','gb5','ab5','bb5','c6','d6','e6','gb6','ab6','bb6','b6']};
const WHICH=k=>k==='lead'||k==='rblack'?'black':'green';
const PC={c:0,db:1,d:2,eb:3,e:4,f:5,gb:6,g:7,ab:8,a:9,bb:10,b:11};
const midiOf=l=>{const m=l.match(/^([a-g]b?)(\d)$/);return 12*(+m[2]+1)+PC[m[1]]-12};
export function initGlide({ctx,dest,status}){
 const SM={green:[],black:[]},loading={},done={};let last={m:0,t:-9},rr=0;
 function load(kind='slide'){const gt=WHICH(kind);if(loading[gt])return loading[gt];const ac=ctx();if(!ac)return null;const smp=SM[gt],LABELS=GTR[gt],BASE=`${ROOT}${gt}/ord/`;let n=0;const tot=LABELS.length*2;status(`Loading guitar 0/${tot}`);
  loading[gt]=Promise.all(LABELS.flatMap(l=>[1,2].map(async r=>{let b=null;for(let k=0;k<3&&!b;k++){try{const res=await fetch(`${BASE}twang_${l}_mf_rr${r}.wav`);if(!res.ok)throw 0;b=await ac.decodeAudioData(await res.arrayBuffer())}catch(e){await new Promise(z=>setTimeout(z,1500))}}
   if(b){let pk=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}}
    if(pk>0)for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c),s=.5/pk;for(let i=0;i<d.length;i++)d[i]*=s} // every note at the same peak level
    smp.push({m:midiOf(l),r,b})}
   n++;status(`Loading guitar ${n}/${tot}`)}))).then(()=>{done[gt]=smp.length>0;status(done[gt]?'':'Guitar could not load, retrying');if(!done[gt])setTimeout(()=>{loading[gt]=null},4000)});
  return loading[gt]}
 const ST={green:[],black:[]},stl={};const CH=[];let chl=null;
 const STL=['e3','f3','gb3','g3','ab3','a3','bb3','b3','c4','db4','d4','eb4','e4','f4','gb4','g4','ab4','a4','bb4','b4','c5','db5','d5','eb5','e5','f5','gb5','g5','ab5','a5','bb5','b5','c6'];
 async function fetchBuf(u){const ac=ctx();for(let k=0;k<3;k++){try{const r=await fetch(u);if(!r.ok)throw 0;return await ac.decodeAudioData(await r.arrayBuffer())}catch(e){await new Promise(z=>setTimeout(z,1200))}}return null}
 function loadMuted(kind){const gt=WHICH(kind);if(!ctx())return; /* palm-muted notes: the guitar's own staccato recordings (strings damped right after the pick) */
  if(!stl[gt])stl[gt]=Promise.all(STL.flatMap(l=>[1,2].map(async r=>{const b=await fetchBuf(`${ROOT}${gt}/stac/staccato_${l}_rr${r}.wav`);if(b)ST[gt].push({m:midiOf(l),r,b})})));
  if(!chl)chl=Promise.all([1,2,3,4].flatMap(k=>[1,2,3].map(async r=>{const b=await fetchBuf(`https://raw.githubusercontent.com/sfzinstruments/karoryfer.shinyguitar/master/Samples/electric/mute_strings${k}_rr${r}_2.wav`);if(b)CH.push(b)})))} /* dead strums: Karoryfer Shiny Guitar (CC0), all strings muted by the fretting hand */
 function chuck(id,t,v,eq){const ac=ctx();if(!ac||!CH.length){loadMuted('rblack');return}const b=CH[Math.floor(Math.random()*CH.length)],s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.5+.7*v;s.connect(g);g.connect(dest(eq,id));s.start(t)}
 function play(kind,id,t,m,dur,v,eq,mute,bend){ /* bend: undefined = the guitar's own habit, 0 = none, {a:1|2 semitones, pre, wide} = a real string bend */const ac=ctx();if(!ac)return;const gt=WHICH(kind),smp=SM[gt];if(!done[gt]){load(kind);return} // silent until the recordings are in, never a synth stand-in
  const lo=gt==='black'?52:55,hi=gt==='black'?83:84;while(m<lo)m+=12;while(m>hi)m-=12;rr^=1;
  const pm=mute&&(kind==='rgreen'||kind==='rblack');if(pm&&!ST[gt].length)loadMuted(kind);const pool=pm&&ST[gt].length?ST[gt]:smp;
  let best=null;for(const s of pool)if(!best||Math.abs(s.m-m)<Math.abs(best.m-m)||(s.m===best.m&&s.r===rr+1))best=s;
  const src=ac.createBufferSource(),g=ac.createGain(),tone=ac.createBiquadFilter();src.buffer=best.b;const cents=(m-best.m)*100;src.detune.value=cents;
  tone.type='lowpass';tone.frequency.value=kind==='steel'?5200:kind==='slide'?4200:kind==='lead'||kind==='rblack'?7500:6000;tone.Q.value=.5;
  const L=Math.max(.12,dur),amp=Math.min(1.8,(.25+v*.85)*({slide:1.9,steel:2,clean:1.8,lead:eq?1:1.4,rgreen:1.1,rblack:eq==='sc'?1.2:eq?.8:1.35}[kind]||1)); /* level-matched to the other leads (measured) */
  if(kind==='slide'){ // bottleneck: slide into the note from below (or from the last note), then a wide, slow vibrato
   const from=t-last.t<.6&&Math.abs(last.m-m)<=7&&last.m!==m?last.m:m-2,gt=Math.min(.12,L*.4);
   src.detune.setValueAtTime(cents+(from-m)*100,t);src.detune.linearRampToValueAtTime(cents,t+gt);
   if(L>.3){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(22,t+Math.min(.45,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}
   g.gain.setValueAtTime(amp,t)}
  else if(kind==='steel'){ // pedal steel: volume-pedal swell, some notes bent up by the pedal, gentle vibrato
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.16,L*.5));
   if(Math.random()<.35&&L>.25){src.detune.setValueAtTime(cents-200,t);src.detune.linearRampToValueAtTime(cents,t+Math.min(.28,L*.6))}
   if(L>.35){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+Math.min(.6,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}}
  else if(kind==='lead'){g.gain.setValueAtTime(amp,t); // electric lead: some notes bent up into pitch, finger vibrato on held notes
   if(bend===undefined&&L>.3&&Math.random()<.22){src.detune.setValueAtTime(cents-(Math.random()<.5?100:200),t);src.detune.linearRampToValueAtTime(cents,t+.14)}
   if(L>.35){const lfo=ac.createOscillator(),lg=ac.createGain(),wd=bend?.wide;lfo.frequency.value=wd?5.2:5.8;lg.gain.setValueAtTime(0,t+(wd?.28:.18));lg.gain.linearRampToValueAtTime(wd?36:20,t+Math.min(.7,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}}
  else if(kind==='rgreen'||kind==='rblack'){g.gain.setValueAtTime(amp,t);if(mute){tone.frequency.value=pool===smp?1800:3200;}} /* rhythm guitar: a plain picked or strummed string, palm-muted when asked */
  else{g.gain.setValueAtTime(amp,t); // plain picked hollow-body, a little finger vibrato on long notes
   if(L>.5){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.5;lg.gain.setValueAtTime(0,t+.2);lg.gain.linearRampToValueAtTime(12,t+Math.min(.7,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}}
  if(bend&&bend.a>0&&kind!=='slide'&&kind!=='steel'){const dn=bend.a*100,P=src.detune;P.cancelScheduledValues(t); /* a real string bend: picked on the lower fret, pushed up over ~0.15-0.25 s and settling just under pitch; or pre-bent and let down */
   if(bend.pre){const rt=t+Math.min(L*.5,.4);P.setValueAtTime(cents+dn,t);P.setValueAtTime(cents+dn,rt);P.setTargetAtTime(cents,rt,.07)}
   else{const hold=Math.min(.05,L*.15);P.setValueAtTime(cents-dn,t);P.setValueAtTime(cents-dn,t+hold);P.setTargetAtTime(cents-5,t+hold,.05+.02*bend.a)}}
  g.gain.setTargetAtTime(0,t+L,.09);chain(src,tone,g,dest(eq,id));src.start(t);src.stop(t+L+.6);last={m,t};return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.09);try{src.stop(t2+.6)}catch(e){}}}}
 function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])}
 return {play,load,loadMuted,chuck,ready:k=>!!done[WHICH(k)]}}

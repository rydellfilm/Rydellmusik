// Slide, steel and hollow-body lead guitar from real recordings:
// Karoryfer "Black And Green Guitars" (CC0), the green hollow-body, plucked notes, two takes each.
// The note names in the file names sit an octave above the sounding pitch (measured: twang_g4 sounds G3).
const BASE='https://raw.githubusercontent.com/sfzinstruments/karoryfer.black-and-green-guitars/main/Samples/green/ord/';
const LABELS=['g4','a4','bb4','b4','c5','db5','d5','e5','f5','g5','a5','bb5','b5','c6','db6','d6','e6','f6','g6'];
const PC={c:0,db:1,d:2,eb:3,e:4,f:5,gb:6,g:7,ab:8,a:9,bb:10,b:11};
const midiOf=l=>{const m=l.match(/^([a-g]b?)(\d)$/);return 12*(+m[2]+1)+PC[m[1]]-12};
export function initGlide({ctx,dest,status}){
 const smp=[];let loading=null,done=false,last={m:0,t:-9},rr=0;
 function load(){if(loading)return loading;const ac=ctx();if(!ac)return null;let n=0;const tot=LABELS.length*2;status(`Loading guitar 0/${tot}`);
  loading=Promise.all(LABELS.flatMap(l=>[1,2].map(async r=>{let b=null;for(let k=0;k<3&&!b;k++){try{const res=await fetch(`${BASE}twang_${l}_mf_rr${r}.wav`);if(!res.ok)throw 0;b=await ac.decodeAudioData(await res.arrayBuffer())}catch(e){await new Promise(z=>setTimeout(z,1500))}}
   if(b){let pk=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}}
    if(pk>0)for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c),s=.5/pk;for(let i=0;i<d.length;i++)d[i]*=s} // every note at the same peak level
    smp.push({m:midiOf(l),r,b})}
   n++;status(`Loading guitar ${n}/${tot}`)}))).then(()=>{done=smp.length>0;status(done?'':'Guitar could not load, retrying');if(!done)setTimeout(()=>{loading=null},4000)});
  return loading}
 function play(kind,id,t,m,dur,v){const ac=ctx();if(!ac)return;if(!done){load();return} // silent until the recordings are in, never a synth stand-in
  while(m<55)m+=12;while(m>84)m-=12;rr^=1;
  let best=null;for(const s of smp)if(!best||Math.abs(s.m-m)<Math.abs(best.m-m)||(s.m===best.m&&s.r===rr+1))best=s;
  const src=ac.createBufferSource(),g=ac.createGain(),tone=ac.createBiquadFilter();src.buffer=best.b;const cents=(m-best.m)*100;src.detune.value=cents;
  tone.type='lowpass';tone.frequency.value=kind==='steel'?5200:kind==='slide'?4200:6000;tone.Q.value=.5;
  const L=Math.max(.12,dur),amp=Math.min(1,.25+v*.85);
  if(kind==='slide'){ // bottleneck: slide into the note from below (or from the last note), then a wide, slow vibrato
   const from=t-last.t<.6&&Math.abs(last.m-m)<=7&&last.m!==m?last.m:m-2,gt=Math.min(.12,L*.4);
   src.detune.setValueAtTime(cents+(from-m)*100,t);src.detune.linearRampToValueAtTime(cents,t+gt);
   if(L>.3){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(22,t+Math.min(.45,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}
   g.gain.setValueAtTime(amp,t)}
  else if(kind==='steel'){ // pedal steel: volume-pedal swell, some notes bent up by the pedal, gentle vibrato
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.16,L*.5));
   if(Math.random()<.35&&L>.25){src.detune.setValueAtTime(cents-200,t);src.detune.linearRampToValueAtTime(cents,t+Math.min(.28,L*.6))}
   if(L>.35){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+Math.min(.6,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}}
  else{g.gain.setValueAtTime(amp,t); // plain picked hollow-body, a little finger vibrato on long notes
   if(L>.5){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.5;lg.gain.setValueAtTime(0,t+.2);lg.gain.linearRampToValueAtTime(12,t+Math.min(.7,L));chain(lfo,lg,src.detune);lfo.start(t);lfo.stop(t+L+.5)}}
  g.gain.setTargetAtTime(0,t+L,.09);chain(src,tone,g,dest());src.start(t);src.stop(t+L+.6);last={m,t}}
 function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])}
 return {play,load,ready:()=>done}}

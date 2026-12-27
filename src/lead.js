// Expressive lead player for the recorded wind, brass and string leads (VCSL and VSCO 2 CE, both CC0).
// A real player doesn't trigger samples like a keyboard: notes are slurred into each other, horns scoop
// into the pitch, soft notes are darker than loud ones, and notes die away instead of stopping.
// So the Lead slot plays these recordings through its own monophonic voice with legato, scoops,
// breath attacks, velocity-dependent tone and natural releases.
const VCSL_HOSTS=['https://smpldsnds.github.io/sgossner-vcsl/','https://raw.githubusercontent.com/smpldsnds/sgossner-vcsl/main/'];
const VSCO_BASE='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/';
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
const EXT=(()=>{try{return new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'m4a'}catch(e){return 'm4a'}})(); // Safari/iPhone can't decode ogg

// how each instrument is played: attack, release, scoop into the note (cents), slur glide, extra vibrato, top end
export const STYLE=name=>
 /bagpipe/i.test(name)?{att:.006,rel:.06,scoop:0,glide:0,vib:0,top:16000,xf:.012,flat:true}: /* pipes: no tonguing, no dynamics, notes change instantly */
 /Harmonica/.test(name)?{att:.012,rel:.12,scoop:0,glide:.35,vib:0,top:7000,bendable:true}:
 /sax/i.test(name)?{att:.028,rel:.16,scoop:45,glide:.5,vib:/straight/.test(name)?14:0,top:7500}:
 /Harmon mute/.test(name)?{att:.02,rel:.12,scoop:20,glide:.35,vib:0,top:8000}: /* muted trumpet (sordin): a softer scoop, the mute already darkens it */
 /Trumpet/.test(name)?{att:.018,rel:.13,scoop:30,glide:.4,vib:0,top:9000}:
 /Trombone/.test(name)?{att:.04,rel:.16,scoop:35,glide:.9,vib:0,top:6000}:
 /horn/i.test(name)?{att:.06,rel:.22,scoop:15,glide:.5,vib:0,top:5000}:
 /Flute|Recorder|Ocarina/.test(name)?{att:.045,rel:.14,scoop:10,glide:.35,vib:0,top:9000,breath:true}:
 /Clarinet|Oboe/.test(name)?{att:.035,rel:.12,scoop:8,glide:.35,vib:0,top:8000}:
 /section|Viola|Cello|Contrabass/.test(name)?{att:.035,rel:.32,scoop:0,glide:0,vib:0,top:14000,xf:.05,det:true}: /* a string section: no pitch scoops or portamento (that sounded like a synth), a bowed swell and a long natural release */
 /Violin/.test(name)?{att:.035,rel:.3,scoop:0,glide:0,vib:0,top:12000,xf:.05,det:true}:
 /Tuba/.test(name)?{att:.06,rel:.2,scoop:6,glide:.5,vib:0,top:3000}:
 {att:.03,rel:.15,scoop:0,glide:.4,vib:0,top:8000};

const GAIN={'Trumpet':1.4,'Trumpet (Harmon mute)':1.8,'Trumpet (straight mute)':1.55,'Trombone':1.6,'Flute':1.3,'Violin':1.3,'Violins (section)':1.3,'French horn':1.4,'Clarinet':.8,'Violas (section)':1.6,'Cellos (section)':1.5,'Contrabass (arco)':1.6,'Tuba':1.3}; // level match measured offline
import STAC from './vstac.json';import {loud,evenOut} from './levels.js'; // VSCO 2 CE staccato recordings, 3 dynamics with round robins: short notes are played as real short notes
export function initLead({ctx,dest,status,own=n=>'ld:'+n}){ /* own: whose recording it is, for the order they are unpacked in (src/decodeline.js) */
 const LIB={},CUR={};
 /* where a recording has swelled to half its sustained level: bowed section samples fade in slowly, which sounds backwards on short notes */
 const swell=b=>{const d=b.getChannelData(0),sr=b.sampleRate,w=Math.floor(sr*.02),fr=[];for(let i=0;i+w<d.length&&i<sr*2.5;i+=w){let e=0;for(let j=i;j<i+w;j+=4)e+=d[j]*d[j];fr.push(Math.sqrt(e/(w/4)))}const sus=[...fr.slice(20,80)].sort((a,b)=>a-b)[Math.floor(Math.min(60,fr.length-20)/2)]||0;const k=fr.findIndex(f=>f>=sus*.5);return k>0?Math.max(0,k*.02-.03):0};
 async function fetchBuf(urls,name,later){for(let k=0;k<3;k++)for(const u of urls){try{const r=await fetch(u);if(!r.ok)continue;const ac=ctx(),ab=await r.arrayBuffer(),k=name&&own(name);return await (ac.__dec?ac.__dec(ab,k?{k,later}:undefined):ac.decodeAudioData(ab))}catch(e){}}await new Promise(z=>setTimeout(z,1200));return null}
 async function regionsVcsl(path){let txt=null;for(const h of VCSL_HOSTS){try{const r=await fetch(h+enc(path)+'.sfz');if(r.ok){txt=await r.text();break}}catch(e){}}
  if(!txt)return null;const base=path.slice(0,path.lastIndexOf('/')+1),regs=[];
  txt.split('<region>').slice(1).forEach(b=>{const g=k=>{const m=b.match(new RegExp('^'+k+'=(.*)$','m'));return m?m[1].trim():null};const sm=g('sample');if(!sm)return;
   const key=+g('pitch_keycenter');regs.push({key,lo:+(g('lokey')??key),hi:+(g('hikey')??key),tune:+(g('tune')||0),urls:VCSL_HOSTS.map(h=>h+enc(base+sm.replace(/\.wav$/i,''))+'.'+EXT)})});
  return regs}
 function regionsVsco(v){const ks=Object.keys(v.s).map(Number).sort((a,b)=>a-b);
  return ks.map((k,i)=>({key:k,lo:i?Math.floor((ks[i-1]+k)/2)+1:0,hi:i<ks.length-1?Math.floor((k+ks[i+1])/2):127,tune:0,urls:[VSCO_BASE+enc(v.dir+'/'+v.s[k])],purl:v.p?.[k]?VSCO_BASE+enc(v.dir+'/'+v.p[k]):null}))}
 /* Highland bagpipes: real recordings (Harmonic Frontier Audio, Highland Bagpipes preview, CC BY-NC 4.0, performed by Blake Pullen), streamed from Hugging Face.
    The scale with drones is cut into its nine notes here; each note is a loop with a crossfaded seam so it can be held for as long as the tune wants.
    Times and pitches were measured offline (pitch tracker): the chanter's low A sounds at Bb4 +55 cents, like a modern pipe chanter. key = the concert note, tune = +55 for all,
    so the pipe's own intonation (flat high G, sharp-ish B) is kept. A drone bed (the drones under a held low A, low-passed so only the bass and tenor drones remain) plays under the tune. */
 const HFA='https://huggingface.co/datasets/Harmonic-Frontier-Audio/Bagpipes_Scottish_Highland_Bagpipes_Preview/resolve/main/Audio/';
 const CHANTER=[[68,1.56,2.12,30],[70,0.25,1.35,59],[72,3.08,3.62,61],[74,3.82,4.38,44],[75,4.58,5.16,56],[77,5.36,5.90,64],[79,6.10,6.64,51],[80,6.84,7.42,43],[82,7.62,8.20,64]]; /* the same chanter without drones (NoDrones take), with each note's measured offset from concert pitch, so it plays in tune with a band */
 const PIPE_NOTES=[[68,1.72,2.30],[70,0.25,1.50],[72,3.26,3.82],[74,6.24,6.76],[75,9.06,9.58],[77,11.90,12.42],[79,16.84,17.36],[80,19.58,20.10],[82,26.34,26.86]];
 function loopBuf(ac,b,a,e,xf=.08){const sr=b.sampleRate,d=b.getChannelData(0),s0=Math.floor(a*sr),n=Math.floor((e-a)*sr),X=Math.floor(xf*sr),L=n-X,o=ac.createBuffer(1,L,sr),y=o.getChannelData(0);
  for(let i=0;i<L;i++)y[i]=d[s0+i];for(let i=0;i<X;i++){const w=i/X;y[i]=d[s0+i]*w+d[s0+L+i]*(1-w)}return o} /* the end of the slice fades into its start: a seamless loop */
 async function loadPipes(L,name){status(name,'Loading '+name+' (real pipes, about 20 MB)');const ac=ctx();
  const sc=await fetchBuf([HFA+'HFA_HighlandBagpipes_Scale_NoGracenotes_Chanter.wav'],name),la=await fetchBuf([HFA+'HFA_HighlandBagpipes_Sustain_LowA_Chanter.wav'],name);if(!sc)return false;
  const rms=b=>{const d=b.getChannelData(0);let e=0;for(let i=0;i<d.length;i+=3)e+=d[i]*d[i];return Math.sqrt(e/(d.length/3))||1};
  L.regs=PIPE_NOTES.map(([key,a,e],i,arr)=>{const buf=loopBuf(ac,sc,a,e);return {key,lo:i?Math.floor((arr[i-1][0]+key)/2)+1:0,hi:i<arr.length-1?Math.floor((key+arr[i+1][0])/2):127,tune:55,buf,loop:true,norm:.12/rms(buf)*(key>=80?.9:1)}}); /* the chanter is nearly as loud on every note: level them, high G and A a touch softer as on real pipes */
  const hg=L.regs.find(r=>r.key===80);L.grace=hg; /* G gracenote: a flick of high G */
  const cn=await fetchBuf([HFA+'HFA_HighlandBagpipes_Scale_NoGracenotes_NoDrones_Chanter.wav'],name);if(cn){L.et=CHANTER.map(([key,a,e,tune],i,arr)=>{const buf=loopBuf(ac,cn,a,e);return {key,lo:i?Math.floor((arr[i-1][0]+key)/2)+1:0,hi:i<arr.length-1?Math.floor((key+arr[i+1][0])/2):127,tune,buf,loop:true,norm:.12/rms(buf)*(key>=80?.9:1)}});L.etGrace=L.et.find(r=>r.key===80)}
  if(la){const lp=new OfflineAudioContext(1,Math.floor(6*la.sampleRate),la.sampleRate),src=lp.createBufferSource(),f1=lp.createBiquadFilter(),f2=lp.createBiquadFilter();src.buffer=la;f1.type=f2.type='lowpass';f1.frequency.value=f2.frequency.value=380;src.connect(f1);f1.connect(f2);f2.connect(lp.destination);src.start(0,1);
   const db=await lp.startRendering();L.drone=loopBuf(ac,db,.2,5.8,.4);L.droneNorm=.08/rms(L.drone)}
  L.pipes=true;return true}
 const DR={};function drone(L,t,end,dest,det=-55){const ac=ctx();let d=DR.cur;if(!L.drone)return; /* the drones sound under the whole tune and die away a moment after the last note */
  if(!d||d.end<t-.2){if(d){try{d.src.stop(t)}catch(e){}}const src=ac.createBufferSource(),g=ac.createGain();src.buffer=L.drone;src.loop=true;src.detune.value=det;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(L.droneNorm,t+.08);src.connect(g);g.connect(dest);src.start(t,Math.random()*3);d=DR.cur={src,g,end}}
  if(d.det!==det){d.src.detune.setValueAtTime(det,t)}d.det=det;d.end=Math.max(d.end,end);d.g.gain.cancelScheduledValues(t);d.g.gain.setValueAtTime(L.droneNorm,t);d.g.gain.setTargetAtTime(0,d.end+.15,.12);clearTimeout(d.tm);d.tm=setTimeout(()=>{if(DR.cur===d&&ac.currentTime>d.end+1){try{d.src.stop()}catch(e){}DR.cur=null}},Math.max(0,(d.end-ac.currentTime+2)*1000))}
 function load(name,c,vsco){if(LIB[name]){LIB[name].used=Date.now();return LIB[name]}const L=LIB[name]={ready:false,regs:[],used:Date.now()};
  if(c.pipes){(async()=>{let ok=false;try{ok=await loadPipes(L,name)}catch(e){}L.ready=ok;status(name,ok?'':name+' could not load, retrying');if(!ok)setTimeout(()=>{delete LIB[name]},4000)})();return L}
  (async()=>{status(name,'Loading '+name);const regs=c.vcsl?await regionsVcsl(c.vcsl):regionsVsco(vsco[c.vsco]);if(!regs){status(name,name+' could not load, retrying');setTimeout(()=>{delete LIB[name]},4000);return}
   let n=0;await Promise.all(regs.map(async r=>{const b=await fetchBuf(r.urls,name);if(b){let pk=0;for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>pk)pk=a}}r.buf=b;r.norm=pk>0?.5/pk:1;r.skip=swell(b);if(r.purl){const pb=await fetchBuf([r.purl],name,1);if(pb){r.pbuf=pb;r.pskip=swell(pb)}}}n++; /* a soft-bowed / soft-blown recording too, kept at its natural level relative to the loud one */status(name,`Loading ${name} ${n}/${regs.length}`)}));
   L.regs=regs.filter(r=>r.buf);{const cor=evenOut(L.regs.map(r=>({key:r.key,db:loud(r.buf)+20*Math.log10(r.norm)})));L.regs.forEach((r,i)=>{r.norm*=10**(cor[i]/20)})} /* no note steps out of the line (23 Dec: up to 20 dB between neighbours where the library only has a soft take) */
   L.ready=L.regs.length>0;
   if(L.ready&&c.vsco&&STAC[c.vsco]){const st=STAC[c.vsco];L.stac=[];await Promise.all(Object.entries(st.s).map(async([k,lay])=>{const R={key:+k,lay:{}};for(const [v,fs] of Object.entries(lay)){R.lay[v]=(await Promise.all(fs.map(f=>fetchBuf([VSCO_BASE+enc(st.dir+'/'+f)],name,1)))).filter(Boolean).map(b=>{let pk=0;const d=b.getChannelData(0);for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>pk)pk=a}return {b,norm:pk>0?.5/pk:1}})}L.stac.push(R)}));const vs=new Set(L.stac.flatMap(R=>Object.keys(R.lay)));vs.forEach(v=>{const H=L.stac.filter(R=>R.lay[v]?.length),cor=evenOut(H.map(R=>({key:R.key,db:R.lay[v].reduce((a,x)=>a+loud(x.b)+20*Math.log10(x.norm),0)/R.lay[v].length})));H.forEach((R,i)=>R.lay[v].forEach(x=>{x.norm*=10**(cor[i]/20)}))})} /* the short notes too, per strength */status(name,L.ready?'':name+' could not load, retrying');if(!L.ready)setTimeout(()=>{delete LIB[name]},4000)})();
  return L}
 /* a wind or brass player can only sound one note: a note that is still ringing on the same voice stops quickly where the next one begins (Dary, Dec 20: the sax sounded like several saxes at once) */
 function mono(cur,t,name){if(!cur||cur.name!==name||t<cur.t||t>=cur.end+.6)return;const G=cur.g.gain;if(G.cancelAndHoldAtTime)G.cancelAndHoldAtTime(t);else{G.cancelScheduledValues(t);G.setValueAtTime(cur.lvl*(t<=cur.end?1:.3),t)}G.linearRampToValueAtTime(0,t+.03);try{cur.src.stop(t+.05)}catch(e){}cur.end=Math.min(cur.end,t)}
 function region(L,m){let best=null;for(const r of L.regs){if(m>=r.lo&&m<=r.hi)return r;if(!best||Math.abs(r.key-m)<Math.abs(best.key-m))best=r}return best}
 // returns false while loading (the caller stays silent: never a synth stand-in)
 function play(name,c,vsco,t,m,dur,v,o={}){const ac=ctx();const vk=o.voice??0;let cur=CUR[vk]; /* one monophonic player per harmony part */const L=load(name,c,vsco);if(!L.ready)return false;
  if(L.pipes&&m<64&&m+12<=84)m+=12; /* the chanter starts at low G: lower notes go up an octave instead of being stretched far down */
  const ET=L.pipes&&!o.pipe&&L.et,st=STYLE(name),r=ET?region({regs:L.et},m):region(L,m);if(!r)return true;const GR=ET?L.etGrace:L.grace; /* outside pipe band music: the drone-less chanter, tuned to concert pitch */
  t=Math.max(0,t+(Math.random()-.5)*.012);v=Math.max(.15,Math.min(1,v*(1+(Math.random()-.5)*.14))); // a player is never machine-exact
  if(dur<.22&&L.stac?.length&&!L.pipes)mono(cur,t,name);
  if(dur<.22&&L.stac?.length){let R=null;for(const x of L.stac)if(!R||Math.abs(x.key-m)<Math.abs(R.key-m))R=x; // a short note: the recorded staccato, soft, medium or hard
   const want=v<.45?'v1':v<.75?'v2':'v3',arr=R.lay[want]?.length?R.lay[want]:Object.values(R.lay).find(a=>a.length);if(arr){const pick=arr[Math.floor(Math.random()*arr.length)],src=ac.createBufferSource(),g=ac.createGain();src.buffer=pick.b;src.detune.value=(m-R.key)*100;
    const lvl=pick.norm*2.2*(GAIN[name]||1)*(.45+.55*v);g.gain.setValueAtTime(lvl,t);g.gain.setTargetAtTime(0,t+Math.max(.12,dur*1.4),.05);src.connect(g);g.connect(o.dest||dest());src.start(t);src.stop(t+1.2);CUR[vk]=null;return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.04)}}}}
  if(L.pipes){drone(L,t,t+Math.max(.08,dur),o.dest||dest(),ET&&o.tonic!=null?((((o.tonic-10)%12)+18)%12-6)*100-55:-55); /* in pipe band music the drones sound at the pipe's own A; in any other song they move to the song's key note */const rep=cur&&cur.m===m&&t<=cur.end+.3;if(GR&&m<80&&(rep||!ET&&(v>=.78||!cur||t>cur.end+.3))){const gs=ac.createBufferSource(),gg=ac.createGain(),gt=Math.max(ac.currentTime,t-.035);gs.buffer=GR.buf;const gm=ET&&o.tonic!=null?80+((((o.tonic+7-80)%12)+18)%12-6):80;gs.detune.value=(gm-GR.key)*100-GR.tune; /* in other songs the gracenote is the key's fifth up high (high G in C), so it never lands outside the key */gg.gain.setValueAtTime(0,gt);gg.gain.linearRampToValueAtTime(GR.norm*2.2*(GAIN[name]||1),gt+.004);gg.gain.setValueAtTime(GR.norm*2.2*(GAIN[name]||1),t-.002);gg.gain.linearRampToValueAtTime(0,t+.006);gs.connect(gg);gg.connect(o.dest||dest());gs.start(gt,Math.random()*.2);gs.stop(t+.02);if(cur&&t<=cur.end+.04){cur.g.gain.cancelScheduledValues(gt);cur.g.gain.setValueAtTime(cur.lvl,gt);cur.g.gain.linearRampToValueAtTime(0,gt+.004);try{cur.src.stop(gt+.02)}catch(e){}cur=CUR[vk]=null}}} /* a G gracenote: pipers can't tongue, so repeated notes and strong beats get a flick of high G */
  const soft=r.pbuf&&v<.45,src=ac.createBufferSource(),g=ac.createGain(),lp=ac.createBiquadFilter();src.buffer=soft?r.pbuf:r.buf;if(r.loop){src.loop=true}
  const cents=(m-r.key)*100-r.tune;src.detune.value=cents;
  lp.type='lowpass';lp.Q.value=.4;lp.frequency.value=Math.min(16000,st.top*(.35+.65*v)+600); // soft notes are darker, like a real horn or bow
  if(st.flat)lp.frequency.value=16000;const lvl=r.norm*2.2*(GAIN[name]||1)*(st.flat?1:(.3+.7*v)**1.25)*(soft?1.5:1),L2=Math.max(.08,dur);
  if(st.det&&cur&&t<cur.end+st.rel){cur.g.gain.cancelScheduledValues(t);cur.g.gain.setTargetAtTime(0,t,.035);try{cur.src.stop(t+.3)}catch(e){}} /* bowed detaché: every note gets its own bow stroke, no slurring */
  const legato=!st.det&&cur&&t<=cur.end+.04&&t>cur.t&&(Math.abs(cur.m-m)<=9||L.pipes)&&cur.name===name;
  if(!legato&&!st.det)mono(cur,t,name); /* one player plays one note at a time: a leap or a repeated note ends the note before, instead of a second sax sounding under it */
  if(legato){ // slur: the old note fades as the new one speaks, with a short pitch glide between them
   const x=st.xf||Math.min(.06,Math.max(.02,(t-cur.t)*.3));cur.g.gain.cancelScheduledValues(t);cur.g.gain.setValueAtTime(cur.lvl,t);cur.g.gain.linearRampToValueAtTime(0,t+x);try{cur.src.stop(t+x+.02)}catch(e){}
   if(st.glide){const gl=(cur.m-m)*100*st.glide;src.detune.setValueAtTime(cents+gl,t);src.detune.linearRampToValueAtTime(cents,t+.05+Math.abs(cur.m-m)*.006)}
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+x)}
  else{ // a fresh attack: breath or tongue, and horns scoop up into the pitch
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl*(st.breath?.7:1),t+st.att);if(st.breath)g.gain.linearRampToValueAtTime(lvl,t+st.att+.08);
   if(o.bend&&st.bendable){src.detune.setValueAtTime(cents-150,t);src.detune.linearRampToValueAtTime(cents,t+.15)} // harmonica draw bend
   else if(st.scoop&&L2>.12){src.detune.setValueAtTime(cents-st.scoop*(.6+.8*Math.random()),t);src.detune.linearRampToValueAtTime(cents,t+.07)}}
  if(st.vib&&L2>.45){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t+.25);lg.gain.linearRampToValueAtTime(st.vib,t+Math.min(.8,L2));lfo.connect(lg);lg.connect(src.detune);lfo.start(t);lfo.stop(t+L2+st.rel*4)}
  const end=t+L2;if(o.fall&&L2>.2){src.detune.setValueAtTime(cents,end-.04);src.detune.linearRampToValueAtTime(cents-700,end+.26);g.gain.setTargetAtTime(0,end+.1,.07)} /* a fall: the player lets the note drop off downwards (big band shout endings) */
  else g.gain.setTargetAtTime(0,end,st.rel/3); // the note dies away naturally
  src.connect(lp);lp.connect(g);g.connect(o.dest||dest());src.start(t,r.loop?Math.random()*r.buf.duration*.8:st.det?Math.min(.6,(soft?r.pskip:r.skip)||0):0); /* bowed notes start where the bow is already speaking */src.stop(end+st.rel*4);
  cur=CUR[vk]={src,g,m,t,end,lvl,name};return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,st.rel/3);try{src.stop(t2+st.rel*4)}catch(e){}if(CUR[vk]&&CUR[vk].src===src)CUR[vk].end=t2}}}
 return {rest:{list:()=>Object.entries(LIB).filter(([,L])=>L.ready).map(([n,L])=>({k:own(n)||'ld:'+n,n,used:L.used})),free(k){for(const n in LIB)if(LIB[n].ready&&(own(n)||'ld:'+n)===k)delete LIB[n]}} /* memory: src/letgo.js */,play,load,ready:n=>!!LIB[n]?.ready}}

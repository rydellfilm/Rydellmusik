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
 /Harmonica/.test(name)?{att:.012,rel:.12,scoop:0,glide:.35,vib:0,top:7000,bendable:true}:
 /sax/i.test(name)?{att:.028,rel:.16,scoop:45,glide:.5,vib:/straight/.test(name)?14:0,top:7500}:
 /Trumpet/.test(name)?{att:.018,rel:.13,scoop:30,glide:.4,vib:0,top:9000}:
 /Trombone/.test(name)?{att:.04,rel:.16,scoop:35,glide:.9,vib:0,top:6000}:
 /horn/i.test(name)?{att:.06,rel:.22,scoop:15,glide:.5,vib:0,top:5000}:
 /Flute|Recorder|Ocarina/.test(name)?{att:.045,rel:.14,scoop:10,glide:.35,vib:0,top:9000,breath:true}:
 /Clarinet|Oboe/.test(name)?{att:.035,rel:.12,scoop:8,glide:.35,vib:0,top:8000}:
 /section|Viola|Cello|Contrabass/.test(name)?{att:.035,rel:.32,scoop:0,glide:0,vib:0,top:14000,xf:.05,det:true}: /* a string section: no pitch scoops or portamento (that sounded like a synth), a bowed swell and a long natural release */
 /Violin/.test(name)?{att:.035,rel:.3,scoop:0,glide:0,vib:0,top:12000,xf:.05,det:true}:
 /Tuba/.test(name)?{att:.06,rel:.2,scoop:6,glide:.5,vib:0,top:3000}:
 {att:.03,rel:.15,scoop:0,glide:.4,vib:0,top:8000};

const GAIN={'Trumpet':1.4,'Trombone':1.6,'Flute':1.3,'Violin':1.3,'Violins (section)':1.3,'French horn':1.4,'Clarinet':.8,'Violas (section)':1.6,'Cellos (section)':1.5,'Contrabass (arco)':1.6,'Tuba':1.3}; // level match measured offline
import STAC from './vstac.json'; // VSCO 2 CE staccato recordings, 3 dynamics with round robins: short notes are played as real short notes
export function initLead({ctx,dest,status}){
 const LIB={},CUR={};
 /* where a recording has swelled to half its sustained level: bowed section samples fade in slowly, which sounds backwards on short notes */
 const swell=b=>{const d=b.getChannelData(0),sr=b.sampleRate,w=Math.floor(sr*.02),fr=[];for(let i=0;i+w<d.length&&i<sr*2.5;i+=w){let e=0;for(let j=i;j<i+w;j+=4)e+=d[j]*d[j];fr.push(Math.sqrt(e/(w/4)))}const sus=[...fr.slice(20,80)].sort((a,b)=>a-b)[Math.floor(Math.min(60,fr.length-20)/2)]||0;const k=fr.findIndex(f=>f>=sus*.5);return k>0?Math.max(0,k*.02-.03):0};
 async function fetchBuf(urls){for(let k=0;k<3;k++)for(const u of urls){try{const r=await fetch(u);if(!r.ok)continue;return await ctx().decodeAudioData(await r.arrayBuffer())}catch(e){}}await new Promise(z=>setTimeout(z,1200));return null}
 async function regionsVcsl(path){let txt=null;for(const h of VCSL_HOSTS){try{const r=await fetch(h+enc(path)+'.sfz');if(r.ok){txt=await r.text();break}}catch(e){}}
  if(!txt)return null;const base=path.slice(0,path.lastIndexOf('/')+1),regs=[];
  txt.split('<region>').slice(1).forEach(b=>{const g=k=>{const m=b.match(new RegExp('^'+k+'=(.*)$','m'));return m?m[1].trim():null};const sm=g('sample');if(!sm)return;
   const key=+g('pitch_keycenter');regs.push({key,lo:+(g('lokey')??key),hi:+(g('hikey')??key),tune:+(g('tune')||0),urls:VCSL_HOSTS.map(h=>h+enc(base+sm.replace(/\.wav$/i,''))+'.'+EXT)})});
  return regs}
 function regionsVsco(v){const ks=Object.keys(v.s).map(Number).sort((a,b)=>a-b);
  return ks.map((k,i)=>({key:k,lo:i?Math.floor((ks[i-1]+k)/2)+1:0,hi:i<ks.length-1?Math.floor((k+ks[i+1])/2):127,tune:0,urls:[VSCO_BASE+enc(v.dir+'/'+v.s[k])],purl:v.p?.[k]?VSCO_BASE+enc(v.dir+'/'+v.p[k]):null}))}
 function load(name,c,vsco){if(LIB[name])return LIB[name];const L=LIB[name]={ready:false,regs:[]};
  (async()=>{status(name,'Loading '+name);const regs=c.vcsl?await regionsVcsl(c.vcsl):regionsVsco(vsco[c.vsco]);if(!regs){status(name,name+' could not load, retrying');setTimeout(()=>{delete LIB[name]},4000);return}
   let n=0;await Promise.all(regs.map(async r=>{const b=await fetchBuf(r.urls);if(b){let pk=0;for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>pk)pk=a}}r.buf=b;r.norm=pk>0?.5/pk:1;r.skip=swell(b);if(r.purl){const pb=await fetchBuf([r.purl]);if(pb){r.pbuf=pb;r.pskip=swell(pb)}}}n++; /* a soft-bowed / soft-blown recording too, kept at its natural level relative to the loud one */status(name,`Loading ${name} ${n}/${regs.length}`)}));
   L.regs=regs.filter(r=>r.buf);L.ready=L.regs.length>0;
   if(L.ready&&c.vsco&&STAC[c.vsco]){const st=STAC[c.vsco];L.stac=[];await Promise.all(Object.entries(st.s).map(async([k,lay])=>{const R={key:+k,lay:{}};for(const [v,fs] of Object.entries(lay)){R.lay[v]=(await Promise.all(fs.map(f=>fetchBuf([VSCO_BASE+enc(st.dir+'/'+f)])))).filter(Boolean).map(b=>{let pk=0;const d=b.getChannelData(0);for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>pk)pk=a}return {b,norm:pk>0?.5/pk:1}})}L.stac.push(R)}))}status(name,L.ready?'':name+' could not load, retrying');if(!L.ready)setTimeout(()=>{delete LIB[name]},4000)})();
  return L}
 function region(L,m){let best=null;for(const r of L.regs){if(m>=r.lo&&m<=r.hi)return r;if(!best||Math.abs(r.key-m)<Math.abs(best.key-m))best=r}return best}
 // returns false while loading (the caller stays silent: never a synth stand-in)
 function play(name,c,vsco,t,m,dur,v,o={}){const ac=ctx();const vk=o.voice??0;let cur=CUR[vk]; /* one monophonic player per harmony part */const L=load(name,c,vsco);if(!L.ready)return false;
  const st=STYLE(name),r=region(L,m);if(!r)return true;
  t+=(Math.random()-.5)*.012;v=Math.max(.15,Math.min(1,v*(1+(Math.random()-.5)*.14))); // a player is never machine-exact
  if(dur<.22&&L.stac?.length){let R=null;for(const x of L.stac)if(!R||Math.abs(x.key-m)<Math.abs(R.key-m))R=x; // a short note: the recorded staccato, soft, medium or hard
   const want=v<.45?'v1':v<.75?'v2':'v3',arr=R.lay[want]?.length?R.lay[want]:Object.values(R.lay).find(a=>a.length);if(arr){const pick=arr[Math.floor(Math.random()*arr.length)],src=ac.createBufferSource(),g=ac.createGain();src.buffer=pick.b;src.detune.value=(m-R.key)*100;
    const lvl=pick.norm*2.2*(GAIN[name]||1)*(.45+.55*v);g.gain.setValueAtTime(lvl,t);g.gain.setTargetAtTime(0,t+Math.max(.12,dur*1.4),.05);src.connect(g);g.connect(o.dest||dest());src.start(t);src.stop(t+1.2);CUR[vk]=null;return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.04)}}}}
  const soft=r.pbuf&&v<.45,src=ac.createBufferSource(),g=ac.createGain(),lp=ac.createBiquadFilter();src.buffer=soft?r.pbuf:r.buf;
  const cents=(m-r.key)*100-r.tune;src.detune.value=cents;
  lp.type='lowpass';lp.Q.value=.4;lp.frequency.value=Math.min(16000,st.top*(.35+.65*v)+600); // soft notes are darker, like a real horn or bow
  const lvl=r.norm*2.2*(GAIN[name]||1)*(.3+.7*v)**1.25*(soft?1.5:1),L2=Math.max(.08,dur);
  if(st.det&&cur&&t<cur.end+st.rel){cur.g.gain.cancelScheduledValues(t);cur.g.gain.setTargetAtTime(0,t,.035);try{cur.src.stop(t+.3)}catch(e){}} /* bowed detaché: every note gets its own bow stroke, no slurring */
  const legato=!st.det&&cur&&t<=cur.end+.04&&t>cur.t&&Math.abs(cur.m-m)<=9&&cur.name===name;
  if(legato){ // slur: the old note fades as the new one speaks, with a short pitch glide between them
   const x=st.xf||Math.min(.06,Math.max(.02,(t-cur.t)*.3));cur.g.gain.cancelScheduledValues(t);cur.g.gain.setValueAtTime(cur.lvl,t);cur.g.gain.linearRampToValueAtTime(0,t+x);try{cur.src.stop(t+x+.02)}catch(e){}
   if(st.glide){const gl=(cur.m-m)*100*st.glide;src.detune.setValueAtTime(cents+gl,t);src.detune.linearRampToValueAtTime(cents,t+.05+Math.abs(cur.m-m)*.006)}
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+x)}
  else{ // a fresh attack: breath or tongue, and horns scoop up into the pitch
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl*(st.breath?.7:1),t+st.att);if(st.breath)g.gain.linearRampToValueAtTime(lvl,t+st.att+.08);
   if(o.bend&&st.bendable){src.detune.setValueAtTime(cents-150,t);src.detune.linearRampToValueAtTime(cents,t+.15)} // harmonica draw bend
   else if(st.scoop&&L2>.12){src.detune.setValueAtTime(cents-st.scoop*(.6+.8*Math.random()),t);src.detune.linearRampToValueAtTime(cents,t+.07)}}
  if(st.vib&&L2>.45){const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t+.25);lg.gain.linearRampToValueAtTime(st.vib,t+Math.min(.8,L2));lfo.connect(lg);lg.connect(src.detune);lfo.start(t);lfo.stop(t+L2+st.rel*4)}
  const end=t+L2;g.gain.setTargetAtTime(0,end,st.rel/3); // the note dies away naturally
  src.connect(lp);lp.connect(g);g.connect(o.dest||dest());src.start(t,st.det?Math.min(.6,(soft?r.pskip:r.skip)||0):0); /* bowed notes start where the bow is already speaking */src.stop(end+st.rel*4);
  cur=CUR[vk]={src,g,m,t,end,lvl,name};return {off(t2){g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,st.rel/3);try{src.stop(t2+st.rel*4)}catch(e){}if(CUR[vk]&&CUR[vk].src===src)CUR[vk].end=t2}}}
 return {play,load,ready:n=>!!LIB[n]?.ready}}

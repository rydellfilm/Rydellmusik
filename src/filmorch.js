// The film orchestra (Dary, Dec 27: "med val av genre ... få en färdig instrumentering som passar temat"). It plays the parts that src/filmscore.js writes.
// Real recordings only, all CC0 (Versilian VSCO 2 Community Edition and VCSL), made ready by tools/film-samples.py (the band's guitars, bass and drum kit by tools/film-band.py): trimmed, tuned, equally loud,
// long notes with a seamless loop. Table: src/filmorch.json, one row per file: [key, layer, round robin, level fix, start (s), loop start, loop end, natural dB, loudest moment (s), file name].
// A song only loads the recordings its own notes need. Held notes follow the part's swells (CC11) with both level and tone: the soft and the loud recording are blended.
import T from './filmorch.json';
const I=(n,g,pan,lo,hi,prog,o={})=>({n,g,pan,lo,hi,prog,...o});
// n: name, g: level, pan: seat on the stage, lo/hi: the notes it can play, prog: General MIDI program. solo: one player (one recording at a time), rel: how it dies away (s), ring: rings by itself
export const FILM={
 violins:I('Violins',0.95,-.42,55,96,48,{rel:.3}),violins2:I('Second violins',.9,-.2,55,91,48,{f:'violins',rel:.3}),violas:I('Violas',.95,.14,48,84,41,{rel:.3}),cellos:I('Cellos',1.05,.36,36,74,42,{rel:.32}),basses:I('Double basses',1.1,.42,28,55,43,{rel:.3}),
 violin:I('Solo violin',1.0,-.18,55,98,40,{solo:1,rel:.22}),cello:I('Cellos, melody',1.15,.2,36,74,42,{f:'cellos',rel:.3}),
 solocello:I('Solo cello',1.1,.24,36,76,42,{solo:1,rel:.26}),violin2:I('Second solo violin',.95,-.04,55,98,40,{f:'violin',solo:1,rel:.24}), /* one player each, for small groups */
 vlntrem:I('Violins, tremolo',0.58,-.4,55,93,44,{rel:.25}),vlatrem:I('Violas, tremolo',0.58,.14,48,84,44,{rel:.25}),vctrem:I('Cellos, tremolo',0.55,.36,36,72,44,{rel:.25}),
 vlnspic:I('Violins, short',0.75,-.4,55,96,48,{ring:1}),vlaspic:I('Violas, short',0.7,.14,48,84,48,{ring:1}),vcspic:I('Cellos, short',0.78,.36,36,74,48,{ring:1}),cbspic:I('Double basses, short',1,.42,28,55,43,{ring:1}),
 vlnpizz:I('Violins, plucked',.95,-.4,55,93,45,{ring:1}),vlapizz:I('Violas, plucked',.95,.14,48,81,45,{ring:1}),vcpizz:I('Cellos, plucked',1.05,.36,36,69,45,{ring:1}),cbpizz:I('Double bass, plucked',1.15,.3,28,55,32,{ring:1}),
 horn:I('French horn',1.3,-.28,36,77,60,{solo:1,rel:.28}),hornstac:I('French horn, short',1.1,-.28,36,74,60,{ring:1}),trumpet:I('Trumpet',0.85,.2,55,84,56,{solo:1,rel:.18}),trpstac:I('Trumpet, short',.75,.2,55,84,56,{ring:1}),trpmute:I('Trumpet, muted',0.8,.18,58,84,59,{solo:1,rel:.16}),
 trombone:I('Trombone',1.05,.32,34,68,57,{solo:1,rel:.22}),tbnstac:I('Trombone, short',.9,.32,34,68,57,{ring:1}),tuba:I('Tuba',.95,.38,29,55,58,{solo:1,rel:.2}),tubastac:I('Tuba, short',.95,.38,29,55,58,{ring:1}),
 flute:I('Flute',1.05,-.1,60,96,73,{solo:1,rel:.16,air:1}),flutestac:I('Flute, short',0.85,-.1,60,93,73,{ring:1}),piccolo:I('Piccolo',.45,-.14,74,105,72,{solo:1,rel:.14,air:1}),oboe:I('Oboe',1.05,.06,58,89,68,{solo:1,rel:.16}),oboestac:I('Oboe, short',0.8,.06,58,86,68,{ring:1}),
 clarinet:I('Clarinet',1.15,-.05,50,89,71,{solo:1,rel:.16}),clarstac:I('Clarinet, short',0.85,-.05,50,86,71,{ring:1}),bassoon:I('Bassoon',1.1,.12,34,69,70,{solo:1,rel:.16}),bassoonstac:I('Bassoon, short',.8,.12,34,67,70,{ring:1}),
 harp:I('Harp',.85,-.5,24,103,46,{ring:1}),piano:I('Grand piano',.95,-.06,22,107,0,{rel:.2}),glock:I('Glockenspiel',0.62,.3,67,103,9,{ring:1}),xylo:I('Xylophone',0.6,.26,60,103,13,{ring:1}),marimba:I('Marimba',0.95,.24,41,96,12,{ring:1}),vibes:I('Vibraphone',0.9,.22,53,88,11,{ring:1}),
 vibesbow:I('Vibraphone, bowed',.55,.2,53,88,11,{rel:.6}),tubular:I('Tubular bells',0.8,.4,58,77,14,{ring:1}),handchime:I('Hand chimes',1.6,-.3,58,94,10,{ring:1}),kalimba:I('Kalimba',.6,-.2,56,86,108,{ring:1}),glass:I('Wine glasses',.5,0,60,86,92,{rel:.7}),
 twang:I('Electric guitar, clean',1.05,-.24,40,76,27,{ring:1,rel:.35}),egtr:I('Electric guitar, crunch',.6,.3,40,76,29,{ring:1,rel:.12}),egtr2:I('Electric guitar, crunch, second player',.72,-.62,40,76,29,{f:'egtr',ring:1,rel:.12,rr:1}),agtr:I('Acoustic guitar',.85,-.34,40,81,25,{ring:1,rel:.2}),ebass:I('Bass guitar',1.25,0,28,55,33,{ring:1,rel:.09}),dbass:I('Bass guitar, dirty',1.0,0,28,55,34,{ring:1,rel:.06}),harmonica:I('Harmonica',1.7,-.04,48,88,22,{solo:1,rel:.14}),psaltery:I('Bowed psaltery',.5,-.25,68,90,110,{rel:.5}),
 timp:I('Timpani',1.05,.08,38,58,47,{ring:1}),timproll:I('Timpani, roll',.85,.08,40,57,47,{rel:.2}),
 perc:I('Orchestra percussion',0.8,0,24,91,0,{ring:1,drum:1}),kit:I('Drum kit',1.3,0,36,51,0,{ring:1,drum:1,st:1}),fx:I('Eerie sounds (bowed metal, gongs)',1,0,36,53,119,{ring:1,drum:1})
};
const PSEAT={24:.12,25:.2,35:.12,36:.12,37:.3,38:.2,39:-.1,40:.2,41:.3,45:-.25,49:-.15,51:.25,52:-.35,54:-.3,55:.2,56:.3,57:.2,58:.35,59:.2,60:-.2,61:.1,69:-.35,70:-.35,73:.3,74:.3,75:.25,76:.2,77:-.15,80:-.35,81:-.35,83:-.3,84:-.4,85:-.4,90:.35,91:-.35};
/* how long each cymbal swell takes to its loudest moment: the writer lets it start that much earlier */
export const swellTo=k=>T.perc?.z.find(z=>z[0]===k)?.[8]||0;
const tab=id=>T[FILM[id]?.f||id]?.z||[];
/* the recording nearest a note in one layer */
function near(id,m,lay){const X=FILM[id];let b=null,s=99;for(const z of tab(id)){if(lay!=null&&z[1]!==lay)continue;const d=X.drum?(z[0]===m?0:99):Math.abs(z[0]-m);if(d<s-.01){s=d;b=z}}return b}
const LAYS={};const lays=id=>LAYS[id]||(LAYS[id]=[...new Set(tab(id).map(z=>z[1]))].sort((a,b)=>a-b));
const held=id=>T[FILM[id]?.f||id]?.k==='sus',fold=(id,m)=>{const X=FILM[id];if(X.drum)return m;while(m<X.lo)m+=12;while(m>X.hi)m-=12;return m};
/* which files a note may need: its layers, and every round robin */
function rowsFor(id,m){const o=[];for(const l of lays(id)){const z=near(id,m,l);if(!z)continue;if(!FILM[id].drum&&Math.abs(z[0]-m)>7)continue;for(const q of tab(id))if(q[1]===l&&q[0]===z[0]||q[1]===l&&q[2]!==z[2]&&Math.abs(q[0]-z[0])<.6)o.push(q)}return o.length?o:[near(id,m)].filter(Boolean)}
const file=(id,z)=>`film/${FILM[id].f||id}/${z[9]}.ogg`;
const lin=(a,t)=>{if(!a?.length)return 1;if(t<=a[0][0])return a[0][1];let lo=0,hi=a.length-1;if(t>=a[hi][0])return a[hi][1];while(hi-lo>1){const m=(lo+hi)>>1;if(a[m][0]<=t)lo=m;else hi=m}return a[lo][1]+(a[hi][1]-a[lo][1])*(t-a[lo][0])/(a[hi][0]-a[lo][0]||1)};
const amp=d=>Math.max(0,Math.min(1.1,d))**1.4; /* how loud a dynamic (0 to 1) sounds: about 20 dB from the softest to the loudest */
export function filmPlayer(ctx,base='/'){
 const B=new Map(),wait=new Set(),seat=new WeakMap(),live=new Set();let bad=0;
 const get=f=>{let e=B.get(f);if(e)return e;e={buf:null};B.set(f,e);wait.add(f);
  (async()=>{for(let k=0;k<3&&!e.buf;k++){try{const r=await fetch(base+'samples/'+f);if(!r.ok)throw 0;e.buf=await ctx().decodeAudioData(await r.arrayBuffer())}catch(x){await new Promise(z=>setTimeout(z,500))}}if(!e.buf){bad++;console.warn('Film orchestra: missing',f)}wait.delete(f)})();return e};
 const files=parts=>{const s=new Set();for(const p of parts)if(p.slot==='film'&&FILM[p.inst])for(const m of new Set(p.notes.map(n=>fold(p.inst,n.m))))for(const z of rowsFor(p.inst,m))s.add(file(p.inst,z));return s};
 const need=parts=>files(parts).forEach(get);
 /* another song: the recordings it does not use are let go, so the memory never fills up */
 const keep=parts=>{const s=files(parts);for(const f of [...B.keys()])if(!s.has(f)&&!wait.has(f))B.delete(f)};
 function out(dest,pan){let m=seat.get(dest);if(!m)seat.set(dest,m=new Map());const k=Math.round(pan*20);let n=m.get(k);if(!n){n=ctx().createStereoPanner();n.pan.value=pan;n.connect(dest);m.set(k,n)}return n}
 const run=(s,g,end)=>{live.add(s);s.onended=()=>{live.delete(s);try{g.disconnect()}catch(e){}};s.stop(end)};
 /* n: {m,v,d,t, l: slurred from the note before}, t: when (audio clock), d: seconds, ex: the part's swells as [song time, 0..1], sp: song seconds per second */
 function play(id,n,t,d,dest,ex,sp=1){const X=FILM[id],ac=ctx();if(!X||!dest)return;const m=fold(id,n.m),pan=X.st?0:X.drum?PSEAT[m]??0:X.pan,o=out(dest,pan),now=ac.currentTime;
  if(!held(id)){const L=lays(id),e0=lin(ex,n.t),v=Math.max(.03,Math.min(1,n.v*(X.drum?1:e0))),have=X.drum?L.filter(l=>near(id,m,l)?.[0]===m):L,l=have[Math.min(have.length-1,Math.floor(v**.9*have.length*.999))]??L[0];let z=near(id,m,l);if(!z||!X.drum&&Math.abs(z[0]-m)>7)z=near(id,m);if(!z)return;
   const rr=tab(id).filter(q=>q[1]===z[1]&&Math.abs(q[0]-z[0])<.6);if(rr.length>1)z=rr[Math.abs(Math.round(n.t*7.3)+m+(X.rr||0))%rr.length];const b=get(file(id,z)).buf;if(!b)return;
   const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;if(!X.drum)s.playbackRate.value=2**((m-z[0])/12);g.gain.value=X.g*z[3]*amp(v);s.connect(g);g.connect(o);const T0=Math.max(now,t),len=b.duration/s.playbackRate.value;s.start(T0);let end=T0+len+.05;
   if(X.rel||n.cut){const r=X.rel||.08;if(d+.02<len){g.gain.setValueAtTime(g.gain.value,T0+d);g.gain.setTargetAtTime(0,T0+d,r);end=Math.min(end,T0+d+r*7)}}run(s,g,end);return}
  /* a held note */
  const L=lays(id),top=Math.max(...[0,.25,.5,.75,1].map(k=>lin(ex,n.t+k*d*sp)))*n.v,both=!X.solo&&L.length>1,loud=top>.6;let Z=both?[near(id,m,L[0]),near(id,m,L.at(-1))]:[near(id,m,L.length>1&&loud?L.at(-1):L[0])];
  Z=Z.map(z=>z&&Math.abs(z[0]-m)<=5?z:near(id,m)).filter(Boolean);if(Z.length>1&&Z[0]===Z[1])Z.pop();const rel=X.rel||.3,soft=n.l?.075:Math.min(.18,Math.max(.025,.16-.13*top)),N=Math.max(3,Math.min(48,Math.ceil(d*8)+1));
  Z.forEach((z,i)=>{const b=get(file(id,z)).buf;if(!b)return;const s=ac.createBufferSource(),g=ac.createGain(),r=2**((m-z[0])/12);s.buffer=b;s.playbackRate.value=r;if(z[6]){s.loop=true;s.loopStart=z[5];s.loopEnd=z[6]}
   const c=new Float32Array(N);for(let k=0;k<N;k++){const u=k/(N-1),dy=n.v*lin(ex,n.t+u*d*sp),w=Z.length>1?Math.max(0,Math.min(1,(dy-.3)/.5)):0;let a=X.g*z[3]*amp(dy)*(Z.length>1?(i?Math.sin(w*Math.PI/2):Math.cos(w*Math.PI/2)):1);c[k]=a}
   const T0=Math.max(now+.002,t-(n.l?.03:.01)),off=n.l?z[4]+.06:Math.max(0,z[4]-.07),e=ac.createGain();let tail=s;
   if(X.solo){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=.3;lp.frequency.value=Math.min(18000,(X.air?2600:1800)+15000*Math.min(1,top)**1.6);s.connect(lp);tail=lp} /* a player who plays softly also sounds darker */
   g.gain.setValueAtTime(c[0],T0);if(d>.12)try{g.gain.setValueCurveAtTime(c,T0+.001,Math.max(.05,d-.01))}catch(x){}
   e.gain.setValueAtTime(0,T0);e.gain.linearRampToValueAtTime(1,T0+Math.min(soft,d*.6));const E=T0+Math.max(d,.06),q=n.s?.05:rel/2.2;e.gain.setValueAtTime(1,E);e.gain.setTargetAtTime(0,E,q); /* n.s: the next note is slurred to this one */
   tail.connect(g);g.connect(e);e.connect(o);s.start(T0,Math.min(off,b.duration*.5));run(s,e,E+q*7)})}
 return {need,keep,play,loading:()=>wait.size>0,left:()=>wait.size,missing:()=>bad,stop(){for(const s of live)try{s.stop()}catch(e){}live.clear()},stats:()=>{let b=0;for(const e of B.values())if(e.buf)b+=e.buf.length*e.buf.numberOfChannels*4;return {files:B.size,mb:Math.round(b/1048576)}}}}
export const filmName=id=>FILM[id]?.n||id;
/* one player slides or bows from note to note: does the note before run into this one, and this one into the next? ns: the part's notes in time order, i: this note */
export function slur(ns,i){const n=ns[i],o={};for(let j=i-1;j>=0&&j>i-5;j--)if(Math.abs(ns[j].t+ns[j].d-n.t)<.07&&ns[j].m!==n.m){o.l=1;break}for(let j=i+1;j<ns.length&&j<i+5;j++)if(Math.abs(n.t+n.d-ns[j].t)<.07&&ns[j].m!==n.m){o.s=1;break}return o}
/* the hall the orchestra sits in: everyone plays into it, those far back a little more. Goes straight to the last stage, past the band's tape and glue, so a cue sounds the same whatever the band is set to */
const HALL=.36;
export function filmHall(ac,dest){const i=ac.createGain(),w=ac.createGain(),c=ac.createConvolver(),pre=ac.createDelay(.1),hp=ac.createBiquadFilter(),sr=ac.sampleRate,len=Math.round(2.6*sr),b=ac.createBuffer(2,len,sr);let s=20261227;const rnd=()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return ((s^s>>>14)>>>0)/2147483648-1};
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0,e=0;for(let k=0;k<len;k++){const t=k/sr,on=Math.min(1,t/.03),a=.12+.75*Math.min(1,t/1.6);y+=(rnd()-y)*(1-a);d[k]=y*on*10**(-3*t/2.3)/Math.sqrt((1-a)/(1+a));e+=d[k]*d[k]}
  for(const [t,g] of [[.011,.5],[.017,.42],[.023,.36],[.031,.3],[.041,.25]])d[Math.round((t+ch*.0017)*sr)]+=g*3*(ch?1:-1);const k0=1/Math.sqrt(e);for(let k=0;k<len;k++)d[k]*=k0}
 c.normalize=false;c.buffer=b;pre.delayTime.value=.018;hp.type='highpass';hp.frequency.value=140;w.gain.value=HALL;i.channelCount=2;i.connect(dest);i.connect(hp);hp.connect(pre);pre.connect(c);c.connect(w);w.connect(dest);return i}

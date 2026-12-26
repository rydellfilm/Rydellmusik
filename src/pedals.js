/* Pedalboard: emulations of the classic MXR pedal line (MXR-style, not MXR's own circuits or sounds).
   Each part (lead, bass, rhythm guitar, keys, voices) has its own board, placed before the amp like a real board.
   A pedal that is off, or not on the board, is cut out of the signal entirely (true bypass): nothing of it is
   computed, so feedback pedals (flanger, delay) and the reverb cost nothing while off. */
import './pedals.css';

const K=(k,l,d=50)=>({k,l,d});
const SEL=(k,l,o,d=0)=>({k,l,o,d,sel:1});
/* c = pedal colour, t = print colour, cat = where it goes on the board (signal-chain order) */
export const PEDALS={
 dyna:{n:'Dyna Comp',s:'compressor',c:'#c8202a',t:'#fff',cat:0,k:[K('out','Output'),K('sens','Sens')],tip:'Squashes loud and soft notes together: the snappy, even country and funk guitar sound'},
 bcomp:{n:'Bass Compressor',s:'bass',c:'#2462a8',t:'#fff',cat:0,k:[K('in','Input',45),K('ratio','Ratio',40),K('att','Attack',30),K('rel','Release',40),K('out','Output')],tip:'Studio-style compressor for bass: keeps every note at the same level'},
 micro:{n:'Micro Amp',s:'clean boost',c:'#dcdcd6',t:'#222',cat:1,k:[K('gain','Gain',30)],tip:'Clean boost, up to +20 dB: pushes the amp harder or lifts a solo'},
 dplus:{n:'Distortion +',s:'distortion',c:'#f2c300',t:'#222',cat:1,k:[K('out','Output'),K('dist','Dist')],tip:'The classic yellow box: raspy, mid-forward clipping'},
 duke:{n:'Duke of Tone',s:'overdrive',c:'#4a5fb8',t:'#fff',cat:1,k:[K('vol','Volume'),K('tone','Tone'),K('drive','Drive',40)],sw:SEL('mode','Mode',['Boost','OD','Dist'],1),tip:'Amp-like overdrive with three voices: boost, overdrive, distortion'},
 sugar:{n:'Sugar Drive',s:'clean-blend drive',c:'#c06a2b',t:'#fff',cat:1,k:[K('vol','Volume'),K('tone','Tone'),K('drive','Gain',40)],tip:'Transparent drive that keeps your clean signal underneath'},
 sbd:{n:'Super Badass',s:'distortion',c:'#3a3a3c',t:'#eee',cat:1,k:[K('out','Output'),K('gain','Gain'),K('bass','Bass'),K('mid','Mid'),K('treb','Treble')],tip:'Thick, amp-like distortion with a three-band EQ'},
 fullbore:{n:'Fullbore Metal',s:'high gain',c:'#161616',t:'#e33',cat:1,k:[K('vol','Volume'),K('gain','Gain',60),K('low','Low'),K('mid','Mid'),K('high','High')],sw:SEL('scoop','Scoop',['Flat','Scoop'],1),tip:'Extreme high-gain metal distortion with a scooped-mid switch'},
 octavio:{n:'Octavio',s:'octave fuzz',c:'#1d1d1d',t:'#f2c300',cat:1,k:[K('out','Output'),K('fuzz','Fuzz',60)],tip:'Fuzz with a ringing octave up on top: the 60s psychedelic lead sound'},
 bluebox:{n:'Blue Box',s:'2 octaves down',c:'#1f4fb3',t:'#fff',cat:1,k:[K('out','Output'),K('blend','Blend')],note:v=>({dry:1-v.blend/100*.6,cp:[[-24,v.blend/100]]}),tip:'Gnarly fuzz that adds the same notes two octaves lower'},
 bfuzz:{n:'Bass Fuzz Deluxe',s:'bass fuzz',c:'#262626',t:'#7fd0ff',cat:1,k:[K('vol','Volume'),K('fuzz','Fuzz'),K('blend','Blend',60)],tip:'Bass fuzz with a blend knob, so the low end stays clean'},
 bdi:{n:'Bass D.I. +',s:'bass preamp',c:'#1e1e1e',t:'#ddd',cat:1,k:[K('vol','Volume'),K('blend','Blend',40),K('dist','Dist',40),K('bass','Bass'),K('treb','Treble')],sw:SEL('color','Color',['Off','Color'],1),tip:'Bass preamp: clean and distorted channels blended, with EQ. Color scoops the mids and lifts lows and highs'},
 ffuzz:{n:'Fuzz Face',s:'Hendrix fuzz',c:'#c9282d',t:'#fff',cat:1,k:[K('vol','Volume'),K('fuzz','Fuzz',70)],tip:'Jimi Hendrix\'s round germanium fuzz: warm, woolly and touch-sensitive. Play softer and it cleans up'},
 uvibe:{n:'Uni-Vibe',s:'Hendrix throb',c:'#3d2b1f',t:'#e8c26a',cat:4,k:[K('vol','Vol'),K('speed','Speed',40),K('int','Depth',65)],sw:SEL('mode','Mode',['Chorus','Vibrato']),tip:'The pulsing, watery swirl of Hendrix\'s Machine Gun and Band of Gypsys: a lamp-and-photocell phaser'},
 dualoct:{n:'Dual Octave',s:'2 octaves at once',c:'#2b2f36',t:'#8fd3ff',cat:2,k:[K('dry','Dry',80),K('sub','−1 oct',55),K('up','+1 oct',55),K('up2','+2 oct',0)],note:v=>{const L=[[-12,v.sub/100],[12,v.up/100],[24,v.up2/100]],d=v.dry/100,p=Math.hypot(d,...L.map(x=>x[1])),k=p>1.1?1.1/p:1;return {dry:d*k,cp:L.map(([i,l])=>[i,l*k])}},tip:'Play two (or three) octaves at the same time, POG-style: your note, the octave below and the octave above (and two above), each with its own knob. Played by the real instrument; the level stays the same however many octaves you add'},
 octup:{n:'Octave Up',s:'+1 octave',c:'#e8e2d0',t:'#222',cat:2,k:[K('dry','Dry',80),K('up','Octave',70)],sw:SEL('iv','Interval',['+1 octave','+2 octaves']),note:v=>({dry:v.dry/100,cp:[[v.iv?24:12,v.up/100]]}),tip:'Plays the same notes an octave (or two) higher on top of what you play, with the real instrument'},
 boctdx:{n:'Bass Octave Deluxe',s:'octave down',c:'#5a2d91',t:'#f3e9ff',cat:2,k:[K('dry','Dry',70),K('growl','Growl',60),K('girth','Girth',30)],sw:SEL('midp','Mid+',['Off','On']),note:v=>{const o=(v.growl+v.girth*.8)/100*.8,d=v.dry/100,p=Math.hypot(d,o),k=p>1.1?1.1/p:1;return {dry:d*k,cp:[[-12,o*k]]}},tip:'Modelled on the MXR M288 Bass Octave Deluxe: your note (Dry) plus the octave below, played by the real instrument. Growl = deep, round sub octave; Girth = octave with more upper body and grit so it cuts through; Mid+ = a mid push at 850 Hz that makes the octave heard in a band mix'},
 boct:{n:'Bass Octave',s:'octave down',c:'#5b2a86',t:'#fff',cat:2,k:[K('dry','Dry',80),K('growl','Growl')],note:v=>({dry:v.dry/100,cp:[[-12,v.growl/100]]}),tip:'Adds the same notes one octave lower, played by the real instrument'},
 envf:{n:'Envelope Filter',s:'auto-wah',c:'#b86a1f',t:'#fff',cat:2,k:[K('sens','Sens',60),K('q','Q',55),K('dec','Decay',40),K('dry','Dry',0)],sw:SEL('type','Filter',['Low pass','Band pass']),trig:1,tip:'Every note opens the filter, harder notes open it more: funky quack'},
 eq10:{n:'10-Band EQ',s:'graphic EQ',c:'#b7bbbf',t:'#222',cat:3,eq:1,k:[...['31','62','125','250','500','1k','2k','4k','8k','16k'].map((l,i)=>K('b'+i,l)),K('vol','Vol')],tip:'Ten sliders, 31 Hz to 16 kHz, ±12 dB, plus volume'},
 p45:{n:'Phase 45',s:'phaser',c:'#f5a000',t:'#222',cat:4,k:[K('speed','Speed',35)],tip:'Two-stage phaser: subtle, gentle swirl'},
 p90:{n:'Phase 90',s:'phaser',c:'#f07800',t:'#222',cat:4,k:[K('speed','Speed',35)],sw:SEL('mode','Mode',['Script','Block']),tip:'The orange phaser: four stages, the classic 70s swoosh'},
 p100:{n:'Phase 100',s:'phaser',c:'#9a9ea3',t:'#222',cat:4,k:[K('speed','Speed',35),K('int','Intensity',60)],tip:'Ten-stage-style deep phaser with an intensity knob'},
 chorus:{n:'Analog Chorus',s:'chorus',c:'#2f9e97',t:'#fff',cat:4,k:[K('level','Level'),K('rate','Rate',30),K('depth','Depth'),K('bass','Bass'),K('treb','Treble')],tip:'Bucket-brigade analog chorus: warm, slightly dark shimmer'},
 flanger:{n:'Flanger',s:'flanger',c:'#5d3d8f',t:'#fff',cat:4,k:[K('man','Manual'),K('width','Width'),K('speed','Speed',30),K('regen','Regen',40)],fb:1,tip:'Jet-plane sweep; Regen makes it ring'},
 carbon:{n:'Carbon Copy',s:'analog delay',c:'#1f6b3a',t:'#fff',cat:5,k:[K('regen','Regen',35),K('mix','Mix',40),K('delay','Delay',40)],sw:SEL('mod','Mod',['Off','On']),fb:1,tip:'Dark, warm analog delay, 20 to 600 ms; Mod adds a slight wobble'},
 reverb:{n:'Reverb',s:'reverb',c:'#9a7b3c',t:'#fff',cat:6,k:[K('decay','Decay',40),K('tone','Tone'),K('mix','Mix',30)],sw:SEL('mode','Mode',['Room','Plate','Spring']),tip:'Room, plate or spring reverb on the pedalboard'},
 /* Dary, Dec 26: three effects of the app's own (own:1 = not modelled on a pedal, so the list does not say "-style") */
 tube:{n:'Tube Squeeze',s:'tube compressor',own:1,c:'#7a1f2b',t:'#ffe2c0',cat:0,k:[K('sq','Squeeze',45),K('sat','Heat',35),K('mix','Blend',80),K('out','Output')],sw:SEL('mode','Tone',['Warm','Punch','Grit']),tip:'Compression and tube warmth in one turn: Squeeze evens out the level, Heat adds overtones, Blend mixes the untouched sound back in'},
 techo:{n:'Tempo Echo',s:'delay in tempo',own:1,c:'#22506b',t:'#d8f3ff',cat:5,fb:1,k:[K('regen','Regen',40),K('mix','Mix',35),K('width','Width',70),K('tone','Tone'),K('duck','Duck',40)],sw:SEL('note','Time',['1/8 dot','1/4','1/8','1/8 trip','1/16','1/2']),sw2:SEL('mode','Mode',['Clean','Tape','Cloud']),tip:'Echoes that always follow the song\'s tempo. Width throws them left and right, Duck keeps them down while you play and lets them up in the gaps, Cloud smears them into a haze'},
 space:{n:'Deep Space',s:'huge reverb',own:1,c:'#2a2350',t:'#d9d0ff',cat:6,fb:1,k:[K('size','Size',60),K('decay','Decay',60),K('pre','Delay',15),K('tone','Tone'),K('mix','Mix',35)],sw:SEL('frz','Freeze',['Off','On']),tip:'From a room to an endless hall. Freeze holds the sound that is in the room right now as a pad, and you play dry on top. Turn Freeze off to let it fade'}};
/* note lengths of the Tempo Echo in beats, same order as its switch */
const TBEAT=[.75,1,.5,1/3,.25,2];
export const GROUPS=[['Hendrix',['ffuzz','uvibe','octavio']],['Octave',['dualoct','octup','boctdx','boct','bluebox']],['Dynamics',['dyna','micro','tube']],['Drive and fuzz',['dplus','duke','sugar','sbd','fullbore','octavio','bluebox']],['Bass pedals',['bcomp','bfuzz','bdi','boctdx','boct']],['Filter and EQ',['envf','eq10']],['Modulation',['p45','p90','p100','chorus','flanger']],['Delay and reverb',['carbon','reverb','techo','space']]];

const lin=db=>10**(db/20);
const CUR={};
/* a clipping curve with the drive baked in, and the level that makes it play about as loud as the clean signal */
function shaper(key,fn){if(CUR[key])return CUR[key];const c=new Float32Array(2048);for(let i=0;i<2048;i++)c[i]=fn(i/1023.5-1);
 const N=512,y=new Float32Array(N);let ei=0,m=0;for(let n=0;n<N;n++){const x=.22*Math.sin(2*Math.PI*n/N);ei+=x*x;y[n]=c[Math.max(0,Math.min(2047,Math.round((x+1)*1023.5)))];m+=y[n]}
 m/=N;let eo=0;for(let n=0;n<N;n++)eo+=(y[n]-m)**2;return CUR[key]={c,lev:Math.min(4,Math.sqrt(ei/Math.max(1e-9,eo)))}}
const clip={
 soft:(g,a=0)=>x=>Math.tanh(g*(x+a))-Math.tanh(g*a),
 hard:g=>x=>Math.max(-1,Math.min(1,g*x))*.7+Math.tanh(g*x)*.3,
 germ:g=>x=>{const y=g*x;return y>0?y/(1+y**1.6)**(1/1.6):y/(1+(-y*1.15)**2.2)**(1/2.2)}, /* germanium diodes: soft and a little uneven */
 fuzz:g=>x=>Math.sign(x)*(1-Math.exp(-g*Math.abs(x))),
 oct:g=>x=>{const y=Math.tanh(g*x);return .55*y+.9*(Math.abs(y)-.5)}}; /* full-wave rectifier: the octave up */

export function makePedal(ac,key){const P=PEDALS[key];const g=(v=1)=>{const n=ac.createGain();n.gain.value=v;return n},f=(type,fr,q=.7,gain=0)=>{const n=ac.createBiquadFilter();n.type=type;n.frequency.value=fr;n.Q.value=q;n.gain.value=gain;return n};
 const ch=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])};const T=p=>{const t=ac.currentTime;return(v,tc=.03)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tc)}};
 const set=(p,v)=>T(p)(v);const i=g(),o=g(),X={i,o,key};
 const lfo=(hz,depth,...dest)=>{const os=ac.createOscillator(),d=g(depth);os.frequency.value=hz;os.connect(d);dest.forEach(p=>d.connect(p));os.start();return {os,d}};
 const drive=(pre,post)=>{const ws=ac.createWaveShaper();ws.oversample='4x';const lv=g();ch(...pre,ws,lv,...post);return {ws,lv,use:(k,fn,extra=0)=>{const s=shaper(k,fn);ws.curve=s.c;set(lv.gain,s.lev*lin(extra))}}};
 switch(key){
 case 'dyna':{const c=ac.createDynamicsCompressor(),mk=g(),lp=f('lowpass',9000);c.attack.value=.003;c.release.value=.22;c.knee.value=6;ch(i,c,mk,lp,o);
  X.set=v=>{c.threshold.value=-6-v.sens*.36;c.ratio.value=4+v.sens*.12;set(mk.gain,lin(2.5-v.sens*.056+(v.out-50)*.24))};break}
 case 'bcomp':{const c=ac.createDynamicsCompressor(),mk=g();c.knee.value=4;ch(i,c,mk,o);
  X.set=v=>{c.threshold.value=-v.in*.45;c.ratio.value=1.5+v.ratio*.185;c.attack.value=.001+v.att/100*.08;c.release.value=.05+v.rel/100*.9;set(mk.gain,lin(2.5-v.in*.09+(v.out-50)*.24))};break}
 case 'micro':{const b=g();ch(i,b,o);X.set=v=>set(b.gain,lin(v.gain*.2));break}
 case 'dplus':{const D=drive([i,f('lowshelf',500,.7,-9)],[f('lowpass',4500),o]);X.set=v=>{const gg=Math.round(1.5+v.dist*.6);D.use('dp'+gg,clip.germ(gg),(v.out-50)*.24)};break}
 case 'duke':{const tn=f('highshelf',2200),lp=f('lowpass',6500),mh=f('peaking',900,.8,2);const D=drive([i,f('highpass',90),mh],[tn,lp,o]);
  X.set=v=>{const m=v.mode|0,gg=Math.round(m===0?1+v.drive*.03:m===1?2+v.drive*.18:5+v.drive*.45);D.use('du'+m+gg,m===0?clip.soft(gg*.6):clip.soft(gg,m===1?.12:.04),(v.vol-50)*.24+(m===0?v.drive*.08:-2));set(tn.gain,(v.tone-50)*.22);set(lp.frequency,m===2?5200:7000)};break}
 case 'sugar':{const dry=g(.55),wet=g(.75),tn=f('highshelf',1800);const D=drive([i,f('highpass',120),f('peaking',1000,.7,3)],[wet]);i.connect(dry);dry.connect(tn);wet.connect(tn);tn.connect(o);
  X.set=v=>{const gg=Math.round(1+v.drive*.14);D.use('su'+gg,clip.soft(gg,.05),(v.vol-50)*.24+2.5);set(tn.gain,(v.tone-50)*.2)};break}
 case 'sbd':{const lo=f('lowshelf',110),mid=f('peaking',800,.9),hi=f('highshelf',3000),lp=f('lowpass',7500);const D=drive([i,f('highpass',70)],[lo,mid,hi,lp,o]);
  X.set=v=>{const gg=Math.round(3+v.gain*.4);D.use('sb'+gg,clip.soft(gg),(v.out-50)*.24-1.8);set(lo.gain,(v.bass-50)*.3);set(mid.gain,(v.mid-50)*.3);set(hi.gain,(v.treb-50)*.3)};break}
 case 'fullbore':{const lo=f('lowshelf',120),mid=f('peaking',650,.8),hi=f('highshelf',3500),lp=f('lowpass',8000);const D=drive([i,f('highpass',110),f('peaking',1200,.8,4)],[lo,mid,hi,lp,o]);
  X.set=v=>{const gg=Math.round(8+v.gain*.9);D.use('fb'+gg,clip.hard(gg),(v.vol-50)*.24);set(lo.gain,(v.low-50)*.3+(v.scoop?2:0));set(mid.gain,(v.mid-50)*.3-(v.scoop?9:0));set(hi.gain,(v.high-50)*.3+(v.scoop?2:0))};break}
 case 'octavio':{const D=drive([i,f('highpass',80)],[f('highpass',40),f('lowpass',5000),o]);X.set=v=>{const gg=Math.round(2+v.fuzz*.25);D.use('oc'+gg,clip.oct(gg),(v.out-50)*.24-1.9)};break}
 case 'bluebox':{const D=drive([i,f('lowshelf',200,.7,3)],[f('lowpass',2800),o]);X.set=v=>D.use('bb',clip.fuzz(30),(v.out-50)*.24-1.9);break}
 case 'bfuzz':{const dry=g(),wet=g();const D=drive([i,f('highpass',100)],[f('lowpass',4500),wet]);i.connect(dry);dry.connect(o);wet.connect(o);
  X.set=v=>{const gg=Math.round(5+v.fuzz*.4),b=v.blend/100;D.use('bf'+gg,clip.fuzz(gg),(v.vol-50)*.24+1.3);set(wet.gain,b);set(dry.gain,1-b*.7)};break}
 case 'bdi':{const dry=g(),wet=g(),bs=f('lowshelf',90),tr=f('highshelf',2500),col=f('peaking',550,.6),vol=g();const D=drive([i,f('highpass',220),f('peaking',1000,.8,5)],[f('peaking',1900,.9,4),f('lowpass',5500),wet]);i.connect(dry);ch(dry,bs);wet.connect(bs);ch(bs,tr,col,vol,o);
  /* like the real box: the distortion channel leaves the lows out and growls in the mids, and the clean channel keeps the bottom, so Blend adds grit without losing the bass */
  X.set=v=>{const gg=Math.round(4+v.dist*.7),b=v.blend/100;D.use('bd'+gg,clip.soft(gg,.06));set(wet.gain,b*1.1);set(dry.gain,1-b*.55);set(vol.gain,lin((v.vol-50)*.24-b*2.5+(v.color?2:0)));set(bs.gain,(v.bass-50)*.3+(v.color?4:0));set(tr.gain,(v.treb-50)*.3+(v.color?4:0));set(col.gain,v.color?-9:0)};break}
 case 'ffuzz':{const lo=f('lowshelf',180,.7,2),lp=f('lowpass',4200,.8);const D=drive([i,f('highpass',60)],[lo,lp,o]);X.set=v=>{const gg=Math.round(3+v.fuzz*.3);D.use('ff'+gg,clip.soft(gg,.18),(v.vol-50)*.24-1)};break} /* germanium: soft, uneven clipping (a bias offset makes the even harmonics) */
 case 'uvibe':{const B=[180,420,950,2100],ap=B.map(fr=>f('allpass',fr,.55)),dry=g(.7),wet=g(.7),vol=g();ch(i,...ap,wet,vol);ch(i,dry,vol);vol.connect(o);const L=B.map(fr=>lfo(1.5,fr*.55,ap[B.indexOf(fr)].frequency));
  X.set=v=>{const hz=.3*25**(v.speed/100),it=v.int/100;L.forEach((l,k)=>{set(l.os.frequency,hz,.05);set(l.d.gain,B[k]*(.15+.6*it))});set(dry.gain,v.mode?0:.7);set(wet.gain,v.mode?1:.7);set(vol.gain,lin((v.vol-50)*.24))};break} /* four photocell stages swept together: chorus = dry + wet, vibrato = wet only */
 case 'dualoct':{ch(i,o);X.set=()=>{};break} /* the octave notes are played by the instrument itself (note copies) */
 case 'octup':{ch(i,o);X.set=()=>{};break} /* the higher notes are played by the instrument itself (note copies), like Bass Octave */
 case 'boctdx':{const ls=f('lowshelf',110),mp=f('peaking',850,1),hs=f('highshelf',1800);ch(i,ls,mp,hs,o); /* the octave notes come from the instrument (note copies); the pedal voices the mix by how much of it is octave */
  X.set=v=>{const d=v.dry/100,oc=(v.growl+v.girth*.8)/100*.8,sh=oc/(d+oc+1e-6),gr=v.growl/100,gi=v.girth/100;set(ls.gain,sh*(gr*6-gi*1.5));set(hs.gain,sh*(gi*4.5-gr*2));set(mp.gain,v.midp?sh*7:0)};break}
 case 'boct':{ch(i,o);X.set=()=>{};break} /* the octave notes themselves are played by the instrument (note copies) */
 case 'envf':{const fl=f('lowpass',300,4),wet=g(),dry=g(0);ch(i,fl,wet,o);ch(i,dry,o);let st={};
  X.set=v=>{st=v;fl.type=v.type?'bandpass':'lowpass';fl.Q.value=1+v.q*.14;set(dry.gain,v.dry/100*.8);set(wet.gain,v.type?lin(6):1)};
  X.trig=(t,vel)=>{const p=fl.frequency,base=st.type?350:220,top=base+(400+4200*(st.sens??60)/100)*Math.min(1,.35+(vel??.7));t=Math.max(t,ac.currentTime);p.cancelScheduledValues(t);p.setValueAtTime(base,t);p.linearRampToValueAtTime(top,t+.018);p.setTargetAtTime(base,t+.02,.04+(st.dec??40)/100*.5)};break}
 case 'eq10':{const B=[31.25,62.5,125,250,500,1000,2000,4000,8000,16000].map(fr=>f('peaking',fr,1.4)),vol=g();ch(i,...B,vol,o);X.set=v=>{B.forEach((b,k)=>set(b.gain,(v['b'+k]-50)*.24));set(vol.gain,lin((v.vol-50)*.24))};break}
 case 'p45':case 'p90':case 'p100':{const n=key==='p45'?2:key==='p90'?4:6,base=key==='p45'?520:key==='p90'?620:700,ap=[...Array(n)].map(()=>f('allpass',base,.6)),dry=g(.77),wet=g(.77);
  ch(i,...ap,wet,o);ch(i,dry,o);const L=lfo(.5,base*.8,...ap.map(a=>a.frequency));
  X.set=v=>{set(L.os.frequency,.08*70**(v.speed/100),.05);const it=key==='p100'?v.int/100:key==='p90'?.85:.7;set(L.d.gain,base*(.35+.6*it));ap.forEach(a=>a.Q.value=key==='p90'&&v.mode?1.6:key==='p100'?.5+it:.6)};break}
 case 'chorus':{const d=ac.createDelay(.05),wet=g(),bs=f('lowshelf',200),tr=f('highshelf',3000),lp=f('lowpass',6500);d.delayTime.value=.011;ch(i,d,lp,bs,tr,wet,o);i.connect(o);const L=lfo(.6,.002,d.delayTime);
  X.set=v=>{set(L.os.frequency,.1*45**(v.rate/100),.05);set(L.d.gain,.0002+v.depth/100*.0045);set(wet.gain,v.level/100*1.1);set(bs.gain,(v.bass-50)*.24);set(tr.gain,(v.treb-50)*.24)};break}
 case 'flanger':{const d=ac.createDelay(.03),fb=g(),wet=g(.6),dry=g(.6);d.delayTime.value=.004;ch(i,d,wet,o);ch(i,dry,o);d.connect(fb);fb.connect(d);const L=lfo(.3,.002,d.delayTime);
  X.set=v=>{set(d.delayTime,.0006+v.man/100*.008);set(L.d.gain,.0001+v.width/100*.0035);set(L.os.frequency,.05*120**(v.speed/100),.05);set(fb.gain,v.regen/100*.85)};break}
 case 'carbon':{const d=ac.createDelay(1),fb=g(),wet=g(),lp=f('lowpass',2600),hp=f('highpass',90),sat=ac.createWaveShaper();sat.curve=shaper('cc',clip.soft(1.3)).c;
  ch(i,d,lp,hp,sat,wet,o);sat.connect(fb);fb.connect(d);i.connect(o);const L=lfo(.55,0,d.delayTime);
  X.set=v=>{set(d.delayTime,.02+v.delay/100*.58,.08);set(fb.gain,v.regen/100*.92);set(wet.gain,v.mix/100*1.1);set(L.d.gain,v.mod?.0016:0)};break}
 case 'reverb':{const cv=ac.createConvolver(),wet=g(),dry=g(),lp=f('lowpass',6000),hp=f('highpass',140);ch(i,hp,cv,lp,wet,o);ch(i,dry,o);let last='';
  X.set=v=>{const k=(v.mode|0)+':'+Math.round(v.decay/10);if(k!==last){last=k;cv.buffer=reverbIR(ac,v.mode|0,.6+v.decay/100*4.4)}set(lp.frequency,1800*7**(v.tone/100));set(wet.gain,v.mix/100*1.4);set(dry.gain,1-v.mix/100*.35)};break}
 case 'tube':{const c=ac.createDynamicsCompressor(),mk=g(),dry=g(),wet=g(),vol=g(),hs=f('highshelf',4500);const D=drive([i,c,mk,f('highpass',25)],[hs,wet,vol]);i.connect(dry);ch(dry,vol,o);
  X.set=v=>{const s=v.sq/100,m=v.mode|0,b=v.mix/100,gg=Math.round((1+v.sat*.05)*(m===2?2.2:1)*10)/10;c.threshold.value=-6-s*32;c.knee.value=m===1?4:16;c.ratio.value=1.5+s*(m===1?10:5);c.attack.value=m===1?.02:.004;c.release.value=m===1?.09:.24;
   set(mk.gain,lin(-s*4));D.use('tu'+m+gg,m===2?clip.germ(gg):clip.soft(gg,m===0?.18:.08));set(hs.gain,m===0?-2:m===1?1.5:-1);set(wet.gain,b);set(dry.gain,1-b);set(vol.gain,lin((v.out-50)*.24))};break}
 case 'techo':{ /* two delay lines feeding each other: the first echo lands left, the next right. Width 0 = both in the middle */
  const L=ac.createDelay(2.5),R=ac.createDelay(2.5),fl=g(0),fr=g(0),lp=f('lowpass',6000,-3),lp2=f('lowpass',6000,-3),hp=f('highpass',140,-3),hp2=f('highpass',140,-3),pl=ac.createStereoPanner(),pr=ac.createStereoPanner(),wet=g(0),dk=g(1),mono=g(),sat=ac.createWaveShaper(),sat2=ac.createWaveShaper();
  mono.channelCount=1;mono.channelCountMode='explicit';ch(i,mono,L,lp,hp,sat,pl,wet);ch(sat,fl,R,lp2,hp2,sat2,pr,wet);ch(sat2,fr,L);ch(wet,dk,o);i.connect(o);
  /* Cloud: short all-pass-like taps between the echoes and the output */
  const cl=g(0),dirt=g(1);wet.disconnect();wet.connect(dirt);dirt.connect(dk);[.0297,.0411,.0533,.0677].forEach((d,n)=>{const a=ac.createDelay(.2),q=g(.62),h=g(.5),p=ac.createStereoPanner();a.delayTime.value=d;p.pan.value=n%2?.7:-.7;wet.connect(a);ch(a,q,a);ch(a,h,p,cl)});cl.connect(dk);
  const wob=lfo(.6,0,L.delayTime,R.delayTime);
  /* ducking: the level of what you play, turned upside down, pulls the echoes down */
  const rect=ac.createWaveShaper(),ab=new Float32Array(1025),env=f('lowpass',5,.5),dep=g(0);for(let n=0;n<1025;n++)ab[n]=Math.abs(n/512-1);rect.curve=ab;const lim=ac.createWaveShaper(),lc=new Float32Array(1025);for(let n=0;n<1025;n++)lc[n]=Math.max(0,Math.min(1,(n/512-1)*7));lim.curve=lc;ch(mono,rect,env,lim,dep,dk.gain);
  let st={},bpm=100;const time=()=>{const s=Math.min(2.4,60/bpm*(TBEAT[st.note|0]||.75));if(X.sec!==s){const now=ac.currentTime;X.t0??=now;X.sec=s;[L,R].forEach(d=>{if(now-X.t0<.05){d.delayTime.cancelScheduledValues(now);d.delayTime.setValueAtTime(s,now)}else set(d.delayTime,s,.06)})}};
  X.tempo=b=>{if(b>0&&b!==bpm){bpm=b;time()}};
  X.set=v=>{st=v;time();const m=v.mode|0,r=v.regen/100*.88,fq=900*14**(v.tone/100)*(m===1?.55:1);[fl,fr].forEach(n=>set(n.gain,r));[lp,lp2].forEach(n=>set(n.frequency,Math.min(16000,fq)));[hp,hp2].forEach(n=>set(n.frequency,m===1?220:140));
   const c=m===1?shaper('te1',x=>Math.tanh(1.4*x)/1.4).c:null;if(sat.curve!==c){sat.curve=c;sat2.curve=c}set(pl.pan,-v.width/100);set(pr.pan,v.width/100);set(wet.gain,v.mix/100*1.1);set(dirt.gain,m===2?.25:1);set(cl.gain,m===2?.8:0);set(wob.d.gain,m===1?.0011:0);set(dep.gain,-v.duck/100*.9)};break}
 case 'space':{ /* eight delay lines in a ring that feed each other evenly (a lossless mix; the filters' Q is in dB, below -3 = never louder than 1, so the ring cannot run away), so the tail can be of any length, or endless when frozen */
  const T=[.0311,.0373,.0431,.0503,.0571,.0641,.0709,.0797],pre=ac.createDelay(.3),gate=g(1),wet=g(0),dry=g(1),hp=f('highpass',110,.5),sum=g(-2/8);
  ch(i,hp,pre,gate);ch(i,dry,o);const ls=T.map((t,n)=>{const d=ac.createDelay(.6),lp=f('lowpass',7000,-6),fb=g(.8),inn=g(n%2?-.35:.35),p=ac.createStereoPanner();d.channelCount=1;d.channelCountMode='explicit';p.pan.value=(n%2?1:-1)*(.35+.09*n);ch(gate,inn,d,lp,fb);fb.connect(d);fb.connect(sum);ch(lp,p,wet);return {d,lp,fb,t}});ls.forEach(l=>sum.connect(l.d));wet.connect(o);
  X.set=v=>{const k=.5+v.size/100*3.2,sec=.6*22**(v.decay/100),fz=v.frz|0;ls.forEach(l=>{const t=Math.min(.58,l.t*k);set(l.d.delayTime,t,.12);set(l.fb.gain,fz?1:10**(-3*t/sec),.02);set(l.lp.frequency,fz?20000:1400*9**(v.tone/100),.02)});
   set(gate.gain,fz?0:1,.02);set(pre.delayTime,v.pre/100*.25,.05);set(wet.gain,v.mix/100*.9);set(dry.gain,1-Math.max(0,v.mix-50)/100*1.4)};break}
 default:ch(i,o);X.set=()=>{}}
 return X}

function reverbIR(ac,mode,sec){const sr=ac.sampleRate,len=Math.floor(sr*sec),b=ac.createBuffer(2,len,sr);
 for(let c=0;c<2;c++){const y=b.getChannelData(c);let lp=0;const damp=mode===1?.15:mode===2?.35:.45;
  for(let n=0;n<len;n++){const t=n/sr,a=Math.min(.95,damp+t*.25);lp=lp*a+(Math.random()*2-1)*(1-a);let s=lp*Math.exp(-6.9*t/sec);
   if(mode===2)s=s*.7+.35*Math.sin(2*Math.PI*(1800-900*Math.min(1,t*6))*t+c)*Math.exp(-6.9*t/sec)*(Math.sin(2*Math.PI*11*t)>.0?1:.6); /* spring: a little metallic 'boing' */
   y[n]=s*(t<.004&&mode!==2?t/.004:1)*(mode===0?1.6:1.1)}}return b}

/* ---------- board UI ---------- */
let uid=Date.now()%100000;
export function defaults(key){const P=PEDALS[key],v={};P.k.forEach(k=>v[k.k]=k.d);if(P.sw)v[P.sw.k]=P.sw.d;if(P.sw2)v[P.sw2.k]=P.sw2.d;return v}
export function newPedal(key){return {u:'p'+(uid++).toString(36),k:key,on:1,v:defaults(key)}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* el: the board's element; get(): the current part's pedal list; changed(rewire): store + apply */
export function initBoard(el,get,changed,partName,pv={on:()=>false,set:()=>false}){
 const knob=(p,k)=>{const v=p.v[k.k]??k.d;return `<div class="pkn"><div class="pdk" role="slider" tabindex="0" aria-label="${esc(PEDALS[p.k].n+' '+k.l)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" data-u="${p.u}" data-k="${k.k}" data-d="${k.d}" style="--a:${(v-50)*2.7}deg" title="${esc(k.l)}: ${v} (drag up/down, double-click: default)"></div><span>${esc(k.l)}</span></div>`};
 const slider=(p,k)=>{const v=p.v[k.k]??k.d;return `<label class="psl" title="${esc(k.l)}: ${((v-50)*.24).toFixed(1)} dB (double-click: 0)"><input type="range" min="0" max="100" value="${v}" data-u="${p.u}" data-k="${k.k}" data-d="${k.d}" aria-label="${esc('10-band EQ '+k.l)}"><span>${esc(k.l)}</span></label>`};
 const draw=()=>{const L=get(),opts=GROUPS.map(([g,ks])=>`<optgroup label="${g}">${ks.map(k=>`<option value="${k}">${PEDALS[k].n}${PEDALS[k].own?':':'-style'} ${PEDALS[k].s}</option>`).join('')}</optgroup>`).join('');
  const cat=`<div class="pcat" aria-label="All pedals: click one to put it on the board">${GROUPS.map(([g,ks])=>`<div class="pcg"><b>${g}</b>${ks.map(k=>`<button type="button" class="pcp" data-addk="${k}" style="--pc:${PEDALS[k].c};--pt:${PEDALS[k].t}" title="${esc(PEDALS[k].tip)}"><i></i><span>${esc(PEDALS[k].n)}<small>${esc(PEDALS[k].s)}</small></span></button>`).join('')}</div>`).join('')}</div>`;
  el.innerHTML=cat+`<div class="pbhead"><b>Pedalboard</b><span class="pbsub">MXR-style pedals for ${esc(partName())}. Signal goes left to right, into the amp.</span><select id="pedAdd" aria-label="Add a pedal"><option value="">Add pedal…</option>${opts}</select><button type="button" class="pblisten${pv.on()?' on':''}" data-pv="1" title="While the music is stopped, the instrument plays a bar over and over through these pedals">${pv.on()?'■ Stop listening':'▶ Listen'}</button></div>`+
  `<div class="pbrow">${L.length?L.map((p,ix)=>{const P=PEDALS[p.k];if(!P)return '';return `<div class="ped${p.on?' on':''}${p.trial?' trial':''}${P.eq?' wide':''}" data-u="${p.u}" style="--pc:${P.c};--pt:${P.t}" title="${esc(P.tip)}">
   <div class="pctl">${P.eq?`<div class="peq">${P.k.map(k=>slider(p,k)).join('')}</div>`:`<div class="pks n${P.k.length}">${P.k.map(k=>knob(p,k)).join('')}</div>`}</div>
   ${P.sw?`<button type="button" class="psw" data-u="${p.u}" data-sw="${P.sw.k}" title="${esc(P.sw.l)} switch">${esc(P.sw.l)}: <b>${esc(P.sw.o[p.v[P.sw.k]|0])}</b></button>`:''}${P.sw2?`<button type="button" class="psw" data-u="${p.u}" data-sw="${P.sw2.k}" title="${esc(P.sw2.l)} switch">${esc(P.sw2.l)}: <b>${esc(P.sw2.o[p.v[P.sw2.k]|0])}</b></button>`:''}
   <div class="pname">${esc(P.n)}<small>${esc(P.s)}</small></div>
   <div class="pfoot"><i class="pled" aria-hidden="true"></i><button type="button" class="pfs" data-u="${p.u}" aria-pressed="${!!p.on}" aria-label="${esc(P.n)} on/off" title="Footswitch: ${p.on?'on':'off'}"></button></div>
   ${p.trial?`<div class="ptry"><span>Trying it</span><button type="button" data-keep="${p.u}" title="Keep this pedal on the board with these settings">Keep</button><button type="button" data-rm="${p.u}" title="Take it off again">Remove</button></div>`:''}<div class="pmv"${p.trial?' hidden':''}><button type="button" data-mv="-1" data-u="${p.u}" title="Move earlier in the chain"${ix?'':' disabled'}>◀</button><button type="button" data-rm="${p.u}" title="Take off the board">✕</button><button type="button" data-mv="1" data-u="${p.u}" title="Move later in the chain"${ix<L.length-1?'':' disabled'}>▶</button></div></div>`}).join('<i class="pcab" aria-hidden="true"></i>'):`<p class="pbempty">No pedals yet. Pick one in Add pedal: it lands where a guitarist would put it (compressor first, drive, filter, modulation, then delay and reverb).</p>`}</div>`};
 const find=u=>get().find(p=>p.u===u);
 const setV=(u,k,v,elx)=>{const p=find(u);if(!p)return;v=Math.max(0,Math.min(100,Math.round(v)));p.v[k]=v;if(elx?.classList.contains('pdk')){elx.style.setProperty('--a',(v-50)*2.7+'deg');elx.setAttribute('aria-valuenow',v);elx.title=elx.title.replace(/: \d+ /,': '+v+' ')}changed(false)};
 const add=k=>{if(!PEDALS[k])return;const L=get(),c=PEDALS[k].cat;let at=L.findIndex(p=>(PEDALS[p.k]?.cat??9)>c);if(at<0)at=L.length;const np=newPedal(k);np.trial=1;L.forEach(p=>{if(p.trial)p.trial=0});L.splice(at,0,np);pv.set(true);draw();changed(true)};
 el.addEventListener('change',e=>{if(e.target.id==='pedAdd'&&e.target.value)add(e.target.value)});
 el.addEventListener('input',e=>{const t=e.target;if(t.dataset.u&&t.type==='range'){setV(t.dataset.u,t.dataset.k,+t.value);t.parentNode.title=t.parentNode.title.replace(/: [-\d.]+ dB/,': '+((t.value-50)*.24).toFixed(1)+' dB')}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const L=get();
  if(b.dataset.addk){add(b.dataset.addk);return} /* the catalogue: one click puts the pedal on the board (on trial: Keep or Remove) */
  if(b.dataset.pv){pv.set(!pv.on());draw();return}
  if(b.dataset.keep){const p=find(b.dataset.keep);if(p)delete p.trial;pv.set(false);draw();changed(true);return}
  if(b.classList.contains('pfs')){const p=find(b.dataset.u);p.on=p.on?0:1;b.setAttribute('aria-pressed',!!p.on);b.closest('.ped').classList.toggle('on',!!p.on);b.title='Footswitch: '+(p.on?'on':'off');changed(true)}
  else if(b.dataset.sw){const p=find(b.dataset.u),P=PEDALS[p.k],W=P.sw2?.k===b.dataset.sw?P.sw2:P.sw;p.v[W.k]=((p.v[W.k]|0)+1)%W.o.length;b.querySelector('b').textContent=W.o[p.v[W.k]];changed(false)}
  else if(b.dataset.rm){const ix=L.findIndex(p=>p.u===b.dataset.rm);if(ix>=0){if(L[ix].trial)pv.set(false);L.splice(ix,1)}draw();changed(true)}
  else if(b.dataset.mv){const ix=L.findIndex(p=>p.u===b.dataset.u),j=ix+(+b.dataset.mv);if(ix>=0&&j>=0&&j<L.length){[L[ix],L[j]]=[L[j],L[ix]];draw();changed(true)}}});
 el.addEventListener('dblclick',e=>{const t=e.target.closest('.pdk,input[type=range]');if(!t?.dataset.u)return;if(t.type==='range'){t.value=t.dataset.d;t.dispatchEvent(new Event('input',{bubbles:true}))}else setV(t.dataset.u,t.dataset.k,+t.dataset.d,t)});
 let drag=null;
 el.addEventListener('pointerdown',e=>{const t=e.target.closest('.pdk');if(!t)return;e.preventDefault();t.setPointerCapture(e.pointerId);t.focus();drag={t,y:e.clientY,v:+t.getAttribute('aria-valuenow')}});
 el.addEventListener('pointermove',e=>{if(!drag)return;const v=drag.v+(drag.y-e.clientY)*(e.shiftKey?.2:.6);setV(drag.t.dataset.u,drag.t.dataset.k,v,drag.t)});
 const end=()=>{drag=null};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 el.addEventListener('wheel',e=>{const t=e.target.closest('.pdk');if(!t)return;e.preventDefault();setV(t.dataset.u,t.dataset.k,+t.getAttribute('aria-valuenow')+(e.deltaY<0?2:-2),t)},{passive:false});
 el.addEventListener('keydown',e=>{const t=e.target.closest('.pdk');if(!t)return;const d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();setV(t.dataset.u,t.dataset.k,+t.getAttribute('aria-valuenow')+d*(e.shiftKey?10:2),t)});
 return {draw}}

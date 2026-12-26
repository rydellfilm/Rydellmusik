/* Studio processors for the mixer (Dec 12): our own takes on classic studio gear, built only from Web Audio nodes.
   Descriptive names only, no brand models. Every unit is built the first time it is used and is unplugged while it is off,
   so an untouched channel costs nothing extra (see the perf rule: Chrome keeps computing anything that is still connected).

   Per channel, between the compressor and the pan, an insert slot holds (in this order):
     precision cuts (low cut / high cut, 24 dB per octave), a dynamic EQ band, a console colour (E-console snap or 73 thickness),
     a saturation unit with five circuits, and a bus "glue" compressor with an optional output transformer.
   The master has the same slot (glue only in the UI). A shared vintage reverb (70s / 80s / Now; plate, hall, room, chamber) is fed by per-channel sends.
   Values live in S.mx[id] as offsets from a default, so 0 (or a missing key) is always the default. */
export function makeStudio(ac,{bplug,extra}){ /* extra: more insert units, for example the vocal effects (src/vocalfx.js): {units, order:{early,late}} */
 /* Chrome's compressor adds its own make-up (about 0.55 x the gain it takes at full scale): take most of it back, so the glue holds the level instead of jumping up */
 const GLMK=(a,R)=>10**(-a*.3*(1-1/R)*.40/20);
 const filt=(t,f,q=.7,g=0)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.gain.value=g;return b};
 const G=v=>{const g=ac.createGain();g.gain.value=v;return g};
 const plug=(a,b,on)=>{try{on?a.connect(b):a.disconnect(b)}catch(e){}};
 const SM=(p,v,tc=.03)=>p.setTargetAtTime(v,ac.currentTime,tc);
 const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]};
 const V=(x,k,d)=>d+(+x[k]||0);

 /* circuits: transfer functions. Odd harmonics from symmetric curves, even harmonics (warmth) from asymmetric ones */
 const CIR={
  tape:x=>Math.tanh(x),
  triode:x=>x>=0?Math.tanh(x):Math.tanh(.6*x)/.6,
  pentode:x=>{const f=y=>y/Math.pow(1+Math.abs(y)**2.5,.4);return f(x+.2)-f(.2)},
  trans:x=>{const a=Math.abs(x);return Math.sign(x)*(a<.6?a:.6+.4*Math.tanh((a-.6)/.4))},
  diode:x=>x>=0?(1-Math.exp(-2*x))/2:-(1-Math.exp(x)),
  e:x=>Math.tanh(x),
  n73:x=>x>=0?Math.tanh(x):Math.tanh(.8*x)/.8,
  iron:x=>x>=0?Math.tanh(x):Math.tanh(.75*x)/.75,
  steel:x=>{const a=Math.abs(x);return Math.sign(x)*(a<.7?a:.7+.3*Math.tanh((a-.7)/.3))}};
 /* (Web Audio lowpass/highpass Q is in dB: -5.34 and 2.33 dB are the two Butterworth stages, 24 dB per octave) */
 /* a curve keeps a -22 dBFS signal at the same level (so turning drive up adds colour, not loudness) and never goes past full scale */
 const CC={};function curve(c,g){g=Math.round(g*20)/20;const key=c+g;if(CC[key])return CC[key];const f=CIR[c],n=2048,a=new Float32Array(n);let m=0;
  for(let i=0;i<n;i++){const x=i/(n-1)*2-1;a[i]=f(g*x);m=Math.max(m,Math.abs(a[i]))}const nz=Math.min(.08/(Math.abs(f(g*.08))||1e-6),.98/(m||1));for(let i=0;i<n;i++)a[i]*=nz;return CC[key]=a}
 const shaper=(c,g,os='4x')=>{const s=ac.createWaveShaper();s.oversample=os;s.curve=curve(c,g);s._c=c;s._g=g;return s};
 const reshape=(s,c,g)=>{if(s._c===c&&Math.abs(s._g-g)<.05)return;s._c=c;s._g=g;s.curve=curve(c,g)};

 /* the units. Each is {i, o, set(x)}; the key also carries the mode, so changing mode builds (once) and swaps in the other unit */
 const UNIT={
  hp(){const a=filt('highpass',30,-5.34),b=filt('highpass',30,2.33);chain(a,b);return{i:a,o:b,set(x){const f=V(x,'hp',0);SM(a.frequency,f);SM(b.frequency,f)}}},
  lp(){const a=filt('lowpass',18000,-5.34),b=filt('lowpass',18000,2.33);chain(a,b);return{i:a,o:b,set(x){const f=V(x,'lp',0);SM(a.frequency,f);SM(b.frequency,f)}}},
  /* dynamic EQ band: a bell whose gain follows how loud that band is above the threshold (negative range = tame it only when it gets loud) */
  dyn(){const i=G(1),o=G(1),bp=filt('bandpass',2500,1.5),vg=G(0),rc=ac.createWaveShaper(),env=filt('lowpass',9,.5),sc=G(0);i.connect(o);chain(i,bp,vg,o);chain(bp,rc,env,sc);sc.connect(vg.gain);let thr=null;
   /* the band is added to (or taken from) the straight signal: a bell, cheap enough to follow the level sample by sample */
   return{i,o,set(x){const f=V(x,'df',2500),q=V(x,'dq',1.5),t=V(x,'dt',-24),r=V(x,'dg',0);SM(bp.frequency,f);SM(bp.Q,q);SM(sc.gain,10**(r/20)-1);
    if(t!==thr){thr=t;const T=10**(t/20),n=1024,c=new Float32Array(n);for(let j=0;j<n;j++){const a=Math.abs(j/(n-1)*2-1);c[j]=Math.min(1,Math.max(0,a-T)/(T*3))}rc.curve=c}}}},
  /* E-console snap: tight low end, a forward upper mid and a crisp top, odd-harmonic clipping */
  'con:e'(){const i=filt('highpass',28,-3),pk=filt('peaking',3200,1.1,0),hs=filt('highshelf',10000,.7,0),sh=shaper('e',1,'2x');chain(i,pk,hs,sh);
   return{i,o:sh,set(x){const k=V(x,'cd',50)/100;SM(pk.gain,k*2.5);SM(hs.gain,k*1.5);reshape(sh,'e',1+k*3)}}},
  /* 73 thickness: transformer weight in the low mids, a soft presence lift, silky top; even harmonics */
  'con:73'(){const i=filt('lowshelf',110,.7,0),pk=filt('peaking',1600,.9,0),hs=filt('highshelf',12000,.7,0),sh=shaper('n73',1,'2x'),dc=filt('highpass',16,.7),lp=filt('lowpass',18500,.6);chain(i,pk,hs,sh,dc,lp);
   return{i,o:lp,set(x){const k=V(x,'cd',50)/100;SM(i.gain,k*3);SM(pk.gain,k);SM(hs.gain,k*2);reshape(sh,'n73',1+k*4)}}},
  /* saturation unit: drive into one of five circuits, tilt tone, dry / wet mix */
  sat(c){const i=G(1),dry=G(0),wet=G(1),sh=shaper(c,2),dc=filt('highpass',16,.7),ls=filt('lowshelf',300,.7,0),hs=filt('highshelf',3000,.7,0),lp=filt('lowpass',c==='tape'?12500:19000,.6),o=G(1);
   chain(i,sh,dc,ls,hs,lp,wet,o);chain(i,dry,o);if(c==='tape'){const b=filt('lowshelf',90,.7,1.5);lp.disconnect();chain(lp,b,wet)}
   return{i,o,set(x){const d=V(x,'sd',40)/100,t=V(x,'st',0),m=V(x,'sdm',100)/100;reshape(sh,c,1+d**1.5*(c==='tape'||c==='triode'?14:24));SM(ls.gain,-t*.12);SM(hs.gain,t*.12);SM(wet.gain,m);SM(dry.gain,1-m)}}},
  /* bus glue: a slow, gentle compressor that makes a group sound like one, with an optional output transformer (Iron = warm, Steel = edge) */
  glue(t){const cp=ac.createDynamicsCompressor(),mk=G(1);cp.knee.value=4;chain(cp,mk);let o=mk;
   if(t){const sh=shaper(t,t==='iron'?1.6:2.2,'2x'),eq=t==='iron'?filt('lowshelf',60,.7,.8):filt('highshelf',9000,.7,.6);chain(mk,sh,eq);o=eq}
   return{i:cp,o,cp,set(x){const a=V(x,'gl',0),R=+x.gr||4,th=-a*.3;SM(cp.threshold,th);SM(cp.ratio,R);cp.attack.value=(+x.ga||10)/1000;cp.release.value=x.grl?+x.grl:.3;SM(mk.gain,GLMK(a,R))}}}};
 Object.assign(UNIT,extra?.units);const XO=extra?.order;
 const ORDER=x=>[x.hp>0&&'hp',x.lp>0&&'lp',...(XO?.early(x)||[]),+x.dg&&'dyn',x.con&&'con:'+x.con,x.sat&&CIR[x.sat]&&'sat:'+x.sat,...(XO?.late(x)||[]),+x.gl>0&&'glue:'+(x.gt||'')].filter(Boolean);

 /* an insert slot between src and dst. Idle it is a single gain. Changing which units are in is crossfaded through the straight path, so nothing clicks */
 function slot(src,dst){const dry=G(1),wet=G(0);src.connect(dry);dry.connect(dst);wet.connect(dst);const U={};let sig='',ver=0,pairs=[],wired=false;
  const xf=on=>{const t=ac.currentTime+.005;[[wet,on?1:0],[dry,on?0:1]].forEach(([g,v])=>{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(1-v,t);g.gain.linearRampToValueAtTime(v,t+.025)})};
  const wire=L=>{pairs=[];let a=src;L.forEach(u=>{pairs.push([a,u.i]);a=u.o});pairs.push([a,wet]);pairs.forEach(([a,b])=>plug(a,b,1));wired=true};
  const unwire=()=>{pairs.forEach(([a,b])=>plug(a,b,0));pairs=[];wired=false};
  return{U,outs:[dry,wet],apply(x){x=x||{};const keys=ORDER(x),L=keys.map(k=>{if(!U[k]){const [n,m]=k.split(':');U[k]=(UNIT[k]||UNIT[n])(m)}return U[k]});L.forEach(u=>u.set(x));const s=keys.join();if(s===sig)return;sig=s;const v=++ver;
   if(!wired){if(L.length){wire(L);xf(1)}return}
   xf(0);setTimeout(()=>{if(v!==ver)return;unwire();if(L.length){wire(L);xf(1)}},60)},
   get sig(){return sig},get wired(){return wired},
   reduction(){const g=Object.entries(U).find(([k])=>k.startsWith('glue')&&sig.includes(k));return g?g[1].cp.reduction:0}}}

 /* vintage reverb: one shared bus. Mode sets the era (70s = dark and grainy, 80s = bright and dense, Now = smooth); type sets the space */
 let VB=null;const IRC={};
 function ir(mode,type,dec){const key=mode+type+dec;if(IRC[key])return IRC[key];const sr=ac.sampleRate,T=Math.max(.3,dec),len=Math.floor(Math.min(9,T*1.2+.15)*sr),b=ac.createBuffer(2,len,sr);
  const M={'70s':{hr:.38,hold:3,hi:.7},'80s':{hr:.85,hold:1,hi:1.1},now:{hr:.6,hold:1,hi:1}}[mode]||{hr:.85,hold:1,hi:1.1};
  const Y={plate:{att:.003,er:0},hall:{att:.05,er:6},room:{att:.008,er:8},chamber:{att:.02,er:5}}[type]||{att:.003,er:0};
  const a=Math.exp(-2*Math.PI*1600/sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lo=0,w=0;
   for(let n=0;n<len;n++){if(n%M.hold===0)w=Math.random()*2-1;lo+=(1-a)*(w-lo);const hi=w-lo,t=n/sr;d[n]=(lo*Math.exp(-6.9*t/T)+hi*M.hi*Math.exp(-6.9*t/(T*M.hr)))*Math.min(1,t/Y.att)}
   for(let e=0;e<Y.er;e++){const t=(type==='room'?.004:.008)+Math.random()*(type==='room'?.03:.06),n=Math.floor(t*sr);if(n<len)d[n]+=(e%2?-1:1)*(.9-e*.08)}}
  return IRC[key]=b}
 function verb(out){if(VB)return VB;const i=G(1),pre=ac.createDelay(.2),hp=filt('highpass',200,.7),cv=ac.createConvolver(),lp=filt('lowpass',11000,.7),hs=filt('highshelf',5000,.7,0),o=G(.9);
  chain(i,pre,hp,cv,lp,hs,o);VB={i,pre,hp,cv,lp,hs,o,key:'',out};return VB}
 /* cfg = S.mx.vv: m mode, t type, d decay offset from 2.2 s. on = any channel sends to it; otherwise the bus rests unplugged */
 function verbSet(cfg,on){if(!VB)return;cfg=cfg||{};const m=cfg.m||'80s',t=cfg.t||'plate',d=Math.round(V(cfg,'d',2.2)*10)/10,key=m+t+d;
  if(on&&key!==VB.key){VB.key=key;VB.cv.buffer=ir(m,t,d)}
  SM(VB.pre.delayTime,{plate:.006,hall:.028,room:.003,chamber:.014}[t]||.006);SM(VB.hp.frequency,m==='70s'?260:180);SM(VB.lp.frequency,{'70s':6200,'80s':11500,now:16000}[m]||11500);SM(VB.hs.gain,m==='80s'?2:0);
  bplug(VB,'v',on,[[VB.i,VB.pre]],[VB.o,VB.out],d*1.2+.5)}
 return{slot,verb,verbSet,curve,ORDER,ir}}

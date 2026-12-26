// Vocal effects in the mixer (Dary, Dec 26: "låt mig få effekter för vocals i mixern, ex echo men alla du vet kan vara bra").
// For every channel that carries singing: the vocals of a loaded song and the vocal tracks of a separated song.
// Two kinds:
//   inserts, in the channel's own insert slot (studio.js): de-esser, air, sound (telephone, radio, megaphone, lo-fi, underwater), movement (chorus, flanger, phaser, tremolo, auto-pan)
//   beside the voice: doubling, echo in time with the song, reverb. The voice itself is never touched by these, they are only added to it.
// Low cut, Compressor and Warmth on the panel are the channel's own controls (hp, comp, sat), so there is one of each, not two.
// Nothing is built before it is used, and what is off is unplugged (perf rule), so untouched vocals play exactly as recorded.
// Settings live in S.mx[channel id], as offsets from the defaults like the other studio settings, so they are saved with the song:
//   de air | tel tla | mov mva mvs | dbl | ve vet vef vtn vep vdk | vr vrt vrd vrp | vg (level, dB) | fxp (which ready-made setting) fxoff (1 = all of it bypassed)

import {longConv,plainConv,offline} from './longconv.js';
export const VDEF={tla:100,mva:50,mvs:40,vef:35,vtn:4000,vdk:0,vrd:2,vrp:20,sd:40,sdm:100,vg:0};
export const VTIME=[['','Dotted 1/8 (classic)'],['1/8','1/8 note'],['1/4','1/4 note'],['1/4d','Dotted 1/4'],['1/2','1/2 note'],['1/16','1/16 note'],['1/8t','1/8 triplet'],['slap','Slapback (0.11 s)']];
const BEATS={'':.75,'1/8':.5,'1/4':1,'1/4d':1.5,'1/2':2,'1/16':.25,'1/8t':1/3};
export const vTime=(k,bpm)=>k==='slap'?.11:Math.min(2.9,60/(bpm||100)*(BEATS[k]??.75));
export const VSOUND=[['','Normal'],['tel','Telephone'],['radio','Old radio'],['mega','Megaphone'],['lofi','Lo-fi cassette'],['water','Underwater']];
export const VMOVE=[['','Off'],['chorus','Chorus'],['flanger','Flanger'],['phaser','Phaser'],['trem','Tremolo'],['pan','Side to side']];
export const VSPACE=[['','Plate (studio classic)'],['room','Room'],['hall','Hall'],['chamber','Chamber']];
/* the keys that belong to the vocal effects, and the ones the panel shares with the rest of the channel */
export const VKEYS=['de','air','tel','tla','mov','mva','mvs','dbl','ve','vet','vef','vtn','vep','vdk','vr','vrt','vrd','vrp','vg'];
/* manual pitch (Dary, Dec 26: "låt mig ändra pitch manuellt på vocals"): half steps, cents, and vpk 1 = the voice's own character moves along. The stretcher in song.js does it, so the tempo stays.
   Not part of VKEYS: it is a change of the tune, not an effect. A ready-made setting and Effects off leave it alone */
export const VPITCH=['vpt','vpc','vpk'];
export const pitchOf=x=>{const st=Math.max(-12,Math.min(12,+x?.vpt||0))+Math.max(-50,Math.min(50,+x?.vpc||0))/100;return {st,keep:!x?.vpk}};
export const VSHARED=['hp','comp','cs','ca','cr','cq','ck','sat','sd','sdm'];
/* ready-made settings, in real values (v() turns them into offsets). Levels are matched so that picking one changes the sound, not the loudness (tools/vocalfx-check.cjs) */
const LEVEL={hp:90,comp:32,cs:'vocal',ca:-4,cr:50,cq:3};
export const VPRE=[
 ['Natural polish','Even and clear, with a little room. A good start for most songs',{...LEVEL,de:35,air:25,vr:14,vrd:1.4,vg:-3.5}],
 ['Radio pop','Close, bright and wide',{...LEVEL,hp:110,comp:50,de:50,air:50,dbl:30,ve:12,vet:'1/8',vef:20,vdk:70,vr:16,vrd:1.6,vg:-4.5}],
 ['Echo in time','Clear repeats that step back while you sing',{...LEVEL,comp:25,ve:40,vef:42,vdk:65,vr:8,vg:-3}],
 ['Slapback','One short repeat, like 1950s rock and roll',{...LEVEL,sat:'tape',sd:30,ve:45,vet:'slap',vef:8,vtn:3200}],
 ['Ping-pong','Repeats that jump between left and right',{...LEVEL,comp:25,ve:45,vet:'1/8',vep:'pp',vef:50,vdk:50,vr:10,vg:-3.5}],
 ['Ballad hall','A big, soft hall around the voice',{...LEVEL,de:40,air:30,ve:12,vet:'1/4',vef:25,vdk:60,vr:38,vrt:'hall',vrd:3.2,vrp:45,vg:-3.5}],
 ['Dream','Floating and wide, with long echoes',{...LEVEL,de:45,air:40,dbl:45,mov:'chorus',mva:35,ve:35,vet:'1/4d',vep:'pp',vef:50,vtn:2600,vr:42,vrt:'hall',vrd:4.5,vg:-6}],
 ['Dub echo','Dark repeats that go on for a long time',{...LEVEL,comp:25,ve:55,vef:68,vtn:1600,vr:12,vrt:'chamber',vg:-4}],
 ['Thick double','The voice sung twice, left and right',{...LEVEL,comp:40,de:35,dbl:70,vr:10,vrd:1.2,vg:-6.5}],
 ['Warm and close','Tube warmth and almost no room',{...LEVEL,hp:70,comp:45,de:30,sat:'triode',sd:35,vr:6,vrt:'room',vrd:.7,vg:-1.5}],
 ['Telephone','Thin and small, as on a phone line',{comp:40,cs:'vocal',ca:-4,cr:50,cq:3,tel:'tel'}],
 ['Old radio','A worn tube radio in a small room',{comp:40,cs:'vocal',ca:-4,cr:50,cq:3,tel:'radio',vr:10,vrt:'room',vrd:.6}],
 ['Megaphone','Shouted through a horn outdoors',{comp:50,cs:'vocal',ca:-4,cr:50,cq:3,tel:'mega',ve:22,vet:'slap',vef:20}]];
/* how a real value is stored: the offset from its default; low cut, amounts and choices are stored as they are */
export const vStore=(k,v)=>typeof v==='number'&&VDEF[k]!=null?Math.round((v-VDEF[k])*1000)/1000:v;
export const presetValues=n=>{const p=VPRE.find(x=>x[0]===n);const o={};for(const [k,v] of Object.entries(p?.[2]||{}))o[k]=vStore(k,v);return o};
/* bypassed: the channel plays as if none of the panel's effects were set */
export const heard=x=>{if(!x||!x.fxoff)return x;const o={...x};for(const k of [...VKEYS,...VSHARED])delete o[k];return o};

export function makeVocalFx(ac,{bplug}){
 const G=v=>{const g=ac.createGain();g.gain.value=v;return g};
 const filt=(t,f,q=.7,g=0)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.gain.value=g;return b};
 const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]};
 const SM=(p,v,tc=.03)=>p.setTargetAtTime(v,ac.currentTime,tc);
 const V=(x,k)=>VDEF[k]+(+x[k]||0),A=(x,k)=>Math.max(0,Math.min(100,+x[k]||0))/100;
 const lfo=(hz,depth,...to)=>{const o=ac.createOscillator(),d=G(depth);o.frequency.value=hz;o.connect(d);to.forEach(p=>d.connect(p));o.start();return {o,d}}; /* slow movement of a control only, never a sound */
 const curve=f=>{const n=2048,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i/(n-1)*2-1);return a};
 const shaper=(f,os='none')=>{const s=ac.createWaveShaper();s.oversample=os;s.curve=curve(f);return s};
 /* how loud a signal is, 0..1: 0 below T, 1 from 4 x T */
 const follow=(T,hz)=>{const s=shaper(x=>Math.min(1,Math.max(0,(Math.abs(x)-T)/(3*T)))),l=filt('lowpass',hz,.5);s.connect(l);return {i:s,o:l,T(v){s.curve=curve(x=>Math.min(1,Math.max(0,(Math.abs(x)-v)/(3*v))))}}};

 const units={
  /* de-esser: a shelf over the s-sounds that is pulled down only while they are strong */
  dess(){const sh=filt('highshelf',5200,.7,0),d=filt('highpass',5500,.7),d2=filt('highpass',5500,.7),e=follow(.02,45),r=G(0),i=G(1);i.connect(sh);chain(i,d,d2,e.i);chain(e.o,r);r.connect(sh.gain);let was=null;
   return{i,o:sh,set(x){const a=A(x,'de');SM(r.gain,-(4+a*12)*Math.min(1,a*4));if(a!==was){was=a;e.T(10**((-26-a*16)/20))}}}},
  /* air: breath and closeness */
  air(){const p=filt('peaking',3600,.8,0),s=filt('highshelf',9500,.6,0),t=G(1);chain(p,s,t);return{i:p,o:t,set(x){const a=A(x,'air');SM(p.gain,a*2.5);SM(s.gain,a*8);SM(t.gain,1-a*.12)}}},
  /* a whole other sound. Amount blends it with the voice as it is */
  tel(m){const i=G(1),o=G(1),dry=G(0),wet=G(1),P={
    tel:{hp:420,lp:3100,pk:[1700,1,5],dr:3,g:1.25},radio:{hp:220,lp:4300,pk:[1200,.7,4],dr:5,g:.95},mega:{hp:600,lp:4200,pk:[1900,1.6,9],dr:9,g:1.6},lofi:{hp:110,lp:5200,pk:[700,.6,1.5],dr:2.4,g:.95},water:{hp:40,lp:520,pk:[260,.8,3],dr:1,g:.9}}[m]||{hp:420,lp:3100,pk:[1700,1,5],dr:3,g:1.2};
   const n=.08,f=x=>Math.tanh(P.dr*(x+(m==='radio'?.05:0)))-Math.tanh(P.dr*(m==='radio'?.05:0)),nz=n/Math.abs(f(n)),h=filt('highpass',P.hp,-5.34),h2=filt('highpass',P.hp,2.33),l=filt('lowpass',P.lp,-5.34),l2=filt('lowpass',P.lp,2.33),pk=filt('peaking',P.pk[0],P.pk[1],P.pk[2]),s=shaper(x=>f(x)*nz,'2x'),dc=filt('highpass',30,.7),mk=G(P.g);
   let a=h2;chain(i,h,h2);if(m==='lofi'){const w=ac.createDelay(.05);w.delayTime.value=.009;lfo(.6,.0009,w.delayTime);lfo(6.1,.00006,w.delayTime);a.connect(w);a=w}
   chain(a,pk,s,dc,l,l2,mk,wet,o);chain(i,dry,o);
   return{i,o,set(x){const w=Math.max(0,Math.min(1,V(x,'tla')/100));SM(wet.gain,Math.sin(w*Math.PI/2));SM(dry.gain,Math.cos(w*Math.PI/2))}}},
  mov(m){const i=G(1),o=G(1),sp=x=>.08*Math.pow(75,V(x,'mvs')/100); /* 0.08 to 6 times a second */const am=x=>Math.max(0,Math.min(1,V(x,'mva')/100));
   if(m==='chorus'){const dry=G(1),wet=G(.5);chain(i,dry,o);const L=[[-.8,.016,1],[.8,.023,1.19]].map(([p,b,k])=>{const d=ac.createDelay(.06),pn=ac.createStereoPanner();d.delayTime.value=b;pn.pan.value=p;chain(i,d,pn,wet);return {l:lfo(.5,.002,d.delayTime),k}});wet.connect(o);
    return{i,o,set(x){const a=am(x),hz=sp(x);SM(wet.gain,a*.75);SM(dry.gain,1-a*.25);L.forEach(({l,k})=>{SM(l.o.frequency,hz*k);SM(l.d.gain,Math.min(.0045,(.0008+a*.0016)/Math.max(.35,hz)))})}}}
   if(m==='flanger'){const dry=G(.8),wet=G(.5),d=ac.createDelay(.03),fb=G(.4),l=lfo(.3,.002,d.delayTime);d.delayTime.value=.0034;chain(i,dry,o);chain(i,d,wet,o);chain(d,fb,d);return{i,o,set(x){const a=am(x);SM(wet.gain,a*.8);SM(fb.gain,a*.65);SM(l.o.frequency,sp(x)*.6)}}}
   if(m==='phaser'){const dry=G(.9),wet=G(.5),ap=[0,1,2,3].map(()=>filt('allpass',900,.6)),l=lfo(.4,900,...ap.map(b=>b.detune));l.d.gain.value=1500;chain(i,dry,o);chain(i,...ap,wet,o);return{i,o,set(x){SM(wet.gain,am(x)*.75);SM(l.o.frequency,sp(x)*.8)}}}
   if(m==='pan'){const p=ac.createStereoPanner(),l=lfo(.4,.5,p.pan);chain(i,p,o);return{i,o,set(x){SM(l.d.gain,am(x));SM(l.o.frequency,sp(x)*.7)}}}
   const t=G(1),l=lfo(4,.3,t.gain);chain(i,t,o);return{i,o,set(x){const a=am(x);SM(t.gain,1-a*.4);SM(l.d.gain,a*.45);SM(l.o.frequency,sp(x)*2.2)}}}};
 units.trim=()=>{const g=G(1);return{i:g,o:g,set(x){SM(g.gain,10**((+x.vg||0)/20))}}}; /* level of the voice with its effects, before the echo and reverb branch off, so the balance stays */
 const order={early:x=>[+x.de>0&&'dess'],late:x=>[+x.air>0&&'air',x.tel&&'tel:'+x.tel,x.mov&&'mov:'+x.mov,+x.vg&&'trim']};

 /* the effects beside the voice. taps = the nodes that together carry the finished voice, dst = where the voice goes */
 function side(taps,dst){const X={};let src=null;
  const from=()=>{if(!src){src=G(1)}return src};
  function dbl(){const o=G(0);[[-.85,.0135,.31,.0011],[.85,.0215,.23,.0014]].forEach(([p,b,hz,dp])=>{const d=ac.createDelay(.06),pn=ac.createStereoPanner(),h=filt('highpass',160,.7);d.delayTime.value=b;lfo(hz,dp,d.delayTime);lfo(hz*2.7,dp*.22,d.delayTime);pn.pan.value=p;chain(o,h,d,pn);(o.outs=o.outs||[]).push(pn)});const e=G(1);o.outs.forEach(n=>n.connect(e));return {i:o,o:e}}
  /* echo: two delays. One feeds itself (straight repeats) or they feed each other (ping-pong). The filters sit in the loop, so every repeat is a little darker */
  function echo(){const i=G(0),h=filt('highpass',190,.7),mk=()=>{const d=ac.createDelay(3),l=filt('lowpass',4000,.5),p=ac.createStereoPanner();chain(d,l,p);return {d,l,p}},a=mk(),b=mk(),self=G(0),ab=G(0),ba=G(0),dk=G(1),e=follow(.015,3.5),dg=G(0);
   chain(i,h,a.d);chain(a.l,self,a.d);chain(a.l,ab,b.d);chain(b.l,ba,a.d);a.p.connect(dk);b.p.connect(dk);e.o.connect(dg);const o=G(1);dk.connect(o);return {i,o,a,b,self,ab,ba,dk,e,dg}}
  const verb=()=>{const i=G(0),pre=ac.createDelay(.3),h=filt('highpass',220,.7),l=filt('lowpass',11000,.6),o=G(1);chain(i,pre,h);l.connect(o);return {i,pre,h,l,o,cv:null,key:'',t:0}};
  function room(R,type,dec){const key=type+dec;if(key===R.key)return;const put=(c,g)=>{if(R.key!==key){c.off();return} /* another room was picked meanwhile */
    const t=ac.currentTime;g.connect(R.l);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.08);
    const old=R.cv;R.cv={c,g};if(old){old.g.gain.setValueAtTime(1,t);old.g.gain.linearRampToValueAtTime(0,t+.08);setTimeout(()=>{old.c.off();try{old.g.disconnect()}catch(e){}},200)}};
   const go=()=>{if(key===R.key)return;R.key=key;const g=G(0),b=ir('now',type,dec);if(offline(ac))put(plainConv(ac,b,R.h,g),g);else longConv(ac,b,R.h,g).then(c=>put(c,g))};
   clearTimeout(R.t);if(R.cv)R.t=setTimeout(go,180);else go()} /* a new room is faded in, and only once the slider rests */
  let any=false;
  return {X,apply(x,bpm){x=x||{};X.bpm=bpm;const D=A(x,'dbl'),E=A(x,'ve'),R=A(x,'vr'),on=!!(D||E||R);
    if(!on&&!src)return;from();
    if(on!==any){any=on;clearTimeout(X.t);if(on)taps.forEach(n=>{try{n.connect(src)}catch(e){}});else X.t=setTimeout(()=>{if(!any)taps.forEach(n=>{try{n.disconnect(src)}catch(e){}})},300)}
    if(D&&!X.d)X.d=dbl();if(X.d){SM(X.d.i.gain,D*.5);bplug(X.d,'d',D>0,[[src,X.d.i]],[X.d.o,dst],.3)}
    if(R&&!X.r)X.r=verb();
    if(E&&!X.e){X.e=echo()}
    if(X.r){if(R)room(X.r,x.vrt||'plate',Math.round(V(x,'vrd')*10)/10);SM(X.r.i.gain,R*1.1);SM(X.r.pre.delayTime,V(x,'vrp')/1000);bplug(X.r,'r',R>0,[[src,X.r.i]],[X.r.o,dst],V(x,'vrd')*1.2+.6)}
    if(X.e){const e=X.e,pp=x.vep==='pp',f=Math.max(0,Math.min(.85,V(x,'vef')/100)),tn=V(x,'vtn');SM(e.i.gain,E*(pp?.95:.8));SM(e.self.gain,pp?0:f);SM(e.ab.gain,pp?Math.max(.35,f):0);SM(e.ba.gain,pp?f:0);SM(e.a.p.pan,pp?-.9:0);SM(e.b.p.pan,pp?.9:0);
     const T=vTime(x.vet||'',bpm);[e.a,e.b].forEach(d=>{SM(d.d.delayTime,T,.05);SM(d.l.frequency,tn)});SM(e.dg.gain,-V(x,'vdk')/100);
     bplug(e,'k',E>0&&V(x,'vdk')>0,[[src,e.e.i]],[e.dg,e.dk.gain],1); /* listening for the voice costs something: only while the echo steps back for it */
     bplug(e,'e',E>0,[[src,e.i]],[e.o,dst],14);
     if(X.r&&!X.er){X.er=G(0);e.o.connect(X.er);X.er.connect(X.r.pre)}if(X.er)SM(X.er.gain,E&&R?R*.35:0)}},
   get on(){return any},tail(x){x=heard(x)||{};return Math.max(+x.vr>0?V(x,'vrd')+.2:0,+x.ve>0?Math.min(9,vTime(x.vet||'',X.bpm)*Math.max(1,Math.log(.03)/Math.log(Math.max(.02,V(x,'vef')/100)))):0)}}}
 let ir=()=>null;
 return {units,order,side,useIr(f){ir=f}}}

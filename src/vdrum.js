// Volca Drum-style drum machine (Dary, Dec 20 2026: "kan du lägga till en fet trummaskin Korg Volca Drum").
// A hand-picked exception to the no-synth rule, like the keyboard synths in src/vsynth.js: it is a synth drum machine,
// so it sounds ONLY while Dary switches it on in its own panel. It starts Off every time the app opens.
// Genres, presets, kits, songs, starters and the band never reach it, and it is not in the kit picker (tools/no-synth-check.mjs).
// Six parts, each with two layers (source: sine, saw, high-/low-/band-pass noise; modulator: decay, triangle LFO, random;
// envelope: AD, exponential, multi-peak), then drive, wave fold and bit reduction per part, a send into a waveguide resonator
// (tube or string), and a 16-step sequencer with accents, slices (ratchets) and per-step parameter locks (motion).
// It plays in time with the band (same grid and swing) and runs on its own clock when the band is stopped.
// Runs in an AudioWorklet (no OscillatorNode, so the oscillator guard in main.js stays strict) and is unplugged when silent.
import {ALONE,PARTS} from './rig.js';
import {synthReset} from './reset.js';
import './vdrum.css';
import {knob,seg,bindPanel} from './vsynth.js';

const PROC=`
/* tanh by one exp(): the same numbers, quicker than Math.tanh in the audio thread (Dec 21: the band crackled with Volca as the kit) */
const th=x=>{if(x>9)return 1;if(x<-9)return -1;const e=Math.exp(2*x);return (e-1)/(e+1)};
const TAU=6.283185307179586;
const blep=(t,dt)=>{if(t<dt){t/=dt;return t+t-t*t-1}if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1}return 0};
const fz=x=>20*Math.pow(2,x*10);
const sc=x=>x<-3?-1:x>3?1:x*(27+x*x)/(27+9*x*x);
class VD extends AudioWorkletProcessor{
 constructor(){super();this.sr=sampleRate;this.ev=[];this.idle=true;this.quiet=0;this.V=[];
  for(let i=0;i<6;i++)this.V.push(this.nv(i));
  this.wN=Math.ceil(this.sr/28)+8;this.wb=new Float32Array(this.wN);this.wi=0;this.wlp=0;this.dx=0;this.dy=0;
  this.g={wtype:0,wdec:.5,wtone:.5,wtune:.35,sat:.3,gain:1};
  this.port.onmessage=e=>{const d=e.data;if(d.g)Object.assign(this.g,d.g);
   if(d.upd){const v=this.V[d.upd.p];if(v&&v.on){v.q=d.upd.q;this.prep(v);const t=v.n/this.sr;for(let j=0;j<2;j++){const L=v.L[j],k=v.k[j];L.sg=-1;L.fc=0;L.oc=k.amt*4*Math.exp(-t/k.tau)}}}
   if(d.ev){for(const x of d.ev)this.ev.push(x);this.ev.sort((a,b)=>a.t-b.t);this.idle=false;this.quiet=0;this.got=(this.got||0)+1}
   if(d.panic){this.ev=[];for(const v of this.V)if(v)v.on=0;this.wb.fill(0);this.wlp=0}}}
 nv(i){return {idx:i,on:0,n:0,v:1,q:null,k:[],L:[{},{}],hc:0,hv:0,pan:[.707,.707]}}
 prep(v){const q=v.q;
  for(let j=0;j<2;j++){const l=q.l[j],A=.0005*Math.pow(600,l.att),D=.005*Math.pow(800,l.rel),eg=l.eg|0;
   v.k[j]={src:l.src|0,mod:l.mod|0,eg,lvl:l.lvl,f0:fz(l.pit),amt:l.amt,A,D,tau:.002*Math.pow(500,l.rate),lr:.5*Math.pow(2,l.rate*13),gap:.006+l.att*.03,dk:(eg===1?7:4.6)/D};
   const k=v.k[j],sr=this.sr;k.om8=Math.exp(-8/(sr*k.tau));let fc=k.f0;fc=fc<5?5:fc>sr*.45?sr*.45:fc;k.fc=fc;k.gc=Math.tan(Math.PI*fc/sr)} /* constants worked out once per hit, not per sample (Dec 21: the six-to-twelve-voice kit took half the audio time on Dary's laptop) */
  const pn=Math.max(-1,Math.min(1,q.pan||0));v.pan=[Math.cos((pn+1)*Math.PI/4),Math.sin((pn+1)*Math.PI/4)];
  v.dg=1+q.drive*10;v.dn=1/th(v.dg);v.fold=q.fold;v.bq=q.bit>0?Math.pow(2,14-q.bit*11):0;v.hold=q.bit>0?1+Math.floor(q.bit*q.bit*14):1;v.send=q.send;v.lvl=q.lvl}
 trig(x){if(!(x.p>=0&&x.p<32))return;const v=this.V[x.p]||(this.V[x.p]=this.nv(x.p));v.idx=x.o??(x.p<6?x.p:v.idx%6);v.on=1;v.n=0;v.v=x.v;v.q=x.q;this.prep(v);v.hc=0;
  for(let j=0;j<2;j++){const L=v.L[j];L.ph=0;L.lph=0;L.sh=Math.random()*2-1;L.a=0;L.b=0;L.on=v.k[j].lvl>0?1:0;L.sg=-1;L.fc=0;L.oc=v.k[j].amt*4;L.f=0;L.df=0;L.gg=0;L.dg=0}}
 env(k,t){if(k.eg===2){const g=k.gap;if(t<3*g){const b=Math.floor(t/g),u=t-b*g;return Math.exp(-u/(g*.3))*(1-.18*b)}return .7*Math.exp(-(t-3*g)*k.dk)}
  if(t<k.A)return k.eg===1?(t/k.A)*(t/k.A):t/k.A;return Math.exp(-(t-k.A)*k.dk)}
 envS(S,k,t){ /* the same curve as env(), stepped by one multiply a sample: exp() only where a segment starts */
  if(k.eg===2){const g=k.gap;let sg,u,tc,base;if(t<3*g){sg=Math.floor(t/g);u=t-sg*g;tc=g*.3;base=1-.18*sg}else{sg=3;u=t-3*g;tc=1/k.dk;base=.7}
   if(S.sg!==sg){S.sg=sg;S.e=Math.exp(-u/tc);S.m=Math.exp(-1/(this.sr*tc))}else S.e*=S.m;return S.e*base}
  if(t<k.A)return k.eg===1?(t/k.A)*(t/k.A):t/k.A;
  if(S.sg!==9){S.sg=9;S.e=Math.exp(-(t-k.A)*k.dk);S.m=Math.exp(-k.dk/this.sr)}else S.e*=S.m;return S.e}
 process(_,outs){const n=outs[0][0].length,sr=this.sr,g=this.g; /* outputs 0-5 = the six parts, 6 = the resonator: each is its own mixer channel */
  for(const o of outs)for(const c of o)c.fill(0);
  if(this.idle)return true;
  const t0=currentTime,ft=30*Math.pow(2,g.wtune*6.5),wd=Math.min(this.wN-3,sr/ft),fb=(g.wtype?1:-1)*(.2+g.wdec*.785),dm=.06+.9*g.wtone,N=this.wN,wb=this.wb;
  const ss=1+g.sat*3,sn=Math.pow(ss,-.6);let live=0,peak=0;
  for(let b=0;b<n;b+=16){const e=Math.min(n,b+16);
   while(this.ev.length&&this.ev[0].t<=t0+b/sr)this.trig(this.ev.shift());
   for(let i=b;i<e;i++){let W=0;
    for(const v of this.V){if(!v||!v.on)continue;live++;const t=v.n/sr;v.n++;let x=0,any=0;
     for(let j=0;j<2;j++){const S=v.L[j];if(!S.on)continue;const k=v.k[j];
      const en=this.envS(S,k,t);if(t>k.A+3*k.gap&&en<1e-4){S.on=0;continue}any=1;
      let f,gg=0,s;
      if(!k.amt){f=k.fc;gg=k.gc} /* steady pitch: worked out once per hit */
      else if(k.mod===0){if((S.fc++&7)===0){if(S.fc===1){const x=k.f0*Math.pow(2,S.oc);S.f=x<5?5:x>sr*.45?sr*.45:x;S.gg=k.src>1?Math.tan(Math.PI*S.f/sr):0}S.oc*=k.om8;let ft=k.f0*Math.pow(2,S.oc);ft=ft<5?5:ft>sr*.45?sr*.45:ft;S.df=(ft-S.f)/8;if(k.src>1)S.dg=(Math.tan(Math.PI*ft/sr)-S.gg)/8}f=S.f;S.f+=S.df;if(k.src>1){gg=S.gg;S.gg+=S.dg}} /* pitch sweep: worked out every 8 samples (0.17 ms) and glided in between */
      else{S.lph+=k.lr/sr;if(S.lph>=1){S.lph-=1;S.sh=Math.random()*2-1}const oc=k.amt*2*(k.mod===1?1-4*Math.abs(S.lph-.5):S.sh);f=k.f0*Math.pow(2,oc);f=f<5?5:f>sr*.45?sr*.45:f;if(k.src>1)gg=Math.tan(Math.PI*f/sr)} /* LFO: every sample, as before */
      if(k.src===0){S.ph+=f/sr;if(S.ph>=1)S.ph-=1;s=Math.sin(TAU*S.ph)}
      else if(k.src===1){const dt=f/sr;S.ph+=dt;if(S.ph>=1)S.ph-=1;s=(2*S.ph-1-blep(S.ph,dt))*.8}
      else{const w=Math.random()*2-1,kk=k.src===4?.45:.9,a1=1/(1+gg*(gg+kk)),a2=gg*a1,a3=gg*a2,v3=w-S.b,v1=a1*S.a+a2*v3,v2=S.b+a2*S.a+a3*v3;S.a=2*v1-S.a;S.b=2*v2-S.b;
       s=k.src===2?(w-kk*v1-v2)*.9:k.src===3?v2*1.6:v1*kk*2.2}
      x+=s*en*k.lvl}
     if(!any){v.on=0;continue}
     x*=v.v;if(v.dg>1)x=th(x*v.dg)*v.dn;if(v.fold>0)x=Math.sin(1.5707963*x*(1+v.fold*5));
     if(v.hold>1||v.bq){if(v.hc++%v.hold===0)v.hv=v.bq?Math.round(x*v.bq)/v.bq:x;x=v.hv}
     x*=v.lvl;W+=x*v.send;const y=th(x*ss*.4)*sn*2.5*g.gain,O=outs[v.idx];O[0][i]+=y*v.pan[0];O[1][i]+=y*v.pan[1]} /* (no level check per voice: the quiet check below only runs when no voice sounds) */
    const rp=this.wi-wd+N,i0=Math.floor(rp),fr=rp-i0,y=wb[i0%N]*(1-fr)+wb[(i0+1)%N]*fr;this.wlp+=(y-this.wlp)*dm;
    wb[this.wi]=sc(W+fb*this.wlp);this.wi=(this.wi+1)%N;const wy=this.wlp-this.dx+.995*this.dy;this.dx=this.wlp;this.dy=wy;
    {const y=th(wy*.8*ss*.4)*sn*2.5*g.gain,O=outs[6];O[0][i]=y*.707;O[1][i]=y*.707;const m=Math.abs(wy);if(m>peak)peak=m}}}
  if(!live&&!this.ev.length){this.quiet+=n;if(this.quiet>sr*1.2&&peak<1e-4){this.idle=true;wb.fill(0);this.wlp=0;this.port.postMessage({idle:this.got})}}else this.quiet=0;
  return true}
}
registerProcessor('p16-vdrum',VD);`;

/* ---------- sounds ---------- */
const pz=hz=>Math.round(Math.log2(hz/20)/10*1000)/1000;
const L=(src,hz,rel,o={})=>({src,mod:0,eg:1,lvl:1,pit:pz(hz),amt:0,rate:.4,att:0,rel,...o});
const PT=(a,b,o={})=>({l:[a,b],pan:0,drive:0,fold:0,bit:0,send:0,lvl:.85,...o});
const NAMES=['Kick','Snare','Closed hat','Open hat','Clap','Tom'];
const BASE=()=>[
 PT(L(0,47,.74,{amt:.5,rate:.37}),L(3,2600,.12,{eg:0,lvl:.32}),{drive:.45,lvl:.9}),
 PT(L(0,190,.42,{amt:.22,rate:.3,lvl:1}),L(3,6500,.52,{lvl:.6}),{drive:.4,send:.06,lvl:1}), /* snare: broad noise up to 6.5 kHz instead of a narrow 3.4 kHz band (sounded honky and thin, Dec 22) */
 PT(L(2,7600,.36,{lvl:.8}),L(4,10500,.3,{lvl:.5}),{pan:-.2,lvl:.55}),
 PT(L(2,7000,.62,{lvl:.75}),L(4,9800,.58,{lvl:.45}),{pan:-.2,lvl:.5}),
 PT(L(4,1250,.5,{eg:2,lvl:.95}),L(2,2900,.42,{eg:2,lvl:.45}),{send:.12,pan:.15,lvl:.95}),
 PT(L(0,104,.62,{amt:.24,rate:.42}),L(3,900,.18,{eg:0,lvl:.22}),{send:.3,drive:.2,pan:.25,lvl:.85})];
const WG0={wtype:0,wdec:.5,wtone:.5,wtune:.32};
/* kits: whole sound sets (all six parts and the resonator), chosen in the panel. Each starts from the Fat analog kit */
const KITS={
 'Fat analog':{},
 'Boom (long kick)':{p:[{a:{rel:.86,amt:.62,rate:.42,pit:pz(42)},drive:.62},{drive:.45},{},{},{},{a:{rel:.72}}],sat:.55},
 'Tight electro':{p:[{a:{rel:.6,amt:.45,rate:.3},b:{lvl:.5}},{a:{lvl:.55},b:{src:2,pit:pz(5200),rel:.42}},{a:{rel:.26},b:{mod:1,amt:.3,rate:.9}},{},{a:{eg:2,rel:.42}},{a:{mod:1,amt:.08,rate:.25}}]},
 'Industrial (waveguide)':{p:[{drive:.75,fold:.15},{send:.35,drive:.55},{a:{src:1,pit:pz(5200)},send:.15},{send:.25},{send:.45},{a:{src:1,pit:pz(130)},send:.6,fold:.3}],wg:{wtype:0,wdec:.72,wtone:.35,wtune:.28},sat:.6},
 'Lo-fi bit':{p:[{bit:.35},{bit:.45},{bit:.55},{bit:.55},{bit:.5},{bit:.4}],sat:.45},
 'Metal percussion':{p:[{},{a:{src:1,mod:1,amt:.35,rate:.82,pit:pz(330)},send:.3},{a:{src:0,mod:1,amt:.6,rate:.92,pit:pz(3100),rel:.3}},{a:{src:0,mod:1,amt:.55,rate:.9,pit:pz(2700),rel:.6}},{a:{src:0,mod:2,amt:.4,rate:.75,pit:pz(900),eg:1,rel:.5},send:.4},{a:{src:0,mod:1,amt:.3,rate:.8,pit:pz(240)},send:.55}],wg:{wtype:1,wdec:.7,wtone:.7,wtune:.48}},
 'String resonator':{p:[{},{send:.4},{},{},{send:.5},{send:.75}],wg:{wtype:1,wdec:.8,wtone:.6,wtune:.38}},
 /* genre kits (Dary, Dec 22: "ganska liten skillnad ... skulle vilja ha mer kit och mer varierade trumval beroende på genre"): each changes tuning, decay, noise colour and drive of every part */
 '808 boom (hip hop)':{p:[{a:{pit:pz(45),rel:.92,amt:.28,rate:.5},b:{lvl:0},drive:.2},{a:{pit:pz(205),lvl:.45,amt:.15},b:{src:2,pit:pz(6000),rel:.5,lvl:.9}},{a:{pit:pz(9500),rel:.24}},{a:{rel:.52}},{a:{eg:2,pit:pz(1100),rel:.56},send:.2},{a:{pit:pz(118),rel:.74,amt:.14}}],sat:.3},
 '909 house':{p:[{a:{pit:pz(55),rel:.62,amt:.62,rate:.3},b:{src:3,pit:pz(2600),rel:.1,lvl:.55},drive:.55},{a:{pit:pz(232),amt:.26,rate:.25},b:{pit:pz(2800),rel:.5,lvl:1.1},drive:.5},{a:{pit:pz(8500),rel:.3},b:{mod:1,amt:.25,rate:.9}},{a:{rel:.7},b:{mod:1,amt:.25,rate:.9}},{a:{eg:2,rel:.48},send:.18},{a:{pit:pz(132),rel:.6,amt:.2}}],sat:.45},
 'Jazz brushes':{p:[{a:{pit:pz(62),rel:.55,amt:.12},b:{lvl:0},drive:0,lvl:1},{a:{pit:pz(212),lvl:.3},b:{pit:pz(2200),rel:.66,att:.35,lvl:1},drive:0,send:.15,lvl:1},{a:{src:4,pit:pz(6000),rel:.32},b:{lvl:.2},lvl:.7},{a:{pit:pz(5200),rel:.72},lvl:.6},{a:{eg:0,src:0,pit:pz(1500),rel:.2,lvl:.7},b:{pit:pz(2400),rel:.22,lvl:.4},send:.05},{a:{pit:pz(112),rel:.62,amt:.1},drive:0,send:.25}],wg:{wtype:0,wdec:.55,wtone:.3,wtune:.3},sat:.12},
 'Blues room':{p:[{a:{pit:pz(52),rel:.68,amt:.34},drive:.3,send:.12},{a:{pit:pz(180)},b:{src:3,pit:pz(3000),rel:.56},send:.25},{a:{pit:pz(7000),rel:.3},lvl:.45,send:.1},{a:{rel:.6},send:.15},{send:.3},{a:{pit:pz(96),rel:.66},send:.35}],wg:{wtype:0,wdec:.62,wtone:.28,wtune:.26},sat:.3},
 'Punk garage':{p:[{a:{pit:pz(60),rel:.6,amt:.5},drive:.82,fold:.1},{a:{pit:pz(200)},b:{pit:pz(3800),rel:.55,lvl:1.1},drive:.8},{a:{pit:pz(6500),rel:.35},drive:.5},{a:{rel:.72},drive:.4},{drive:.6},{a:{pit:pz(110)},drive:.6}],sat:.72},
 'Reggae rimshot':{p:[{a:{pit:pz(50),rel:.72,amt:.25},lvl:1,drive:.35},{a:{pit:pz(400),rel:.3,lvl:.9,amt:.05},b:{pit:pz(2500),rel:.35,lvl:.5},send:.3},{a:{pit:pz(9000),rel:.28}},{},{a:{eg:0,src:0,pit:pz(1700),rel:.22}},{a:{pit:pz(150),rel:.6}}],wg:{wtype:1,wdec:.62,wtone:.5,wtune:.42},sat:.3},
 'Latin percussion':{p:[{a:{pit:pz(58),rel:.5,amt:.2}},{a:{pit:pz(330),amt:.1,rel:.46,lvl:.9},b:{pit:pz(3000),lvl:.4}},{a:{pit:pz(10000),rel:.22},b:{lvl:.3}},{a:{src:3,pit:pz(4000),rel:.5}},{a:{eg:2,pit:pz(1800)}},{a:{pit:pz(200),rel:.46,amt:.12},b:{lvl:0},drive:0}],sat:.25},
 'Disco':{p:[{a:{pit:pz(55),rel:.6,amt:.45},drive:.35},{a:{pit:pz(200)},b:{pit:pz(3200),rel:.5}},{a:{pit:pz(8000),rel:.3}},{a:{rel:.58},lvl:.6},{a:{rel:.5},send:.3},{a:{pit:pz(140),amt:.32,rel:.6}}],sat:.35}};
/* "Beat sets the kit": the kit that suits each beat */
const BEATKIT={'Four on the floor':'909 house','Hip hop':'808 boom (hip hop)','Disco':'Disco','Jazz swing':'Jazz brushes','Bossa nova':'Latin percussion','Latin (cowbell)':'Latin percussion','Blues shuffle':'Blues room','Slow blues 12/8':'Blues room','Funk (ghost notes)':'Blues room','Punk':'Punk garage','Post-punk':'Punk garage','Reggae one drop':'Reggae rimshot','Rock':'Boom (long kick)','Big rock (ride)':'Boom (long kick)','Rock with fill':'Boom (long kick)','Industrial':'Industrial (waveguide)','Electro':'Tight electro','Breakbeat':'Lo-fi bit','Half time':'Metal percussion'};
/* the sub under the kick, per kit: it carried 90 % of the energy in every kit and made them sound alike (measured Dec 22) */
const SUBK={'Fat analog':.45,'Boom (long kick)':.55,'Tight electro':.3,'Industrial (waveguide)':.4,'Lo-fi bit':.3,'Metal percussion':.2,'String resonator':.3,'808 boom (hip hop)':.7,'909 house':.35,'Jazz brushes':0,'Blues room':.22,'Punk garage':.18,'Reggae rimshot':.4,'Latin percussion':.08,'Disco':.32};
const mkKit=name=>{const K=KITS[name]||{},P=BASE();(K.p||[]).forEach((o,i)=>{const p=P[i];for(const [k,v] of Object.entries(o)){if(k==='a'||k==='b')Object.assign(p.l[k==='a'?0:1],v);else p[k]=v}});
 return {parts:P,wg:{...WG0,...(K.wg||{})},sat:K.sat??.35,sub:SUBK[name]??.45}};
/* beats: one line per part, X = accent, x = hit, g = ghost note (soft), 2/3/4 = slice (that many quick hits in the step).
   A beat with 12 steps is in triplets (shuffle, swing, 12/8): each step is a third of a beat. */
const BEATS={
 'Four on the floor':['X...X...X...X...','....X.......X...','x.x.x.x.x.x.x.x.','..x...x...x...x.','....x.......x...','..............x.'],
 'Rock':['X.....x.X.......','....X.......X...','x.x.x.x.x.x.x.x.','..............x.','................','.............xx.'],
 'Electro':['X......x..X.....','....X.......X...','x.xxx.x.x.xxx.x2','......x.......x.','....x.......x..x','..x.....x.....x.'],
 'Breakbeat':['X.........X.....','....X..x.x..X...','x.x.x.x.x.x.x.x.','..............x.','.......x........','..........x...x.'],
 'Industrial':['X..x..X...X..x..','....X.......X..3','x.x.x.x.x.x.x.x.','...........x....','....x.......x...','x......x...x..x.'],
 'Half time':['X.........x.....','........X.......','x.x.x.x.x.x.x.x.','......x.......x.','........x.......','...............2'],
 'Post-punk':['X.......X.x.....','....X.......X...','xxxxxxxxxxxxxxxx','................','....x.......x...','..........x.x...'],
 'Blues shuffle':['X.....X....x','..gX.g..gX.g','x.xx.xx.xx.x','............','............','............'],
 'Slow blues 12/8':['X.....X..x..','...X.....X.g','XggxggXggxgg','...........x','............','..........xx'],
 'Jazz swing':['g..g..g..g..','........g..x','...x.....x..','............','............','............'],
 'Funk (ghost notes)':['X..x..x...X..x..','.g..X..g.g.gX..g','XxxxXxxxXxxxXxxx','..............x.','................','................'],
 'Hip hop':['X......x.xX.....','....X.......X...','x.x.x.x.x.xgx.x.','..............x.','....x.......x...','................'],
 'Reggae one drop':['........X.......','g.......X.....g.','x.xgx.xgx.xgx.xg','................','................','..............x.'],
 'Bossa nova':['X..xX..xX..xX..x','................','xgxgxgxgxgxgxgxg','................','................','................'],
 'Disco':['X...X...X...X...','....X.......X...','x.x.x.x.x.x.x.x.','..X...X...X...X.','....x.......x...','................'],
 'Punk':['X...x.x.X...x.x.','....X.......X...','XxXxXxXxXxXxXxXx','................','................','................'],
 'Rock with fill':['X.....x.X.....x.','....X.......X2g.','x.x.x.x.x.x.....','................','................','..............X.'],
 'Latin (cowbell)':['X..x..x.X..x..x.','....x.......x...','x.x.x.x.x.x.x.x.','................','................','..x....x..x....x'],
 'Big rock (ride)':['X.....x.X.x.....','....X.......X...','................','..............x.','....x.......x...','.............xx.'],
 'Empty':['................','................','................','................','................','................']};
/* the extra lanes (Dary, Dec 21: "fortfarande fattigt trumset"): Ride, Crash, Rim, Cowbell, Shaker, Low tom, High tom */
const LX=[['Ride','ride'],['Crash','crash'],['Rim','rim'],['Cowbell','cb'],['Shaker','sh'],['Low tom','lt'],['High tom','ht']],NL=6+LX.length;
const BX={
 'Four on the floor':['','X','','','.x.x.x.x.x.x.x.x','',''],
 'Rock':['','X','','','','...............x',''],
 'Electro':['','X','','..x.....x..x....','.x.x.x.x.x.x.x.x','',''],
 'Breakbeat':['x.x.x.x.x.x.x.x.','X','','','','','..........x.....'],
 'Industrial':['','X','..x...x...x..x..','','','x.......x.......',''],
 'Half time':['','X','','','xxxxxxxxxxxxxxxx','............xx..','..........xx....'],
 'Post-punk':['','X','','','','..x...x...x...x.',''],
 'Blues shuffle':['','X','','','.g..g..g..g.','',''],
 'Slow blues 12/8':['x..x..x..x..','X','','','','',''],
 'Jazz swing':['X..x.xX..x.x','','.....x......','','','',''],
 'Funk (ghost notes)':['','X','','','gxgxgxgxgxgxgxgx','',''],
 'Hip hop':['','X','..........x.....','','..x...x...x...x.','',''],
 'Reggae one drop':['','','....x...........','','x.x.x.x.x.x.x.x.','',''],
 'Bossa nova':['','','x..x..x...x..x..','','Xgxgxgxgxgxgxgxg','',''],
 'Disco':['','X','','','xxxxxxxxxxxxxxxx','',''],
 'Punk':['','X.......X.......','','','','',''],
 'Rock with fill':['','X','','','','...............2','............Xx..'],
 'Latin (cowbell)':['','X','..x..x....x..x..','X.x.X.x.X.x.X.x.','xxxxxxxxxxxxxxxx','.......x.......x',''],
 'Big rock (ride)':['X.x.x.x.X.x.x.x.','X','','','','...............x','']};
const pad=r=>(r+'.'.repeat(16)).slice(0,16);
const parseBeat=(lines,nm)=>{const n=lines[0].length;lines=lines.concat((nm&&BX[nm])||[]);while(lines.length<NL)lines.push('');return {len:n,tri:n===12?1:0,st:lines.map(r=>pad(r).split('').map(c=>c==='X'?2:c==='g'?3:c==='.'?0:1)),sl:lines.map(r=>pad(r).split('').map(c=>/[234]/.test(c)?+c:1)),lk:{}}};
/* "Fill every 4th bar": the last beat of every fourth bar becomes a snare/tom fill, and the next bar starts with a crash (open hat) */
const FILL={1:{12:[2,2],13:[1,2]},12:{14:[2,1]},5:{14:[1,1]},11:{15:[2,2]}};

const LS='pulse16vdrum',VERS=1;
const DEF=()=>{const k=mkKit('Fat analog');return {v:VERS,kit:'Fat analog',parts:k.parts,wg:k.wg,sat:k.sat,sub:k.sub,vol:.8,names:NAMES.slice(),mute:Array(NL).fill(0),sel:0,pat:0,pats:[parseBeat(BEATS['Four on the floor'],'Four on the floor'),...[...Array(7)].map(()=>parseBeat(BEATS.Empty))]}};
const clone=o=>JSON.parse(JSON.stringify(o));
const up=(q,d)=>{for(const l of q.l)l.pit=Math.max(0,Math.min(1,l.pit+d));return q};
const SRC=[[0,'Sine'],[1,'Saw'],[2,'HP noise'],[3,'LP noise'],[4,'BP noise']],MOD=[[0,'Decay'],[1,'LFO'],[2,'Random']],EG=[[0,'AD'],[1,'Exp'],[2,'Multi']];
const hzf=v=>{const f=20*2**(v*10);return f>=1000?(f/1000).toFixed(f>=10000?0:1)+'k':Math.round(f)+''};
const msf=v=>{const t=.005*800**v;return t<1?Math.round(t*1000)+'ms':t.toFixed(1)+'s'};
const atf=v=>{const t=.0005*600**v;return t<.01?(t*1000).toFixed(1)+'ms':Math.round(t*1000)+'ms'};
const pct=v=>Math.round(v*100)+'';
const pm=v=>(v>0?'+':'')+Math.round(v*100);
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const KITX=1.13; /* as the drum kit it goes through the Drums channel (kit level, swell, fat chain): measured to match the recorded kit, see docs/sound-audit.md */
const LEVEL=.42; /* measured: with Volume 80 % the Fat analog kit and its Four on the floor beat play as loud as the recorded kits (see docs/sound-audit.md) */

/* ---------- engine: one worklet node, plugged in only while it sounds ---------- */
let MOD_P=null;
function makeEngine(api,STRIPS){
 let node=null,ready=null,conn=false,sent=0,OUT=null;const pend=[];
 const load=()=>{if(ready)return ready;const ac=api.ctx();if(!ac?.audioWorklet)return Promise.reject(new Error('this browser has no AudioWorklet'));
  if(!MOD_P||MOD_P.ac!==ac){const u=URL.createObjectURL(new Blob([PROC],{type:'application/javascript'}));MOD_P={ac,p:ac.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u))}}
  ready=MOD_P.p.then(()=>{node=new AudioWorkletNode(ac,'p16-vdrum',{numberOfInputs:0,numberOfOutputs:7,outputChannelCount:[2,2,2,2,2,2,2]});outs();
   node.port.onmessage=e=>{if(e.data.idle===sent&&conn){ /* only if it has heard every note sent: a note that crossed this message on its way used to be unplugged and never sounded */try{node.disconnect()}catch(x){}conn=false}};pend.splice(0).forEach(m=>post(m))});
  ready.catch(e=>{ready=null;console.warn('Volca Drum-style',e)});return ready};
 /* one gain per output: the mixer channels "Kick" ... "Resonator" (group Drum machine) take them; without the mixer they go to the output */
 /* mixer: one channel "Drum machine" (Dary: "visa inte separata trummor i mixern för volca"), or, when "Each drum" is picked in its panel, one channel per part + the resonator */
 let BUS=null,split=null;
 const route=sp=>{if(!OUT||sp===split)return;split=sp;const M=window.__mixer;
  if(sp){M?.removeStrip?.('vdrum');OUT.forEach((g,k)=>{try{g.disconnect()}catch(e){}let ok=false;try{if(M?.addStrip){M.addStrip({id:STRIPS[k][0],name:STRIPS[k][1](),node:g,dest:api.out(),group:'Drum machine'});ok=true}}catch(e){}if(!ok)g.connect(api.out())})}
  else{STRIPS.forEach(([id])=>M?.removeStrip?.(id));OUT.forEach(g=>{try{g.disconnect()}catch(e){}g.connect(BUS)});addBus()}};
 let KIN=null,AK=false;const kitIn=()=>{const ac=api.ctx();if(!KIN&&ac&&api.drumIn){KIN=ac.createGain();KIN.connect(api.drumIn())}if(KIN)KIN.gain.value=KITX/Math.max(.05,api.kitGain?.()||1);return KIN};
 const asKitR=on=>{AK=!!on;if(!BUS)return;if(on){const k=kitIn();if(!k)return;if(split)route(false);try{BUS.disconnect()}catch(e){}BUS.connect(k);window.__mixer?.removeStrip?.('vdrum')}else{try{BUS.disconnect()}catch(e){}addBus()}};
 const addBus=()=>{if(AK){asKitR(true);return}let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:'vdrum',name:'Drum machine',node:BUS,dest:api.out(),group:'Drum machine'});ok=true}}catch(e){}if(!ok){try{BUS.disconnect()}catch(e){}BUS.connect(api.out())}};
 const outs=(sp)=>{if(!OUT){const ac=api.ctx();if(!ac)return null;BUS=ac.createGain();addBus();
   OUT=STRIPS.map(()=>{const g=ac.createGain();g.connect(BUS);return g});split=false}
  if(sp!=null)route(!!sp);return OUT};
 /* As the drum kit with the band (Dary, Dec 21: "knastrar rejält" with Volca as the kit): every hit is worked out once, by this same
    worklet code in a background worker, then played back as a recording. The audio thread no longer works out a dozen voices sample by
    sample under the band; a hit not ready yet plays live as before. Its own sequencer and panel keep the live worklet (motion, locks). */
 const G={wtype:0,wdec:.5,wtone:.5,wtune:.35,sat:.3,gain:1},BAKE=new Map(),BPEND=new Set(),LAST=[],VL=[.35,.7,1];let BW=null;
 const gk=()=>JSON.stringify({...G,gain:1});
 const bakeW=()=>{if(BW!==null)return BW;BW=false;try{const ac=api.ctx();if(!window.Worker)return BW;
   const code='let currentTime=0,sampleRate=48000;class AudioWorkletProcessor{constructor(){this.port={postMessage(){},onmessage:null}}}let PC=null;const registerProcessor=(n,c)=>{PC=c};\n'+PROC+
    '\nonmessage=e=>{const {key,x,o,v,q,g,sr:SR}=e.data;sampleRate=SR;const p=new PC();p.port.onmessage({data:{g}});p.port.onmessage({data:{ev:[{t:0,p:x,o,v,q}]}});'+
    'const sr=sampleRate,max=sr*6,L=new Float32Array(max),R=new Float32Array(max),outs=Array.from({length:7},()=>[new Float32Array(128),new Float32Array(128)]);let n=0,qt=0;'+
    'while(n+128<=max){currentTime=n/sr;p.process([],outs);let pk=0;for(let i=0;i<128;i++){let l=0,r=0;for(let c=0;c<7;c++){l+=outs[c][0][i];r+=outs[c][1][i]}L[n+i]=l;R[n+i]=r;const a=l<0?-l:l,b=r<0?-r:r;if(a>pk)pk=a;if(b>pk)pk=b}'+
    'n+=128;if(pk<1e-4&&!p.V.some(z=>z&&z.on)){if((qt+=128)>sr*.05)break}else qt=0}const l=L.slice(0,n),r=R.slice(0,n);postMessage({key,L:l,R:r},[l.buffer,r.buffer])}';
   const u=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));BW=new Worker(u);URL.revokeObjectURL(u);
   BW.onmessage=e=>{const {key,L,R}=e.data;BPEND.delete(key);if(!L.length)return;const b=new AudioBuffer({numberOfChannels:2,length:L.length,sampleRate:+key.split('|')[4]});b.copyToChannel(L,0);b.copyToChannel(R,1);
    BAKE.set(key,b);if(BAKE.size>160)BAKE.delete(BAKE.keys().next().value)};BW.onerror=e=>{console.warn('Volca bake',e.message);BW=false}}catch(e){console.warn('Volca bake',e);BW=false}return BW};
 const SRg=()=>{const ac=api.ctx();if(ac){try{localStorage.p16sr=ac.sampleRate}catch(e){}return ac.sampleRate}return +localStorage.p16sr||48000}; /* the hits can be worked out before the app has sound: the rate it had last time */
 const kOf=(x,lay,q)=>x+'|'+lay+'|'+JSON.stringify(q)+'|'+gk()+'|'+SRg();
 const want=(key,x,o,lay,q)=>{if(BAKE.has(key)||BPEND.has(key))return;const w=bakeW();if(w){BPEND.add(key);w.postMessage({key,x,o,v:lay,q,g:{...G,gain:1},sr:SRg()})}};
 const prebake=list=>{for(const lay of [1,.7,.35])for(const [x,o,q] of list)want(kOf(x,lay,q),x,o,lay,q)}; /* Dec 21 ("knastret är kvar speciellt när man trycker på play"): all hits are made the moment Volca is picked as the kit, loudest first, so Play finds them ready */
 const baked=(x,o,v,q,t)=>{const ac=api.ctx();if(!ac||!BUS||BPEND.size>80)return false;const lay=VL.find(l=>l>=v-1e-6)||1,key=kOf(x,lay,q),b=BAKE.get(key);
  if(!b){want(key,x,o,lay,q);return false}
  const pr=LAST[x];if(pr){try{pr.g.gain.setTargetAtTime(0,t,.004);pr.s.stop(t+.04)}catch(e){}} /* the same drum hit again cuts the last one, as the live voice does */
  const sN=ac.createBufferSource(),g=ac.createGain();sN.buffer=b;g.gain.value=(v/lay)*G.gain;sN.connect(g);g.connect(OUT?.[o]||BUS);sN.start(t);const ent={s:sN,g};LAST[x]=ent;
  sN.onended=()=>{try{g.disconnect()}catch(e){}if(LAST[x]===ent)LAST[x]=null};return true};
 const stopBaked=()=>{LAST.forEach((e,i)=>{if(e){try{e.s.stop()}catch(x){}LAST[i]=null}})};
 const post=m=>{if(m.g)Object.assign(G,m.g);if(m.panic)stopBaked();if(!node){pend.push(m);load().catch(()=>{});return}if(m.ev&&!conn){OUT.forEach((g,k)=>node.connect(g,k));conn=true}if(m.ev)sent++;node.port.postMessage(m)};
 return {load,post,outs,asKit:asKitR,kitLvl:()=>{if(AK)kitIn()},tap:()=>OUT,sounding:()=>conn||LAST.some(Boolean),baked,prebake,panic(){stopBaked();if(node)node.port.postMessage({panic:1})}};
}

export function initVDrum(api){
 const box=document.getElementById('vdBody');if(!box)return null;
 let D=DEF();try{const s=JSON.parse(localStorage.getItem(LS)||'null');if(s&&s.v===VERS&&Array.isArray(s.parts)&&s.parts.length===6&&Array.isArray(s.pats))D={...D,...s}}catch(e){}
 D.on=0; /* always starts off: the synth drum machine plays only after Dary switches it on by hand */
 let tm=0;let PRE=null;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(D.asKit||D.on)try{PRE?.()}catch(e){}try{const {on,...rest}=D;localStorage.setItem(LS,JSON.stringify(rest))}catch(e){}},300)};
 const STRIPS=[...Array(6)].map((_,i)=>['vd'+(i+1),()=>D.names[i]||NAMES[i]]).concat([['vdres',()=>'Resonator']]),E=makeEngine(api,STRIPS);
 {const reg=()=>{if(api.ctx()){E.outs(!!D.split);return true}};if(!reg()){const iv=setInterval(()=>{if(reg())clearInterval(iv)},1000)}} /* its mixer channels appear as soon as the app has sound, also while it is off */let wasSong=false,selStep=-1,nextPat=-1,local=null,timer=0,done=-1,wasPlaying=false;
 const fixP=P=>{while(P.st.length<NL){P.st.push(Array(16).fill(0));P.sl.push(Array(16).fill(1))}return P};
 D.pats.forEach(fixP);while(D.mute.length<NL)D.mute.push(0);
 const pat=()=>fixP(D.pats[D.pat]);
 const lockOf=(p,s)=>pat().lk[p+':'+s];
 const getK=(o,k)=>{if(k.startsWith('a.'))return o.l[0][k.slice(2)];if(k.startsWith('b.'))return o.l[1][k.slice(2)];return o[k]};
 const setK=(o,k,v)=>{if(k.startsWith('a.'))o.l[0][k.slice(2)]=v;else if(k.startsWith('b.'))o.l[1][k.slice(2)]=v;else o[k]=v};
 const partAt=(p,s,P=pat())=>{const lk=P.lk[p+':'+s];if(!lk)return D.parts[p];const q=clone(D.parts[p]);for(const [k,v] of Object.entries(lk))setK(q,k,v);return q};
 const gainNow=()=>LEVEL*D.vol*D.vol;
 const pushG=()=>E.post({g:{...D.wg,sat:D.sat,gain:gainNow()}});
 const hit=(p,t,v,q)=>E.post({ev:[{t,p,v,q}]});

 /* ---------- sequencer ---------- */
 const swingOff=(p,sd,g)=>{if(g?.song)return 0;const s=api.swing?.()||{sw:50,res:16};return s.res===8?(p%4===2?4*sd*s.sw/100-2*sd:0):(p%2===1?2*sd*s.sw/100-sd:0)};
 let TRYING=0;const SOLO=new Set(),silent=i=>!!D.mute[i]||(SOLO.size>0&&!SOLO.has(i)); /* per-drum solo while building a beat (not saved) */
 const VEL=[0,.72,1,.3]; /* off, on, accent, ghost */
 const playStep=(p,t,sd,t0=t)=>{if(TRYING)return; /* a kit is being tried on its own */if(D.asKit&&p%16===0)E.kitLvl(); /* the Drums channel's level follows the kit: keep this machine's own */
 if(nextPat>=0&&p%(pat().tri?Math.round(pat().len*4/3):pat().len||16)===0){D.pat=nextPat;nextPat=-1;save();queueMicrotask(render)}
  const P=pat(),len=P.len||16;
  if(P.tri){ /* triplet steps: a third of a beat each, the band's swing is not added on top */
   for(let k=Math.ceil(p*3/4-1e-9);k*4/3<p+1-1e-9;k++){const s=((k%len)+len)%len,tk=t0+(k*4/3-p)*sd;
    for(let i=0;i<NL;i++){const st=P.st[i][s];if(!st||silent(i))continue;const sl=P.sl[i][s]||1,q=i<6?partAt(i,s,P):null;for(let r=0;r<sl;r++)laneHit(i,tk+r*sd*4/3/sl,VEL[st]*(r?.85:1),q)}
    const w=(tk-api.ctx().currentTime)*1000;setTimeout(()=>mark(s),Math.max(0,w))}
   return}
  const s=((p%len)+len)%len,bar=Math.floor(p/len),fill=D.fill&&len===16&&bar%4===3&&s>=12;
  for(let i=0;i<NL;i++){let st=P.st[i][s],sl=P.sl[i][s]||1,q=null;
   if(fill){const F=FILL[i]?.[s];if(F){st=F[0];sl=F[1];if(F[2])q=up(clone(partAt(i,s,P)),F[2])}else if(i!==0)st=0}
   if(D.fill&&len===16&&bar%4===0&&s===0&&i===7&&bar>0)st=2;
   if(!st||silent(i))continue;q=q||(i<6?partAt(i,s,P):null);const v=VEL[st];
   for(let r=0;r<sl;r++)laneHit(i,t+r*sd/sl,v*(r?.85:1),q)}
  const w=(t-api.ctx().currentTime)*1000;setTimeout(()=>mark(s),Math.max(0,w))};
 const tick=()=>{const ac=api.ctx();if(!ac)return;if(D.asKit){done=-1;return} /* as the kit it plays the app's beat, not its own pattern */const sg=D.song?window.__songGrid?.():null,g=sg||api.grid?.(),now=ac.currentTime;
  if(!!sg!==wasSong){wasSong=!!sg;done=-1}
  if(g&&g.playing&&g.sd>0){local=null;if(!D.on){done=-1;return}
   if(!wasPlaying){done=-1;wasPlaying=true}
   const exp=Math.ceil(g.pos-(g.t-now)/g.sd-.001);if(done<0||done<exp-2||done>exp+24)done=exp-1;
   while(true){const p=done+1,t=g.t+(p-g.pos)*g.sd;if(t>now+.16+(window.__p16?.ahead?.extra()||0))break;done=p;const tt=t+swingOff(p,g.sd,g);if(tt>=now-.01)playStep(p,Math.max(tt,now),g.sd,t)}
   return}
  wasPlaying=false;done=-1;
  if(!local){stopTimer();mark(-1);return}
  const sd=60/(api.bpm()||120)/4;while(local.t<now+.16){const tt=local.t+swingOff(local.p,sd);if(tt>=now-.01)playStep(local.p,Math.max(tt,now),sd,local.t);local.p++;local.t+=sd}};
 setTimeout(()=>window.__p16?.ahead?.on(()=>{if(D.on&&timer)tick()}));
 const startTimer=()=>{if(!timer){timer=setInterval(tick,25);tick()}};
 const stopTimer=()=>{if(timer&&!local&&!D.on){clearInterval(timer);timer=0}};
 const ensure=()=>{api.init?.();const ac=api.ctx();ac?.resume?.();E.load().then(pushG).catch(()=>{})};

 /* ---------- panel ---------- */
 box.className='mb vd';
 const kn=(k,l,o)=>knob(k,l,o);
 const layer=(x,h)=>`<div class="vs-sec"><h4>${h}</h4><div class="vs-line">${seg(x+'.src','Source',SRC)}</div><div class="vs-line">${seg(x+'.mod','Modulator',MOD,'Decay: the pitch falls (a kick drum sweep). LFO: a triangle wobble, very fast = metallic FM. Random: stepped random pitch')}${seg(x+'.eg','Envelope',EG,'AD: attack then decay. Exp: punchy exponential. Multi: several quick peaks, like a hand clap')}</div>
  <div class="vs-line">${kn(x+'.lvl','Level',{def:1})}${kn(x+'.pit','Pitch',{def:.3,big:true})}${kn(x+'.amt','Mod amount',{min:-1,max:1,def:0})}${kn(x+'.rate','Mod rate',{def:.4})}${kn(x+'.att','Attack',{def:0})}${kn(x+'.rel','Decay',{def:.5,big:true})}</div></div>`;
 box.innerHTML=`<div class="vs-panel vd-panel"><div class="vs-head"><button type="button" class="btn vd-on" id="vdOn" aria-pressed="false" title="Switch the drum machine on: it plays in time with the band. Starts off every time the app opens">Off</button><button type="button" class="btn" id="vdPlay" title="Play the drum machine on its own (the band stays stopped). When the band starts, it follows the band">▶ Play alone</button><span class="vd-what" id="vdPlayWhat" title="What Play alone plays: the kit under Kit and the pattern in the sequencer below"></span>
   <span class="vs-name">Volca Drum-style</span><span class="vs-sub">6-part synth drum machine · 2 layers per part · waveguide resonator · step locks · plays only when you switch it on</span><span class="vs-sp"></span>
   <label class="ctl inl"><span>Kit</span><select id="vdKit" aria-label="Drum machine kit">${Object.keys(KITS).map(k=>`<option${D.kit===k?' selected':''}>${esc(k)}</option>`).join('')}</select></label>
   <label class="ctl inl"><span>Listen</span><select id="vdTry" aria-label="Listen to a kit on its own" title="Hear a kit on its own for two bars, with a beat that suits it, before you pick it. Your sound and pattern stay as they are"><option value="">Try a kit…</option>${Object.keys(KITS).map(k=>`<option>${esc(k)}</option>`).join('')}</select></label><button type="button" class="btn sm" id="vdTryGo" hidden title="Hear the kit in this list for two bars, with its own demo beat. Play alone plays your kit and your pattern">▶</button><button type="button" class="btn sm" id="vdTryUse" hidden title="Use the kit you are listening to (loads it under Kit)">Use this kit</button>
   <label class="ctl inl"><span>Beat</span><select id="vdBeat" aria-label="Load a beat into this pattern"><option value="">Load a beat…</option><option value="__app" disabled hidden>App's beat</option><option value="__own" disabled hidden>Own beat</option>${Object.keys(BEATS).map(k=>`<option>${esc(k)}</option>`).join('')}</select></label>
   <label class="ctl inl" title="The tempo of the whole app: the band and the drum machine always play in the same tempo"><span>Tempo</span><input type="number" id="vdBpm" min="60" max="220" step="1" value="120" aria-label="Tempo, BPM" style="width:64px"></label><label class="chk" title="Loading a beat also picks the kit that suits it (808 for hip hop, brushes for jazz...). Untick to keep your own sound"><input type="checkbox" id="vdBkit" checked> Beat sets the kit</label><button type="button" class="btn sm" id="vdLead" aria-pressed="false" title="The drum machine leads the band: the band plays to its beat, tempo and swing, and the app's own drums rest. A bass playing 'With the kick drum' follows its kick. Off by default; click again and the band has its own drums back">Leads the band</button><button type="button" class="btn sm" id="vdAlone" aria-pressed="false" title="Hear only the drum machine: the band, the drum kit, synths and songs are silent while this is on, so you can try and build beats. Click again and everything comes back. If nothing is playing it starts the drum machine too">Solo: only drum machine</button><button type="button" class="btn sm" id="vdSong" aria-pressed="false" title="Play this drum machine as the drums of the song in the Song tab: it follows the song's tempo and position, and the song's own drum part is silent. Also a tick box in the Song tab">Plays the song's drums</button><button type="button" class="btn sm" id="vdSplit" aria-pressed="false" title="Mixer: one channel for the whole drum machine, or each drum (Kick, Snare, hats, Clap, Tom, Resonator) as its own channel">Mixer: one channel</button><button type="button" class="btn sm" id="vdCopy" title="Copy the beat of the drum grid below (kick, snare, hi-hats, clap, toms) into this pattern">Copy drum grid beat</button></div>
  <div class="vd-top"><div class="vd-pats" role="group" aria-label="Pattern">${'ABCDEFGH'.split('').map((c,i)=>`<button type="button" data-vdpat="${i}" title="Pattern ${c}. While playing it changes at the end of the current pattern">${c}</button>`).join('')}</div>
   <label class="ctl inl"><span>Steps</span><select id="vdLen" aria-label="Pattern length">${[...Array(16)].map((_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label>
   <button type="button" class="btn sm" id="vdClr" title="Clear this pattern (all parts)">Clear pattern</button><button type="button" class="btn sm" id="vdFill" aria-pressed="false" title="Every fourth bar ends with a snare and tom fill, and the next bar starts with a crash (16-step patterns)">Fill every 4th bar</button>
   <span class="vd-help">Click a step: off → on → accent → ghost (soft). Right-click a step to lock knobs on that step (motion) and set slices.</span><span class="vs-sp"></span>
   <div class="vd-gk">${kn('vol','Volume',{def:.8,big:true})}${kn('sat','Fat',{def:.35,title:'Fat: warm saturation on the whole machine, thicker and punchier'})}${kn('char','Character',{def:.5,big:true,title:'Character, whole kit: left = warm analog drum machine (drive, small drift in pitch and level from hit to hit, a little longer). Right = hard digital synth (bit reduction, folding, metallic ring, shorter). Middle = the kit as it is'})}</div></div>
  <div class="vd-seq" id="vdSeq"></div>
  <div class="vd-lock" id="vdLock" hidden></div>
  <div class="vs-rows vd-ed" id="vdEd">${layer('a','Layer 1')}${layer('b','Layer 2')}
   <div class="vs-sec"><h4>Part</h4><div class="vs-line">${kn('lvl','Level',{def:.85,big:true})}${kn('pan','Pan',{min:-1,max:1,def:0})}</div><div class="vs-line">${kn('drive','Drive',{def:0})}${kn('fold','Fold',{def:0})}${kn('bit','Bit',{def:0,title:'Bit reduction: fewer bits and a lower sample rate, gritty'})}${kn('send','Resonator',{def:0,title:'How much of this part goes into the waveguide resonator'})}</div></div>
   <div class="vs-sec"><h4>Waveguide resonator</h4><div class="vs-line">${seg('wtype','Type',[[0,'Tube'],[1,'String']],'Tube: hollow, odd harmonics. String: plucked, all harmonics')}</div><div class="vs-line">${kn('wdec','Decay',{def:.5})}${kn('wtone','Tone',{def:.5})}${kn('wtune','Tune',{def:.32})}</div><p class="vs-note">Shared by all six parts. Each part's Resonator knob sends it there.</p></div></div>
  <p class="edited vd-msg" id="vdMsg" role="status"></p></div>`;
 const $=id=>box.querySelector('#'+id),seqEl=$('vdSeq'),lockEl=$('vdLock'),msg=t=>{$('vdMsg').textContent=t};
 const GLOB=new Set(['vol','sat','char','wtype','wdec','wtone','wtune']);
 const fmt={vol:pct,sat:pct,char:v=>v<.48?'Analog '+Math.round((.5-v)*200):v>.52?'Digital '+Math.round((v-.5)*200):'Kit',lvl:pct,pan:v=>v===0?'C':(v<0?'L':'R')+Math.round(Math.abs(v)*100),drive:pct,fold:pct,bit:pct,send:pct,wdec:pct,wtone:pct,wtune:v=>Math.round(30*2**(v*6.5))+'Hz'};
 for(const x of ['a','b']){fmt[x+'.pit']=hzf;fmt[x+'.rel']=msf;fmt[x+'.att']=atf;fmt[x+'.lvl']=pct;fmt[x+'.amt']=pm;fmt[x+'.rate']=pct}
 const get=k=>{if(k==='vol')return D.vol;if(k==='sat')return D.sat;if(k==='char')return D.char??.5;if(k in D.wg)return D.wg[k];
  if(selStep>=0){const lk=lockOf(D.sel,selStep);if(lk&&k in lk)return lk[k]}return getK(D.parts[D.sel],k)};
 const set=(k,v)=>{if(k==='vol'){D.vol=v;pushG()}else if(k==='char'){D.char=v}else if(k==='sat'||k in D.wg){if(k==='sat')D.sat=v;else D.wg[k]=v;pushG()}
  else if(selStep>=0){const key=D.sel+':'+selStep;(pat().lk[key]||={})[k]=v;renderSeq();renderLock()}
  else{setK(D.parts[D.sel],k,v);E.post({upd:{p:D.sel,q:D.parts[D.sel]}})}
  if(!GLOB.has(k)&&D.kit&&selStep<0){D.kitB=D.kit;D.kit='';$('vdKit').value='';}
  save();markLocks()};
 const refresh=bindPanel(box.querySelector('.vd-panel'),get,set,fmt);
 const markLocks=()=>{const lk=selStep>=0?lockOf(D.sel,selStep)||{}:{};box.querySelectorAll('#vdEd [data-k]').forEach(el=>el.classList.toggle('vd-lk',el.dataset.k in lk))};
 const renderSeq=()=>{const P=pat(),len=P.len||16;queueMicrotask(showBeat);
  const nmOf=i=>i<6?D.names[i]||NAMES[i]:LX[i-6][0];
  seqEl.innerHTML=P.st.slice(0,NL).map((_,i)=>`<div class="vd-row${D.sel===i?' sel':''}${i===6?' vd-x':''}"><button type="button" class="vd-part" data-vdp="${i}" title="${i<6?'Pick this part to edit its sound. Plays it once':'Plays it once. Its sound follows the kit (made from the part it sits with)'}">${i+1} ${esc(nmOf(i))}</button><button type="button" class="vd-m${D.mute[i]?' on':''}" data-vdm="${i}" aria-pressed="${!!D.mute[i]}" title="Mute this part">M</button><button type="button" class="vd-m vd-s${SOLO.has(i)?' on':''}" data-vdsolo="${i}" aria-pressed="${SOLO.has(i)}" title="Solo: hear only this drum (and other soloed ones) while you build the beat">S</button><div class="vd-steps">${P.st[i].map((v,s)=>{const sl=P.sl[i][s]||1,lk=P.lk[i+':'+s];return `<button type="button" class="vd-st${v===2?' acc':v===3?' gh':v?' on':''}${s>=len?' out':''}${s%4===0?' q':''}${lk?' lk':''}${selStep===s&&D.sel===i?' ed':''}" data-vds="${i}:${s}" aria-label="${esc(nmOf(i))} step ${s+1}${v===2?', accent':v===3?', ghost note':v?', on':''}${sl>1?', '+sl+' slices':''}">${sl>1?sl:''}</button>`}).join('')}</div></div>`).join('');
  box.querySelectorAll('[data-vdpat]').forEach(b=>{const i=+b.dataset.vdpat,on=i===D.pat;b.classList.toggle('on',on);b.classList.toggle('next',i===nextPat);b.setAttribute('aria-pressed',String(on));b.classList.toggle('has',D.pats[i].st.some(r=>r.some(Boolean)))});
  $('vdLen').value=String(len)};
 const renderLock=()=>{if(selStep<0){lockEl.hidden=true;lockEl.innerHTML='';return}const P=pat(),sl=P.sl[D.sel][selStep]||1,lk=lockOf(D.sel,selStep);
  lockEl.hidden=false;lockEl.innerHTML=`<b>Step lock: ${esc(D.names[D.sel]||NAMES[D.sel])}, step ${selStep+1}</b><span>Turn knobs now: they change only this step${lk?` (${Object.keys(lk).length} locked)`:''}.</span><span class="vd-sl">Slices ${[1,2,3,4].map(n=>`<button type="button" data-vdsl="${n}" class="${sl===n?'on':''}">${n}</button>`).join('')}</span><button type="button" class="btn sm" id="vdLkClr">Clear locks</button><button type="button" class="btn sm" id="vdLkDone">Done</button>`;markLocks()};
 /* the Beat picker shows what plays (Dary, Dec 20: "väljaren av beat visar inte vilket beat som spelar"): the pattern's beat, or the app's beat while it plays as the kit */
 const showBeat=()=>{const sel=$('vdBeat');if(!sel||document.activeElement===sel)return;const P=pat();if(P.name==null){const sig=JSON.stringify([P.st,P.sl]);P.name=Object.keys(BEATS).find(k=>{const b=parseBeat(BEATS[k]),c=parseBeat(BEATS[k],k);return k!=='Empty'&&(JSON.stringify([b.st,b.sl])===sig||JSON.stringify([c.st,c.sl])===sig)&&!Object.keys(P.lk||{}).length})||''}const nm=P.name||'',base=nm.replace(/ \(edited\)$/,'');
  const ap=sel.querySelector('[value="__app"]'),ow=sel.querySelector('[value="__own"]');
  if(D.asKit){const g=document.getElementById('preset')?.value||'',r=document.getElementById('rdrum');const rd=r&&r.value!=='off'?' (real drummer)':'';ap.textContent='App plays: '+(g||'its beat')+rd;sel.value='__app';return}
  if(BEATS[base]&&nm===base){sel.value=base;return}
  const has=P.st.some(r=>r.some(Boolean));ow.textContent=nm?nm:has?'Own beat (pattern '+'ABCDEFGH'[D.pat]+')':'Empty pattern';sel.value='__own'};
 /* Reset (Dary Dec 23): the kit as it was made, normal volume and character. Beats, step locks and mutes stay */
 const RST=synthReset({name:'The drum machine',get:()=>({kit:D.kit,kitB:D.kitB||'',parts:D.parts,wg:D.wg,sat:D.sat,sub:D.sub,vol:D.vol,char:D.char??.5}),std:()=>{const n=KITS[D.kit]?D.kit:KITS[D.kitB]?D.kitB:'Fat analog';return {kit:n,kitB:n,...mkKit(n),vol:.8,char:.5}},
  put:s=>{Object.assign(D,clone(s));$('vdKit').value=D.kit||'';selStep=-1;pushG();for(let i=0;i<6;i++)E.post({upd:{p:i,q:D.parts[i]}});save();render()}});RST.at($('vdKit').closest('.vs-head'),$('vdKit').closest('label'));
 const render=()=>{renderSeq();renderLock();refresh();markLocks();showBeat();setTimeout(()=>syncTry(),0)}; /* the labels on Play alone and ▶ say what they play */
 let curS=-1;const mark=s=>{if(s===curS)return;curS=s;if(!box.offsetParent)return;seqEl.querySelectorAll('.vd-st.cur').forEach(b=>b.classList.remove('cur'));if(s>=0)seqEl.querySelectorAll(`[data-vds$=":${s}"]`).forEach(b=>b.classList.add('cur'))};
 const mixVis=()=>{const o=window.__mixOff=window.__mixOff||new Set();D.on&&!D.asKit?o.delete('Drum machine'):o.add('Drum machine');window.__mixer?.rebuild?.()};setTimeout(mixVis,0); /* its mixer channels show only while it is on */
 const setOn=on=>{D.on=on?1:0;setTimeout(mixVis,0);const b=$('vdOn');b.textContent=on?'On':'Off';b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',String(!!on));if(!on&&ALN)alone(false);if(on){ensure();if(!local&&!D.asKit&&!api.grid?.()?.playing){local=ALONE.clock('drums');updPlay()} /* the synth tracks already play on their own: join them in time */startTimer();try{PRE?.()}catch(e){}}else{local=null;updPlay();stopTimer()}syncSong()};
 const syncFill=()=>{const b=$('vdFill');if(b){b.classList.toggle('on',!!D.fill);b.setAttribute('aria-pressed',String(!!D.fill))}};
 const syncSplit=()=>{const b=$('vdSplit');if(b){b.textContent=D.split?'Mixer: each drum':'Mixer: one channel';b.setAttribute('aria-pressed',String(!!D.split))}};
 const syncSong=()=>{const b=$('vdSong'),c=document.getElementById('vdSongChk'),v=!!(D.on&&D.song);if(b){b.classList.toggle('on',!!D.song);b.setAttribute('aria-pressed',String(!!D.song))}if(c)c.checked=v};
 /* "Solo: only drum machine" (Dary, Dec 22: "måste jag kunna lyssna på dom separat i volca"): the mixer's own solo on the drum machine's channel(s),
    or on Drums while it plays as the kit. Not kept: it is switched off when the app starts and when the machine is switched off */
 let ALN=null;const alnIds=()=>D.asKit?['drums']:D.split?STRIPS.map(x=>x[0]):['vdrum'];
 const alone=on=>{if(on){ALN=alnIds();ALN.forEach(id=>api.mxSolo?.(id,true))}else{(ALN||alnIds()).forEach(id=>api.mxSolo?.(id,false));ALN=null}const b=$('vdAlone');if(b){b.classList.toggle('on',!!ALN);b.setAttribute('aria-pressed',String(!!ALN))}};
 /* listen to a kit on its own (Dary: "och volca presets som industrial m fl"): two bars of its beat, everything else silent, then all as it was */
 const TRYB={'Fat analog':'Four on the floor','Boom (long kick)':'Rock','Tight electro':'Electro','Industrial (waveguide)':'Industrial','Lo-fi bit':'Breakbeat','Metal percussion':'Half time','String resonator':'Post-punk','808 boom (hip hop)':'Hip hop','909 house':'Four on the floor','Jazz brushes':'Jazz swing','Blues room':'Blues shuffle','Punk garage':'Punk','Reggae rimshot':'Reggae one drop','Latin percussion':'Latin (cowbell)','Disco':'Disco'};
 let TRY=0,UNTRY=null;const tryKit=name=>{ensure();const ac=api.ctx();if(!ac||!KITS[name])return;UNTRY?.();E.panic();
  const K=mkKit(name),bn=TRYB[name]||'Rock',P=parseBeat(BEATS[bn],bn),sd=60/(api.bpm()||120)/4,t0=ac.currentTime+.12,was=ALN;
  const keep=[D.parts,D.wg,D.sat,D.sub];D.parts=K.parts;D.wg=K.wg;D.sat=K.sat;D.sub=K.sub;pushG(); /* the hits take the kit's sound when they are made, so the swap lasts only this moment */
  try{for(let p=0;p<32;p++){const s=p%16;for(let i=0;i<NL;i++){const st=P.st[i][s];if(!st)continue;const sl=P.sl[i][s]||1;for(let r=0;r<sl;r++)laneHit(i,t0+p*sd+(p%2?sd*.12:0)+r*sd/sl,VEL[st]*(r?.85:1),null)}}}
  finally{[D.parts,D.wg,D.sat,D.sub]=keep}
  TRYING=1;if(!was)alone(true);msg('Listening: '+name+' with '+bn+'. Like it? Press Use this kit.');
  UNTRY=()=>{clearTimeout(TRY);UNTRY=null;TRYING=0;pushG();if(!was)alone(false)};TRY=setTimeout(()=>UNTRY?.(),(32*sd+1.2)*1000)};
 /* the Try picker keeps showing the kit being heard (Dary: "try knappen visar inte vilket kit som spela"), with ▶ again and Use this kit */
 /* Dary Dec 25: "play alone och playknappen spelar inte samma sak": ▶ plays the listed kit with its demo beat, Play alone plays your kit and pattern. Each button now says what it plays */
 const syncTry=()=>{const v=$('vdTry')?.value||'',g=$('vdTryGo');g.hidden=!v;$('vdTryUse').hidden=!v||v===D.kit;if(v){const bn=TRYB[v]||'Rock';g.textContent='▶ '+v+' + '+bn+' beat';g.title='Hear '+v+' for two bars with its demo beat ('+bn+'). Play alone plays your own kit and pattern'}const w=$('vdPlayWhat');if(w){const pn=D.pats?.[D.pat]?.name;w.textContent='plays '+(D.kit||'your own sound')+' + '+(pn?'your '+pn+' pattern':'your pattern')}};
 const updPlay=()=>{syncTry();const b=$('vdPlay');b.textContent=local?'■ Stop':'▶ Play alone';b.classList.toggle('on',!!local)};
 /* playing without the band: one clock together with the synth tracks (src/rig.js) */
 const stopAlone=()=>{local=null;updPlay();stopTimer();mark(-1)};
 ALONE.reg('drums',{on:()=>!!(D.on&&!D.asKit),clock:()=>local,start:c=>{ensure();local=c;updPlay();startTimer()},stop:stopAlone});
 const audition=i=>{ensure();const ac=api.ctx();if(ac)laneHit(i,ac.currentTime+.03,.9,null)};
 box.addEventListener('click',e=>{const t=e.target;
  if(t.closest('#vdTryGo')){const v=$('vdTry').value;if(v)tryKit(v);return}
  if(t.closest('#vdTryUse')){const v=$('vdTry').value,k=$('vdKit');if(v&&k){k.value=v;k.dispatchEvent(new Event('change',{bubbles:true}));syncTry()}return}
  if(t.closest('#vdSplit')){const a=ALN;if(a)alone(false);D.split=D.split?0:1;E.outs(!!D.split);save();syncSplit();if(a)alone(true);return}
  if(t.closest('#vdAlone')){if(!ALN){if(!D.on)setOn(1);if(!api.grid?.()?.playing&&!local)$('vdPlay')?.click()}alone(!ALN);return}
  const so=t.closest('[data-vdsolo]');if(so){const i=+so.dataset.vdsolo;SOLO.has(i)?SOLO.delete(i):SOLO.add(i);renderSeq();if(SOLO.has(i)&&!api.grid?.()?.playing&&!local)audition(i);return}
  if(t.closest('#vdOn')){if(D.on&&D.asKit)asKit(false);setOn(!D.on);return}
  if(t.closest('#vdSong')){D.song=D.song?0:1;if(D.song&&!D.on)setOn(1);save();syncSong();msg(D.song?'Plays the drums of the song in the Song tab (start it there).':'The song plays its own drums again.');return}
  if(t.closest('#vdPlay')){if(local){stopAlone();ALONE.stop('drums');return}ensure();const g=api.grid?.();if(g?.playing){if(!D.on)setOn(1);msg('The band is playing: the drum machine follows it.');return}
   const ac=api.ctx();if(!ac)return;{const c=ALONE.clock('drums')||{p:0,t:ac.currentTime+.08};D.on||setOn(1);local=local||c}updPlay();startTimer();if(!D.asKit)ALONE.start('drums',local);return}
  const pb=t.closest('[data-vdpat]');if(pb){const i=+pb.dataset.vdpat;if(local||api.grid?.()?.playing&&D.on){nextPat=i===D.pat?-1:i}else{D.pat=i;selStep=-1}save();render();return}
  const pp=t.closest('[data-vdp]');if(pp&&+pp.dataset.vdp>=6){audition(+pp.dataset.vdp);return}if(pp){D.sel=+pp.dataset.vdp;selStep=-1;save();render();audition(D.sel);return}
  const mb=t.closest('[data-vdm]');if(mb){const i=+mb.dataset.vdm;D.mute[i]=D.mute[i]?0:1;save();renderSeq();return}
  const sb=t.closest('[data-vds]');if(sb){const [i,s]=sb.dataset.vds.split(':').map(Number),P=pat();P.st[i][s]=[1,2,3,0][P.st[i][s]]??0;if(P.name&&!/ \(edited\)$/.test(P.name))P.name+=' (edited)';if(P.st[i][s]&&!api.grid?.()?.playing&&!local)audition(i);save();renderSeq();return}
  const sl=t.closest('[data-vdsl]');if(sl&&selStep>=0){pat().sl[D.sel][selStep]=+sl.dataset.vdsl;if(!pat().st[D.sel][selStep])pat().st[D.sel][selStep]=1;save();renderSeq();renderLock();return}
  if(t.closest('#vdLkClr')){delete pat().lk[D.sel+':'+selStep];save();render();return}
  if(t.closest('#vdLkDone')){selStep=-1;render();return}
  if(t.closest('#vdFill')){D.fill=D.fill?0:1;save();syncFill();return}
  if(t.closest('#vdClr')){{const o=pat();D.pats[D.pat]=parseBeat(BEATS.Empty);D.pats[D.pat].len=o.len||16;D.pats[D.pat].tri=o.tri||0}selStep=-1;save();render();msg('Pattern cleared.');return}
  if(t.closest('#vdCopy')){const gp=api.gridPat?.();if(!gp){msg('No drum grid beat to copy.');return}
   const row=id=>{const i=gp.ids.indexOf(id);return i<0?null:gp.pat[i]},pick=(...ids)=>{for(const id of ids){const r=row(id);if(r&&r.some(Boolean))return r}return null};
   const map=[pick('kick'),pick('snare'),pick('ch'),pick('oh'),pick('clap'),pick('conga'),pick('ride'),pick('crash'),pick('rim'),pick('cb'),pick('sh'),pick('lt'),pick('ht')],n=Math.min(16,gp.len||16),P=parseBeat(BEATS.Empty);P.len=n;
   map.forEach((r,i)=>{if(r)for(let s=0;s<n;s++)P.st[i][s]=Math.min(2,+r[s]||0)});D.pats[D.pat]=P;selStep=-1;save();render();msg('Copied the drum grid beat into pattern '+'ABCDEFGH'[D.pat]+'.');return}});
 seqEl.addEventListener('contextmenu',e=>{const sb=e.target.closest('[data-vds]');if(!sb)return;e.preventDefault();const [i,s]=sb.dataset.vds.split(':').map(Number);if(i>=6){msg('Step locks are for the six sound parts. The extra drums take their sound from the kit.');return}
  if(D.sel===i&&selStep===s){selStep=-1}else{D.sel=i;selStep=s}render()});
 box.addEventListener('change',e=>{const t=e.target;
  if(t.id==='vdKit'&&t.value){const k=mkKit(t.value);D.kit=t.value;D.parts=k.parts;D.wg=k.wg;D.sat=k.sat;D.sub=k.sub;selStep=-1;pushG();for(let i=0;i<6;i++)E.post({upd:{p:i,q:D.parts[i]}});save();render();msg(t.value+' loaded.');return}
  if(t.id==='vdTry'){if(t.value)tryKit(t.value);else if(UNTRY){E.panic();UNTRY()}syncTry();return}
  if(t.id==='vdBeat'&&BEATS[t.value]){const P=parseBeat(BEATS[t.value],t.value);P.name=t.value;D.pats[D.pat]=P;selStep=-1;const bk=D.bkit!==0&&BEATKIT[t.value];if(bk&&bk!==D.kit){const k=$('vdKit');k.value=bk;k.dispatchEvent(new Event('change',{bubbles:true}));msg(t.value+' with the '+bk+' kit. Untick "Beat sets the kit" to keep your own sound.')}save();render();return}
  if(t.id==='vdBkit'){D.bkit=t.checked?1:0;save();return}
  if(t.id==='vdBpm'){const v=Math.max(60,Math.min(220,Math.round(+t.value||0)));if(!v)return;const b=document.getElementById('bpm');if(b){b.value=v;b.dispatchEvent(new Event('input',{bubbles:true}));b.dispatchEvent(new Event('change',{bubbles:true}))}t.value=api.bpm?.()||v;return}
  if(t.id==='vdLen'){pat().len=+t.value;save();renderSeq()}});
 document.getElementById('vdGo')?.addEventListener('click',()=>{const m=document.getElementById('vdrumUi');if(!m)return;if(m.classList.contains('closed'))m.querySelector('.mh')?.click();m.scrollIntoView({behavior:'smooth',block:'start'})}); /* the button by Drums jumps here */
 window.__songDrumsTaken=()=>!!(D.on&&D.song); /* only while Dary has it on and set to play the song's drums */
 {const host=document.querySelector('#songUi .mb .bar');if(host){const l=document.createElement('label');l.className='chk';l.title='The Volca Drum-style drum machine plays the drums of this song (its own pattern, in the song\'s tempo) instead of the song\'s drum part. Untick to hear the song\'s own drums';l.innerHTML='<input type="checkbox" id="vdSongChk"> Drum machine plays the drums';host.appendChild(l);l.querySelector('input').addEventListener('change',e=>{D.song=e.target.checked?1:0;if(D.song&&!D.on)setOn(1);save();syncSong()})}}
 /* the drum kit pickers (Drums, mixer card: Category "Drum machines") offer it too, as a hand pick (Dary, Dec 20: "ser inte volca").
    Picking it switches this machine on and the recorded kit off; picking a real kit again switches it back. The app's own kit setting never changes to it:
    the pick is caught before the app sees it (stopImmediatePropagation), so genres, presets and saved songs can never choose it. */
 const VK='__volca',VN='Volca Drum-style drum machine',KS=['kit','dkit'];
 const drumsBtn=()=>document.getElementById('drumsTop'),drumsOn=()=>drumsBtn()?.getAttribute('aria-pressed')!=='false';
 const addOpt=()=>KS.forEach(id=>{const k=document.getElementById(id);if(k&&![...k.options].some(o=>o.value===VK)){const o=document.createElement('option');o.value=VK;o.textContent=VN;k.appendChild(o)}
  if(k&&!(k.nextElementSibling?.dataset?.dsw)){const w=document.createElement('span');w.className='rsw dk';w.dataset.dsw=id;w.setAttribute('role','group');w.setAttribute('aria-label','Drums: recorded or synth');
   w.innerHTML='<button type="button" data-v="" title="Real recorded drum kits">Recorded</button><button type="button" data-v="1" title="The Volca Drum-style drum machine plays the beat. Your kit is kept: switch back any time">Synth</button>';
   w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const on=!!b.dataset.v,s=document.getElementById(id);if(!s||on===!!(D.asKit&&D.on))return;s.value=on?VK:api.kitName();s.dispatchEvent(new Event('change',{bubbles:true}));paintSw()});k.after(w)}
  paintSw()});
 const paintSw=()=>document.querySelectorAll('[data-dsw] button').forEach(b=>{const v=String(!!b.dataset.v===!!(D.asKit&&D.on));if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)}); /* the same Recorded | Synth switch as the band parts have (Dary, Dec 21): it only picks in this list, by hand */
 addOpt();setInterval(()=>{addOpt();const k=document.getElementById('kit');if(D.asKit&&D.on&&k&&k.value!==VK&&document.activeElement!==k)k.value=VK;showBeat();const tb=document.getElementById('vdBpm');if(tb&&document.activeElement!==tb){const v=String(api.bpm?.()||'');if(tb.value!==v)tb.value=v}},700); /* the app redraws its pickers now and then; while it plays as the kit, the kit picker (and the mixer card) shows it */
 /* as the drum kit, the app's drum hits play its parts: whatever beat, genre, real drummer, fill or song is playing */
 /* every drum of the app gets its own voice (Dary, Dec 20: "lite få trummor i volca det låter tunt"): the kit's six parts, plus a sub under the kick,
    snare wires, ride, crash, rim, cowbell, shaker and two more toms. The extra voices take the drive/bit of the part they sit with, so each kit keeps its colour.
    Voices 0-5 = the parts, 6-14 = the extras; the number after it is the mixer channel (part) it sounds on. */
 const XP=(i,o={})=>{const q=clone(D.parts[i]);for(const [k,v] of Object.entries(o)){if(k==='a'||k==='b')Object.assign(q.l[k==='a'?0:1],v);else q[k]=v}return q};
 const XN=(i,l1,l2,o)=>{const p=D.parts[i];return PT(l1,l2,{drive:p.drive,bit:p.bit,fold:p.fold*.5,send:p.send,...o})};
 const KV={kick:(q=D.parts[0])=>[[0,q,1],[6,XN(0,L(0,41,.8,{amt:.34,rate:.46}),L(0,41,.1,{lvl:0}),{fold:0,send:0,lvl:D.sub??.62}),1]],
  snare:(q=D.parts[1])=>[[1,q,1],[7,XN(1,L(3,4800,.58,{lvl:.5}),L(0,330,.32,{amt:.16,rate:.24,lvl:.75}),{lvl:.86}),1]], /* Dec 22 (Dary: the snare bothers most): a second body tone (330 Hz, like the two-oscillator analog snares) and broad noise up to 4.8 kHz instead of a high hiss */
  ch:(q=D.parts[2])=>[[2,q,1]],sh:()=>[[14,XP(2,{a:{rel:Math.max(0,D.parts[2].l[0].rel-.08)},lvl:D.parts[2].lvl*.6,pan:.3}),.8]],
  oh:(q=D.parts[3])=>[[3,q,1]],tom:(q=D.parts[5])=>[[5,q,1]],
  ride:()=>[[8,XN(2,L(1,3300,.74,{mod:1,amt:.42,rate:.93,lvl:.4}),L(4,6100,.72,{lvl:.6}),{pan:.3,lvl:.5,drive:0}),1]],
  crash:()=>[[9,XN(3,L(2,4800,.86,{lvl:.8}),L(4,7600,.82,{mod:1,amt:.3,rate:.9,lvl:.5}),{pan:-.35,lvl:.62}),1]],
  clap:(q=D.parts[4])=>[[4,q,1]],
  rim:()=>[[10,XN(4,L(0,1750,.2,{lvl:.75}),L(4,2600,.22,{lvl:.6}),{pan:.1,lvl:.62,send:0}),1]],
  cb:()=>[[11,XN(4,L(1,560,.42,{lvl:.6,eg:0}),L(1,845,.42,{lvl:.5,eg:0}),{pan:.2,lvl:.42}),1]],
  lt:()=>[[15,up(XP(5,{pan:.35}),-.07),1]],ht:()=>[[12,up(XP(5,{pan:-.1}),.05),1]],conga:()=>[[13,up(XP(5,{pan:.35,drive:0}),.11),.9]]};
 const OUTOF=[0,1,2,3,4,5,0,1,2,3,4,4,5,5,2,5];
 const PID=['kick','snare','ch','oh','clap','tom',...LX.map(x=>x[1])],LANE={kick:0,snare:1,ch:2,oh:3,clap:4,ride:6,crash:7,rim:8,cb:9,sh:10,lt:11,ht:12,conga:12};
 /* Character (Dary, Dec 22: "borde kunna variera mer mellan synth och analogt sound"): one knob from warm analog to hard digital, for the whole kit.
    The middle (default) leaves every sound as it was. Analog: warmer drive, a little longer, and each hit drifts in pitch and level (three round-robin variants,
    so the made hits can still be reused). Digital: bit reduction, wave folding, metallic ring on the noise, shorter and harder. */
 let RRN=0;const RR=[[0,1],[.0035,.95],[-.003,1.04]];
 const chq=(q,x)=>{const c=D.char??.5;if(Math.abs(c-.5)<.02)return q;const a=Math.max(0,(.5-c)*2),d=Math.max(0,(c-.5)*2),r=RR[(RRN++)%3],o=clone(q);
  for(const l of o.l){if(a){l.pit=Math.max(0,Math.min(1,l.pit+r[0]*a));l.rel=Math.min(1,l.rel+.05*a);if(l.src===2)l.src=4;if(l.src===0&&l.mod===0)l.amt=(l.amt||0)*(1+.35*a)}
   if(d){l.rel=Math.max(0,l.rel-.07*d);if(l.src>=2&&!l.amt){l.mod=1;l.amt=.22*d;l.rate=.9}}}
  if(a){o.drive=Math.min(1,(o.drive||0)+.3*a);o.lvl=(o.lvl||.85)*(1+(r[1]-1)*a)*(1-.28*a)} /* the extra drive is louder: keep the level */
  if(d){o.bit=Math.max(o.bit||0,.42*d);o.fold=Math.max(o.fold||0,.22*d);o.drive=Math.min(1,(o.drive||0)+.15*d)}
  for(const k of ['pit','rel','amt','lvl'])for(const l of o.l)if(typeof l[k]==='number')l[k]=Math.round(l[k]*1000)/1000;
  return o};
 const laneHit=(i,t,v,q)=>{for(const [x,q0,g] of KV[PID[i]](q||undefined)){const qq=chq(q0,x);if(!E.baked(x,OUTOF[x],v*g,qq,t))E.post({ev:[{t,p:x,o:OUTOF[x],v:v*g,q:qq}]})}}; /* its own sequencer plays the made hits too (Dec 21: "uppspelning i mixern knastrar förfärligt" with Volca and a bass loop); a hit with a new sound or lock plays live until it is made */
 const kitHit=(id,t,v)=>{const f=KV[id];if(!f||TRYING)return;const ac=api.ctx();if(!ac)return;E.kitLvl();const tt=Math.max(t,ac.currentTime),vv=Math.max(.12,Math.min(1,Math.pow(Math.max(0,v),.6)));
  if(silent(LANE[id]))return;for(const [x,q0,g] of f()){const o=OUTOF[x],q=chq(q0,x);if(!E.baked(x,o,vv*g,q,tt))E.post({ev:[{t:tt,p:x,o,v:vv*g,q}]})}};
 PRE=()=>{const L=[];for(const id of ['kick','snare','ch','oh','clap','ride','crash','rim','cb','sh','lt','ht','tom','conga'])if(KV[id])for(const [x,q] of KV[id]())L.push([x,OUTOF[x],q]);E.prebake(L)};
 const asKit=on=>{const k=document.getElementById('kit');
  if(on){D.asKit=1;api.kitGate?.(kitHit);try{PRE()}catch(e){console.warn('Volca bake',e)}if(!drumsOn())drumsBtn()?.click();E.asKit?.(true);if(!D.on)setOn(1);setTimeout(mixVis,0);msg('Plays as the drum kit: every beat, genre, drummer and fill of the app plays on its sounds, through the Drums channel. Pick a kit again to get it back.')}
  else{D.asKit=0;api.kitGate?.(null);E.asKit?.(false);setTimeout(mixVis,0);if(D.kitMuted&&!drumsOn())drumsBtn()?.click();D.kitMuted=0;KS.forEach(id=>{const x=document.getElementById(id);if(x&&x.value===VK&&api.kitName)x.value=api.kitName()})}save()};
 document.addEventListener('change',e=>{const el=e.target;if(!KS.includes(el.id))return;
  if(el.value===VK){e.stopImmediatePropagation();KS.forEach(id=>{const x=document.getElementById(id);if(x)x.value=VK});asKit(true);paintSw();return}
  if(D.asKit){asKit(false);if(D.on)setOn(0)}setTimeout(paintSw,0)},true);
 if(D.asKit||D.kitMuted){D.asKit=1;asKit(false)} /* it starts off: give the kit back if it was taken last time */
 const dropSolo=()=>['vdrum',...STRIPS.map(x=>x[0])].forEach(id=>{if(api.mxSoloOn?.(id))api.mxSolo(id,false)}); /* a solo left from last time, or saved with a song, would silence the whole app */
 render();setOn(0);syncSplit();syncFill();dropSolo();{const c=$('vdBkit');if(c)c.checked=D.bkit!==0;const tb=$('vdBpm');if(tb)tb.value=String(api.bpm?.()||120)}
 /* saved with the song (src/rig.js): patterns, kit and knobs, and whether it was on or played as the kit. A song saved before this leaves the machine as it is */
 {const sig=x=>JSON.stringify([x.kit,x.pats.map(P=>[fixP(P).st,P.sl,P.lk,P.len,P.tri||0])]),was0=sig(DEF());
 PARTS.reg('drums',full=>full||D.on||sig(D)!==was0?D:null,s=>{if(ALN)alone(false);dropSolo();
  if(!s||s.v!==VERS||!Array.isArray(s.parts)||s.parts.length!==6||!Array.isArray(s.pats)||s.pats.length!==D.pats.length)return;
  if(local)stopAlone();const as=!!(s.on&&s.asKit);if(D.asKit&&!as)asKit(false);const keep=D.kitMuted;D={...D,...s,on:0,asKit:as&&D.asKit?1:0,kitMuted:keep};D.pats.forEach(fixP);while(D.mute.length<NL)D.mute.push(0);selStep=-1;nextPat=-1;
  $('vdKit').value=D.kit||'';pushG();for(let i=0;i<6;i++)E.post({upd:{p:i,q:D.parts[i]}});if(api.ctx())E.outs(!!D.split);if(as)asKit(true);setOn(!!s.on);save();render();syncSplit();syncFill();paintSw()})}
 /* "Leads the band" (Dary, Dec 22: "om jag vill utgå från att volca styr så vill jag kunna välja det för resten av bandet", "som ett aktivt val"):
    an on/off choice, off by default, kept in the app state (S.vdlead) so a saved song keeps it. While it is on and the machine plays, the app's own drums rest,
    the band plays in the machine's tempo and swing (they share them anyway) and a bass playing "With the kick drum" follows the machine's kick. Off: all as before. */
 const kickRow=()=>{const P=pat(),len=P.len||16,r=Array(16).fill(0);if(P.tri){for(let k=0;k<len;k++)if(P.st[0][k])r[Math.min(15,Math.floor(k*4/3))]=1}else for(let s=0;s<16;s++)r[s]=P.st[0][s%len]?1:0;return r};
 const syncLead=()=>{const b=$('vdLead'),on=!!api.lead?.();if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}};
 const lead=on=>{api.setLead?.(!!on);if(on){if(D.asKit)asKit(false);if(!D.on)setOn(1);msg('The drum machine leads the band: the band plays to its beat, tempo and swing, and the app\'s own drums rest. Click again to give the drums back.')}else msg('The band has its own drums again.');syncLead()};
 box.addEventListener('click',e=>{if(e.target.closest('#vdLead'))lead(!api.lead?.())});setInterval(syncLead,1000);syncLead();
 window.__p16vd={lead,leading:()=>!!(api.lead?.()&&D.on&&!D.asKit),kick:()=>kickRow(),patterns:()=>Object.keys(BEATS).filter(k=>k!=='Empty'),
  pattern:name=>{const s=$('vdBeat');if(!BEATS[name]||!s)return false;s.value=name;s.dispatchEvent(new Event('change',{bubbles:true}));return true},
  kits:()=>Object.keys(KITS),kit:name=>{const k=$('vdKit');if(!KITS[name]||!k)return false;k.value=name;k.dispatchEvent(new Event('change',{bubbles:true}));return true}};
 return {on:()=>!!D.on,state:()=>D,engine:E,hit,gain:gainNow,leads:()=>!!(D.on&&!D.asKit),kickRow};
}

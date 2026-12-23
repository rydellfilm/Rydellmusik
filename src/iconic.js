// Five famous synth sounds for the keyboard (Dary, Dec 20 2026: "implementera Braams, Yamaha CS-80, Supersaw, FM-bas, Sync-leads").
//  - Braams: the huge, low "Inception" brass hit: low brass saws + sub bass + brass rasp + saturation + a very big reverb.
//  - CS-80-style: Yamaha CS-80 brass and pads (Blade Runner): two detuned channels, high-pass + 12 dB low-pass with the
//    CS-80 filter contour (initial level, attack level), slow brass swell, delayed vibrato, ensemble chorus, long hall.
//  - Supersaw: Roland JP-8000 style, seven stacked saws with the JP-8000 detune and mix curves and its key-tracked high-pass.
//  - FM growl bass: modern FM (DX7 / FM8 / Serum style): a 3-operator stack with feedback, wavefolder, distortion and a
//    talking formant filter, with a tempo-synced wobble.
//  - Sync lead: Sequential Prophet-5 style hard sync: oscillator A restarts with oscillator B, the filter contour sweeps
//    A's pitch (Poly-Mod), 4-pole filter, distortion.
// This is part of the hand-picked synth exception to the no-synth rule (see src/vsynth.js): these play ONLY when Dary picks them
// by hand in "Keyboard plays" or in a song part's Instrument menu. Genres, presets, the band and fallbacks never pick them
// (tools/no-synth-check.mjs makes sure). They run in their own AudioWorklet (no OscillatorNode) on the shared makeSynth host.
import {makeSynth,knob,seg,bindPanel,hz,ms,HOOK} from './vsynth.js';

/* ---------- the DSP (one AudioWorklet processor, 'p16-iconic') ---------- */
const PROC=`
const ft=x=>x<-3?-1:x>3?1:x*(27+x*x)/(27+9*x*x);
const TM=v=>.001*Math.pow(10,4*v);
const SSO=[-.11002313,-.06288439,-.01952356,0,.01991221,.06216538,.10745242]; /* JP-8000 supersaw detune offsets (A. Szabo's measurements) */
const VOW=[[300,870,2240],[400,800,2600],[530,1000,2500],[730,1090,2440],[660,1700,2400],[390,2300,3000]]; /* u, o, oh, a, ae, e formants (Hz) */
let SB=0,SH=0; /* state-variable filter (TPT): returns low-pass, leaves band-pass in SB and high-pass in SH (no allocation per sample) */
function svf(st,x,g,k){const a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,v3=x-st[1],v1=a1*st[0]+a2*v3,v2=st[1]+a2*st[0]+a3*v3;st[0]=2*v1-st[0];st[1]=2*v2-st[1];SB=v1;SH=x-k*v1-v2;return v2}
const blep=(t,d)=>{if(t<d){t/=d;return t+t-t*t-1}if(t>1-d){t=(t-1)/d;return t*t+t+t+1}return 0};
function mkV(){const r=n=>{const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=Math.random();return a};
 return {sp:r(7),lp:r(7),pp:Math.random(),sub:0,mp:0,sl:0,yd:0,fm:new Float64Array(3),fb:[0,0],hp:[0,0],l1:[0,0],l2:[0,0],lad:new Float64Array(4),fo:[[0,0],[0,0],[0,0]],kh:0,
  cur:60,tgt:60,dr:0,fe:{s:0,v:0},ae:{s:0,v:0},vel:.8,n:60,id:null,age:0,t:0}}
class IC extends AudioWorkletProcessor{
 constructor(o){super();const q=(o&&o.processorOptions)||{};this.sr=sampleRate;this.V=[];for(let i=0;i<(q.voices||8);i++)this.V.push(mkV());
  this.p={mode:2,glide:0,leg:1,sawL:1,sawN:1,sawDet:.3,sawMix:.5,sawHP:0,lowL:0,pulL:0,pw:.5,pwm:0,subL:0,subOct:-12,synL:0,synBase:7,synEnv:0,synLfo:0,synMst:0,
   fmL:0,fmR1:1,fmI1:1,fmR2:2,fmI2:0,fmFb:0,fmEnv:0,fmLfo:0,fold:0,nL:0,scoop:0,scoopT:.3,
   hpC:0,hpQ:.1,lpT:0,cut:.6,res:.1,env:2,ktrk:.5,lfoCut:0,vowel:0,vowPos:.5,vowLfo:0,vowEnv:0,
   fil:0,fa:.1,fd:.5,fs:.5,fr:.5,aa:.01,ad:.5,as:1,ar:.4,lhz:5,lwave:0,vib:0,vibDel:0,trem:0,raspHz:0,rasp:0,vel:.5,velCut:.5,drift:.2,
   drive:0,drvMix:1,drvTone:.7,chorus:0,width:0,rvMix:0,rvSize:3,rvPre:20,rvDamp:.5,gain:1,bend:0,modw:0,mwVib:.3,mwCut:0,mwLfo:0};
  this.ev=[];this.keys=[];this.age=0;this.lastN=null;this.lph=0;this.sh=0;this.acc=new Float32Array(128);this.quiet=0;this.idle=true;this.dcx=0;this.dcy=0;this.tn=0;
  const sr=this.sr;this.cb=new Float32Array(8192);this.cw=0;this.cph=[0,.333,.667];
  this.LEN=[29.7,37.1,41.1,43.7,53.3,59.9,67.7,73.1].map(ms=>Math.round(ms*sr/1000*1.6));this.dl=this.LEN.map(n=>new Float32Array(n+2));this.dw=this.LEN.map(()=>0);this.dlp=new Float64Array(8);this.fy=new Float64Array(8);this.fg=new Float64Array(3);
  this.pre=new Float32Array(Math.ceil(sr*.2));this.prw=0;this.ap=[[Math.round(sr*.0047),0],[Math.round(sr*.0036),0],[Math.round(sr*.0127),0],[Math.round(sr*.0093),0]].map(([n])=>({b:new Float32Array(n),w:0}));
  this.p0={...this.p};this.port.onmessage=e=>{const d=e.data;if(d.reset)this.p={...this.p0};if(d.p)Object.assign(this.p,d.p);if(d.ev){for(const x of d.ev)this.ev.push(x);this.ev.sort((a,b)=>a.t-b.t);this.idle=false;this.quiet=0;this.got=(this.got||0)+1}
   if(d.panic){this.ev=[];this.keys=[];for(const v of this.V){v.id=null;if(v.ae.s)v.ae.s=3;if(v.fe.s)v.fe.s=3}}};
 }
 start(v,x,glideFrom){const p=this.p;if(v.ae.s===0){v.hp.fill(0);v.l1.fill(0);v.l2.fill(0);v.lad.fill(0);v.fo.forEach(f=>f.fill(0));v.fb=[0,0];v.fe.v=p.fil;v.t=0}
  v.id=x.id;v.n=x.n;v.tgt=x.n;v.cur=glideFrom!=null?glideFrom:x.n;v.vel=x.v;v.age=++this.age;v.fe.s=1;v.ae.s=1}
 doEv(x){const p=this.p;if(x.set){Object.assign(p,x.set);return} /* knobs locked to a step (src/synthtracks.js) */
  if(p.mode===2){
   if(x.on){let v=this.V.find(u=>u.ae.s===0);if(!v){for(const u of this.V)if(u.id===null&&(!v||u.age<v.age))v=u}if(!v){for(const u of this.V)if(!v||u.age<v.age)v=u}
    const gl=p.glide>0&&this.lastN!=null?this.lastN:null;v.t=0;this.start(v,x,gl);this.lastN=x.n}
   else for(const v of this.V)if(v.id===x.id){v.id=null;v.fe.s=3;v.ae.s=3}
   return}
  const v=this.V[0],K=this.keys;
  if(x.on){const was=K.length;K.push({id:x.id,n:x.n});
   if(was&&p.leg&&v.ae.s&&v.ae.s!==3){v.tgt=x.n;v.id=x.id;v.n=x.n;if(!(p.glide>0))v.cur=x.n}
   else{v.t=0;this.start(v,x,p.glide>0&&this.lastN!=null&&v.ae.s?this.lastN:null)}this.lastN=x.n}
  else{const i=K.findIndex(k=>k.id===x.id);if(i<0)return;K.splice(i,1);
   if(K.length){const k=K[K.length-1];v.tgt=k.n;v.n=k.n;v.id=k.id;if(!(p.glide>0))v.cur=k.n;this.lastN=k.n}else{v.id=null;v.fe.s=3;v.ae.s=3}}}
 process(_,outs){const o=outs[0],L=o[0],R=o[1]||o[0],n=L.length,p=this.p,sr=this.sr,acc=this.acc;
  if(this.idle){L.fill(0);if(R!==L)R.fill(0);return true}
  acc.fill(0,0,n);const t0=currentTime;let live=0;
  const A=1-Math.exp(-1.6/(TM(p.aa)*sr)),D=1-Math.exp(-3/(TM(p.ad)*sr)),RA=1-Math.exp(-3/(TM(p.ar)*sr)),FA=1-Math.exp(-1.6/(TM(p.fa)*sr)),FD=1-Math.exp(-3/(TM(p.fd)*sr)),FR=1-Math.exp(-3/(TM(p.fr)*sr));
  const N7=Math.max(1,Math.min(7,Math.round(p.sawN))),dx=p.sawDet,det=N7>1?(dx<.5?dx*.42*(1+dx):.315+(dx-.5)*1.37*(dx+.2)):0; /* JP-8000-like nonlinear detune knob */
  const cm=N7>1?-.55366*p.sawMix+.99785:1,sm=N7>1?-.73764*p.sawMix*p.sawMix+1.2841*p.sawMix+.044372:0,sn=1/Math.sqrt(cm*cm+(N7-1)*sm*sm*.5+1e-9);
  const offs=N7===7?SSO:N7===1?[0]:Array.from({length:N7},(_,q)=>(q/(N7-1)*2-1)*.11);
  const kres=p.res*4.1,k12=2-1.96*p.res,khp=2-1.9*p.hpQ;
  for(let b=0;b<n;b+=16){const e=Math.min(n,b+16),NB=e-b;
   while(this.ev.length&&this.ev[0].t<=t0+b/sr)this.doEv(this.ev.shift());
   this.lph+=p.lhz*NB/sr;if(this.lph>=1){this.lph-=Math.floor(this.lph);this.sh=Math.random()*2-1}
   const ph=this.lph,lv=p.lwave===1?1-4*Math.abs(ph-.5):p.lwave===2?1-2*ph:p.lwave===3?(ph<.5?1:-1):p.lwave===4?this.sh:Math.sin(6.2831853*ph),lu=.5+.5*lv;
   const mw=p.modw,rasp=p.rasp>0?Math.sin(6.2831853*(t0+b/sr)*p.raspHz):0;
   for(const v of this.V){if(v.ae.s===0)continue;live++;v.t+=NB/sr;
    const gc=p.glide>0?1-Math.exp(-NB/(sr*TM(p.glide)*.35)):1;v.cur+=(v.tgt-v.cur)*gc;v.dr=v.dr*.995+(Math.random()-.5)*.05;
    const vd=p.vibDel>0?Math.min(1,Math.max(0,(v.t-p.vibDel)/.4)):1,sc=p.scoop?p.scoop*Math.exp(-v.t/Math.max(.005,p.scoopT*.25)):0;
    const st=v.cur+p.bend+lv*(p.vib*vd+mw*p.mwVib*.5)+v.dr*p.drift*.2-sc,f0=440*Math.pow(2,(st-69)/12),d0=Math.min(.45,f0/sr);
    const FE=v.fe.v,velc=p.vel>0?1-p.vel+p.vel*v.vel:1;
    let fc=20*Math.pow(1000,p.cut)*Math.pow(2,p.env*FE+p.ktrk*(v.n-60)/12+p.lfoCut*lv+p.velCut*(v.vel-.75)*2+mw*p.mwCut+rasp*p.rasp);fc=Math.max(25,Math.min(sr*.45,fc));
    const g24=1-Math.exp(-Math.PI*fc/sr),g12=Math.tan(Math.PI*Math.min(fc,sr*.24)/sr),ghp=Math.tan(Math.PI*Math.min(sr*.24,20*Math.pow(100,p.hpC))/sr);
    const kh=p.sawHP?1-Math.exp(-6.2831853*f0/sr):0; /* JP-8000: high-pass at the note's own pitch */
    const sync=p.synL>0?Math.min(.45,d0*Math.pow(2,(p.synBase+p.synEnv*FE+p.synLfo*lu+mw*p.mwLfo*12)/12)):0;
    const fi1=p.fmI1*(1+p.fmEnv*FE+(p.fmLfo+mw*p.mwLfo)*lu),fi2=p.fmI2*(1+.5*p.fmEnv*FE);
    let vp=Math.max(0,Math.min(1,p.vowPos+p.vowLfo*lv+p.vowEnv*FE))*(VOW.length-1),vi=Math.min(VOW.length-2,Math.floor(vp)),vf=vp-vi;
    const fg=this.fg;for(let q=0;q<3;q++)fg[q]=Math.tan(Math.PI*Math.min(sr*.24,VOW[vi][q]*(1-vf)+VOW[vi+1][q]*vf)/sr);
    const pw=Math.max(.05,Math.min(.95,p.pw+p.pwm*lv*.4)),ag=velc*(1-p.trem*.5*(1-lv));
    for(let i=b;i<e;i++){let s=0;
     if(p.sawL>0){let x=0;for(let q=0;q<N7;q++){const dq=d0*(1+offs[q]*det);let pq=v.sp[q]+dq;if(pq>=1)pq-=1;v.sp[q]=pq;
       let y=2*pq-1;if(pq<dq){const t=pq/dq;y-=t+t-t*t-1}else if(pq>1-dq){const t=(pq-1)/dq;y-=t*t+t+t+1}x+=y*(q===(N7>>1)?cm:sm)}
      x*=sn;if(kh){v.kh+=(x-v.kh)*kh;x-=v.kh}s+=x*p.sawL}
     if(p.lowL>0){const dq=d0*.5;let pq=v.lp[0]+dq;if(pq>=1)pq-=1;v.lp[0]=pq;let y=2*pq-1;if(pq<dq){const t=pq/dq;y-=t+t-t*t-1}else if(pq>1-dq){const t=(pq-1)/dq;y-=t*t+t+t+1}
      const dq2=d0*.5*1.004;let p2=v.lp[1]+dq2;if(p2>=1)p2-=1;v.lp[1]=p2;let y2=2*p2-1;if(p2<dq2){const t=p2/dq2;y2-=t+t-t*t-1}else if(p2>1-dq2){const t=(p2-1)/dq2;y2-=t*t+t+t+1}
      s+=(y+y2)*.5*p.lowL}
     if(p.pulL>0){let pp=v.pp+d0;if(pp>=1)pp-=1;v.pp=pp;s+=((pp<pw?1:-1)+blep(pp,d0)-blep((pp-pw+1)%1,d0))*p.pulL}
     if(p.subL>0){v.sub+=d0*Math.pow(2,p.subOct/12);if(v.sub>=1)v.sub-=1;s+=Math.sin(6.2831853*v.sub)*p.subL}
     if(p.synL>0){ /* hard sync with band-limited steps (1 sample late, so the step before can be corrected too) */
      let mp=v.mp+d0,sl=v.sl+sync,cur,h=0,fr=0;
      if(mp>=1){mp-=1;fr=mp/d0;const at=Math.min(1,v.sl+sync*(1-fr));const atw=at>=1?at-1:at;h=2*atw;sl=fr*sync}
      else if(sl>=1){sl-=1;fr=sl/sync;h=2}
      cur=2*sl-1;let prev=v.yd;if(h){cur+=h*.5*(1-fr)*(1-fr);prev-=h*.5*fr*fr}
      v.mp=mp;v.sl=sl;v.yd=cur;const ms=2*mp-1;s+=(prev+ms*p.synMst)*p.synL}
     if(p.fmL>0){const F=v.fm,fb=(v.fb[0]+v.fb[1])*.5*p.fmFb;F[2]+=d0*p.fmR2;if(F[2]>=1)F[2]-=Math.floor(F[2]);F[1]+=d0*p.fmR1;if(F[1]>=1)F[1]-=Math.floor(F[1]);F[0]+=d0;if(F[0]>=1)F[0]-=1;
      const m2=Math.sin(6.2831853*F[2])*fi2,m1=Math.sin(6.2831853*(F[1]+m2+fb));v.fb[1]=v.fb[0];v.fb[0]=m1;s+=Math.sin(6.2831853*(F[0]+fi1*m1))*p.fmL}
     if(p.nL>0)s+=(Math.random()*2-1)*p.nL;
     if(p.fold>0){const z=s*(1+p.fold*4);s=Math.sin(1.5707963*Math.max(-8,Math.min(8,z)))}
     s*=.35;
     if(p.hpC>0){svf(v.hp,s,ghp,khp);s=SH}
     if(p.lpT===1){const y=v.lad;for(let os=0;os<2;os++){const x=ft(s*(1+.5*kres)-kres*y[3]),s0=ft(y[0]),s1=ft(y[1]),s2=ft(y[2]);y[0]+=g24*(x-s0);y[1]+=g24*(s0-s1);y[2]+=g24*(s1-s2);y[3]+=g24*(s2-ft(y[3]))}s=y[3]}
     else if(p.lpT===0)s=svf(v.l1,ft(s*1.2)/1.2,g12,k12);
     else s=svf(v.l2,svf(v.l1,s,g12,k12),g12,1.4); /* 2 = 24 dB from two 12 dB stages */
     if(p.vowel>0){let f=0;for(let q=0;q<3;q++){svf(v.fo[q],s,fg[q],.22);f+=SB*(q===2?.5:1)}s=s*(1-p.vowel)+f*p.vowel*1.6}
     const ae=v.ae,fe=v.fe;
     if(ae.s===1){ae.v+=(1.25-ae.v)*A;if(ae.v>=1){ae.v=1;ae.s=2}}else if(ae.s===2)ae.v+=(p.as-ae.v)*D;else if(ae.s===3){ae.v-=ae.v*RA;if(ae.v<2e-5){ae.v=0;ae.s=0}}
     if(fe.s===1){fe.v+=(1.25-fe.v)*FA;if(fe.v>=1){fe.v=1;fe.s=2}}else if(fe.s===2)fe.v+=(p.fs-fe.v)*FD;else if(fe.s===3)fe.v+=(p.fil*.5-fe.v)*FR;
     acc[i]+=s*ae.v*ag}
   }}
  /* drive, DC block, ensemble chorus, width, then a big stereo hall (8-line feedback delay network) */
  const dg=1+p.drive*24,tc=1-Math.exp(-6.283*500*Math.pow(2,p.drvTone*5.5)/sr),cb=this.cb,ch=p.chorus,mx=p.rvMix,LEN=this.LEN,DL=this.dl,DW=this.dw,dp=this.dlp;
  const gfb=LEN.map(n=>Math.pow(10,-3*n/(Math.max(.3,p.rvSize)*sr))),damp=1-Math.exp(-6.283*(1500+9000*(1-p.rvDamp))/sr),pre=this.pre,PL=pre.length,pd=Math.max(1,Math.min(PL-1,Math.round(p.rvPre*sr/1000)));
  let peak=0;
  for(let i=0;i<n;i++){let x=acc[i];
   if(p.drive>.01){const w=ft(x*dg+.08*p.drive)-ft(.08*p.drive);this.tn+=(w*(1.1-.55*p.drive)-this.tn)*tc;x=x*(1-p.drvMix)+this.tn*p.drvMix}
   const yv=x-this.dcx+.997*this.dcy;this.dcx=x;this.dcy=yv;x=yv;
   let l=x,r=x;cb[this.cw]=x;
   if(ch>0){const tap=dd=>{const pos=this.cw-dd+8192,i0=Math.floor(pos),f=pos-i0;return cb[i0&8191]*(1-f)+cb[(i0+1)&8191]*f};let wl=0,wr=0;
    for(let q=0;q<3;q++){this.cph[q]+=(q===0?.6:q===1?.83:5.9)/sr;if(this.cph[q]>=1)this.cph[q]-=1}
    const c0=Math.sin(6.2831853*this.cph[0]),c1=Math.sin(6.2831853*this.cph[1]),c2=Math.sin(6.2831853*this.cph[2])*.12,base=sr*.0075,dep=sr*.0024;
    wl=tap(base+dep*(c0+c2))+tap(base*1.3+dep*(c1-c2));wr=tap(base+dep*(-c0+c2))+tap(base*1.3+dep*(-c1-c2));
    l=x*(1-.45*ch)+wl*.5*ch;r=x*(1-.45*ch)+wr*.5*ch}
   this.cw=(this.cw+1)&8191;
   if(p.width>0){const m=(l+r)*.5,sd=(l-r)*.5*(1+p.width*2);l=m+sd;r=m-sd}
   if(mx>0){pre[this.prw]=(l+r)*.5;let u=pre[(this.prw-pd+PL)%PL];this.prw=(this.prw+1)%PL;
    for(const a of this.ap){const dv=a.b[a.w],w=u+dv*.6;a.b[a.w]=w;u=dv-w*.6;a.w=(a.w+1)%a.b.length}
    let sum=0;const y=this.fy;for(let q=0;q<8;q++){const d=DL[q],nq=LEN[q];y[q]=d[(DW[q]+1)%nq];sum+=y[q]}
    const hh=sum*.25;let rl=0,rr=0;
    for(let q=0;q<8;q++){const v=(y[q]-hh)*gfb[q];dp[q]+=(v-dp[q])*damp;const d=DL[q],nq=LEN[q];d[DW[q]]=dp[q]+u*.35;DW[q]=(DW[q]+1)%nq;if(q&1)rr+=y[q];else rl+=y[q]}
    l=l*(1-mx*.55)+rl*mx*.55;r=r*(1-mx*.55)+rr*mx*.55}
   l*=p.gain;r*=p.gain;l=l>1.4?1.4:l<-1.4?-1.4:l;r=r>1.4?1.4:r<-1.4?-1.4:r;
   L[i]=l;R[i]=r;const m=Math.abs(l)+Math.abs(r);if(m>peak)peak=m}
  if(!live&&!this.ev.length){this.quiet+=n;if(this.quiet>sr*.6&&peak<1e-4){this.idle=true;this.dlp.fill(0);this.port.postMessage({idle:this.got})}}else this.quiet=0;
  return true}
}
registerProcessor('p16-iconic',IC);`;
export const ICONIC_PROC={name:'p16-iconic',code:PROC};

/* ---------- the five sounds, each with a few variations ---------- */
/* times (aa, ad, ar, fa, fd, fr, glide) are 0..1 knob values: .25 = 10 ms, .5 = 100 ms, .75 = 1 s, 1 = 10 s */
export const ICONS=[['braams','Braams (Inception-style)'],['cs80','CS-80-style brass and pads'],['supersaw','Supersaw (JP-8000-style)'],['fmbass','FM growl bass'],['synclead','Sync lead (Prophet-5-style)'],['mxbass','Wavetable bass (modern, big)']];
export const ICON_SOUNDS={
 braams:{name:'Braams',sub:'Inception-style low brass · sub · saturation · huge hall',
  pre:{
   'Inception braam':{mode:2,sawL:.9,sawN:5,sawDet:.22,sawMix:.55,lowL:.75,pulL:.25,pw:.42,subL:.7,subOct:-12,lpT:1,cut:.2,res:.18,env:3.2,ktrk:.3,fil:0,fa:.6,fd:.78,fs:.45,fr:.72,
    aa:.5,ad:.8,as:.85,ar:.74,scoop:1.5,scoopT:.45,raspHz:31,rasp:.35,vel:.45,velCut:.8,drive:.62,drvMix:.85,drvTone:.45,chorus:.25,width:.3,rvMix:.42,rvSize:6,rvPre:35,rvDamp:.55,vib:0,gain:.375,mwCut:1.5,mwVib:0},
   'Dark brass swell':{mode:2,sawL:.9,sawN:5,sawDet:.2,sawMix:.5,lowL:.6,pulL:.2,pw:.4,subL:.55,subOct:-12,lpT:1,cut:.16,res:.12,env:3.4,ktrk:.3,fa:.74,fd:.82,fs:.6,fr:.75,
    aa:.7,ad:.85,as:.95,ar:.78,scoop:.8,scoopT:.6,raspHz:27,rasp:.22,vel:.4,velCut:.6,drive:.45,drvMix:.7,drvTone:.4,chorus:.35,width:.35,rvMix:.48,rvSize:7.5,rvPre:45,rvDamp:.6,gain:.4,mwCut:1.5,mwVib:0},
   'Distorted braam hit':{mode:2,sawL:1,sawN:7,sawDet:.25,sawMix:.6,lowL:.8,pulL:.3,pw:.35,subL:.8,subOct:-12,lpT:1,cut:.24,res:.22,env:3.6,ktrk:.3,fa:.42,fd:.72,fs:.3,fr:.7,
    aa:.38,ad:.78,as:.6,ar:.7,scoop:2,scoopT:.35,raspHz:36,rasp:.5,vel:.5,velCut:.8,drive:.85,drvMix:.95,drvTone:.4,chorus:.2,width:.3,rvMix:.4,rvSize:5.5,rvPre:30,rvDamp:.5,gain:0.44,mwCut:1.5,mwVib:0}},
  knobs:[['cut','Bright',{def:.2}],['env','Swell',{max:5,def:3.2,title:'How far the filter opens as the note swells'}],['fa','Swell time',{def:.6}],['rasp','Rasp',{def:.35,title:'The rough, buzzing growl of low brass'}],['subL','Sub bass',{def:.7}],['drive','Saturation',{def:.62}],['aa','Attack',{def:.5}],['ar','Release',{def:.74}],['rvMix','Hall',{def:.42}],['rvSize','Hall size',{min:1,max:12,def:6}]]},
 cs80:{name:'CS-80-style',sub:'Yamaha CS-80 brass and pads · high-pass + low-pass · ensemble · long hall',
  pre:{
   'Blade Runner brass':{mode:2,sawL:1,sawN:2,sawDet:.09,sawMix:1,pulL:.18,pw:.5,pwm:.15,lhz:5.6,hpC:.18,hpQ:.15,lpT:0,cut:.3,res:.22,env:3.6,ktrk:.55,fil:0,fa:.66,fd:.8,fs:.42,fr:.76,
    aa:.56,ad:.8,as:.9,ar:.76,vib:.14,vibDel:.45,scoop:.35,scoopT:.5,vel:.55,velCut:.9,drift:.6,drive:.1,drvMix:.5,drvTone:.6,chorus:.75,width:.25,rvMix:.5,rvSize:7,rvPre:40,rvDamp:.45,gain:.577,mwVib:.5,mwCut:1.2},
   'Blade Runner pad':{mode:2,sawL:.8,sawN:2,sawDet:.12,sawMix:1,pulL:.5,pw:.45,pwm:.6,lhz:4.2,hpC:.25,hpQ:.1,lpT:0,cut:.42,res:.12,env:1.4,ktrk:.5,fil:0,fa:.8,fd:.85,fs:.7,fr:.82,
    aa:.78,ad:.85,as:1,ar:.84,vib:.08,vibDel:.8,vel:.4,velCut:.5,drift:.6,chorus:1,width:.4,rvMix:.6,rvSize:8.5,rvPre:50,rvDamp:.5,gain:.596,mwVib:.4,mwCut:1},
   'Vangelis lead':{mode:0,leg:1,glide:.62,sawL:1,sawN:2,sawDet:.06,sawMix:1,pulL:.1,hpC:.15,lpT:0,cut:.38,res:.32,env:2.6,ktrk:.6,fa:.55,fd:.75,fs:.55,fr:.7,
    aa:.48,ad:.8,as:.95,ar:.72,vib:.22,vibDel:.35,lhz:5.8,scoop:.25,scoopT:.5,vel:.5,velCut:.8,drift:.5,chorus:.55,width:.2,rvMix:.45,rvSize:6,rvPre:30,rvDamp:.45,gain:0.808,mwVib:.8,mwCut:1.2}},
  knobs:[['cut','Brilliance',{def:.3}],['res','Resonance',{def:.22}],['env','Swell',{max:5,def:3.6}],['fa','Swell time',{def:.66}],['hpC','High-pass',{def:.18}],['vib','Vibrato',{max:.6,def:.14}],['chorus','Ensemble',{def:.75}],['aa','Attack',{def:.56}],['ar','Release',{def:.76}],['rvMix','Hall',{def:.5}]]},
 supersaw:{name:'Supersaw',sub:'Roland JP-8000-style · 7 stacked saws · detune and mix curves',
  pre:{
   'JP-8000 supersaw':{mode:2,sawL:1,sawN:7,sawDet:.45,sawMix:.62,sawHP:1,lpT:2,cut:.78,res:.08,env:.6,ktrk:.3,fa:.2,fd:.6,fs:.7,fr:.6,aa:.2,ad:.7,as:.9,ar:.62,vel:.3,velCut:.3,drift:0,
    chorus:.35,width:.5,rvMix:.22,rvSize:2.6,rvPre:15,rvDamp:.4,gain:0.632},
   'Trance chords':{mode:2,sawL:1,sawN:7,sawDet:.55,sawMix:.7,sawHP:1,lpT:2,cut:.62,res:.15,env:2.2,ktrk:.3,fa:.15,fd:.62,fs:.25,fr:.55,aa:.15,ad:.66,as:.5,ar:.58,vel:.4,velCut:.6,drift:0,
    chorus:.3,width:.6,rvMix:.3,rvSize:3.5,rvPre:20,rvDamp:.4,gain:0.821},
   'Hoover-wide lead':{mode:0,leg:1,glide:.5,sawL:1,sawN:7,sawDet:.75,sawMix:.8,sawHP:1,subL:.3,subOct:-12,lpT:2,cut:.7,res:.1,env:.5,ktrk:.3,fa:.2,fd:.6,fs:.8,fr:.6,aa:.22,ad:.7,as:.95,ar:.55,vib:.08,vibDel:.5,lhz:5,
    drive:.25,drvMix:.5,drvTone:.6,chorus:.3,width:.6,rvMix:.22,rvSize:2.8,rvPre:15,rvDamp:.4,gain:0.455,mwVib:.5}},
  knobs:[['sawDet','Detune',{def:.45,title:'Spread of the seven saws (the JP-8000 Detune knob)'}],['sawMix','Mix',{def:.62,title:'How loud the six side saws are against the centre one (the JP-8000 Mix knob)'}],['cut','Cutoff',{def:.78}],['res','Resonance',{def:.08}],['env','Env amount',{max:5,def:.6}],['fd','Env decay',{def:.6}],['aa','Attack',{def:.2}],['ar','Release',{def:.62}],['width','Width',{def:.5}],['rvMix','Reverb',{def:.22}]]},
 fmbass:{name:'FM growl bass',sub:'Modern FM (DX7 / FM8-style) · 3 operators + feedback · folder · talking filter',
  pre:{
   'Growl bass':{mode:0,leg:1,glide:.3,fmL:1,fmR1:1,fmI1:1.1,fmR2:2,fmI2:.6,fmFb:.35,fmEnv:.4,fmLfo:1.2,lhzSync:.5,lwave:1,fold:.35,subL:.55,subOct:-12,lpT:1,cut:.62,res:.2,env:1.2,ktrk:.4,lfoCut:.9,
    vowel:.7,vowPos:.35,vowLfo:.4,fa:.25,fd:.6,fs:.4,fr:.45,aa:.15,ad:.7,as:1,ar:.42,vel:.3,velCut:.4,drive:.55,drvMix:.8,drvTone:.55,rvMix:.06,rvSize:1.2,rvPre:5,gain:.294,mwLfo:1.5,mwVib:0},
   'Yoi bass (talking)':{mode:0,leg:1,glide:.35,fmL:1,fmR1:1,fmI1:.8,fmR2:3,fmI2:.4,fmFb:.25,fmEnv:.6,fmLfo:.6,lhzSync:1,lwave:2,fold:.2,subL:.6,subOct:-12,lpT:1,cut:.6,res:.25,env:1,ktrk:.4,lfoCut:.5,
    vowel:.9,vowPos:.1,vowLfo:.5,vowEnv:.4,fa:.35,fd:.66,fs:.3,fr:.45,aa:.15,ad:.7,as:1,ar:.42,vel:.3,velCut:.4,drive:.45,drvMix:.75,drvTone:.55,rvMix:.05,rvSize:1.2,gain:0.243,mwLfo:1.5,mwVib:0},
   'Metallic FM reese':{mode:0,leg:1,glide:.3,fmL:1,fmR1:1.005,fmI1:1.6,fmR2:.5,fmI2:.9,fmFb:.55,fmEnv:.2,fmLfo:.5,lhzSync:2,lwave:0,fold:.5,subL:.6,subOct:-12,lpT:1,cut:.55,res:.15,env:.8,ktrk:.4,lfoCut:.6,
    vowel:.4,vowPos:.6,vowLfo:.3,fa:.3,fd:.6,fs:.6,fr:.45,aa:.15,ad:.7,as:1,ar:.42,vel:.3,velCut:.4,drive:.7,drvMix:.85,drvTone:.5,chorus:.2,rvMix:.05,rvSize:1.2,gain:0.368,mwLfo:1.5,mwVib:0}},
  knobs:[['fmI1','FM amount',{max:3,def:1.1}],['fmFb','Feedback',{def:.35}],['fold','Fold',{def:.35}],['fmLfo','Growl',{max:3,def:1.2,title:'How much the wobble moves the FM amount (the mod wheel adds more)'}],['lhzSync','Growl rate',{min:0,max:4,step:1,def:.5,steps:['1/16','1/8','1/4','1/2','1 bar'],title:'Wobble speed, in time with the band'}],['vowel','Talk',{def:.7,title:'The vowel (formant) filter that makes the bass speak'}],['subL','Sub',{def:.55}],['cut','Cutoff',{def:.62}],['drive','Distortion',{def:.55}],['glide','Glide',{def:.3}]]},
 /* Dary Dec 20: "Native Instruments Massive X - Bästa bassynten". A modern wavetable-style bass: stacked detuned saws (reese), a phase-mod
    layer with wave folding (the wavetable 'warp'), a sub, a tempo-synced wobble on the filter, a talking vowel filter and drive. */
 mxbass:{name:'Wavetable bass',sub:'Modern big bass · reese saws · phase-mod + warp · sub · synced wobble · drive',
  pre:{
   'Reese (wide)':{mode:0,leg:1,glide:.25,sawL:1,sawN:3,sawDet:.16,sawMix:.85,subL:.7,subOct:-12,lpT:1,cut:.46,res:.14,env:.7,ktrk:.4,lfoCut:.22,lhzSync:4,lwave:0,
    fa:.2,fd:.62,fs:.55,fr:.45,aa:.12,ad:.7,as:1,ar:.4,vel:.3,velCut:.4,drive:.42,drvMix:.7,drvTone:.5,chorus:.35,width:.55,rvMix:.04,rvSize:1.2,gain:.30,mwCut:1.2,mwVib:0},
   'Growl (warped)':{mode:0,leg:1,glide:.3,sawL:.45,sawN:2,sawDet:.1,sawMix:.6,fmL:1,fmR1:1,fmI1:1.3,fmR2:2,fmI2:.5,fmFb:.3,fmEnv:.3,fmLfo:1.4,lhzSync:1,lwave:1,fold:.55,subL:.6,subOct:-12,
    lpT:1,cut:.6,res:.22,env:1,ktrk:.4,lfoCut:.8,vowel:.75,vowPos:.4,vowLfo:.5,fa:.25,fd:.6,fs:.4,fr:.45,aa:.12,ad:.7,as:1,ar:.42,vel:.3,velCut:.4,drive:.6,drvMix:.85,drvTone:.55,rvMix:.04,rvSize:1.2,gain:.305,mwLfo:1.5,mwVib:0},
   'Deep sub':{mode:0,leg:1,glide:.2,sawL:.3,sawN:1,subL:1,subOct:0,lpT:1,cut:.36,res:.05,env:.4,ktrk:.5,fa:.15,fd:.5,fs:.5,fr:.4,aa:.1,ad:.7,as:1,ar:.35,vel:.3,velCut:.2,
    drive:.22,drvMix:.5,drvTone:.4,rvMix:0,gain:3,mwCut:1,mwVib:0},
   'Wobble 1/8':{mode:0,leg:1,glide:.2,sawL:1,sawN:2,sawDet:.08,sawMix:.7,pulL:.5,pw:.4,subL:.6,subOct:-12,lpT:1,cut:.32,res:.38,env:.3,ktrk:.4,lfoCut:1.6,lhzSync:1,lwave:0,
    fa:.15,fd:.5,fs:.5,fr:.4,aa:.1,ad:.7,as:1,ar:.38,vel:.3,velCut:.3,drive:.55,drvMix:.8,drvTone:.5,chorus:.15,width:.3,rvMix:.04,gain:.9,mwLfo:1.5,mwVib:0},
   'Hard-sync bass':{mode:0,leg:0,glide:.15,synL:1,synBase:12,synEnv:14,synMst:.3,subL:.7,subOct:-12,lpT:1,cut:.5,res:.18,env:1.2,ktrk:.5,fa:.08,fd:.5,fs:.2,fr:.4,
    aa:.08,ad:.6,as:.9,ar:.35,vel:.35,velCut:.5,drive:.5,drvMix:.8,drvTone:.55,rvMix:.04,gain:.44,mwLfo:.8,mwVib:0},
   'Neuro talk':{mode:0,leg:1,glide:.3,fmL:1,fmR1:1,fmI1:1.8,fmR2:3,fmI2:.7,fmFb:.5,fmEnv:.5,fmLfo:1,lhzSync:2,lwave:2,fold:.75,subL:.55,subOct:-12,lpT:1,cut:.58,res:.25,env:.9,ktrk:.4,lfoCut:.6,
    vowel:1,vowPos:.2,vowLfo:.6,vowEnv:.3,fa:.3,fd:.62,fs:.35,fr:.45,aa:.12,ad:.7,as:1,ar:.42,vel:.3,velCut:.4,drive:.75,drvMix:.9,drvTone:.5,rvMix:.04,gain:.31,mwLfo:1.5,mwVib:0}},
  knobs:[['sawDet','Reese detune',{def:.16,title:'How far the stacked saws drift apart: wider = the moving reese sound'}],['fmL','Phase mod',{def:0,title:'Level of the phase-modulated wavetable layer'}],['fold','Warp',{def:0,title:'Folds the wave: from round to sharp and buzzy, like moving through a wavetable'}],
   ['lfoCut','Wobble',{max:2,def:.22,title:'How much the tempo-synced LFO moves the filter (the mod wheel adds more)'}],['lhzSync','Wobble rate',{min:0,max:4,step:1,def:4,steps:['1/16','1/8','1/4','1/2','1 bar'],title:'Wobble speed, in time with the band'}],
   ['vowel','Talk',{def:0,title:'Vowel (formant) filter that makes the bass speak'}],['subL','Sub',{def:.7}],['cut','Cutoff',{def:.46}],['res','Resonance',{def:.14}],['drive','Drive',{def:.42}],['glide','Glide',{def:.25}]]},
 synclead:{name:'Sync lead',sub:'Sequential Prophet-5-style · osc A hard-synced to B · Poly-Mod sweep · distortion',
  pre:{
   'Prophet sync lead':{mode:0,leg:0,glide:.45,synL:1,synBase:7,synEnv:24,synLfo:0,synMst:.25,pulL:.25,pw:.5,lpT:1,cut:.68,res:.2,env:1,ktrk:.6,fil:0,fa:.15,fd:.75,fs:.2,fr:.6,
    aa:.12,ad:.7,as:.95,ar:.55,vib:.12,vibDel:.4,lhz:5.5,vel:.35,velCut:.5,drive:.55,drvMix:.8,drvTone:.6,chorus:.1,width:.15,rvMix:.2,rvSize:2.4,rvPre:20,rvDamp:.45,gain:.312,mwLfo:.8,mwVib:.6},
   'Screaming sync':{mode:0,leg:0,glide:.38,synL:1,synBase:12,synEnv:26,synLfo:5,lhz:.35,synMst:.15,lpT:1,cut:.76,res:.3,env:.8,ktrk:.6,fa:.1,fd:.72,fs:.5,fr:.6,
    aa:.1,ad:.7,as:1,ar:.55,vel:.35,velCut:.5,drive:.82,drvMix:.95,drvTone:.55,width:.15,rvMix:.22,rvSize:2.6,rvPre:20,gain:0.365,mwLfo:1,mwVib:0},
   'Sync brass (poly)':{mode:2,synL:1,synBase:7,synEnv:12,synMst:.35,sawL:.35,sawN:2,sawDet:.08,lpT:1,cut:.4,res:.12,env:2.2,ktrk:.5,fa:.4,fd:.72,fs:.45,fr:.65,aa:.35,ad:.75,as:.9,ar:.62,vel:.4,velCut:.6,
    drive:.3,drvMix:.6,drvTone:.6,chorus:.45,width:.3,rvMix:.3,rvSize:3.5,rvPre:25,gain:0.421,mwVib:.4}},
  knobs:[['synBase','Sync pitch',{max:36,step:1,def:7,title:'Pitch of oscillator A above B (semitones): the higher, the more it screams'}],['synEnv','Sync sweep',{max:36,def:24,title:'How far the filter contour sweeps oscillator A (Prophet-5 Poly-Mod)'}],['fd','Sweep time',{def:.75}],['synLfo','Sync LFO',{max:12,def:0}],['cut','Cutoff',{def:.68}],['res','Resonance',{def:.2}],['drive','Distortion',{def:.55}],['glide','Glide',{def:.45}],['vib','Vibrato',{max:.6,def:.12}],['rvMix','Reverb',{def:.2}]]}};
const SND=ICON_SOUNDS;
/* every sound's knobs also include Volume */
const BEATS=[.25,.5,1,2,4];
const LS='pulse16iconic';

export function initIconic(api){
 const box=document.getElementById('icPanel');if(!box)return null;
 let S={};try{S=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){}
 for(const [k] of ICONS){const d=SND[k],first=Object.keys(d.pre)[0];if(!S[k]||typeof S[k]!=='object'||!S[k].p)S[k]={pre:first,p:{...d.pre[first]},vol:.75};if(!d.pre[S[k].pre]&&S[k].pre)S[k].pre=''}
 let tm=0;const save=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}},250)};
 const eng={};let bend=0,modw=0;
 const wp=k=>{const x=S[k],p={...x.p};const b=BEATS[Math.round(p.lhzSync??-1)];if(b)p.lhz=(api.bpm()||120)/60/b;delete p.lhzSync;return {...p,bend,modw,vol:(x.vol**2)*1.4,rev:0}};
 const E=k=>{if(!eng[k]){eng[k]=makeSynth(api,{voices:8,proc:ICONIC_PROC});eng[k].set(wp(k))}return eng[k]};
 const push=k=>{if(eng[k])eng[k].set(wp(k))};
 let bpm0=0;setInterval(()=>{const b=api.bpm();if(b!==bpm0){bpm0=b;for(const k in eng)if(S[k].p.lhzSync!=null)push(k)}},500);
 HOOK.bend.add(st=>{bend=st;for(const k in eng)eng[k].set({bend})});HOOK.modw.add(v=>{modw=v;for(const k in eng)eng[k].set({modw})});
 let cur=null,refresh=()=>{};
 const render=k=>{const d=SND[k],x=S[k];box.className='vs-panel vs-ic vs-ic-'+k;
  box.innerHTML=`<div class="vs-head"><span class="vs-name">${d.name}</span><span class="vs-sub">${d.sub} · plays only on the keyboard or a song part you set to it</span><span class="vs-sp"></span>
   <select id="icPreset" aria-label="${d.name} sound"><option value="">${x.pre?'Choose a sound…':'Own sound'}</option>${Object.keys(d.pre).map(n=>`<option value="${n}"${x.pre===n?' selected':''}>${n}</option>`).join('')}</select></div>
  <div class="vs-rows"><div class="vs-sec"><h4>Sound</h4><div class="vs-line">${d.knobs.map(([key,label,o])=>knob(key,label,{min:0,max:1,...o,def:d.pre[Object.keys(d.pre)[0]][key]??o.def})).join('')}</div></div>
   <div class="vs-sec"><h4>Output</h4><div class="vs-line">${knob('vol','Volume',{def:.75,big:true})}</div><div class="vs-note">Mod wheel: ${k==='fmbass'||k==='mxbass'?'more growl and wobble':k==='braams'?'brighter':k==='synclead'?'more sync sweep and vibrato':'vibrato and brilliance, like the CS-80 ribbon and touch'}.</div></div></div>`;
  const fmt={cut:hz,hpC:v=>hz(v*.667),fa:ms,fd:ms,aa:ms,ar:ms,glide:ms,rvSize:v=>v.toFixed(1)+' s',synBase:v=>'+'+Math.round(v),synEnv:v=>'+'+Math.round(v),vib:v=>v.toFixed(2)+' st'};
  refresh=bindPanel(box,key=>key==='vol'?S[k].vol:S[k].p[key]??0,(key,v)=>{if(key==='vol')S[k].vol=v;else{S[k].p[key]=v;if(S[k].pre){S[k].pre='';const s=document.getElementById('icPreset');s.value='';s.options[0].textContent='Own sound'}}push(k);save()},fmt)};
 box.addEventListener('change',e=>{if(e.target.id!=='icPreset'||!cur||!e.target.value)return;const n=e.target.value;S[cur]={...S[cur],pre:n,p:{...SND[cur].pre[n]}};if(eng[cur]){eng[cur].panic();push(cur)}save();refresh()});
 const show=k=>{const on=!!SND[k];box.hidden=!on;if(!on)return;if(cur!==k){cur=k;render(k)}if(api.ctx())E(k).load().catch(()=>{})};
 HOOK.show.add(show);try{show(JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd)}catch(e){}
 /* Synth studio (src/synthstudio.js): save/load a whole sound, its presets, and the shared knobs (set: no note cut) */
 for(const [k,nm] of ICONS)HOOK.fit?.set(k,{name:nm,std:n=>{const L=SND[k].pre,p=L[n]?n:Object.keys(L)[0];return {pre:p,p:{...L[p]},vol:.75}},get:()=>JSON.parse(JSON.stringify(S[k])),put:s=>{S[k]={...S[k],...JSON.parse(JSON.stringify(s))};if(eng[k]){eng[k].panic();push(k)}save();if(cur===k)render(k)},
  set:o=>{Object.assign(S[k].p,o);if(S[k].pre){S[k].pre='';const s=document.getElementById('icPreset');if(s&&cur===k){s.value='';s.options[0].textContent='Own sound'}}push(k);save();if(cur===k)refresh()},
  pre:()=>Object.keys(SND[k].pre),load:n=>{if(!SND[k].pre[n])return;S[k]={...S[k],pre:n,p:{...SND[k].pre[n]}};if(eng[k]){eng[k].panic();push(k)}save();if(cur===k)render(k)},
  keys:()=>SND[k].knobs.map(([key,,o])=>({k:key,min:o?.min??0,max:o?.max??1})),play:(n,t,v)=>E(k).play(n,t,v)});
 const tone=(k,notes,t,v)=>SND[k]?E(k).play(notes,t,v):null;
 return {has:k=>!!SND[k],play:tone,tone,S:()=>S};
}

// Keyboard synth engines (Dary, Dec 20 2026: "modda keyboard till Behringer Poly D", then "implementera också Roland Juno-D6").
// This is the ONE place in Pulse 16 where a synthesized sound may play. Dary chose it by hand as an exception to the no-synth rule,
// for these two opt-in keyboard instruments only: the Poly D-style synth (src/polyd.js) and the synth tones of the Juno-D6-style
// synth (src/juno.js). They sound only while the keyboard's "Keyboard plays" picker is set to one of them by hand.
// The band, genres, presets, songs, starters and fallbacks can never reach this engine (tools/no-synth-check.mjs makes sure).
// It runs in an AudioWorklet (no OscillatorNode), so the oscillator guard in main.js still blocks every other synth sound.
import './vsynth.css';

/* the DSP: up to 8 voices, each 4 oscillators (polyBLEP saw/pulse, triangle, tri-saw, sine, super saw) + noise,
   a 4-pole transistor-ladder low-pass with resonance (2x oversampled, soft-clipping stages), filter and loudness contours,
   glide, LFO, analog drift; then drive, tone, tempo delay and a BBD-style stereo chorus.
   mode 0 = mono (all oscillators on the last key), 1 = paraphonic (oscillators share the held keys, one filter, one contour),
   2 = polyphonic (one voice per key). The node rests (is unplugged) when silent, see makeSynth.
   Synth audit (20 Dec 2026, docs/sound-audit.md, tools/synth-audit): ladder tuned so the resonance and self-oscillation sit on
   the cutoff (Minimoog-like whistle from emphasis ~0.84); trapezoidal 2-pole SVF with LP/BP/HP/notch that never self-oscillates
   (Oberheim SEM); slow analog drift plus fixed per-voice differences (OB-X8 Vintage); voices taken in turn; hard sync and filter
   envelope to VCO 2; Minimoog modulation mix (osc 3 / filter EG + noise / LFO, to oscillators and/or filter, mod wheel = amount),
   LO range, osc 3 keyboard off, reverse saw; Boss DS-1-style distortion (Poly D); Juno-60 BBD chorus timing; FM index per
   operator pair with its own envelope amount and velocity (DX/Montage FM); a low pass gate and VCA mode (Voltage Lab 2). */
const PROC=`
const cl=x=>x<0?0:x>1?1:x;
const ft=x=>x<-3?-1:x>3?1:x*(27+x*x)/(27+9*x*x);
const TM=v=>.001*Math.pow(10,4*v);
const blep=(t,dt)=>{if(t<dt){t/=dt;return t+t-t*t-1}if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1}return 0};
const SS=[-1,-.58,-.18,0,.19,.6,1];
const U=()=>Math.random()*2-1;
/* ladder tuning: the one-sample feedback delay pulls the resonance below the cutoff; this puts it back (measured, see tools/synth-audit) */
const LT=f=>1.03+f*(4.4+8*f);
const cp=x=>x<.03?.03:x>.97?.97:x;
/* filter coefficients into a reused object (no allocation in the audio thread: garbage collection there = clicks) */
function setF(F,f,p,sr){if(p.fmode===0){f*=LT(Math.min(f/sr,.45));F.g=1-Math.exp(-Math.PI*Math.min(f,sr*(p.mg||p.top?.95:.45))/sr) /* mg: the Model D filter opens to 32 kHz, so its top octave stays bright */}else{const ga=Math.tan(Math.PI*Math.min(f,sr*.42)/sr),kk=p.fmode===1?2-1.88*p.emph:2-1.7*p.emph;F.ga=ga;F.kk=kk;F.a1=1/(1+ga*(ga+kk));F.a2=ga*F.a1;F.a3=ga*F.a2}}
function mkV(i){const r=n=>{const a=new Float64Array(n);for(let k=0;k<n;k++)a[k]=Math.random();return a};
 /* off = this voice's own fixed deviations (tuning per oscillator, cutoff, envelope speed), scaled by the Vintage amount */
 return{ph:r(4),sp:r(28),up:r(28),cur:new Float64Array(4).fill(60),tgt:new Float64Array(4).fill(60),dr:new Float64Array(4),off:[U(),U(),U(),U()],offc:U(),offe:U(),pan:i%2?1:-1,
  fe:{s:0,v:0},ae:{s:0,v:0},y:new Float64Array(4),fsm:-1,vel:.8,n:60,id:null,age:0,o3:0,hs:0,b1:0,b2:0,ls:0,idx:i}}
class VS extends AudioWorkletProcessor{
 constructor(o){super();const q=(o&&o.processorOptions)||{};this.sr=sampleRate;this.V=[];const nv=q.voices||1;for(let i=0;i<nv;i++){const v=mkV(i);v.pan=nv>1?(i/(nv-1))*2-1:0;this.V.push(v)}
  this.p={mode:0,trig:1,glide:0,gl:1,r:[2,2,2,2],w:[2,2,2,3],t:[0,0,0,0],l:[1,0,0,0],on:[1,0,0,0],noise:0,ncol:0,cut:.6,emph:.1,cont:.3,ktrk:.33,fa:0,fd:.4,fs:.6,aa:0,ad:.4,as:.9,ar:.2,dsw:1,lrate:.4,lwave:0,lpitch:0,lfilt:0,modw:0,vel:.5,drift:.2,drive:0,tone:.6,chorus:0,dly:0,dlyT:.375,dlyF:.35,ssd:.5,bend:0,gain:1,fold:[0,0,0,0],warp:0,pw:[.5,.5,.5,.5],refl:[0,0,0,0],mods:[],cv2:0,fmode:0,fmr:[1,1,1,1],fmi:[0,0,0,0],
   /* added in the synth audit (20 Dec 2026); the defaults keep every older patch sounding as before */
   fme:[.75,.75,.75,.75],fmv:0,svf:0,vint:0,vpan:0,sync:0,fe2:0,o3kb:1,mmix:1,msa:0,msb:1,mosc:1,mflt:0,mdp:.5,dist:0,bbd:0,rr:1,mg:0,top:0,lsh:0,uni:1,ud:12}; /* top = the Poly D treble fix (21 Dec 2026), mg = full Model D mode (offline study only) */
  this.ev=[];this.keys=[];this.age=0;this.lastN=null;this.lph=0;this.sh=0;this.pk=new Float64Array(7);this.tn=0;this.dcx=0;this.dcy=0;this.acc=new Float32Array(128);this.accS=new Float32Array(128);this.rr=0;
  this.UR=new Float64Array(7);this.cb=new Float32Array(4096);this.cw=0;this.cph=0;this.cl1=0;this.cl2=0;this.db=new Float32Array(Math.ceil(this.sr*2.2));this.dw=0;this.quiet=0;this.idle=true;this.ds=[0,0,0,0];this.M={fold1:0,fold2:0,warp:0,pw2:0,pw:0,refl2:0,cut:0,pitch:0};this.FO=new Float64Array(4);this.PW=new Float64Array(4);this.RFL=new Float64Array(4);this.dt=new Float64Array(4);this.act=new Int8Array(4);this.F={g:0,ga:0,kk:0,a1:0,a2:0,a3:0};this.ssr=new Float64Array(7);this.E0=new Float64Array(6);this.ssdL=-1;
  this.p0={...this.p};this.port.onmessage=e=>{const d=e.data;if(d.reset)this.p={...this.p0};if(d.p)Object.assign(this.p,d.p);if(d.ev){for(const x of d.ev)this.ev.push(x);this.ev.sort((a,b)=>a.t-b.t);this.idle=false;this.quiet=0;this.got=(this.got||0)+1}
   if(d.panic){this.ev=[];this.keys=[];for(const v of this.V){v.id=null;v.ae.s=v.ae.s?3:0;v.fe.s=v.fe.s?3:0}}};
 }
 assign(v){const p=this.p,K=this.keys;if(!K.length)return;
  if(p.mode===0){const n=K[K.length-1].n;for(let j=0;j<4;j++)v.tgt[j]=n;return}
  const S=K.slice(-4).sort((a,b)=>a.n-b.n),E=[];for(let j=0;j<4;j++)if(p.on[j]&&p.l[j]>0)E.push(j);
  for(let j=0;j<4;j++)v.tgt[j]=S[0].n;E.forEach((j,e)=>{v.tgt[j]=S[e%S.length].n})}
 doEv(x){const p=this.p;if('cv' in x){p.cv2=x.cv;return}if(x.set){Object.assign(p,x.set);return} /* knobs locked to a step (src/synthtracks.js): changed on the sample the step starts */
  if(p.mode===2){
   if(x.on){const V=this.V,nv=V.length;let v=null;
    /* free voices are taken in turn (like the Oberheim and Roland polys), so each note can land on a voice with its own small differences */
    if(p.rr){for(let k=0;k<nv;k++){const u=V[(this.rr+k)%nv];if(u.ae.s===0){v=u;this.rr=(u.idx+1)%nv;break}}}else v=V.find(u=>u.ae.s===0)||null;
    if(!v){let best=null;for(const u of V)if(u.id===null&&(!best||u.age<best.age))best=u;v=best}
    if(!v){for(const u of V)if(!v||u.age<v.age)v=u}
    const from=this.lastN,gl=p.glide>0&&p.gl&&from!=null;if(v.ae.s===0){v.y.fill(0);v.fsm=-1}
    v.id=x.id;v.n=x.n;v.vel=x.v;v.age=++this.age;for(let j=0;j<4;j++){v.tgt[j]=x.n;v.cur[j]=gl?from:x.n}v.fe.s=1;v.ae.s=1;this.lastN=x.n}
   else{for(const v of this.V)if(v.id===x.id){v.id=null;v.fe.s=3;v.ae.s=3}}
   return}
  const v=this.V[0],K=this.keys;
  if(!x.on)for(const u of this.V)if(u.id===x.id){u.id=null;u.ae.s=u.ae.s?3:0;u.fe.s=u.fe.s?3:0}
  if(x.on){const was=K.length,i=K.findIndex(k=>k.id===x.id);if(i>=0)K.splice(i,1);K.push({id:x.id,n:x.n});v.vel=x.v;if(v.ae.s===0){v.y.fill(0);v.fsm=-1}
   this.assign(v);const jump=!(p.glide>0)||!p.gl||(p.gl===2&&!was)||this.lastN==null;if(jump)for(let j=0;j<4;j++)v.cur[j]=v.tgt[j];
   this.lastN=x.n;v.n=x.n;if(!was||p.trig){v.fe.s=1;v.ae.s=1}}
  else{const i=K.findIndex(k=>k.id===x.id);if(i<0)return;K.splice(i,1);if(K.length){this.assign(v);v.n=K[K.length-1].n}else{v.fe.s=3;v.ae.s=3}}}
 process(_,outs){const o=outs[0],L=o[0],R=o[1]||o[0],n=L.length,p=this.p,sr=this.sr,acc=this.acc,accS=this.accS;
  if(this.idle){L.fill(0);if(R!==L)R.fill(0);return true}
  acc.fill(0,0,n);accS.fill(0,0,n);const t0=currentTime;let live=0;
  for(let b=0;b<n;b+=16){const e=Math.min(n,b+16),N=e-b;
   while(this.ev.length&&this.ev[0].t<=t0+b/sr)this.doEv(this.ev.shift());
   const hz=.05*Math.pow(400,p.lrate);this.lph+=hz*N/sr;if(this.lph>=1){this.lph-=1;this.sh=Math.random()*2-1}
   const lv=p.lwave===1?(this.lph<.5?1:-1):p.lwave===2?this.sh:p.lwave===3?Math.sin(6.283185307*this.lph):1-4*Math.abs(this.lph-.5);
   /* modulation mix (Minimoog): source A = oscillator 3 or the filter contour, source B = noise or the LFO; the mod wheel sets how much reaches pitch and/or filter */
   const mA=p.mmix<1,useO3=mA&&p.msa===0&&p.modw>0,mBv=p.msb===0?Math.random()*2-1:lv;
   const vib=lv*p.lpitch,lf=lv*p.lfilt*3,gc=p.glide>0&&p.gl?1-Math.exp(-N/(sr*.003*Math.pow(700,p.glide))):1;
   const kq=p.emph*4.45,A0=TM(p.aa),D0=TM(p.ad),FA0=TM(p.fa),FD0=TM(p.fd),R0=p.dsw===2?TM(p.ar):p.dsw?TM(p.ad):.008,RF0=p.dsw===2?TM(p.ar):p.dsw?TM(p.fd):.008;
   const ssr=this.ssr;if(this.ssdL!==p.ssd){this.ssdL=p.ssd;for(let q=0;q<7;q++)ssr[q]=Math.pow(2,SS[q]*p.ssd*.6/12)}
   const E0=p.vint?null:this.E0;if(E0){E0[0]=1-Math.exp(-1.6/(A0*sr));E0[1]=1-Math.exp(-3/(D0*sr));E0[2]=1-Math.exp(-1.6/(FA0*sr));E0[3]=1-Math.exp(-3/(FD0*sr));E0[4]=1-Math.exp(-3/(R0*sr));E0[5]=1-Math.exp(-3/(RF0*sr))} /* the same for every voice unless Vintage spreads them */
   const da=N/(sr*1.6),dk=1-da,dn=Math.sqrt(2*da)*.06*1.732;
   for(const v of this.V){if(v.ae.s===0)continue;live++;
    const M=this.M;M.fold1=M.fold2=M.warp=M.pw2=M.pw=M.refl2=M.cut=M.pitch=0;
    for(const m of p.mods){const sv=m.s===0?lv:m.s===1?v.fe.v:m.s===2?v.ae.v:m.s===3?this.sh:m.s===4?p.cv2:m.s===5?v.vel:0;if(m.d in M)M[m.d]+=sv*m.a}
    const FO=this.FO,PW=this.PW,RFL=this.RFL,WP=p.warp+M.warp,FX=v.fe.v;FO[0]=cl(p.fold[0]+M.fold1);FO[1]=cl(p.fold[1]+M.fold2);FO[2]=p.fold[2];FO[3]=p.fold[3];
    PW[0]=cp(p.pw[0]+M.pw*.45);PW[1]=cp(p.pw[1]+(M.pw2+M.pw)*.45);PW[2]=cp(p.pw[2]+M.pw*.45);PW[3]=cp(p.pw[3]+M.pw*.45);RFL[0]=p.refl[0];RFL[1]=cl(p.refl[1]+M.refl2);RFL[2]=p.refl[2];RFL[3]=p.refl[3];
    let A,D,FA,FD,RA,RF;if(E0){A=E0[0];D=E0[1];FA=E0[2];FD=E0[3];RA=E0[4];RF=E0[5]}else{const es=1+v.offe*p.vint*.15;A=1-Math.exp(-1.6/(A0*es*sr));D=1-Math.exp(-3/(D0*es*sr));FA=1-Math.exp(-1.6/(FA0*es*sr));FD=1-Math.exp(-3/(FD0*es*sr));RA=1-Math.exp(-3/(R0*es*sr));RF=1-Math.exp(-3/(RF0*es*sr))}
    /* modulation-mix value for this block (oscillator 3 is added per sample below) */
    const mBlk=(mA&&p.msa===1?(1-p.mmix)*FX:0)+p.mmix*mBv,mW=p.modw;
    const dt=this.dt,act=this.act;let na=0;
    for(let j=0;j<4;j++){const o3=j===2&&useO3,s0=j===0&&p.sync,aud=p.on[j]&&p.l[j]>0;if(!o3&&!s0&&!aud)continue; /* a silent oscillator still runs when it is a modulator (osc 3) or the sync master (osc 1) */
     if(j===2&&!p.o3kb){v.cur[j]=60}else v.cur[j]+=(v.tgt[j]-v.cur[j])*gc;
     /* analog drift: a slow wander (about 1.6 s) per oscillator, plus this voice's own fixed detune (Vintage) */
     v.dr[j]=v.dr[j]*dk+(Math.random()-.5)*dn;
     const oct=p.r[j]<0?-84:(p.r[j]-2)*12,om=p.mosc&&j!==2?mW*mBlk*p.mdp:0;
     const st=v.cur[j]+oct+p.t[j]+p.bend+(j===2&&!p.o3kb?0:vib+om)+M.pitch*12+v.dr[j]*p.drift+v.off[j]*p.vint*.08+(j>=2?p.fe2*FX*36:0);
     dt[j]=Math.min(.45,440*Math.pow(2,(st-69)/12)/sr);act[na++]=aud?j:-1-j}
    const fmod=(p.mflt?mW*mBlk*2:0);
    let fc=(p.mg?10*Math.pow(3200,p.cut):20*Math.pow(1000,p.cut))*Math.pow(2,p.cont*(p.mg?4:6)*v.fe.v+p.ktrk*(v.n-60)/12+lf+p.vel*(v.vel-.75)+M.cut*4+fmod+v.offc*p.vint*.25);
    if(p.fmode===2)fc*=Math.pow(2,-(1-Math.pow(v.ae.v,.6))*8); /* low pass gate: the filter closes together with the loudness, like a vactrol */
    fc=Math.max(20,Math.min(p.mg||p.top?40000:19000,fc));
    v.fsm=v.fsm<0?fc:v.fsm+(fc-v.fsm)*.4;const y=v.y,ag=1-p.vel+p.vel*v.vel,vgL=1,pn=v.pan*p.vpan,o3f=useO3&&p.mflt?mW*(1-p.mmix)*2:0,o3p=useO3&&p.mosc?mW*(1-p.mmix)*p.mdp:0;
    const Fc=this.F;setF(Fc,v.fsm,p,sr);let g=Fc.g,kk=Fc.kk,a1=Fc.a1,a2=Fc.a2,a3=Fc.a3;const pf=v.fsm;
    const UN=Math.max(1,Math.min(7,p.uni|0)),UR=this.UR,UC=(UN-1)>>1;let UGc=1,UGs=1;if(UN>1){for(let q=0;q<UN;q++)UR[q]=Math.pow(2,(p.ud||12)*((q/(UN-1))*2-1)/1200);UGs=1/Math.sqrt(UN);UGc=UGs*(UN%2?1.2:1)}const LSH=p.lsh,LSC=1-Math.exp(-6.283*(p.lsf||100)/sr),MG=p.mg,TOP=MG||p.top,BG=Math.tan(Math.PI*5.5/sr),BK=1/1.2,BA1=1/(1+BG*(BG+BK)),BA2=BG*BA1,BA3=BG*BA2,HSC=1-Math.exp(-62830/sr),HSG=1,PS=p.sync,PNo=p.noise,PNc=p.ncol,PE=p.emph,FM=p.fmode,SVm=FM===1?p.svf:0,PAS=p.as,PFS=p.fs,PWv=p.w,PL=p.l,ae=v.ae,fe=v.fe,vph=v.ph;
    for(let i=b;i<e;i++){let s=0;
     if(o3f>0){setF(Fc,pf*Math.pow(2,o3f*v.o3*1.5),p,sr);g=Fc.g;kk=Fc.kk;a1=Fc.a1;a2=Fc.a2;a3=Fc.a3}
     for(let jj=0;jj<na;jj++){let j=act[jj],silent=false;if(j<0){j=-1-j;silent=true}let d=dt[j];if(o3p&&j!==2)d*=1+o3p*v.o3*.06;const w=PWv[j];let ph=vph[j]+d,wrapped=false;if(ph>=1){ph-=1;wrapped=true}
      if(PS&&j>=2&&this._w0){ph=this._f0*d/Math.max(1e-9,dt[0]);}
      vph[j]=ph;if(j===0){this._w0=wrapped;this._f0=ph}let x;
      if(UN>1&&(w===2||w===9||(w>=3&&w<=5))){x=0;const pw=w===3?PW[j]:w===4?.3:w===5?.12:0;for(let q=0;q<UN;q++){const dq=d*UR[q];let pq=v.up[j*7+q]+dq;if(pq>=1)pq-=1;v.up[j*7+q]=pq;x+=(w===2?2*pq-1-blep(pq,dq):w===9?1-2*pq+blep(pq,dq):(pq<pw?1:-1)+blep(pq,dq)-blep((pq-pw+1)%1,dq))*(q===UC?UGc:UGs)}} /* unison (like Surge XT / Odin 2): uni copies of a saw or pulse, spread evenly over +-ud cents, free-running phases, summed before the filter */
      else if(w===2)x=2*ph-1-blep(ph,d);
      else if(w===9)x=1-2*ph+blep(ph,d); /* reverse saw (Poly D oscillator 4) */
      else if(w>=3&&w<=5){const pw=w===3?PW[j]:w===4?.3:.12;x=(ph<pw?1:-1)+blep(ph,d)-blep((ph-pw+1)%1,d)}
      else if(w===0)x=1-4*Math.abs(ph-.5);
      else if(w===1)x=ph<.75?ph/.375-1:1-(ph-.75)*8;
      else if(w===7)x=Math.sin(6.283185307*ph);
      else if(w===8){let pm=v.sp[j*7]+d*p.fmr[j];if(pm>=1)pm-=Math.floor(pm);v.sp[j*7]=pm;let ix=p.fmi[j]*((1-p.fme[j])+p.fme[j]*FX)*(1-p.fmv+p.fmv*v.vel*1.33);{const im=((.45/(d>1e-6?d:1e-6)-1)/(p.fmr[j]||1)-1)*.159;if(ix>im)ix=im>0?im:0} /* anti-alias: sidebands (Carson) stay below .45 sr, high notes otherwise fold back as crackle */x=Math.sin(6.283185307*(ph+ix*Math.sin(6.283185307*pm)))} /* 2-operator FM: each pair's index follows the contour by fme and the key velocity by fmv */
      else{x=0;for(let q=0;q<7;q++){const dq=d*ssr[q];let pq=v.sp[j*7+q]+dq;if(pq>=1)pq-=1;v.sp[j*7+q]=pq;x+=(2*pq-1-blep(pq,dq))*(q===3?.5:.36)}}
      if(FO[j]>0){const z=Math.max(-6,Math.min(6,x*(1+FO[j]*5)+WP*FO[j]*1.5));x=Math.sin(1.5707963*z)} /* warped wavefolder: up to six folds, warp bends it lopsided */
      if(RFL[j]>0){const th=2*RFL[j]-1;if(x<th)x=2*th-x;x=(x-th*.5)/(1+Math.max(0,th))} /* reflection folder: the lower part of the wave is folded up onto the upper part */
      if(j===2)v.o3=x;if(!silent)s+=x*PL[j]}
     if(PNo>0){let w=Math.random()*2-1;if(PNc){const P=this.pk;P[0]=.99886*P[0]+w*.0555179;P[1]=.99332*P[1]+w*.0750759;P[2]=.969*P[2]+w*.153852;P[3]=.8665*P[3]+w*.3104856;P[4]=.55*P[4]+w*.5329522;P[5]=-.7616*P[5]-w*.016898;w=(P[0]+P[1]+P[2]+P[3]+P[4]+P[5]+P[6]+w*.5362)*.12;P[6]=w*.115926}s+=w*PNo}
     if(TOP){v.hs+=(s-v.hs)*HSC;s+=HSG*(s-v.hs)} /* mg: puts back the top octave the anti-aliased oscillators lose (measured against a real Model D saw) */s*=MG?.62:.3; /* mg = Minimoog mixer: the oscillator volumes drive the ladder's input pair into saturation above about 5 on the knobs (Model D manual) */if(PE>.7)s+=(Math.random()-.5)*2e-5; /* the tiny noise floor of a real circuit, so a filter turned up to whistle starts by itself */
     let out;
     if(FM===0){const k=kq;for(let os=0;os<2;os++){/* mg: no bass make-up, so the low end thins out as emphasis rises, as on a real ladder */const x=ft((MG?s:s*(1+.5*k))-k*y[3]),s0=ft(y[0]),s1=ft(y[1]),s2=ft(y[2]);y[0]+=g*(x-s0);y[1]+=g*(s0-s1);y[2]+=g*(s1-s2);y[3]+=g*(s2-ft(y[3]))}out=MG?y[3]*.55:y[3]}
     else if(FM===3)out=s; /* VCA only, no filter */
     else{/* 2-pole state-variable filter (trapezoidal, stable at every cutoff): 12 dB low-pass, band-pass, high-pass or notch like the Oberheim SEM; never self-oscillates */
      const v0=ft(s),v3=v0-y[1],v1=a1*y[0]+a2*v3,v2=y[1]+a2*y[0]+a3*v3;y[0]=2*v1-y[0];y[1]=2*v2-y[1];
      const sv=SVm;out=sv===1?v1*kk:sv===2?v0-kk*v1-v2:sv===3?v0-kk*v1:v2}
     if(ae.s===1){ae.v+=(1.25-ae.v)*A;if(ae.v>=1){ae.v=1;ae.s=2}}else if(ae.s===2)ae.v+=(PAS-ae.v)*D;else if(ae.s===3){ae.v-=ae.v*RA;if(ae.v<1e-4){ /* -80 dB: inaudible, frees the voice sooner */ae.v=0;ae.s=0;y.fill(0)}}
     if(fe.s===1){fe.v+=(1.25-fe.v)*FA;if(fe.v>=1){fe.v=1;fe.s=2}}else if(fe.s===2)fe.v+=(PFS-fe.v)*FD;else if(fe.s===3)fe.v-=fe.v*RF;
     if(LSH){v.ls+=(out-v.ls)*LSC;out+=v.ls*LSH} /* lsh>0: low shelf like the Juno-106 HPF switch at 0 (bass boost); lsh=-1: 6 dB/oct high-pass at lsf Hz like HPF 2/3 */let a=out*ae.v*ag;if(MG){const cv=ae.v*ag,v3=cv-v.b2,v1=BA1*v.b1+BA2*v3,v2=v.b2+BA2*v.b1+BA3*v3;v.b1=2*v1-v.b1;v.b2=2*v2-v.b2;a+=(cv-BK*v1-v2)*-.03} /* mg: the Model D loudness contour bleeds into the audio through the coupling capacitors, a soft low thump at the start of each note (measured on a real one) */acc[i]+=a;if(pn)accS[i]+=a*pn*.5}
   }}
  const dg=1+p.drive*30,tc=1-Math.exp(-6.283*800*Math.pow(2,p.tone*4.5)/sr),dl=this.db,DL=dl.length,ds=Math.max(1,Math.min(DL-2,Math.round(p.dlyT*sr))),cb=this.cb,ch=p.chorus;
  /* chorus: p.bbd=1 uses the Juno-60 BBD values (I 0.51 Hz, II 0.86 Hz, 1.7-5.4 ms, dark BBD tone); 0 keeps the older wider chorus */
  const J=p.bbd,cr=J?(ch===2?.863:.513):(ch===2?.83:.5),cd=(J?1.85:(ch===2?3.2:1.9))*sr/1000,cbase=(J?3.5:(ch===2?8:6.5))*sr/1000,clc=J?1-Math.exp(-6.283*7500/sr):1;
  const D=this.ds,h1=1-Math.exp(-6.283*80/sr),lpT=1-Math.exp(-6.283*234/sr),hpT=1-Math.exp(-6.283*1060/sr),dsg=1+p.drive*80;
  let peak=0;
  for(let i=0;i<n;i++){let x=acc[i];
   if(p.drive>.01){if(p.dist===1){/* Boss DS-1-style: low cut, op-amp gain, hard diode clipping, then the DS-1 tone control (low-pass 234 Hz blended with high-pass 1 kHz) */
     D[0]+=(x-D[0])*h1;let z=(x-D[0])*dsg;z=z/Math.pow(1+Math.pow(Math.abs(z),2.5),.4);D[1]+=(z-D[1])*lpT;D[2]+=(z-D[2])*hpT;x=(D[1]*(1-p.tone)*1.6+(z-D[2])*p.tone*1.25)*.32}
    else{x=ft(x*dg)*(.2-.1*p.drive);this.tn+=(x-this.tn)*tc;x=this.tn}}
   const yv=x-this.dcx+.995*this.dcy;this.dcx=x;this.dcy=yv;x=yv;
   const rd=dl[(this.dw-ds+DL)%DL];dl[this.dw]=x+rd*p.dlyF;this.dw=(this.dw+1)%DL;x+=rd*p.dly;
   let l=x,r=x;
   this.cl1+=(x-this.cl1)*clc;cb[this.cw]=this.cl1;
   if(ch){this.cph+=cr/sr;if(this.cph>=1)this.cph-=1;const a=cbase+cd*Math.sin(6.283185*this.cph),c=cbase+cd*Math.sin(6.283185*(this.cph+.5));
    const tap=dd=>{const pos=this.cw-dd+4096,i0=Math.floor(pos),f=pos-i0;return cb[i0&4095]*(1-f)+cb[(i0+1)&4095]*f};
    l=x*.72+tap(a)*.62;r=x*.72+tap(c)*.62}
   this.cw=(this.cw+1)&4095;const sd=accS[i];
   L[i]=(l+sd)*p.gain;R[i]=(r-sd)*p.gain;const m=Math.abs(l);if(m>peak)peak=m}
  if(!live&&!this.ev.length){this.quiet+=n;if(this.quiet>sr*(p.dly>0?3.5:.6)&&peak<1e-4){this.idle=true;this.port.postMessage({idle:this.got})}}else this.quiet=0;
  return true}
}
registerProcessor('p16-vsynth',VS);
`;

const MODS=new WeakMap();
/* the keyboard's pitch wheel, MIDI mod wheel and the "Keyboard plays" picker reach the synths through these */
export const HOOK={bend:new Set(),modw:new Set(),show:new Set()};
/* a song part with its own mixer channel: while fn runs, every synth note goes to a twin engine (same sound, mirrored knobs) wired to dest.
   wet = the channel's output: the synth's own reverb is fed from there, so the channel's mute, solo and fader also silence the reverb */
const OWNK=['bend','modw','vol','rev','ex'];let ROUTE=null;const WSEND=new WeakMap(),TWINS=new Map();window.__vsPart=(dest,p)=>TWINS.get(dest)?.forEach(c=>c.set(p)); /* MIDI controllers of one song part */
window.__vsRoute=(dest,fn,wet,nv,pa)=>{const o=ROUTE;ROUTE=dest?{dest,wet:wet||null,nv:nv||0,pa:pa||null}:null;try{return fn()}finally{ROUTE=o}};
/* the synth's sound follows the genre (Dary Dec 20: "byter genre t ex från disco till rock"): only a synth Dary already picked
   (Keyboard plays, or a song part), never switches anything to a synth. Off with "Synth sound follows genre" on the keyboard bar */
export const GENRE_SND={
 polyd:{edm:'Acid squelch',hiphop:'Deep bass',disco:'Paraphonic pluck',funk:'Brass section',pop:'Fat 3-osc lead',rock:'Distorted lead',punk:'Distorted lead',postpunk:'Paraphonic strings',metal:'Distorted lead',blues:'Vibrato lead',world:'Plucked bass',trad:'Paraphonic strings'},
 obx:{edm:'Big poly stab',hiphop:'PWM pad',disco:'Oberheim-style brass',funk:'Big poly stab',pop:'Warm strings',rock:'Unison lead',punk:'Unison lead',postpunk:'PWM pad',metal:'Unison lead',blues:'Vintage keys',world:'Vintage keys',trad:'Warm strings'},
 juno:{edm:'syn:Synth Pad:Super saw pad',hiphop:'syn:Synth Pad:Warm pad',disco:'syn:Synth Pad:Synth strings',funk:'syn:Synth Brass:Bright brass',pop:'syn:Bell & Pluck:Synth pluck',rock:'syn:Synth Lead:Fat saw lead',punk:'syn:Synth Lead:Square lead',postpunk:'syn:Synth Pad:Glass pad',metal:'syn:Synth Lead:Fat saw lead',blues:'syn:Synth Brass:Poly brass',world:'syn:Bell & Pluck:Synth bell',trad:'syn:Synth Pad:Synth strings'},
 montage:{edm:'Synth stack',hiphop:'FM E.Piano + pad',disco:'Bells over brass',funk:'Single: FM Clav',pop:'Piano + strings',rock:'Synth stack',punk:'Synth stack',postpunk:'FM E.Piano + pad',metal:'Synth stack',blues:'Piano + strings',world:'Bells over brass',trad:'Piano + strings'},
 osc:{edm:'Acid line',hiphop:'Warm bass',disco:'Glass arp',funk:'Sync lead',pop:'Glass arp',rock:'Sync lead',punk:'Sync lead',postpunk:'Cold strings',metal:'Sync lead',blues:'Brass pad',world:'Warm bass',trad:'Cold strings'}};
export function genreFam(name='',g=''){const n=String(name).toLowerCase();
 if(/post-punk/.test(n))return 'postpunk';if(/punk/.test(n))return 'punk';if(/metal|double kick/.test(n))return 'metal';if(/disco/.test(n))return 'disco';if(/funk/.test(n))return 'funk';if(/pop/.test(n))return 'pop';
 if(g==='Blues'||/blues|boogie/.test(n))return 'blues';if(g==='Electronic')return 'edm';if(g==='Hip hop')return 'hiphop';if(g==='World')return 'world';if(g==='Band'||/rock|shuffle/.test(n))return 'rock';if(/empty/.test(n))return '';return 'trad'}
/* a sound you saved in the Synth studio and put on the keyboard stays as you made it: genres leave that synth alone (window.__vsLock, synthstudio.js) */
const picked=k=>window.__vsGenFollow?.()!==false&&!window.__vsLock?.(k)&&(document.getElementById('syKbSnd')?.value===k||!!window.__songUses?.()?.has(k));
const GSEL={polyd:'pdPreset',obx:'obPreset',juno:'jdUp',montage:'mtPerf'};HOOK.genre=new Set();
window.__vsGenre=(name,g)=>{const f=genreFam(name,g);if(!f)return;const done=[];
 for(const [k,id] of Object.entries(GSEL)){const v=GENRE_SND[k][f],el=document.getElementById(id);if(!v||!el||!picked(k)||el.value===v)continue;
  if(k==='juno'&&!el.value.startsWith('syn:'))continue; /* a recorded tone Dary chose stays */
  if(![...el.options].some(o=>o.value===v||o.text===v))continue;el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));done.push(k)}
 HOOK.genre.forEach(fn=>{if(picked(fn.k)&&fn(GENRE_SND[fn.k]?.[f]))done.push(fn.k)});return done};
window.__vsBend=st=>HOOK.bend.forEach(f=>f(st));window.__vsModw=v=>HOOK.modw.forEach(f=>f(v));window.__vsShow=k=>HOOK.show.forEach(f=>f(k));
/* one synth engine = one worklet node, plugged in only while it sounds (perf rule: worklets are pulled every block, so a silent one is unplugged) */
/* proc: another worklet processor to host instead of p16-vsynth ({name,code}, e.g. src/iconic.js); everything else works the same */
export function makeSynth(api,{voices=1,dest=null,wet=null,proc=null}={}){const PN=proc?.name||'p16-vsynth',PC=proc?.code||PROC;
 let node=null,ready=null,conn=false,sent=0,out=null,send=null,id=0;const pend=[],P={},kids=new Map();
 const kid=()=>{if(!ROUTE||dest)return null; /* a twin plays its notes itself */let c=kids.get(ROUTE.dest);if(!c){c=makeSynth(api,{voices:ROUTE.nv?Math.max(1,Math.min(voices,ROUTE.nv)):voices,dest:ROUTE.dest,wet:ROUTE.wet,proc}); /* only as many voices as the part ever needs: fewer notes ringing at once = lighter audio thread */c.set({...P});kids.set(ROUTE.dest,c);if(!TWINS.has(ROUTE.dest))TWINS.set(ROUTE.dest,new Set());TWINS.get(ROUTE.dest).add(c)}if(ROUTE.pa!==c.pa){c.pa=ROUTE.pa;c.own=!!ROUTE.pa;c.set(ROUTE.pa?{...P,...ROUTE.pa}:{...P})} /* a song part with its own matched sound: the panel's knobs no longer reach it (only bend, mod wheel, level) */
 return c};
 const load=()=>{if(ready)return ready;const ac=api.ctx();if(!ac?.audioWorklet)return Promise.reject(new Error('this browser has no AudioWorklet'));
  if(!MODS.has(ac))MODS.set(ac,{});const MD=MODS.get(ac);if(!MD[PN]){const u=URL.createObjectURL(new Blob([PC],{type:'application/javascript'}));MD[PN]=ac.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u))}
  ready=MD[PN].then(()=>{node=new AudioWorkletNode(ac,PN,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{voices}});
   out=ac.createGain();out.connect(dest||api.out());if(wet){send=WSEND.get(wet);if(!send){send=ac.createGain();send.gain.value=0;wet.connect(send);send.connect(api.verb());WSEND.set(wet,send)}}else{send=ac.createGain();send.connect(api.verb())}
   node.port.onmessage=e=>{if(e.data.idle===sent&&conn){ /* only if it has heard every note sent: a note that crossed this message on its way used to be unplugged and never sounded */try{node.disconnect()}catch(x){}conn=false}};
   apply();pend.splice(0).forEach(m=>post(m))});ready.catch(e=>console.warn('keyboard synth',e));return ready};
 const sg=()=>wet?(P.rev??0)/Math.max(.05,P.vol??1):P.rev; /* fed after the volume knob: same amount of reverb as before */
 const og=()=>(P.vol??1)*(P.ex??1);
 const apply=()=>{if(!node)return;const {vol,rev,ex,...w}=P;node.port.postMessage({p:w});const t=api.ctx().currentTime;
  if(vol!=null||ex!=null)out.gain.setTargetAtTime(og(),t,.02);if(rev!=null)send.gain.setTargetAtTime(sg(),t,.02)};
 const post=m=>{if(!node){pend.push(m);load().catch(()=>{});return}if(m.ev&&!conn){node.connect(out);if(!wet)node.connect(send);conn=true}if(m.ev)sent++;node.port.postMessage(m)};
 return {load,
  set(p){Object.assign(P,p);kids.forEach(c=>{if(!c.own)return c.set(p);const q={};for(const k of OWNK)if(k in p)q[k]=p[k];if(Object.keys(q).length)c.set(q)});if(node){const {vol,rev,ex,...w}=p;if(Object.keys(w).length)node.port.postMessage({p:w});const t=api.ctx().currentTime;if(vol!=null||ex!=null)out.gain.setTargetAtTime(og(),t,.02);if(rev!=null||vol!=null&&wet)send.gain.setTargetAtTime(sg(),t,.02)}},
  reset(p){for(const k in P)delete P[k];Object.assign(P,p);if(node){node.port.postMessage({reset:1});apply()}}, /* a whole new sound: nothing of the one before stays (a band part changing synth, src/bandsynth.js) */
  play(notes,t,v){const k=kid();if(k)return k.play(notes,t,v);const ids=notes.map(n=>({id:++id,n}));post({ev:ids.map(x=>({on:1,t,n:x.n,v,id:x.id}))});let gone=false;
   return {off(t2){if(gone)return;gone=true;post({ev:ids.map(x=>({on:0,t:t2,id:x.id}))})}}},
  at(t,set){post({ev:[{t,set}]})}, /* these parameters from time t on */
  cv(t,v){const k=kid();if(k)return k.cv(t,v);post({ev:[{t,cv:v}]})},
  panic(){if(node)node.port.postMessage({panic:1});kids.forEach(c=>c.panic())},
  tap(){return out},sounding:()=>conn||[...kids.values()].some(c=>c.sounding())};
}

/* "Match a sound" (Dary Dec 20: "läsa in wave filen med en synth för att den själv efterliknar originalljudet"):
   listen to a recording and describe it in synth terms; each panel turns the description into its own knobs (HOOK.match) */
const fft=(re,im)=>{const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}};
const med=a=>{if(!a.length)return NaN;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
export async function analyzeSound(buf,{from=0,len=40}={}){
 const SR=22050,n0=Math.floor(Math.min(buf.duration-from,len)*SR);if(n0<SR*.3)throw new Error('the recording is too short');
 const oc=new OfflineAudioContext(1,n0,SR),src=oc.createBufferSource();src.buffer=buf;src.connect(oc.destination);src.start(0,from);const x=(await oc.startRendering()).getChannelData(0);
 const N=2048,H=512,F=Math.floor((x.length-N)/H),dt=H/SR,win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
 const rms=new Float32Array(F);for(let f=0;f<F;f++){let q=0;for(let i=0;i<N;i++){const v=x[f*H+i];q+=v*v}rms[f]=Math.sqrt(q/N)}
 const top=Math.max(...rms);if(top<1e-4)throw new Error('the recording is silent');const act=[...rms].map(r=>r>top*.03);
 /* notes: runs of sound, also split where the level jumps up (a new attack) */
 const segs=[];let s=-1;for(let f=0;f<F;f++){const on=act[f],jump=s>=0&&f>2&&rms[f]>rms[f-2]*2.2&&rms[f]>top*.1;if(on&&s<0)s=f;else if(s>=0&&(!on||jump)){if(f-s>=3)segs.push([s,f]);s=on?f:-1}}if(s>=0&&F-s>=3)segs.push([s,F]);
 const att=[],dec=[],sus=[],rel=[];
 for(const [a,b] of segs){let pk=a;for(let f=a;f<b;f++)if(rms[f]>rms[pk])pk=f;const P=rms[pk];let f10=a;while(f10<pk&&rms[f10]<P*.1)f10++;att.push(Math.max(.002,(pk-f10)*dt-.035)); /* minus the analysis window's own smear */
  const tail=[...rms.slice(Math.max(pk,a+Math.floor((b-a)*.6)),b)],sl=tail.length?med(tail)/P:0;if(b-pk>=6)sus.push(Math.min(1,sl));
  const lim=sl+(1-sl)*.37;let fd=pk;while(fd<b&&rms[fd]>P*lim)fd++;if(b-pk>=6&&fd<b)dec.push(Math.max(.01,(fd-pk)*dt));
  if(b<F&&!segs.some(([c])=>c>=b&&c<b+4)){let e=b-1;const S=Math.max(P*sl,top*.03);while(e>pk&&rms[e]<S*.7)e--;const L=rms[e];let fr=e;while(fr<F&&rms[fr]>L*.1&&fr-e<200)fr++;if(fr<F&&fr>e)rel.push(Math.max(.01,(fr-e)*dt))}}
 /* the loudest steady frames: pitch, harmonics, brightness, noise */
 const steady=[];for(const [a,b] of segs){const pk=a+2;for(let f=Math.min(b-1,pk+4);f<b-1;f++)steady.push(f)}
 steady.sort((p,q)=>rms[q]-rms[p]);const use=steady.slice(0,60);const early=segs.map(([a])=>Math.min(F-1,a+1));
 const spec=fr=>{const re=new Float32Array(N),im=new Float32Array(N);for(let i=0;i<N;i++)re[i]=x[fr*H+i]*win[i];fft(re,im);const m=new Float32Array(N/2);for(let k=0;k<N/2;k++)m[k]=Math.hypot(re[k],im[k]);return m};
 const f0s=[],hacc=new Float32Array(16),nz=[],avg=new Float32Array(N/2),cen=m=>{let a=0,w=0;for(let k=2;k<N/2;k++){a+=k*m[k];w+=m[k]}return w?a/w*SR/N:0};const cs=[],ce=[];
 for(const fr of use){const seg=x.subarray(fr*H,fr*H+N);let best=0,bl=0;const lo=Math.floor(SR/1200),hi=Math.floor(SR/40);let e0=0;for(let i=0;i<N;i++)e0+=seg[i]*seg[i];
  for(let l=lo;l<=hi&&l<N/2;l++){let c=0;for(let i=0;i+l<N;i++)c+=seg[i]*seg[i+l];c/=e0;if(c>best){best=c;bl=l}}
  if(best>.5&&bl){/* prefer the shortest lag that is nearly as good (octave errors) */let l=bl;for(const dv of [4,3,2]){const t=Math.round(bl/dv);if(t<lo)continue;let c=0;for(let i=0;i+t<N;i++)c+=seg[i]*seg[i+t];if(c/e0>best*.9){l=t;break}}f0s.push(SR/l)}
  const m=spec(fr);for(let k=0;k<N/2;k++)avg[k]+=m[k];cs.push(cen(m));
  if(best>.5&&bl){const ff=f0s[f0s.length-1],bn=ff*N/SR,hh=[];for(let k=1;k<=16;k++){const c=k*bn;if(c>=N/2-2)break;let mx=0;for(let j=Math.floor(c*.97);j<=Math.ceil(c*1.03);j++)mx=Math.max(mx,m[j]||0);hh.push(mx)}
   if(hh[0]>0){hh.forEach((v,k)=>hacc[k]+=v/hh[0]);let t2=0,hm2=0;for(let k=1;k<N/2;k++){const e=m[k]*m[k],r=k/bn;t2+=e;if(r>.5&&Math.abs(r-Math.round(r))<.12)hm2+=e}if(t2)nz.push(1-hm2/t2)}}}
 for(const fr of early.slice(0,60))ce.push(cen(spec(fr)));
 const f0=med(f0s)||220,nf=Math.max(1,nz.length),hr=[...hacc].map(v=>v/nf),h=hr,odd=(hr[2]||0)+(hr[4]||0)+(hr[6]||0),even=(hr[1]||0)+(hr[3]||0)+(hr[5]||0);
 let wave;if(hr.slice(1,8).every(v=>v<.06))wave='sine';else if(even<odd*.3)wave=(hr[2]||0)<.2?'tri':'square';else wave='saw';
 let tot=0;for(let k=1;k<N/2;k++)tot+=avg[k]*avg[k];let acc=0,roll=SR/2;for(let k=1;k<N/2;k++){acc+=avg[k]*avg[k];if(acc>=tot*.95){roll=k*SR/N;break}}
 const noise=Math.max(0,Math.min(1,(med(nz)||0)*1.4-.15));
 /* the strongest harmonic above the fundamental's trend = filter resonance */
 let res=0;for(let k=2;k<h.length-1;k++){const tr=1/(k+1),pk=hr[k]/Math.max(tr,(hr[k-1]+hr[k+1])/2);if(pk>res)res=pk}res=Math.max(0,Math.min(1,(res-1.4)/3));
 const cS=med(cs)||1,cE=med(ce)||cS,fenv=Math.max(0,Math.min(1,Math.log2(Math.max(1,cE/cS))/2.5));
 let vib=0;if(f0s.length>8){const c=f0s.map(f=>1200*Math.log2(f/f0)).filter(v=>Math.abs(v)<100);const sd=Math.sqrt(c.reduce((a,v)=>a+v*v,0)/Math.max(1,c.length));vib=Math.max(0,Math.min(1,(sd-6)/40))}
 const D={f0,note:Math.round(69+12*Math.log2(f0/440)),wave,cutHz:Math.max(80,Math.min(16000,Math.max(roll*.7,f0*1.5))),res,fenv,att:med(att)||.005,dec:med(dec)||.4,sus:isNaN(med(sus))?.8:med(sus),rel:med(rel)||.2,noise,vib,notes:segs.length};
 D.sus=Math.max(0,Math.min(1,D.sus));return D}
HOOK.match=new Map();window.__vsAnalyze=(b,o)=>analyzeSound(b,o);HOOK.fit=new Map(); /* per synth: guess(D), apply(values), get()/put() to undo, play() to listen */
export const TMI=t=>Math.max(0,Math.min(1,Math.log10(Math.max(.001,t)/.001)/4)); /* seconds -> the engine's time knob */
export const CUTI=(hz,ktrk=0,note=60)=>Math.max(0,Math.min(1,(Math.log2(hz/20)-ktrk*(note-60)/12)/Math.log2(1000))); /* Hz -> the engine's cutoff knob */
/* a recorded-instrument-free choice of tone for the Juno/Montage tone lists */
export function matchTone(D){const bass=D.f0<120,pl=D.sus<.25&&D.dec<1;
 if(bass)return 'Synth Bass:'+(pl?'Pluck bass':D.res>.45?'Acid bass':D.wave==='sine'||D.wave==='tri'?'Sub bass':'Analog bass');
 if(pl)return 'Bell & Pluck:'+(D.wave==='sine'||D.wave==='tri'?'Synth bell':'Synth pluck');
 if(D.att>.12)return 'Synth Pad:'+(D.wave==='square'||D.res>.4?'Glass pad':D.noise>.3?'Super saw pad':'Warm pad');
 if(D.att>.025&&D.wave==='saw'&&D.fenv>.15)return 'Synth Brass:'+(D.cutHz>4000?'Bright brass':'Poly brass');
 return 'Synth Lead:'+(D.wave==='square'?'Square lead':D.wave==='saw'?(D.noise>.3?'Super saw lead':'Fat saw lead'):'Soft sine lead')}
window.__vsMatch=(k,D)=>{const f=HOOK.match.get(k);if(!f)return false;f(D);return true};

/* arpeggiator shared by both keyboard synths. In time with the band when it plays (lands on its grid), otherwise from the first key */
export const ARP_RATES=[['4','1/4'],['8','1/8'],['8t','1/8T'],['16','1/16'],['16t','1/16T']];
export const ARP_MODES=[['off','Off'],['up','Up'],['down','Down'],['updown','Up-down'],['random','Random'],['order','As played']];
export function makeArp(api,getP,sink){
 const held=[],beats={'4':1,'8':.5,'8t':1/3,'16':.25,'16t':1/6};let phys=0,timer=0,next=0,i=0,latched=false;
 const len=()=>60/(api.bpm()||120)*(beats[getP().arpRate]||.25);
 const seq=()=>{const P=getP();let b=held.map(h=>h.n);b=P.arpMode==='order'?b.filter((x,k)=>b.indexOf(x)===k):[...new Set(b)].sort((a,c)=>a-c);const o=[];for(let k=0;k<(+P.arpOct||1);k++)b.forEach(n=>o.push(n+12*k));return o};
 const tick=()=>{const ac=api.ctx();if(!held.length||getP().arpMode==='off'){clearInterval(timer);timer=0;return}const P=getP(),l=len();
  while(next<ac.currentTime+.1){const s=seq(),N=s.length;if(!N)break;let n;
   if(P.arpMode==='down')n=s[N-1-i%N];else if(P.arpMode==='updown'){const per=Math.max(1,2*N-2),k=i%per;n=s[k<N?k:per-k]}else if(P.arpMode==='random')n=s[Math.floor(Math.random()*N)];else n=s[i%N];
   if(next>=ac.currentTime-.02)sink(n,next,held[held.length-1].v*(i%4===0?1:.82),l*(P.arpGate??.6));i++;next+=l}};
 const start=t=>{const g=api.grid?.(),u=(beats[getP().arpRate]||.25)*4;if(g&&g.playing&&g.sd>0){const ac=api.ctx(),a=g.pos-(g.t-ac.currentTime)/g.sd,k=Math.ceil((a-.15)/u)*u;return Math.max(ac.currentTime+.005,g.t-(g.pos-k)*g.sd)}return t};
 return {
  on:()=>getP().arpMode&&getP().arpMode!=='off',
  press(notes,t,v){if(phys===0&&latched){held.length=0;latched=false}phys++;notes.forEach(n=>held.push({n,v}));if(!timer){i=0;next=start(t);timer=setInterval(tick,20);tick()}
   let gone=false;return {off(t2){if(gone)return;gone=true;const go=()=>{phys=Math.max(0,phys-1);if(getP().arpHold){if(phys===0)latched=true;return}notes.forEach(n=>{const k=held.findIndex(h=>h.n===n);if(k>=0)held.splice(k,1)})};
    const w=(t2-api.ctx().currentTime)*1000;if(w>5)setTimeout(go,w);else go()}}},
  stop(){held.length=0;latched=false}};
}

/* front-panel controls: knobs (drag up/down, mouse wheel, arrow keys; double-click = back to default), switches, segment buttons */
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
export function knob(k,label,o={}){const {min=0,max=1,step=0,def=min,steps=null,big=false,title=''}=o;
 return `<div class="vs-k${big?' big':''}" data-k="${k}" data-min="${min}" data-max="${max}" data-step="${step}" data-def="${def}"${steps?` data-steps="${esc(steps.join('|'))}"`:''} tabindex="0" role="slider" aria-label="${esc(label)}" aria-valuemin="${min}" aria-valuemax="${max}" title="${esc(title||label+': drag up or down, or use the mouse wheel. Double-click = default')}"><div class="vs-kc"><i></i></div><span class="vs-kl">${esc(label)}</span><b class="vs-kv"></b></div>`}
export const seg=(k,label,opts,title='')=>`<div class="vs-seg" data-k="${k}" role="group" aria-label="${esc(label)}"${title?` title="${esc(title)}"`:''}><span class="vs-sl">${esc(label)}</span><span class="vs-sb">${opts.map(([v,l])=>`<button type="button" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</span></div>`;
export const sw=(k,label,title='')=>`<button type="button" class="vs-sw" data-k="${k}" aria-pressed="false"${title?` title="${esc(title)}"`:''}><i></i>${esc(label)}</button>`;
export function bindPanel(root,get,set,fmt={}){
 const show=el=>{const k=el.dataset.k,v=get(k);
  if(el.classList.contains('vs-k')){const mn=+el.dataset.min,mx=+el.dataset.max,f=(v-mn)/(mx-mn||1);el.style.setProperty('--r',(-135+270*Math.max(0,Math.min(1,f)))+'deg');el.setAttribute('aria-valuenow',v);
   const st=el.dataset.steps?.split('|'),txt=st?st[Math.round(v-mn)]:fmt[k]?fmt[k](v):String(Math.round((v-mn)/(mx-mn||1)*100)/10);const b=el.querySelector('.vs-kv');if(b.textContent!==txt)b.textContent=txt;el.setAttribute('aria-valuetext',txt)}
  else if(el.classList.contains('vs-seg'))el.querySelectorAll('button').forEach(b=>{const on=String(v)===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
  else if(el.classList.contains('vs-sw')){el.classList.toggle('on',!!+v);el.setAttribute('aria-pressed',String(!!+v))}};
 const refresh=()=>root.querySelectorAll('[data-k]').forEach(show);
 const put=(el,raw)=>{const mn=+el.dataset.min,mx=+el.dataset.max,st=+el.dataset.step;let v=Math.max(mn,Math.min(mx,raw));if(st)v=Math.round(v/st)*st;v=Math.round(v*1e4)/1e4;if(v!==get(el.dataset.k)){set(el.dataset.k,v);show(el)}};
 let drag=null;
 root.addEventListener('pointerdown',e=>{const el=e.target.closest('.vs-k');if(!el)return;e.preventDefault();el.focus();el.setPointerCapture?.(e.pointerId);drag={el,y:e.clientY,v:+get(el.dataset.k)}});
 root.addEventListener('pointermove',e=>{if(!drag)return;const el=drag.el,mn=+el.dataset.min,mx=+el.dataset.max,sp=(mx-mn)/(e.shiftKey?600:160);put(el,drag.v+(drag.y-e.clientY)*sp)});
 const up=()=>{drag=null};root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
 root.addEventListener('wheel',e=>{const el=e.target.closest('.vs-k');if(!el)return;e.preventDefault();const mn=+el.dataset.min,mx=+el.dataset.max,st=+el.dataset.step||(mx-mn)/50;put(el,+get(el.dataset.k)+(e.deltaY<0?st:-st))},{passive:false});
 root.addEventListener('dblclick',e=>{const el=e.target.closest('.vs-k');if(el)put(el,+el.dataset.def)});
 root.addEventListener('keydown',e=>{const el=e.target.closest('.vs-k');if(!el)return;const mn=+el.dataset.min,mx=+el.dataset.max,st=+el.dataset.step||(mx-mn)/50;
  const d={ArrowUp:st,ArrowRight:st,ArrowDown:-st,ArrowLeft:-st,PageUp:st*5,PageDown:-st*5}[e.key];if(d==null)return;e.preventDefault();e.stopPropagation();put(el,+get(el.dataset.k)+d)});
 /* arrow keys never scroll the page from inside a synth panel (Dary, Dec 20: "juno hoppar"): on a hovered knob they turn it, like the app's sliders; on a clicked button, or with the mouse over the panel, they do nothing */
 let hov=null,over=false;root.addEventListener('pointerover',e=>{over=true;hov=e.target.closest?.('.vs-k')||null});root.addEventListener('pointerleave',()=>{hov=null;over=false});
 if(!root._vsArrow)document.addEventListener('keydown',e=>root._vsArrow(e)); /* once per panel, also when the panel is drawn again */
 root._vsArrow=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||!/^Arrow(Up|Down|Left|Right)$/.test(e.key))return;const f=document.activeElement,el=hov;
  const free=x=>!x||x===document.body||!(x.tagName==='SELECT'||window.__typing?.(x)||(x.tagName==='INPUT'&&x.type==='range'));
  if(f&&root.contains(f)){if(f.closest('.vs-k')||!free(f))return;e.preventDefault()}else{if(!(el||over)||!free(f)||root.hidden)return;e.preventDefault()}
  if(el&&el.isConnected&&!root.hidden){const mn=+el.dataset.min,mx=+el.dataset.max,st=+el.dataset.step||(mx-mn)/50;put(el,+get(el.dataset.k)+(/Up|Right/.test(e.key)?st:-st)*(e.shiftKey?5:1))}};
 root.addEventListener('click',e=>{const b=e.target.closest('.vs-seg button');if(b){const k=b.closest('.vs-seg').dataset.k,raw=b.dataset.v;set(k,isNaN(+raw)?raw:+raw);refresh();return}
  const s=e.target.closest('.vs-sw');if(s){set(s.dataset.k,+get(s.dataset.k)?0:1);show(s)}});
 refresh();return refresh;
}
export const hz=v=>{const f=20*1000**v;return f>=1000?(f/1000).toFixed(f>=10000?0:1)+'k':Math.round(f)+''};
export const ms=v=>{const t=.001*10**(4*v);return t<1?Math.round(t*1000)+'ms':t.toFixed(t<10?1:0)+'s'};
export {PROC}; /* the engine source, for the offline sound matcher (src/synthfit.js) */

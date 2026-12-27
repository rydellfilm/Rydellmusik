// Amps measured from real ones (Dary, 27 Dec: "låter som om man spelar helt utan förstärkare … det borde vara en standard marshall").
// tools/realamps-fit.py plays guitar recordings through Neural Amp Modeler captures of the real amps (pelennor2170/NAM_models, GPL-3) and finds the filters and tube curves
// that give the same sound: input filter -> tube curve -> filter -> tube curve (-> filter -> tube curve) -> tone stack and speaker cabinet. The cabinet is a real 4x12, taken
// from two captures of the same Marshall with and without it. src/realamps.json: filters at 48 kHz as base64 floats, curves as three tanh each.
const LOAD=()=>import('./realamps.json').then(m=>m.default);
let DATA=null,Q=null;const IR={},CV={};
/* fetched at once, so the first note already has its amp */
export const capReady=()=>!!DATA;
export const capLoad=then=>{if(DATA)return true;(Q||(Q=LOAD().then(d=>{DATA=d}).catch(e=>{Q=null;console.warn('amps: '+e.message)}))).then(()=>DATA&&then?.());return false};
capLoad();
const f32=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer)};
const conv=(a,b,n)=>{const o=new Float32Array(Math.min(n,a.length+b.length-1));for(let i=0;i<a.length;i++){const x=a[i];if(x)for(let j=0;j<b.length&&i+j<o.length;j++)o[i+j]+=x*b[j]}return o};
/* the filters were made at 48 kHz: another sound card rate needs them resampled, or the whole amp would move in pitch */
function rate(h,sr){if(sr===48000)return h;const r=48000/sr,n=Math.ceil(h.length/r),c=Math.min(1,1/r),o=new Float32Array(n);
 for(let i=0;i<n;i++){const x=i*r,a=Math.max(0,Math.ceil(x-24/c)),b=Math.min(h.length-1,Math.floor(x+24/c));let s=0;for(let k=a;k<=b;k++){const d=(x-k)*c,w=.5+.5*Math.cos(Math.PI*(x-k)*c/24);s+=h[k]*(d?Math.sin(Math.PI*d)/(Math.PI*d):1)*w}o[i]=s*c*r}return o}
function ir(ac,key,make){const k=key+ac.sampleRate;if(IR[k])return IR[k];const h=rate(make(),ac.sampleRate),b=ac.createBuffer(1,h.length,ac.sampleRate);b.copyToChannel(h,0);return IR[k]=b}
/* a tube curve over -1..1; its real range is in the filter before it */
function curve(key,[a,b,c],R){if(CV[key])return CV[key];const N=16385,o=new Float32Array(N),h=(N-1)/2;for(let i=0;i<N;i++){const x=(i-h)/h*R;let s=0;for(let k=0;k<3;k++)s+=a[k]*(Math.tanh(b[k]*x+c[k])-Math.tanh(c[k]));o[i]=s}o[h]=0;return CV[key]=o}
/* What the guitar is before the amp and what the mixer does after it. Compared with recorded leads (sound audit, 27 Dec) the guitar recordings are a bright bridge pickup:
   through the real amp they were 15-20 dB thin below 500 Hz and sharp at 2-4 kHz. So the tone knob goes down before the amp, and the usual studio EQ follows the microphone.
   [type, Hz, Q, dB]; both are folded into the amp's own filters and cost nothing */
/* leads (Dary, 27 Dec: "leaden saknar resonans", approved on clips): the notes had their ground tone and little above it. More of 700-2000 Hz in front of the amp, so it makes its
   overtones there, the cabinet's thump at 115 Hz and its body at 300-750 Hz after it. ring: the other strings ringing along and a small room (ringIR) */
const BODY=[['hp',75,.7],['pk',115,1.1,4],['pk',300,.8,2],['pk',750,.7,7]];
const VOICE={lead:{pre:[['lp',2800,.7],['pk',350,.8,4]],post:[...BODY,['pk',1500,1,1],['pk',2800,.8,-3],['pk',3000,.6,-13],['lp',5000,.7]],ring:1,db:1.8},
 rhythm:{pre:[['lp',4200,.7],['pk',300,.8,2]],post:[['hp',85,.7],['pk',190,.8,-3],['pk',750,.8,5],['pk',3000,.6,-5],['lp',6500,.7]]},
 clean:{pre:[['pk',300,.8,2]],post:[['hp',80,.7],['pk',190,.8,-3],['pk',700,.7,6],['pk',3200,.6,-5]]},
 take:{pre:[['hp',70,.7],['pk',220,.7,-4],['pk',900,.6,5],['pk',2200,.8,4],['lp',4500,.7]],post:[...BODY,['pk',3000,.6,-11],['lp',5000,.7]],ring:1,db:3.4}, /* the real-legato lead: the first new lead of 27 Dec, Dary's pick */
 lp:{pre:[['hp',70,.7],['pk',900,.6,3],['pk',2200,.8,1],['lp',3600,.7]],post:[...BODY,['pk',3000,.6,-11],['pk',2700,.8,-4],['lp',5000,.7]],ring:1,db:2.2}, /* the real Les Paul (neck pickup, flatwounds) as lead */
 bass:{pre:[['pk',90,.8,3],['lp',4500,.7]],post:[['hp',32,.7],['pk',62,.8,5],['pk',140,.8,2],['pk',340,.8,6],['pk',750,.8,4],['pk',1600,.8,-3]]}, /* a big tube bass amp: a little growl, and the low end the guitar amp was never built for */
 cleanlead:{pre:[['lp',3200,.7],['pk',350,.8,4]],post:[['hp',80,.7],['pk',200,.7,3],['pk',600,.6,8],['pk',3000,.6,-12]]}};
function eq(h,L,n){const o=new Float32Array(Math.max(n,h.length));o.set(h);for(const [t,f,q,g=0] of L){const w=2*Math.PI*f/48000,c=Math.cos(w),al=Math.sin(w)/2/q,A=10**(g/40);
  const [b0,b1,b2,a0,a1,a2]=t==='pk'?[1+al*A,-2*c,1-al*A,1+al/A,-2*c,1-al/A]:t==='lp'?[(1-c)/2,1-c,(1-c)/2,1+al,-2*c,1-al]:[(1+c)/2,-1-c,(1+c)/2,1+al,-2*c,1-al];
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<o.length;i++){const x=o[i],y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;o[i]=y}}return o}
/* the names of the nodes this amp puts in the part's chain, in order */
export const capNames=n=>n.cap?n.cap.wire:[];
export const CAPCH=['cg','c1','s1','c2','s2','c3','s3','c4','cr'];
const SG=.008; /* strings in the impulse: they answer a few narrow tones very strongly, so this small number is about -20 dB in the music */
/* the sound itself, plus the six open strings ringing along (-20 dB) and a small dark room (-12 dB), in stereo. Same every time: fixed seed */
function ringIR(ac){const k='ring'+ac.sampleRate;if(IR[k])return IR[k];const sr=ac.sampleRate,n=Math.floor(sr*1.1),b=ac.createBuffer(2,n,sr);let s=11;const rnd=()=>(s=(s*16807)%2147483647)/1073741823.5-1;
 const e=a=>{let x=0;for(const v of a)x+=v*v;return Math.sqrt(x)},st=new Float32Array(n);
 for(const f of [82.4,110,146.8,196,246.9,329.6])for(let h=1;h<9;h++){const w=2*Math.PI*f*h*(1+6e-5*h*h)/sr,c=2*Math.cos(w),ph=rnd()*3,dk=Math.exp(-(1.6+.5*h)/sr);let y1=Math.sin(ph-w),y0=Math.sin(ph),g=h**-.6;for(let i=0;i<n;i++){st[i]+=y0*g;const y=c*y0-y1;y1=y0;y0=y;g*=dk}}
 const f0=Math.floor(sr*.15);for(let i=0;i<f0;i++)st[n-1-i]*=i/f0;const es=e(st);
 for(let c=0;c<2;c++){const d=b.getChannelData(c),r=new Float32Array(n),p=Math.floor(sr*.012),al=1-Math.exp(-2*Math.PI*4200/sr),ah=1-Math.exp(-2*Math.PI*180/sr);let l=0,h=0;
  for(let i=p;i<n;i++){const t=(i-p)/sr;l+=al*(rnd()-l);h+=ah*(l-h);r[i]=(l-h)*Math.exp(-t*9.2)*Math.min(1,t/.018)}const er=e(r);for(let i=0;i<n;i++)r[i]/=er;
  for(let q=0;q<8;q++){const i=p+Math.floor(sr*(.004+.0055*q+(rnd()+1)*.002));r[i]+=.25*(q%2?-1:1)*(.9-.09*q)}const er2=e(r);
  for(let i=0;i<n;i++)d[i]=st[i]/es*SG+r[i]/er2*.24;d[0]+=1}
 return IR[k]=b}
/* builds or retunes the measured amp of part n. cab: false = without the speaker cabinet (another one follows) */
export function capSet(ac,n,name,gain,cab,voice){const d=DATA?.amps[name];if(!d){n.cap=null;return}
 if(!n.cg){n.cg=ac.createGain();n.cg.channelCount=1;n.cg.channelCountMode='explicit'}
 n.cg.gain.value=gain;const sig=name+voice+(cab?'':'-'),V=VOICE[voice];if(n.cap?.sig===sig)return;const L=d.stages,wire=['cg'];
 /* fresh convolvers: a new filter in a running one may click */
 for(const k of CAPCH)if(k!=='cg'&&n[k]){n[k].disconnect();n[k]=null}
 const C=(k,key,make)=>{const c=ac.createConvolver();c.normalize=false;c.channelCount=1;c.channelCountMode='explicit';c.buffer=ir(ac,key,make);n[k]=c;wire.push(k)};
 /* 4x oversampling on the first and hardest curve only: as clean as on all of them (-30 dB hash or better), and 5-8 ms less delay */
 L.forEach((s,i)=>{C('c'+(i+1),name+i+(i?'':voice),()=>i||!V?f32(s.h):eq(f32(s.h),V.pre,1400));const w=ac.createWaveShaper();w.curve=curve(name+i,s.f,s.r);w.oversample=i?'none':'4x';n['s'+(i+1)]=w;wire.push('s'+(i+1))});
 C('c'+(L.length+1),name+voice+(cab?'cab':'line'),()=>{const h=f32(d.out),o=cab?conv(h,f32(DATA.cab),2400):h;if(!V)return o;const r=eq(o,V.post,cab?2900:1200),q=10**((V.db||0)/20);if(q!==1)for(let i=0;i<r.length;i++)r[i]*=q;return r}); /* db: as loud as the voicing it replaced */
 if(V?.ring){const c=ac.createConvolver();c.normalize=false;c.buffer=ringIR(ac);n.cr=c;wire.push('cr')}n.cap={sig,wire,name}}

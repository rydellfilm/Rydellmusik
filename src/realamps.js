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
const VOICE={lead:{pre:[['lp',2500,.7],['pk',300,.8,5]],post:[['hp',80,.7],['pk',140,.7,3],['pk',380,.8,6],['pk',800,1,3],['pk',1500,1,-1],['pk',3000,.6,-10],['lp',5500,.7]]},
 rhythm:{pre:[['lp',4200,.7],['pk',300,.8,2]],post:[['hp',85,.7],['pk',190,.8,-3],['pk',750,.8,5],['pk',3000,.6,-5],['lp',6500,.7]]},
 clean:{pre:[['pk',300,.8,2]],post:[['hp',80,.7],['pk',190,.8,-3],['pk',700,.7,6],['pk',3200,.6,-5]]},
 take:{pre:[],post:[['hp',80,.7],['pk',140,.7,3],['pk',380,.8,6],['pk',1500,1,-2],['pk',3000,.6,-10],['lp',5000,.7]]}, /* the real-legato lead brings its own tone knob: the chain of the clip Dary picked ("klipp 1 bäst") */
 bass:{pre:[['pk',90,.8,3],['lp',4500,.7]],post:[['hp',32,.7],['pk',62,.8,5],['pk',140,.8,2],['pk',340,.8,6],['pk',750,.8,4],['pk',1600,.8,-3]]}, /* a big tube bass amp: a little growl, and the low end the guitar amp was never built for */
 cleanlead:{pre:[['lp',3200,.7],['pk',350,.8,4]],post:[['hp',80,.7],['pk',200,.7,3],['pk',600,.6,8],['pk',3000,.6,-12]]}};
function eq(h,L,n){const o=new Float32Array(Math.max(n,h.length));o.set(h);for(const [t,f,q,g=0] of L){const w=2*Math.PI*f/48000,c=Math.cos(w),al=Math.sin(w)/2/q,A=10**(g/40);
  const [b0,b1,b2,a0,a1,a2]=t==='pk'?[1+al*A,-2*c,1-al*A,1+al/A,-2*c,1-al/A]:t==='lp'?[(1-c)/2,1-c,(1-c)/2,1+al,-2*c,1-al]:[(1+c)/2,-1-c,(1+c)/2,1+al,-2*c,1-al];
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<o.length;i++){const x=o[i],y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;o[i]=y}}return o}
/* the names of the nodes this amp puts in the part's chain, in order */
export const capNames=n=>n.cap?n.cap.wire:[];
export const CAPCH=['cg','c1','s1','c2','s2','c3','s3','c4'];
/* builds or retunes the measured amp of part n. cab: false = without the speaker cabinet (another one follows) */
export function capSet(ac,n,name,gain,cab,voice){const d=DATA?.amps[name];if(!d){n.cap=null;return}
 if(!n.cg){n.cg=ac.createGain();n.cg.channelCount=1;n.cg.channelCountMode='explicit'}
 n.cg.gain.value=gain;const sig=name+voice+(cab?'':'-'),V=VOICE[voice];if(n.cap?.sig===sig)return;const L=d.stages,wire=['cg'];
 /* fresh convolvers: a new filter in a running one may click */
 for(const k of CAPCH)if(k!=='cg'&&n[k]){n[k].disconnect();n[k]=null}
 const C=(k,key,make)=>{const c=ac.createConvolver();c.normalize=false;c.channelCount=1;c.channelCountMode='explicit';c.buffer=ir(ac,key,make);n[k]=c;wire.push(k)};
 /* 4x oversampling on the first and hardest curve only: as clean as on all of them (-30 dB hash or better), and 5-8 ms less delay */
 L.forEach((s,i)=>{C('c'+(i+1),name+i+(i?'':voice),()=>i||!V?f32(s.h):eq(f32(s.h),V.pre,1400));const w=ac.createWaveShaper();w.curve=curve(name+i,s.f,s.r);w.oversample=i?'none':'4x';n['s'+(i+1)]=w;wire.push('s'+(i+1))});
 C('c'+(L.length+1),name+voice+(cab?'cab':'line'),()=>{const h=f32(d.out),o=cab?conv(h,f32(DATA.cab),2400):h;return V?eq(o,V.post,cab?2900:1200):o});n.cap={sig,wire,name}}

// A long reverb for a fraction of the work, with the same sound to the last bit that can be heard (Dec 26: "Dream" cost as much as half the band).
// The browser's convolver does every piece of a long room from scratch, so its cost grows with the length: a 5.5 s hall takes nine times as much as 0.3 s.
// Here the browser's convolver only plays the first part of the room, where nothing may be late, and the rest is worked out in an AudioWorklet that
// analyses the sound once per block and reuses that for the whole tail (uniformly partitioned convolution, overlap-save). The sum is the same convolution.
// The first part covers two blocks: one to collect the sound, one to work it out in small steps, so no single moment gets heavy.
// If the worklet can't be used, the browser's convolver plays the whole room as before.
const B=8192,N=B*2,HEAD=B*2;

/* complex FFT of n points in steps, so the work can be spread out: step 0 sorts, steps 1..log2 n are the passes. Self-contained: its source is also sent to the worklet */
function makeFFT(n){
 const bits=Math.log2(n),rev=new Uint32Array(n),c=new Float32Array(n/2),s=new Float32Array(n/2);
 for(let i=0;i<n;i++){let r=0;for(let b=0;b<bits;b++)r|=(i>>b&1)<<(bits-1-b);rev[i]=r}
 for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=-Math.sin(2*Math.PI*i/n)}
 return{steps:bits+1,step(re,im,k){
  if(k===0){for(let i=0;i<n;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}return}
  const h=1<<(k-1),st=n>>k;
  for(let a=0;a<n;a+=2*h)for(let j=0,w=0;j<h;j++,w+=st){const p=a+j,q=p+h,x=re[q]*c[w]-im[q]*s[w],y=re[q]*s[w]+im[q]*c[w];re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}}}

const PROC=`const makeFFT=${makeFFT.toString()};
registerProcessor('p16-longconv',class extends AudioWorkletProcessor{
 constructor(o){super();const {B,H}=o.processorOptions;this.B=B;this.H=H;this.P=H.length;this.F=makeFFT(2*B);
  this.in=[new Float32Array(2*B),new Float32Array(2*B)];this.re=new Float32Array(2*B);this.im=new Float32Array(2*B);
  this.X=H.map(()=>({on:false,d:[0,1,2,3].map(()=>new Float32Array(B+1))}));this.head=0; /* spectra of the latest blocks: left re, im, right re, im */
  this.acc=[0,1,2,3].map(()=>new Float32Array(B+1));this.out=[new Float32Array(B),new Float32Array(B)];this.next=[new Float32Array(B),new Float32Array(B)];
  this.pos=0;this.todo=0;this.total=2*this.F.steps+this.P+3;this.per=Math.ceil(this.total/(B/128-2));this.live=false;this.loud=[false,false];this.outOn=this.nextOn=false;this.gone=false;
  this.port.onmessage=()=>{this.gone=true}}
 /* one small piece of the work for the block that was just collected */
 work(k){const {B,F,re,im,P}=this,n=2*B,S=F.steps;
  if(k<S){F.step(re,im,k);return}
  k-=S;if(k===0){const [a,b,c,d]=this.X[this.head].d; /* the two channels were analysed together: take them apart */
   for(let i=0;i<=B;i++){const j=(n-i)%n;a[i]=(re[i]+re[j])/2;b[i]=(im[i]-im[j])/2;c[i]=(im[i]+im[j])/2;d[i]=(re[j]-re[i])/2}
   for(const x of this.acc)x.fill(0);return}
  k--;if(k<P){const x=this.X[(this.head-k+P)%P];if(!x.on)return;const h=this.H[k];
   for(let c=0;c<4;c+=2){const xr=x.d[c],xi=x.d[c+1],hr=h[c],hi=h[c+1],ar=this.acc[c],ai=this.acc[c+1];for(let i=0;i<=B;i++){const p=xr[i],q=xi[i],r=hr[i],s=hi[i];ar[i]+=p*r-q*s;ai[i]+=p*s+q*r}}return}
  k-=P;if(k===0){const [a,b,c,d]=this.acc; /* together again, conjugated: the same FFT then goes backwards */
   for(let i=0;i<=B;i++){re[i]=a[i]-d[i];im[i]=-(b[i]+c[i])}for(let i=1;i<B;i++){re[n-i]=a[i]+d[i];im[n-i]=b[i]-c[i]}return}
  k--;if(k<S){F.step(re,im,k);return}
  const [l,r]=this.next;for(let i=0;i<B;i++){l[i]=re[B+i]/n;r[i]=-im[B+i]/n}}
 process(ins,outs){const {B}=this,i=ins[0],o=outs[0],L=i[0],R=i[1]||L,p=this.pos,[a,b]=this.in;
  if(this.outOn){o[0].set(this.out[0].subarray(p,p+128));o[1].set(this.out[1].subarray(p,p+128))}
  if(L){a.set(L,B+p);b.set(R,B+p);if(!this.loud[1])for(let k=0;k<L.length;k++)if(L[k]>1e-12||L[k]<-1e-12||R[k]>1e-12||R[k]<-1e-12){this.loud[1]=true;break}}else{a.fill(0,B+p,B+p+128);b.fill(0,B+p,B+p+128)}
  if(this.live)for(let k=0;k<this.per&&this.todo<this.total;k++)this.work(this.todo++);
  this.pos=p+128;
  if(this.pos>=B){this.pos=0;
   const t=this.out;this.out=this.next;this.next=t;this.outOn=this.live;
   this.head=(this.head+1)%this.P;this.X[this.head].on=this.loud[0]||this.loud[1];
   this.live=this.X.some(x=>x.on);this.todo=0; /* silence in, and all of the tail played: no work at all */
   if(this.live){this.re.set(a);this.im.set(b)}
   a.copyWithin(0,B);b.copyWithin(0,B);this.loud[0]=this.loud[1];this.loud[1]=false}
  return!this.gone}});`;

const MODS=new WeakMap();
const ready=ac=>{if(!ac.audioWorklet)return Promise.reject(new Error('no worklet'));if(!MODS.has(ac)){const u=URL.createObjectURL(new Blob([PROC],{type:'text/javascript'}));MODS.set(ac,ac.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u)))}return MODS.get(ac)};

/* the level the browser's convolver gives a room (its "normalize"), so that both halves get the same */
function scaleOf(b){let e=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)e+=d[i]*d[i]}let r=Math.sqrt(e/(b.numberOfChannels*b.length));if(!isFinite(r)||r<.000125)r=.000125;return 10**(-58/20)/r*44100/b.sampleRate}

const SPEC=new WeakMap(); /* a room's worked-out tail is kept with the room */
async function spectra(buf,g){if(SPEC.has(buf))return SPEC.get(buf);const F=makeFFT(N),l=buf.getChannelData(0),r=buf.getChannelData(Math.min(1,buf.numberOfChannels-1)),H=[];
 for(let p=HEAD;p<buf.length;p+=B){const re=new Float32Array(N),im=new Float32Array(N);for(let i=0;i<B&&p+i<buf.length;i++){re[i]=l[p+i]*g;im[i]=r[p+i]*g}for(let k=0;k<F.steps;k++)F.step(re,im,k);
  const h=[0,1,2,3].map(()=>new Float32Array(B+1));for(let i=0;i<=B;i++){const j=(N-i)%N;h[0][i]=(re[i]+re[j])/2;h[1][i]=(im[i]-im[j])/2;h[2][i]=(im[i]+im[j])/2;h[3][i]=(re[j]-re[i])/2}
  H.push(h);if(H.length%4===0)await new Promise(q=>setTimeout(q,0))} /* in small pieces, so the page never stops */
 SPEC.set(buf,H);return H}

/* the whole room in the browser's own convolver: ready at once. A mix rendered to a file (offline) uses this, since it can't wait and has no hurry */
export const offline=ac=>typeof ac.startRendering==='function';
export function plainConv(ac,buf,from,to){const cv=ac.createConvolver();cv.buffer=buf;from.connect(cv);cv.connect(to);return{tail:false,off(){try{from.disconnect(cv);cv.disconnect()}catch(e){}}}}
/* a stereo room between from and to: resolves to {off()} when it is connected */
export async function longConv(ac,buf,from,to){
 if(buf.length<=HEAD+B*2)return plainConv(ac,buf,from,to);let wk;const cv=ac.createConvolver();
 try{await ready(ac);const g=scaleOf(buf),H=await spectra(buf,g),hb=ac.createBuffer(2,HEAD,buf.sampleRate);
  for(let c=0;c<2;c++){const d=hb.getChannelData(c),s=buf.getChannelData(Math.min(c,buf.numberOfChannels-1));for(let i=0;i<HEAD;i++)d[i]=s[i]*g}
  wk=new AudioWorkletNode(ac,'p16-longconv',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',processorOptions:{B,H}});
  cv.normalize=false;cv.buffer=hb}catch(e){return plainConv(ac,buf,from,to)}
 from.connect(cv);cv.connect(to);from.connect(wk);wk.connect(to);
 return{tail:true,off(){for(const n of [cv,wk])try{from.disconnect(n);n.disconnect()}catch(e){}wk.port.postMessage('gone')}}}

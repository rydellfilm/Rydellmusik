// A WAV song in "my version": every part takes the tone and the level of its own track in the recording (Dary, Dec 24, on the first version:
// "förfärligt sound"). The recorded instruments were shrill or boomy next to the original, and the singing drowned.
// How: while a part plays, its sound is compared with the split track at the same moments of the song, in nine octave bands, and an equalizer and a
// level on that part take up most of the difference. The result is kept in the song (part.tone), so it is found once. No sound is made here.
export const FC=[42,84,168,335,670,1340,2680,5360,10700],HOP=.1,N=4096;
const NB=FC.length,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),db=x=>10*Math.log10(x+1e-14);
const edges=(sr,n)=>[...FC.map(f=>f/Math.SQRT2),FC[NB-1]*Math.SQRT2].map(f=>Math.min(n/2,Math.max(1,Math.round(f*n/sr))));
/* power per band of one window, the same scale as the browser's AnalyserNode (Blackman window, magnitude / N) */
let W=null;const win=()=>W||(W=Float64Array.from({length:N},(_,i)=>.42-.5*Math.cos(2*Math.PI*i/N)+.08*Math.cos(4*Math.PI*i/N)));
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let L=2;L<=n;L<<=1){const a=-2*Math.PI/L,h=L>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=L){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}}}
/* the split track, band by band, every tenth of a second: frame k is centred on k*HOP seconds */
export async function trackBands(chans,sr,rest){const len=chans[0].length,F=Math.floor(len/sr/HOP),o=new Float32Array(F*NB),re=new Float64Array(N),im=new Float64Array(N),w=win(),e=edges(sr,N),g=1/chans.length;
 for(let f=0;f<F;f++){const a=Math.round(f*HOP*sr)-N/2;im.fill(0);for(let i=0;i<N;i++){let v=0;const j=a+i;if(j>=0&&j<len)for(const c of chans)v+=c[j];re[i]=v*g*w[i]}fft(re,im);
  for(let b=0;b<NB;b++){let p=0;for(let k=e[b];k<e[b+1];k++)p+=re[k]*re[k]+im[k]*im[k];o[f*NB+b]=p/N/N}
  if(rest&&f%60===59)await rest()}return o}
export function liveBands(spec,sr){const e=edges(sr,spec.length*2),o=new Float32Array(NB);for(let b=0;b<NB;b++){let p=0;for(let k=e[b];k<e[b+1];k++)p+=10**(spec[k]/10);o[b]=p}return o}
/* what to do about the difference. ours, theirs: summed power per band over the same moments (ours without the equalizer) -> dB per band and a level in dB */
/* a split track is duller than the instrument was: not all of that is taken over. Drums are never made brighter or hollow: that sounded shrill (Dary, Dec 25: "ett illjudande ljud med hög pitch") */
export const LIMITS={part:{up:9,down:[18,18,18,18,18,18,9,9,9]},drums:{up:[9,9,9,4,3,2,0,0,0],down:[18,18,9,6,6,6,12,12,12]}};
/* a kit part with hardly any hi-hat or cymbals has nothing that can ring: its snare and kick may get the snap back that the recording has */
const DRY={up:[9,9,9,4,3,3,4,5,5],down:LIMITS.drums.down},limits=p=>p.slot!=='drums'?LIMITS.part:p.notes?.length&&p.notes.filter(n=>n.m===42||n.m===44||n.m===46||n.m>=49).length<.12*p.notes.length?DRY:LIMITS.drums;
export function solve(ours,theirs,{much=.85,up=9,down=18}={}){const at=(x,b)=>Array.isArray(x)?x[b]:x;const O=ours.reduce((a,b)=>a+b,0),T=theirs.reduce((a,b)=>a+b,0);if(!(O>0)||!(T>0))return null;
 const rel=(x,t)=>Math.max(-42,db(x/t)),d=Array.from(ours,(x,b)=>{const t=rel(theirs[b],T),o=rel(x,O);return o<=-41&&t>o?0:clamp((t-o)*much,-at(down,b),at(up,b))}); /* a band the instrument does not have cannot be lifted, only its noise */
 for(let b=1;b<NB;b++)d[b-1]=Math.max(d[b-1],d[b]-14);for(let b=NB-1;b>0;b--)d[b]=Math.max(d[b],d[b-1]-14); /* no cliffs between neighbours: the lower one gives way */
 let after=0;for(let b=0;b<NB;b++)after+=ours[b]*10**(d[b]/10);return {eq:d.map(x=>+x.toFixed(1)),lv:+clamp(db(T/after),-24,18).toFixed(1)}}
/* the filters lean on each other: find the knob positions that give the wanted curve at the band centres */
/* cymbals that ring on one clear tone, measured per kit (Hz): the DRS kits' hi-hat and open hat */
export const RING={'Rock studio kit (DRS)':[5380,7960,8790],'Rock kit (DRS)':[5380,7960,8790]};
export function eqNodes(ac,notches=0){const f=FC.map((fc,i)=>{const b=ac.createBiquadFilter();b.type=i===0?'lowshelf':i===NB-1?'highshelf':'peaking';b.frequency.value=i===0?59:i===NB-1?7600:fc;b.Q.value=1.1;return b}),out=ac.createGain();for(let i=1;i<NB;i++)f[i-1].connect(f[i]);const nt=Array.from({length:notches},()=>{const b=ac.createBiquadFilter();b.type='peaking';b.Q.value=14;b.gain.value=0;return b});[f[NB-1],...nt,out].reduce((a,b)=>(a.connect(b),b));
 const fr=Float32Array.from(FC),mg=new Float32Array(NB),ph=new Float32Array(NB),A=f.map(x=>{x.gain.value=6;x.getFrequencyResponse(fr,mg,ph);x.gain.value=0;return Array.from(mg,m=>m>0?20*Math.log10(m)/6:0)}); /* 0: a band above what a low sample rate holds (the Timeline's waves are worked out at 8 kHz) */
 return {in:f[0],out,f,ring(L=[]){nt.forEach((b,i)=>{if(L[i])b.frequency.value=L[i];b.gain.value=L[i]?-10:0})},set(eq,lv,t,tau=.15){const g=eq.slice();for(let it=0;it<40;it++)for(let b=0;b<NB;b++){let s=0;for(let i=0;i<NB;i++)s+=g[i]*A[i][b];g[b]=clamp(g[b]+.6*(eq[b]-s),-24,14)}f.forEach((x,i)=>x.gain.setTargetAtTime(g[i],t,tau));out.gain.setTargetAtTime(10**(lv/20),t,tau)}}}

/* api: masterCurve(freqs) -> what the sound image (Fat, Huge...) does to every sound afterwards, in dB; ctx, slotTap(slot) -> {from,to,taps:[nodes],trim} (where the equalizer goes in, and where the part's sound is heard), fader(slot) -> its level now */
export function initSongTone(api){
 const E={};let run=null;const NEED=16,FIX=40; /* seconds of playing heard before a part is settled */
 const plug=slot=>{let e=E[slot];if(!e){const ac=api.ctx(),t=api.slotTap(slot);if(!t)return null;e=E[slot]={...eqNodes(ac,slot==='drums'?3:0),t,an:ac.createAnalyser(),buf:new Float32Array(N/2),on:false};e.an.fftSize=N;e.an.smoothingTimeConstant=0;e.an.minDecibels=-140}
  if(!e.on){e.t.from.disconnect(e.t.to);e.t.from.connect(e.in);e.out.connect(e.t.to);e.t.taps.forEach(n=>n.connect(e.an));e.on=true;api.single?.(slot,true)}if(slot==='drums')e.ring(RING[api.kit()]);return e};
 const unplug=slot=>{const e=E[slot];if(!e||!e.on)return;e.on=false;api.single?.(slot,false);e.out.disconnect(e.t.to);e.t.from.disconnect(e.in);e.t.from.connect(e.t.to);e.t.taps.forEach(n=>n.disconnect(e.an))};
 const keyOf=p=>p.slot+'|'+(p.slot==='drums'?api.kit():p.snd||'');
 const base=p=>(api.fader(p.slot)||1)/(((p.vol??100)/100)**1.6||1); /* the part's level with its own volume at 100 %: that slider then means louder or softer than in the recording */
 function stop(){if(!run)return;clearInterval(run.iv);Object.keys(E).forEach(unplug);run=null}
 /* parts: the song's parts that have a track of their own; bands(srcKey): its trackBands; at(): place in the song (s) */
 function start(parts,bands,at){stop();const ac=api.ctx();if(!ac)return;const L=[];
  for(const p of parts){const e=plug(p.slot);if(!e)continue;const k=keyOf(p);if(p.tone&&p.tone.k!==k)delete p.tone;const x={p,e,k,ours:new Float64Array(NB),theirs:new Float64Array(NB),n:0,lv0:0};
   if(p.tone)e.set(p.tone.eq,p.tone.lv,ac.currentTime,.01);else e.set(FC.map(()=>0),0,ac.currentTime,.01);x.cur=p.tone?{eq:p.tone.eq,lv:p.tone.lv}:{eq:FC.map(()=>0),lv:0};x.f0=base(p);x.hold=0;L.push(x)}
  let last=-1;run={L,iv:setInterval(()=>{const T=at();if(T==null||!(T>0)||Math.abs(T-last)<.04)return;last=T;
   for(const x of L){const {p,e}=x,k=keyOf(p);if(!e.on)continue;if(k!==x.k){x.k=k;if(p.slot==='drums')e.ring(RING[api.kit()]);delete p.tone;x.ours.fill(0);x.theirs.fill(0);x.n=0;x.sec=0;x.f0=base(p);x.cur={eq:FC.map(()=>0),lv:0};e.set(x.cur.eq,0,ac.currentTime);x.hold=ac.currentTime+1}
    if(p.tone?.fix||ac.currentTime<x.hold)continue; /* found: from now on changes made in the mixer stay as they are made */const B=bands(p.srcKey);if(!B)continue;const f=Math.round((T-N/2/ac.sampleRate)/HOP)*NB;if(f<0||f+NB>B.length)continue; /* the analyser hears the latest window: its middle is half a window ago */
    e.an.getFloatFrequencyData(e.buf);const o=liveBands(e.buf,ac.sampleRate),fd=api.fader(p.slot)||x.f0,g=10**((x.cur.lv-(e.t.trim||0))/10)*(fd/x.f0)**2;const mc=api.masterCurve(FC);let so=0,st=0;
    for(let b=0;b<NB;b++){o[b]/=g*10**((x.cur.eq[b]-mc[b])/10);so+=o[b];st+=B[f+b]}
    if(so<1e-9)continue;for(let b=0;b<NB;b++){x.ours[b]+=o[b];x.theirs[b]+=B[f+b]}x.n++;x.sec=(x.sec||0)+.1;
    if(x.n%10===0||x.n===4){const s=solve(x.ours,x.theirs,limits(p));if(s){if(x.n>=250){x.n=125;x.ours.forEach((v,b)=>{x.ours[b]/=2;x.theirs[b]/=2})} /* goes on listening, ever more calmly: louder and softer recordings of an instrument keep loading for a while */const sec=x.sec;x.cur=s;e.set(s.eq,s.lv,ac.currentTime,.25);x.hold=ac.currentTime+.5;p.tone={k:x.k,...s,...(sec>=NEED?{done:1}:{}),...(sec>=FIX?{fix:1}:{})}}}
   }},100)};}
 /* the original singing sounds as in the recording: only the sound image's colour is taken out again */
 let pl=null;const plain=to=>{if(!pl){pl=eqNodes(api.ctx());pl.out.connect(to)}pl.set(api.masterCurve(FC).map(x=>-x),0,api.ctx().currentTime,.01);return pl.in};
 return {plain,start,stop,on:()=>!!run,settled:()=>!!run&&run.L.every(x=>x.p.tone?.done),left:()=>run?run.L.map(x=>[x.p.name,x.n,x.p.tone]):[]}}

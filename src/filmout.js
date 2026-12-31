// The finished file of a film cue (Export WAV on the Film music tab): exactly as long as asked, at a set loudness, 24-bit 48 kHz.
// The whole app plays the cue once in a hidden frame, faster than real time (public/p16render.js, the same way the Remix gets its band), so the file holds what Play sounds like: instruments, levels and mixer.
import {wav24} from './wav.js';
export const LEAD=.08+.0252; /* where the song's first note comes in the recording: the player's own run-up (seek in song.js) and the way to the last stage (VOUT in main.js) */
/* loudness as broadcasters measure it (ITU-R BS.1770, gated) */
export function lufs(L,R,sr){const K=x=>{const f=(b,a,s)=>{const o=new Float32Array(s.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<s.length;i++){const y=b[0]*s[i]+b[1]*x1+b[2]*x2-a[0]*y1-a[1]*y2;x2=x1;x1=s[i];y2=y1;y1=y;o[i]=y}return o};
  let w=Math.tan(Math.PI*1681.974/sr),q=.7071752,vh=10**(3.99984/20),vb=vh**.4996667,a0=1+w/q+w*w;const s1=f([(vh+vb*w/q+w*w)/a0,2*(w*w-vh)/a0,(vh-vb*w/q+w*w)/a0],[2*(w*w-1)/a0,(1-w/q+w*w)/a0],x);w=Math.tan(Math.PI*38.13547/sr);q=.5003270;a0=1+w/q+w*w;return f([1,-2,1],[2*(w*w-1)/a0,(1-w/q+w*w)/a0],s1)};
 const a=K(L),b=K(R),n=Math.round(.4*sr),h=Math.round(.1*sr),P=[];for(let i=0;i+n<=a.length;i+=h){let s=0;for(let k=i;k<i+n;k++)s+=a[k]*a[k]+b[k]*b[k];P.push(s/n)}const db=x=>-.691+10*Math.log10(x+1e-12),mean=l=>l.reduce((x,y)=>x+y,0)/(l.length||1);const A=P.filter(x=>db(x)>-70);if(!A.length)return -70;const g=db(mean(A))-10;return db(mean(A.filter(x=>db(x)>g)))}
/* cut to length, bring to the level, hold back single peaks over -1 dB (5 ms ahead, slow way back) */
export function finish(buf,sec,target){const sr=buf.sampleRate,n=Math.round(sec*sr),from=Math.round(LEAD*sr),out=[0,1].map(c=>{const o=new Float32Array(n);o.set(buf.getChannelData(Math.min(c,buf.numberOfChannels-1)).subarray(from,from+n));return o}),[L,R]=out;
 let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]));if(pk<1e-4)throw new Error('nothing was heard');
 const was=lufs(L,R,sr),top=10**(-1/20),g=Math.min(10**((target-was)/20),top/pk*2); /* at most 6 dB of peaks held back: a cue with a big range keeps it */
 const f=Math.round(Math.min(.35,sec*.03)*sr),i0=Math.round(.004*sr);for(let i=0;i<n;i++){let a=g;if(i<i0)a*=i/i0;if(i>=n-f)a*=.5+.5*Math.cos(Math.PI*(i-n+f)/f);L[i]*=a;R[i]*=a}
 if(pk*g>top){const A=Math.round(.005*sr),need=new Float32Array(n+A).fill(1);for(let i=0;i<n;i++){const p=Math.max(Math.abs(L[i]),Math.abs(R[i]));if(p>top)need[i]=top/p}
  const q=[];let head=0,y=1;const back=1-Math.exp(-1/(.12*sr)),mins=new Float32Array(n);for(let i=n+A-1;i>=0;i--){while(q.length>head&&need[q[q.length-1]]>=need[i])q.pop();q.push(i);while(q[head]>i+A)head++;if(i<n)mins[i]=need[q[head]]}
  for(let i=0;i<n;i++){y=mins[i]<y?y+(mins[i]-y)*Math.min(1,5/A):y+(mins[i]-y)*back;const a=Math.min(y,need[i]);L[i]*=a;R[i]*=a}}
 const b=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr});b.copyToChannel(L,0);b.copyToChannel(R,1);return {buf:b,lufs:lufs(L,R,sr),was,peak:pk*g>top?-1:20*Math.log10(pk*g)}}
/* the cue, played by a second copy of the app. onPct(0..1). The answer has cancel() */
export function renderCue(sec,onPct){const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),song=JSON.parse(JSON.stringify(window.__songFile.get())),state=window.__p16.state();song.rate='100';
 (window.__p16rcfg||(window.__p16rcfg={}))[id]={sr:48000,sec:sec+.31,ch:2};const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;left:-10000px;top:0;width:1280px;height:900px;border:0;visibility:hidden;pointer-events:none';
 let stop=false;const done=()=>{try{f.remove()}catch(e){}delete window.__p16rcfg[id]},nap=t=>new Promise(r=>setTimeout(r,t));
 const p=new Promise((res,rej)=>{f.onload=async()=>{try{const w=f.contentWindow,t0=Date.now(),late=(s,t)=>{if(stop)throw new Error('stopped');if(Date.now()-t0>s*1000)throw new Error(t)};
    while(!(w.__p16&&w.__p16renderGo&&w.__songFile&&w.__mixer)){late(60,'the player could not start');await nap(150)}
    w.__p16.openState(state);w.__p16.init();w.__songFile.set(song);let ok=0;while(ok<3){late(180,'the instruments did not load');await nap(150);ok=w.__songFile.waits()?0:ok+1;onPct?.(0)}
    const b=await w.__p16renderGo(()=>w.__songFile.play(),.02,x=>onPct?.(x));late(3600,'');const o=new AudioBuffer({numberOfChannels:2,length:b.length,sampleRate:b.sampleRate});for(const c of [0,1])o.copyToChannel(new Float32Array(b.getChannelData(c)),c);done();res(o)}catch(e){done();rej(e)}};
  f.onerror=()=>{done();rej(new Error('the player could not start'))}});f.src=import.meta.env.BASE_URL+'?p16render='+id;document.body.append(f);p.cancel=()=>{stop=true;done()};return p}
export {wav24};

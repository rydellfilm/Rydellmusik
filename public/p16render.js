/* Pulse 16 band renderer (Dec 12, Dary's PC could not play Remix + live band without crackle).
   Only active in a hidden frame opened as /?p16render=<id> by src/bounce.js. It runs the whole app on an
   OfflineAudioContext with its own clock: every timer of the app fires on the audio's own time, so the band
   is rendered note for note as it would play live, as fast as the computer can, never with a dropout.
   Nothing here touches the real app: settings written in the frame stay in the frame's memory. */
(function(){const m=/[?&]p16render=([^&]*)/.exec(location.search);if(!m)return;
 const host=window.parent!==window?window.parent:null,cfg=(host&&host.__p16rcfg&&host.__p16rcfg[m[1]])||{};
 window.__p16isRender=true;
 /* settings: read the real ones, write only into this frame's memory */
 const SP=Storage.prototype,gi=SP.getItem,mem=new Map(),gone=new Set();
 SP.setItem=function(k,v){k=String(k);mem.set(k,String(v));gone.delete(k)};
 SP.getItem=function(k){k=String(k);return mem.has(k)?mem.get(k):gone.has(k)?null:gi.call(this,k)};
 SP.removeItem=function(k){k=String(k);mem.delete(k);gone.add(k)};SP.clear=function(){};
 try{const real=window.localStorage,px=new Proxy(real,{get(t,k){if(typeof k!=='string'||k in SP)return typeof t[k]==='function'?t[k].bind(t):t[k];return t.getItem(k)??undefined},set(t,k,v){t.setItem(k,v);return true},deleteProperty(t,k){t.removeItem(k);return true}});
  Object.defineProperty(window,'localStorage',{configurable:true,get:()=>px})}catch(e){}
 /* no sound out of this frame, no prompts */
 window.alert=window.confirm=()=>true;window.prompt=()=>null;
 /* the audio context: an offline one, as long as the parent asked for */
 const OC=window.OfflineAudioContext,sr=cfg.sr||48000,len=Math.max(sr,Math.ceil((cfg.sec||10)*sr)),ch=cfg.ch||2;let oc=null;
 function make(){if(oc)return oc;oc=new OC({numberOfChannels:ch,length:len,sampleRate:sr});oc.__resume=OC.prototype.resume.bind(oc);oc.__suspend=OC.prototype.suspend.bind(oc);
  oc.resume=()=>Promise.resolve();oc.suspend=()=>Promise.resolve();oc.close=()=>Promise.resolve();
  try{Object.defineProperty(oc,'baseLatency',{value:0});Object.defineProperty(oc,'outputLatency',{value:0})}catch(e){}
  oc.createMediaStreamDestination=()=>{const g=oc.createGain();g.stream=new MediaStream();return g};
  oc.createMediaStreamSource=()=>oc.createGain();oc.createMediaElementSource=()=>oc.createGain();return oc}
 window.AudioContext=window.webkitAudioContext=function(){return make()};window.AudioContext.prototype=OC.prototype;
 /* the clock: real until rendering starts, then the audio's own time */
 const R={st:setTimeout.bind(window),si:setInterval.bind(window),ct:clearTimeout.bind(window),ci:clearInterval.bind(window),raf:requestAnimationFrame.bind(window),caf:cancelAnimationFrame.bind(window),pn:performance.now.bind(performance)};
 let V=null,nid=1e7;const Q=new Map();
 window.setTimeout=(f,ms,...a)=>{if(!V)return R.st(f,ms,...a);const id=++nid;Q.set(id,{t:V.now+Math.max(0,+ms||0),f,a});return id};
 window.setInterval=(f,ms,...a)=>{if(!V)return R.si(f,ms,...a);const id=++nid;Q.set(id,{t:V.now+Math.max(4,+ms||0),f,a,iv:Math.max(4,+ms||0)});return id};
 window.clearTimeout=id=>{Q.delete(id);R.ct(id)};window.clearInterval=id=>{Q.delete(id);R.ci(id)};
 window.requestAnimationFrame=f=>{if(!V)return R.raf(f);const id=++nid;Q.set(id,{t:V.now+16,f:()=>f(V.now),a:[]});return id};
 window.cancelAnimationFrame=id=>{Q.delete(id);R.caf(id)};
 performance.now=()=>V?V.now:R.pn();
 function runDue(){for(let guard=0;guard<10000;guard++){let best=null,bid=0;for(const [id,x] of Q)if(x.t<=V.now&&(!best||x.t<best.t)){best=x;bid=id}if(!best)return;
   if(best.iv)best.t+=best.iv;else Q.delete(bid);try{typeof best.f==='function'?best.f(...best.a):0}catch(e){console.error(e)}}}
 /* render: start the app's band in the frame, step its clock with the audio, hand back the result */
 window.__p16renderGo=async function(go,step=.02,onPct){const c=make(),T=len/sr;V={now:R.pn(),t:0};const t0=V.now;
  await go();runDue();
  let t=step;const next=()=>{if(t>=T)return;const at=t;c.__suspend(at).then(()=>{V.now=t0+at*1000;V.t=at;runDue();if(onPct&&Math.floor(at)!==Math.floor(at-step))onPct(at/T);t+=step;next();c.__resume()})};next();
  const buf=await c.startRendering();V=null;return buf};
})();

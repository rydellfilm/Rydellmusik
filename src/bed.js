// The recording's own tracks, kept in the song (Dary, Dec 27: "missar massor me synthljud från början"). What the band cannot play well (synths, strings,
// an organ, a lead guitar) sounds as it does in the recording, split out of it (tools/stems/mega_sep.py), next to the band and the singing.
// All tracks lie in one sound with two channels per track, so they can never drift apart, and each has its own volume and channel in the mixer.
// At the song's own tempo they play untouched; at another they follow it and keep their pitch (Signalsmith Stretch, as for the vocals).
// H: {ctx(), out(), clock() -> {playing,t0,rate}, say(text), changed()}
export function createBed(H){
 let T=[],buf=null,src=null,st=null,split=null,my=0;const F=.012;
 const amp=t=>t.on===false?0:(t.vol/100)**1.6*(t.norm||1);
 const levels=()=>T.forEach(t=>t.gain?.gain.setTargetAtTime(amp(t),H.ctx().currentTime,.01));
 function nodes(){if(split)return;const ac=H.ctx();split=T.map(()=>ac.createGain());T.forEach((t,i)=>{t.gain=ac.createGain();t.gain.gain.value=amp(t);t.gain.connect(H.out());split[i].connect(t.gain)})}
 /* one sound with all channels -> every track's own node */
 function fan(node){const ac=H.ctx(),s=ac.createChannelSplitter(2*T.length),M=[];node.connect(s);T.forEach((t,i)=>{const m=ac.createChannelMerger(2);s.connect(m,2*i,0);s.connect(m,2*i+1,1);m.connect(split[i]);M.push(m)});return ()=>{try{node.disconnect(s)}catch(e){}s.disconnect();M.forEach(m=>m.disconnect())}}
 const plain=()=>Math.abs(H.clock().rate-1)<=1e-4;
 function stretch(){if(st?.buf===buf)return st;const me=st={buf,node:null,failed:false};(async()=>{try{const S=(await import('./vendor/signalsmith-stretch.mjs')).default,ac=H.ctx(),n=await S(ac,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2*T.length]});await n.configure({blockMs:100,intervalMs:25});if(st!==me)return;
    const x=[...Array(buf.numberOfChannels)].map((_,c)=>buf.getChannelData(c).slice());await n.addBuffers(x,x.map(d=>d.buffer));if(st!==me)return;me.node=n;const c=H.clock();if(c.playing&&!plain()){const w=ac.currentTime+.12;start((w-c.t0)*c.rate,w)}}
   catch(e){console.warn('Original tracks, tempo',e);me.failed=true}})();return me}
 function drop(){const v=st;st=null;if(v?.node){try{v.node.dropBuffers();v.node.disconnect()}catch(e){}}}
 function stop(at){const s=src;src=null;s?.end(at)}
 /* from song time sec, heard at the audio clock's w. With w given they take over from what plays now, with a short crossfade */
 function start(sec,w){const go=w!=null;stop(go?w:undefined);const c=H.clock();if(!buf||!c.playing||sec>=buf.duration)return;const same=plain(),s=same?null:stretch();if(s&&!s.node&&!s.failed)return; /* it starts itself when it is ready, a moment later */
  nodes();const ac=H.ctx(),g=ac.createGain();g.channelCount=2*T.length;g.channelCountMode='explicit';g.channelInterpretation='discrete';const W=(go?w:c.t0+sec/c.rate)+Math.max(0,-sec)/c.rate,from=Math.max(ac.currentTime,go?w-.006:s?.node?W:0);if(go||s?.node){g.gain.setValueAtTime(0,ac.currentTime);g.gain.setValueAtTime(0,from);g.gain.linearRampToValueAtTime(1,from+F)}
  const undo=fan(g),off=t=>{const x=ac.currentTime;if(t>x){const a=Math.max(x,t-.006);g.gain.setValueAtTime(1,a);g.gain.linearRampToValueAtTime(0,a+F)}else{g.gain.cancelScheduledValues(x);g.gain.value=0}},later=(f,t)=>setTimeout(f,t?Math.max(0,(t-ac.currentTime)*1000)+40:0);
  if(s?.node){const n=s.node;n.connect(g);if(!go)n.configure({});n.schedule({active:true,input:Math.max(0,sec),output:W,rate:c.rate});
   src={stretch:true,move:()=>{const k=H.clock(),t=Math.max(ac.currentTime+.09,W);n.schedule({active:true,input:Math.max(0,(t-k.t0)*k.rate),output:t,rate:k.rate})},end:t=>{off(t||0);later(()=>{try{n.disconnect(g)}catch(e){}undo();if(!src?.stretch)n.schedule({active:false})},t)}};return}
  const b=ac.createBufferSource();b.buffer=buf;b.playbackRate.value=c.rate;b.connect(g);const late=Math.max(0,ac.currentTime-W);b.start(W+late,Math.max(0,sec)+late*c.rate);src={end:t=>{off(t||0);try{b.stop(t?t+.01:0)}catch(e){}later(()=>{b.disconnect();undo()},t)}}}
 const goOn=(p,w)=>{if(!buf||p<0)return;if(src?.stretch&&!plain())src.move();else if(!plain()&&!st?.node&&!st?.failed)stretch();else start(p,w)};
 function clear(){my++;stop();drop();T.forEach(t=>t.gain?.disconnect());split=null;T=[];buf=null}
 const bytes=d=>{const a=atob(d),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return u.buffer};
 /* list: [{k,name,type,data (base64, as saved) | file (ArrayBuffer),vol,on,norm}] */
 async function set(list){clear();const id=my,ac=H.ctx();if(!list?.length)return true;const D=[];
  for(const t of list){const b=await ac.decodeAudioData(t.file?t.file.slice(0):bytes(t.data));if(id!==my)return false;D.push(b)}
  const n=Math.max(...D.map(b=>b.length)),x=new AudioBuffer({numberOfChannels:2*D.length,length:n,sampleRate:ac.sampleRate});D.forEach((b,i)=>{for(const c of [0,1])x.copyToChannel(b.getChannelData(Math.min(c,b.numberOfChannels-1)),2*i+c)});
  T=list.map(({file,...t})=>({vol:100,on:true,norm:1,...t,file}));buf=x;nodes();return true}
 const b64=a=>{const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
 return {set,clear,start,stop,goOn,levels,has:()=>!!buf,tracks:()=>T,playing:()=>!!src,stretched:()=>!!src?.stretch,len:()=>buf?.duration||0,
  vol:(k,v)=>{const t=T.find(x=>x.k===k);if(t){t.vol=v;levels()}},on:(k,v)=>{const t=T.find(x=>x.k===k);if(t){t.on=v;levels()}},
  node:k=>{const t=T.find(x=>x.k===k);if(t)nodes();return t?.gain},
  saved:()=>T.length?T.map(t=>({k:t.k,name:t.name,type:t.type,vol:t.vol,on:t.on,norm:t.norm,data:t.data||(t.data=b64(t.file))})):null}}

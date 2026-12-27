// The recording's own tracks, kept in the song (Dary, Dec 27: "missar massor me synthljud från början"). What the band cannot play well (synths, strings,
// an organ, a lead guitar) sounds as it does in the recording, split out of it (tools/stems/mega_sep.py), next to the band and the singing.
// They all start on the same sample, so they cannot drift apart, and each has its own volume and channel in the mixer.
// At the song's own tempo they play untouched; at another they follow it and keep their pitch (Signalsmith Stretch, as for the vocals).
// Memory: a minute of a stereo track takes 23 MB, so a track that is the same on both sides is kept as one channel, and when a song has so many tracks that they pass
// BUDGET the weakest ones share a channel in the mixer (their files stay apart in the song).
// H: {ctx(), out(), clock() -> {playing,t0,rate}, say(text), changed()}
/* left and right the same (less than 1/250 of the sound differs): one channel is enough */
export const slim=(b,ac)=>{if(b.numberOfChannels<2)return b;const l=b.getChannelData(0),r=b.getChannelData(1);let d=0,m=0;for(let i=0;i<l.length;i+=7){const x=l[i]-r[i],y=l[i]+r[i];d+=x*x;m+=y*y}if(d>m*.004)return b;const o=ac.createBuffer(1,b.length,b.sampleRate),x=o.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(l[i]+r[i])/2;return o};
const BUDGET=400e6;
export function createBed(H){
 let T=[],L=[],dur=0,src=null,st=null,split=null,my=0;const F=.012; /* T: what is heard, one buffer each. L: the files in the song */
 const amp=t=>t.on===false?0:(t.vol/100)**1.6*(t.norm||1);
 const levels=()=>T.forEach(t=>t.gain?.gain.setTargetAtTime(amp(t),H.ctx().currentTime,.01));
 function nodes(){if(split)return;const ac=H.ctx();split=T.map(()=>ac.createGain());T.forEach((t,i)=>{t.gain=ac.createGain();t.gain.gain.value=amp(t);t.gain.connect(H.out());t.gate=ac.createGain();split[i].connect(t.gate);t.gate.connect(t.gain)}) /* gate: its blocks on the Timeline (song.js) */}
 /* the stretcher has all the tracks' channels in one node: from there to every track's own */
 const chans=()=>T.reduce((a,t)=>a+t.buf.numberOfChannels,0);
 function fan(node){const ac=H.ctx(),s=ac.createChannelSplitter(chans()),M=[];node.connect(s);let c=0;T.forEach((t,i)=>{const m=ac.createChannelMerger(2),k=t.buf.numberOfChannels;s.connect(m,c,0);s.connect(m,c+k-1,1);c+=k;m.connect(split[i]);M.push(m)});return ()=>{try{node.disconnect(s)}catch(e){}s.disconnect();M.forEach(m=>m.disconnect())}}
 const plain=()=>Math.abs(H.clock().rate-1)<=1e-4;
 function stretch(){if(st?.of===T)return st;const me=st={of:T,node:null,failed:false};(async()=>{try{const S=(await import('./vendor/signalsmith-stretch.mjs')).default,ac=H.ctx(),n=await S(ac,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[chans()]});await n.configure({blockMs:100,intervalMs:25});if(st!==me)return;
    const x=T.flatMap(t=>[...Array(t.buf.numberOfChannels)].map((_,c)=>t.buf.getChannelData(c).slice()));await n.addBuffers(x,x.map(d=>d.buffer));if(st!==me)return;me.node=n;const c=H.clock();if(c.playing&&!plain()){const w=ac.currentTime+.12;start((w-c.t0)*c.rate,w)}}
   catch(e){console.warn('Original tracks, tempo',e);me.failed=true}})();return me}
 function drop(){const v=st;st=null;if(v?.node){try{v.node.dropBuffers();v.node.disconnect()}catch(e){}}}
 function stop(at){const s=src;src=null;s?.end(at)}
 /* from song time sec, heard at the audio clock's w. With w given they take over from what plays now, with a short crossfade */
 function start(sec,w){const go=w!=null;stop(go?w:undefined);const c=H.clock();if(!T.length||!c.playing||sec>=dur)return;const same=plain(),s=same?null:stretch();if(s&&!s.node&&!s.failed)return; /* it starts itself when it is ready, a moment later */
  nodes();const ac=H.ctx(),W=(go?w:c.t0+sec/c.rate)+Math.max(0,-sec)/c.rate,from=Math.max(ac.currentTime,go?w-.006:s?.node?W:0),G=[];
  const gate=n=>{const g=ac.createGain();if(n){g.channelCount=n;g.channelCountMode='explicit';g.channelInterpretation='discrete'}if(go||s?.node){g.gain.setValueAtTime(0,ac.currentTime);g.gain.setValueAtTime(0,from);g.gain.linearRampToValueAtTime(1,from+F)}G.push(g);return g};
  const off=t=>{const x=ac.currentTime;for(const g of G)if(t>x){const a=Math.max(x,t-.006);g.gain.setValueAtTime(1,a);g.gain.linearRampToValueAtTime(0,a+F)}else{g.gain.cancelScheduledValues(x);g.gain.value=0}},later=(f,t)=>setTimeout(f,t?Math.max(0,(t-ac.currentTime)*1000)+40:0);
  if(s?.node){const n=s.node,g=gate(chans()),undo=fan(g);n.connect(g);if(!go)n.configure({});n.schedule({active:true,input:Math.max(0,sec),output:W,rate:c.rate});
   src={stretch:true,move:()=>{const k=H.clock(),t=Math.max(ac.currentTime+.09,W);n.schedule({active:true,input:Math.max(0,(t-k.t0)*k.rate),output:t,rate:k.rate})},end:t=>{off(t||0);later(()=>{try{n.disconnect(g)}catch(e){}undo();if(!src?.stretch)n.schedule({active:false})},t)}};return}
  const late=Math.max(0,ac.currentTime-W),B=T.map((t,i)=>{const b=ac.createBufferSource(),g=gate();b.buffer=t.buf;b.playbackRate.value=c.rate;b.connect(g);g.connect(split[i]);return b});for(const b of B)b.start(W+late,Math.max(0,sec)+late*c.rate);
  src={end:t=>{off(t||0);for(const b of B)try{b.stop(t?t+.01:0)}catch(e){}later(()=>{B.forEach(b=>b.disconnect());G.forEach(g=>g.disconnect())},t)}}}
 const goOn=(p,w)=>{if(!T.length||p<0)return;if(src?.stretch&&!plain())src.move();else if(!plain()&&!st?.node&&!st?.failed)stretch();else start(p,w)};
 function clear(){my++;stop();drop();T.forEach(t=>{t.gain?.disconnect();t.gate?.disconnect()});split?.forEach(n=>n.disconnect());split=null;T=[];L=[];dur=0}
 const bytes=d=>{const a=atob(d),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return u.buffer};
 const size=b=>b.length*b.numberOfChannels*4,power=b=>{const d=b.getChannelData(0);let s=0;for(let i=0;i<d.length;i+=97)s+=d[i]*d[i];return s/(d.length/97)};
 /* list: [{k,name,type,data (base64, as saved) | file (ArrayBuffer),vol,on,norm}] */
 async function set(list){clear();const id=my,ac=H.ctx();if(!list?.length)return true;const N=[];
  for(const t of list){const b=slim(await ac.decodeAudioData(t.file?t.file.slice(0):bytes(t.data)),ac);if(id!==my)return false;N.push({...t,vol:t.vol??100,on:t.on!==false,norm:t.norm||1,buf:b,all:[t.k],pw:0})}
  L=list.map(t=>({...t}));let sum=N.reduce((a,t)=>a+size(t.buf),0);if(sum>BUDGET)N.forEach(t=>t.pw=power(t.buf));
  while(sum>BUDGET&&N.length>2){const [a,b]=[...N].sort((x,y)=>x.pw-y.pw);if(a.vol!==b.vol||a.on!==b.on||a.norm!==b.norm)break;const big=b.buf.numberOfChannels>=a.buf.numberOfChannels?b:a,sm=big===b?a:b;sum-=size(sm.buf);for(let c=0;c<big.buf.numberOfChannels;c++){const x=big.buf.getChannelData(c),y=sm.buf.getChannelData(Math.min(c,sm.buf.numberOfChannels-1));for(let i=0;i<Math.min(x.length,y.length);i++)x[i]+=y[i]}big.name=[b.name,a.name].join(', ');big.all=[...b.all,...a.all];big.pw=a.pw+b.pw;N.splice(N.indexOf(sm),1)}
  dur=Math.max(...N.map(t=>t.buf.duration));T=N.map(({data,file,...t})=>t);nodes();return true}
 const b64=a=>{const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
 const find=k=>T.find(t=>t.all.includes(k));
 return {set,clear,/* not ready to start: the tempo's stretcher is still being made (asked for here if nobody has) */waits:()=>T.length>0&&!plain()&&(!stretch().node&&!st.failed),start,stop,goOn,levels,has:()=>!!T.length,tracks:()=>T,playing:()=>!!src,stretched:()=>!!src?.stretch,len:()=>dur,bytes:()=>T.reduce((a,t)=>a+size(t.buf),0),
  vol:(k,v)=>{const t=find(k);if(t){t.vol=v;levels()}},on:(k,v)=>{const t=find(k);if(t){t.on=v;levels()}},
  node:k=>{const t=find(k);if(t)nodes();return t?.gain},
  saved:()=>L.length?L.map(t=>{const h=find(t.k);return {k:t.k,name:h.all.length>1?t.name:h.name,type:t.type,vol:h.vol,on:h.on,norm:t.norm||1,data:t.data||(t.data=b64(t.file))}}):null}}

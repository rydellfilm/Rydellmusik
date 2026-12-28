// Cast to TV or speaker (Dary, Dec 28: "laggar jättemycket vid casting till chrome cast", "hackar", "bara ljudcasting").
// Chrome's own Cast sends the page live with less than half a second in reserve, so every hesitation in the Wi-Fi or the computer is heard.
// "Cast the sound only" sends the app's finished sound as an MP3 stream instead (tools/cast/cast-plugin.js), which the Chromecast plays with
// about five seconds in reserve. The price is that everything is heard that much later. Chrome's own Cast is still there, described in the same window.
const SDK='https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1',KBPS=320;
/* hands the sound over in pieces of 2048 samples, straight to the worker that packs it */
const PROC=`registerProcessor('p16-cast',class extends AudioWorkletProcessor{constructor(){super();this.n=0;this.a=[new Float32Array(2048),new Float32Array(2048)];this.port.onmessage=e=>{if(e.data.port)this.to=e.data.port;else{this.to&&this.to.postMessage('end');this.done=true}}}
process(I){if(this.done)return false;const x=I[0],q=128;for(let c=0;c<2;c++){const s=x[c]||x[0];if(s)this.a[c].set(s,this.n);else this.a[c].fill(0,this.n,this.n+q)}this.n+=q;if(this.n===2048){this.n=0;if(this.to)this.to.postMessage(this.a,[this.a[0].buffer,this.a[1].buffer]);this.a=[new Float32Array(2048),new Float32Array(2048)]}return true}});`;
let F=null,state='off';                     /* F: the running stream; state: off, busy, on */
export const casting=()=>!!F;               /* the engine must not go to sleep: silence is part of the stream */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const post=(u,o)=>fetch('/p16-cast/'+u,{method:'POST',headers:{'x-pulse16':'1','content-type':'application/json'},body:JSON.stringify(o||{})});

export function initCast(api){
 let box=null,sdk=null,sess=null,tries=0,note='',mods=null;const q=s=>box.querySelector(s);
 const say=(t,s=state)=>{note=t;state=s;if(!box)return;q('.csmsg').textContent=t;const b=q('.csgo');b.textContent=s==='off'?'Cast the sound only':'Stop casting';b.setAttribute('aria-pressed',s==='on')};

 /* Google's own script for finding and driving the Chromecast: fetched the first time the window is opened */
 const load=()=>sdk||=new Promise((ok,no)=>{const bad=()=>{sdk=null;no(new Error('sdk'))};window.__onGCastApiAvailable=v=>{if(!v)return bad();try{const c=cast.framework.CastContext.getInstance();
   c.setOptions({receiverApplicationId:chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,autoJoinPolicy:chrome.cast.AutoJoinPolicy.PAGE_SCOPED,resumeSavedSession:false});
   c.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED,e=>{if(e.sessionState===cast.framework.SessionState.SESSION_ENDED&&F)stop('Casting has ended. The sound is back on this computer.')});ok(c)}catch(e){bad()}};
  const s=document.createElement('script');s.src=SDK;s.onerror=()=>{s.remove();bad()};document.head.append(s);setTimeout(bad,12000)});

 async function feed(){const r=await post('start',{rate:KBPS*125});if(!r.ok)throw new Error('server');const o=await r.json();if(!o.urls?.length)throw new Error('network');
  const ac=api.ctx(),m=api.master();if(!mods){const u=URL.createObjectURL(new Blob([PROC],{type:'text/javascript'}));mods=ac.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u))}await mods;
  const w=new Worker(new URL('./cast-worker.js',import.meta.url),{type:'module'}),n=new AudioWorkletNode(ac,'p16-cast',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit'}),ch=new MessageChannel();
  F={w,n,ac,m,o,st:{}};w.onmessage=e=>{if(!F||F.w!==w)return;F.st=e.data;if(e.data.lost)stop('Casting stopped: Pulse 16 was restarted. Press Cast the sound only to start again.')};w.onerror=()=>{if(F?.w===w)stop('Casting stopped: the sound could not be packed.')};
  w.postMessage({port:ch.port2,rate:ac.sampleRate},[ch.port2]);n.port.postMessage({port:ch.port1},[ch.port1]);m.connect(n);n.connect(ac.destination);
  try{m.disconnect(ac.destination)}catch(e){} /* silent here while casting: the TV is seconds later, both at once would be an echo */
  return F}

 function stop(t){const f=F;F=null;if(f){f.m.connect(f.ac.destination);try{f.m.disconnect(f.n)}catch(e){}f.n.port.postMessage('end');f.n.disconnect();setTimeout(()=>f.w.terminate(),500);post('stop').catch(()=>{})}
  const s=sess;sess=null;try{s?.endSession(true)}catch(e){}say(t||'Casting is off. The sound is back on this computer.','off')}

 const media=url=>{const M=chrome.cast.media,i=new M.MediaInfo(url,'audio/mpeg');i.streamType=M.StreamType.LIVE;i.metadata=new M.GenericMediaMetadata();i.metadata.title='Pulse 16';const r=new M.LoadRequest(i);r.autoplay=true;return r};
 async function play(f){ /* the computer can have several network addresses: the first one the Chromecast can reach is used */
  for(const u of f.url?[f.url]:f.o.urls){if(F!==f)return false;const n=f.st.asked||0;let no=false;const p=sess.loadMedia(media(u)).then(e=>!e,()=>false);p.then(v=>{no=!v});
   for(let i=0;i<50&&F===f;i++){if((f.st.asked||0)>n&&await Promise.race([p,wait(200)])===true){f.url=u;watch(f);return true}if(no)break;await wait(200)}}
  return false}
 /* the Chromecast gave up (a longer break in the network): start it again by itself, a few times */
 function watch(f){const m=sess?.getMediaSession?.();if(!m)return;let done=false;m.addUpdateListener(()=>{if(done||F!==f||m.playerState!=='IDLE'||!/^(ERROR|FINISHED)$/.test(m.idleReason||''))return;done=true;
   if(++tries>5)return stop('The Chromecast lost the sound several times, so casting was stopped. Is it far from the Wi-Fi router?');say('The Chromecast lost the sound. Starting it again…');setTimeout(()=>{if(tries)tries--},120000);
   setTimeout(async()=>{if(F!==f)return;if(await play(f))on();else if(F===f)stop('The Chromecast could not get the sound back.')},1000)})}
 const on=()=>say(`Casting to ${sess?.getCastDevice?.()?.friendlyName||'the Chromecast'}. What you do is heard there about ${Math.round(F.o.reserve)} to ${Math.round(F.o.reserve)+2} seconds later. This computer is silent meanwhile.`,'on');

 async function go(){if(state!=='off')return stop();say('Choose your TV or speaker in the box Chrome opens…','busy');let c;
  try{c=await load()}catch(e){return say('Google\'s Cast could not be loaded. It needs Chrome and an internet connection.','off')}
  try{const e=await c.requestSession();if(e)throw e}catch(e){return say(/cancel/i.test(String(e?.code||e))?'':/receiver_unavailable/i.test(String(e?.code||e))?'No Chromecast was found. Is it on, and on the same Wi-Fi as this computer?':'Chrome could not connect to the Chromecast. Stop other casting first and try again.','off')}
  sess=c.getCurrentSession();if(state!=='busy')return stop();
  try{const f=await feed();say('Connected. Filling up the reserve, a few seconds…');for(let i=0;i<60&&F===f&&!f.st.ready;i++)await wait(250);if(F!==f)return;
   if(!f.st.ready)return stop('The sound engine did not start. Press Play once and try again.');if(await play(f)){if(F===f)on()}
   else if(F===f)stop(f.st.asked?'The Chromecast could not play the sound.':'The Chromecast could not reach this computer. If Windows asks about Node.js and the firewall, choose Allow for private networks, then try again. Both must be on the same Wi-Fi.')}
  catch(e){console.warn('cast',e);stop(e.message==='network'?'This computer is not on a network.':'This only works in Pulse 16 on your own computer, started with its shortcut.')}}

 function open(){if(!box){box=document.createElement('div');box.id='castHelp';box.className='mbhelp';box.setAttribute('role','dialog');box.setAttribute('aria-label','Cast to TV or speaker');
   box.innerHTML='<b>Cast to TV or speaker</b><p>Steady sound for listening: the Chromecast keeps about five seconds in reserve, so short breaks in the Wi-Fi are not heard. Everything is heard that much later, so play along on the computer\'s own sound instead. Takes played with their own small player in Record audio stay on this computer.</p><p><button type="button" class="btn csgo">Cast the sound only</button></p><p class="csmsg" role="status"></p><p class="mbdim"><b>With picture:</b> click the ⋮ menu at the top right of Chrome, or right-click an empty spot on the page, and choose <b>Cast…</b>. Pick your TV or speaker and, under <b>Sources</b>, <b>Cast tab</b>. It is about a second late, but the sound can stutter.</p><button type="button" class="btn csok">Close</button>';
   document.body.append(box);q('.csgo').addEventListener('click',go);q('.csok').addEventListener('click',()=>{box.hidden=true});box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();box.hidden=true}})}
  box.hidden=false;say(note);q('.csgo').focus();load().catch(()=>{})}
 addEventListener('pagehide',()=>{if(F){try{sess?.endSession(true)}catch(e){}fetch('/p16-cast/stop',{method:'POST',keepalive:true,headers:{'x-pulse16':'1'}}).catch(()=>{})}});
 window.__cast={open,on:()=>state==='on',stop};
}

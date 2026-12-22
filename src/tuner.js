/* Guitar tuner (Dary, Dec 22: "skulle vilja ha en liten gitarrstämmare"). A small floating window from the Tuner button in the top panel.
   It listens to the microphone or the guitar input only while the window is open, in an audio context of its own without any output:
   nothing is played, recorded or sent through the app's mix, and a closed tuner costs nothing. */
import {mkWin} from './polish.js';
import {pitch,target,midi,noteName,NAMES,TUNINGS} from './pitch.js';
const KEY='pulse16tuner',OK=4; /* within 4 cents counts as in tune */
export function initTuner(api){
 const $=id=>document.getElementById(id);let o={tun:'std',dev:''};try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(TUNINGS.some(t=>t[0]===s.tun))o.tun=s.tun;o.dev=s.dev||''}catch(e){}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
 const btn=document.createElement('button');btn.className='btn drtop';btn.type='button';btn.id='tunerBtn';btn.textContent='Tuner';btn.setAttribute('aria-pressed','false');btn.title='Guitar tuner: play one string at a time and see if it is too low or too high';
 {const a=$('setlistBtn')||$('openSongBtn');if(a)a.after(btn);else($('mixBtn')?.parentElement||document.querySelector('.top'))?.append(btn)}
 const st=document.createElement('style');st.textContent=`#tunWin{min-width:300px;min-height:0;resize:none}#tunWin .fxw-tabs{min-width:0}#tunWin .fxw-hint{display:none}
.tun{display:flex;flex-direction:column;gap:10px;font-size:13px}.tun-n{text-align:center;font-size:56px;font-weight:700;line-height:1;height:58px;color:#e9ecef}.tun-n small{font-size:20px;font-weight:500;color:#aeb5bd;margin-left:2px}
.tun-m{position:relative;height:44px;border-radius:8px;background:#101215;border:1px solid #33373e;overflow:hidden}.tun-m i{position:absolute;bottom:0;width:1px;height:10px;background:#59616a}.tun-m i.c{height:100%;width:22px;margin-left:-11px;background:rgba(63,185,80,.22)}
.tun-m span{position:absolute;top:4px;font-size:11px;color:#aeb5bd}.tun-nd{position:absolute;left:0;top:0;width:100%;height:100%;transform:translateX(0);transition:transform .09s linear;will-change:transform}.tun-nd::after{content:'';position:absolute;left:50%;top:4px;bottom:4px;width:4px;margin-left:-2px;border-radius:2px;background:#ffb020}
.tun-t{text-align:center;font-size:15px;font-weight:600;min-height:20px;color:#ffcf8a}.tun.ok .tun-n,.tun.ok .tun-t{color:#5fe07a}.tun.ok .tun-nd::after{background:#5fe07a}.tun.idle .tun-n{color:#6d757e}.tun.idle .tun-nd{opacity:.25}.tun.idle .tun-t{color:#aeb5bd;font-weight:500}
.tun-s{display:flex;gap:5px}.tun-s .btn{flex:1;min-width:0;padding:4px 0;text-align:center}.tun-s .btn.near{outline:2px solid #ffb020;outline-offset:-2px}.tun.ok .tun-s .btn.near{outline-color:#5fe07a}
.tun label{display:grid;grid-template-columns:52px 1fr;align-items:center;gap:8px;color:#cfd4da}.tun select{min-width:0;width:100%}.tun-l{height:4px;border-radius:2px;background:#101215;overflow:hidden}.tun-l b{display:block;height:100%;background:#3fb950;transform-origin:0 50%;transform:scaleX(0)}
.tun-msg{margin:0;font-size:12px;line-height:1.4;color:#ffcf8a}.tun-msg:empty{display:none}`;document.head.append(st);
 let X=null,run=0,ctx=null,stream=null,an=null,timer=0,lock=-1,buf=null,hist=[],seen=0,heard=0,sig='';
 const notes=()=>TUNINGS.find(t=>t[0]===o.tun)[2];
 function build(){
  X=mkWin({id:'tunWin',title:'Tuner',ls:'pulse16tunwin',w0:330,dx:40,dy:260,parts:false,hint:''});
  X.body.innerHTML=`<div class="tun idle" id="tunBox"><div class="tun-n" id="tunNote">–</div>
 <div class="tun-m" aria-hidden="true"><i class="c" style="left:50%"></i>${[-50,-40,-30,-20,-10,10,20,30,40,50].map(c=>`<i style="left:${50+c*.9}%"></i>`).join('')}<span style="left:8px">low</span><span style="right:8px">high</span><div class="tun-nd" id="tunNd"></div></div>
 <div class="tun-t" id="tunTxt">Play one string</div><div class="tun-s" id="tunStr" role="group" aria-label="Strings"></div>
 <label>Tuning<select id="tunSel">${TUNINGS.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label>
 <label>Input<select id="tunDev"><option value="">Default input</option></select></label><div class="tun-l" title="How strong the sound from the input is"><b id="tunLvl"></b></div>
 <p class="tun-msg" id="tunMsg" role="status"></p><button type="button" class="btn" id="tunTry" hidden>Try again</button></div>`;
  $('tunSel').value=o.tun;strings();
  $('tunSel').addEventListener('change',e=>{o.tun=e.target.value;keep();lock=-1;strings();idle();e.target.blur()});
  $('tunDev').addEventListener('change',e=>{o.dev=e.target.value;keep();e.target.blur();listen()});
  $('tunTry').addEventListener('click',()=>listen());
  $('tunStr').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;lock=lock===+b.dataset.i?-1:+b.dataset.i;strings();idle()});
  X.W.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)}); /* Space keeps playing / stopping the band after a click */
  navigator.mediaDevices?.addEventListener?.('devicechange',()=>{if(!X.W.hidden)devices()})}
 function strings(){const N=notes(),s=$('tunStr');s.hidden=!N.length;s.innerHTML=N.map((m,i)=>`<button type="button" class="btn${lock===i?' on':''}" data-i="${i}" aria-pressed="${lock===i}" title="String ${N.length-i} (${noteName(m)}). Click to listen for this string only, click again to find the string by itself">${NAMES[m%12]}</button>`).join('')}
 const text=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t},say=t=>text('tunMsg',t);
 function idle(){hist=[];sig='';const b=$('tunBox');b.classList.add('idle');b.classList.remove('ok');$('tunNd').style.transform='translateX(0)';$('tunStr').querySelectorAll('.near').forEach(x=>x.classList.remove('near'));
  if(lock>=0){const m=notes()[lock];$('tunNote').innerHTML=`${NAMES[m%12]}<small>${Math.floor(m/12)-1}</small>`;text('tunTxt',`Play string ${notes().length-lock}`)}else{text('tunNote','–');text('tunTxt','Play one string')}}
 function show(f){
  const N=notes(),r=target(f,N,lock),c=Math.round(r.cents),ok=Math.abs(c)<=OK,s=r.t+'|'+c;if(s===sig)return;sig=s;
  const b=$('tunBox');b.classList.remove('idle');b.classList.toggle('ok',ok);$('tunNote').innerHTML=`${NAMES[r.t%12]}<small>${Math.floor(r.t/12)-1}</small>`;
  $('tunNd').style.transform=`translateX(${Math.max(-48,Math.min(48,c*.9))}%)`;
  const far=Math.abs(c)>60?` (now ${noteName(Math.round(midi(f)))})`:'';text('tunTxt',ok?'In tune':c<0?`${-c} cents low: tighten${far}`:`${c} cents high: loosen${far}`);
  $('tunStr').querySelectorAll('[data-i]').forEach(x=>x.classList.toggle('near',+x.dataset.i===r.i))}
 function tick(){
  if(!an||document.hidden)return;an.getFloatTimeDomainData(buf);const now=performance.now(),p=pitch(buf,ctx.sampleRate,o.tun==='bass'||o.tun==='any'?28:50);
  $('tunLvl').style.transform=`scaleX(${Math.max(0,Math.min(1,(20*Math.log10(p.rms+1e-6)+70)/60)).toFixed(2)})`;if(p.rms>1e-3)heard=now;
  if(p.f){if(hist.length&&Math.abs(midi(p.f)-midi(hist.at(-1)))>.7)hist=[];hist.push(p.f);if(hist.length>5)hist.shift();seen=now;
   if(hist.length>=3)show([...hist].sort((a,b)=>a-b)[hist.length>>1])} /* the middle one of the last readings: steady, and one stray reading never shows */
  else if(sig&&now-seen>2500)idle();
  say(api.playing()?'The band is playing. Stop it so the tuner hears only your guitar.':now-heard>6000?'No sound from this input. Pick the one your guitar or microphone is on under Input.':'')}
 async function devices(){let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications')}catch(e){}
  const s=$('tunDev');s.replaceChildren(new Option('Default input',''),...ds.map((d,i)=>new Option(d.label||`Input ${i+1}`,d.deviceId)));s.value=ds.some(d=>d.deviceId===o.dev)?o.dev:''}
 function off(){run++;clearInterval(timer);timer=0;stream?.getTracks().forEach(t=>t.stop());stream=an=null;ctx?.close().catch(()=>{});ctx=null}
 async function listen(){
  off();const me=run;idle();$('tunTry').hidden=true;say('Allow the microphone if the browser asks.');
  const get=dev=>navigator.mediaDevices.getUserMedia({audio:{deviceId:dev?{exact:dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  let s;try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('this browser cannot open an input');
   try{s=await get(o.dev)}catch(e){if(!o.dev||!/Overconstrained|NotFound/.test(e.name))throw e;s=await get('')}} /* the saved input is unplugged: use the default one */
  catch(e){if(me!==run)return;$('tunTry').hidden=false;say(e.name==='NotAllowedError'?'The browser blocks the microphone. Click the icon left of the address, set Microphone to Allow, then press Try again.':e.name==='NotFoundError'?'No microphone or guitar input was found. Plug one in, then press Try again.':e.name==='NotReadableError'?'The input is used by another program. Close that program or pick another input.':'The input could not be opened: '+(e.message||e));devices();return}
  if(me!==run){s.getTracks().forEach(t=>t.stop());return} /* closed, or another input picked, while the browser was asking */
  stream=s;s.getAudioTracks()[0].addEventListener('ended',()=>{if(me!==run)return;off();idle();$('tunTry').hidden=false;say('The input was unplugged. Plug it in again or pick another one.');devices()});
  try{ctx=new AudioContext({sinkId:{type:'none'}})}catch(e){ctx=new AudioContext()} /* no output of its own: nothing extra for the sound card */
  ctx.resume().catch(()=>{});an=ctx.createAnalyser();an.fftSize=8192;buf=new Float32Array(8192);ctx.createMediaStreamSource(s).connect(an);
  say('');heard=performance.now();timer=setInterval(tick,60);devices()}
 function toggle(){if(!X)build();if(!X.W.hidden){X.close();return}
  X.show();X.onClose=()=>{off();btn.classList.remove('on');btn.setAttribute('aria-pressed','false')};btn.classList.add('on');btn.setAttribute('aria-pressed','true');listen()}
 btn.addEventListener('click',()=>{toggle();btn.blur()});
}

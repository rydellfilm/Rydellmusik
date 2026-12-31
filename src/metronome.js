/* Metronome for playing the keyboard to (Dary, Dec 21: "metronom"). The click is a recorded rim shot (DRSKit, CC BY 4.0), never an oscillator.
   It follows the app's tempo and beats per bar live, with a louder, brighter click on beat 1:
   - band playing: clicks sit on the band's own steps (step() is called from schedule())
   - a song playing (Song tab): the song's own beat grid
   - nothing playing: it counts by itself at the app's tempo
   It goes straight to the speakers, so it is never part of a recording, a loop or an export, and it always starts off. */
const CLICK=import.meta.env.BASE_URL+'samples/drs/rim/4_1.ogg';
const KEY='pulse16metro';
export function initMetronome(api){
 let on=false,vol=70,mute=false,buf=null,off=0,norm=1,loading=null,failed=false,bus=null,timer=0;
 let mode='',next=0,beat=0,last=null,pend=[]; /* last = the latest click: {t, b (beat in the bar), n (beats per bar)} */
 try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o.vol>=0&&o.vol<=100)vol=+o.vol;mute=!!o.mute}catch(e){}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({vol,mute}))}catch(e){}};
 const $=id=>document.getElementById(id),len=()=>60/(api.bpm()||120),perBar=()=>Math.max(1,Math.round(api.bl()/4));
 const gain=()=>mute?0:Math.min(1,1.33*(vol/100)**1.5*Math.min(1,api.master()/100)) /* 1.33: the 2.5 dB the whole app was lifted (LIFT in main.js) */;
 function load(){
  if(buf||loading)return loading;failed=false;
  return loading=fetch(CLICK).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(a=>api.ctx().decodeAudioData(a)).then(b=>{
   const d=b.getChannelData(0);let pk=0;for(const x of d)pk=Math.max(pk,Math.abs(x));let i=0;while(i<d.length&&Math.abs(d[i])<pk*.1)i++;
   off=Math.max(0,i/b.sampleRate-.001);norm=.9/(pk||1);buf=b}) /* starts right on the stroke, at a known level */
   .catch(e=>{console.warn('metronome',e);failed=true}).finally(()=>{loading=null;paint()})}
 function cancel(){const now=api.ctx().currentTime;pend.forEach(p=>{if(p.t>now){p.gone=true;try{p.s.stop()}catch(e){}}});pend=[];if(last&&last.t>now)last=last.prev&&last.prev.t<=now?last.prev:null}
 function click(t,b,n){
  last={t,b,n,prev:last&&{t:last.t,b:last.b,n:last.n}};if(!buf)return;const ac=api.ctx(),s=ac.createBufferSource(),g=ac.createGain();
  s.buffer=buf;s.playbackRate.value=b?1:1.35;g.gain.value=norm*(b?.6:1);s.connect(g);g.connect(bus);s.start(Math.max(t,ac.currentTime),off);
  const p={t,s,gone:false};pend.push(p);s.onended=()=>{g.disconnect();pend=pend.filter(x=>x!==p)};
  setTimeout(()=>{if(on&&!p.gone)lamp(b)},Math.max(0,(t-ac.currentTime+(ac.outputLatency||0))*1000))}
 function enter(m){if(mode===m)return;cancel();mode=m;if(m==='free'){const now=api.ctx().currentTime;if(last&&now-last.t<len()){next=last.t+len();beat=last.b+1}else{next=now+.08;beat=0}}}
 /* one 16th of the band, from schedule() */
 function step(st,t){if(!on)return;enter('band');if(st%4===0)click(t,st/4,perBar())}
 function tick(){
  if(!on||api.playing())return;const now=api.ctx().currentTime,G=window.__songGrid?.();
  if(G){enter('song');const L=G.sd*4,n=G.beats||4;
   for(let k=Math.ceil((now-G.t)/L);G.t+k*L<now+.12;k++){const t=G.t+k*L;if(last&&Math.abs(t-last.t)<L*.4)continue;click(t,((k%n)+n)%n,n)}return}
  enter('free');if(next<now-.05)next=now+.03; /* the computer was busy: go on from here instead of catching up */
  while(next<now+.12){const n=perBar();if(beat>=n)beat=0;click(next,beat,n);beat++;next+=len()}}
 function set(v){
  if(v===on)return;
  if(v){api.init();const ac=api.ctx();ac.resume();if(!bus){bus=ac.createGain();bus.connect(ac.destination)}bus.gain.value=gain();
   on=true;mode='';last=null;const go=()=>{if(!on)return;if(!buf){on=false;paint();return}clearInterval(timer);timer=setInterval(()=>{const g=gain();if(Math.abs(bus.gain.value-g)>1e-3)bus.gain.setTargetAtTime(g,api.ctx().currentTime,.02);tick()},25);tick()};
   if(buf)go();else Promise.resolve(load()).then(go)}
  else{on=false;clearInterval(timer);timer=0;cancel();mode='';last=null;lamp(-1)}
  paint()}
 const dots=(n=perBar())=>Array.from({length:Math.ceil(n)},(_,i)=>`<i${i?'':' class="one"'}></i>`).join('');
 function lamp(b){$('kbMetroDots')?.querySelectorAll('i').forEach((x,i)=>x.classList.toggle('now',i===b))}
 /* the tempo here IS the app's tempo: it moves the Tempo slider in the top panel, so band, loops and synths follow too.
    A song from the Song tab keeps its own speed, shown here but changed with Speed in the Song tab */
 const songBpm=()=>{const G=window.__songGrid?.();return G?Math.round(15/G.sd*10)/10:0};
 function tempo(v){const el=$('bpm');if(!el||!isFinite(v)||songBpm())return;el.value=Math.max(+el.min,Math.min(+el.max,Math.round(v)));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));paint()}
 let taps=[];function tap(t){if(taps.length&&t-taps.at(-1)>2000)taps=[];taps.push(t);taps=taps.slice(-6);if(taps.length>1)tempo(60000*(taps.length-1)/(t-taps[0]))}
 const info=()=>failed?'The click sound could not load. Press Metronome to try again':perBar()+'/4'+(songBpm()?' · the song sets the tempo':'');
 const muteTxt=()=>mute?'Sound off (blinks only)':'Sound on';
 function paint(){const b=$('kbMetro');if(!b)return;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
  const i=$('kbMetroInfo'),x=info();if(i.textContent!==x)i.textContent=x;
  const f=$('kbMetroBpm'),sb=songBpm(),v=String(sb||Math.round(api.bpm()*10)/10);if(document.activeElement!==f&&f.value!==v)f.value=v;
  for(const id of ['kbMetroBpm','kbMetroDn','kbMetroUp','kbMetroTap'])$(id).disabled=!!sb;
  const m=$('kbMetroSnd'),mt=muteTxt();if(m.textContent!==mt)m.textContent=mt;m.classList.toggle('on',!mute);m.setAttribute('aria-pressed',String(!mute));
  const d=$('kbMetroDots'),n=window.__songGrid?.()?.beats||perBar();if(d.children.length!==Math.ceil(n))d.innerHTML=dots(n)}
 const html=()=>`<div class="sy-kbar sy-metro"><button class="btn${on?' on':''}" id="kbMetro" type="button" aria-pressed="${on}" title="A click on every beat to play along to, louder on beat 1. Works with or without the band. It is never recorded">Metronome</button><span id="kbMetroDots" class="metro-dots" aria-hidden="true">${dots()}</span><span class="metro-t" role="group" aria-label="Tempo"><button class="btn" id="kbMetroDn" type="button" aria-label="Slower" title="Slower. Hold to go faster down">−</button><input type="number" id="kbMetroBpm" min="60" max="220" step="1" value="${api.bpm()}" aria-label="Tempo in BPM" title="Tempo in beats per minute, 60 to 220. The same tempo as in the top panel: the whole app follows"><button class="btn" id="kbMetroUp" type="button" aria-label="Faster" title="Faster. Hold to keep going">+</button><span>BPM</span></span><button class="btn" id="kbMetroTap" type="button" title="Tap this button in time, at least twice, to set the tempo">Tap tempo</button><button class="btn${mute?'':' on'}" id="kbMetroSnd" type="button" aria-pressed="${!mute}" title="Turn the click sound off and on. With the sound off the lamps keep blinking on the beat">${muteTxt()}</button><label class="sy-kvol" title="How loud the metronome clicks">Click volume<input type="range" id="kbMetroVol" min="0" max="100" value="${vol}" aria-label="Metronome volume"></label><span id="kbMetroInfo" class="metro-info">${info()}</span></div>`;
 document.addEventListener('click',e=>{const id=e.target.id;if(id==='kbMetro')set(!on);else if(id==='kbMetroSnd'){mute=!mute;keep();paint()}
  else if((id==='kbMetroDn'||id==='kbMetroUp')&&!e.detail)tempo(api.bpm()+(id==='kbMetroUp'?1:-1))}); /* detail 0 = Enter on the keyboard; the mouse is handled below */
 let hold=0;const unhold=()=>{clearTimeout(hold);hold=0};
 document.addEventListener('pointerdown',e=>{const id=e.target.id;if(id==='kbMetroTap'){tap(e.timeStamp);return}if((id!=='kbMetroDn'&&id!=='kbMetroUp')||e.target.disabled||e.button)return;
  const go=w=>{tempo(api.bpm()+(id==='kbMetroUp'?1:-1));hold=setTimeout(()=>go(70),w)};unhold();go(400)});
 for(const k of ['pointerup','pointercancel','blur'])window.addEventListener(k,unhold);
 document.addEventListener('change',e=>{if(e.target.id==='kbMetroBpm'){if(e.target.value)tempo(+e.target.value);else e.target.value=api.bpm()}});
 document.addEventListener('keydown',e=>{if(e.target.id==='kbMetroBpm'&&!e.ctrlKey&&!e.metaKey&&(e.key==='Enter'||e.key===' '||/^[a-zåäö]$/i.test(e.key))){e.preventDefault();e.target.blur()}}); /* done with the number: the computer keys play notes again */
 document.addEventListener('input',e=>{if(e.target.id==='kbMetroVol'){vol=+e.target.value;mute=false;keep();paint()}});
 setInterval(()=>{if(!document.hidden)paint()},250);
 return {step,set,html,info:()=>({on,mode,last,mute,ready:!!buf})}}

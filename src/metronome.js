/* Metronome for playing the keyboard to (Dary, Dec 21: "metronom"). The click is a recorded rim shot (DRSKit, CC BY 4.0), never an oscillator.
   It follows the app's tempo and beats per bar live, with a louder, brighter click on beat 1:
   - band playing: clicks sit on the band's own steps (step() is called from schedule())
   - a song playing (Song tab): the song's own beat grid
   - nothing playing: it counts by itself at the app's tempo
   It goes straight to the speakers, so it is never part of a recording, a loop or an export, and it always starts off. */
const CLICK=import.meta.env.BASE_URL+'samples/drs/rim/4_1.ogg';
const KEY='pulse16metro';
export function initMetronome(api){
 let on=false,vol=70,buf=null,off=0,norm=1,loading=null,failed=false,bus=null,timer=0;
 let mode='',next=0,beat=0,last=null,pend=[]; /* last = the latest click: {t, b (beat in the bar), n (beats per bar)} */
 try{const v=JSON.parse(localStorage.getItem(KEY)||'{}').vol;if(v>=0&&v<=100)vol=+v}catch(e){}
 const $=id=>document.getElementById(id),len=()=>60/(api.bpm()||120),perBar=()=>Math.max(1,Math.round(api.bl()/4));
 const gain=()=>(vol/100)**1.5*Math.min(1,api.master()/100);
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
 const info=()=>failed?'The click sound could not load. Press Metronome to try again':`${Math.round(api.bpm()*10)/10} BPM · ${perBar()}/4`;
 function paint(){const b=$('kbMetro');if(!b)return;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
  const i=$('kbMetroInfo'),x=info();if(i.textContent!==x)i.textContent=x;
  const d=$('kbMetroDots'),n=window.__songGrid?.()?.beats||perBar();if(d.children.length!==Math.ceil(n))d.innerHTML=dots(n)}
 const html=()=>`<div class="sy-kbar sy-metro"><button class="btn${on?' on':''}" id="kbMetro" type="button" aria-pressed="${on}" title="A click on every beat to play along to, louder on beat 1. Follows Tempo in the top panel and works with or without the band. It is never recorded">Metronome</button><span id="kbMetroDots" class="metro-dots" aria-hidden="true">${dots()}</span><label class="sy-kvol" title="How loud the metronome clicks">Click volume<input type="range" id="kbMetroVol" min="0" max="100" value="${vol}" aria-label="Metronome volume"></label><span id="kbMetroInfo" class="metro-info">${info()}</span></div>`;
 document.addEventListener('click',e=>{if(e.target.id==='kbMetro')set(!on)});
 document.addEventListener('input',e=>{if(e.target.id==='kbMetroVol'){vol=+e.target.value;try{localStorage.setItem(KEY,JSON.stringify({vol}))}catch(x){}}});
 setInterval(()=>{if(!document.hidden)paint()},250);
 return {step,set,html,info:()=>({on,mode,last,ready:!!buf})}}

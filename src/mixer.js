// Mixer pop-up: every sound source in one place. A light shows what is sounding right now;
// each strip switches its source on or off and sets volume, sound, drive, tone and reverb.
// The strips steer the app's own controls (same settings, same saving), so nothing is duplicated.
export function initMixer(api){ /* api: {ctx, band, bon, taps:()=>({id:node}), playing} */
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='mixBtn';btn.type='button';btn.textContent='Mixer';btn.title='Mixer: see what is playing, switch sources on or off, set volume and effects';btn.setAttribute('aria-pressed','false');
 {const d=$('drumsTop');if(d){const w=document.createElement('span');w.style.cssText='display:flex;gap:8px;align-items:center';d.replaceWith(w);w.append(d,btn);const lk=$('lookBtn');if(lk)w.append(lk)}else document.querySelector('.top')?.append(btn)} /* next to Drums on, in the same place of the top bar */
 const box=document.createElement('div');box.id='mixer';box.className='mixer';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Mixer');document.body.append(box);
 const set=(sel,v)=>{const el=q(sel);if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 const val=sel=>q(sel)?.value;
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 /* the sources */
 const strips=()=>[
  {id:'drums',n:'Drums',on:()=>q('#drumsTop')?.getAttribute('aria-pressed')!=='false',toggle:()=>q('#drumsTop')?.click(),vol:'#dvol',sub:()=>val('#kit')||''},
  ...api.band().map(b=>({id:b.id,n:b.n,on:()=>!!api.bon(b.id),toggle:()=>q(`[data-bo="${b.id}"]`)?.click(),vol:`#bvol-${b.id}`,snd:`#snd-${b.id}`,fx:[['drive','Drive'],['tone','Tone'],['rev','Reverb']].map(([k,l])=>[`#${k}-${b.id}`,l]),hear:()=>q(`[data-ba="${b.id}"]`)?.click()})),
  {id:'kb',n:'Keyboard',vol:'#syKbVol',snd:'#syKbSnd',sub:()=>'what the keys play'},
  {id:'osc',n:'Oscillator',on:()=>api.oscOn(),toggle:()=>api.oscOn()?api.oscOff():(q('[data-mod=synth]')?.scrollIntoView({behavior:'smooth'}),close()),sub:()=>api.oscOn()?'plays along':'off'},
  {id:'master',n:'Master',vol:'#master'}];
 function build(){const S=strips();
  box.innerHTML=`<div class="mxh"><b>Mixer</b><small>The light shows what is sounding. Click a name to hear it.</small><button class="btn sm" type="button" data-x aria-label="Close mixer">✕</button></div><div class="mxs">${S.map(s=>`<div class="mx" data-s="${s.id}">
   <div class="mxt"><i class="led" data-led="${s.id}"></i><button type="button" class="mxn" data-hear="${s.id}">${esc(s.n)}</button></div>
   ${s.toggle?`<button type="button" class="btn sm mxon" data-tog="${s.id}"></button>`:'<span class="mxon"></span>'}
   ${s.snd&&q(s.snd)?`<select data-snd="${s.id}" aria-label="${esc(s.n)} sound">${[...q(s.snd).options].map(o=>`<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</select>`:`<small class="mxsub" data-sub="${s.id}"></small>`}
   ${s.vol&&q(s.vol)?`<label class="mxv">Volume<input type="range" min="${q(s.vol).min||0}" max="${q(s.vol).max||100}" data-vol="${s.id}"><b data-vv="${s.id}"></b></label>`:''}
   ${(s.fx||[]).filter(([sel])=>q(sel)).map(([sel,l],i)=>`<label class="mxf">${l}<input type="range" min="0" max="100" data-fx="${s.id}:${i}"></label>`).join('')}
  </div>`).join('')}</div>`;sync()}
 function sync(){if(box.hidden)return;strips().forEach(s=>{const r=box.querySelector(`[data-s="${s.id}"]`);if(!r)return;
  const t=r.querySelector('[data-tog]');if(t){const on=s.on();t.textContent=on?'On':'Off';t.classList.toggle('on',on);r.classList.toggle('off',!on)}
  const sd=r.querySelector('select[data-snd]');if(sd&&document.activeElement!==sd&&q(s.snd)){if(sd.options.length!==q(s.snd).options.length){build();return}sd.value=q(s.snd).value}
  const sub=r.querySelector('[data-sub]');if(sub)sub.textContent=s.sub?.()||'';
  const v=r.querySelector('[data-vol]');if(v&&document.activeElement!==v&&q(s.vol)){v.value=q(s.vol).value;r.querySelector('[data-vv]').textContent=q(s.vol).value}
  (s.fx||[]).forEach(([sel],i)=>{const f=r.querySelector(`[data-fx="${s.id}:${i}"]`);if(f&&document.activeElement!==f&&q(sel))f.value=q(sel).value})})}
 box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const S=strips();
  if(t.dataset.x!=null)close();else if(t.dataset.tog){S.find(s=>s.id===t.dataset.tog)?.toggle();setTimeout(sync,60)}
  else if(t.dataset.hear){S.find(s=>s.id===t.dataset.hear)?.hear?.()}});
 box.addEventListener('input',e=>{const el=e.target,S=strips();
  if(el.dataset.vol){const s=S.find(x=>x.id===el.dataset.vol);set(s.vol,el.value);el.parentElement.querySelector('[data-vv]').textContent=el.value}
  else if(el.dataset.fx){const [id,i]=el.dataset.fx.split(':'),s=S.find(x=>x.id===id);set(s.fx[+i][0],el.value)}});
 box.addEventListener('change',e=>{const el=e.target;if(el.dataset.snd){const s=strips().find(x=>x.id===el.dataset.snd);set(s.snd,el.value);setTimeout(sync,80)}});
 /* the lights: a level meter on every source, read only while the mixer is open */
 const AN={};let raf=0;const buf=new Float32Array(1024);
 function meters(){const ac=api.ctx();if(!ac||box.hidden){raf=0;return}const taps=api.taps();
  for(const [id,node] of Object.entries(taps)){if(!node)continue;if(!AN[id]||AN[id].src!==node){try{const an=ac.createAnalyser();an.fftSize=1024;node.connect(an);AN[id]={an,src:node}}catch(e){continue}}
   AN[id].an.getFloatTimeDomainData(buf);let e=0;for(let i=0;i<buf.length;i+=2)e+=buf[i]*buf[i];const db=10*Math.log10(e/(buf.length/2)+1e-12),led=box.querySelector(`[data-led="${id}"]`);
   if(led){const k=Math.max(0,Math.min(1,(db+60)/50));led.style.setProperty('--l',k.toFixed(2));led.classList.toggle('lit',db>-58)}}
  raf=requestAnimationFrame(meters)}
 function level(id,node){const ac=api.ctx();if(!ac||!node)return -99;if(!AN[id]||AN[id].src!==node){try{const an=ac.createAnalyser();an.fftSize=1024;node.connect(an);AN[id]={an,src:node}}catch(e){return -99}}
  AN[id].an.getFloatTimeDomainData(buf);let e=0;for(let i=0;i<buf.length;i+=4)e+=buf[i]*buf[i];return 10*Math.log10(e/(buf.length/4)+1e-12)}
 /* activity lights on the page itself: a band player's name and the Drums header glow while they sound */
 setInterval(()=>{if(document.hidden||!document.body.classList.contains('metal')||!api.ctx())return;const taps=api.taps();
  api.band().forEach(b=>{const el=q(`.name[data-ba="${b.id}"]`);if(el)el.classList.toggle('act',level(b.id,taps[b.id])>-58)});
  q('[data-mod=drums] .mh')?.classList.toggle('act',level('drums',taps.drums)>-58)},90);
 let tick=0;
 function open(){box.hidden=false;btn.classList.add('on');btn.setAttribute('aria-pressed','true');localStorage.setItem('pulse16mixer','1');build();clearInterval(tick);tick=setInterval(sync,400);if(!raf)raf=requestAnimationFrame(meters)}
 function close(){box.hidden=true;btn.classList.remove('on');btn.setAttribute('aria-pressed','false');localStorage.setItem('pulse16mixer','0');clearInterval(tick)}
 btn.addEventListener('click',()=>box.hidden?open():close());
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close()});
 if(localStorage.getItem('pulse16mixer')==='1')setTimeout(open,800);
 return {open,close,toggle:()=>box.hidden?open():close()}}

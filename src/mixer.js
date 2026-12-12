// Mixer: every sound source as a channel strip, like a studio desk. A pop-up that can fill the whole screen.
// Each strip: activity light, on/off, sound, drive / tone, reverb send, 3-band EQ, pan, mute, solo,
// a peak meter with hold and a vertical fader. The master has a stereo meter with a clip light.
// Band, drums and keyboard strips steer the app's own controls (same settings, same saving).
// Other code can add strips (for example separated stems): window.__mixer.addStrip({id,name,node,dest,group}).
export function initMixer(api){ /* api: {ctx, band, bon, taps, oscOn, oscOff, mx, mxSet, mxChain, out, master} */
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='mixBtn';btn.type='button';btn.textContent='Mixer';btn.title='Mixer (F2): see what is playing, switch sources on or off, set volume, EQ, pan and effects';btn.setAttribute('aria-pressed','false');
 {const d=$('drumsTop');if(d){const w=document.createElement('span');w.style.cssText='display:flex;gap:8px;align-items:center';d.replaceWith(w);w.append(d,btn);const lk=$('lookBtn');if(lk)w.append(lk)}else document.querySelector('.top')?.append(btn)} /* next to Drums on, in the same place of the top bar */
 const box=document.createElement('div');box.id='mixer';box.className='mixer';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Mixer');document.body.append(box);
 const set=(sel,v)=>{const el=q(sel);if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const EXT={}; /* strips added by other code: stems and the like */
 const fdb=v=>{const g=(+v/100)**1.5;return g<=0?'-∞':(20*Math.log10(g)).toFixed(1)}; /* the app's faders: gain = (value/100)^1.5 */
 const strips=()=>[
  {id:'drums',n:'Drums',g:'Band',snd:'#kit',on:()=>q('#drumsTop')?.getAttribute('aria-pressed')!=='false',toggle:()=>q('#drumsTop')?.click(),vol:'#dvol',sub:()=>q('#kit')?.value||'',eq:1},
  ...api.band().map(b=>({id:b.id,n:b.n,g:'Band',on:()=>!!api.bon(b.id),toggle:()=>q(`[data-bo="${b.id}"]`)?.click(),vol:`#bvol-${b.id}`,snd:`#snd-${b.id}`,fx:[[`#drive-${b.id}`,'Drive'],[`#tone-${b.id}`,'Tone']],send:`#rev-${b.id}`,hear:()=>q(`[data-ba="${b.id}"]`)?.click(),eq:1})),
  ...Object.values(EXT).map(x=>({id:x.id,n:x.name,g:x.group||'Stems',ext:x,eq:1,on:()=>!x.off,toggle:()=>{x.off=!x.off;api.mxSet(x.id,'mute',x.off)}})),
  {id:'kb',n:'Keyboard',g:'Play',vol:'#syKbVol',snd:'#syKbSnd',sub:()=>'what the keys play'},
  {id:'osc',n:'Oscillator',g:'Play',on:()=>api.oscOn(),toggle:()=>api.oscOn()?api.oscOff():(q('[data-mod=synth]')?.scrollIntoView({behavior:'smooth'}),full(false)),sub:()=>api.oscOn()?'plays along':'off'}];
 const knob=(cls,data,min,max,step,label,title)=>`<label class="${cls}" title="${esc(title||label)}">${label}<input type="range" min="${min}" max="${max}" step="${step}" ${data}><b></b></label>`;
 function strip(s){const X=api.mx()[s.id]||{};const vol=s.vol&&q(s.vol),id=esc(s.id);
  /* one channel, most used first: name, what it plays, on / mute / solo, level, pan; then EQ, dynamics, sends and amp in sections that fold for every channel at once */
  const sec=(k,l,body)=>`<div class="sec" data-sec="${k}"><button type="button" class="sech" data-sech="${k}" title="Fold or open ${l} on every channel">${l}</button><div class="secb">${body}</div></div>`;
  const fxk=(s.fx||[]).filter(([sel])=>q(sel)).map(([sel,l],i)=>knob('mxk',`data-fx="${id}:${i}"`,0,100,1,l)).join('');
  return `<div class="mx${s.ext?' ext':''}" data-s="${id}">
   <div class="mxt"><i class="led" data-led="${id}"></i><button type="button" class="mxn" data-hear="${id}" title="${s.hear?'Hear it':esc(s.n)}">${esc(s.n)}</button></div>
   <div class="mxsnd">${s.snd&&q(s.snd)?`<select data-snd="${id}" aria-label="${esc(s.n)} sound" title="What this channel plays">${[...q(s.snd).options].map(o=>`<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</select>`:`<small class="mxsub" data-sub="${id}"></small>`}</div>
   <div class="mxctl">${s.toggle?`<button type="button" class="btn sm mxon" data-tog="${id}"></button>`:'<span class="mxon"></span>'}${s.eq?`<button type="button" class="ms m${X.mute?' on':''}" data-mute="${id}" title="Mute">M</button><button type="button" class="ms s${X.solo?' on':''}" data-solo="${id}" title="Solo: hear only this (and other soloed channels)">S</button>`:''}</div>
   <div class="mxfd"><div class="meter" data-meter="${id}"><i></i><u></u></div>${vol||s.ext?`<input type="range" class="vfader" min="0" max="${s.ext?150:(vol.max||100)}" data-vol="${id}" aria-label="${esc(s.n)} volume">`:''}</div>
   <b class="mxdb" data-vv="${id}"></b>
   <div class="mxpan">${s.eq?knob('mxk pan',`data-pan="${id}" value="${+X.pan||0}"`,-100,100,1,'Pan','Pan left / right (double-click: centre)'):''}</div>
   <div class="mxbody">${s.eq?
    sec('eq','EQ',[['hi','High'],['mid','Mid'],['lo','Low']].map(([k,l])=>knob('mxk eq',`data-eq="${id}:${k}" value="${+X[k]||0}"`,-12,12,.5,l,l+' EQ in dB (double-click: 0)')).join(''))+
    sec('dyn','Dynamics',`<div class="mxfx">${knob('mxk cmp',`data-cmp="${id}" value="${+X.comp||0}"`,0,100,1,'Comp','Compressor: evens out loud and soft, makes it punchier (0 = off; double-click: off). The small red number shows how much it squeezes now')}<i class="gr" data-gr="${id}"></i></div>`)+
    sec('send','Sends',(s.send&&q(s.send)?knob('mxk send',`data-send="${id}"`,0,100,1,'Reverb','Reverb send'):'')+knob('mxk echo',`data-echo="${id}" value="${+X.echo||0}"`,0,100,1,'Echo','Echo send: repeats in time with the tempo (0 = off; double-click: off)'))+
    sec('amp',s.id==='drums'?'Solo':'Amp + FX',(s.id==='drums'?`<label class="mxk swp" title="A drum solo travels across the speakers, for example from left to right (needs stereo)">Solo moves<select data-swp>${[['','Off'],['lr','Left → right'],['rl','Right → left'],['pp','Back and forth']].map(([v,l])=>`<option value="${v}"${(X.swp||'')===v?' selected':''}>${l}</option>`).join('')}</select></label>`:'')+fxk+(s.fx?`<button type="button" class="btn sm mxfxb" data-fxo="${id}" title="Open the effects for this channel (compressor, drive, echo, chorus, octave...)">Effects…</button>`:''))
   :''}</div>
  </div>`}
 function build(){const S=strips(),groups=[...new Set(S.map(s=>s.g))];
  box.innerHTML=`<div class="mxh"><b>Mixer</b><small>The lights show what is sounding. Click a name to hear it. M mutes, S solos. Double-click a knob to reset it.</small><span class="mxsrc" hidden><select id="mxSrc" aria-label="Source" data-src title="Source: the app, or a song you separated (its stems get their own channels)"><option value="">App (band and drums)</option></select><button class="btn sm" type="button" data-srcp title="Play / stop the separated song">▶</button></span><button class="btn sm" type="button" data-knobs title="Show or hide the knobs (EQ, effects, pan): hidden = only faders and meters">Knobs</button><button class="btn sm" type="button" data-clr title="Clear every mute and solo">Clear M / S</button><button class="btn sm" type="button" data-flat title="Set every EQ and pan back to the middle">Flat EQ</button><button class="btn mxbig" type="button" data-full title="Full screen: the mixer fills the whole screen (double-click the Mixer title does the same; Esc goes back)">⤢ Full screen</button><button class="btn sm" type="button" data-x aria-label="Close mixer">✕</button></div>
  <div class="mxs">${groups.map(g=>`<div class="mxg"><small class="mxgl">${esc(g)}</small><div class="mxgs">${S.filter(s=>s.g===g).map(strip).join('')}</div></div>`).join('')}
  <div class="mxg"><small class="mxgl">Master</small><div class="mxgs"><div class="mx master" data-s="master"><div class="mxt"><i class="led clip" data-clip title="Clip: the output went over full scale (click to reset)"></i><b class="mxn">Master</b></div><div class="mxsnd"><small class="mxsub">all channels</small></div><div class="mxctl"></div>
   <div class="mxfd"><div class="meter" data-meter="L"><i></i><u></u></div><div class="meter" data-meter="R"><i></i><u></u></div><input type="range" class="vfader" min="0" max="100" data-vol="master" aria-label="Master volume"></div><b class="mxdb" data-vv="master"></b><small class="mxsub" data-peak></small></div></div></div></div>`;
  box.querySelectorAll('.mxk input').forEach(showK);secApply();box.classList.toggle('noknobs',localStorage.getItem('pulse16mixknobs')==='0');box.querySelector('[data-knobs]')?.classList.toggle('on',!box.classList.contains('noknobs'));fillSrc();sync()}
 /* Source: pick a separated song; its stems show up as their own channels (the stems part provides window.__stemSrc) */
 async function fillSrc(){const P=window.__stemSrc,w=box.querySelector('.mxsrc');if(!w)return;if(!P){w.hidden=true;return}let L=[];try{L=await P.list()||[]}catch(e){}const sel=w.querySelector('select');if(document.activeElement===sel)return;sel.innerHTML='<option value="">App (band and drums)</option>'+L.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');sel.value=L.find(x=>x.open)?.id||'';w.hidden=false;srcBtn()}
 const srcBtn=()=>{const b=box.querySelector('[data-srcp]'),P=window.__stemSrc;if(!b||!P)return;let on=false;try{on=!!P.playing()}catch(e){}b.textContent=on?'■':'▶';b.disabled=!box.querySelector('[data-src]')?.value;b.classList.toggle('on',on)};
 window.addEventListener('stemsrc',()=>{if(!box.hidden)fillSrc()});
 function secApply(){let F={};try{F=JSON.parse(localStorage.getItem('pulse16mixsec')||'{}')}catch(e){}['eq','dyn','send','amp'].forEach(k=>box.classList.toggle('fold-'+k,!!F[k]))}
 const showK=el=>{const b=el.parentElement.querySelector('b');if(!b)return;const v=+el.value;b.textContent=el.dataset.pan!=null?(v===0?'C':v<0?'L'+(-v):'R'+v):el.dataset.eq?(v>0?'+':'')+v+' dB':(el.dataset.cmp||el.dataset.echo)&&!v?'off':v};
 const S1=id=>strips().find(x=>x.id===id);
 function sync(){if(box.hidden)return;const X=api.mx();strips().forEach(s=>{const r=box.querySelector(`[data-s="${CSS.escape(s.id)}"]`);if(!r)return;
  const t=r.querySelector('[data-tog]');if(t){const on=s.on();t.textContent=on?'On':'Off';t.classList.toggle('on',on);t.setAttribute('aria-pressed',on);r.classList.toggle('off',!on)}
  const sd=r.querySelector('select[data-snd]');if(sd&&document.activeElement!==sd&&q(s.snd)){if(sd.options.length!==q(s.snd).options.length){build();return}sd.value=q(s.snd).value;sd.title=sd.selectedOptions[0]?.textContent||''}
  const sub=r.querySelector('[data-sub]');if(sub)sub.textContent=s.sub?.()||'';
  const v=r.querySelector('[data-vol]');if(v&&document.activeElement!==v){if(s.ext){v.value=Math.round((s.ext.node.gain?.value??1)*100);r.querySelector('[data-vv]').textContent=(20*Math.log10(Math.max(1e-6,v.value/100))).toFixed(1)+' dB'}else if(q(s.vol)){v.value=q(s.vol).value;r.querySelector('[data-vv]').textContent=(s.id==='kb'?v.value+'%':fdb(v.value)+' dB')}}
  (s.fx||[]).forEach(([sel],i)=>{const f=r.querySelector(`[data-fx="${CSS.escape(s.id)}:${i}"]`);if(f&&document.activeElement!==f&&q(sel)){f.value=q(sel).value;showK(f)}});
  const sn=r.querySelector('[data-send]');if(sn&&document.activeElement!==sn&&q(s.send)){sn.value=q(s.send).value;showK(sn)}
  const x=X[s.id]||{};r.querySelector('[data-mute]')?.classList.toggle('on',!!x.mute);r.querySelector('[data-solo]')?.classList.toggle('on',!!x.solo)});
  const mv=box.querySelector('[data-vol=master]');if(mv&&document.activeElement!==mv&&q('#master')){mv.value=q('#master').value;box.querySelector('[data-vv=master]').textContent=fdb(mv.value)+' dB'}
  srcBtn();const anySolo=Object.values(X).some(x=>x?.solo);box.classList.toggle('soloing',anySolo)}
 box.addEventListener('click',e=>{const t=e.target.closest('button,[data-clip]');if(!t)return;
  if(t.dataset.sech){const k=t.dataset.sech,F=JSON.parse(localStorage.getItem('pulse16mixsec')||'{}');F[k]=!F[k];localStorage.setItem('pulse16mixsec',JSON.stringify(F));secApply()}else if(t.dataset.fxo){if(!box.classList.contains('full'))close();else full(false);window.__fxFor?.(t.dataset.fxo==='lead'?'harp':t.dataset.fxo)}else if(t.dataset.knobs!=null){const h=!box.classList.contains('noknobs');box.classList.toggle('noknobs',h);localStorage.setItem('pulse16mixknobs',h?'0':'1');t.classList.toggle('on',!h)}else if(t.dataset.srcp!=null){const P=window.__stemSrc;if(P){try{P.playing()?P.stop():P.play()}catch(x){}setTimeout(srcBtn,150)}}else if(t.dataset.x!=null)close();else if(t.dataset.full!=null)full(!box.classList.contains('full'));
  else if(t.dataset.clr!=null){Object.keys(api.mx()).forEach(id=>{api.mxSet(id,'mute',false);api.mxSet(id,'solo',false)});Object.values(EXT).forEach(x=>x.off=false);sync()}
  else if(t.dataset.flat!=null){Object.keys(api.mx()).forEach(id=>['lo','mid','hi','pan'].forEach(k=>api.mxSet(id,k,0)));build()}
  else if(t.dataset.tog){S1(t.dataset.tog)?.toggle();setTimeout(sync,60)}
  else if(t.dataset.hear){S1(t.dataset.hear)?.hear?.()}
  else if(t.dataset.mute){const id=t.dataset.mute,v=!api.mx()[id]?.mute;api.mxSet(id,'mute',v);if(EXT[id])EXT[id].off=v;sync()}
  else if(t.dataset.solo){const id=t.dataset.solo;api.mxSet(id,'solo',!api.mx()[id]?.solo);sync()}
  else if(t.dataset.clip!=null){PK.clip=0;t.classList.remove('lit')}});
 box.addEventListener('dblclick',e=>{const el=e.target.closest('input[type=range]');if(!el||!(el.dataset.eq||el.dataset.pan!=null||el.dataset.cmp||el.dataset.echo))return;el.value=0;el.dispatchEvent(new Event('input',{bubbles:true}))});
 box.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.vol==='master'){set('#master',el.value);box.querySelector('[data-vv=master]').textContent=fdb(el.value)+' dB'}
  else if(el.dataset.vol){const s=S1(el.dataset.vol);if(s?.ext){s.ext.node.gain?.setTargetAtTime(el.value/100,api.ctx().currentTime,.02)}else if(s)set(s.vol,el.value);sync()}
  else if(el.dataset.fx){const [id,i]=el.dataset.fx.split(':');set(S1(id).fx[+i][0],el.value);showK(el)}
  else if(el.dataset.send){set(S1(el.dataset.send).send,el.value);showK(el)}
  else if(el.dataset.eq){const [id,k]=el.dataset.eq.split(':');api.mxSet(id,k,+el.value);showK(el)}
  else if(el.dataset.pan!=null){api.mxSet(el.dataset.pan,'pan',+el.value);showK(el)}
  else if(el.dataset.cmp){api.mxSet(el.dataset.cmp,'comp',+el.value);showK(el)}
  else if(el.dataset.echo){api.mxSet(el.dataset.echo,'echo',+el.value);showK(el)}});
 box.addEventListener('change',async e=>{const el=e.target;if(el.dataset.swp!=null){api.mxSet('drums','swp',el.value);return}if(el.dataset.src!=null){const P=window.__stemSrc;if(P){try{await P.pick(el.value||null)}catch(x){}build()}return}if(el.dataset.snd){const s=S1(el.dataset.snd);set(s.snd,el.value);setTimeout(sync,80)}});
 /* meters: peak level with a hold line, per strip; the master in stereo with a clip light */
 const AN={},PK={clip:0},SMV={},SMT={},LV={};let raf=0;const buf=new Float32Array(1024);
 function level(id,node){const ac=api.ctx();if(!ac||!node)return null;if(!AN[id]||AN[id].src!==node){try{const an=ac.createAnalyser();an.fftSize=1024;node.connect(an);AN[id]={an,src:node}}catch(e){return null}}
  AN[id].an.getFloatTimeDomainData(buf);let e=0,p=0;for(let i=0;i<buf.length;i++){const x=buf[i];e+=x*x;const a=x<0?-x:x;if(a>p)p=a}return {rms:10*Math.log10(e/buf.length+1e-12),pk:20*Math.log10(p+1e-9),p}}
 let split=null;
 function meters(){const ac=api.ctx();if(!ac||box.hidden){raf=0;return}const taps={...api.taps()};Object.values(EXT).forEach(x=>taps[x.id]=api.mxChain(x.id)?.out);
  if(!split&&api.master()){split=ac.createChannelSplitter(2);api.master().connect(split);['L','R'].forEach((k,i)=>{const g=ac.createGain();split.connect(g,i);split['_'+k]=g})}
  if(split){taps.L=split._L;taps.R=split._R}
  const now=performance.now();
  for(const [id,node] of Object.entries(taps)){const l=level(id,node);if(!l)continue;
   const led=box.querySelector(`[data-led="${CSS.escape(id)}"]`);if(led){const k=LV[id]=Math.max(Math.max(0,Math.min(1,(l.rms+60)/50)),(LV[id]||0)-.02);led.style.setProperty('--l',k.toFixed(2));led.classList.toggle('lit',k>.05)}
   const m=box.querySelector(`[data-meter="${CSS.escape(id)}"]`);if(m){const raw=Math.max(0,Math.min(100,(l.pk+60)/60*100)),sm=SMV[id]??0,dt=Math.min(100,now-(SMT[id]||now));SMT[id]=now;const h=SMV[id]=raw>sm?sm+(raw-sm)*.5:Math.max(raw,sm-dt*.03),H=PK[id]||{v:0,t:0}; /* calm meter: quick rise, falls about 18 dB a second, like a studio peak meter */if(h>=H.v){H.v=h;H.t=now}else if(now-H.t>1200)H.v=Math.max(h,H.v-1.2);PK[id]=H;m.style.setProperty('--h',h.toFixed(1)+'%');m.style.setProperty('--p',H.v.toFixed(1)+'%');m.classList.toggle('hot',l.pk>-3)}
   if((id==='L'||id==='R')&&l.p>=.999){PK.clip=1;box.querySelector('[data-clip]')?.classList.add('lit')}}
  box.querySelectorAll('[data-gr]').forEach(g=>{const r=(api.mx()[g.dataset.gr]?.comp?api.gr?.(g.dataset.gr):0)||0;g.textContent=r<-.5?r.toFixed(0):''});const pe=box.querySelector('[data-peak]');if(pe&&PK.L&&PK.R){const v=Math.max(PK.L.v,PK.R.v)/100*60-60;pe.textContent='peak '+(v<=-59?'-∞':v.toFixed(1))+' dB'}
  raf=requestAnimationFrame(meters)}
 /* activity lights on the page itself: a band player's name and the Drums header glow while they sound */
 setInterval(()=>{if(document.hidden||!document.body.classList.contains('metal')||!api.ctx())return;const taps=api.taps();
  const T=performance.now(),act=(el,id,l)=>{if(!el)return;if(l&&l.rms>-58)ACT[id]=T;el.classList.toggle('act',T-(ACT[id]||0)<400)}; /* stays lit 0.4 s after the sound, so it does not flicker */
  api.band().forEach(b=>act(q(`.name[data-ba="${b.id}"]`),b.id,level(b.id,taps[b.id])));
  act(q('[data-mod=drums] .mh'),'drums',level('drums',taps.drums))},90);const ACT={};
 let tick=0;
 function full(on,real=true){box.classList.toggle('full',on);if(real){try{if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})}catch(e){}} /* real browser full screen too, so the mixer fills the whole monitor */document.body.classList.toggle('mxfull',on);if(!box.hidden)localStorage.setItem('pulse16mixfull',on?'1':'0');const b=box.querySelector('[data-full]');if(b)b.textContent=on?'⤡ Smaller':'⤢ Full screen'}
 function open(){box.hidden=false;btn.classList.add('on');btn.setAttribute('aria-pressed','true');localStorage.setItem('pulse16mixer','1');build();full(localStorage.getItem('pulse16mixfull')==='1',false);clearInterval(tick);tick=setInterval(sync,400);if(!raf)raf=requestAnimationFrame(meters)}
 function close(){box.hidden=true;if(box.classList.contains('full')&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});box.classList.remove('full');document.body.classList.remove('mxfull');btn.classList.remove('on');btn.setAttribute('aria-pressed','false');localStorage.setItem('pulse16mixer','0');clearInterval(tick)}
 btn.addEventListener('click',()=>box.hidden?open():close());
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&box.classList.contains('full'))full(false,false)}); /* Esc out of browser full screen: the mixer gets smaller too */
 box.addEventListener('dblclick',e=>{if(e.target.closest('.mxh>b'))full(!box.classList.contains('full'))});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close()});
 if(localStorage.getItem('pulse16mixer')==='1')setTimeout(open,800);
 /* other parts of the app add their own channels here */
 const M={open,close,toggle:()=>box.hidden?open():close(),full,
  addStrip({id,name,node,dest,group}){if(!id||!node)return;const ch=api.mxChain(id),o=EXT[id];if(!o||o.node!==node){if(o)try{o.node.disconnect(ch.in)}catch(e){}try{node.disconnect()}catch(e){}node.connect(ch.in)}if(!o||o.dest!==dest){try{ch.out.disconnect()}catch(e){}ch.out.connect(dest||api.out())}EXT[id]={id,name:name||o?.name||id,node,dest,group:group||o?.group,off:!!api.mx()[id]?.mute};if(!box.hidden)build()}, /* idempotent by id: a second call only updates name/dest; silent nodes keep their strip */
  removeStrip(id){const x=EXT[id];if(!x)return;delete EXT[id];if(!box.hidden)build()}};
 window.__mixer=M;return M}

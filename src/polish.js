import './polish.css';
// Professional touches (Dary, Dec 20: "fria händer ... ge den ett professionellt intryck").
// Transport display: the tempo screen in the top panel becomes a DAW-style transport readout:
//   position (bar . beat) | tempo (wheel, double-click to type, click BPM to tap) | time signature | chord now | master meter | engine lamp.
// Nothing old is removed: #bpmv stays the tempo number, the Tempo slider still works as before.
// Cost: one stereo analyser on the master, read ~30 times a second, only while playing and the window is visible.
const $=id=>document.getElementById(id);
const P=()=>window.__p16;

function initTransport(){
 const lcd=document.querySelector('.top .lcd'),bv=$('bpmv');if(!lcd||!bv||$('lcdPos'))return;
 lcd.classList.add('tpx');lcd.title='';
 const bpmS=bv.nextElementSibling; /* <small>BPM</small> */
 const pos=document.createElement('span');pos.className='tpx-pos';pos.innerHTML='<span id="lcdPos">1.1</span><small>BAR</small>';
 const sep=()=>{const i=document.createElement('i');i.className='tpx-sep';i.setAttribute('aria-hidden','true');return i};
 lcd.insertBefore(pos,bv);lcd.insertBefore(sep(),bv);
 const tail=document.createElement('span');tail.className='tpx-tail';
 tail.innerHTML='<span id="lcdSig" title="Time signature">4/4</span><span id="lcdChord" title="Chord playing now">–</span>';
 const met=document.createElement('canvas');met.id='lcdMeter';met.width=24;met.height=52;met.title='Master level (left and right). Red = clipping';
 const eng=document.createElement('i');eng.id='lcdEng';eng.className='ok';eng.title='Audio engine: idle';
 lcd.append(sep(),tail,met,eng);
 bv.title='Tempo. Scroll to change (Shift = 5), double-click to type';
 if(bpmS){bpmS.id='lcdTap';bpmS.title='Click in time to tap the tempo';bpmS.setAttribute('role','button');bpmS.tabIndex=0}

 /* tempo: wheel, typing, tap */
 const setT=v=>{const p=P();if(!p?.tempo)return;p.tempo(v)};
 bv.addEventListener('wheel',e=>{e.preventDefault();const p=P();if(!p?.bpm)return;setT(p.bpm()+(e.deltaY<0?1:-1)*(e.shiftKey?5:1))},{passive:false});
 bv.addEventListener('dblclick',()=>{const p=P();if(!p?.bpm)return;const inp=document.createElement('input');inp.type='number';inp.min=60;inp.max=220;inp.value=p.bpm();inp.className='tpx-in';inp.setAttribute('aria-label','Tempo in BPM');
  bv.hidden=true;bv.after(inp);inp.focus();inp.select();let done=false;
  const end=ok=>{if(done)return;done=true;if(ok&&+inp.value>0)setT(+inp.value);inp.remove();bv.hidden=false};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')end(true);if(e.key==='Escape')end(false)});inp.addEventListener('blur',()=>end(true))});
 const TAP=[];const tap=()=>{const n=performance.now();if(TAP.length&&n-TAP[TAP.length-1]>2000)TAP.length=0;TAP.push(n);if(TAP.length>6)TAP.shift();
  bpmS?.classList.add('hit');setTimeout(()=>bpmS?.classList.remove('hit'),90);
  if(TAP.length>=3){const d=(TAP[TAP.length-1]-TAP[0])/(TAP.length-1);if(d>0)setT(60000/d)}};
 bpmS?.addEventListener('click',tap);bpmS?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();tap()}});

 /* position, chord, meter: drawn only while playing */
 const pv=$('lcdPos'),sg=$('lcdSig'),ch=$('lcdChord'),cx=met.getContext('2d');
 let trk='#888',an=null,buf=null,lastBar=-1,lastTxt='',pk=[0,0],hold=[0,0],clip=0,raf=0,last=0;
 const mkMeter=()=>{if(an)return;const p=P(),ac=p?.ctx?.(),m=p?.master?.();if(!ac||!m)return;try{const sp=ac.createChannelSplitter(2);m.connect(sp);an=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=512;sp.connect(a,i);return a});buf=new Float32Array(512)}catch(e){an=null}};
 const sigTxt=bl=>bl===12?'3/4':bl===24?'6/8':bl===16?'4/4':`${bl/4}/4`;
 const drawMeter=()=>{const W=met.width,H=met.height;cx.clearRect(0,0,W,H);const w=(W-4)/2;
  for(let i=0;i<2;i++){let v=0;if(an){an[i].getFloatTimeDomainData(buf);for(let k=0;k<buf.length;k++){const a=Math.abs(buf[k]);if(a>v)v=a}}
   if(v>=.999)clip=performance.now();pk[i]=Math.max(v,pk[i]*.86);hold[i]=Math.max(pk[i],hold[i]-.006);
   const db=x=>x>0?Math.max(0,Math.min(1,(20*Math.log10(x)+48)/48)):0,h=db(pk[i])*H,hh=db(hold[i])*H,x=i*(w+4);
   cx.globalAlpha=.16;cx.fillStyle=trk;cx.fillRect(x,0,w,H);cx.globalAlpha=1;
   const g=cx.createLinearGradient(0,H,0,0);g.addColorStop(0,'#3ddc6a');g.addColorStop(.72,'#c9e84a');g.addColorStop(.9,'#ffb020');g.addColorStop(1,'#ff3b30');
   cx.fillStyle=g;cx.fillRect(x,H-h,w,h);if(hh>2){cx.fillRect(x,H-hh,w,2)}}
  met.classList.toggle('clip',performance.now()-clip<1500)};
 const frame=t=>{const p=P();if(!p?.playing?.()){raf=0;idle();return}raf=requestAnimationFrame(frame);if(document.hidden||t-last<33)return;last=t;
  const o=p.pos?.();if(o){const st=Math.max(0,o.step),beatLen=o.bl===24?6:4,tx=`${o.bar+1}.${Math.floor(st/beatLen)+1}`;if(tx!==lastTxt){pv.textContent=tx;lastTxt=tx}
   if(o.bar!==lastBar){lastBar=o.bar;sg.textContent=sigTxt(o.bl);const c=p.chordOf?.(o.bar)||'–';ch.textContent=c}}
  drawMeter()};
 const idle=()=>{trk=getComputedStyle(lcd).color;pv.textContent='1.1';lastTxt='';lastBar=-1;ch.textContent='–';pk=[0,0];hold=[0,0];cx.clearRect(0,0,met.width,met.height);drawMeter();lcd.classList.remove('run');
  try{const p=P();const bl=p?.barDur&&p?.bpm?Math.round(p.barDur()/(60/p.bpm()/4)):16;sg.textContent=sigTxt(bl)}catch(e){}};
 const go=()=>{if(raf)return;trk=getComputedStyle(lcd).color;mkMeter();lcd.classList.add('run');lastBar=-1;raf=requestAnimationFrame(frame)};
 const play=$('play');new MutationObserver(()=>{if(play.classList.contains('on'))go()}).observe(play,{attributes:true,attributeFilter:['class','aria-label','aria-pressed']});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P()?.playing?.())go()});
 setTimeout(idle,800);

 /* engine lamp: how late the browser's main thread runs. The scheduler looks 200 ms ahead, so lateness beyond ~120 ms risks gaps */
 let exp=performance.now()+250,worst=0,lastWarn=0;
 setInterval(()=>{const n=performance.now(),lag=Math.max(0,n-exp);exp=n+250;const playing=!!P()?.playing?.();if(!playing){worst=0;eng.className='ok';eng.title='Audio engine: idle';return}
  worst=Math.max(lag,worst*.9);const ac=P()?.ctx?.();const lat=ac?Math.round(((ac.baseLatency||0)+(ac.outputLatency||0))*1000):0;
  eng.className=worst>120?'bad':worst>50?'warn':'ok';if(worst>120)lastWarn=n;
  eng.title=`Audio engine: ${worst>120?'overloaded, sound may break up. Close other heavy tabs or programs, or switch off unused parts':worst>50?'busy':'running smoothly'}\nTimer delay ${Math.round(lag)} ms (peak ${Math.round(worst)} ms)${lat?`\nOutput latency ${lat} ms`:''}`},250);
}

/* Effects window (Dary Dec 20: "när jag väljer effekter så är den här visningen inte optimal. visa som eget fönster där jag lätt kan välja och ställa in").
   The channel's Effects button opens the existing effects panel (#lfx sliders + pedalboard, unchanged, same settings) in a floating window:
   one tab per instrument, every effect a tile grouped by kind (colour), lit when on, a click on the name switches it on/off (remembers the last amount).
   The window can be moved by its title bar and resized; position is remembered (localStorage pulse16fxwin). Esc or ✕ closes. */
/* A floating tool window: title bar with instrument tabs (from the effects panel's "Effects for" picker), move by the title bar,
   resize from the corner, position remembered per window, ✕ or Esc closes (Esc closes the window opened last). */
const WSTACK=[];
export function mkWin({id,title,ls,hint,dx=28,dy=90,w0=760,parts=true,esc=true}){
 const W=document.createElement('div');W.className='fxwin';W.id=id;W.hidden=true;W.setAttribute('role','dialog');W.setAttribute('aria-label',title);
 W.innerHTML=`<div class="fxw-h"><b class="fxw-t">${title}</b><nav class="fxw-tabs" role="tablist"></nav><button type="button" class="fxw-x" aria-label="Close ${title.toLowerCase()}" title="Close (Esc)">✕</button></div><div class="fxw-b"></div><p class="fxw-hint">${hint}</p>`;
 document.body.append(W);
 const tabs=W.querySelector('.fxw-tabs'),body=W.querySelector('.fxw-b');
 const place=()=>{let o=null;try{o=JSON.parse(localStorage.getItem(ls)||'null')}catch(e){}
  const w=Math.min(o?.w||w0,innerWidth-24),h=o?.h?Math.min(o.h,innerHeight-24):null;W.style.width=w+'px';if(h)W.style.height=h+'px';
  const x=o?.x??Math.max(12,innerWidth-w-dx),y=o?.y??dy;W.style.left=Math.max(0,Math.min(innerWidth-120,x))+'px';W.style.top=Math.max(0,Math.min(innerHeight-60,y))+'px'};
 const remember=()=>{const r=W.getBoundingClientRect();try{localStorage.setItem(ls,JSON.stringify({x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:W.style.height?Math.round(r.height):0}))}catch(e){}};
 W.querySelector('.fxw-h').addEventListener('pointerdown',e=>{if(e.target.closest('button,select,input'))return;const r=W.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;
  const mv=ev=>{W.style.left=Math.max(0,Math.min(innerWidth-120,ev.clientX-ox))+'px';W.style.top=Math.max(0,Math.min(innerHeight-40,ev.clientY-oy))+'px'};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);remember()};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
 new ResizeObserver(()=>{if(!W.hidden&&W._rs){W.style.height=W.offsetHeight+'px';clearTimeout(W._rt);W._rt=setTimeout(remember,300)}}).observe(W);
 W.addEventListener('pointerdown',e=>{const r=W.getBoundingClientRect();W._rs=e.clientX>r.right-18&&e.clientY>r.bottom-18;const i=WSTACK.indexOf(W);if(i>=0){WSTACK.splice(i,1);WSTACK.push(W)}W.style.zIndex=900+WSTACK.length},true);
 const sel=()=>document.getElementById('fxPart');
 const paintTabs=()=>{const s=sel();if(!s||!parts)return;tabs.innerHTML=[...s.options].map(o=>`<button type="button" role="tab" data-p="${o.value}" aria-selected="${o.value===s.value}">${o.textContent.replace(/ \(.*\)$/,'')}</button>`).join('')};
 const fit=()=>{const r=W.getBoundingClientRect();if(r.right>innerWidth)W.style.left=Math.max(0,innerWidth-r.width-8)+'px';if(r.bottom>innerHeight&&!W.style.height)W.style.maxHeight=(innerHeight-r.top-12)+'px'};
 const o={W,tabs,body,sel,paintTabs,onClose:null,
  show(){const was=W.hidden;W.hidden=false;if(was)place();const i=WSTACK.indexOf(W);if(i>=0)WSTACK.splice(i,1);WSTACK.push(W);W.style.zIndex=900+WSTACK.length;paintTabs();requestAnimationFrame(fit)},
  close(quiet){if(W.hidden)return;W.hidden=true;const i=WSTACK.indexOf(W);if(i>=0)WSTACK.splice(i,1);const f=o.onClose;o.onClose=null;if(!quiet)f?.()}};
 W.querySelector('.fxw-x').addEventListener('click',()=>o.close());
 W._close=()=>o.close();W._esc=esc;
 return o}
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.target.closest?.('select'))return;const W=WSTACK[WSTACK.length-1];if(W&&!W.hidden&&W._esc!==false)W._close()});
/* the picker every window follows: picking an instrument in one window switches the other one too (they share the panel's "Effects for") */
const pickPart=p=>{const s=document.getElementById('fxPart');if(!s||s.value===p)return;s.value=p;s.dispatchEvent(new Event('change',{bubbles:true}))};

/* Effects window (Dary Dec 20: "när jag väljer effekter så är den här visningen inte optimal. visa som eget fönster där jag lätt kan välja och ställa in").
   The channel's Effects button opens the existing effects panel (#lfx sliders, unchanged, same settings) in a floating window:
   one tab per instrument, every effect a tile grouped by kind (colour), lit when on, a click on the name switches it on/off (remembers the last amount). */
function initFxWin(){
 const X=mkWin({id:'fxWin',title:'Effects',ls:'pulse16fxwin',hint:'Click an effect\'s name to switch it on or off. Drag the slider to set how much. Everything changes live while playing.'});
 const {body,tabs,sel}=X;let node=null,part=null;const last={};
 const paint=()=>{const s=sel();if(!s)return;part=s.value;X.paintTabs();
  body.querySelectorAll('.ctl').forEach(c=>{const r=c.querySelector('input[data-lfx]');if(r){c.classList.add('fxt');c.dataset.k=r.dataset.lfx;c.classList.toggle('lit',+r.value>0)}})};
 tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;if(window.__fxFor)window.__fxFor(b.dataset.p);else pickPart(b.dataset.p)});
 body.addEventListener('click',e=>{if(e.target.closest('.pedopen')){e.preventDefault();window.__pedWin?.open(part);return}
  const sp=e.target.closest('.fxt>span');if(!sp)return;e.preventDefault();const c=sp.parentElement,r=c.querySelector('input[data-lfx]');if(!r)return;const k=part+':'+r.dataset.lfx;
  if(+r.value>0){last[k]=+r.value;r.value=0}else r.value=last[k]||50;r.dispatchEvent(new Event('input',{bubbles:true}));paint()});
 body.addEventListener('input',e=>{const c=e.target.closest('.fxt');if(c)queueMicrotask(()=>body.querySelectorAll('.fxt').forEach(t=>t.classList.toggle('lit',+t.querySelector('input').value>0)))});
 let mo=null;
 window.__fxWin={open:(n,p,cb)=>{if(node!==n){node=n;body.replaceChildren(n)}X.onClose=()=>{mo?.disconnect();node=null;cb?.()};n.open=true;X.show();
  mo?.disconnect();const g=n.querySelector('#lfx');if(g){mo=new MutationObserver(paint);mo.observe(g,{childList:true})}paint()},
  close:q=>{if(q){mo?.disconnect();node=null}X.close(q)},isOpen:()=>!X.W.hidden};
}

/* Pedalboard window (Dary Dec 20: "öppna pedalerna i nytt [fönster]"): the MXR-style pedalboard (#pedb, same pedals, same settings, live)
   moves into its own window with the same instrument tabs. Closing it puts the board back under the effects.
   Opened from the Pedals button on each band channel (next to Effects) or "Open pedalboard" in the Effects window. */
function initPedWin(){
 const pb=document.getElementById('pedb');if(!pb)return;
 const home=pb.parentElement,mark=document.createComment('pedb home');pb.before(mark);
 const ph=document.createElement('div');ph.className='pedph';ph.innerHTML='<b>Pedalboard</b><span>The pedals are open in their own window.</span><button type="button" class="btn sm pedopen">Show pedalboard</button>';
 const op=document.createElement('button');op.type='button';op.className='btn sm pedopen pedgo';op.textContent='Open pedalboard in its own window';mark.after(op);
 const X=mkWin({id:'pedWin',title:'Pedalboard',ls:'pulse16pedwin',hint:'Pedals for the chosen instrument, in the order a guitarist would put them. Every change is heard live while playing.',dx:60,dy:150,w0:820});
 X.tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){pickPart(b.dataset.p);X.paintTabs()}});
 const mo=new MutationObserver(()=>{if(!X.W.hidden)X.paintTabs();syncBtns()});const g=document.getElementById('lfx');if(g)mo.observe(g,{childList:true});
 const open=p=>{if(p)pickPart(p);if(X.W.hidden){X.body.replaceChildren(pb);op.replaceWith(ph)}X.onClose=()=>{mark.after(pb);ph.isConnected?ph.replaceWith(op):pb.after(op);syncBtns()};X.show();syncBtns()};
 ph.querySelector('.pedopen').addEventListener('click',()=>open());op.addEventListener('click',()=>open());
 /* a Pedals button next to each channel's Effects button */
 const players=document.getElementById('players');
 const syncBtns=()=>players?.querySelectorAll('.zped').forEach(b=>{const on=!X.W.hidden&&b.dataset.zped===document.getElementById('fxPart')?.value;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const addBtns=()=>players?.querySelectorAll('.zfx').forEach(fb=>{if(fb.nextElementSibling?.classList.contains('zped'))return;const b=document.createElement('button');b.type='button';b.className='btn sm zped';b.dataset.zped=fb.dataset.zfx;b.textContent='Pedals';b.title='Open this instrument\'s pedalboard in its own window';fb.after(b)});
 if(players){new MutationObserver(()=>{addBtns();syncBtns()}).observe(players,{childList:true,subtree:true});addBtns();
  players.addEventListener('click',e=>{const b=e.target.closest('.zped');if(!b)return;e.stopPropagation();const p=b.dataset.zped;if(!X.W.hidden&&document.getElementById('fxPart')?.value===p)X.close();else open(p)},true)}
 window.__pedWin={open,close:()=>X.close(),isOpen:()=>!X.W.hidden};
}

/* Amp window (Dary Dec 20: "jag saknar inställningar för förstärkare på respektive instrument").
   Every band instrument has its own amp head: model + Gain, Bass, Mid, Treble, Presence, Master and Reverb, as knobs.
   Gain, Treble and Reverb are the card's own Drive, Tone and Reverb sliders (same setting, kept in step); Bass, Mid, Presence and Master are new
   and start at 5 = the model exactly as it sounded before, so nothing changes until you turn one. Heard live; knobs: drag up/down, wheel, arrow keys, double-click = default. */
const AKN=[['drive','Gain',50,'How hard the amp is driven: clean to crunch to distortion (the card\'s Drive)'],['bass','Bass',50,'Low end, ±12 dB'],['mid','Middle',50,'Mids at the amp\'s own mid frequency, ±10 dB: turn down for scooped metal, up to cut through'],['tone','Treble',50,'Top end (the card\'s Tone)'],['pres','Presence',50,'Bite and air above the treble, ±9 dB'],['mast','Master',50,'Output level of the amp, ±12 dB (5 = level-matched with the other amps)'],['rev','Reverb',20,'Room sound (the card\'s Reverb)']];
function initAmpWin(){
 const players=document.getElementById('players');if(!players)return;
 const X=mkWin({id:'ampWin',title:'Amp',ls:'pulse16ampwin',hint:'Each instrument has its own amp. 5 on Bass, Middle, Presence and Master = the model as voiced. Drag a knob up or down, use the mouse wheel or the arrow keys (Shift = bigger steps); double-click sets it back. Heard live while playing.',dx:90,dy:170,w0:760});
 let part=null;
 const parts=()=>[...players.querySelectorAll('select[data-amp]')].map(s=>{const pl=s.closest('[data-pl]');return {id:s.dataset.amp,name:pl?.querySelector('.name')?.textContent?.trim()||s.dataset.amp,on:!pl?.classList.contains('off')}});
 const tabs=()=>{const L=parts();X.tabs.innerHTML=L.map(p=>`<button type="button" role="tab" data-ap="${p.id}" aria-selected="${p.id===part}"${p.on?'':' class="aoff"'}>${p.name.replace(/[<>&]/g,'')}</button>`).join('')};
 const fmt=v=>(v/10).toFixed(1).replace(/\.0$/,'');
 const draw=()=>{const g=P()?.ampGet?.(part);if(!g){X.body.innerHTML='<p class="amp-none">This instrument has no amp.</p>';return}
  const opts=g.models.map(m=>`<option${m===g.model?' selected':''}>${m.replace(/[<>&]/g,'')}</option>`).join('');
  X.body.innerHTML=`<div class="amphead"><div class="amp-top"><span class="amp-logo">${(parts().find(p=>p.id===part)?.name||'').replace(/[<>&]/g,'')}</span><label class="amp-model">Model<select data-am="model">${opts}</select></label></div>
   <div class="amp-face">${AKN.map(([k,l,d,t])=>{const v=g.fx[k]??d;return `<div class="akn" title="${t}"><div class="akn-k" role="slider" tabindex="0" aria-label="${l}" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${fmt(v)}" data-ak="${k}" data-d="${d}" style="--r:${(v/100*270-135).toFixed(1)}deg"><i></i></div><b>${l}</b><span class="akv">${fmt(v)}</span></div>`}).join('')}<span class="amp-jewel" aria-hidden="true"></span></div></div>`};
 const setK=(el,v)=>{v=Math.max(0,Math.min(100,Math.round(v)));el.style.setProperty('--r',(v/100*270-135).toFixed(1)+'deg');el.setAttribute('aria-valuenow',fmt(v));el.parentElement.querySelector('.akv').textContent=fmt(v);el._v=v;P()?.ampSet?.(part,el.dataset.ak,v)};
 const val=el=>el._v??(+el.getAttribute('aria-valuenow')*10);
 X.body.addEventListener('change',e=>{if(e.target.dataset.am==='model'){const c=document.getElementById('amp-'+part);if(c){c.value=e.target.value;c.dispatchEvent(new Event('input',{bubbles:true}))}else P()?.ampSet?.(part,'model',e.target.value)}});
 X.body.addEventListener('pointerdown',e=>{const k=e.target.closest('.akn-k');if(!k)return;e.preventDefault();k.focus();const y0=e.clientY,v0=val(k);k.setPointerCapture?.(e.pointerId);
  const mv=ev=>setK(k,v0+(y0-ev.clientY)*(ev.shiftKey?.15:.5)),up=()=>{k.removeEventListener('pointermove',mv);k.removeEventListener('pointerup',up);k.removeEventListener('pointercancel',up)};k.addEventListener('pointermove',mv);k.addEventListener('pointerup',up);k.addEventListener('pointercancel',up)});
 X.body.addEventListener('wheel',e=>{const k=e.target.closest('.akn-k');if(!k)return;e.preventDefault();setK(k,val(k)+(e.deltaY<0?1:-1)*(e.shiftKey?10:2))},{passive:false});
 X.body.addEventListener('dblclick',e=>{const k=e.target.closest('.akn-k');if(k)setK(k,+k.dataset.d)});
 X.body.addEventListener('keydown',e=>{const k=e.target.closest('.akn-k');if(!k)return;const st=e.shiftKey?10:2,m={ArrowUp:st,ArrowRight:st,ArrowDown:-st,ArrowLeft:-st,PageUp:10,PageDown:-10}[e.key];
  if(m!=null){e.preventDefault();e.stopPropagation();setK(k,val(k)+m)}else if(e.key==='Home'){e.preventDefault();setK(k,0)}else if(e.key==='End'){e.preventDefault();setK(k,100)}});
 X.tabs.addEventListener('click',e=>{const b=e.target.closest('button[data-ap]');if(b){part=b.dataset.ap;tabs();draw();syncBtns()}});
 const open=p=>{part=p||part||parts()[0]?.id;X.onClose=()=>syncBtns();X.show();tabs();draw();syncBtns()};
 /* card controls changed elsewhere (Drive/Tone/Reverb slider, Amp picker, a preset): the open head follows */
 players.addEventListener('input',e=>{if(X.W.hidden)return;const d=e.target.dataset;if((d.fx&&d.id===part)||d.amp===part)setTimeout(draw,0)});
 const syncBtns=()=>players.querySelectorAll('.zamp').forEach(b=>{const on=!X.W.hidden&&b.dataset.zamp===part;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const addBtns=()=>players.querySelectorAll('select[data-amp]').forEach(s=>{const lab=s.closest('label');if(!lab||lab.nextElementSibling?.classList.contains('zamp'))return;const b=document.createElement('button');b.type='button';b.className='btn sm zamp';b.dataset.zamp=s.dataset.amp;b.textContent='Amp settings';b.title='Open this instrument\'s amp: Gain, Bass, Middle, Treble, Presence, Master, Reverb';lab.after(b)});
 new MutationObserver(()=>{addBtns();syncBtns();if(!X.W.hidden){tabs();if(!document.activeElement?.closest?.('#ampWin'))draw()}}).observe(players,{childList:true});addBtns();
 players.addEventListener('click',e=>{const b=e.target.closest('.zamp');if(!b)return;e.stopPropagation();const p=b.dataset.zamp;if(!X.W.hidden&&part===p)X.close();else open(p)},true);
 window.__ampWin={open,close:()=>X.close(),isOpen:()=>!X.W.hidden,part:()=>part};
}

/* Quick search (Ctrl+K): find any setting, panel or tab by name, in English or Swedish. Enter takes you there:
   the right tab opens, folded panels open, the control is scrolled into view, focused and flashes. Buttons in the top bar and tabs are run directly;
   any other button is only shown and focused (so a search never clears or changes anything by itself). */
const SV={eko:'echo',echo:'echo',reverb:'reverb',rumsklang:'reverb',klang:'reverb',efterklang:'reverb',trummor:'drum',trumma:'drum',trumset:'kit',bas:'bass',basen:'bass',gitarr:'guitar',rytmgitarr:'rhythm guitar',
 volym:'volume',ljud:'sound',effekter:'effects',effekt:'effects',spara:'save',öppna:'open',oppna:'open',tonart:'key',ackord:'chord',sväng:'swing',sving:'swing',takt:'bar',tempo:'tempo',mixa:'mix',spela:'play',
 inspelning:'record',spela_in:'record',spelain:'record',sång:'voice',sang:'voice',röst:'voice',rost:'voice',kör:'choir',kor:'choir',piano:'piano',orgel:'organ',tangenter:'keys',klaviatur:'keyboard',
 låt:'song',lat:'song',låtar:'song',stil:'style',genre:'genre',förvrängning:'distortion',forvrangning:'distortion',dist:'distortion',överstyrning:'overdrive',oktav:'octave',baklänges:'backwards',
 pedal:'pedal',pedaler:'pedalboard',förstärkare:'amp',forstarkare:'amp',kompressor:'compressor',utgång:'output',utgang:'output',huvudvolym:'master',solo:'solo',tysta:'mute',
 melodi:'melody',variation:'variation',fyllning:'fill',fills:'fill',virvel:'snare',bastrumma:'kick',hihat:'hat',cymbal:'crash',tema:'theme',teman:'theme',tidslinje:'timeline',utseende:'look',
 hjälp:'help',hjalp:'help',ångra:'undo',angra:'undo',exportera:'export',ny:'new',nytt:'new',idéer:'ideas',ideer:'ideas',groove:'groove',puls:'pulse',live:'live',looper:'loop',slinga:'loop',marsch:'march',marscher:'march',marschtrumma:'snare',säckpipa:'pipe',sackpipa:'pipe',säckpipor:'pipe',revelj:'reveille',tapto:'tattoo',vals:'waltz',genrer:'genre',trummaskin:'drum machine',trummaskinen:'drum machine',volca:'volca',låtlista:'song list',latlista:'song list',setlista:'song list',spellista:'song list',matcha:'match',härma:'match',harma:'match',synt:'synth',synth:'synth',synthar:'synth',syntar:'synth',ackord:'chord',trummor:'drum',trumma:'drum'};
function initSearch(){
 const D=document.createElement('div');D.className='qs';D.hidden=true;D.setAttribute('role','dialog');D.setAttribute('aria-label','Search');
 D.innerHTML='<div class="qs-box"><div class="qs-in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="text" placeholder="Search settings, panels, tabs… (English or Swedish)" aria-label="Search" spellcheck="false"><kbd>Esc</kbd></div><ul class="qs-l" role="listbox"></ul><p class="qs-f"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> go there · <kbd>Ctrl</kbd>+<kbd>K</kbd> open search</p></div>';
 document.body.append(D);
 const inp=D.querySelector('input'),ul=D.querySelector('.qs-l');let items=[],hits=[],sel=0,back=null;
 const txt=el=>{if(!el)return '';const c=el.cloneNode(true);c.querySelectorAll('b,svg,select,input,.tip,small').forEach(x=>x.remove());return c.textContent.replace(/\s+/g,' ').trim()};
 const modName=el=>{const m=el.closest('.mod,section.mod');const h=m?.querySelector(':scope>.mh,:scope>h2,:scope .mh');return h?txt(h).replace(/^\d\s*/,''):''};
 const partName=el=>{const pl=el.closest('.pl');return pl?txt(pl.querySelector('h3,.ph b,.ph'))?.split(' ').slice(0,3).join(' '):''};
 const tabOf=el=>{const t=document.querySelector('nav.tabs [data-tab].on');return t?.textContent||''};
 const build=()=>{const out=[],seen=new Set(),add=(o)=>{const k=o.name+'|'+o.ctx;if(!o.name||o.name.length<2||o.name.length>60||seen.has(k))return;seen.add(k);out.push(o)};
  document.querySelectorAll('nav.tabs [data-tab]').forEach(b=>add({name:b.textContent.trim(),ctx:'Tab',kind:'tab',el:b}));
  const top=document.querySelector('.top');top?.querySelectorAll('button').forEach(b=>{if(b.closest('[hidden]')||b.id==='play')return;add({name:(b.textContent.trim()||b.getAttribute('aria-label')||'').replace(/[▾…]/g,'').trim(),ctx:'Top bar',kind:'run',el:b})});
  document.querySelectorAll('.mod').forEach(m=>{const h=m.querySelector(':scope>.mh');if(!h||m.closest('[hidden]'))return;add({name:txt(h).replace(/^\d\s*/,''),ctx:'Panel',kind:'mod',el:m})});
  const ctx=el=>[partName(el),modName(el)].filter(Boolean).join(' · ');
  document.querySelectorAll('label.ctl,label.sel,.chs label,.lfxg .ctl').forEach(l=>{if(l.closest('[hidden],.zgone,.qs,#fxWin'))return;const c=l.querySelector('input,select,button,textarea');if(!c)return;
   const sp=l.querySelector(':scope>span');add({name:txt(sp||l),ctx:ctx(l),kind:'ctl',el:c})});
  document.querySelectorAll('label[for]').forEach(l=>{const c=document.getElementById(l.htmlFor);if(!c||l.closest('[hidden],.zgone,.qs'))return;add({name:txt(l),ctx:ctx(c),kind:'ctl',el:c})});
  document.querySelectorAll('.case button, .case select[aria-label], .case input[aria-label]').forEach(b=>{if(b.closest('[hidden],.zgone,.top,nav.tabs,.qs'))return;const n=b.tagName==='BUTTON'?(b.textContent.trim()||b.getAttribute('aria-label')||b.title):b.getAttribute('aria-label');if(!n||/^[\d\s.:%+−-]*$/.test(n))return;
   add({name:n.replace(/\s+/g,' ').slice(0,60),ctx:ctx(b),kind:'ctl',el:b})});
  /* every genre by name (Pipe band, Solo snare: tapto, Tango...): Enter picks that genre, as choosing it in the Genre list does */
  const gp=document.getElementById('preset');if(gp)[...gp.querySelectorAll('optgroup')].forEach(g=>{add({name:g.label,ctx:'Genre group: opens the Genre list',kind:'genre',el:gp});[...g.querySelectorAll('option')].forEach(o=>add({name:o.value,ctx:'Genre · '+g.label,kind:'genre',el:gp,v:o.value}))});
  /* the effects live in their own window: one entry per instrument, one per effect (opens the window on the instrument picked last) */
  const fp=document.getElementById('fxPart');if(fp&&window.__fxFor){[...fp.options].forEach(o=>add({name:'Effects: '+o.textContent.replace(/ \(.*\)$/,''),ctx:'Effects window',kind:'fx',part:o.value}));
   document.querySelectorAll('#lfx input[data-lfx]').forEach(r=>{const sp=r.closest('.ctl')?.querySelector(':scope>span');add({name:txt(sp),ctx:'Effects window · '+(fp.selectedOptions[0]?.textContent||''),kind:'fx',part:fp.value,k:r.dataset.lfx})})}
  return out};
 const norm=s=>s.toLowerCase().normalize('NFC');
 const terms=q=>norm(q).split(/\s+/).filter(Boolean).map(w=>[w,SV[w]||SV[w.replace(/[^a-zåäö]/g,'')]].filter(Boolean));
 const score=(it,T)=>{const n=norm(it.name),c=norm(it.ctx);let s=0;for(const alts of T){let best=-1;for(const w of alts){const i=n.indexOf(w);if(i===0)best=Math.max(best,30);else if(i>0)best=Math.max(best,n[i-1]===' '?22:12);else if(c.includes(w))best=Math.max(best,5)}if(best<0)return -1;s+=best}
  return s+(it.kind==='tab'?6:it.kind==='mod'?5:it.kind==='run'||it.kind==='fx'?4:it.kind==='genre'?3:0)-n.length/40};
 const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const render=()=>{const T=terms(inp.value);hits=T.length?items.map(it=>[score(it,T),it]).filter(x=>x[0]>=0).sort((a,b)=>b[0]-a[0]).slice(0,40).map(x=>x[1]):items.filter(i=>i.kind!=='ctl').slice(0,40);sel=Math.min(sel,Math.max(0,hits.length-1));
  ul.innerHTML=hits.length?hits.map((it,i)=>`<li role="option" data-i="${i}" aria-selected="${i===sel}"><span class="qs-k qs-${it.kind}">${it.kind==='tab'?'Tab':it.kind==='mod'?'Panel':it.kind==='run'?'Action':it.kind==='fx'?'Effect':it.kind==='genre'?'Genre':'Setting'}</span><b>${esc(it.name)}</b><small>${esc(it.ctx)}</small></li>`).join(''):'<li class="qs-none">Nothing found. Try another word.</li>';
  ul.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})};
 const shown=el=>el&&el.getClientRects().length>0&&!el.closest('.tabhide');
 const reveal=el=>{ /* open the tab, the folded panels and sections it sits in */
  if(el.closest('.tabhide')){for(const b of document.querySelectorAll('nav.tabs [data-tab]')){window.__tab?.(b.dataset.tab);if(!el.closest('.tabhide'))break}}
  for(let a=el.parentElement;a;a=a.parentElement){if(a.tagName==='DETAILS'&&!a.open)a.open=true;if(a.classList?.contains('closed')&&a.classList.contains('mod'))a.querySelector(':scope>.mh')?.click();if(a.classList?.contains('chs')&&a.classList.contains('fold'))a.querySelector('.cht')?.click()}};
 const flash=el=>{const t=el.closest('label,.ctl,.mod,.btn')||el;t.classList.add('qs-flash');setTimeout(()=>t.classList.remove('qs-flash'),1600)};
 const go=it=>{close();if(!it)return;const el=it.el;
  if(it.kind==='tab'){if(!el.classList.contains('on'))el.click();return}
  if(it.kind==='genre'){const gs=document.getElementById('pgroup'),sub=document.getElementById('pgenre');if(it.v){if(el.value!==it.v){el.value=it.v;el.dispatchEvent(new Event('change'))}(sub||el).focus();flash(sub||el)}else if(gs){gs.value=it.name;gs.dispatchEvent(new Event('change'));sub?.focus();flash(sub||gs)}else{el.focus();flash(el)}return}
  if(it.kind==='run'){el.click();return}
  if(it.kind==='fx'){window.__fxFor(it.part);if(it.k)requestAnimationFrame(()=>{const t=document.querySelector(`#fxWin .fxt[data-k="${it.k}"]`);if(t){t.scrollIntoView({block:'nearest'});t.querySelector('input')?.focus();flash(t)}});return}
  reveal(el);requestAnimationFrame(()=>{const tgt=it.kind==='mod'?el:el;if(!shown(tgt)){toast(`"${it.name}" is in a panel that is switched off. Open it from the View menu.`);return}
   const hb=Math.max(0,...[...document.querySelectorAll('nav.tabs,.top')].map(e=>{const r=e.getBoundingClientRect(),ps=getComputedStyle(e).position;return (ps==='sticky'||ps==='fixed')&&r.top<5?r.bottom:0}));
   const r=tgt.getBoundingClientRect();if(r.top<hb+10||r.bottom>innerHeight-10)scrollTo({top:Math.max(0,r.top+scrollY-hb-90),behavior:'smooth'});
   if(it.kind!=='mod')try{el.focus({preventScroll:true})}catch(e){}flash(it.kind==='mod'?el:el)})};
 const open=()=>{back=document.activeElement;items=build();inp.value='';sel=0;D.hidden=false;render();inp.focus()};
 const close=()=>{if(D.hidden)return;D.hidden=true};
 inp.addEventListener('input',()=>{sel=0;render()});
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(hits.length-1,sel+1);render()}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);render()}
  else if(e.key==='Enter'){e.preventDefault();go(hits[sel])}else if(e.key==='Escape'){e.preventDefault();close();back?.focus?.()}});
 ul.addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li)go(hits[+li.dataset.i])});
 D.addEventListener('mousedown',e=>{if(e.target===D)close()});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){e.preventDefault();e.stopPropagation();D.hidden?open():close()}},true);
 const host=document.getElementById('mixBtn')?.parentElement;if(host&&!document.getElementById('qsBtn')){const b=document.createElement('button');b.type='button';b.id='qsBtn';b.className='btn drtop qs-btn';b.title='Search for any setting, panel or tab (Ctrl+K)';b.setAttribute('aria-label','Search (Ctrl+K)');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Search';b.addEventListener('click',open);host.prepend(b)}
 window.__search={open,close};
}
let TT=null;function toast(m){if(!TT){TT=document.createElement('div');TT.className='p16toast';TT.setAttribute('role','status');document.body.append(TT)}TT.textContent=m;TT.classList.add('on');clearTimeout(TT._t);TT._t=setTimeout(()=>TT.classList.remove('on'),3500)}


/* Floating panels (Dary Dec 20: "med en stor skärm kan ha flytande fönster som går att lägga upp personligt över skärmen").
   Every zone and editor gets a ⧉ button in its header: the panel itself (same controls, same settings, live) moves into a window you can
   drag and resize anywhere; ✕ puts it back where it was. Which panels float, and where, is remembered (pulse16float, pulse16fl-<key>). */
function initFloat(){
 const mods=[...document.querySelectorAll('.flow3 .mod.zone,.flow3 .zdr,.zwide>.mod')].filter(m=>m.dataset.mod&&m.querySelector('.mh'));if(!mods.length)return false;
 let on={};try{on=JSON.parse(localStorage.getItem('pulse16float')||'{}')}catch(e){}
 const save=()=>{try{localStorage.setItem('pulse16float',JSON.stringify(on))}catch(e){}};
 const wins={};
 const float=(m,k,quiet)=>{let w=wins[k];const name=names[k]||(m.querySelector('.mh')?.textContent||k).replace(/[▾▸›⌄]/g,'').trim().replace(/^\d+\s*/,'');
  if(!w){w=wins[k]=mkWin({id:'flw-'+k,title:name,ls:'pulse16fl-'+k,w0:Math.min(900,Math.max(420,m.offsetWidth||600)),dx:40+Object.keys(wins).length*24,dy:80+Object.keys(wins).length*24,parts:false,esc:false,hint:'Drag the title bar to move, the corner to resize. ✕ puts the panel back in the page.'});w.W.classList.add('flwin')}
  const mark=document.createComment('float home '+k);m.before(mark);m.classList.add('floated');w.body.replaceChildren(m);
  w.onClose=()=>{if(mark.isConnected)mark.replaceWith(m);else homes[k]?.(m);m.classList.remove('floated');delete on[k];save()};w.show();on[k]=1;if(!quiet)save()};
 const homes={},reg={},names={};
 const add=(m,k,row,name,home)=>{if(!row||row.querySelector(':scope>.zfl'))return;reg[k]=m;homes[k]=home;if(name)names[k]=name;
  const b=document.createElement('button');b.type='button';b.className='zfl';b.textContent='⧉';b.title='Float: open this panel in its own window you can place anywhere';b.setAttribute('aria-label','Float '+k+' panel in its own window');
  const x=row.querySelector(':scope>.zx');x?x.before(b):row.append(b);
  b.addEventListener('click',e=>{e.stopPropagation();if(m.classList.contains('floated'))wins[k]?.close();else float(m,k)});
  if(on[k])float(m,k,true)};
 mods.forEach(m=>{const hd=m.querySelector('.mh');add(m,m.dataset.mod,(hd.closest('h2')||hd).parentElement)});
 /* the Workflow view (src/workflow.js) adds its steps and the step sequencer, and saves / loads whole layouts */
 window.__p16float={add,open:k=>{if(reg[k]&&!reg[k].classList.contains('floated'))float(reg[k],k)},close:k=>{if(reg[k]?.classList.contains('floated'))wins[k]?.close()},on:()=>Object.keys(on).filter(k=>reg[k]),keys:()=>Object.keys(reg)};
 return true}

/* Floating transport (Dary Dec 20: "play stopmodulen som ett flytande val liksom master volymen ut i mixern"): ⧉ next to Play opens a small
   window with Play/Stop, bar.beat, tempo and what Play starts (the song of the open tab, see main.js). Open state + place remembered. */
function initTpWin(){
 const pb=document.getElementById('play'),T=window.__p16transport;if(!pb||!T||document.getElementById('tpFlt'))return !!document.getElementById('tpFlt');
 const X=mkWin({id:'tpWin',title:'Transport',ls:'pulse16tpwin',w0:300,dx:40,dy:120,parts:false,esc:false,hint:'Space does the same. Play starts the song of the tab you are on.'});X.W.classList.add('flwin','tpwin');
 X.body.innerHTML='<div class="tpw"><button type="button" class="tpw-p" aria-label="Play or stop">▶</button><div class="tpw-i"><b class="tpw-pos">1.1</b><span class="tpw-bpm"></span><small class="tpw-own"></small></div></div>';
 const bp=X.body.querySelector('.tpw-p'),ps=X.body.querySelector('.tpw-pos'),bm=X.body.querySelector('.tpw-bpm'),ow=X.body.querySelector('.tpw-own');
 bp.addEventListener('click',()=>{T.toggle();setTimeout(tick,60)});
 let iv=0;const tick=()=>{const on=T.playing();bp.textContent=on?'■':'▶';bp.classList.toggle('on',on);ps.textContent=document.getElementById('lcdPos')?.textContent||'';bm.textContent=(document.getElementById('bpmv')?.textContent||'').trim()+' BPM';ow.textContent=on?'Playing':'Play starts: '+T.owner()};
 const b=document.createElement('button');b.type='button';b.className='zfl tpflt';b.id='tpFlt';b.textContent='⧉';b.title='Float the transport: Play/Stop in its own small window you can place anywhere';b.setAttribute('aria-label','Float the transport');
 const lcd=document.querySelector('.top .lcd');lcd?lcd.append(b):pb.after(b);
 const open=()=>{X.show();clearInterval(iv);iv=setInterval(tick,200);tick();try{localStorage.setItem('pulse16tpfloat','1')}catch(e){}};
 X.onClose=null;const cls=X.close;X.close=q=>{clearInterval(iv);try{localStorage.removeItem('pulse16tpfloat')}catch(e){}cls(q)};X.W._close=()=>X.close();X.W.querySelector('.fxw-x').onclick=e=>{e.stopImmediatePropagation();X.close()};
 b.addEventListener('click',()=>X.W.hidden?open():X.close());
 if(localStorage.getItem('pulse16tpfloat'))open();return true}

/* the row name sits level with the first control of its row, whatever its height (see polish.css "Drum toolbar rows") */
function initGlbl(){const G=[...document.querySelectorAll('.bar .grp:has(>.glbl)')];if(!G.length)return false;
 const fit=g=>{const l=g.querySelector(':scope>.glbl'),f=[...g.children].find(c=>c!==l&&c.offsetParent);if(!l||!f)return;
  const t=f.matches('select,button,input')?f:(f.querySelector('select,button,input:not([type=checkbox])')||f),r=t.getBoundingClientRect(),gr=g.getBoundingClientRect();
  if(r.height)g.style.setProperty('--gly',Math.round(r.top-gr.top+r.height/2)+'px')};
 const ro=new ResizeObserver(es=>es.forEach(e=>fit(e.target)));G.forEach(g=>{ro.observe(g);fit(g)});return true}
let fxw=false,flo=false,tpw=false,glb=false;function boot(){if(!glb)try{glb=initGlbl()}catch(e){glb=true;console.warn('row names',e)}if(!tpw)try{tpw=initTpWin()}catch(e){tpw=true;console.warn('transport window',e)}if(!flo)try{flo=initFloat()}catch(e){flo=true;console.warn('float',e)}if(!fxw){fxw=true;try{initFxWin()}catch(e){console.warn('fx window',e)}try{initPedWin()}catch(e){console.warn('pedal window',e)}try{initAmpWin()}catch(e){console.warn('amp window',e)}}if(P()?.pos){initTransport();setTimeout(()=>{try{initSearch()}catch(e){console.warn('search',e)}},200)}else setTimeout(boot,300)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

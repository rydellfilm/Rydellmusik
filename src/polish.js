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
 const met=document.createElement('canvas');met.id='lcdMeter';met.width=10;met.height=30;met.title='Master level (left and right). Red = clipping';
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
 let an=null,buf=null,lastBar=-1,lastTxt='',pk=[0,0],hold=[0,0],clip=0,raf=0,last=0;
 const mkMeter=()=>{if(an)return;const p=P(),ac=p?.ctx?.(),m=p?.master?.();if(!ac||!m)return;try{const sp=ac.createChannelSplitter(2);m.connect(sp);an=[0,1].map(i=>{const a=ac.createAnalyser();a.fftSize=512;sp.connect(a,i);return a});buf=new Float32Array(512)}catch(e){an=null}};
 const sigTxt=bl=>bl===12?'3/4':bl===24?'6/8':bl===16?'4/4':`${bl/4}/4`;
 const drawMeter=()=>{const W=met.width,H=met.height;cx.clearRect(0,0,W,H);const w=(W-2)/2;
  for(let i=0;i<2;i++){let v=0;if(an){an[i].getFloatTimeDomainData(buf);for(let k=0;k<buf.length;k++){const a=Math.abs(buf[k]);if(a>v)v=a}}
   if(v>=.999)clip=performance.now();pk[i]=Math.max(v,pk[i]*.86);hold[i]=Math.max(pk[i],hold[i]-.006);
   const db=x=>x>0?Math.max(0,Math.min(1,(20*Math.log10(x)+48)/48)):0,h=db(pk[i])*H,hh=db(hold[i])*H,x=i*(w+2);
   cx.fillStyle='rgba(255,255,255,.08)';cx.fillRect(x,0,w,H);
   const g=cx.createLinearGradient(0,H,0,0);g.addColorStop(0,'#3ddc6a');g.addColorStop(.72,'#c9e84a');g.addColorStop(.9,'#ffb020');g.addColorStop(1,'#ff3b30');
   cx.fillStyle=g;cx.fillRect(x,H-h,w,h);if(hh>1){cx.fillRect(x,H-hh,w,1)}}
  met.classList.toggle('clip',performance.now()-clip<1500)};
 const frame=t=>{const p=P();if(!p?.playing?.()){raf=0;idle();return}raf=requestAnimationFrame(frame);if(document.hidden||t-last<33)return;last=t;
  const o=p.pos?.();if(o){const st=Math.max(0,o.step),beatLen=o.bl===24?6:4,tx=`${o.bar+1}.${Math.floor(st/beatLen)+1}`;if(tx!==lastTxt){pv.textContent=tx;lastTxt=tx}
   if(o.bar!==lastBar){lastBar=o.bar;sg.textContent=sigTxt(o.bl);const c=p.chordOf?.(o.bar)||'–';ch.textContent=c}}
  drawMeter()};
 const idle=()=>{pv.textContent='1.1';lastTxt='';lastBar=-1;ch.textContent='–';pk=[0,0];hold=[0,0];cx.clearRect(0,0,met.width,met.height);drawMeter();lcd.classList.remove('run');
  try{const p=P();const bl=p?.barDur&&p?.bpm?Math.round(p.barDur()/(60/p.bpm()/4)):16;sg.textContent=sigTxt(bl)}catch(e){}};
 const go=()=>{if(raf)return;mkMeter();lcd.classList.add('run');lastBar=-1;raf=requestAnimationFrame(frame)};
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

function boot(){if(P()?.pos)initTransport();else setTimeout(boot,300)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

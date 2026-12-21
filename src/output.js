// Audio output: pick where the sound goes (built-in speakers, Bluetooth headphones/speakers,
// USB interface...) with AudioContext.setSinkId, and cast to a Wi-Fi speaker or TV via the
// browser's own Cast feature. Bluetooth pairing itself happens in Windows settings.
export function initOutput(api){
 const $=id=>document.getElementById(id),sel=$('outDev'),btn=$('outCast'),msg=$('outMsg');if(!sel)return;
 const supported=typeof AudioContext!=='undefined'&&'setSinkId' in AudioContext.prototype;
 let want=localStorage.getItem('pulse16sink')||'';
 const say=t=>{msg.textContent=t};

 async function list(){
  if(!navigator.mediaDevices?.enumerateDevices){sel.innerHTML='<option>Default</option>';sel.disabled=true;return}
  const devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications');
  const named=devs.some(d=>d.label);
  sel.innerHTML='<option value="">Default output</option>'+devs.map((d,i)=>`<option value="${d.deviceId}">${d.label||'Output '+(i+1)}</option>`).join('')+(named?'':'<option value="?names">Show device names…</option>');
  sel.value=devs.some(d=>d.deviceId===want)?want:'';
 }
 async function apply(id,byUser){
  const ac=api.ctx();if(!ac||!supported)return;
  try{await ac.setSinkId(id||'');say(id?'Playing on '+(sel.selectedOptions[0]?.textContent||'the chosen output'):'')}
  catch(e){sel.value='';if(byUser){say('That output could not be used. Is it connected?');want='';localStorage.removeItem('pulse16sink')}
   else say('Your chosen output is not connected right now, so the sound plays on the default. It switches back when it is connected.')} // keep the choice: Bluetooth headphones are often still off when the app starts
 }
 sel.addEventListener('change',async()=>{
  if(sel.value==='?names'){ // browsers only show device names after a one-time microphone permission; the mic is closed straight away
   try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop())}catch(e){say('Without that permission the browser only offers the default output. You can still pick the output in Windows.')}
   await list();return}
  want=sel.value;want?localStorage.setItem('pulse16sink',want):localStorage.removeItem('pulse16sink');api.init();apply(want,true);
 });
 navigator.mediaDevices?.addEventListener?.('devicechange',()=>list().then(()=>{if(!want)return;if(sel.value!==want)say('The chosen output was disconnected. Playing on the default.');else apply(want)}));
 btn.addEventListener('click',()=>{
  say('Wi-Fi: in Chrome, open the ⋮ menu → Cast… → choose your speaker or TV (Sources: Cast tab). The whole app plays there, with about a second of delay.');
 });
 /* takes, stems and other players on the page (<audio>) follow the same output as the app; otherwise they play on the Windows default and seem silent */
 const media=e=>{const m=e.target;if(!(m instanceof HTMLMediaElement)||!m.setSinkId)return;const id=sel.value&&sel.value!=='?names'?sel.value:'';if(m.sinkId!==id)m.setSinkId(id).catch(()=>{})};
 document.addEventListener('play',media,true);document.addEventListener('loadedmetadata',media,true);
 if(!supported){sel.disabled=true;say('This browser cannot switch outputs. Use Chrome or Edge, or pick the output in Windows.')}
 /* the browser only sets the buffer when the sound starts, so a change waits for a reload */
 {const b=$('outBuf'),v=localStorage.getItem('p16lat')||'';if(b){if(v&&![...b.options].some(o=>o.value===v))b.add(new Option('Own setting: '+v,v));b.value=v;
  b.addEventListener('change',()=>{b.value?localStorage.setItem('p16lat',b.value):localStorage.removeItem('p16lat');say('Press F5 to use the new sound buffer.')})}}
 list();
 return {applySaved:()=>{if(want)apply(want)}};
}

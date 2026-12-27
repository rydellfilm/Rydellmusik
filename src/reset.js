// Reset per instrument (Dary, Dec 23 2026: "måste ha en reset för varje instrument som återställer instrument till standard utan filter och andra inställningar").
// Every band part, the drum kit, each single drum and every keyboard synth has its own Reset. It touches only that instrument.
// Goes back to standard: amp (the one the sound comes with, or none), tone, reverb, effects, pedals, octave, tempo against the song, note length,
// playing technique, mixer channel (EQ, compressor, colour, sends, pan, mute, solo) and level (the genre's own level for that part).
// Stays: which instrument it is, on/off, what it plays (Plays, written notes, themes) and everything about the other instruments.
// Band and drums: one Ctrl+Z brings it all back. The synths keep their sounds outside the song, so there the button itself becomes Undo.
import './reset.css';

/* api: see initReset(...) in main.js */
export function initReset(api){
 const $=id=>document.getElementById(id),put=(id,v)=>{const e=$(id);if(e)e.value=v};
 const drop=(S,k,id)=>{if(S[k]&&id in S[k]){S[k]={...S[k]};delete S[k][id]}};
 /* controls that are only filled in when the app starts: they show S again (after a reset, and after Ctrl+Z) */
 const sync=()=>setTimeout(show,0); /* the band cards are out of the page while they are drawn again */
 function show(){const S=api.S();
  for(const id of ['bass','gtr','ep','harp','vox']){const r=$('nlen-'+id);if(r){const v=(S.nlen||{})[id]||100;r.value=v;const b=$('nlenL-'+id);if(b)b.textContent=v===100?'as played':v<100?`short ${v}%`:`held ${v}%`}}
  document.querySelectorAll('[data-rate]').forEach(e=>{e.value=S.rate?.[e.dataset.rate]||'style'});
  put('gtech',S.gtech||'normal');put('strum',S.strum??12);if($('strl'))$('strl').textContent=(S.strum??12)+' ms';
  put('gbend',S.gbend||'style');put('loct',S.loct||'0');put('l2oct',S.l2oct||'0');put('lharm',S.lharm||'off');
  put('dgate',S.dgate||0);if($('dgl'))$('dgl').textContent=S.dgate?S.dgate+'%':'off';put('fvol',S.fvol??100);if($('fvl'))$('fvl').textContent=(S.fvol??100)+'%';
  put('dstick',S.dstick||'sticks');if($('snoff'))$('snoff').checked=!!S.snoff;api.soloUi();
  $('fxPart')?.dispatchEvent(new Event('change',{bubbles:true})); /* the Effects and Pedals windows draw the part again */
  window.__mixer?.rebuild?.()}
 /* one undo step of its own, however fast it follows another change */
 const step=(name,fn)=>{api.step();fn();api.save();api.step();sync();api.toast(name+' is back to its standard sound. Ctrl+Z undoes it')};

 /* its own tempo and place in time, also as the song from Play a song uses the channel */
 const time=id=>{for(const k of ['tfeel','tmv'])for(const x of [id,'song:@'+id])drop(api.S(),k,x)};

 function part(id,name){const S=api.S(),role=api.role(id);
  step(name,()=>{api.pedOff(id);
   S.fx={...S.fx,[id]:{drive:50,tone:50,rev:0}};
   api.resetAmp(id);
   drop(S,'ampKeep',id);S.rig='';
   if(id==='harp'){S.lfx={};S.loct='0';S.l2oct='0';S.lharm='off';S.gbend='style'}else{drop(S,'sfx',id);drop(S,'soct',id)}
   if(id==='gtr'){S.gtech='normal';S.strum=12}if(role==='ep')delete S.rot;
   for(const k of ['ped','nlen','rate','oamp','acab'])drop(S,k,id);time(id);
   drop(S,'mx',id);S.bvol[id]=api.stdVol(id);
   api.applyPart(id)});
  api.hear(id)}

 function kit(){const S=api.S();
  step('The drum kit',()=>{drop(S,'mx','drums');time('drums');
   for(const t of api.tracks())clean(t.id);
   S.vol=api.stdDrums();S.fat=0;S.room=0;S.dgate=0;S.fvol=100;S.dstick='sticks';S.snoff=false;delete S.mic;S.dvol=api.stdVol('drums'); /* fat = Drum punch, dgate = the 80s gate: both shape the kit's sound */
   api.applyDrums()})}
 function clean(id){const S=api.S(),i=api.tracks().findIndex(t=>t.id===id);if(S.dmx?.[id]?.s)api.drumSolo(i,false);const d=S.dmx?.[id];if(d){delete d.p;if(!Object.keys(d).length)drop(S,'dmx',id)}} /* a drum you took out of the beat stays out */
 function drum(id){const S=api.S(),i=api.tracks().findIndex(t=>t.id===id);if(i<0)return;
  step(api.tracks()[i].n,()=>{clean(id);S.vol[i]=api.stdDrums()[i];api.applyDrums()})}
 /* any other mixer channel (a stem, a song part, a synth track): its strip back to flat */
 function channel(id,name){step(name||'The channel',()=>{drop(api.S(),'mx',id);time(id);api.applyDrums()})}

 /* one listener for every Reset button in the cards, the Drums header and the mixer */
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-reset],[data-resetd]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.resetd){drum(b.dataset.resetd);return}
  const id=b.dataset.reset;if(id==='drums')kit();else if(api.has(id))part(id,b.dataset.name||id);else channel(id,b.dataset.name)},true);
 return {part,kit,drum,channel,sync}}

/* Reset for a synth panel. o: {name, get(): state, put(state), std(): the state as the sound was made}. The panel redraws itself, so the
   button is put back by at(host) and its label follows what the next press does: Reset, or Undo right after a reset */
export function synthReset(o){let was=null,now='';const js=()=>JSON.stringify(o.get());
 const b=document.createElement('button');b.type='button';b.className='btn synrst';
 const paint=()=>{if(was&&js()!==now)was=null;const t=was?'Undo reset':'Reset';if(b.textContent!==t){b.textContent=t;b.title=was?`Bring back ${o.name} as you had set it`:`${o.name}: back to the sound as it was made, without your knob changes and added effects`}};
 b.addEventListener('click',e=>{e.stopPropagation();paint();if(was){const w=was;was=null;o.put(w)}else{const w=JSON.parse(js());o.put(o.std());was=w;now=js()}paint()});
 for(const t of ['input','change','pointerup','keyup','wheel'])document.addEventListener(t,()=>{if(was)setTimeout(paint,60)},{passive:true});
 paint();return {el:b,at(host,after){if(!host||host.contains(b))return;after?after.after(b):host.append(b);paint()}}}

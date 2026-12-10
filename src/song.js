// Song import: load a MIDI file or uncompressed MusicXML sheet music, assign each part
// to a band member or the drums, and play it with the app's own recorded instruments.
import {Midi} from '@tonejs/midi';

const SLOTS=[['off','Off'],['bass','Bass'],['gtr','Rhythm guitar'],['ep','Electric piano'],['harp','Lead'],['drums','Drums']];
// General MIDI drum notes to the app's drum tracks
const GM={35:'kick',36:'kick',37:'rim',38:'snare',40:'snare',39:'clap',42:'ch',44:'ch',46:'oh',
 41:'lt',43:'lt',45:'lt',47:'ht',48:'ht',50:'ht',49:'crash',57:'crash',52:'crash',55:'crash',51:'ride',53:'ride',59:'ride',
 56:'cb',54:'sh',69:'sh',70:'sh',82:'sh',60:'conga',61:'conga',62:'conga',63:'conga',64:'conga',75:'rim'};

function guessSlot(p){
 if(p.drum)return 'drums';
 const g=p.program;
 if(g>=32&&g<=39)return 'bass';
 if(g>=24&&g<=31)return 'gtr';
 if(g<=23)return 'ep';
 const n=(p.name||'').toLowerCase();
 if(/bass|bas\b/.test(n))return 'bass';
 if(/guit|gitarr/.test(n))return 'gtr';
 if(/piano|key|organ|orgel/.test(n))return 'ep';
 if(/drum|perc|trum/.test(n))return 'drums';
 return 'harp';
}

function fromMidi(buf){
 const m=new Midi(buf);
 const parts=m.tracks.filter(t=>t.notes.length).map(t=>({
  name:t.name||t.instrument?.name||'Track',program:t.instrument?.number||0,drum:t.channel===9||t.instrument?.percussion,
  notes:t.notes.map(n=>({t:n.time,d:Math.max(.05,n.duration),m:n.midi,v:n.velocity}))}));
 return {name:m.name||'',bpm:Math.round(m.header.tempos[0]?.bpm||120),parts};
}

// Minimal MusicXML reader: parts, pitches, durations, chords, rests, backup/forward, tempo, ties.
function fromXml(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror')||!doc.querySelector('part'))throw new Error('not musicxml');
 const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 let bpm=+(doc.querySelector('sound[tempo]')?.getAttribute('tempo')||doc.querySelector('per-minute')?.textContent||100);
 const spq=60/bpm;const names={};
 doc.querySelectorAll('score-part').forEach(sp=>{names[sp.id]={name:sp.querySelector('part-name')?.textContent||sp.id,
  program:+(sp.querySelector('midi-program')?.textContent||1)-1,drum:+(sp.querySelector('midi-channel')?.textContent||0)===10}});
 const parts=[];
 doc.querySelectorAll('part').forEach(part=>{
  const info=names[part.id]||{name:part.id,program:0};let div=1,pos=0,last=0;const notes=[];const open={};
  part.querySelectorAll('measure').forEach(meas=>{
   for(const el of meas.children){
    if(el.tagName==='attributes'){const d=el.querySelector('divisions');if(d)div=+d.textContent}
    else if(el.tagName==='backup')pos-=+el.querySelector('duration').textContent/div;
    else if(el.tagName==='forward')pos+=+el.querySelector('duration').textContent/div;
    else if(el.tagName==='note'){
     const dur=+(el.querySelector('duration')?.textContent||0)/div,chord=el.querySelector('chord'),start=chord?last:pos;
     if(el.querySelector('grace')){continue}
     const p=el.querySelector('pitch'),u=el.querySelector('unpitched');
     if(p||u){
      const st=(p||u).querySelector(p?'step':'display-step').textContent,oc=+(p||u).querySelector(p?'octave':'display-octave').textContent,al=+(p?.querySelector('alter')?.textContent||0);
      const m=12*(oc+1)+STEP[st]+al,ties=[...el.querySelectorAll('tie')].map(x=>x.getAttribute('type'));
      if(ties.includes('stop')&&open[m]){open[m].d+=dur*spq;if(!ties.includes('start'))delete open[m]}
      else{const n={t:start*spq,d:dur*spq,m,v:.75};notes.push(n);if(ties.includes('start'))open[m]=n}
     }
     if(!chord){last=pos;pos+=dur}
    }
    else if(el.tagName==='direction'){const s=el.querySelector('sound[tempo]');if(s&&!notes.length)bpm=+s.getAttribute('tempo')}
   }
  });
  if(notes.length)parts.push({...info,drum:info.drum||!!part.querySelector('unpitched'),notes});
 });
 return {name:doc.querySelector('work-title')?.textContent||doc.querySelector('movement-title')?.textContent||'',bpm:Math.round(bpm),parts};
}

export function initSong(api){
 const $=id=>document.getElementById(id);
 let song=null,playing=false,timer=null,t0=0,pos=0,idx=[],len=0,rate=1;
 const ui=$('songUi');if(!ui)return;
 const msg=t=>{$('songMsg').textContent=t};

 function renderParts(){
  if(!song){$('songParts').innerHTML='';$('songPlay').disabled=true;return}
  $('songPlay').disabled=false;
  $('songParts').innerHTML=song.parts.map((p,i)=>`<label class="sp"><span>${esc(p.name)}<small>${p.notes.length} notes</small></span>
   <select data-sp="${i}">${SLOTS.map(([v,l])=>`<option value="${v}"${p.slot===v?' selected':''}>${l}</option>`).join('')}</select></label>`).join('');
 }
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 async function load(f){
  stop();msg('Reading '+f.name+'…');
  try{
   const isXml=/\.(musicxml|xml)$/i.test(f.name);
   if(/\.mxl$/i.test(f.name))throw new Error('mxl');
   song=isXml?fromXml(await f.text()):fromMidi(await f.arrayBuffer());
   if(!song.parts.length)throw new Error('empty');
   song.parts.forEach(p=>{p.slot=guessSlot(p);p.notes.sort((a,b)=>a.t-b.t)});
   len=Math.max(...song.parts.map(p=>p.notes.at(-1).t+p.notes.at(-1).d));
   $('songName').textContent=(song.name||f.name.replace(/\.[^.]+$/,''))+` · ${song.bpm} BPM · ${fmt(len)}`;
   msg('');renderParts();
  }catch(e){
   song=null;renderParts();$('songName').textContent='';
   msg(e.message==='mxl'?'Compressed .mxl is not supported yet. Export as uncompressed MusicXML (.musicxml) or MIDI.':'That file could not be read. Use a MIDI file (.mid) or MusicXML (.musicxml).');
  }
 }
 const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

 function schedule(){
  const ac=api.ctx();if(!ac||!playing)return;
  const now=(ac.currentTime-t0)*rate,ahead=now+.25*rate;
  song.parts.forEach((p,i)=>{
   if(p.slot==='off'){return}
   while(idx[i]<p.notes.length&&p.notes[idx[i]].t<ahead){
    const n=p.notes[idx[i]++];if(n.t<now-.05)continue;
    const t=t0+n.t/rate;
    if(p.slot==='drums'){const tr=GM[n.m];if(tr)api.drum(tr,t,n.v)}
    else api.note(p.slot,n.m,t,n.d/rate,n.v);
   }
  });
  $('songPos').value=Math.min(1000,now/len*1000);$('songTime').textContent=fmt(Math.min(now,len))+' / '+fmt(len);
  if(now>len+.5){if($('songLoop').checked){seek(0)}else stop()}
 }
 function seek(sec){
  const ac=api.ctx();t0=ac.currentTime+.08-sec/rate;
  idx=song.parts.map(p=>{let k=0;while(k<p.notes.length&&p.notes[k].t<sec)k++;return k});
 }
 function play(){
  if(!song)return;api.stopMain();api.init();const ac=api.ctx();ac.resume();api.preload();
  playing=true;seek(pos);timer=setInterval(schedule,25);schedule();
  $('songPlay').textContent='Stop song';$('songPlay').classList.add('on');
 }
 function stop(){
  if(playing){const ac=api.ctx();pos=Math.max(0,Math.min(len,(ac.currentTime-t0)*rate));if(pos>=len-.1)pos=0}
  playing=false;clearInterval(timer);
  $('songPlay').textContent='Play song';$('songPlay').classList.remove('on');
 }

 $('songFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)load(f);e.target.value=''});
 $('songPick').addEventListener('click',()=>$('songFile').click());
 ui.addEventListener('dragover',e=>{e.preventDefault();ui.classList.add('drag')});
 ui.addEventListener('dragleave',()=>ui.classList.remove('drag'));
 ui.addEventListener('drop',e=>{e.preventDefault();ui.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)load(f)});
 $('songPlay').addEventListener('click',()=>{playing?stop():play()});
 $('songParts').addEventListener('change',e=>{const i=e.target.dataset.sp;if(i!=null)song.parts[i].slot=e.target.value});
 $('songRate').addEventListener('input',e=>{const was=playing;if(was)stop();rate=e.target.value/100;$('songRateL').textContent=e.target.value+'%';if(was)play()});
 $('songPos').addEventListener('input',e=>{if(!song)return;pos=e.target.value/1000*len;if(playing)seek(pos);else $('songTime').textContent=fmt(pos)+' / '+fmt(len)});
 $('play').addEventListener('click',()=>{if(playing)stop()},true);
 renderParts();
 return {stop};
}

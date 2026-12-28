// The Remix tab: one clear path from an imported song to a new mix (Dary, Dec 12).
// 1 Song (open a file or pick a recorded/opened one) > 2 Split into tracks (4 or 6, singers lead/backing)
// > 3 Keep the split as one file (.p16stems) > 4 Choose which tracks go into the Mixer
// > 5 Your band plays along (genre, tempo, key, chords) > 6 Export (WAV, MP3, M4A, WebM, MIDI).
// It drives the same songs, stems and Remix desk as Record audio (src/recorder.js, src/remix.js): nothing is duplicated,
// the chosen song's stem player and desk are moved into this tab while it is chosen here.
import {unzip} from './formats.js';

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sidOf=song=>'stem-'+[...song].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36)+'-'; /* the same strip ids as recorder.js */

function css(){const s=document.createElement('style');s.textContent=`
.flow .fsteps{display:flex;flex-direction:column;gap:2px;margin:4px 0 10px}
.flow .fst{display:grid;grid-template-columns:34px 170px 1fr;gap:10px;align-items:center;padding:9px 10px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}
.flow .fst.off{opacity:.45}.flow .fst.need{border-color:#9fb4ff;background:rgba(159,180,255,.08)}.flow .fst.need .fn{border-color:#9fb4ff;color:#9fb4ff}.flow .fst.done .fn{background:#3fb950;color:#111;border-color:#3fb950}
.flow .fn{width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.3);display:grid;place-items:center;font-weight:600;font-size:13px}
.flow .ft{font-weight:600}.flow .ft small{display:block;font-weight:400;color:var(--dim,#9aa);font-size:11.5px;margin-top:2px}
.flow .fc{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:13px}.flow .fc select{max-width:340px}.flow #flAud{height:32px;max-width:340px}
.flow .fc .st{color:var(--dim,#9aa);font-size:12px;background:none!important;border:0!important;box-shadow:none!important;padding:0!important}.flow .fmx label{display:inline-flex;gap:5px;align-items:center}
.flow .fws{margin-top:8px}.flow .fws:empty::before{content:'The chosen song\\'s tracks and the Remix desk appear here.';color:var(--dim,#9aa);font-size:12.5px}
@media (max-width:700px){.flow .fst{grid-template-columns:30px 1fr}.flow .fc{grid-column:1/-1}}`;document.head.append(s)}

/* ---------- a plain zip (stored), enough for WAV files and a JSON ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=~0;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return ~c>>>0};
async function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 for(const [name,data] of files){const nb=enc.encode(name),d=data instanceof Uint8Array?data:new Uint8Array(await data.arrayBuffer()),c=crc32(d);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nb.length,true);
  parts.push(h,nb,d);const e=new DataView(new ArrayBuffer(46));e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint32(16,c,true);e.setUint32(20,d.length,true);e.setUint32(24,d.length,true);e.setUint16(28,nb.length,true);e.setUint32(42,off,true);
  cd.push(e,nb);off+=30+nb.length+d.length;await new Promise(r=>setTimeout(r,0))}
 const cdl=cd.reduce((a,x)=>a+x.byteLength,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdl,true);end.setUint32(16,off,true);
 return new Blob([...parts,...cd,end],{type:'application/zip'})}

function init(){const R=window.__rec,cs=document.querySelector('.case'),rec=document.querySelector('[data-mod=rec]');
 if(!R||!window.__addTab||!cs||!rec){setTimeout(init,300);return}css();
 const sec=document.createElement('section');sec.className='mod flow';sec.dataset.mod='flow';sec.id='flowUi';
 sec.innerHTML=`<div class="dhead"><h2><span class="mh" style="cursor:default">Remix a song</span></h2></div><div class="mb">
 <div class="fsteps">
  <div class="fst" data-s="1"><span class="fn">1</span><span class="ft">Song<small>Open a file, or pick one you recorded</small></span><span class="fc">
   <select id="flSong" aria-label="Song"></select><button class="btn sm" type="button" id="flOpen">Open audio file…</button><input type="file" id="flFile" accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a" hidden>
   <button class="btn sm" type="button" id="flPkgOpen" title="Open a split you saved before (.p16stems): its tracks and remix settings">Open saved split…</button><input type="file" id="flPkgFile" accept=".p16stems,.zip" hidden><span class="st" id="flSongSt"></span><audio id="flAud" controls preload="metadata" hidden title="Listen to check that it is the right song"></audio></span></div>
  <div class="fst" data-s="2"><span class="fn">2</span><span class="ft">Split into tracks<small>Each instrument and the singing on its own track</small></span><span class="fc">
   <select id="flSix" aria-label="How many tracks"><option value="all">Every instrument on its own track (slow: 5 to 10 times the song's length)</option><option value="4">4 tracks: vocals, drums, bass, other</option><option value="6">6 tracks: vocals, drums, bass, guitar, piano, other</option><option value="hq">6 tracks, cleanest: least leakage (BS-RoFormer, slow: about 5× the song's length)</option></select>
   <button class="btn sm" type="button" id="flSep">Separate</button><span class="st" id="flSepSt"></span></span></div>
  <div class="fst" data-s="3"><span class="fn">3</span><span class="ft">Keep the split<small>One file with every track and your remix settings</small></span><span class="fc">
   <button class="btn sm" type="button" id="flPkgSave">Save split as file (.p16stems)</button><span class="st" id="flPkgSt">The split is also kept in the app (newest 4 songs).</span></span></div>
  <div class="fst" data-s="4"><span class="fn">4</span><span class="ft">Into the mixer<small>The whole split or only the tracks you pick</small></span><span class="fc fmx"><span id="flMx"></span><button class="btn sm" type="button" id="flMxAll">All</button><button class="btn sm" type="button" id="flMxOpen">Open mixer</button></span></div>
  <div class="fst" data-s="5"><span class="fn">5</span><span class="ft">Your band plays along<small>In the song's tempo, key and chords</small></span><span class="fc">
   <label><input type="checkbox" id="flFol"> Band plays along</label><label>Genre <select id="flGenre" aria-label="Genre"></select></label><span class="st">Pick the band's parts (Drums, Bass, Keys, Lead…) in the Remix desk below.</span></span></div>
  <div class="fst" data-s="6"><span class="fn">6</span><span class="ft">Listen and export<small>A new mix of everything you hear</small></span><span class="fc">
   <button class="btn sm" type="button" id="flPlay">▶ Play remix</button><select id="flFmt" aria-label="Export format"></select><button class="btn sm" type="button" id="flExp">Export new mix</button><span class="st" id="flExpSt"></span></span></div>
 </div>
 <div class="fws" id="flWs"></div></div>`;
 rec.after(sec);
 const $=id=>sec.querySelector('#'+id),ws=$('flWs');
 let cur=null,home=null,ph=null; /* the chosen song (its .take element) and where its stems box normally lives */
 const songs=()=>R.songs().filter(li=>!li.classList.contains('stem'));
 function giveBack(){if(!cur||!home)return;const b=ws.querySelector(':scope > .stems');if(b){ph?.remove();home.append(b)}home=null;ph=null}
 function bring(li){if(!li)return;const b=li.querySelector(':scope > .stems');if(!b||!b.childElementCount)return;home=li;ph=document.createElement('p');ph.className='edited';ph.innerHTML='These stems are open in the Remix tab. <button class="btn sm" type="button">Show them here</button>';
  ph.querySelector('button').onclick=()=>{giveBack();cur=null;fill();refresh()};li.append(ph);ws.append(b)} /* moved, not copied: one player, one desk */
 function desk(){return cur?._sp?.desk?.()||null}
 function fill(){const L=songs(),sel=$('flSong'),keep=cur&&L.includes(cur)?L.indexOf(cur):-1;
  const h='<option value="">Choose a song…</option>'+L.map((li,i)=>`<option value="${i}">${esc(li._name||li.querySelector('b')?.textContent||'Song')}</option>`).join('');if(sel._h!==h){sel.innerHTML=h;sel._h=h}if(document.activeElement!==sel)sel.value=keep>=0?keep:'';sel._L=L} /* rebuilt only when the list changes, so an open list never jumps */
 /* a song already split in Record audio is used as it is, also after a restart and when the same song is opened again: never split twice (Dary, Dec 28) */
 let opening=null,note='';
 const busyOf=li=>/Separating/.test(li?.querySelector('.stems')?.textContent||'');
 function useSaved(){const li=cur;if(!li||li._sp||!li._openStems||li._asked||busyOf(li)||sec.offsetParent===null)return;li._asked=true;opening=li;li._openStems().finally(()=>{if(opening===li)opening=null;refresh()})}
 async function twin(li){if(li._sp||li._openStems||busyOf(li)||li._twin)return;li._twin=true;const t=await R.splitTwin(li).catch(()=>null);if(t&&cur===li&&!li._sp&&!busyOf(li)){pick(t);note=`This song was already split as "${t._name}", so that one is used. `;refresh()}}
 function pick(li){if(li===cur){refresh();return}note='';if(li)li._asked=li._twin=false;giveBack();cur=li||null;if(cur?._sp)bring(cur);refresh();if(cur?._sp){mixApply();setTimeout(()=>cur?._sp?.remix?.(),0)}else if(cur)setTimeout(()=>{if(cur===li)twin(li)},300)}
 function refresh(){useSaved();fill();const li=cur,sp=li?._sp,d=desk(),ready=!!d?.ready?.();
  const st=(n,done,on)=>{const e=sec.querySelector(`.fst[data-s="${n}"]`);e.classList.toggle('done',!!done);e.classList.toggle('off',!on)};
  const busy=busyOf(li);
  st(1,!!li,true);st(2,!!sp,!!li);st(3,!!sp,!!sp);st(4,!!sp,!!sp);st(5,!!d?.following?.(),ready);st(6,false,ready);
  $('flSongSt').textContent=li?'':'Songs you open or record in Record audio are listed here too.';sec.querySelector('.fst[data-s="1"]').classList.toggle('need',!li);{const a=$('flAud'),u=li?.querySelector('audio')?.src||'';if(a.dataset.u!==u){a.pause();a.dataset.u=u;if(u)a.src=u;else a.removeAttribute('src')}a.hidden=!u} /* play the chosen song right here, to check it is the right one (Dary, Dec 19) */ /* no song yet: step 1 is lit, so the grey steps below are not a mystery (Dary, Dec 19 "allt utgråat") */
  $('flSep').disabled=!li||busy||opening===li;$('flSep').textContent=sp?'Separate again':li?._openStems?'Open the saved split':'Separate';
  let sp0=null;try{sp0=JSON.parse(li?.dataset.sep||'null')}catch(e){}const fm=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
  $('flSepSt').textContent=!li?'Choose a song in step 1 first.':busy?(sp0?(sp0.q?`Waiting for the split before it to finish… ${fm(sp0.el)} gone`:`Separating… ${Math.floor(sp0.pct*100)} % · ${fm(sp0.el)} gone${sp0.pct>.03?` · about ${fm(sp0.el*(1-sp0.pct)/sp0.pct)} left`:' · getting ready'}`):'Separating…'):opening===li?'Already split: opening its tracks…':sp?`${note}Already split, nothing to wait for. ${sp.stems.length} tracks: ${sp.stems.map(s=>s.name.replace(/ \(.*\)$/,'')).join(', ')}. Two singers? In the desk below, "Split vocals" puts lead and backing on their own tracks, linked as one group.`:'';
  ['flPkgSave','flMxAll','flMxOpen'].forEach(k=>$(k).disabled=!sp);$('flFol').disabled=!ready;$('flFol').checked=!!d?.following?.();['flPlay','flExp','flFmt','flGenre'].forEach(k=>$(k).disabled=!ready);
  $('flPlay').textContent=d?.playing?.()?'■ Stop':'▶ Play remix';
  mixList()}
 /* 4: tracks in the mixer */
 const mxKey=()=>'pulse16flowmx:'+(cur?._sp?.song||'');
 function mixList(){const sp=cur?._sp,el=$('flMx');if(!sp){el.innerHTML='';el._h='';return}let off=[];try{off=JSON.parse(localStorage.getItem(mxKey())||'[]')}catch(e){}
  const h=sp.stems.map(s=>`<label><input type="checkbox" data-mxk="${esc(s.k)}"${off.includes(s.k)?'':' checked'}> ${esc(s.name.replace(/ \(.*\)$/,''))}</label>`).join(' ');if(el._h!==h){el.innerHTML=h;el._h=h}}
 function mixSet(k,on){const sp=cur?._sp;if(!sp)return;const s=sp.stems.find(x=>x.k===k),M=window.__mixer,id=sidOf(sp.song)+k;if(!s?.mx||!M)return;
  try{if(on)M.addStrip({id,name:s.name.replace(/ \(.*\)$/,''),node:s.mx,group:'Stems'});else M.removeStrip?.(id)}catch(e){}
  let off=[];try{off=JSON.parse(localStorage.getItem(mxKey())||'[]')}catch(e){}off=off.filter(x=>x!==k);if(!on)off.push(k);localStorage.setItem(mxKey(),JSON.stringify(off))}
 function mixApply(){const sp=cur?._sp;if(!sp)return;let off=[];try{off=JSON.parse(localStorage.getItem(mxKey())||'[]')}catch(e){}off.forEach(k=>{try{window.__mixer?.removeStrip?.(sidOf(sp.song)+k)}catch(e){}})}
 /* a track left out of the mixer still plays: the mixer just has no strip for it (its sound goes straight on, like before the mixer existed) */
 $('flMx').addEventListener('change',e=>{const k=e.target.dataset?.mxk;if(k!=null)mixSet(k,e.target.checked)});
 $('flMxAll').onclick=()=>{cur?._sp?.stems.forEach(s=>mixSet(s.k,true));mixList()};
 $('flMxOpen').onclick=()=>{const M=window.__mixer;(M?.open||M?.show)?.call(M)};
 /* 1: the song */
 $('flSong').onchange=e=>{const li=e.target._L?.[+e.target.value];pick(li||null)};
 $('flOpen').onclick=()=>$('flFile').click();
 $('flFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('flSongSt').textContent='Reading '+f.name+'…';const li=await R.open(f,true);if(li){$('flSongSt').textContent='';const was=li._sp||li._openStems;pick(li);if(was){note=`This song was already split as "${li._name}", so that one is used. `;refresh()}}else $('flSongSt').textContent=`"${f.name}" could not be read as audio. Try WAV, MP3, FLAC or OGG.`};
 /* 2: split */
 $('flSep').onclick=async()=>{const li=cur;if(!li)return;if(!li._sp&&li._openStems){$('flSepSt').textContent='Opening the saved split…';await li._openStems();return}
  giveBack();cur=li;R.separate(li,/^(all|hq)$/.test($('flSix').value)?$('flSix').value:$('flSix').value==='6');setTimeout(refresh,300)};
 /* 3: keep the split as one file */
 $('flPkgSave').onclick=async()=>{const sp=cur?._sp;if(!sp)return;const b=$('flPkgSave');b.disabled=true;$('flPkgSt').textContent='Packing the tracks…';
  try{const files=sp.stems.map(s=>[`${s.k}.wav`,R.toWav(s.buf)]),meta={app:'Pulse 16',kind:'split',v:1,name:sp.label,stems:sp.stems.map(s=>({k:s.k,name:s.name,file:`${s.k}.wav`})),remix:JSON.parse(localStorage.getItem('pulse16rmx:'+sp.song)||'null')};
   files.unshift(['song.json',new TextEncoder().encode(JSON.stringify(meta,null,1))]);const z=await zip(files),a=document.createElement('a');a.href=URL.createObjectURL(z);a.download=`${sp.label}.p16stems`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
   $('flPkgSt').textContent=`Saved "${sp.label}.p16stems" (${(z.size/1e6).toFixed(0)} MB). Open it again with "Open saved split…".`}catch(e){$('flPkgSt').textContent='The file could not be made: '+(e.message||e)}finally{b.disabled=false}};
 $('flPkgOpen').onclick=()=>$('flPkgFile').click();
 $('flPkgFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('flSongSt').textContent='Opening '+f.name+'…';
  try{const fs=await unzip(await f.arrayBuffer()),meta=JSON.parse(new TextDecoder().decode(await fs['song.json']()));if(meta.kind!=='split')throw new Error('not a saved split');
   window.__p16?.init?.();const ac=window.__p16.ctx();const stems=[];for(const s of meta.stems){const d=await fs[s.file]();stems.push({k:s.k,name:s.name,buf:await ac.decodeAudioData(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength))})}
   let name=meta.name||f.name.replace(/\.[^.]+$/,'');if(meta.remix&&!localStorage.getItem('pulse16rmx:'+name))localStorage.setItem('pulse16rmx:'+name,JSON.stringify(meta.remix));
   const li=await R.addSong(name,stems);$('flSongSt').textContent='';pick(li)}catch(x){$('flSongSt').textContent=`"${f.name}" could not be opened: ${x.message||x}`}};
 /* 5: band */
 const gsel=document.getElementById('preset');
 function genres(){const g=$('flGenre');if(!gsel){g.closest('label').hidden=true;return}g.innerHTML=gsel.innerHTML;g.value=gsel.value}
 genres();gsel?.addEventListener('change',()=>{$('flGenre').value=gsel.value});
 $('flGenre').onchange=e=>{if(!gsel)return;gsel.value=e.target.value;gsel.dispatchEvent(new Event('change',{bubbles:true}));const d=desk();if(d?.following?.()&&d.playing?.())setTimeout(()=>d.follow(true),50)};
 $('flFol').onchange=e=>{desk()?.follow(e.target.checked);setTimeout(refresh,50)};
 /* 6: listen and export */
 const FMT={wav:'WAV',mp3:'MP3',m4a:'MP4 audio (M4A)',webm:'WebM (Opus)',mid:'MIDI (drums and band)'};
 $('flFmt').innerHTML=Object.entries(FMT).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
 $('flPlay').onclick=()=>{const d=desk();if(!d)return;if(d.playing())d.stop();else d.play();setTimeout(refresh,100)};
 $('flExp').onclick=()=>{const d=desk();if(!d)return;const ef=ws.querySelector('[data-efmt]');if(ef){ef.value=$('flFmt').value;ef.dispatchEvent(new Event('change',{bubbles:true}))}d.export($('flFmt').value);$('flExpSt').textContent='See the Remix desk below for progress.';setTimeout(refresh,100)};
 /* keep in step with Record audio */
 window.addEventListener('takenames',refresh);
 window.addEventListener('stemsready',()=>{if(!cur&&sec.offsetParent!==null)pick(R.current());else if(sec.offsetParent!==null&&cur&&cur._sp&&cur.querySelector(':scope > .stems')?.childElementCount){bring(cur);mixApply();setTimeout(()=>cur?._sp?.remix?.(),0)}refresh()});
 new MutationObserver(()=>{if(cur&&!cur.isConnected){giveBack();cur=null}clearTimeout(fill._t);fill._t=setTimeout(refresh,120)}).observe(document.getElementById('recList')||rec,{childList:true,subtree:true});
 sec.addEventListener('click',()=>setTimeout(refresh,150));ws.addEventListener('change',()=>setTimeout(refresh,150));
 window.__flowAuto=li=>{if(li?.isConnected&&(!cur||li._sp||li._openStems))pick(li);if(!cur){const L=songs();if(L.length)pick(L[0])}return !!cur}; /* Record audio's step buttons: the newest song is chosen when none is */
 /* the stems box is in Remix only while Remix is open; in Record audio it stays under its song (Dary, Dec 19: Separate must not take you to Remix) */
 const sync=()=>{const on=sec.offsetParent!==null;if(!on&&home)giveBack();else if(on&&cur?._sp&&!home)bring(cur)};document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab]'))setTimeout(()=>{sync();if(!cur&&sec.offsetParent!==null){const li=R.current();if(li)pick(li)}},0)}); /* the song you just split in Record audio is already chosen */
 setInterval(()=>{sync();if(sec.offsetParent!==null)refresh()},1000); /* the desk finishes listening, playing stops… the steps follow */
 window.__addTab('flow','Remix',sec,'Remix a song: split it into tracks, mix them, let your band play along, export a new mix');
 refresh()}
init();

/* Song list (Dary, Dec 20: "kan man spara inställningarna per låt i en låtlista" ... "bygg en sån som sparar och laddar in från en fil").
   A list of songs for a gig or a rehearsal. Every song in the list keeps all of its settings, exactly like a song file from Save as
   (src/saveas.js: the whole app state + the loaded song with its band settings). Click a song and the app switches to it at once.
   The whole list is saved to ONE file (<name>.p16list) and opened again from it. The list is also kept in the browser between visits.
   Changes you make after switching to a song from the list are kept in that song when you switch to another one (Keep my changes, on by default). Adding a song never changes the one before it.
   Switching stops what plays first and then loads the next song in one go, so nothing glitches or plays half-loaded. */
export function initSetlist(){
 const $=id=>document.getElementById(id);
 const P=()=>window.__p16,SF=()=>window.__songFile;
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
 const FSO=typeof window.showOpenFilePicker==='function',FSS=typeof window.showSaveFilePicker==='function';
 const safe=n=>{let s=String(n).normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/\s+/g,' ').trim().replace(/[. ]+$/,'').slice(0,80);if(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s))s+='-list';return s||'Song list'};
 /* ---- kept between visits: the list itself and the file it came from (same database as Save as) ---- */
 const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const hGet=async k=>{try{const d=await db();return await new Promise(r=>{const q=d.transaction('h').objectStore('h').get(k);q.onsuccess=()=>r(q.result??null);q.onerror=()=>r(null)})}catch(e){return null}};
 const hPut=async(k,v)=>{try{const d=await db();d.transaction('h','readwrite').objectStore('h').put(v,k)}catch(e){}};
 /* L: the list. cur: the song that is on now (-1: none from the list). dirty: changed since it was saved to its file */
 let L={name:'My song list',songs:[]},cur=-1,live=false,dirty=false,FH=null,KEEP=localStorage.getItem('pulse16listkeep')!=='0',ME=false,pend=0;
 const store=()=>{clearTimeout(pend);pend=setTimeout(()=>hPut('setlist',{L,cur,dirty}),300)};

 /* ---- the button in the top bar (after Open song…) and the panel ---- */
 const btn=document.createElement('button');btn.className='btn drtop';btn.type='button';btn.id='setlistBtn';btn.textContent='Song list';
 btn.title='Song list: your songs for a gig, each with all its own settings. Click a song to switch to it. The whole list saves to one file.';
 {const o=$('openSongBtn');if(o)o.after(btn);else($('mixBtn')?.parentElement||document.querySelector('.top'))?.append(btn)}
 const st=document.createElement('style');st.textContent=`.stl{position:fixed;top:12px;right:12px;bottom:12px;z-index:150;width:min(380px,calc(100*var(--vw) - 24px));display:flex;flex-direction:column;gap:10px;background:#1d1f23;border:1px solid #474c54;border-radius:14px;padding:14px 14px 12px;box-shadow:0 20px 50px -10px #000;color:var(--ink,#eee)}
.stl[hidden]{display:none}.stl .hd{display:flex;gap:8px;align-items:center}.stl .hd input{flex:1;min-width:0;font:inherit;font-size:17px;font-weight:600;padding:5px 8px;border-radius:8px;border:1px solid transparent;background:transparent;color:inherit}
.stl .hd input:hover,.stl .hd input:focus{border-color:#474c54;background:#121316}.stl .row{display:flex;gap:6px;flex-wrap:wrap}.stl .row .btn{flex:1 1 auto}
.stl ol{list-style:none;margin:0;padding:0;overflow:auto;flex:1;display:flex;flex-direction:column;gap:4px;min-height:60px}
.stl li{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:6px;padding:4px 6px;border-radius:9px;background:#26292e;border:1px solid #33373e}
.stl li.on{border-color:#3fae63;background:#1f3326}.stl li.drag{opacity:.45}.stl li.over{box-shadow:0 -2px 0 #3fae63 inset}
.stl li .n{color:var(--dim,#aaa);text-align:right;font-variant-numeric:tabular-nums;cursor:grab}.stl li .go{all:unset;cursor:pointer;padding:6px 4px;border-radius:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
.stl li .go:focus-visible{outline:2px solid #3fae63}.stl li.on .go{font-weight:700}.stl li .ed{display:flex;gap:2px}.stl li .ed .btn{padding:3px 7px;min-width:0;font-size:13px}
.stl li input{font:inherit;font-size:15px;padding:4px 6px;border-radius:6px;border:1px solid #474c54;background:#121316;color:inherit;min-width:0}
.stl .empty{color:var(--dim,#aaa);font-size:14px;padding:10px 4px;line-height:1.45}.stl .nav{display:grid;grid-template-columns:1fr 1fr;gap:6px}.stl .nav .btn{font-size:15px;padding:9px}
.stl .msg{min-height:1.3em;font-size:13px;margin:0;color:var(--dim,#aaa)}.stl .msg.warn{color:#ffcf8a}.stl .msg.bad{color:#ff9b9b}.stl label.kp{font-size:13px;color:var(--dim,#aaa);display:flex;gap:6px;align-items:center}
.stl .fl{border-top:1px solid #33373e;padding-top:8px}.stl .dot{color:#ffcf8a}`;document.head.append(st);
 const pn=document.createElement('div');pn.className='stl';pn.id='setlist';pn.hidden=true;pn.setAttribute('role','dialog');pn.setAttribute('aria-label','Song list');
 pn.innerHTML=`<div class="hd"><input type="text" id="stlName" maxlength="80" aria-label="Name of the song list" title="The list's name (click to change it)"><span class="dot" id="stlDirty" title="Changed since you last saved the list to its file" hidden>●</span><button type="button" class="btn sm" id="stlClose" title="Close (the list stays)">✕</button></div>
 <div class="row"><button type="button" class="btn on" id="stlAdd" title="Put the song that is on now, with all its settings, last in the list">+ Add this song</button><button type="button" class="btn" id="stlAddFiles" title="Put songs you saved with Save as (.pulse16 files) in the list">+ Add song files…</button></div>
 <ol id="stlList" aria-label="Songs"></ol>
 <div class="nav"><button type="button" class="btn" id="stlPrev">◀ Previous</button><button type="button" class="btn" id="stlNext">Next ▶</button></div>
 <label class="kp"><input type="checkbox" id="stlKeep"> Keep my changes in the song when I switch to another</label>
 <div class="row fl"><button type="button" class="btn sm" id="stlNew" title="Start an empty list (the one you have now stays in its file if you saved it)">New list</button><button type="button" class="btn sm" id="stlOpen" title="Open a song list file (.p16list)">Open list…</button><button type="button" class="btn sm" id="stlSave" title="Save the whole list, every song with its settings, to one file">Save list</button><button type="button" class="btn sm" id="stlSaveAs" title="Save the list to a new file with its own name">Save list as…</button></div>
 <p class="msg" id="stlMsg" role="status"></p>`;
 document.body.append(pn);
 const ol=$('stlList'),nmI=$('stlName'),msgEl=$('stlMsg');
 const say=(t,c='')=>{msgEl.textContent=t;msgEl.className='msg'+(c?' '+c:'')};
 pn.addEventListener('keydown',e=>{if(window.__typing?.(e.target)){e.stopPropagation();if(e.key==='Escape'){e.preventDefault();e.target.blur()}}}); /* typing a name never reaches the app's shortcuts */
 pn.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)}); /* Space keeps playing / stopping after a click */
 const toggle=on=>{pn.hidden=on===undefined?!pn.hidden:!on;btn.classList.toggle('on',!pn.hidden);if(!pn.hidden)render()};
 btn.addEventListener('click',()=>toggle());$('stlClose').addEventListener('click',()=>toggle(false));
 $('stlKeep').checked=KEEP;$('stlKeep').addEventListener('change',e=>{KEEP=e.target.checked;localStorage.setItem('pulse16listkeep',KEEP?'1':'0')});
 nmI.addEventListener('change',()=>{const v=nmI.value.trim();if(v&&v!==L.name){L.name=v;changed()}else nmI.value=L.name});
 const changed=()=>{dirty=true;store();render()};

 /* ---- the songs ---- */
 const snap=()=>({state:P().state(),song:SF()?.get?.()||null,vox:SF()?.vox?.()||undefined});
 const vSig=v=>v?[v.name,v.at,v.vol,v.on,v.data?.length].join('|'):'';
 const same=(a,b)=>JSON.stringify(a.state)===JSON.stringify(b.state)&&JSON.stringify(a.song)===JSON.stringify(b.song)&&vSig(a.vox)===vSig(b.vox);
 function defName(){const s=window.__saveAs?.name?.()||SF()?.name?.()||'';let n=s||`Song ${L.songs.length+1}`,k=2;while(L.songs.some(x=>x.name===n))n=`${s||'Song'} ${k++}`;return n}
 function keepCur(){if(!KEEP||!live||cur<0||!L.songs[cur])return; /* only a song you switched to from the list: while you build the list, adding never overwrites the song before */try{const s=snap(),e=L.songs[cur];if(!same(s,e)){e.state=s.state;e.song=s.song;e.vox=s.vox;dirty=true}}catch(e){console.warn('Song list keep',e)}}
 function add(){let s;try{s=snap()}catch(e){say('The settings could not be read: '+(e.message||e),'bad');return}
  L.songs.push({name:defName(),...s});cur=L.songs.length-1;live=false;changed();say(`"${L.songs[cur].name}" is in the list as number ${cur+1}. Click its name to rename it.`);
  requestAnimationFrame(()=>ol.lastElementChild?.scrollIntoView({block:'nearest'}))}
 function go(i){const e=L.songs[i];if(!e)return;keepCur();
  try{SF()?.stop?.();ME=true;P().openState(e.state);SF()?.set?.(clone(e.song),e.vox);window.__saveAs?.named?.(e.name,0);cur=i;live=true;store();render();
   say(`${i+1}. ${e.name}`);toast(`Song ${i+1} of ${L.songs.length}: ${e.name}`)}
  catch(err){console.warn('Song list',err);say('That song could not be opened: '+(err.message||err),'bad')}finally{ME=false}}
 /* a song opened some other way (Open song…, undo of a switch) is not the list's song any more */
 {const p=P();if(p?.openState){const o=p.openState;p.openState=st=>{if(!ME&&cur>=0){cur=-1;live=false;store();if(!pn.hidden)render()}return o(st)}}}
 function move(i,j){if(j<0||j>=L.songs.length||i===j)return;const [x]=L.songs.splice(i,1);L.songs.splice(j,0,x);
  if(cur===i)cur=j;else if(i<cur&&j>=cur)cur--;else if(i>cur&&j<=cur)cur++;changed()}
 let delAsk=-1;
 function del(i){if(delAsk!==i){delAsk=i;say(`Press ✕ again to take "${L.songs[i].name}" out of the list.`,'warn');render();return}
  delAsk=-1;const [x]=L.songs.splice(i,1);if(cur===i){cur=-1;live=false}else if(cur>i)cur--;changed();say(`"${x.name}" is out of the list (what plays now did not change).`)}
 function update(i){try{const s=snap();L.songs[i].state=s.state;L.songs[i].song=s.song;L.songs[i].vox=s.vox;changed();say(`"${L.songs[i].name}" now has the settings you have on now.`)}catch(e){say('The settings could not be read: '+(e.message||e),'bad')}}
 let ren=-1;
 function render(){nmI.value=L.name;$('stlDirty').hidden=!dirty;
  if(!L.songs.length){ol.innerHTML=`<li class="empty" style="display:block;background:none;border:0">The list is empty. Set up a song the way you want it and press <b>+ Add this song</b>, or add songs you saved with Save as. Then click a song to switch to it.</li>`}
  else ol.innerHTML=L.songs.map((s,i)=>`<li data-i="${i}" draggable="${ren===i?'false':'true'}" class="${i===cur?'on':''}"><span class="n" title="Drag to move">${i+1}</span>${ren===i?`<input type="text" maxlength="80" value="${esc(s.name)}" aria-label="New name">`:`<button type="button" class="go" title="Switch to this song">${i===cur?'▶ ':''}${esc(s.name)}</button>`}
   <span class="ed"><button type="button" class="btn sm" data-a="up" title="Move up" ${i?'':'disabled'}>↑</button><button type="button" class="btn sm" data-a="dn" title="Move down" ${i<L.songs.length-1?'':'disabled'}>↓</button><button type="button" class="btn sm" data-a="upd" title="Store the settings you have on now in this song">⟳</button><button type="button" class="btn sm" data-a="ren" title="Rename">✎</button><button type="button" class="btn sm${delAsk===i?' off':''}" data-a="del" title="Take out of the list">✕</button></span></li>`).join('');
  $('stlPrev').disabled=!L.songs.length||cur===0;$('stlNext').disabled=!L.songs.length||cur>=L.songs.length-1;
  const ri=ren>=0&&ol.querySelector('li input');if(ri){ri.focus();ri.select();const fin=ok=>{if(ren<0)return;const i=ren;ren=-1;const v=ri.value.trim();if(ok&&v&&v!==L.songs[i].name){L.songs[i].name=v;changed()}else render()};
   ri.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fin(true)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(false)}});ri.addEventListener('blur',()=>fin(true))}}
 ol.addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;const i=+li.dataset.i,a=e.target.closest('[data-a]')?.dataset.a;
  if(a!=='del'&&delAsk>=0){delAsk=-1;say('')}
  if(e.target.closest('.go'))go(i);else if(a==='up')move(i,i-1);else if(a==='dn')move(i,i+1);else if(a==='upd')update(i);else if(a==='del')del(i);else if(a==='ren'){ren=i;render()}});
 let dragI=-1;
 ol.addEventListener('dragstart',e=>{const li=e.target.closest('li[data-i]');if(!li)return;dragI=+li.dataset.i;li.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragI))});
 ol.addEventListener('dragover',e=>{if(dragI<0)return;const li=e.target.closest('li[data-i]');if(!li)return;e.preventDefault();ol.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));li.classList.add('over')});
 ol.addEventListener('drop',e=>{const li=e.target.closest('li[data-i]');if(dragI<0||!li)return;e.preventDefault();const i=dragI;dragI=-1;move(i,+li.dataset.i)});
 ol.addEventListener('dragend',()=>{dragI=-1;render()});
 $('stlAdd').addEventListener('click',add);
 $('stlPrev').addEventListener('click',()=>go(cur<0?0:cur-1));$('stlNext').addEventListener('click',()=>go(cur<0?0:cur+1));

 /* ---- song files from Save as into the list ---- */
 const fin=document.createElement('input');fin.type='file';fin.multiple=true;fin.accept='.pulse16,.p16list,application/json';fin.hidden=true;document.body.append(fin);
 let finMode='songs';
 fin.addEventListener('change',async()=>{const fs=[...fin.files];fin.value='';if(finMode==='list'){if(fs[0])openListFile(fs[0],null)}else addFiles(fs)});
 async function addFiles(fs){let n=0,bad=[];for(const f of fs){try{const d=JSON.parse(await f.text());
   if(d?.app==='Pulse 16'&&d.type==='setlist'&&Array.isArray(d.songs)){for(const s of d.songs)if(s?.state){L.songs.push({name:s.name||`Song ${L.songs.length+1}`,state:s.state,song:s.song||null});n++}continue}
   if(d?.app!=='Pulse 16'||!d.state)throw 0;L.songs.push({name:d.name||f.name.replace(/\.pulse16$/i,''),state:d.state,song:d.song||null});n++}catch(e){bad.push(f.name)}}
  if(n)changed();say(`${n} song${n===1?'':'s'} added to the list.${bad.length?` Not Pulse 16 song files: ${bad.join(', ')}.`:''}`,bad.length?'warn':'')}
 $('stlAddFiles').addEventListener('click',async()=>{
  if(FSO){try{const songsDir=await hGet('songs');const o={id:'pulse16songs',multiple:true,types:[{description:'Pulse 16 song',accept:{'application/json':['.pulse16']}}]};if(songsDir)o.startIn=songsDir;
   const hs=await window.showOpenFilePicker(o);addFiles(await Promise.all(hs.map(h=>h.getFile())))}catch(e){if(e.name!=='AbortError')say('Those files could not be opened: '+(e.message||e),'bad')}return}
  finMode='songs';fin.click()});

 /* ---- the whole list in one file ---- */
 const doc=()=>({app:'Pulse 16',type:'setlist',v:1,name:L.name,saved:new Date().toISOString(),songs:L.songs.map(s=>({name:s.name,state:s.state,song:s.song}))});
 async function writeTo(h){const p=await h.queryPermission?.({mode:'readwrite'});if(p&&p!=='granted'&&await h.requestPermission({mode:'readwrite'})!=='granted')throw new Error('Pulse 16 may not write to that file');
  const w=await h.createWritable();await w.write(new Blob([JSON.stringify(doc())],{type:'application/json'}));await w.close()}
 async function save(as){keepCur();if(!L.songs.length){say('There are no songs in the list to save yet.','warn');return}
  if(!FSS){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(doc())],{type:'application/json'}));a.download=safe(L.name)+'.p16list';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
   dirty=false;store();render();say(`Saved "${safe(L.name)}.p16list" in Downloads.`);return}
  try{let h=as?null:FH;if(!h){const o={id:'pulse16lists',suggestedName:safe(L.name)+'.p16list',types:[{description:'Pulse 16 song list',accept:{'application/json':['.p16list']}}]};const sd=await hGet('songs');if(FH)o.startIn=FH;else if(sd)o.startIn=sd;h=await window.showSaveFilePicker(o)}
   await writeTo(h);FH=h;hPut('setlistFile',h);const nm=h.name.replace(/\.p16list$/i,'');if(as&&nm&&nm!==L.name)L.name=nm;dirty=false;store();render();
   say(`Saved the list "${L.name}" with ${L.songs.length} song${L.songs.length===1?'':'s'} in ${h.name}.`);toast(`Song list saved: ${h.name}`)}
  catch(e){if(e.name!=='AbortError')say('The list could not be saved: '+(e.message||e),'bad')}}
 $('stlSave').addEventListener('click',()=>save(false));$('stlSaveAs').addEventListener('click',()=>save(true));
 const unsavedOk=()=>!dirty||!L.songs.length||confirmAsk();
 let askT=0;function confirmAsk(){if(Date.now()-askT<6000){askT=0;return true}askT=Date.now();say('The list has changes that are not saved to its file. Press again to go on anyway, or Save list first.','warn');return false}
 $('stlNew').addEventListener('click',()=>{if(!unsavedOk())return;keepCur();L={name:'My song list',songs:[]};cur=-1;live=false;dirty=false;FH=null;hPut('setlistFile',null);store();render();say('A new, empty list. What plays now did not change.')});
 function openDoc(d,h,fname){if(d?.app!=='Pulse 16'||d.type!=='setlist'||!Array.isArray(d.songs))return false;
  L={name:d.name||(fname||'Song list').replace(/\.p16list$/i,''),songs:d.songs.filter(s=>s?.state).map((s,i)=>({name:s.name||`Song ${i+1}`,state:s.state,song:s.song||null}))};
  cur=-1;live=false;dirty=false;FH=h||null;hPut('setlistFile',FH);store();toggle(true);say(`Opened "${L.name}" with ${L.songs.length} song${L.songs.length===1?'':'s'}. Click a song to switch to it.`);return true}
 async function openListFile(f,h){try{const d=JSON.parse(await f.text());if(!openDoc(d,h,f.name))say('That is not a Pulse 16 song list file.','bad')}catch(e){say('That is not a Pulse 16 song list file.','bad')}}
 $('stlOpen').addEventListener('click',async()=>{if(!unsavedOk())return;
  if(FSO){try{const o={id:'pulse16lists',types:[{description:'Pulse 16 song list',accept:{'application/json':['.p16list']}}]};const sd=await hGet('songs');if(FH)o.startIn=FH;else if(sd)o.startIn=sd;
   const [h]=await window.showOpenFilePicker(o);if(h)openListFile(await h.getFile(),h)}catch(e){if(e.name!=='AbortError')say('That file could not be opened: '+(e.message||e),'bad')}return}
  finMode='list';fin.click()});

 function toast(t){let el=$('kbToast');if(!el){el=document.createElement('div');el.id='kbToast';el.className='toast';document.body.append(el)}el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),Math.max(1400,t.length*45))}
 /* back from the last visit */
 Promise.all([hGet('setlist'),hGet('setlistFile')]).then(([s,h])=>{if(s?.L?.songs){L=s.L;cur=Math.min(s.cur??-1,L.songs.length-1);dirty=!!s.dirty}if(h)FH=h;render()});
 window.__setlist={scan:f=>L.songs.filter(e=>f(e.state,e.song)).map(e=>e.name),open:()=>toggle(true),close:()=>toggle(false),add,go,next:()=>go(cur<0?0:cur+1),prev:()=>go(cur<0?0:cur-1),openDoc,openListFile,save,
  list:()=>({name:L.name,cur,dirty,songs:L.songs.map(s=>s.name)}),doc};
}

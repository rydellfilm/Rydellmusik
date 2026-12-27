/* Save as / Open song (Dary, Dec 20: "vill kunna spara och då få en fil att lyssna på och en fil att kunna importera och jobba vidare med.
   filerna ska sparas i egen mapp med låtens namn. låtens namn skapas manuellt med spara som").
   Save as asks for the song's name and writes a folder with that name in the songs folder Dary picks once:
     <name>/<name>.wav (or .mp3)  the whole song to listen to, recorded from the app's master output
     <name>/<name>.pulse16        every setting, loop, arrangement and the loaded song with its band settings; Open song brings it all back
   Save writes the song file again under the same name; Open song lists the songs in the folder; New song asks to save first (Dary, Dec 22: "är fortfarande inte på det klara hur jag
   väljer att skapa ny låt och spara t ex blues comp som jag är nöjd med"). The name and whether anything changed since the last save show in the top bar.
   The folder is picked with Chrome's folder picker and remembered (IndexedDB). Without that picker (other browsers) both files are downloaded. */
export function initSaveAs(){
 const $=id=>document.getElementById(id);
 const P=()=>window.__p16,SF=()=>window.__songFile;
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const FS=typeof window.showDirectoryPicker==='function';
 /* ---- the songs folder, remembered between visits ---- */
 const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const hGet=async k=>{try{const d=await db();return await new Promise(r=>{const q=d.transaction('h').objectStore('h').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})}catch(e){return null}};
 const hPut=async(k,v)=>{try{const d=await db();d.transaction('h','readwrite').objectStore('h').put(v,k)}catch(e){}};
 let ROOT=null;hGet('songs').then(h=>{if(h&&!ROOT){ROOT=h;folderInfo()}});
 async function allowed(h){try{if(await h.queryPermission({mode:'readwrite'})==='granted')return true;return await h.requestPermission({mode:'readwrite'})==='granted'}catch(e){return false}}
 async function pickRoot(){const h=await window.showDirectoryPicker({id:'pulse16songs',mode:'readwrite',startIn:ROOT||'music'});ROOT=h;await hPut('songs',h);folderInfo();return h}
 async function root(){if(ROOT&&await allowed(ROOT))return ROOT;return pickRoot()}
 /* a name Windows accepts as a folder and file name */
 const safe=n=>{let s=String(n).normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/\s+/g,' ').trim().replace(/[. ]+$/,'').slice(0,80);if(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s))s+='-song';return s};

 /* ---- buttons: in the top bar next to the Mixer, and in the Song tab next to Export WAV ---- */
 const mk=(id,t,tip)=>{const b=document.createElement('button');b.className='btn drtop';b.type='button';b.id=id;b.textContent=t;b.title=tip;return b};
 const chip=document.createElement('span');chip.id='songChip';chip.innerHTML='<b></b><small></small>';
 const bNew=mk('newSongBtn','New song…','Start a new song. You are asked first if what you have now is not saved');
 const bQuick=mk('saveSongBtn','Save','Save this song under its name (Ctrl+S): drums, band, sounds, chords and parts. Find it again under Open song');
 const bSave=mk('saveAsBtn','Save as…','Save the song with its own name (Ctrl+Shift+S): a folder with a sound file to listen to and a song file to open and keep working on');
 const bOpen=mk('openSongBtn','Open song…','Open a song you saved with Save as (the .pulse16 file in its folder) and keep working on it');
 {const host=$('mixBtn')?.parentElement||document.querySelector('.top');host?.append(chip,bNew,bQuick,bSave,bOpen)}
 {const ex=$('expMidi');if(ex){const b=mk('songSaveAs','Save song as…',bSave.title);b.classList.remove('drtop');ex.after(b);b.addEventListener('click',()=>open())}}
 bSave.addEventListener('click',()=>open());bOpen.addEventListener('click',()=>songs());bQuick.addEventListener('click',()=>quick());bNew.addEventListener('click',()=>newSong());

 /* ---- the Save as box ---- */
 const st=document.createElement('style');st.textContent=`.sav{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(0,0,0,.55)}.sav[hidden]{display:none}
.sav>form{width:min(520px,calc(100vw - 24px));background:#1d1f23;border:1px solid #474c54;border-radius:14px;padding:18px 20px;box-shadow:0 20px 50px -10px #000;display:grid;gap:12px;color:var(--ink,#eee)}
.sav h3{margin:0;font-size:18px}.sav label{display:grid;gap:4px;font-size:13px;color:var(--dim,#aaa)}.sav input[type=text],.sav input[type=number],.sav select{font:inherit;font-size:15px;padding:7px 9px;border-radius:8px;border:1px solid #474c54;background:#121316;color:var(--ink,#eee)}
.sav .row2{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end}.sav .fold{font-size:13px;color:var(--dim,#aaa);display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sav .fold b{color:var(--ink,#eee);font-weight:600}
.sav .acts{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.sav .msg{min-height:1.4em;font-size:14px;margin:0}.sav .msg.warn{color:#ffcf8a}.sav .msg.bad{color:#ff9b9b}.sav progress{width:100%}
#songChip{display:inline-grid;align-self:center;max-width:230px;padding:0 10px;border-left:3px solid #8a8f96;line-height:1.25}#songChip b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#songChip small{font-size:12px;color:var(--dim,#aaa)}#songChip.ok{border-color:#5fd08a}#songChip.ch{border-color:#ffb84d}
.sav .lst{display:grid;gap:4px;max-height:min(46vh,420px);overflow:auto}.sav .it{display:flex;gap:8px;align-items:stretch}.sav .big{flex:1;min-width:0;text-align:left;display:grid;gap:2px;padding:9px 12px;border-radius:8px;border:1px solid #474c54;background:#121316;color:var(--ink,#eee);font:inherit;cursor:pointer}.sav .big:hover,.sav .big:focus-visible{border-color:#8ab6ff}.sav .big b{font-size:15px;overflow:hidden;text-overflow:ellipsis}.sav .big small{font-size:13px;color:var(--dim,#aaa)}.sav .cp{flex:none;width:auto}.sav p.t{margin:0;font-size:14px;line-height:1.4}`;document.head.append(st);
 const box=document.createElement('div');box.className='sav';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Save song as');
 box.innerHTML=`<form novalidate><h3>Save song as</h3><p class="t" id="savHint" hidden>Everything you hear and see is kept: drums, band, sounds, chords and song parts. You find it again under <b>Open song…</b> at the top.</p>
 <label>Song name<input type="text" id="savName" maxlength="80" autocomplete="off" placeholder="My song" required></label>
 <div class="fold" id="savFold"></div>
 <div class="row2"><label>The sound file to listen to<select id="savWhat"></select></label><label id="savBarsL">Bars<input type="number" id="savBars" min="1" max="999" value="8" style="width:80px"></label></div>
 <label>Format<select id="savFmt"><option value="wav">WAV (best quality)</option><option value="mp3">MP3 (smaller, for the phone)</option><option value="none">No sound file, only the song file</option></select></label>
 <p class="msg" id="savMsg" role="status"></p><progress id="savProg" max="1000" value="0" hidden></progress>
 <div class="acts"><button type="button" class="btn" id="savCancel">Cancel</button><button type="submit" class="btn on" id="savGo">Save</button></div></form>`;
 document.body.append(box);
 const form=box.querySelector('form'),nm=$('savName'),what=$('savWhat'),bars=$('savBars'),fmtSel=$('savFmt'),m=$('savMsg'),prog=$('savProg'),go=$('savGo'),cancel=$('savCancel');
 let confirmName='',BUSY=null;
 const say=(t,c='')=>{m.textContent=t;m.className='msg'+(c?' '+c:'')};
 const mmss=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`.replace(/:60$/,':59');
 function folderInfo(){const f=$('savFold');if(!f)return;
  if(!FS){f.innerHTML='This browser cannot write to a folder: both files go to your Downloads folder.';return}
  f.innerHTML=ROOT?`Saved in <b>${esc(ROOT.name)}\\${esc(safe(nm.value)||'…')}\\</b> <button type="button" class="btn sm" id="savPick">Change folder…</button>`:`The first time, you pick the folder where your songs are kept. <button type="button" class="btn sm" id="savPick">Pick folder…</button>`;
  $('savPick').onclick=async()=>{try{await pickRoot();say('')}catch(e){if(e.name!=='AbortError')say('That folder could not be used: '+(e.message||e),'bad')}}}
 /* what the sound file holds: what you would hear when you press play */
 function choices(){const sf=SF(),p=P(),o=[];const bd=p?.barDur?.()||2;
  const sb=sf?.bars?.()||0;if(sb)o.push({v:'band',t:`The band on "${sf.name()}"'s chords (${sb} bars, ${mmss(sb*bd)})`,bars:sb,fix:true});
  if(sf?.len?.()>0)o.push({v:'song',t:`The song "${sf.name()}" (${mmss(sf.len())})`,secs:sf.len()});
  const ab=p?.songBars?.()||0;o.push(ab?{v:'arr',t:`My arrangement (${ab} bars, ${mmss(ab*bd)})`,bars:ab,fix:true}:{v:'loop',t:'My beat and band (choose how many bars)',bars:8});
  return o}
 let CH=[];
 function fillWhat(){CH=choices();what.innerHTML=CH.map((c,i)=>`<option value="${i}">${esc(c.t)}</option>`).join('');
  const tab=document.querySelector('.tabs [aria-selected=true],.tabs .on')?.textContent||'';
  let pick=CH.findIndex(c=>c.v==='band');if(pick<0&&(SF()?.playing?.()||/song/i.test(tab)))pick=CH.findIndex(c=>c.v==='song');if(pick<0)pick=CH.length-1;what.value=String(pick);whatChanged()}
 function whatChanged(){const c=CH[+what.value];const show=c&&c.v!=='song';$('savBarsL').hidden=!show;if(show)bars.value=c.bars;dis()}
 const dis=()=>{const n=fmtSel.value==='none';what.disabled=n;bars.disabled=n||!!CH[+what.value]?.fix}; /* no sound file: nothing to choose for it */
 what.addEventListener('change',whatChanged);fmtSel.addEventListener('change',dis);
 nm.addEventListener('input',()=>{confirmName='';folderInfo();say('')});
 let FMT=null,THEN=null; /* FMT: the format you use in Save as, kept while the plain Save has its own. THEN: what to do when the song is saved (New song asks to save first) */
 function open(plain){if(BUSY)return;plain=plain===true;if(!plain)THEN=null;if(FMT!=null){fmtSel.value=FMT;FMT=null}if(plain){FMT=fmtSel.value;fmtSel.value='none'}$('savHint').hidden=!plain;box.querySelector('h3').textContent=plain?'Save song':'Save song as';
  box.hidden=false;nm.value=cname()||SF()?.name?.()||'';confirmName='';say('');prog.hidden=true;go.disabled=false;go.textContent='Save';cancel.textContent='Cancel';fillWhat();folderInfo();setTimeout(()=>{nm.focus();nm.select()},0)}
 function close(){if(BUSY){BUSY.abort();return}box.hidden=true;THEN=null}
 cancel.addEventListener('click',close);
 box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}}); /* typing a name never reaches the app's shortcuts */
 box.addEventListener('mousedown',e=>{if(e.target===box&&!BUSY)close()});
 form.addEventListener('submit',e=>{e.preventDefault();save()});

 async function save(){if(BUSY)return;const name=nm.value.trim(),fn=safe(name);
  if(!fn){say('Write a name for the song first.','warn');nm.focus();return}
  let dir=null;
  if(FS){let r;try{r=await root()}catch(e){if(e.name!=='AbortError')say('The folder could not be opened: '+(e.message||e),'bad');return}
   let had=false;try{await r.getDirectoryHandle(fn);had=true}catch(e){}
   if(had&&confirmName!==fn){confirmName=fn;say(`There is already a song called "${fn}" in ${r.name}. Press Save again to replace its files.`,'warn');go.textContent='Replace';return}
   try{dir=await r.getDirectoryHandle(fn,{create:true})}catch(e){say('The folder could not be made: '+(e.message||e),'bad');return}}
  const c=CH[+what.value],fmt=fmtSel.value;
  /* 1: the song file, at once */
  let songBlob;try{songBlob=songDoc(name)}catch(e){say('The settings could not be read: '+(e.message||e),'bad');return}
  try{await put(dir,fn+'.pulse16',songBlob)}catch(e){say('The song file could not be saved: '+(e.message||e),'bad');return}
  named(name,dir?1:0);mark();
  if(fmt==='none'){done(`Saved "${fn}.pulse16"${dir?` in ${ROOT.name}\\${fn}`:' in Downloads'}.`);return}
  /* 2: the sound file: the song plays once while it is recorded */
  go.disabled=true;cancel.textContent='Stop';prog.hidden=false;prog.value=0;
  let buf;try{buf=await record(c,Math.max(1,Math.min(999,+bars.value||8)),(t,f)=>{say(t);prog.value=Math.round(f*1000)})}
  catch(e){BUSY=null;go.disabled=false;cancel.textContent='Close';prog.hidden=true;say('The song file is saved, but the sound file could not be recorded: '+(e.message||e),'bad');return}
  if(!buf){BUSY=null;go.disabled=false;cancel.textContent='Close';prog.hidden=true;say(`The song file "${fn}.pulse16" is saved. The sound file was stopped before it was done, so it was not saved.`,'warn');return}
  say('Writing the sound file…');
  try{const blob=fmt==='mp3'?await toMp3(buf):wav24(buf);await put(dir,fn+'.'+fmt,blob);BUSY=null;
   done(`Saved "${fn}" in ${dir?esc(ROOT.name)+'\\'+fn:'Downloads'}: ${fn}.${fmt} (${mmss(buf.duration)}, to listen to) and ${fn}.pulse16 (open it with Open song… to keep working).`)}
  catch(e){BUSY=null;go.disabled=false;cancel.textContent='Close';prog.hidden=true;say('The sound file could not be written: '+(e.message||e),'bad')}}
 function done(t){prog.hidden=true;go.disabled=false;go.textContent='Save';cancel.textContent='Close';say(t);toast(t);if(THEN){const f=THEN;THEN=null;box.hidden=true;f()}}
 async function put(dir,name,blob){if(!dir){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return}
  const fh=await dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(blob);await w.close()}

 /* ---- recording the master output while the song plays once (lossless: no MediaRecorder in between) ---- */
 function record(c,nb,tick){return new Promise((ok,no)=>{const p=P(),sf=SF();p.init();const ac=p.ctx();
  const run=async()=>{await ac.resume();const M=p.master(),sp=ac.createScriptProcessor(4096,2,2),z=ac.createGain();z.gain.value=0;const L=[],R=[];let from=Infinity,end=Infinity,stopAt=Infinity,fin=false,keepArr=null,iv=0;
   const finish=keep=>{if(fin)return;fin=true;clearInterval(iv);try{M.disconnect(sp)}catch(e){}try{sp.disconnect();z.disconnect()}catch(e){}
    if(c.v==='song')sf.stop();else p.stop();if(keepArr)p.arr(keepArr);BUSY=null;
    if(!keep){L.length=R.length=0;ok(null);return}
    const n=L.reduce((a,x)=>a+x.length,0);if(!n){no(new Error('nothing was heard'));return}
    const b=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:ac.sampleRate});let o=0;L.forEach((x,i)=>{b.copyToChannel(x,0,o);b.copyToChannel(R[i],1,o);o+=x.length});L.length=R.length=0;ok(trim(b))};
   BUSY={abort:()=>finish(false)};
   sp.onaudioprocess=e=>{if(fin)return;const t=e.playbackTime??ac.currentTime;if(t+e.inputBuffer.duration<from)return;
    const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1);let s=0;if(t<from)s=Math.max(0,Math.round((from-t)*ac.sampleRate));L.push(a.slice(s));R.push(b.slice(s))};
   M.connect(sp);sp.connect(z);z.connect(ac.destination);
   if(c.v==='song'){if(!sf?.play())throw new Error('no song is loaded');from=ac.currentTime+.06;end=from+sf.len()}
   else{if(c.v==='arr')keepArr=p.arr(true);from=p.start()-.02;end=from+nb*p.barDur()}
   const tail=Math.max(2.5,c.v==='song'?sf.tail?.()||0:0),total=end-from;
   iv=setInterval(()=>{const now=ac.currentTime;
    if(now<end){tick(`Recording the sound file: ${mmss(Math.max(0,now-from))} of ${mmss(total)}. It plays while it records (Stop ends without a sound file).`,Math.max(0,(now-from)/(total+tail)));return}
    if(stopAt===Infinity){stopAt=now+tail;if(c.v==='song')sf.stop();else p.stop()} /* the last notes and the reverb ring out */
    tick('The last notes ring out…',Math.min(1,(now-from)/(total+tail)));if(now>=stopAt)finish(true)},200)};
  run().catch(e=>{BUSY=null;no(e)})})}
 /* cut silence at the end, keep a short fade */
 function trim(b){const L=b.getChannelData(0),R=b.getChannelData(1),th=10**(-70/20);let n=b.length;while(n>0&&Math.abs(L[n-1])<th&&Math.abs(R[n-1])<th)n--;n=Math.min(b.length,n+Math.round(.3*b.sampleRate));if(n<1)return b;
  const o=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:b.sampleRate});o.copyToChannel(L.subarray(0,n),0);o.copyToChannel(R.subarray(0,n),1);return o}
 function wav24(b){const n=b.length,sr=b.sampleRate,dv=new DataView(new ArrayBuffer(44+n*6)),w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');dv.setUint32(4,36+n*6,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*6,true);dv.setUint16(32,6,true);dv.setUint16(34,24,true);w(36,'data');dv.setUint32(40,n*6,true);
  const L=b.getChannelData(0),R=b.getChannelData(1);let o=44;for(let i=0;i<n;i++)for(const x of [L[i],R[i]]){let v=Math.round(Math.max(-1,Math.min(1,x))*8388607);if(v<0)v+=16777216;dv.setUint8(o,v&255);dv.setUint8(o+1,(v>>8)&255);dv.setUint8(o+2,(v>>16)&255);o+=3}
  return new Blob([dv.buffer],{type:'audio/wav'})}
 async function toMp3(b){const {Mp3Encoder}=await import('@breezystack/lamejs');const enc=new Mp3Encoder(2,b.sampleRate,192),out=[],N=1152*64,cv=d=>{const o=new Int16Array(d.length);for(let i=0;i<d.length;i++){const v=Math.max(-1,Math.min(1,d[i]));o[i]=v<0?v*32768:v*32767}return o};
  const L=b.getChannelData(0),R=b.getChannelData(1);for(let i=0;i<b.length;i+=N){const x=enc.encodeBuffer(cv(L.subarray(i,i+N)),cv(R.subarray(i,i+N)));if(x.length)out.push(x);if(i%(N*16)===0)await new Promise(r=>setTimeout(r,0))}
  const x=enc.flush();if(x.length)out.push(x);return new Blob(out,{type:'audio/mpeg'})}

 /* ---- Open song ---- */
 const inp=document.createElement('input');inp.type='file';inp.accept='.pulse16,application/json';inp.hidden=true;document.body.append(inp);
 inp.addEventListener('change',()=>{const f=inp.files[0];inp.value='';if(f)openFile(f)});
 async function openSong(copy){copy=copy===true;if(BUSY)return;
  if(typeof window.showOpenFilePicker==='function'){try{const o={id:'pulse16songs',types:[{description:'Pulse 16 song',accept:{'application/json':['.pulse16']}}],excludeAcceptAllOption:false};if(ROOT)o.startIn=ROOT;const [h]=await window.showOpenFilePicker(o);if(h)openFile(await h.getFile(),0,copy)}catch(e){if(e.name!=='AbortError')toast('That file could not be opened: '+(e.message||e))}return}
  inp.click()}
 async function openFile(f,own,copy){let doc;try{doc=JSON.parse(await f.text())}catch(e){toast('That is not a Pulse 16 song file.');return}
  if(doc?.type==='setlist'&&window.__setlist?.openDoc?.(doc,null,f.name))return; /* a song list file (src/setlist.js) opens in the Song list */
  if(doc?.app!=='Pulse 16'||!doc.state){toast('That is not a Pulse 16 song file.');return}
  try{SF()?.stop?.();window.__wfFresh?.();P().openState(doc.state);SF()?.set?.(doc.song||null,doc.vox);const n=doc.name||f.name.replace(/\.pulse16$/i,'');named(copy?'':n,own&&!copy?1:0);mark();list.hidden=true;
   toast(copy?`A copy of "${n}" to work on. Save asks for a new name, so "${n}" stays as it is.`:`Opened "${n}". Everything is as when it was saved (Ctrl+Z goes back).`)}catch(e){console.warn('Open song',e);toast('The song could not be opened: '+(e.message||e))}}
 function toast(t){let el=$('kbToast');if(!el){el=document.createElement('div');el.id='kbToast';el.className='toast';document.body.append(el)}el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),Math.max(1400,t.length*45))}
 /* ---- the song's name and whether it is saved ---- */
 function cname(){return P()?.songName?.()?.n||''}
 function named(n,own){P()?.songName?.(n?{n,own:own?1:0}:null);chipNow()}
 const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return h+':'+s.length};
 const sig=()=>hash(P().peek()+(SF()?.name?.()||''));let SIG=null,FRESH=0;try{SIG=localStorage.getItem('pulse16saved')}catch(e){}
 function mark(){SIG=sig();try{localStorage.setItem('pulse16saved',SIG)}catch(e){}chipNow()}
 const changed=()=>{try{return sig()!==SIG}catch(e){return true}};
 function chipNow(){if(!P()?.peek)return;const n=cname(),ch=changed(),t=n?(ch?'Changes not saved':'Saved'):ch?'Not saved yet':'Nothing to save yet',b=chip.firstChild,s=chip.lastChild;if(b.textContent!==(n||'No name yet')){b.textContent=n||'No name yet';chip.title=n||'This song has no name yet. Save gives it one'}if(s.textContent!==t)s.textContent=t;chip.className=ch?'ch':n?'ok':''}
 if(!/p16render/.test(location.search)){setInterval(()=>{if(!document.hidden)chipNow()},2000);setTimeout(chipNow,1200);let ct=0;for(const t of ['click','keyup','change'])document.addEventListener(t,()=>{clearTimeout(ct);ct=setTimeout(chipNow,250)},{passive:true})}
 /* Save: the song file again, under the name it has. Without a name, or when the file is not in the songs folder, the box asks */
 async function quick(){if(BUSY)return;const s=P().songName();if(!s?.own||!FS||!ROOT)return open(true);
  try{const r=await root(),fn=safe(s.n),dir=await r.getDirectoryHandle(fn,{create:true});await put(dir,fn+'.pulse16',songDoc(s.n));mark();toast(`Saved "${s.n}".`)}
  catch(e){if(e.name!=='AbortError')toast('The song could not be saved: '+(e.message||e))}}
 function songDoc(name){return new Blob([JSON.stringify({app:'Pulse 16',type:'song',v:1,name,saved:new Date().toISOString(),state:P().state(),song:SF()?.get?.()||null,vox:SF()?.vox?.()||undefined})],{type:'application/json'})}

 /* ---- the two lists: Open song and New song ---- */
 const list=document.createElement('div');list.className='sav';list.hidden=true;list.setAttribute('role','dialog');list.setAttribute('aria-modal','true');document.body.append(list);
 const shut=()=>{list.hidden=true};list.addEventListener('mousedown',e=>{if(e.target===list)shut()});list.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();shut()}});
 function show(title,html,on){list.setAttribute('aria-label',title);list.innerHTML=`<form novalidate><h3>${esc(title)}</h3>${html}<div class="acts"><button type="button" class="btn" data-x="close">Cancel</button></div></form>`;list.hidden=false;
  list.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x==='close')shut();else on(b.dataset)};list.firstChild.addEventListener('submit',e=>e.preventDefault());list.querySelector('button')?.focus()}
 const row=(x,t,sub,more='')=>`<div class="it"><button type="button" class="big" data-x="${x}"><b>${esc(t)}</b><small>${esc(sub)}</small></button>${more}</div>`;
 /* what you have now is not saved: ask first, then go on */
 function first(title,then){if(!changed())return then();const n=cname();
  show(title,`<p class="t">${n?`<b>${esc(n)}</b> has changes that are not saved.`:'What you have now is not saved.'}</p><div class="lst">${row('save','Save it first','Give it a name, then you go on')}${row('go','Go on without saving','It is kept under Open song as “Before the last switch”, until next time')}</div>`,
   d=>{shut();if(d.x==='go')return keep().then(then);const s=P().songName();if(s?.own&&FS&&ROOT)quick().then(()=>{if(!changed())then()});else{open(true);THEN=then}})}
 async function keep(){try{await hPut('before',{t:Date.now(),name:cname(),text:await songDoc(cname()||'Before the last switch').text()})}catch(e){console.warn('Keep before',e)}}
 const when=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 let FILES=[];
 async function songs(copy){copy=copy===true;if(BUSY)return;
  FILES=[];let note='';const bf=await hGet('before');
  if(FS&&ROOT){if(await allowed(ROOT)){try{for await(const h of ROOT.values()){
     if(h.kind==='file'){if(/\.pulse16$/i.test(h.name))FILES.push({h,n:h.name.replace(/\.pulse16$/i,''),own:0});continue}
     try{for await(const f of h.values())if(f.kind==='file'&&/\.pulse16$/i.test(f.name))FILES.push({h:f,n:f.name.replace(/\.pulse16$/i,''),own:f.name===h.name+'.pulse16'?1:0})}catch(e){}}
    await Promise.all(FILES.map(async f=>{f.t=(await f.h.getFile()).lastModified}));FILES.sort((a,b)=>b.t-a.t)}catch(e){note='The songs folder could not be read: '+(e.message||e)}}else note='Chrome was not allowed to read the songs folder.'}
  if(!note&&!FILES.length)note=ROOT?`No songs in ${ROOT.name} yet. Press Save to keep the one you have.`:'No songs saved yet. Press Save to keep the one you have.';
  show(copy?'Start from a song I saved':'Open song',`${note?`<p class="t">${esc(note)}</p>`:`<p class="t">${copy?'You get a copy. The saved song stays as it is.':`Your songs in <b>${esc(ROOT.name)}</b>. <b>Use as a start</b> opens a copy for a new song.`}</p>`}<div class="lst">${FILES.map((f,i)=>row('f'+i,f.n,'Saved '+when(f.t),copy?'':`<button type="button" class="btn cp" data-x="c${i}" title="Opens a copy without a name: build something new on it, the saved song stays as it is">Use as a start</button>`)).join('')}${bf?.text&&!copy?row('before',bf.name?`${bf.name}, with changes that were not saved`:'Before the last switch',when(bf.t)):''}${row('browse','Find a song file…','A .pulse16 file or a song list somewhere else on the computer')}</div>`,
   async d=>{const x=d.x;if(x==='browse'){const go=()=>openSong();shut();return copy?openSong(true):first('Open song',go)}
    if(x==='before'){shut();return first('Open song',()=>openFile(new File([bf.text],(bf.name||'song')+'.pulse16'),0,true))}
    const f=FILES[+x.slice(1)];if(!f)return;const cp=copy||x[0]==='c',go=async()=>{try{await openFile(await f.h.getFile(),f.own,cp)}catch(e){toast('That song could not be opened: '+(e.message||e))}};shut();copy?go():first('Open song',go)})}
 /* New song */
 function newSong(){if(BUSY)return;first('New song',choose)}
 function choose(){const G=$('preset'),g=P().startGenre;
  show('New song',`<label>Genre<select id="newGenre">${[...G.options].filter(o=>o.value&&o.value!=='Empty').map(o=>`<option${o.value===g?' selected':''} value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</select></label>
   <div class="lst">${row('build','Build it step by step','Only the drums play. Pick a drum beat, then a bass, then a rhythm comp, and save')}${row('genre','Start with the whole band','Everyone in the genre plays at once')}${row('empty','Empty beat, step by step','No drum hits: click in your own beat first')}</div>
   <p class="t">Or from something you have:</p><div class="lst">${row('same','The band I have now','Same drums, players, sounds, chords and tempo. Song parts and written notes start empty')}${row('copy','A song I saved','Opens a copy, the saved song stays as it is')}</div>`,
   d=>{const v=$('newGenre').value;shut();if(d.x==='copy')return songs(true);start(d.x==='empty'?'Empty':d.x==='same'?'':v,d.x==='build'||d.x==='empty')});$('newGenre').focus()}
 function start(genre,build){try{SF()?.stop?.();window.__wfFresh?.();
   if(genre){P().newState();SF()?.set?.(null);const e=$('preset');e.value=genre;e.dispatchEvent(new Event('change',{bubbles:true}));if(build)window.__wfBuild?.()}
   else{P().dropLeft();const s=P().state();delete s.kl;s.arr=[];s.song=false;s.useArr=false;s.chain='';s.roll={};delete s.tl;P().openState(s);SF()?.set?.(null)}
   named('',0);FRESH=Date.now();setTimeout(()=>{if(!cname()&&Date.now()-FRESH<900)mark()},700);
   toast(build?'New song. Only the drums are on: pick a beat you like, then press Next.':genre?`New song: ${genre}. Press Play. Save gives it a name.`:'New song with the same band. Save gives it a name.')}
  catch(e){console.warn('New song',e);toast('A new song could not be started: '+(e.message||e))}}
 /* the names of the saved songs f says yes to (removing an instrument asks). Never opens Chrome's question: null when the folder can't be read without it */
 async function scan(f){if(!FS||!ROOT)return [];try{if(await ROOT.queryPermission({mode:'read'})!=='granted')return null;const L=[],one=async(h,n)=>{try{const d=JSON.parse(await(await h.getFile()).text());if(d?.state&&f(d.state,d.song))L.push(n)}catch(e){}};
   for await(const h of ROOT.values()){if(h.kind==='file'){if(/\.pulse16$/i.test(h.name))await one(h,h.name.replace(/\.pulse16$/i,''));continue}try{for await(const g of h.values())if(g.kind==='file'&&/\.pulse16$/i.test(g.name))await one(g,g.name.replace(/\.pulse16$/i,''))}catch(e){}}return L}catch(e){return null}}
 window.__saveAs={scan,build:()=>{if(!BUSY)first('New song',()=>start($('preset').value||P().startGenre,true))},open,openFile,openSong,quick,songs,newSong,named,changed,name:cname};
}

/* Menu bar (Dary Dec 22: "var ligger new, var ligger open, var ligger save. det borde vara mer som i de vanligaste programmen med
   windowsliknande drop down menyer. det är väldigt mycket knappar och svårt att hitta").
   One row of drop-down menus at the top of the panel: File, Edit, View, Size, Look, Play, Tools, Help.
   Every item only presses the app's own button or menu entry (same function, same shortcut), so nothing works differently;
   the buttons it covers leave the top bar (class .inmenu) but stay in the page. Click a menu to open it, hover moves between
   open menus, arrow keys move inside, Enter picks, Esc closes. Menus always stay inside the window (ultrawide too). */
const $=id=>document.getElementById(id);
const click=id=>()=>$(id)?.click();
const key=(k,o={})=>()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...o}));
const there=id=>()=>!!$(id);
/* buttons that now live in the menus; they stay in the page (other code and the shortcuts still use them), just not in the top bar */
const MOVED=['newSongBtn','saveSongBtn','saveAsBtn','openSongBtn','setlistBtn','mixBtn','tlBtn','lookBtn','kbHelpBtn','fs','drumsTop','tunerBtn','sndListBtn'];

/* casting is done by Chrome itself (Dary Dec 22 couldn't find it): say how, in a small box that stays until OK */
function castHelp(){let d=$('castHelp');if(!d){d=document.createElement('div');d.id='castHelp';d.className='mbhelp';d.setAttribute('role','dialog');d.setAttribute('aria-label','Cast to TV or speaker');
  d.innerHTML='<b>Cast to TV or speaker</b><p>Chrome does the casting: click the ⋮ menu at the top right of Chrome, or right-click an empty spot on the page, and choose <b>Cast…</b>. Then pick your TV or speaker. Under <b>Sources</b>, choose <b>Cast tab</b>.</p><p class="mbdim">The whole app then plays there, about a second late. Stop casting the same way.</p><button type="button" class="btn">OK</button>';
  document.body.append(d);d.querySelector('button').addEventListener('click',()=>{d.hidden=true});d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.hidden=true}})}
 d.hidden=false;d.querySelector('button').focus()}
function menus(){
 const vl=[...(document.querySelector('.vlist:not(.lklist)')?.children||[])].filter(c=>c.tagName==='HR'||c.tagName==='BUTTON'),lab=b=>{const c=b.cloneNode(true);c.querySelectorAll('small,.vck').forEach(x=>x.remove());return c.textContent.trim()},sk=[...document.querySelectorAll('.lklist [data-skin]')];
 const pressed=id=>()=>{const b=$(id);return !!b&&(b.getAttribute('aria-pressed')==='true'||(b.classList.contains('on')&&!b.classList.contains('off')))};
 return [
  ['File',[
   ['New song…','',click('newSongBtn'),{show:there('newSongBtn')}],
   ['Open song…','',click('openSongBtn'),{show:there('openSongBtn')}],
   ['Song list…','',click('setlistBtn'),{show:there('setlistBtn')}],
   0,
   ['Save','Ctrl+S',click('saveSongBtn'),{show:there('saveSongBtn')}],
   ['Save as…','',click('saveAsBtn'),{show:there('saveAsBtn')}],
   0,
   ['Close Pulse 16','',click('quitApp'),{show:()=>!!$('quitApp')&&!$('quitApp').hidden}]]],
  ['Edit',[
   ['Undo','Ctrl+Z',()=>window.__p16?.undo?window.__p16.undo():key('z',{ctrlKey:true})()],
   ['Redo','Ctrl+Y',()=>window.__p16?.redo?window.__p16.redo():key('y',{ctrlKey:true})()],
   0,
   ['Find a setting…','Ctrl+K',click('qsBtn'),{show:there('qsBtn')}]]],
  ['View',[
   /* everything the old View list holds (panels, My earlier settings …), in its order */
   ...vl.map(b=>b.tagName==='HR'?0:[lab(b),'',()=>b.click(),b.hasAttribute('aria-checked')||b.dataset.w?{check:()=>b.getAttribute('aria-checked')==='true'}:{}]),
   0,
   ['Full screen','F',click('fs'),{show:there('fs'),check:pressed('fs')}],
   ['Floating Play/Stop','',click('tpFlt'),{show:there('tpFlt'),check:()=>!!$('tpWin')&&!$('tpWin').hidden}]]],
  /* the size of the whole app, windows included (window.__size in index.html) */
  ['Size',(window.__size?.SIZES||[]).map(([v,l])=>[l,'',()=>window.__size.set(v),{check:()=>window.__size.get()===v}])],
  ['Look',sk.map(b=>[b.textContent,'',()=>b.click(),{check:()=>b.getAttribute('aria-checked')==='true'}])],
  ['Play',[
   ['Play / Stop','Space',()=>window.__p16transport?.toggle?window.__p16transport.toggle():$('play')?.click()],
   0,
   ['Cast to TV or speaker…','',castHelp],
   0,
   ['Drums on','F8',click('drumsTop'),{show:there('drumsTop'),check:()=>{const b=$('drumsTop');return !!b&&!b.classList.contains('off')}}]]],
  ['Tools',[
   ['All instruments…','',click('sndListBtn'),{show:there('sndListBtn')}],
   ['Mixer','F2',click('mixBtn'),{show:there('mixBtn')}],
   ['Timeline','F6',click('tlBtn'),{show:there('tlBtn')}],
   ['Tuner','',click('tunerBtn'),{show:there('tunerBtn')}]]],
  ['Help',[
   ['Keyboard shortcuts','F1',click('kbHelpBtn'),{show:there('kbHelpBtn')}]]]]}

function build(){
 const top=document.querySelector('.case>.top');if(!top||$('menubar'))return !!$('menubar');
 if(!$('newSongBtn')||!document.querySelector('.vlist [data-w]'))return false; /* wait for the buttons the menus press */
 const bar=document.createElement('nav');bar.id='menubar';bar.className='mbar';bar.setAttribute('role','menubar');bar.setAttribute('aria-label','Menu');
 const pop=document.createElement('div');pop.className='mbpop';pop.setAttribute('role','menu');pop.hidden=true;document.body.append(pop);
 top.prepend(bar);document.body.classList.add('hasmbar');
 MOVED.forEach(id=>$(id)?.classList.add('inmenu'));document.querySelector('.top .vmenu')?.classList.add('inmenu');
 let M=menus(),open=-1;
 const paint=()=>{bar.innerHTML=M.map(([n],i)=>`<button type="button" role="menuitem" aria-haspopup="true" aria-expanded="${i===open}" data-mi="${i}">${n}</button>`).join('')};
 const close=()=>{open=-1;pop.hidden=true;paint()};
 const show=i=>{M=menus();open=i;paint();const items=M[i][1].filter(x=>!x||!x[3]?.show||x[3].show());
  /* no separator first, last or twice */
  const L=items.filter((x,j,a)=>x||(j>0&&j<a.length-1&&a[j-1]));
  pop.innerHTML=L.map((x,j)=>x?`<button type="button" role="${x[3]?.check?'menuitemcheckbox':'menuitem'}" data-k="${j}"${x[3]?.check?` aria-checked="${!!x[3].check()}"`:''}><span class="mbck"></span><span class="mbl">${x[0]}</span><small>${x[1]||''}</small></button>`:'<hr>').join('');
  pop._L=L;pop.hidden=false;
  const r=bar.querySelector(`[data-mi="${i}"]`).getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left))+'px';pop.style.top=Math.max(6,Math.min(innerHeight-h-6,r.bottom+2))+'px';pop.style.maxHeight=(innerHeight-12)+'px'};
 paint();
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-mi]');if(!b)return;e.stopPropagation();const i=+b.dataset.mi;open===i?close():show(i)});
 bar.addEventListener('pointerover',e=>{const b=e.target.closest('[data-mi]');if(b&&open>=0&&+b.dataset.mi!==open)show(+b.dataset.mi)});
 pop.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;e.stopPropagation();const x=pop._L[+b.dataset.k];close();try{x[2]()}catch(err){console.warn('menu',err)}});
 document.addEventListener('click',e=>{if(open>=0&&!pop.contains(e.target))close()});
 addEventListener('resize',()=>{if(open>=0)close()});addEventListener('scroll',()=>{if(open>=0)close()},{passive:true});
 document.addEventListener('keydown',e=>{if(open<0)return;const its=[...pop.querySelectorAll('[data-k]')],i=its.indexOf(document.activeElement);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();bar.querySelector('[data-mi]')?.focus()}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const n=its.length;its[(i+(e.key==='ArrowDown'?1:n-1)+(i<0&&e.key==='ArrowDown'?0:0))%n]?.focus()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();const n=M.length;show((open+(e.key==='ArrowRight'?1:n-1))%n);pop.querySelector('[data-k]')?.focus()}},true);
 return true}

let tries=0;const boot=()=>{let ok=false;try{ok=build()}catch(e){console.warn('menu bar',e);ok=true}if(!ok&&tries++<60)setTimeout(boot,250)};
if(document.readyState==='complete')boot();else addEventListener('load',boot);

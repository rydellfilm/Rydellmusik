/* One clear place per function (Dary 25 Dec: "dubblerade funktioner måste synkroniseras till ett tydligt ställe").
   Where a setting still shows up in two places, both show the same value, or the copy says where the setting lives.
   Nothing is removed: this file only keeps copies in step and explains them. */
const $=id=>document.getElementById(id);
const fire=el=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
let quiet=false; /* our own mirrored changes must not bounce back */

/* 1. Ideas › Parts shows each part's instrument: it now follows the band card and the drum kit picker at once
      (before, it only updated the next time Ideas redrew, so the two places could show different sounds) */
function partsMirror(t,again){const id=t.id==='kit'?'drums':t.id.startsWith('snd-')?t.id.slice(4):null;if(!id)return;
 const src=t.isConnected?t:($(t.id)||t); /* the band may redraw its card right after a change */
 document.querySelectorAll(`select[data-sti="${id}"]`).forEach(s=>{if(s!==src&&s.value!==src.value&&[...s.options].some(o=>o.value===src.value))s.value=src.value});
 if(!again)setTimeout(()=>partsMirror(t,1),250)}

/* 2. Splitting a song into tracks is offered in Record audio (step 2) and in Remix (step 2): one choice of how many tracks */
const SPLIT=['recSepMode','flSix'];
function splitMirror(t){if(!SPLIT.includes(t.id))return;const v=t.value;localStorage.setItem('pulse16split',v);
 SPLIT.forEach(k=>{const s=$(k);if(s&&s!==t&&[...s.options].some(o=>o.value===v))s.value=v})}
function splitInit(){if(!localStorage.pulse16splitAll){localStorage.pulse16splitAll='1';localStorage.setItem('pulse16split','all')} /* once: every instrument on its own track is the first choice (Dary, Dec 26: "rimligt vore minst sex spår men upp till alla möjliga") */const v=localStorage.getItem('pulse16split');if(!v)return;SPLIT.forEach(k=>{const s=$(k);if(s&&[...s.options].some(o=>o.value===v))s.value=v})}

/* 3. Chords from one key: the Keyboard panel's chord picker and Ideas › One-finger chords did the same job and could
      both be on, so one key played a chord of chords. Now only one of them is on; the other says why it went off. */
function say(id,txt){const el=$(id);if(!el)return;el.textContent=txt;clearTimeout(el._ux);el._ux=setTimeout(()=>{if(el.textContent===txt)el.textContent=''},8000)}
function chordExclusive(t){
 if(t.id==='syKbChord'&&t.value!=='off'){const o=$('idKmode');if(o&&o.value!=='off'){quiet=true;o.value='off';fire(o);quiet=false;say('syKbMsg','Ideas › One-finger chords turned off, so a key plays one chord, not two.')}}
 if(t.id==='idKmode'&&t.value!=='off'){const o=$('syKbChord');if(o&&o.value!=='off'){quiet=true;o.value='off';fire(o);quiet=false;setTimeout(()=>say('idMsg','The Keyboard panel\'s chord picker is now Single notes, so a key plays one chord, not two.'),400)}}}

/* 4. How a part plays: the band card's "2 Plays" is the main place. A playing style picked in Ideas › Playing styles
      wins over it, so the band card now says so and can hand the choice back. */
function styNotes(){document.querySelectorAll('#players>.pl').forEach(pl=>{const snd=pl.querySelector('select[id^="snd-"]');const id=snd?.id.slice(4);const s2=pl.querySelector(':scope>.chs.s2');if(!id||!s2)return;
 const sty=$('idSty-'+id),v=sty?.value||'';let n=s2.querySelector(':scope>.uxov');
 if(!v){n?.remove();return}
 const txt=sty.selectedOptions[0]?.text||v;
 if(!n){n=document.createElement('div');n.className='uxov';n.innerHTML='<span></span><button type="button" class="btn sm">Use Plays</button>';s2.appendChild(n);
  n.querySelector('button').addEventListener('click',()=>{const s=$('idSty-'+id);if(s){s.value='';fire(s)}setTimeout(styNotes,120)})}
 n.querySelector('span').textContent='Plays now: '+txt+' (set in Ideas › Playing styles)';n.querySelector('button').title='Let this part play what Plays above says again (clears its Ideas playing style)'})}

/* 5. Drums on/off sits in the Drums header, like "Band on" sits in the band header (it was at the far end of a row) */
function drumsOnHome(){const b=$('dmute'),h=document.querySelector('[data-mod=drums]>.dhead');if(!b||!h||b.parentElement===h)return;
 const ref=h.querySelector('#vdGo')||null;b.classList.add('sm','uxdon');h.insertBefore(b,ref)}

document.addEventListener('input',e=>{const t=e.target;if(t instanceof HTMLSelectElement)partsMirror(t)},true); /* the band redraws its card on input, so change may never reach the page */
/* 6. Beat: ◀ Beat variation ▶ stay together on one line (at 1366 px the ◀ ended up beside "This genre" and ▶ on the next line) */
function beatGroup(){const bk=$('beatBack'),fw=$('beatFwd'),v=$('beatVar');if(!bk||!fw||!v||bk.parentElement.classList.contains('uxbv'))return;
 const lab=document.querySelector('label[for="beatVar"]'),g=document.createElement('span');g.className='uxbv';bk.before(g);g.append(bk);if(lab)g.append(lab);g.append(v,fw)}

document.addEventListener('change',e=>{const t=e.target;if(!(t instanceof HTMLSelectElement))return;
 partsMirror(t);splitMirror(t);if(!quiet)chordExclusive(t);if(t.id.startsWith('idSty-')||t.id==='idStyOff')setTimeout(styNotes,120)},true);
document.addEventListener('click',e=>{if(e.target.closest?.('#idStyOff,[data-stl],[data-smu]'))setTimeout(styNotes,300);if(e.target.closest?.('nav.tabs'))setTimeout(splitInit,400)});

function boot(n=0){if(!$('players')||!$('dmute')){if(n<80)setTimeout(()=>boot(n+1),250);return}
 drumsOnHome();beatGroup();splitInit();styNotes();
 let tm=0;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(()=>{styNotes();splitInit()},150)}).observe($('players'),{childList:true});
 /* Remix and Ideas draw their controls later or redraw them: keep the copies in step when they appear */
 let t2=0;new MutationObserver(()=>{clearTimeout(t2);t2=setTimeout(()=>{splitInit();styNotes()},300)}).observe(document.body,{childList:true,subtree:false})}
boot();

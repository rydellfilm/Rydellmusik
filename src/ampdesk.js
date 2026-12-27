// The same amp and drum mic controls wherever they are shown (Dary, 25 Dec: no two similar buttons that do different things): the band card and the mixer's
// Edit both change S.amp / S.acab / S.mic through api, and every copy on the page follows. The knobs are in one place, the Amp window (src/polish.js).
import './ampdesk.css';
import {ampOpts,cabOpts,cmicOpts,ampNote} from './ampcab.js';
import {SETUPS} from './drummics.js';
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P=()=>window.__p16;

/* a synth, a voice of your own or your own recording that plays past the amp has nothing to choose */
const ROT=[['preset','As the amp'],['slow','Slow'],['fast','Fast'],['stop','Stopped']];
export function ampSelects(id,g){if(!g)return '';const rot=g.cabk==='rotary'||g.rec==='rotary'&&!g.cabk;
 return `<label class="ams"><small>Amp</small><select data-am2="${E(id)}|model" aria-label="Amp" title="Which amp the instrument plays through. The amps made for this instrument come first">${ampOpts(g.models,g.kind,g.model)}</select></label>
 <label class="ams"><small>Cabinet</small><select data-am2="${E(id)}|cab" aria-label="Speaker cabinet" title="The speakers the amp plays through">${cabOpts(g.kind,g.cab)}</select></label>
 <label class="ams"><small>Mic</small><select data-am2="${E(id)}|mic" aria-label="Microphone at the cabinet" title="How the cabinet is miked">${cmicOpts(g.mic)}</select></label>${rot?`
 <label class="ams"><small>Rotary speed</small><select data-am2="${E(id)}|rot" aria-label="Rotary speaker speed" title="How fast the rotary speaker turns. The same setting as Rotary speaker under Effects">${ROT.map(([v,l])=>`<option value="${v}"${v===g.rot?' selected':''}>${l}</option>`).join('')}</select></label>`:''}`}
export function ampNoteHTML(g){if(g?.past)return '<p class="amnote">Your own instrument plays past the amp, as recorded. To use an amp, set Sound through to This slot\'s amp on its card.</p>';const n=g&&ampNote(g.rec,g.model,g.cabk);return n?`<p class="amnote${n.warn?' warn':''}">${n.t}</p>`:''}
const inner=(id,g)=>ampSelects(id,g)+`<button type="button" class="btn sm" data-ampwin="${E(id)}" title="Gain, bass, middle, treble, presence, master and reverb">Amp knobs…</button>`+ampNoteHTML(g);
const sigOf=g=>[g.model,g.cab,g.cabk,g.mic,g.rot,g.kind,g.rec,g.past,g.models.length].join('|');
export function ampRow(id){const g=P()?.ampGet?.(id);return g?`<div class="amrow" data-amrow="${E(id)}" data-sig="${E(sigOf(g))}">${inner(id,g)}</div>`:''}

const MICT={rec:'recorded',imi:'imitated',mix:'the mix',std:'real room'};
/* n: how many copies are on the page, so the ids stay on the first one */
export function micPanel(ids){const m=P()?.micGet?.();if(!m)return '';
 return `<span class="micp" data-micp${ids?' id="micMix"':''}>${micInner(m,ids)}</span>`}
const micInner=(m,ids)=>`<label class="ams"><small>Drum mics</small><select data-mic2="set"${ids?' id="micSet"':''} aria-label="How the drums are miked" title="How the kit is miked. Move the faders after that as you like">${SETUPS.map(([v,l,t])=>`<option value="${v}" title="${E(t)}"${v===m.set?' selected':''}>${E(l)}</option>`).join('')}</select></label>
 ${[['close','Close','micClose','The mics at each drum'],['oh','Overheads','micOh','The pair of mics above the kit'],['room','Room','micRoom','The mics further away in the room']].map(([k,l,i,t])=>`<label class="ctl micf" data-src="${m.caps[k]}"><span>${l} <b>${m[k]}%</b> <i>${MICT[m.caps[k]]}</i></span><input type="range" data-mic2="${k}"${ids?` id="${i}"`:''} min="0" max="200" value="${m[k]}" aria-label="${l} mics" title="${t}. Double-click: as the kit was mixed"></label>`).join('')}
 <small class="micn">${E(m.note)}</small>`;

function paintAmp(){document.querySelectorAll('[data-amrow]').forEach(r=>{const id=r.dataset.amrow,g=P()?.ampGet?.(id);if(!g)return;const s=sigOf(g);if(r.dataset.sig===s||r.contains(document.activeElement)&&document.activeElement.matches('select')&&!r._own)return;r._own=0;const f=document.activeElement?.dataset?.am2,had=r.contains(document.activeElement);r.dataset.sig=s;r.innerHTML=inner(id,g);if(had&&f)r.querySelector(`[data-am2="${CSS.escape(f)}"]`)?.focus({preventScroll:true})})}
export function paintMics(){const m=P()?.micGet?.();if(!m)return;document.querySelectorAll('[data-micp]').forEach(p=>{
 for(const k of ['close','oh','room']){const e=p.querySelector(`input[data-mic2="${k}"]`);if(!e)return;if(document.activeElement!==e||+e.value!==m[k])e.value=m[k];const l=e.closest('.micf');l.dataset.src=m.caps[k];l.querySelector('b').textContent=m[k]+'%';l.querySelector('i').textContent=MICT[m.caps[k]]}
 const s=p.querySelector('select');if(s.value!==m.set)s.value=m.set;const n=p.querySelector('.micn');if(n.textContent!==m.note)n.textContent=m.note})}
let ready=false;
export function initAmpDesk(){if(ready)return;ready=true;window.__micPaint=paintMics;window.__ampPaint=paintAmp;
 document.addEventListener('change',e=>{const d=e.target.dataset;if(d?.am2){const i=d.am2.lastIndexOf('|'),id=d.am2.slice(0,i);const r=e.target.closest('[data-amrow]');if(r)r._own=1;P().ampSet(id,d.am2.slice(i+1),e.target.value);setTimeout(paintAmp,0);return}
  if(d?.mic2==='set')P().micSet('set',e.target.value)});
 document.addEventListener('input',e=>{const d=e.target.dataset;if(d?.mic2&&d.mic2!=='set')P().micSet(d.mic2,+e.target.value);else if(d?.amp||d?.snd)setTimeout(paintAmp,30)});
 document.addEventListener('dblclick',e=>{const d=e.target.dataset;if(d?.mic2&&d.mic2!=='set')P().micSet(d.mic2,null)});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ampwin]');if(!b)return;e.stopPropagation();window.__ampWin?.open(b.dataset.ampwin)},true)}

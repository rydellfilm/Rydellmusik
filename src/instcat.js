// Instrument pickers in categories (Guitars, Basses, Pianos …), alphabetical inside each category.
// Only the order and grouping of the <option>s change: their values, and so every saved choice, stay the same.
// A watcher regroups the pickers whenever the app (re)draws them, so every place that builds a picker gets it.

import {named,paintNames,onRepaint} from './names.js';
const ORDER=['Guitars','Basses','Pianos','Organs','Mellotron','Strings','Big band','Brass','Woodwinds and reeds','Pipes','Mallets and bells','Percussion','Choir and voices','Synth bass','Synth leads','Synth pads and strings','Synth brass','Synth keys and plucks','My synth sounds','Synths','Band members','Acoustic kits','Drum machines','Synthesized','Your own','My loops','Other'];
const RULES=[
 ['Your own',/^Mine: |^Your sample$/],
 ['Big band',/^big band/i],
 ['Percussion',/timpani/i],
 ['Mellotron',/mellotron/i],
 ['Pipes',/bagpipe|highland pipe|pipe band|chanter|smallpipe|uilleann/i],
 ['Organs',/organ|hammond/i],
 ['Pianos',/piano|wurlitzer|rhodes|cp80|pianet|harpsichord|clavinet|celesta/i],
 ['Choir and voices',/choir|voices?\b|aahs|oohs|singer/i],
 ['Mallets and bells',/vibraphone|marimba|glockenspiel|xylophone|bells/i],
 ['Brass',/trumpet|trombone|horn|tuba|brass|cornet|flugel/i],
 ['Woodwinds and reeds',/sax|flute|clarinet|oboe|bassoon|recorder|ocarina|harmonica|piccolo|accordion/i],
 ['Strings',/mandolin|banjo|ukulele|zither|bouzouki|violin|viola|cello|contrabass|strings|string orchestra|concert harp|^harp$/i],
 ['Guitars',/guitar|solid-body|hollow-body|single-coil|humbucker|clean electric|acoustic steel|nylon/i],
 ['Basses',/bass\b|slap|fretless|^upright$/i],
];
const KIT=[['Synthesized',/synth|^(808|909|Acoustic|Deep boom|Tight click)$/i],['Drum machines',/^TR-|linn|dmx|sp-12|machine|cr-78|drumulator/i]];
const SLOT={bass:'Basses',gtr:'Guitars',vox:'Choir and voices'};
// Not instruments: kept on top, outside any category
const TOP=/^(none|off|timp|)$/;
const BANDROLE={bass:1,gtr:1,ep:1,harp:1,choir:1,aahs:1,oohs:1,solo:1,drums:1};

export function instCat(name,hint){
 name=String(name??'').replace(/,?\s*pianobook\b/ig,''); /* "… (Pianobook)" names where the library came from, not what it is: "Pianobook" must not make a Les Paul a piano (Dary 26 Dec: the new guitars were missing under Guitars) */
 if(hint==='kit'){for(const [c,r] of KIT)if(r.test(name))return c;return 'Acoustic kits'}
 if(/^Mine: /.test(name)&&window.__p16loops?.().includes(name.slice(6)))return 'My loops'; /* loops cut from a song (Make loop) get their own group next to Your own (Dary, Dec 19) */
 for(const [c,r] of RULES)if(r.test(name))return c;
 if(hint==='bass'&&/^(upright|jazz)/i.test(name))return 'Basses';
 return SLOT[hint]||'Other';
}

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cmp=(a,b)=>a.t.localeCompare(b.t,'en',{numeric:true,sensitivity:'base'});

// The first one in a category is what you get when you pick the category (the mixer's Category, + Add): a piano starts as the Grand piano (Dary, Dec 26: "grand piano som default vid val av piano")
export const FIRST={Pianos:'Grand piano'};
const byName=c=>(a,b)=>((b.o||b.t)===FIRST[c])-((a.o||a.t)===FIRST[c])||cmp(a,b);

// Regroup one <select>. Returns true when it changed anything.
export function catSelect(sel,hint){
 const opts=[...sel.options].map(o=>{const n=named(sel,o.value);return {v:o.value,t:n?n.t:o.textContent,o:n?.o,raw:n?o.value:o.getAttribute('value')}}); /* o: the app's own name when you have renamed it. The category goes by that one */if(opts.length<4)return false;
 const cur=sel.value,top=[],G={};
 for(const o of opts){
  if(hint==='part'&&BANDROLE[o.v]){(G['Band members']||(G['Band members']=[])).push(o);continue}
  if(TOP.test(o.v)||(hint!=='kit'&&/^(none|off)$/i.test(o.t))){top.push(o);continue}
  if(o.v.startsWith('__syn:')){const c=window.__synCat?.(o.v)||'Synths';(G[c]||(G[c]=[])).push(o);continue} /* a part's synth sounds (src/bandsynth.js) */
  const name=hint==='part'&&o.v.startsWith('orch:')?o.v.slice(5):o.o||o.t;
  const c=instCat(name,hint);(G[c]||(G[c]=[])).push(o)}
 const opt=o=>`<option${o.raw!=null?` value="${esc(o.raw)}"`:''}>${esc(o.t)}</option>`;
 const html=top.map(opt).join('')+ORDER.filter(c=>G[c]).map(c=>`<optgroup label="${c}">${G[c].sort(byName(c)).map(opt).join('')}</optgroup>`).join('');
 if(sel._cg===html)return false;
 sel.innerHTML=html;sel._cg=html;sel.value=cur;return true;
}

// Which pickers, and what kind of list each one is
const PICK=[['select[id^="snd-"]',s=>s.id.slice(4)],['#mixer select[data-snd]',s=>{const d=s.dataset.snd;return d==='drums'?'kit':d==='kb'?null:d.startsWith('song:')?'part':d}],
 ['#lead2',()=>'harp'],['#syKbInst',()=>({lead:'harp',piano:'ep',guitar:'gtr',bass:'bass',choir:'vox'})[document.getElementById('syKbSnd')?.value]||null],['#kit',()=>'kit'],['#dkit',()=>'kit'],['#songParts select[data-sp]',()=>'part'],['#songParts select[data-ss]',s=>{const v=s.closest('.sp')?.querySelector('[data-sp]')?.value;return v==='drums'?'kit':v==='choir'?'vox':v||'any'}]];
function fix(root){
 for(const [q,h] of PICK){const list=root.matches?.(q)?[root]:root.querySelectorAll?root.querySelectorAll(q):[];
  for(const s of list){const hint=h(s);if(hint)catSelect(s,hint)}}
}
export function initInstCat(){
 fix(document);paintNames(document);onRepaint(fix);
 let busy=false,pend=new Set();
 const run=()=>{busy=false;const r=[...pend];pend.clear();r.forEach(n=>{if(n.isConnected){fix(n);paintNames(n)}})};
 new MutationObserver(recs=>{for(const r of recs){const t=r.target;
   if(t.nodeType!==1)continue;
   if(t.tagName==='SELECT'||t.tagName==='OPTGROUP'){const s=t.closest('select');if(s)pend.add(s);continue} /* a heading that was just taken out has none */
   for(const n of r.addedNodes)if(n.nodeType===1&&(n.tagName==='SELECT'||n.firstElementChild))pend.add(n)}
  if(pend.size&&!busy){busy=true;queueMicrotask(run)}}).observe(document.body,{childList:true,subtree:true});
}

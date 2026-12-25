// Your own names for the app's instruments (Dary, Dec 25: "lägg in så jag kan byta namn på instrumen i all instruments under tools").
// Only what is written in the lists changes. The app, the genres, the presets and every saved song keep using the instrument's own name underneath
// (the <option>'s value), so old songs keep working and the original name can always come back. Names belong to this computer, not to a song.
// Your own instruments (Mine:) and My sounds are really renamed instead, by the app's own rename (main.js mineRename, synthstudio.js).
const LS='pulse16names';
let A={};try{const o=JSON.parse(localStorage.getItem(LS)||'{}');if(o&&typeof o==='object'&&!Array.isArray(o))for(const k in o)if(typeof o[k]==='string'&&o[k])A[k]=o[k]}catch(e){}
const SEEN=new Set(Object.keys(A)); /* every instrument that has, or had since the start, a name of its own: nothing else is ever touched */
const KIND={piano:'ep',lead:'harp',guitar:'gtr',bass:'bass',choir:'vox'},PANEL={pdPreset:'polyd',obPreset:'obx'};
const FAMOUS=new Set(['polyd','obx','juno','montage']);

/* one key per instrument: rec|part|name, kit|name, volca|name, syn|<the band's value for that synth sound> */
export const keyOf=x=>x.k==='rec'?`rec|${x.role}|${x.n}`:x.k==='syn'?'syn|'+x.v:x.k+'|'+x.n;
export const nameOf=(key,orig)=>A[key]||orig;
export const mySound=v=>/^__syn:my:/.test(v||'')?v.slice(9):''; /* the id of one of My sounds */
export const renamed=key=>!!A[key];
export function setName(key,name){name=String(name||'').trim().replace(/\s+/g,' ').slice(0,60);SEEN.add(key);if(name)A[key]=name;else delete A[key];
 let ok=true;try{localStorage.setItem(LS,JSON.stringify(A))}catch(e){ok=false}
 repaint();document.dispatchEvent(new CustomEvent('p16names'));return ok}

/* which instruments a picker lists: a part (rec), the kits, the drum machine's kits, or one synth's sounds */
const part=id=>id==='drums'?'kit':!id||id==='kb'||id.startsWith('song:')?'':window.__p16rl?.(id)||'';
function listOf(s,id=s.id){const d=s.dataset;
 if(id==='kit'||id==='dkit')return 'kit';if(id==='vdKit'||id==='vdTry')return 'volca';if(id==='lead2')return 'harp';
 if(id==='syKbInst')return KIND[document.getElementById('syKbSnd')?.value]||'';
 if(id==='icPreset')return 'syn:?';if(PANEL[id])return 'syn:'+PANEL[id];
 if(id.startsWith('snd-'))return part(id.slice(4));
 if(d.px)return listOf({id:'',dataset:{}},d.px.replace(/^#/,''));
 if(d.ss!=null){const v=s.closest('.sp')?.querySelector('[data-sp]')?.value;return v==='choir'?'vox':part(v)}
 return part(d.snd||d.brins||d.lvsnd||d.sti||'')}
const rec=(p,n)=>`rec|${window.__p16home?.(p,n)||p}|${n}`; /* a guitar picked for the keys is still that guitar */
const tone=v=>{const [t,c,...r]=v.split(':'),n=r.join(':');return t==='rec'&&KIND[c]?[rec(KIND[c],n),n]:t==='syn'&&n?[`syn|__syn:${c==='FM'?'montage':'juno'}:${n}`,n]:null}; /* Juno and Montage: rec:kind:name or syn:category:name */
/* [key, the name the app gave it] of one choice in a picker */
export function known(s,v,list){
 if(!v)return null;
 if(v.startsWith('__syn:'))return ['syn|'+v,window.__synName?.(v)||v.split(':').slice(2).join(':')];
 if(/^(rec|syn):/.test(v))return tone(v);
 if(s.id==='ssPreset'){const i=v.indexOf('|'),k=v.slice(0,i),n=v.slice(i+1);return /^(my|inst)$/.test(k)?null:/^syn:/.test(n)?tone(n):[`syn|__syn:${k}:${n}`,n]}
 const l=list??listOf(s);if(!l)return null;
 if(l==='kit'||l==='volca')return [l+'|'+v,v];
 if(l==='syn:?'){const k=[...SEEN].find(k=>{const [,a,...r]=k.split(':');return k.startsWith('syn|')&&!FAMOUS.has(a)&&r.join(':')===v&&(document.getElementById('syKbSnd')?.value===a)});return k?[k,v]:null}
 if(l.startsWith('syn:'))return [`syn|__${l}:${v}`,v];
 return [rec(l,v),v]}
/* the name a tone has on a synth's own display */
export const toneName=(v,orig)=>{const k=SEEN.size&&typeof v==='string'&&tone(v);return k?nameOf(k[0],orig):orig};
/* for a picker that is being sorted into categories (src/instcat.js): null, or what the choice is called now and by the app */
export function named(s,v,list){if(!SEEN.size)return null;const k=known(s,v,list);return k&&SEEN.has(k[0])?{t:nameOf(...k),o:k[1]}:null}
/* the app's own name in a text (loading messages) */
export function inText(t){if(!SEEN.size||!t)return t;const M=new Map();for(const k in A)if(/^(rec|kit)\|/.test(k))M.set(k.slice(k.lastIndexOf('|')+1),A[k]);if(!M.size)return t;
 return t.replace(new RegExp([...M.keys()].sort((a,b)=>b.length-a.length).map(o=>o.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g'),o=>M.get(o))}

export function paintNames(root){if(!SEEN.size)return;
 for(const s of root.matches?.('select')?[root]:root.querySelectorAll?.('select')||[]){const l=listOf(s);
  for(const o of s.options){const v=o.value,k=known(s,v,l);if(!k||!SEEN.has(k[0]))continue;
   const now=o.textContent,t=(s.dataset.lvsnd!=null&&/^\d+\. /.exec(now)?.[0]||'')+nameOf(...k);if(now===t)continue;
   o.setAttribute('value',v);o.textContent=t}}
 document.dispatchEvent(new CustomEvent('p16painted'))} /* the one-line summaries of folded cards (index.html) */
let sort=null;export const onRepaint=f=>{sort=f};
export function repaint(){sort?.(document);paintNames(document)}
window.__p16names={all:()=>({...A}),set:setName,key:keyOf};

// Instruments removed in Tools > All instruments (Dary, Dec 27) and brought back with Undo (Dary, Dec 28: "Du måste lägga till en ångra").
// The names live in names.js (no picker shows them again). Here: the sound files on this computer (tools/remove/remove-plugin.js), the list of removed
// instruments kept outside the browser, and the notice when a song or genre used one. What plays instead is chosen in main.js: always another recording.
import {addGone,dropGone,goneKeys,nameOf} from './names.js';

const ask=(body,ms=8000)=>fetch('./p16-remove',{method:body?'POST':'GET',headers:{'x-pulse16':'1',...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(ms)})
 .then(async r=>{const j=/json/.test(r.headers.get('content-type')||'')?await r.json():null;if(!j)return null;if(!r.ok)throw new Error(j.error||r.status);return j});
/* the app opened as a web page has no server of its own on this computer, and no sound files there either: null */
const home=()=>/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
export const plan=async keys=>home()?ask({keys,dry:true}):null;
export const wipe=async keys=>home()?ask({keys},120000):null;
export const unwipe=async keys=>home()?ask({undo:keys},120000):null;
export const purge=async()=>home()?ask({purge:true},120000):null;
export const gone=async()=>home()?ask():null;
/* what this computer remembers and what this browser remembers are the same list */
export async function syncGone(){if(!home())return;try{const j=await ask();if(!j)return;const back=(j.back||[]).filter(k=>goneKeys().includes(k));if(back.length)dropGone(back);const there=new Set(j.gone||[]),mine=goneKeys().filter(k=>!there.has(k));if(there.size)addGone([...there]);if(mine.length)await ask({keys:mine},120000)}catch(e){console.warn('Removed instruments',e)}}

/* ---------- the notice: stays until you close it ---------- */
const SEEN=new Map();let box=null;
export function goneNotice(key,name,alt){if(SEEN.has(key))return;SEEN.set(key,1);
 if(!box){const st=document.createElement('style');st.textContent=`#goneMsg{position:fixed;left:20px;bottom:20px;z-index:100000;display:flex;gap:14px;align-items:flex-start;max-width:min(620px,calc(100*var(--vw) - 24px));box-sizing:border-box;padding:12px 14px;border-radius:10px;background:#2b2416;border:1px solid #ffb84d;color:#f3f0ea;font-size:14px;line-height:1.45;box-shadow:0 14px 40px -10px #000}#goneMsg[hidden]{display:none}#goneMsg p{margin:0}#goneMsg div{max-height:calc(32*var(--vh));overflow:auto}`;document.head.append(st);
  box=document.createElement('div');box.id='goneMsg';box.setAttribute('role','status');box.hidden=true;box.innerHTML='<div></div><button type="button" class="btn">OK</button>';document.body.append(box);
  box.querySelector('button').addEventListener('click',()=>{box.hidden=true;box.firstChild.textContent='';SEEN.clear()})}
 const p=document.createElement('p');p.textContent=alt?`"${name}" is removed from the app. "${alt}" plays instead.`:`"${name}" is removed from the app, so this part is silent.`;box.firstChild.append(p);box.hidden=false}
export const shown=(key,orig)=>nameOf(key,orig);

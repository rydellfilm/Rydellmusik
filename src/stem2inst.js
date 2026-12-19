// Remix tab, step 7: make a playable instrument from one separated track of a song (Dary, Dec 19).
// Pick a track (bass, guitar, piano, vocals, other, drums), give it a name, press Make instrument.
// The stems helper on this PC (tools/stems/stem_inst.py) finds the clean single notes: one note at a time, steady
// pitch, the band quiet on that note's harmonics, no earlier note ringing on. It sorts them by pitch and strength
// (soft / medium / hard), lowers what is left of leakage between the harmonics, and covers the instrument's whole
// range: keys without a real note play the nearest real one (marked, with how far it is shifted).
// Drums become a one-shot kit (kick, snare, hats, toms, ride, crash, each with its strengths), cut where a hit sounds
// alone, after the drum splitter (MDX23C DrumSep) when it is installed.
// The result is saved under your own name with your other instruments ("Mine: name" in every band part's Sound list),
// and a kit can be put back on the drum tracks from the list below. Leakage can be made very small, not zero.
// Only for your own recordings or songs you have the rights to.

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],nn=m=>NN[((Math.round(m)%12)+12)%12]+(Math.floor(Math.round(m)/12)-1);
const KIND={bass:'Bass',guitar:'Guitar',piano:'Piano',keys:'Keys / organ',voice:'Voice',other:'Other (anything pitched)',drums:'Drum kit'};
const BYSTEM={bass:'bass',guitar:'guitar',piano:'piano',vocals:'voice',drums:'drums',other:'other',lead:'voice',back:'voice'};
const USE={bass:'bass',guitar:'gtr',piano:'ep',keys:'ep',voice:'solo',other:'lead'};
const SLOTS=[['bass','Bass'],['gtr','Rhythm guitar'],['ep','Keys'],['lead','Lead / keyboard'],['solo','Voices (solo voice)'],['choir','Voices (choir)']];
const DRUMS={kick:[0,'Kick'],snare:[1,'Snare'],ch:[3,'Closed hat'],oh:[4,'Open hat'],lt:[5,'Low tom'],ht:[6,'High tom'],ride:[10,'Ride'],crash:[11,'Crash']};
const KITS='pulse16ownkits';

function css(){const s=document.createElement('style');s.textContent=`
:is(.flow,.recpath) .sirep{margin:4px 0 0 44px;font-size:12.5px;color:var(--dim,#9aa);line-height:1.45}:is(.flow,.recpath) .sirep b{color:inherit}
:is(.flow,.recpath) .sirep .keys{display:flex;flex-wrap:wrap;gap:2px;margin:6px 0}:is(.flow,.recpath) .sirep .k{font-size:10px;padding:1px 3px;border-radius:3px;background:#3fb95033;color:#cfe}
:is(.flow,.recpath) .sirep .k.f{background:#d2992233;color:#edc}:is(.flow,.recpath) .sirep .k.x{background:#f8514933;color:#fcc}
:is(.flow,.recpath) #siName{width:170px}:is(.flow,.recpath) .sinote{font-size:11.5px;color:var(--dim,#9aa)}
@media (max-width:700px){:is(.flow,.recpath) .sirep{margin-left:0}}.take.stem.siOn{outline:2px solid #3fb950;outline-offset:2px;border-radius:6px}.take.stem>b{cursor:pointer}.take.stem.siOn>b::before,.stembar label.siOn::before{content:'';display:inline-block;width:9px;height:9px;border-radius:50%;background:#3fb950;box-shadow:0 0 8px #3fb950;margin-right:6px;vertical-align:middle}.stembar label.siOn{color:#cfe}.recpath .sirep{margin-left:40px}.recpath .fc{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:13px}`;document.head.append(s)}

/* 4 channels: the chosen track (L, R) and everything else the separation found (L, R), 16-bit */
function wav4(tgt,others){const sr=tgt.sampleRate,n=tgt.length,ch=4,b=new ArrayBuffer(44+n*ch*2),v=new DataView(b);
 const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*ch*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*ch*2,true);
 const C=[0,1].map(c=>tgt.getChannelData(Math.min(c,tgt.numberOfChannels-1))),R=[0,1].map(c=>{const r=new Float32Array(n);others.forEach(o=>{const d=o.getChannelData(Math.min(c,o.numberOfChannels-1)),m=Math.min(n,d.length);for(let i=0;i<m;i++)r[i]+=d[i]});return r});
 const all=[C[0],C[1],R[0],R[1]];let o=44;for(let i=0;i<n;i++)for(let c=0;c<4;c++){const x=Math.max(-1,Math.min(1,all[c][i]));v.setInt16(o,x<0?x*32768:x*32767,true);o+=2}
 return new Blob([b],{type:'audio/wav'})}

/* a 16-bit WAV from the helper, kept at its own sample rate so the note positions (in samples) stay exact */
function readWav(ab){const v=new DataView(ab);let i=12,ch=2,sr=44100,bits=16,off=0,len=0;
 while(i+8<=ab.byteLength){const id=String.fromCharCode(v.getUint8(i),v.getUint8(i+1),v.getUint8(i+2),v.getUint8(i+3)),n=v.getUint32(i+4,true);
  if(id==='fmt '){ch=v.getUint16(i+10,true);sr=v.getUint32(i+12,true);bits=v.getUint16(i+22,true)}else if(id==='data'){off=i+8;len=Math.min(n,ab.byteLength-off)}i+=8+n+(n&1)}
 if(bits!==16||!off)throw new Error('unexpected WAV from the helper');const N=Math.floor(len/2/ch),b=new AudioBuffer({numberOfChannels:ch,length:Math.max(1,N),sampleRate:sr}),D=[...Array(ch)].map((_,c)=>b.getChannelData(c));
 for(let k=0,o=off;k<N;k++)for(let c=0;c<ch;c++,o+=2)D[c][k]=v.getInt16(o,true)/32768;return b}

/* also used by Record audio's "Build instrument" (a whole file or a selection): the same note finder on this PC */
async function helperOk(){try{const h=await fetch('stems-api/health',{cache:'no-store'});if(!h.ok||!/json/.test(h.headers.get('content-type')||''))return null;const j=await h.json();return j.inst?j:null}catch(e){return null}}
async function buildFrom(buf,others,kind,say){const r=await fetch('stems-api/instrument?kind='+kind,{method:'POST',body:wav4(buf,others||[]),headers:{'Content-Type':'audio/wav'}}),j0=await r.json().catch(()=>({error:'Error '+r.status}));if(!j0.job)throw new Error(j0.error||'no job');
 for(;;){await new Promise(z=>setTimeout(z,1000));const j=await (await fetch('stems-api/job/'+j0.job,{cache:'no-store'})).json();say?.(Math.floor((+j.progress||0)*100));if(j.state==='error')throw new Error(j.error);
  if(j.state==='done'){const b=readWav(await (await fetch(`stems-api/job/${j0.job}/inst.wav`)).arrayBuffer());b._zones=j.result.zones;b._kind='inst';b._smp=1;b._report=j.result.report;return b}}}
window.__stem2inst={helperOk,buildFrom};

function init(){const sec=document.getElementById('flowUi'),R=window.__rec;if(!sec||!R?.useSample){setTimeout(init,400);return}css();
 const steps=sec.querySelector('.fsteps');const row=document.createElement('div');row.className='fst';row.dataset.s='7';
 row.innerHTML=`<span class="fn">7</span><span class="ft">Make an instrument<small>From one separated track, saved under your own name</small></span><span class="fc">
  <select id="siTrack" aria-label="Track"></select><select id="siKind" aria-label="What it is">${Object.entries(KIND).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
  <input id="siName" maxlength="40" placeholder="Name, e.g. My bass" aria-label="Instrument name">
  <label id="siUseL">Play it now on <select id="siUse" aria-label="Play it now on">${SLOTS.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>
  <label id="siSplitL" hidden title="Splits the drum track into kick, snare, toms, hi-hat, ride and crash first (MDX23C DrumSep). Cleaner, about 4× the song's length on a PC."><input type="checkbox" id="siSplit" checked> Split the drums first (cleanest, slow)</label>
  <button class="btn sm" type="button" id="siGo">Make instrument</button><span class="st" id="siSt"></span>
  <span class="sinote">Only for your own recordings or songs you have the rights to. Leakage from the other instruments is kept very low, never exactly zero.</span></span>`;
 steps.append(row);const rep=document.createElement('div');rep.className='sirep';rep.id='siRep';row.after(rep);
 const kitRow=document.createElement('div');kitRow.className='sirep';kitRow.id='siKits';rep.after(kitRow);
 const $=id=>document.getElementById(id);let busy=false,touched=false;
 const songs=()=>R.songs().filter(li=>li._sp&&!li.classList.contains('stem'));
 function tracks(){const out=[];songs().forEach((li,si)=>li._sp.stems.forEach((s,ti)=>out.push({li,si,ti,s,song:li._sp.song,label:`${li._sp.song} – ${s.name.replace(/ \(.*\)$/,'')}`})));return out}
 function fill(){const T=tracks(),sel=$('siTrack'),keep=sel.value,h=T.length?T.map((t,i)=>`<option value="${i}">${esc(t.label)}</option>`).join(''):'<option value="">Separate a song first (step 2)</option>';
  if(sel._h!==h){sel.innerHTML=h;sel._h=h;if(keep&&T[+keep])sel.value=keep;else{const cur=document.querySelector('#flWs > .stems')?._sp,i=T.findIndex(t=>t.li._sp===cur);if(i>=0)sel.value=i;defaults()}}
  sel._T=T;$('siGo').disabled=busy||!T.length;row.classList.toggle('off',!T.length)}
 function defaults(){const t=$('siTrack')._T?.[+$('siTrack').value];if(!t)return;const k=BYSTEM[t.s.k]||'other';$('siKind').value=k;kindUi();
  if(!touched)$('siName').value=(t.song.slice(0,24)+' '+t.s.name.replace(/ \(.*\)$/,'').toLowerCase()).slice(0,40)}
 function kindUi(){const k=$('siKind').value,dr=k==='drums';$('siUseL').hidden=dr;$('siSplitL').hidden=!dr;if(!dr)$('siUse').value=USE[k]||'lead';$('siGo').textContent=dr?'Make drum kit':'Make instrument'}
 /* a lamp on the track you make the instrument from, under its song (Dary, Dec 19); click a track's name to choose it */
 const tname=t=>`${t.song} – ${t.s.name}`;
 function lamp(){const t=$('siTrack')._T?.[+$('siTrack').value],want=t?tname(t):null;document.querySelectorAll('.siOn').forEach(e=>e.classList.remove('siOn'));if(!want)return;
  document.querySelectorAll('.take.stem').forEach(el=>{if(el.querySelector(':scope > b')?.textContent===want){el.classList.add('siOn');el.closest('.stems')?.querySelector(`.stembar [data-on="${t.ti}"]`)?.closest('label')?.classList.add('siOn')}})}
 document.addEventListener('click',e=>{const b=e.target.closest?.('.take.stem > b');if(!b)return;const T=$('siTrack')._T||[],i=T.findIndex(t=>tname(t)===b.textContent);if(i<0)return;$('siTrack').value=String(i);defaults();lamp()});
 $('siTrack').onchange=()=>{defaults();lamp()};$('siKind').onchange=kindUi;$('siName').oninput=()=>{touched=true};
 const say=t=>{$('siSt').textContent=t};
 async function job(url,body,label){const r=await fetch(url,{method:'POST',body,headers:{'Content-Type':'audio/wav'}}),j0=await r.json().catch(()=>({error:'Error '+r.status}));if(!j0.job)throw new Error(j0.error||'no job');
  const t0=performance.now();for(;;){await new Promise(z=>setTimeout(z,1200));const j=await (await fetch('stems-api/job/'+j0.job,{cache:'no-store'})).json();
   const el=(performance.now()-t0)/1000,p=+j.progress||0;say(`${label}… ${Math.floor(p*100)} % · ${Math.floor(el/60)}:${String(Math.floor(el%60)).padStart(2,'0')}`);
   if(j.state==='error')throw new Error(j.error);if(j.state==='done')return {id:j0.job,j}}}
 const get=async(id,n)=>readWav(await (await fetch(`stems-api/job/${id}/${n}.wav`)).arrayBuffer());
 $('siGo').onclick=async()=>{if(busy)return;const t=$('siTrack')._T?.[+$('siTrack').value];if(!t){say('Separate a song first (step 2).');return}
  const name=$('siName').value.trim().slice(0,40);if(!name){say('Type a name for the instrument first.');$('siName').focus();return}
  const kind=$('siKind').value,dr=kind==='drums';
  const existed=(R.mine()||[]).some(m=>m.name===name||(dr&&m.name.startsWith(name+' ')));
  try{const h=await fetch('stems-api/health',{cache:'no-store'});if(!h.ok||!/json/.test(h.headers.get('content-type')||''))throw 0;const hj=await h.json();if(!hj.inst){say('The stems helper on this PC is too old: restart Pulse 16 so it updates.');return}t.hq=!!hj.hq}
  catch(e){say('The stems helper is not running on this PC. Start Pulse 16 with "Starta Pulse 16.bat" (run "Installera stem-separering.bat" once if it was never installed).');return}
  busy=true;$('siGo').disabled=true;rep.innerHTML='';
  try{say('Preparing the track…');await new Promise(z=>setTimeout(z,20));
   const others=t.li._sp.stems.filter((s,i)=>i!==t.ti).map(s=>s.buf),body=wav4(t.s.buf,others);
   if(dr){const split=$('siSplit').checked&&t.hq;const {id,j}=await job('stems-api/drumkit'+(split?'?split=1':''),body,split?'Splitting the drums and finding clean hits':'Finding clean drum hits');
    const kit=j.result.kit,saved={},lines=[];
    for(const [d,v] of Object.entries(kit)){const D=DRUMS[d];if(!D)continue;const b=await get(id,d);b._zones=v.zones;b._kind='drum';const nm=`${name} ${D[1].toLowerCase()}`.slice(0,40);await R.useSample('d:'+D[0],b,60,nm);saved[D[0]]=nm;
     lines.push(`<b>${D[1]}</b>: ${v.info.strengths} strength${v.info.strengths>1?'s':''} from ${v.info.clean} clean of ${v.info.hits} hits`)}
    const K=JSON.parse(localStorage.getItem(KITS)||'{}');K[name]=saved;localStorage.setItem(KITS,JSON.stringify(K));kits();
    const miss=Object.entries(DRUMS).filter(([d])=>!kit[d]).map(([,D])=>D[1].toLowerCase());
    say(`Saved the kit "${name}"${existed?' (replaced the old one)':''}. It plays on the drum tracks now.`);
    rep.innerHTML=`${lines.join(' · ')}.${miss.length?` Not in this song (or never alone enough): ${esc(miss.join(', '))}; those tracks keep the normal kit.`:''} ${j.result.how==='split'?'Hits were found after splitting the drums.':($('siSplit').checked?'The drum splitter is not installed yet, so hits were found by sound bands. Run "Installera stem-separering.bat" once more for the cleanest kit.':'Hits were found by sound bands.')}`}
   else{const {id,j}=await job('stems-api/instrument?kind='+kind,body,'Finding clean single notes');
    const b=await get(id,'inst'),z=j.result.zones,r=j.result.report;b._zones=z;b._kind='inst';b._smp=1;
    const where=await R.useSample($('siUse').value,b,null,name);
    say(`Saved "${name}"${existed?' (replaced the old one)':''}. Playing on: ${where}. Pick it in any part's Sound list as "Mine: ${name}".`);
    const km=z[0].km,keys=[];for(let m=km.lo;m<=km.hi;m++){const j2=m-km.lo,sh=Math.min(...km.shift.map(row=>Math.abs(row[j2])));keys.push(`<span class="k${sh>4?' x':sh>=.5?' f':''}" title="${nn(m)}${sh>=.5?`: from a real note ${sh.toFixed(1)} semitones away`:': real note'}">${nn(m)}</span>`)}
    rep.innerHTML=`<b>${r.realCount}</b> real notes (${esc(r.real[0])} to ${esc(r.real[r.real.length-1])}), ${r.strengths} strength${r.strengths>1?'s':''}, taken from ${r.clean} clean notes of ${r.candidates} found. The whole range ${esc(r.range[0])} to ${esc(r.range[1])} plays: ${r.filled} keys use the nearest real note${r.far.length?`, ${r.far.length} of them more than 4 semitones away (they sound less natural; a song where the part goes higher or lower fills them)`:''}. Leakage on the notes' own harmonics: typically ${r.bleedMedian} dB, at most ${r.worstBleed} dB.
     <div class="keys">${keys.join('')}</div><span class="sinote">Green = a real note · yellow = shifted from a nearby note · red = shifted more than 4 semitones.</span>`}
  }catch(x){say('It did not work: '+(x.message||x))}finally{busy=false;fill()}};
 /* kits made from songs: put one back on the drum tracks, or go back to the normal kit */
 function kits(){const K=JSON.parse(localStorage.getItem(KITS)||'{}'),names=Object.keys(K).filter(n=>Object.values(K[n]).some(m=>(R.mine()||[]).some(x=>x.name===m)));
  if(!names.length){kitRow.innerHTML='';return}
  kitRow.innerHTML=`Your drum kits from songs: <select id="siKitSel">${names.map(n=>`<option>${esc(n)}</option>`).join('')}</select> <button class="btn sm" type="button" id="siKitUse">Play this kit</button> <button class="btn sm" type="button" id="siKitOff">Normal kit again</button>`;
  $('siKitUse').onclick=async()=>{const k=K[$('siKitSel').value]||{};for(const [i,m] of Object.entries(k)){const b=R.mineBuf(m);if(b)await R.useSample('d:'+i,b,60,m)}say(`The kit "${$('siKitSel').value}" plays on the drum tracks.`)};
  $('siKitOff').onclick=()=>{const used=new Set(Object.values(K).flatMap(k=>Object.keys(k)));used.forEach(i=>document.querySelector(`[data-smp="${i}"].on`)?.click());say('The drum tracks play the chosen kit again.')}}
 kits();fill();window.addEventListener('stemsready',()=>setTimeout(fill,100));/* the same controls work in Record audio step 3 (Dary, Dec 19: stay in Record and make the instrument there; go to Remix only when you choose to).
   One set of controls, moved to whichever of the two tabs is open, like the stems box in flow.js */
 const fc=row.querySelector('.fc'),recHost=document.getElementById('recInstHost'),recRep=document.getElementById('recInstRep');
 const place=()=>{const inRec=!!recHost&&document.getElementById('recUi')?.offsetParent!=null;
  if(inRec&&fc.parentElement!==recHost){recHost.append(fc);recRep.append(rep,kitRow);document.getElementById('recToInst')?.setAttribute('hidden','')}
  else if(!inRec&&fc.parentElement!==row&&sec.offsetParent!=null){row.append(fc);row.after(rep);rep.after(kitRow)}};
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab]'))setTimeout(()=>{place();fill()},0)});place();
 setInterval(()=>{place();if(fc.offsetParent!==null&&document.activeElement!==$('siTrack'))fill();lamp()},1500)}
init();

// Sample your own instrument, note by note, like a sampling studio.
// The app says which note to play and how hard. It hears when the note starts and when it has rung out,
// then moves on by itself. Afterwards it cuts every note out of the one long take, checks that each note
// is in tune, and builds a multi-sampled instrument with velocity layers (soft / medium / hard).
// Instruments can be saved as an SFZ folder on the PC, and any SFZ instrument folder can be opened.
import {parseSfz} from './sfz.js';
import {parseDspreset,zipFiles} from './dspreset.js';
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],nn=m=>NN[((Math.round(m)%12)+12)%12]+(Math.floor(Math.round(m)/12)-1);
const LAY={1:[''],2:['soft','hard'],3:['soft','medium','hard']};
const lname=(k,n)=>LAY[n]?.[k]??('layer '+(k+1));

export function initSampler(h){ /* h: {api,$,start,stop,recording,thr,t0,say,toWav} from the recorder */
 const {api,$}=h,box=$('smpWiz');if(!box)return {on:false,lvl(){},got(){}};
 const W={on:false,list:[],i:0,ev:[],st:'wait',ts:0,pk:-99,mn:0,qt:0,db:-99,base:null,fin:null,name:'',use:'lead',ring:4};
 const opts=(a,b,sel)=>{let o='';for(let m=a;m<=b;m++)o+=`<option value="${m}"${m===sel?' selected':''}>${nn(m)}</option>`;return o};
 $('swLo').innerHTML=opts(21,96,36);$('swHi').innerHTML=opts(21,108,72);
 const msg=t=>{$('swMsg').textContent=t};
 const SAVED=JSON.parse(localStorage.getItem('pulse16sampler')||'{}');['swLo','swHi','swStep','swLay','swRing','swUse'].forEach(id=>{const e=$(id);if(SAVED[id]!=null&&[...e.options].some(o=>o.value==SAVED[id]))e.value=SAVED[id];e.addEventListener('change',()=>{SAVED[id]=e.value;localStorage.setItem('pulse16sampler',JSON.stringify(SAVED))})});

 function targets(){const lo=+$('swLo').value,hi=Math.max(lo,+$('swHi').value),st=+$('swStep').value,n=+$('swLay').value,ms=[];
  for(let m=lo;m<=hi;m+=st)ms.push(m);if(ms[ms.length-1]!==hi)ms.push(hi);const L=[];ms.forEach(m=>{for(let k=0;k<n;k++)L.push({m,k,n})});return L}
 function plan(){const L=targets(),ns=new Set(L.map(x=>x.m)).size,n=+$('swLay').value;$('swPlan').textContent=`${ns} notes${n>1?` × ${n} strengths`:''} = ${L.length} takes, about ${Math.ceil(L.length*(+$('swRing').value+1.5)/60)} min`}
 ['swLo','swHi','swStep','swLay','swRing'].forEach(id=>$(id).addEventListener('change',plan));plan();

 function prompt(){const now=$('swNow'),nx=$('swNext');
  if(!W.on){now.textContent='';nx.textContent='';box.classList.remove('live');return}
  box.classList.add('live');const c=W.list[W.i];
  if(!c){now.textContent='Done';nx.textContent='Building the instrument…';return}
  const s=lname(c.k,c.n);now.textContent=`Play ${nn(c.m)}${s?' '+s:''}`;now.classList.toggle('ring',W.st==='ring');
  const d=W.list[W.i+1];nx.textContent=(W.st==='ring'?'Let it ring… ':'')+`(${W.i+1} of ${W.list.length})`+(d?` · next: ${nn(d.m)}${lname(d.k,d.n)?' '+lname(d.k,d.n):''}`:' · last one')}

 async function begin(list,base){
  if(W.on)return;if(h.recording()){msg('Stop the recording that is running first.');return}
  W.name=($('swName').value||'My instrument').trim().slice(0,40);W.use=$('swUse').value;W.ring=+$('swRing').value;
  Object.assign(W,{on:true,list,i:0,ev:[],st:'wait',mn:0,db:-99,base:base||null,fin:null});prompt();
  msg('Recording. Play each note when its name shows, and let it ring until the next name comes. Use the same distance to the microphone the whole time.');
  await h.start();setTimeout(()=>{if(W.on&&!h.recording()&&!W.fin){W.on=false;prompt();msg('The recording did not start. Pick your input under "Record from" above and try again.')}},2500)}
 $('swGo').onclick=()=>begin(targets(),null);

 function lvl(db,now){if(!W.on||W.fin)return;W.db=db;const c=W.list[W.i];if(!c)return;const t=now-h.t0(),thr=h.thr();
  if(W.st==='wait'){W.mn=Math.min(W.mn,db);if(db>thr&&db>W.mn+8){W.st='ring';W.ts=t;W.pk=db;W.qt=0;W.ev.push({...c,t});prompt()}return}
  W.pk=Math.max(W.pk,db);const quiet=db<Math.max(thr,W.pk-45);if(quiet){if(!W.qt)W.qt=t}else W.qt=0;
  if((W.qt&&t-W.qt>350)||t-W.ts>W.ring*1000){W.i++;W.st='wait';W.mn=db;prompt();if(W.i>=W.list.length)finish()}} /* rung out, or the longest ring is reached: next note */
 function finish(){if(!W.on||W.fin)return;W.fin=setTimeout(()=>{if(W.on){W.on=false;prompt();msg('No take came back from the recording, so nothing was built.')}},30000);h.stop()}
 $('swRedo').onclick=()=>{if(!W.on||W.fin)return;if(W.st==='ring'){W.ev.pop();W.st='wait';W.mn=W.db}else if(W.ev.length){const e=W.ev.pop();W.i=W.list.findIndex(x=>x.m===e.m&&x.k===e.k);W.mn=W.db}prompt()}; /* the last note is played again; only the new one is used */
 $('swSkip').onclick=()=>{if(!W.on||W.fin)return;if(W.st==='ring')W.ev.pop();W.i++;W.st='wait';W.mn=W.db;prompt();if(W.i>=W.list.length)finish()};
 $('swEnd').onclick=()=>{if(W.on)finish()};

 /* ---- after the take: cut out every note and build the instrument ---- */
 function pitch(x,sr,s,len,exp){ /* autocorrelation with parabolic peak: the played pitch to a few cents */
  const f=sr>60000?4:2,N=Math.min(Math.floor(len/f),4096),d=new Float32Array(N);for(let i=0;i<N;i++){let v=0;for(let k=0;k<f;k++)v+=x[s+i*f+k]||0;d[i]=v/f}
  const dsr=sr/f,lo=Math.max(2,Math.floor(dsr/2200)),hi=Math.min(Math.floor(N/2),Math.ceil(dsr/25)),W2=N-hi;if(W2<256)return null;let e0=0;for(let k=0;k<W2;k++)e0+=d[k]*d[k];if(e0<1e-9)return null;
  const C=[];let bv=0;for(let l=lo;l<=hi;l++){let c=0,e2=0;for(let k=0;k<W2;k+=2){c+=d[k]*d[k+l];e2+=d[k+l]*d[k+l]}C[l]=c/Math.sqrt(e0/2*e2+1e-12);if(C[l]>bv)bv=C[l]}
  let bl=0;for(let l=lo+1;l<hi;l++)if(C[l]>=.9*bv&&C[l]>=C[l-1]&&C[l]>=C[l+1]){bl=l;break}if(!bl||bv<.6)return null;
  const a=C[bl-1],c2=C[bl+1],den=a-2*C[bl]+c2,fl=bl+(den<0?Math.max(-.5,Math.min(.5,.5*(a-c2)/den)):0);return 69+12*Math.log2(dsr/fl/440)}
 function cut(buf,ev){ /* each played note: from just before its attack to where it has rung out */
  const sr=buf.sampleRate,ch=Math.min(2,buf.numberOfChannels),cs=[...Array(ch)].map((_,c)=>buf.getChannelData(c)),x=cs[0],fr=Math.round(sr*.005),thrA=10**((h.thr()-6)/20),out=[],bad=[];
  const rmsAt=(a,b)=>{let e=0,n=0;for(let i=a;i<b&&i<x.length;i+=2){let v=0;for(const d of cs)v+=d[i];v/=ch;e+=v*v;n++}return Math.sqrt(e/Math.max(1,n))};
  ev.forEach((e,j)=>{const ws=Math.max(0,Math.round((e.t-600)/1000*sr)),nx=ev[j+1],we=Math.min(x.length,nx?Math.round((nx.t-150)/1000*sr):x.length,ws+Math.round((W.ring+1.2)*sr));
   if(we-ws<sr*.1){bad.push({...e,why:'too short'});return}
   const R=[];for(let i=ws;i+fr<=we;i+=fr)R.push(rmsAt(i,i+fr));let p=0;R.forEach((r,i)=>{if(r>R[p])p=i});const pk=R[p];
   if(pk<thrA){bad.push({...e,why:'no sound'});return}
   let o=p;while(o>0&&R[o-1]>pk*.1)o--;const s0=Math.max(0,ws+o*fr-Math.round(sr*.008));
   let q=R.length-1;while(q>p&&R[q]<pk*.004)q--;const e0=Math.min(we,ws+(q+1)*fr+Math.round(sr*.06)),len=Math.min(e0-s0,Math.round(W.ring*sr));
   const det=pitch(x,sr,Math.min(x.length-1,ws+p*fr+Math.round(sr*.06)),Math.min(len,sr),e.m);
   let root=e.m,flag=null;if(det==null)flag='pitch unclear';else{const dd=det-e.m,d12=dd-12*Math.round(dd/12);if(Math.abs(d12)<.6)root=e.m+d12;else flag='sounded like '+nn(det)}
   const data=cs.map(d=>{const a=d.slice(s0,s0+len),fi=Math.round(sr*.002),fo=Math.min(Math.round(sr*.05),a.length>>1);for(let i=0;i<fi;i++)a[i]*=i/fi;for(let i=0;i<fo;i++)a[a.length-1-i]*=i/fo;return a});
   out.push({m:e.m,k:e.k,n:e.n,root,data,rms:rmsAt(s0,s0+Math.min(len,Math.round(sr*.3))),flag})});
  return {out,bad}}
 function assemble(pieces,sr){ /* one buffer, one zone per note and strength; softer strengths keep their natural, quieter level */
  pieces.sort((a,b)=>a.m-b.m||a.k-b.k);const ch=Math.max(...pieces.map(p=>p.data.length)),tot=pieces.reduce((a,p)=>a+p.data[0].length,0);
  const top={};pieces.forEach(p=>{top[p.m]=Math.max(top[p.m]||0,p.rms)});
  const b=new AudioBuffer({numberOfChannels:ch,length:tot,sampleRate:sr}),zones=[];let off=0;
  pieces.forEach(p=>{for(let c=0;c<ch;c++)b.copyToChannel(p.data[Math.min(c,p.data.length-1)],c,off);zones.push({off,len:p.data[0].length,root:Math.round(p.root*100)/100,nt:p.m,vi:p.k,vn:p.n,lr:Math.min(1,Math.round(p.rms/(top[p.m]||p.rms)*1000)/1000)});off+=p.data[0].length});
  b._zones=zones;b._kind='inst';b._smp=1;return b}
 const rmsOf=(d,sr)=>{let e=0;const n=Math.min(d.length,Math.round(sr*.3));for(let j=0;j<n;j+=2)e+=d[j]*d[j];return Math.sqrt(e/Math.max(1,n/2))};
 function piecesOf(b){return (b?._zones||[]).filter(z=>z.nt!=null).map(z=>{const data=[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c).slice(z.off,z.off+z.len));return {m:z.nt,k:z.vi||0,n:z.vn||1,root:z.root,rms:rmsOf(data[0],b.sampleRate),data,flag:null,old:1}})}
 async function got(buf){
  if(!W.on)return;clearTimeout(W.fin);const ev=W.ev.slice(),base=W.base;W.on=false;W.fin=null;prompt();
  if(!ev.length){msg('No notes were heard. Check the level meter above, or lower the Threshold.');return}
  msg('Cutting out the notes and checking the tuning…');await new Promise(r=>setTimeout(r,30));
  const {out,bad}=cut(buf,ev);if(!out.length){msg('No clear notes were found in the take. Play a little louder, or lower the Threshold.');return}
  const keep=new Map();if(base)piecesOf(base).forEach(p=>keep.set(p.m+':'+p.k,p));
  /* the newest take of a note and strength wins: a retake replaces the old one */
  out.forEach(p=>keep.set(p.m+':'+p.k,p));const all=[...keep.values()];
  const lay=Math.max(...all.map(p=>p.n));all.forEach(p=>{if(p.n<lay){p.k=Math.round(p.k*(lay-1)/Math.max(1,p.n-1));p.n=lay}});
  const inst=assemble(all,buf.sampleRate),where=await api.useSample(W.use,inst,null,W.name);
  const ms=[...new Set(all.map(p=>p.m))],flg=out.filter(p=>p.flag);W.lastName=W.name;
  W.redo=[...flg.map(p=>({m:p.m,k:p.k,n:p.n})),...bad.map(p=>({m:p.m,k:p.k,n:p.n})),...W.list.filter(c=>!ev.some(e=>e.m===c.m&&e.k===c.k))];
  W.redoBase=inst;
  msg(`Built "${W.name}": ${ms.length} notes${lay>1?` × ${lay} strengths`:''}, ${nn(Math.min(...ms))} to ${nn(Math.max(...ms))}. Playing on: ${where}. Saved under My instruments.`+
   (W.redo.length?` Check these: ${[...flg.map(p=>nn(p.m)+(lname(p.k,p.n)?' '+lname(p.k,p.n):'')+' ('+p.flag+')'),...bad.map(p=>nn(p.m)+' ('+p.why+')')].slice(0,8).join(', ')}${W.redo.length>8?'…':''}.`:' Every note was in tune.'));
  $('swFix').hidden=!W.redo.length;$('swFix').textContent=`Record these ${W.redo.length} again`;fillExp()}
 $('swFix').onclick=()=>{if(!W.redo?.length)return;$('swName').value=W.lastName||$('swName').value;begin(W.redo.slice(),W.redoBase)};

 /* ---- SFZ: save an instrument as a folder other programs can open, and open any SFZ instrument ---- */
 function fillExp(){const s=$('swExpSel'),k=s.value;const all=(api.mine?.()||[]).filter(m=>m.kind!=='drum').sort((a,b)=>a.name.localeCompare(b.name));
  s.innerHTML=all.length?all.map(m=>`<option>${m.name.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}</option>`).join(''):'<option value="">(no own instruments yet)</option>';if(k&&all.some(m=>m.name===k))s.value=k}
 fillExp();$('swExpSel').addEventListener('focus',fillExp);
 const safe=s=>s.replace(/[\\/:*?"<>|]/g,'_').trim()||'instrument';
 $('swExp').onclick=async()=>{const name=$('swExpSel').value,b=name&&api.mineBuf?.(name);if(!b){msg('Pick one of your instruments first.');return}
  if(!window.showDirectoryPicker){msg('Saving a folder needs Chrome or Edge.');return}
  let dir;try{dir=await window.showDirectoryPicker({mode:'readwrite',id:'pulse16sfz'})}catch(e){return}
  const top=await dir.getDirectoryHandle(safe(name),{create:true}),smp=await top.getDirectoryHandle('samples',{create:true}),sr=b.sampleRate;
  const zs=b._zones?b._zones.map((z,i)=>({...z,i})):[{off:0,len:b.length,root:b._root??60,i:0}],lines=[`// ${name}: made in Pulse 16`,`<control> default_path=samples/`,''];
  const byL={};zs.forEach(z=>{const k=z.vi||0;(byL[k]=byL[k]||[]).push(z)});const vn=zs[0].vn||1;
  for(const [k,arr] of Object.entries(byL)){arr.sort((a,c)=>a.root-c.root);const lv=vn>1?(+k===0?1:Math.round(127*(.2+.7*k/vn))):1,hv=vn>1?(+k===vn-1?127:Math.round(127*(.2+.7*(+k+1)/vn))-1):127;
   lines.push(`<group> lovel=${lv} hivel=${hv}`);
   for(let j=0;j<arr.length;j++){const z=arr[j],K=Math.round(z.root),lo=j?Math.floor((Math.round(arr[j-1].root)+K)/2)+1:0,hi=j<arr.length-1?Math.floor((K+Math.round(arr[j+1].root))/2):127,fn=`${nn(K).replace('#','s')}_${vn>1?lname(+k,vn)||'v'+k:'v1'}_${z.i}.wav`;
    const o=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:z.len,sampleRate:sr});for(let c=0;c<b.numberOfChannels;c++)o.copyToChannel(b.getChannelData(c).subarray(z.off,z.off+z.len),c);
    const fh=await smp.getFileHandle(fn,{create:true}),w=await fh.createWritable();await w.write(h.toWav(o));await w.close();
    lines.push(`<region> sample=${fn} pitch_keycenter=${K} lokey=${Math.min(lo,K)} hikey=${Math.max(hi,K)}${Math.round((K-z.root)*100)?` tune=${Math.round((K-z.root)*100)}`:''}`)}lines.push('')}
  const fh=await top.getFileHandle(safe(name)+'.sfz',{create:true}),w=await fh.createWritable();await w.write(lines.join('\n'));await w.close();
  msg(`Saved "${name}" as an SFZ folder (${zs.length} samples). Other programs that play SFZ, like sforzando or Decent Sampler's SFZ import, can open it too.`)};
 $('swImp').onclick=()=>$('swImpIn').click();
 $('swImpIn').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;
  const map={},low={};files.forEach(f=>{const p=(f.webkitRelativePath||f.name).split('/').slice(1).join('/')||f.name;map[p]=f;low[p.toLowerCase()]=f});
  offer(map,low,'that folder')});
 /* the instruments in a folder or zip: SFZ files and Decent Sampler presets (.dspreset) */
 function offer(map,low,where){
  const sfz=Object.keys(map).filter(p=>/\.(sfz|dspreset)$/i.test(p)).sort((a,b)=>a.split('/').length-b.split('/').length||a.localeCompare(b));
  if(!sfz.length){msg(`No .sfz or .dspreset instrument was found in ${where}.`);return}
  const s=$('swImpSel');s.innerHTML=sfz.map(p=>`<option value="${p.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}">${p.replace(/[&<>"]/g,'').replace(/\.(sfz|dspreset)$/i,'')}</option>`).join('');s.hidden=sfz.length<2;$('swImpGo').hidden=sfz.length<2;
  W.imp={map,low};if(sfz.length===1)importSfz(sfz[0]);else msg(`${sfz.length} instruments found. Pick one and press "Open this one".`)}
 /* a zip as downloaded (Pianobook), or a .dslibrary: read from the file on disk, nothing unpacked */
 $('swImpZip')&&($('swImpZip').onclick=()=>$('swImpZipIn').click());
 $('swImpZipIn')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  if(typeof DecompressionStream!=='function'){msg('Opening zip files needs Chrome or Edge.');return}
  msg('Reading '+f.name+'…');let map;try{map=await zipFiles(f)}catch(x){msg(f.name+' could not be opened as a zip: '+x.message);return}
  const low={};Object.entries(map).forEach(([k,v])=>{low[k.toLowerCase()]=v});offer(map,low,f.name)});
 $('swImpGo').onclick=()=>{if(W.imp)importSfz($('swImpSel').value)};
 async function importSfz(path){const {map,low}=W.imp,tail=p=>{const t='/'+p.toLowerCase().replace(/^(\.\.\/)+/,'');let best=null;for(const k in low)if(('/'+k).endsWith(t)&&(!best||k.length<best.length))best=k;return best&&low[best]},get=p=>map[p]||low[p.toLowerCase()]||tail(p); /* a sample not where the file says: the same path found elsewhere in the folder */
  msg('Reading '+path+'…');const rd=async p=>{const f=get(p);if(!f)throw new Error('missing '+p);return f.text()},ds=/\.dspreset$/i.test(path);let regs;try{regs=ds?await parseDspreset(path,rd):await parseSfz(path,{},rd)}catch(x){msg(`That ${ds?'Decent Sampler':'SFZ'} file could not be read: `+x.message);return}
  regs=regs.filter(r=>r.trigger==='attack'&&r.seqPos===1&&r.lr===0&&get(r.url));if(!regs.length){msg(`No playable samples were found next to that ${ds?'Decent Sampler':'SFZ'} file.`);return}
  let vs=[...new Set(regs.map(r=>r.hv))].sort((a,b)=>a-b);if(vs.length>3)vs=[0,1,2].map(j=>vs[Math.round(j*(vs.length-1)/2)]); /* at most soft, medium and hard */
  const pickR=new Map();regs.forEach(r=>{const k=vs.reduce((b,v,i)=>Math.abs(v-r.hv)<Math.abs(vs[b]-r.hv)?i:b,0),key=r.pk+':'+k;if(!pickR.has(key)||Math.abs(r.hv-vs[k])<Math.abs(pickR.get(key).hv-vs[k]))pickR.set(key,{...r,k})});
  let sel=[...pickR.values()].sort((a,b)=>a.pk-b.pk);const ns=[...new Set(sel.map(r=>r.pk))];
  const budget=200;let step=1;while(ns.length/step*vs.length*3>budget&&step<6)step++; /* big libraries: every 2nd or 3rd note, so the browser can hold it */
  if(step>1){const keepN=new Set(ns.filter((_,i)=>i%step===0||i===ns.length-1));sel=sel.filter(r=>keepN.has(r.pk))}
  api.init();const ac=api.ctx(),pieces=[],cache={};let i=0;
  for(const r of sel){i++;if(i%4===0){msg(`Loading samples… ${i} of ${sel.length}`);await new Promise(z=>setTimeout(z))}
   let b=cache[r.url];if(!b){try{b=cache[r.url]=await ac.decodeAudioData(await get(r.url).arrayBuffer())}catch(x){continue}}
   const sr=b.sampleRate,s0=Math.min(b.length-1,Math.round((r.offset||0))),len=Math.max(1,Math.min(b.length-s0,r.end>s0?r.end-s0:1e12,Math.round(sr*6))) /* a Decent Sampler end point (Pianobook files often have silence before start and after end) */,g=10**((r.vol||0)/20);
   const data=[...Array(Math.min(2,b.numberOfChannels))].map((_,c)=>{const a=b.getChannelData(c).slice(s0,s0+len),fo=Math.min(Math.round(sr*.08),a.length>>1);for(let j=0;j<a.length;j++)a[j]*=g;for(let j=0;j<fo;j++)a[a.length-1-j]*=j/fo;return a});
   pieces.push({m:r.pk,k:r.k,n:vs.length,root:r.pk-(r.tune||0)/100,data,rms:rmsOf(data[0],sr)})}
  if(!pieces.length){msg('The samples could not be read (WAV, FLAC and OGG work; AIFF does not open in Chrome).');return}
  const ch=Math.max(...pieces.map(p=>p.data.length));pieces.forEach(p=>{if(p.data.length<ch)p.data.push(p.data[0])});
  const name=($('swName').value.trim()&&$('swName').value.trim()!=='My instrument'?$('swName').value.trim():path.split('/').pop().replace(/\.(sfz|dspreset)$/i,'')).slice(0,40);
  const inst=assemble(pieces,ac.sampleRate),where=await api.useSample($('swUse').value,inst,null,name);
  msg(`Opened "${name}": ${new Set(pieces.map(p=>p.m)).size} notes${vs.length>1?` × ${vs.length} strengths`:''}${step>1?` (1 in ${step} of its notes, to fit in the browser)`:''}. Playing on: ${where}. Saved under My instruments.`);fillExp()}

 return {get on(){return W.on},lvl,got,fillExp}}

/* Each instrument on its own in themes A, B and C (Dary, Dec 21: "individuella instrument att variera mer ... eller mindre").
   S.thi[id] = {v:'same'|'little'|'lot'} (a ready choice, worked out for the genre that plays) or {v:'own',c:{A:{a,p},B:{a,p},C:{a,p}}}.
   No entry = the part follows the band, exactly as before. a = how much it plays, p = one of the part's own "Plays".
   Everything stays on straight beats: "more" only fills quarter notes or eighths, never off-grid sixteenths. */
export const AMT=[['','As the band'],['same','Same as in A'],['off','Rests'],['long','One long note or chord'],['less','Less than usual'],['more','More than usual']];
export const DAMT=[['','As the band'],['same','Same as in A'],['off','Rests'],['kh','Kick and hi-hat only'],['less','Less (no ghost notes, hi-hat on the beat)'],['more','More (ride cymbal, crash when the theme starts)']];
export const VARY=[['','As the band'],['same','Not at all'],['little','A little'],['lot','A lot'],['own','My own']];
const near=(a,b)=>Math.abs(a-b)<.01,clone=e=>({...e,n:e.n.slice()});

/* the ready choices. x: {role, extra, modes:{bass,gtr,ep}, style} */
export function readyCell(v,id,t,x){
 if(!v||t==='A')return null;
 if(v==='same')return {a:'same'};
 if(id==='drums')return v==='little'?{a:t==='B'?'less':'more'}:{a:t==='B'?'kh':'more'};
 if(v==='little')return {a:t==='B'?'less':'more'};
 const amt={a:t==='B'?'long':'more'},bl=x.style==='Blues',B=t==='B',m=x.modes||{};
 if(x.role==='harp')return {a:B?'off':'more'};
 if(x.extra||x.role==='vox'||!/^(Blues|Pop|Punk|Post-punk|Soul)$/.test(x.style))return amt; /* styles with a rhythm of their own (march, waltz, tango, reggae, funk, dance) keep it */
 const pick=(...L)=>({p:L.find(k=>k!==m[x.role])});
 if(x.role==='bass')return B?pick('rootfifth','ring'):bl?pick('blues','walk'):pick('rock','octave');
 if(x.role==='gtr'&&x.style==='Punk')return B?pick('ring','power'):amt; /* picked single strings turn to mud through a punk amp */
 if(x.role==='gtr')return B?pick('pick','ring'):bl?pick('blues','strum'):pick('strum','rock');
 if(x.role==='ep')return B?pick('sustain','ballad'):pick('comp','arp');
 return amt}

/* one bar of a part, played less, more or as one long note. o: {role, bl: steps in the bar, after: the style keeps its own beats (see grid), off: where the eighth between two beats sits, step:(note,k)=>note k scale steps away, single: a drawn or sung line} */
export function vary(a,evs,o){
 if(a==='off')return [];
 if(!evs?.length||!a||a==='same')return evs||[];
 const L=evs.map(clone).sort((p,q)=>p.s-q.s),{role,bl}=o,onBeat=e=>near(e.s/4,Math.round(e.s/4)),hits=new Set(L.map(e=>e.s.toFixed(2))).size;
 if(a==='long'){
  if(role==='harp'){const e=L.find(onBeat)||L[0];return [{...e,s:0,d:bl-.5,bend:0}]}
  const big=L.reduce((m,e)=>e.n.length>m.n.length?e:m,L[0]);
  const n=role==='bass'?L[0].n:big.n.length>2?big.n:[...new Set(L.flatMap(e=>e.n))].sort((p,q)=>p-q).slice(0,4);
  return [{...big,s:0,n,d:bl-.5,v:Math.min(1,Math.max(...L.map(e=>e.v))*.95),mute:false,up:false,chuck:false}]}
 if(a==='less'){
  if(role==='harp'){let K=L.filter(onBeat);if(!K.length)K=[L[0]];if(K.length===L.length&&K.length>1)K=K.filter((_,i)=>i%2===0);
   return K.map((e,i)=>({...e,d:Math.max(e.d,Math.min(4,(K[i+1]?.s??bl)-e.s)),v:e.v*.92}))}
  if(hits<=2)return L.filter(e=>near(e.s,L[0].s)).map(e=>({...e,v:e.v*(hits>1?.9:.72)}));
  const W=bl===16?[[0,8],[8,16]]:[[0,bl]],out=[];
  for(const [f,t] of W){const w=L.filter(e=>e.s>=f-.01&&e.s<t-.01);if(!w.length)continue;const b=w.filter(onBeat),e=(b.length?b:w).reduce((m,q)=>q.v>m.v+.001?q:m);
   for(const q of w)if(near(q.s,e.s))out.push({...q,v:q.v*.9,d:role==='gtr'||role==='ep'?q.d:Math.max(q.d,t-q.s-.4)})}
  return out}
 /* more */
 if(role==='harp'){let did=0;const out=L.flatMap(e=>{const q=Math.floor(e.d/4);if(e.n.length>1||q<1)return [e];did=1;const h=q*2;
   return [{...e,d:h},{...e,s:e.s+h,d:q,n:[o.step(e.n[0],1)],v:e.v*.85,bend:0},{...e,s:e.s+h+q,d:Math.max(1,e.d-h-q),v:e.v*.92,bend:0}]}); /* a held note steps up to its neighbour and back */
  return did?out:L.map(e=>({...e,v:Math.min(1,e.v*1.12)}))}
 if(role==='vox')return L.flatMap(e=>{const n=[...new Set([...e.n,Math.max(...e.n)+(e.n.length>1?0:12),e.n[0]+12])].sort((p,q)=>p-q),x={...e,n,v:Math.min(1,e.v*1.12)};return e.d>=bl/2+1?[{...x,d:bl/2-.3},{...x,s:e.s+bl/2,d:Math.max(1,e.d-bl/2)}]:[x]}).filter(e=>e.s<bl);
 const grid=[];if(o.after){if(hits===1)grid.push(8);else for(const e of L)if(onBeat(e))grid.push(e.s+o.off)} /* reggae, march, waltz, tango: only an answer right after the part's own hits, so the one stays as empty as the style wants it */
 else for(let b=0;b<bl;b+=4){grid.push(b);if(hits>2)grid.push(b+o.off)}
 const gap=hits>2||o.after&&hits>1?o.off:4,add=[];
 for(const p of new Set(grid)){if(p>=bl||L.some(e=>Math.abs(e.s-p)<.99))continue;const before=L.filter(e=>e.s<p),at=before.length?before[before.length-1].s:L[0].s;
  for(const e of L.filter(e=>near(e.s,at)))add.push({...e,s:p,d:Math.min(e.d,gap*.85),v:e.v*.74,up:role==='gtr'?p%4!==0:e.up,chuck:false})}
 if(add.length){const S=add.map(e=>e.s);for(const e of L)for(const s of S)if(e.s<s&&e.s+e.d>s)e.d=s-e.s;return L.concat(add).map(e=>({...e,v:Math.min(1,e.v*1.06)})).sort((p,q)=>p.s-q.s)}
 /* already plays every eighth: fuller instead of busier */
 return L.map((e,i)=>role==='bass'?(i%2&&e.n.length===1&&e.n[0]+12<=50?{...e,n:[e.n[0]+12]}:{...e,v:Math.min(1,e.v*1.1)}):{...e,n:[...e.n,[e.n[0]+12,(e.n[1]??e.n[0])+12].find(m=>!e.n.includes(m))].filter(m=>m!=null).sort((p,q)=>p-q),v:Math.min(1,e.v*1.12)})}

/* does the drummer play this hit? b = place in the bar in beats, v = 0..1. Returns the drum to hit (maybe another one) or null */
export function drumVary(a,id,b,v){
 if(!a||a==='same')return id;if(a==='off')return null;
 const hat=id==='ch'||id==='oh'||id==='ride',onB=Math.abs(b-Math.round(b))<.13;
 if(a==='kh')return id==='kick'?id:hat?'ch':null;
 if(a==='less')return hat?(onB?id:null):id==='kick'||((id==='snare'||id==='rim'||id==='clap')&&(v>=.5||onB&&v>=.4))?id:null;
 return id==='ch'?'ride':id}

/* the "Each instrument" part of the Themes card */
export function initThVary(host,api){
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),OPEN=new Set(),S=api.S;
 const box=document.createElement('div');box.className='thinst';box.id='thInst';host.append(box);
 const opts=(L,v)=>L.map(([k,n])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(n)}</option>`).join('');
 const plays=id=>api.plays(id).filter(([k])=>k!=='style');
 const say=(id,t)=>{const c=api.cell(id,t);if(!c)return 'as the band';const p=c.p&&(plays(id).find(([k])=>k===c.p)?.[1]||c.p),a=c.a&&(id==='drums'?DAMT:AMT).find(([k])=>k===c.a)?.[1];return [p,a].filter(Boolean).map(x=>x.replace(/ \(.*\)$/,'')).join(', ').toLowerCase()};
 const ts=()=>['A','B','C'].filter(t=>api.on(t));
 const row=x=>{const e=S().thi?.[x.id],v=e?.v||'',op=OPEN.has(x.id),T=ts();
  return `<div class="tir${op?' op':''}" data-ti="${x.id}"><div class="tih"><button type="button" class="tix" data-tix="${x.id}" aria-expanded="${op}" title="Choose exactly what ${esc(x.n)} does in each theme">${op?'▾':'▸'} ${esc(x.n)}</button><select data-tiv="${x.id}" aria-label="How much ${esc(x.n)} changes between the themes">${opts(VARY,v)}</select></div>`+
   (v&&!op?`<div class="tis">${(T.length>1?T:['B','C']).filter(t=>t!=='A'||v==='own').map(t=>`<span><b class="tb${t}">${t}</b> ${esc(say(x.id,t))}</span>`).join('')}</div>`:'')+
   (op?`<div class="tic">${['A','B','C'].map(t=>{const c=api.cell(x.id,t)||{},A=(x.id==='drums'?DAMT:AMT).filter(([k])=>t!=='A'||k!=='same'),pl=plays(x.id);return `<div class="til"><b class="tb${t}">${t}</b><select data-tia="${x.id}:${t}" aria-label="${esc(x.n)} in theme ${t}: how much">${opts(A,c.a||'')}</select>${pl.length?`<select data-tip="${x.id}:${t}" aria-label="${esc(x.n)} in theme ${t}: way of playing"${/^(off|same)$/.test(c.a||'')?' disabled':''}>${opts([['','Plays as usual'],...pl],c.p||'')}</select>`:''}</div>`}).join('')}</div>`:'')+'</div>'};
 function render(){if(box.contains(document.activeElement)&&document.activeElement.tagName==='SELECT'&&render.hold)return;
  const P=api.parts(),T=ts(),all=P.map(x=>S().thi?.[x.id]?.v||''),same=all.every(v=>v===all[0])?all[0]:'?';
  const h=`<div class="tit" title="Let one instrument change more, or less, than the rest of the band when the song goes from A to B and C">Each instrument: how much it changes between A, B and C</div>`+
   (T.length<2&&all.some(Boolean)?'<div class="tin">Only theme A plays now. Pick A+B, A+C or A+B+C above to hear the changes.</div>':'')+
   `<div class="tih tiall"><span>Everyone</span><select data-tiv="*" aria-label="How much every instrument changes between the themes">${same==='?'||same==='own'?'<option value="?" selected disabled>Mixed</option>':''}${opts(VARY.filter(([k])=>k!=='own'),same)}</select></div>`+P.map(row).join('');
  if(box._h!==h){const f=document.activeElement,k=box.contains(f)?['tiv','tia','tip','tix'].find(a=>f.dataset[a]):null,val=k&&f.dataset[k];box.innerHTML=h;box._h=h;if(k)box.querySelector(`[data-${k}="${val}"]`)?.focus()}}
 const done=()=>{if(!Object.keys(S().thi||{}).length)delete S().thi;api.changed();render()};
 const own=id=>{const c={};for(const t of ['A','B','C'])c[t]={...(api.cell(id,t)||{})};S().thi={...(S().thi||{}),[id]:{v:'own',c}};return c};
 box.addEventListener('click',e=>{const b=e.target.closest('[data-tix]');if(!b)return;const id=b.dataset.tix;OPEN.has(id)?OPEN.delete(id):OPEN.add(id);render()});
 box.addEventListener('change',e=>{e.stopPropagation();const d=e.target.dataset,v=e.target.value;
  if(d.tiv){for(const id of d.tiv==='*'?api.parts().map(x=>x.id):[d.tiv]){if(v==='own'){own(id);OPEN.add(id)}else{const o={...(S().thi||{})};if(v)o[id]={v};else delete o[id];S().thi=o}}if(d.tiv==='*'&&!v)delete S().thi;done();return}
  const [id,t]=(d.tia||d.tip||'').split(':');if(!id)return;const c=own(id)[t];
  if(d.tia!=null){if(v)c.a=v;else delete c.a;if(v==='same'||v==='off')delete c.p}else if(v)c.p=v;else delete c.p;
  done()});
 render();return {render}}

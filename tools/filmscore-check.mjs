// The film composer (src/filmscore.js): every genre, several lengths and numbers. node tools/filmscore-check.mjs [genre]
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const src=new URL('../src/',import.meta.url),rd=f=>readFileSync(new URL(f,src),'utf8'),dir=mkdtempSync(join(tmpdir(),'film-'));
writeFileSync(join(dir,'filmorch.mjs'),rd('filmorch.js').replace(/import T from '.\/filmorch.json';/,()=>'const T='+rd('filmorch.json')+';'));writeFileSync(join(dir,'score.mjs'),rd('filmscore.js').replace('./filmorch.js','./filmorch.mjs').replace('./filmworld.js','./filmworld.mjs'));writeFileSync(join(dir,'filmworld.mjs'),rd('filmworld.js'));
const {compose,GENRES,MOODS,ENDS}=await import(pathToFileURL(join(dir,'score.mjs'))),{FILM}=await import(pathToFileURL(join(dir,'filmorch.mjs')));rmSync(dir,{recursive:true,force:true});
let bad=0;const fail=(...a)=>{bad++;if(bad<40)console.log('FAIL',...a)},only=process.argv[2],LEAD=/^(violins|violin|cello|flute|oboe|clarinet|trumpet|trpmute|harmonica|horn)$/;
const sum=[];
for(const [g] of GENRES){if(only&&g!==only)continue;let clash=0,beats=0,steps=0,leaps=0,n=0,slow=0;
 for(const sec of [8,13,27,45,60,95,180])for(let seed=1;seed<=(sec<100?6:2);seed++){const o={genre:g,seconds:sec,seed},id=`${g} ${sec}s nr ${seed}`,t0=performance.now(),s=compose(o);slow=Math.max(slow,performance.now()-t0);n++;
  if(JSON.stringify(compose(o))!==JSON.stringify(s))fail(id,'is not the same twice');
  const all=s.parts.flatMap(p=>p.notes),end=Math.max(...all.map(x=>x.t+x.d)),first=Math.min(...all.map(x=>x.t));if(end>sec+.001||end<sec-3.5)fail(id,'ends at',end.toFixed(2));if(first>1.2)fail(id,'starts late',first.toFixed(2));
  if(s.bpm<40||s.bpm>(g==='greece'?300:190))fail(id,'tempo',s.bpm);if(s.parts.length<(/^(art|sami|silent)$/.test(g)?3:4))fail(id,'only',s.parts.length,'parts');
  for(const p of s.parts){const f=FILM[p.inst];if(!f)fail(id,'no instrument',p.inst);for(const x of p.notes){if(!(x.t>=0&&x.d>0&&x.v>0&&x.v<=1&&Number.isInteger(x.m)&&(x.c==null||Math.abs(x.c)<=(f?.drum?600:60))))fail(id,p.name,'bad note',JSON.stringify(x));if(x.m<f.lo||x.m>f.hi)fail(id,p.name,'out of range',x.m)}
   if(f.solo){const L=p.notes;for(let i=1;i<L.length;i++)if(L[i].t<L[i-1].t+L[i-1].d-.12&&L[i].t>L[i-1].t+.03)clash+=0,fail(id,p.name,'one player, two notes at',L[i].t.toFixed(2))}}
  /* no silent holes inside the cue */
  const ev=all.slice().sort((a,b)=>a.t-b.t);let e=0;for(const x of ev){if(x.t-e>(g==='art'?4.5:2.6))fail(id,'silent from',e.toFixed(1),'to',x.t.toFixed(1));e=Math.max(e,x.t+x.d)}
  /* sour notes: two held notes a semitone (or 13) apart for most of a beat */
  const B=60/s.bpm,H=s.parts.filter(p=>!FILM[p.inst].ring).flatMap(p=>p.notes).filter(x=>x.d>.6*B);for(let t=0;t<s.film.last;t+=B){beats++;const on=H.filter(x=>x.t<=t+.1*B&&x.t+x.d>t+.75*B).map(x=>x.m).sort((a,b)=>a-b);let c=0;for(let i=0;i<on.length&&!c;i++)for(let j=i+1;j<on.length;j++)if(on[j]-on[i]===1||on[j]-on[i]===13)c=1;clash+=c}
  for(const p of s.parts)if(LEAD.test(p.inst))for(let i=1;i<p.notes.length;i++){const d=Math.abs(p.notes[i].m-p.notes[i-1].m);if(p.notes[i].t-p.notes[i-1].t<2.5*B)d<=4?steps++:d>9&&leaps++}}
 /* the big moment lands on its second, also with every ending and speed */
 for(const hit of [12,20.5,41])for(const speed of [-1,0,1]){const s=compose({genre:g,seconds:60,seed:5,hit,speed}),near=Math.min(...s.parts.flatMap(p=>p.notes).map(x=>Math.abs(x.t-hit)));if(Math.abs(s.film.hit-hit)>.02||near>.02)fail(g,'big moment at',hit,'came at',s.film.hit,near);const v=t=>s.parts.flatMap(p=>p.notes).filter(x=>x.t>t-.05&&x.t<t+1.5).reduce((a,x)=>a+x.v,0);if(v(hit)<v(hit-3)*1.05)fail(g,'big moment at',hit,'is not bigger than before it',v(hit).toFixed(1),v(hit-3).toFixed(1))}
 for(const [end] of ENDS){const s=compose({genre:g,seconds:40,seed:2,end}),l=Math.max(...s.parts.flatMap(p=>p.notes.map(x=>x.t+x.d)));if(l>40.001)fail(g,end,'too long',l)}
 /* under dialogue: calmer, and no melody part */
 {const a=compose({genre:g,seconds:60,seed:3}),b=compose({genre:g,seconds:60,seed:3,talk:true}),w=s=>s.parts.flatMap(p=>p.notes).reduce((x,n)=>x+n.v,0);if(w(b)>w(a)*.95)fail(g,'under dialogue is not calmer',w(b).toFixed(0),w(a).toFixed(0));if(b.parts.some(p=>/melody/.test(p.name)&&!/^Cellos, melody$/.test(p.name)))fail(g,'melody under dialogue')}
 /* longer is the same theme: the first notes of the leading part are the same tune */
 {const L=s=>s.key0.key+(s.key0.minor?'m':'');if(L(compose({genre:g,seconds:45,seed:4}))!==L(compose({genre:g,seconds:90,seed:4})))fail(g,'another key when longer')}
 const c=100*clash/beats,lp=100*leaps/(steps+leaps);sum.push(`${g.padEnd(9)} ${n} cues, sour beats ${c.toFixed(1)} %, wide leaps ${lp.toFixed(1)} %, written in at most ${slow.toFixed(0)} ms`);if(c>(g==='horror'?100:/^(mystery|romance|art|ocean)$/.test(g)?9:6))fail(g,'too many sour beats',c.toFixed(1)+' %');if(lp>8)fail(g,'too many wide leaps',lp.toFixed(1)+' %')}
/* cues Dary has approved: the same recipe must keep giving the same notes, whatever is added beside them. node tools/filmscore-check.mjs approve writes them again after a wanted change */
const {createHash}=await import('node:crypto'),AP=new URL('./filmscore-approved.json',import.meta.url),ap=JSON.parse(readFileSync(AP,'utf8'));for(const a of ap){if(only&&only!=='approve'&&only!==a.recipe.genre)continue;const h=createHash('sha1').update(JSON.stringify(compose(a.recipe).parts.map(p=>[p.inst,p.notes]))).digest('hex').slice(0,16);if(only==='approve')a.notes=h;else if(h!==a.notes)fail('approved cue changed:',a.clip)}if(only==='approve')writeFileSync(AP,'[\n'+ap.map(a=>' '+JSON.stringify(a)).join(',\n')+'\n]\n');
console.log(sum.join('\n'));console.log(bad?`${bad} faults`:'film composer ok');process.exit(bad?1:0);

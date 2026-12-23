/* The band takes turns (Dary, Dec 22: "låtar mer dynamiska med variation mellan melodiinstrumentens tydlighet ... som att det är ett band som spelar",
   "om dom kliver fram behöver dom göra en liten soloinsats"). One choice, S.turns = 'little' | 'clear' | 'lot' (missing = off, everything as before).
   This file only decides WHO is in front in a bar and how much; main.js plays it (spotEv, spotOut). No sound and no state here, so it can be tested alone. */
export const TURNS=[['','Off'],['little','A little'],['clear','Clear'],['lot','A lot']];
/* dB for the one in front and the ones behind, how hard they play, and how far the whole band swells */
export const LEVEL={little:{up:1.5,back:-2,fv:1.04,bv:.95,sw:1},clear:{up:2.5,back:-3.5,fv:1.08,bv:.88,sw:1.8},lot:{up:3.5,back:-5.5,fv:1.12,bv:.8,sw:2.8}};
const four=n=>Math.max(4,Math.round(n/2/4)*4);
/* where the solo starts in n bars: "a little" keeps it to the last four */
const cut=(n,lv)=>lv==='little'?n-4:n-(n>=16?8:Math.min(n-4,four(n)));

/* the turns of a written song. secs: [{name,bars,th}], can(id,from,to): plays in all of those bars, lead: id or null, others: ids */
export function songTurns(secs,{lead,others,can,lv}){
 const out=[],used={};let at=0,said=false;const kind=x=>/chorus|refr/i.test(x.name)?'chorus':/intro/i.test(x.name)?'intro':/outro|end/i.test(x.name)?'outro':/bridge|break/i.test(x.name)?'bridge':/verse|vers/i.test(x.name)?'verse':x.th==='B'?'chorus':x.th==='C'?'bridge':'verse';
 const K=secs.map(kind),last=K.lastIndexOf('chorus'),base={intro:-.6,verse:-.3,chorus:.5,bridge:-.5,outro:-.4};
 const next=(f,t)=>others.filter(id=>can(id,f,t)).sort((a,b)=>(used[a]||0)-(used[b]||0))[0]||null; /* the one who has had the fewest turns; the band's own order otherwise */
 const add=(f,t,front,how,e0,e1)=>{if(front&&how==='solo')used[front]=(used[front]||0)+1;out.push({from:f,to:t,front,how:front?how:'band',e0,e1})};
 secs.forEach((x,i)=>{const f=at,t=at+x.bars,b=base[K[i]]+(i===last&&i>0?.4:0);at=t;if(x.name==='Drum solo'){add(f,t,null,'band',b,b);return}
  const L=lead&&can(lead,f,t),free=!L&&!x.noMel,edge=K[i]==='intro'||K[i]==='outro',ramp=K[i]==='bridge'?.8:.3;
  if(!L&&(edge||x.noMel)){add(f,t,next(f,t),'comp',b,b+ramp);return} /* the melody rests here on purpose: nobody solos, but one player still stands out */
  if(edge||x.bars<8||L&&(!said||i===last)){if(L)said=true;add(f,t,L?lead:next(f,t),L?'theme':'comp',b,b+ramp);return}
  const c=f+cut(x.bars,lv),who=next(c,t);
  add(f,c,L?lead:null,'theme',b,b+ramp/2);add(c,t,who||(L?lead:null),'solo',b+ramp/2,b+ramp+.2)});
 return out}

/* a groove that goes round without song parts: melody, a solo, melody, the next one's solo. n = bars in a turn (follows the chords) */
export function loopTurn(bar,{lead,others,n,lv}){
 const k=Math.floor(bar/n),i=bar-k*n,from=k*n,E=[-.4,0,-.1,.5],b=E[k%4],odd=k%2===1,who=others.length?others[((k-1)/2)%others.length]:lead;
 if(!odd||!who)return {from,to:from+n,front:lead,how:lead?'theme':'band',e0:b,e1:b+.2};
 const c=lv==='little'?cut(n,lv):0;
 if(i<c)return {from,to:from+c,front:lead,how:lead?'theme':'band',e0:b,e1:b+.1};
 return {from:from+c,to:from+n,front:who,how:'solo',e0:b+.1,e1:b+.5}}

/* a turn as a bar hears it: place in the turn, and the band's swell in dB */
export const inTurn=(q,bar,lv)=>{const n=q.to-q.from,pos=n>1?(bar-q.from)/(n-1):1;return {...q,n,i:bar-q.from,pos,swell:(q.e0+(q.e1-q.e0)*pos)*LEVEL[lv].sw}};

/* a small solo made from a melody bar: it starts simply, fills in with straight eighths further on, and ends calmly so the next one can take over.
   o: {role, i, n, bl, off: where the eighth between two beats sits, step(note,k): k scale steps away, chord: the part's own chords this bar} */
export function solo(evs,o){
 const L=evs.map(e=>({...e,n:e.n.slice(0,1)})).filter(e=>e.s<o.bl).sort((a,b)=>a.s-b.s),{i,n}=o,pos=n>1?i/(n-1):1,end=i===n-1;
 let out=L;
 if(!end&&(pos>=.4||i%4===2)){out=[];L.forEach((e,k)=>{const to=L[k+1]?.s??o.bl,gap=to-e.s,nx=L[k+1]?.n[0]??e.n[0];
   if(gap<3.9||Math.abs(e.s/4-Math.round(e.s/4))>.01){out.push(e);return} /* only from a beat, only eighths: never off the grid */
   const steps=[];for(let x=e.s;x<to-.5;x+=4)steps.push(x,x+o.off);const pts=steps.filter(x=>x<to-.5).slice(0,pos>.7?6:4);let m=e.n[0];
   pts.forEach((x,j)=>{if(j){const d=nx-m;m=j===pts.length-1&&Math.abs(d)<=2?o.step(nx,d>=0?-1:1):o.step(m,Math.abs(d)>2?Math.sign(d):j%2?1:-1)}
    out.push({...e,s:x,n:[m],d:j===pts.length-1?Math.max(1.5,to-x-.3):(pts[j+1]-x)*.92,v:e.v*(j%2?.86:1),bend:j===pts.length-1?e.bend:0})})})}
 const v=.86+.2*pos,H=out.map((e,k)=>({...e,v:Math.min(1,Math.max(.62,e.v)*v*1.15),up:false,chuck:false,mute:false,dry:false,...(end&&k===out.length-1?{d:Math.max(e.d,Math.min(8,o.bl-e.s-.5))}:{})}));
 if(o.role==='vox')return H.map(e=>({...e,n:[e.n[0]-12],d:Math.max(1.5,e.d)}));
 if(o.role==='ep'){const top=Math.min(...H.map(e=>e.n[0]+12)),low=(o.chord||[]).filter(e=>e.n.length>1); /* the right hand plays the solo an octave up, the left keeps soft chords */
  const hand=low.filter((e,k)=>k===0||e.s===8).slice(0,2).map(e=>({...e,n:e.n.filter(m=>m<Math.min(66,top)).slice(0,3),d:Math.max(e.d,6),v:e.v*.6})).filter(e=>e.n.length);
  return hand.concat(H.map(e=>({...e,n:[e.n[0]+12]}))).sort((a,b)=>a.s-b.s)}
 return H}

/* an opened song (MIDI, sheet music, ready-made): the notes are the composer's, so nothing is added. Every four bars the part that carries the tune is found and lifted.
   parts: [{notes:[{t,d,m}],drum}], len and win in seconds. Returns one front (index or -1) per window */
export function songFronts(parts,len,win){
 const N=Math.max(1,Math.ceil(len/win)),out=[];
 const W=parts.map(p=>{const w=Array.from({length:N},()=>[]);if(!p.drum)for(const x of p.notes)w[Math.min(N-1,Math.max(0,Math.floor(x.t/win)))].push(x);return w});
 let prev=-1,run=0;
 for(let k=0;k<N;k++){let best=-1,bs=0;const top=Math.max(1,...W.map(w=>w[k].length));
  W.forEach((w,i)=>{const L=w[k];if(L.length<3)return;const on=new Set(L.map(x=>x.t.toFixed(2))).size,mean=L.reduce((s,x)=>s+x.m,0)/L.length,kinds=new Set(L.map(x=>x.m)).size;
   if(mean<52)return; /* bass lines carry the song but not the tune */
   let s=(mean-48)/30+on/L.length*1.2+Math.min(1,kinds/6)+Math.min(1,L.length/top)*.5; /* high, one note at a time, moving */
   if(i===prev)s+=run<3?.25:-.35; /* stays a while, then someone else is let in if it is close */
   if(s>bs){bs=s;best=i}});
  run=best===prev?run+1:0;prev=best;out.push(best)}
 return out}

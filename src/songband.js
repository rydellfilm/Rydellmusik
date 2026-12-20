// Backing from an imported song (Dary, Dec 20): the chosen genre's band plays the song's chords, bar by bar,
// so you can play a solo over it. The chords are read from the song's notes (all parts except drums),
// or taken straight from a ready-made song's chord chart. Main.js's band asks window.__p16chord(bar).

const NM=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
// chord shapes the band knows (keys of Q in main.js), with how readily each is picked
const SHAPES=[['maj',[0,4,7],0],['min',[0,3,7],0],['7',[0,4,7,10],.05],['min7',[0,3,7,10],.05],['maj7',[0,4,7,11],.07],['dim',[0,3,6],.1],['sus4',[0,5,7],.1]];
export const SUFX={maj:'',min:'m','7':'7',min7:'m7',maj7:'maj7',dim:'dim',sus4:'sus4','6':'6',min6:'m6','9':'9',min9:'m9',maj9:'maj9',add9:'add9',m7b5:'m7♭5',aug:'+',sus2:'sus2',dim7:'dim7'};
export const chordLabel=c=>c?NM[c.root]+(SUFX[c.q]??''):'–';
const SC={false:[0,2,4,5,7,9,11],true:[0,2,3,5,7,8,10,11]};

/* song: {bpm, qpb (quarter notes per bar), parts:[{drum,slot,notes:[{t,d,m,v}]}]}, key {k,minor}, shift in beats (bar 1 later).
   Returns one chord {root,q} (or null for an empty bar) per bar of the song. */
export function readChords(song,key,shift=0){
 const qpb=song.qpb||4,beat=60/(song.bpm||120),bar=qpb*beat,off=shift*beat;
 const parts=song.parts.filter(p=>!p.drum&&p.slot!=='drums'&&p.slot!=='timp');
 let end=0;parts.forEach(p=>p.notes.forEach(n=>{end=Math.max(end,n.t+n.d)}));
 const nb=Math.max(1,Math.ceil((end-off)/bar-.05));
 const W=[...Array(nb)].map(()=>Array(12).fill(0)),B=[...Array(nb)].map(()=>Array(12).fill(0)),low=Array(nb).fill(999);
 parts.forEach(p=>p.notes.forEach(n=>{const s=n.t-off,e=s+n.d;for(let b=Math.max(0,Math.floor(s/bar));b<nb&&b*bar<e;b++)low[b]=Math.min(low[b],n.m)}));
 parts.forEach(p=>{const bassPart=p.slot==='bass';
  p.notes.forEach(n=>{const s=n.t-off,e=s+n.d;
   for(let b=Math.max(0,Math.floor(s/bar));b<nb&&b*bar<e;b++){
    const ov=Math.min(e,(b+1)*bar)-Math.max(s,b*bar);if(ov<=0)continue;
    const onDown=Math.abs(s-b*bar)<beat*.25,onBeat=Math.abs((s/beat)-Math.round(s/beat))<.12;
    const w=ov/beat*(n.v||.7)*(onDown?1.6:onBeat?1.15:.8);W[b][n.m%12]+=w;
    if(bassPart||n.m<=low[b]+5)B[b][n.m%12]+=w*(bassPart?2:1)}})});
 const dia=SC[!!key.minor].map(i=>(i+key.k)%12);
 /* how common each chord is in the key (degree from the key's tonic): I, IV, V, vi, ii... */
 const PRI=key.minor?{'0min':1,'5min':.6,'7maj':.5,'7':.7,'8maj':.5,'3maj':.5,'10maj':.45,'0min7':.3,'5min7':.25,'2dim':.2}
  :{'0maj':1,'5maj':.75,'7maj':.7,'7':.8,'9min':.5,'2min':.45,'4min':.25,'2':.3,'9':.2,'4':.2,'0':.2,'2min7':.3,'9min7':.2,'0maj7':.2,'5maj7':.15,'11dim':.1,'10maj':.15,'5min':.12};
 const prior=(r,q)=>{const d=(r-key.k+12)%12,v=PRI[d+q]??PRI[q==='7'?String(d):'x'];return Math.log((v??.05)+.02)*PW};
 const PW=.12,STAY=.08; /* tuned on 193 Nottingham folk tunes (melody + chord track): 92% of bars right */
 const cand=[];for(let r=0;r<12;r++)for(const sh of SHAPES)cand.push([r,...sh]);
 const em=[];
 for(let b=0;b<nb;b++){const w=W[b],tot=w.reduce((a,x)=>a+x,0);if(tot<.05){em.push(null);continue}
  const bt=B[b].reduce((a,x)=>a+x,0)||1;
  em.push(cand.map(([r,q,iv,pen])=>{const pcs=iv.map(i=>(r+i)%12);let inn=0;pcs.forEach(pc=>inn+=w[pc]);
   let sc=(inn-.55*(tot-inn))/tot-pen;
   if(w[r]<tot*.06)sc-=.25;
   if(iv.length>3&&w[pcs[3]]<tot*.1)sc-=.2;
   sc+=.3*B[b][r]/bt;
   return sc+prior(r,q)}))}
 /* best path through the bars: a chord tends to last */
 const n=cand.length;let V=null;const back=[];
 for(let b=0;b<nb;b++){const e=em[b];if(!e){back.push(null);continue}
  if(!V){V=e.slice();back.push(null);continue}
  let bi=0;for(let i=1;i<n;i++)if(V[i]>V[bi])bi=i;
  const NV=new Array(n),bk=new Array(n);
  for(let i=0;i<n;i++){const st=V[i]+STAY;if(st>=V[bi]){NV[i]=st+e[i];bk[i]=i}else{NV[i]=V[bi]+e[i];bk[i]=bi}}
  V=NV;back.push(bk)}
 const out=Array(nb).fill(null);if(!V)return out;
 let k=0;for(let i=1;i<n;i++)if(V[i]>V[k])k=i;
 let fit=0,cnt=0;
 for(let b=nb-1;b>=0;b--){if(!em[b])continue;out[b]={root:cand[k][0],q:cand[k][1]};fit+=em[b][k];cnt++;if(back[b])k=back[b][k]}
 out.fit=cnt?fit/cnt:-9;
 for(let b=1;b<nb;b++)if(!out[b])out[b]=out[b-1];
 return out;
}

// Chord symbols written in the file (MusicXML lead sheets: <harmony>): the chord sounding on each bar's first beat
export function harmChords(song,shift=0){const H=song.harm;if(!H?.length)return null;
 const qpb=song.qpb||4,hs=[...H].sort((a,b)=>a.b-b.b),endQ=Math.max(hs.at(-1).b+qpb,...song.parts.flatMap(p=>p.notes.length?[(p.notes.at(-1).t+p.notes.at(-1).d)*(song.bpm||120)/60]:[]));
 const nb=Math.max(1,Math.ceil((endQ-shift)/qpb-.05)),o=[];let j=-1;
 for(let b=0;b<nb;b++){const s=b*qpb+shift;while(j+1<hs.length&&hs[j+1].b<=s+.01)j++;
  const inBar=hs.find(h=>h.b>s+.01&&h.b<s+qpb-.01); /* no chord yet at the start of the bar: the first one written in it */
  const c=j>=0?hs[j]:inBar;o.push(c?{root:c.root,q:c.q}:null)}
 return o}

// A ready-made song's own chord chart ('G|C D|Am7'): first chord of each bar, repeated rep times
const QMAP={'':'maj',m:'min','7':'7',m7:'min7',maj7:'maj7',m6:'min6','6':'6','9':'9',dim:'dim',sus4:'sus4',add9:'add9',m9:'min9',m7b5:'m7b5'};
const PCN={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export function chartChords(L){if(!L?.ch)return null;
 const one=L.ch.split('|').map(b=>{const m=b.trim().split(/\s+/)[0].split('/')[0].match(/^([A-G])(#|b)?(.*)$/);if(!m)return null;
  return {root:(PCN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,q:QMAP[m[3]]||'maj'}});
 const o=[];for(let i=0;i<(L.rep||1);i++)o.push(...one);return o}

// Short text for the chord list: repeats are folded (C C C G -> C ×3 · G)
export function chordSummary(ch,max=24){const o=[];let last='',n=0;
 const push=()=>{if(last)o.push(n>1?`${last} ×${n}`:last)};
 ch.forEach(c=>{const l=chordLabel(c);if(l===last)n++;else{push();last=l;n=1}});push();
 return o.length>max?o.slice(0,max).join(' · ')+' …':o.join(' · ')}

// Where bar 1 starts when the file does not say (MIDI, ABC with an upbeat): the shift, in beats, whose chords fit the notes best
export function findUpbeat(song,key){const qpb=song.qpb||4;let best={s:0,f:-1e9};
 for(let s=0;s<qpb;s+=.5){const f=readChords(song,key,s).fit-(s?.004:0);if(f>best.f)best={s,f}}
 return best.s}

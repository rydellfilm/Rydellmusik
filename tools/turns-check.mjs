// Who is in front and what a solo looks like (src/turns.js), without a browser: node tools/turns-check.mjs
import {songTurns,loopTurn,inTurn,solo,songFronts,LEVEL} from '../src/turns.js';
let bad=0,good=0;const ok=(n,v,x='')=>{if(v)good++;else{bad++;console.error('FAIL',n,x)}};
const S=[['Intro',4,1],['Verse',8,1],['Chorus',8],['Verse',8],['Chorus',8],['Bridge',8],['Chorus',8],['Outro',4,1]].map(([name,bars,noMel])=>({name,bars,noMel:!!noMel}));
for(const lv of Object.keys(LEVEL)){const st=[0];S.forEach(x=>st.push(st.at(-1)+x.bars));const mel=(f)=>!S[st.findLastIndex(a=>a<=f)]?.noMel;
 const T=songTurns(S,{lead:'harp',others:['gtr','ep'],can:(id,f)=>id!=='harp'||mel(f),lv});
 ok(lv+' covers every bar once',T.every((q,i)=>q.from===(i?T[i-1].to:0)&&q.to>q.from)&&T.at(-1).to===56,JSON.stringify(T));
 ok(lv+' no solo where the melody rests',!T.some(q=>q.how==='solo'&&(q.from<12||q.from>=52)));
 const so=T.filter(q=>q.how==='solo');ok(lv+' both players get a solo',new Set(so.map(q=>q.front)).size===2,JSON.stringify(so));ok(lv+' the last chorus is the melody',T.find(q=>q.from===44).how==='theme'&&T.find(q=>q.from===44).to===52);
 ok(lv+' ends stronger than it starts',inTurn(T.find(q=>q.from===44),51,lv).swell>inTurn(T[0],0,lv).swell);
 for(const n of [8,12,16]){const F=[...Array(n*4)].map((_,b)=>loopTurn(b,{lead:'harp',others:['gtr','ep'],n,lv}));ok(lv+n+' loop: melody first, then each in turn',F[0].front==='harp'&&F[n*2-1].front==='gtr'&&F[n*4-1].front==='ep'&&F.every((q,b)=>b>=q.from&&b<q.to));
  ok(lv+n+' solo length',F.filter(q=>q.how==='solo').length===(lv==='little'?8:n*2))}}
ok('nobody but the lead: it solos itself',loopTurn(9,{lead:'harp',others:[],n:8,lv:'lot'}).how==='solo');ok('nobody at all',loopTurn(9,{lead:null,others:[],n:8,lv:'lot'}).front===null);
const E=(s,m,d)=>({s,n:[m],d,v:.65}),mel=[E(0,72,3.5),E(4,74,3.5),E(8,76,7)],sc=[0,2,4,5,7,9,11],step=(m,k)=>{let i=Math.abs(k);while(i){m+=Math.sign(k);if(sc.includes(((m%12)+12)%12))i--}return m};
for(const role of ['gtr','ep','harp','vox'])for(const bl of [16,12])for(let i=0;i<8;i++){const r=solo(mel,{role,i,n:8,bl,off:2,step,chord:[{s:0,d:8,v:.5,n:[48,52,55]}]});
 ok(`${role} bar ${i}/${bl}: eighths only, inside the bar, one key`,r.length&&r.every(e=>e.s%2===0&&e.s<bl&&e.d>0&&e.v<=1&&e.n.every(m=>sc.includes(m%12)&&m>40&&m<100)),JSON.stringify(r))}
const cnt=i=>solo(mel,{role:'harp',i,n:8,bl:16,off:2,step}).length;ok('busier further on, calm at the end',cnt(6)>cnt(0)&&cnt(7)===3,[0,6,7].map(cnt).join());
const line=(m,a,b,k=.5)=>{const o=[];for(let t=a;t<b;t+=k)o.push({t,d:k,m:m+[0,2,4,5,7,4,2,0][(t/k)%8]});return o};
ok('a written song: the one with the tune is in front',songFronts([{notes:line(74,0,8)},{notes:line(76,8,16)},{notes:line(36,0,16)},{notes:line(60,0,16),drum:true}],16,8).join()==='0,1');
console.log(`turns-check: ${good} ok, ${bad} failed`);process.exit(bad?1:0);

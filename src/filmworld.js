// More genres for the film composer (src/filmscore.js, Dary, Dec 27): History, Ocean, Mafia, and music from around the world ("lägg till etnogenrer i filmmusik").
// Each has its own scale, metre, rhythms and way of playing: grace notes, slides, tremolo, drones, quarter tones. New melodies in the style of a tradition, never an existing tune.
// K: the composer's building blocks. by: a genre's moods, each may have its own tempo, metre, scale and chords. rest: scale steps the tune may rest on besides the chord's notes, cents: quarter tones per step.
export function more(K){
const {FILM,chordOf,scaleOn,snapTo,stepBy,mod,pick,clamp,rngOf,voices,pad,bass,ost,flow,harpUp,run,tune,counter,chords,hitp,swell,roll,rises,starts,bassOf,timpOf,use,LYR,LYRB,LCAD,W,WB,WCAD}=K;
/* ---- shared ways of playing ---- */
const near=(p,m)=>{let x=p;while(x<m-6)x+=12;while(x>m+5)x-=12;return x};
/* the tune with a tradition's ornaments. how: grace (a quick neighbour before the note), slide (into the note), trem (long notes as repeated picks), mord (note, neighbour, note), pipe (high grace note before every note), cut (the same, on fiddle or flute: between two equal notes and on strong ones) */
function lead(X,S,inst,o={}){const f=FILM[inst],r=X.R('orn'+inst+S.i),how=o.how||'',s2=X.sb,T=X.sing(S,o.lo??62,o.hi??(o.lo??62)+17,o.as),v=o.v||.85,up=o.up||0,gl=.055*s2;let was=null;
 T.forEach((n,i)=>{if(o.bars&&!o.bars(n.i))return;const B=S.bars[n.i],sc=scaleOn(X.g.mode2||X.g.mode,B.ch),nx=T[i+1],same=nx&&nx.m===n.m;let b=n.b,m=(o.third?stepBy(n.m,o.third,sc,B.key):n.m)+up,d=o.ring?Math.max(n.d,o.ring):n.d-(same&&!/pipe|cut/.test(how)?.1:0)-(n.d>=X.q*.9&&!o.full?.1:0),a=v*(n.k===0?1.05:.94);const x={tag:o.tag},nb=u=>stepBy(m,u,sc,B.key);
  if(how==='pipe'){const g=near(B.key+7,m+7);X.add(inst,b,gl*.8,g>f.hi?nb(1):g,a,x);if(r()<.3&&n.d>=1)X.add(inst,b+gl*.8,gl*.7,nb(-1),a,x),b+=gl*.7;b+=gl*.8;d-=b-n.b}
  else if(how==='cut'&&n.d>=.3&&(was===n.m||n.k===0&&r()<.55||r()<.16)){X.add(inst,b,gl*.7,nb(r()<.6?1:2),a*.8,x);b+=gl*.7;d-=gl*.7}
  else if(how==='grace'&&n.d>=.45&&r()<(o.p??.4)){X.add(inst,b,gl,nb(r()<.7?1:-1),a*.75,x);b+=gl;d-=gl}
  else if(how==='mord'&&n.d>=.7&&r()<(o.p??.45)){X.add(inst,b,gl*1.2,m,a,x);X.add(inst,b+gl*1.2,gl,nb(1),a*.8,x);b+=gl*2.2;d-=gl*2.2}
  if((how==='slide'||o.slide)&&n.d>=.9&&r()<(o.p??.6))x.g=[r()<.75?-(m-nb(-1)>2?2:m-nb(-1)):1,.1+.12*r()];
  if(o.press&&n.d>=.9&&r()<.4)x.g=[-1,.07,.13+.1*r()]; /* a string pressed after the pluck */
  if((how==='trem'||o.trem)&&n.d>=(o.tremFrom??1)){const st=o.trem||(1/8*(s2>2?2:1)),k=Math.max(2,Math.round(d/st));for(let j=0;j<k;j++)X.add(inst,b+j*st,st*1.6,m,a*(j?(.5+.35*Math.sin(Math.PI*j/k)):1),x)}
  else X.add(inst,b,Math.max(.04,d),m,a,x);was=n.m})}
/* a held note under everything, taken anew every few bars. ms: steps above the key note, lo: where the lowest lies */
function drone(X,bs,inst,ms,o={}){const e=o.every||2;for(const B of bs)if(B.j%e===0){const n=Math.min(e,B.S.n-B.j),k=near(B.key,o.at||48);ms.forEach((x,i)=>X.add(inst,B.b+(o.roll||0)*i,X.q*n-.03-(o.roll||0)*i,k+x,o.v||.6,{tag:i&&FILM[inst].solo?String(i+1):o.tag}))}}
/* hands on drums. row: [beat, key, strength]; now and then a light stroke is left out, and the last bar of a part leads into the next with `fill` */
function hands(X,S,inst,row,o={}){const r=X.R('hands'+inst+S.i);for(const B of S.bars){const R=o.fill&&B.last&&S.n>=4&&S.i<X.secs.length-1?o.fill:Array.isArray(row[0][0])?row[B.j%row.length]:row;for(const [t,k,v] of R)if(t<X.q&&!(v<.4&&r()<.16))X.add(inst,B.b+t,o.d||1,k,(o.v??1)*v*(.93+.14*r()),{x:1})}}
/* strummed chord, low string first (or last, on the way up) */
function strum(X,bs,inst,pat,o={}){for(const B of bs){let m=B.key+B.ch.t[0];const lo=o.lo||40;while(m>=lo+12)m-=12;while(m<lo)m+=12;const s=new Set(B.ch.t),L=[m];while(L.length<(o.n||5))L.push(stepBy(L.at(-1),1,s,B.key));if(o.n>4&&L[1]-L[0]<5)L.splice(1,1);
 pat.forEach(([t,a,dir],i)=>{if(t>=X.q)return;const d=o.d||((pat[i+1]?.[0]??X.q)-t),N=dir<0?L.slice(-3).reverse():L;N.forEach((x,k)=>X.add(inst,B.b+t+k*.012*X.sb,d,x,(o.v||.7)*a,{tag:o.tag}))})}}
const T3=x=>x/3; /* triplet places */
/* the last chord: [instrument, notes as steps above the key note, near which key, length, strength, spread] */
const finish=(X,L)=>{X.close=(B,d)=>{for(const [i,ms,at,len=1,v=.7,sp=.05] of L)if(FILM[i].drum)X.add(i,B.b,4,ms,v);else ms.forEach((m,k)=>X.add(i,B.b+(X.end==='hit'?0:sp*k*X.sb),d*len,near(B.key,at)+m,v,{tag:FILM[i].solo&&k?String(k+1):undefined}))}};
const big=(X,L)=>{X.big=B=>{for(const [i,k,v=1,t=0] of L)X.add(i,B.b+t,4,k,v,{x:1})}};

const G={},GENRES=[],MOODS={},LEVEL={'history:solemn':.7,'history:forward':.8,'ocean:surface':.75,'ocean:deep':.95,'mafia:waltz':.95,'mafia:debt':.95,'mafia:vendetta':.85,'italy:tarantella':1.25,'italy:nostalgia':1.15,'tibet:temple':1,'tibet:plain':.82,'japan:garden':1.27,'japan:drums':.95,'arabic:desert':1.4,'arabic:market':1,'arabic:feast':1,'india:dawn':1.25,'india:dance':1.25,'greece:tavern':1.15,'greece:round':1,'greece:night':1.15,'spain:fiesta':.95,'spain:alone':2,'mexico:fiesta':1.3,'mexico:desert':1.25,'africa:village':1.05,'africa:savanna':.85}; /* how loud each player runs, so that all cues are about as loud on Play */
const genre=(id,name,where,g,moods)=>{G[id]=g;GENRES.push(where?[id,name,where]:[id,name]);if(moods)MOODS[id]=moods};

/* ---- History: solemn (a noble tune over held strings) or on the move ---- */
genre('history','History','',{mode:'dorian',keys:[0,2,4,5,7,9],A:['i bVII IV i','i bIII bVII IV','i v bVI bVII'],B:['bIII bVII i IV','bVI bIII IV i'],C:['i bVII bIII IV bVI bIII bVII bVII','bVI bVII i IV bVI bIII IV bVII'],lean:'bVII',home:'i',a:LYR,b:LYRB,cad:LCAD,a3:W,b3:WB,cad3:WCAD,con:[[1,1,-1],[4,-1,-1],[2,-1,1],[-1,3,-1]],form:'arch',band:history,
 by:{solemn:{bpm:[58,68],q:4,rub:1.2,rit:1.3},forward:{bpm:[98,112],q:[3,4],form:'build',rit:.6}}},[['solemn','Solemn'],['forward','On the move']]);
function history(X){const r=X.R('band'),slow=X.kind==='solemn',v=pick(r,['cello','oboe']),q=X.q,o1=q===3?[0,1,2,1,2,1]:[0,1,2,1,0,1,2,1];use(X,'basses','cellos','violas','violins2','violins','horn','timp','harp','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',st=(hi,vv)=>pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi,v:vv});
  if(S.k==='intro'){bass(X,b,'basses','hold',{v:.65});if(slow)pad(X,b,[['cellos',0],['violas',1]],{lo:45,hi:62,v:.55});else ost(X,b,'vcspic',o1,{st:.5,lo:43,v:.65,acc:[0]});if(S.n>2)b.slice(2).forEach(B=>harpUp(X,B,{v:.45,st:q/8}));continue}
  if(S.k==='outro'){st(67,.55);bass(X,b,'basses','hold',{v:.55});if(t)tune(X,{...S,k:'A'},v,{lo:v==='cello'?50:62,v:.8});continue}
  bass(X,b,'basses','hold',{v:C?.9:.7});st(C?74:69,C?.88:.58);
  if(!slow){ost(X,b,'vcspic',o1,{st:.5,lo:43,v:C?.8:.62,acc:[0,3]});if(e>.4||C)ost(X,b,'vlaspic',o1.map(x=>2-x),{st:.5,lo:55,v:C?.72:.55,acc:[0]});b.forEach(B=>{X.add('timp',B.b,1.5,timpOf(B),.35+.4*e);if(e>.45)X.add('timp',B.b+q-1,.8,timpOf(B,1),.3+.3*e);if(C){hitp(X,38,B.b+q-1,.22,{d:.5});hitp(X,38,B.b+q-.5,.28,{d:.5})}})}
  else if(e>.45||C)b.forEach(B=>{if(B.j%2===0)X.add('timp',B.b,3,timpOf(B),.3+.35*e)});
  if(t){if(S.k==='A'){tune(X,S,v,{lo:v==='cello'?50:64,hi:v==='cello'?67:81,v:.98});if(slow)b.forEach(B=>{if(B.j%2)harpUp(X,B,{v:.4,st:q/8})})}
   else if(B){tune(X,S,'horn',{lo:53,hi:70,v:.85});tune(X,S,v==='oboe'?'flute':'oboe',{lo:67,v:.6,bars:i=>i%4>=2,as:'A'});b.forEach(B=>harpUp(X,B,{v:.5,st:q/8}))}
   else if(C){tune(X,S,'violins',{lo:71,hi:88,v:1,full:1});tune(X,S,'horn',{lo:55,hi:70,v:.85,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.8});pad(X,b,[['trombone',0]],{n:3,lo:43,hi:57,v:.6})}
   else{tune(X,S,'violins',{lo:66,hi:83,v:.9,full:1});counter(X,S,v==='cello'?'horn':'cello',{lo:48,hi:62,v:.7})}}}
 rises(X,{soft:slow})}

/* ---- Ocean: everything moves in waves of two bars. On the surface light and wide, in the deep dark and slow ---- */
genre('ocean','Ocean','',{keys:[0,2,4,5,7,9],a:[[[0,2],[2,2]],[[0,3],[3,1]],[[0,1.5],[1.5,2.5]],[[1,1],[2,2]]],b:[[[0,4]],[[0,2],[2,2]],[[0,3],[3,1]]],cad:[[[0,4]],[[0,3]]],con:[[1,1,-1],[4,-1,-1],[2,-1,1],[-1,2,-1]],band:ocean,rub:1.6,rit:1.2,
 by:{surface:{mode:'lydian',bpm:[62,72],A:['Iadd9 II/I Iadd9 vi7','Iadd9 iii7 IVadd9 I/3'],B:['vi7 II IVadd9 I/3','bVIIadd9 IVadd9 Iadd9 II/I'],C:['IVadd9 I/3 vi7 II IVadd9 I/3 II II','Iadd9 II/I vi7 IVadd9 Iadd9 iii7 IVadd9 II'],home:'Iadd9',form:'arch'},
  deep:{mode:'dorian',bpm:[50,58],A:['i7 i7 bVI bVI','i7 iv7 i7 bVII'],B:['bVI bIII iv7 iv7','bVI bVI bIImaj7 bIImaj7'],C:['i7 bVI bIII bVII iv7 bVI bVII bVII','bVI bVII i7 i7 bVI bIII iv7 bVII'],lean:'bVII',home:'i',form:'low'}}},[['surface','The surface'],['deep','The deep']]);
function ocean(X){const r=X.R('band'),q=X.q,deep=X.kind==='deep',hi=pick(r,['flute','violin']);use(X,'basses','cellos','violas','violins2','violins','harp','piano','horn','perc');
 /* up through one bar and down through the next, loudest at the top */
 const wave=(b,inst,lo,n,v,off=0)=>b.forEach(B=>{const s=new Set(B.ch.t),L=[bassOf(B,lo)];while(L.length<n)L.push(stepBy(L.at(-1),1,s,B.key));if((B.j+off)%2)L.reverse();const st=q/n;L.forEach((m,k)=>{const h=(B.j+off)%2?1-k/n:k/n;X.add(inst,B.b+k*st,st*4,m,v*(.55+.5*h))})});
 /* strings swell with the wave: in for one bar, out for the next */
 const tide=(b,lo,hi,v)=>{pad(X,b,[['cellos',0],['violas',1],['violins2',2],['violins',3]],{lo,hi,v})};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B';
  bass(X,b,'basses','hold',{v:deep?.9:.65});
  if(deep){b.forEach(B=>{if(B.j%2===0){X.add('piano',B.b,q*2,bassOf(B,24),.6+.2*e);X.add('cellos',B.b,q*2-.05,bassOf(B,36),.7)}if(B.j%4===1)X.add('vibesbow',B.b+1,q*1.6,near(B.key+B.ch.t[2],76),.5);if(B.j%4===3)X.add('glass',B.b,q,near(B.key+B.ch.t[1],74),.5);if(B.j%8===4||S.k==='intro'&&B.j===0)hitp(X,36,B.b,.5);if(B.j%8===0&&S.k!=='C')X.add('fx',B.b,8,pick(r,[37,38,40]),.34)});
   if(S.k==='intro')continue;pad(X,b,[['violas',0],['violins2',1]],{lo:52,hi:69,v:C?.9:.5});wave(b,'harp',36,8,C?.6:.42);
   if(t){if(C){tune(X,S,'violins',{lo:67,hi:84,v:.95,full:1});tune(X,S,'horn',{lo:52,hi:69,v:.85,full:1})}else lead(X,S,B?'horn':'cello',{lo:B?50:50,hi:67,v:.92,how:B?'':'slide',full:1})}
   if(C)b.forEach(B=>{X.add('timp',B.b,3,timpOf(B),.55);if(B.j%4===0)hitp(X,52,B.b,.4,{d:8})});continue}
  wave(b,'harp',36,12,.62);if(S.k==='intro'){if(S.n>2)tide(b.slice(2),52,76,.4);continue}
  tide(b,50,C?81:76,C?.85:.5);if(S.k!=='A'||C)wave(b,'piano',45,16,C?.5:.36,1);
  if(t){if(S.k==='A'||S.k==='outro')tune(X,{...S,k:'A'},hi,{lo:67,hi:84,v:.8});else if(B){tune(X,S,'horn',{lo:55,hi:70,v:.75});tune(X,S,'glock',{lo:79,hi:93,v:.4,as:'A',bars:i=>i%4===3})}else if(C){tune(X,S,'violins',{lo:72,hi:91,v:1,full:1});tune(X,S,'horn',{lo:55,hi:72,v:.8,full:1})}else{tune(X,S,'violins',{lo:69,hi:86,v:.85,full:1});counter(X,S,'cello',{lo:48,hi:64,v:.7})}}
  if(C)b.forEach(B=>{if(B.j%4===0){hitp(X,49,B.b,.3);X.add('timp',B.b,3,timpOf(B),.45)}})}
 /* a breaking wave into the big part */
 starts(X,S=>{if(S.k==='C'){swell(X,S.b,.7);hitp(X,36,S.b,.6);run(X,'harp',S.b,86,14,{st:.12,v:.6,len:2})}else if(!deep&&S.k!=='outro')swell(X,S.b,.3)})}

/* ---- Mafia: a slow waltz in the minor, or something about to happen ---- */
genre('mafia','Mafia','',{mode:'harmonic',keys:[0,2,4,5,7,9],B:['iv i V7 i','bIII bVII iv V7'],lean:'V7',home:'i',band:mafia,rit:1.2,
 by:{waltz:{q:3,bpm:[84,98],A:['i i iv i','i iv V7 i','i V7 V7 i'],B:['iv i V7 i','bVI bIII iv V7','iv bVII bIII V7'],C:['i i iv iv i i V7 V7','iv iv i i bVI iv V7 V7'],a:W,b:WB,cad:WCAD,a3:W,b3:WB,cad3:WCAD,con:[[-1,-1,2],[3,-1,-1],[1,-1,-1],[-1,2,-1],[5,-1,-1]],form:'arch',rub:1.4},
  debt:{q:4,bpm:[58,66],mode:'minor',A:['i i bII i','i i bVI bII','i i iv bII'],B:['bVI bVI bII bII','iv iv bII i'],C:['i i bVI bVI iv iv bII V7','i bII i bII bVI iv V7 V7'],a:[[[0,1.5],[1.5,.5],[2,2]],[[.5,.5],[1,.5],[1.5,2.5]],[[0,.75],[.75,.25],[1,3]]],b:[[[0,4]],[[0,3],[3,1]]],cad:[[[0,4]]],con:[[1,-1,-1],[-1,2,-1],[1,1,-1]],form:'build',end:'hit',lean:'bII',rub:.8},
  vendetta:{q:3,bpm:[136,150],mode:'harmonic',A:['i i i i iv iv V7 V7','i i bII bII i i V7 V7'],B:['bVI bVI iv iv bII bII V7 V7'],C:['i i iv iv bVI bVI V7 V7','i i bII bII iv iv V7 V7'],a:[[[0,2],[2,1]],[[0,1],[1,1],[2,1]],[[0,3]]],b:[[[0,3]],[[0,2],[2,1]]],cad:[[[0,3]]],con:[[1,1,-1],[-1,2,-1],[3,-1,-1]],form:'build',end:'hit',rub:0,rit:.4}}},[['waltz','The family (slow waltz)'],['debt','A debt to collect'],['vendetta','Vendetta (fast waltz)']]);
function mafia(X){const r=X.R('band'),q=X.q;use(X,'cbpizz','basses','cellos','violas','violins2','violins','timp','horn');
 if(X.kind==='debt'){/* a heart, one low piano note, and somebody waiting in the dark (Dary did not like the first one, with brushes and a walking bass) */
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B';
   b.forEach(B=>{hitp(X,36,B.b,.55+.3*e);hitp(X,36,B.b+.5,.35+.25*e);if(C)hitp(X,36,B.b+2,.7),hitp(X,36,B.b+2.5,.5);if(B.j%2===0){const m=bassOf(B,24);X.add('piano',B.b,q*2,m,.85);X.add('piano',B.b,q*2,m+12,.6)}if(B.j%2===1)X.add('cbpizz',B.b+2.5,1.4,bassOf(B,28),.7)});
   bass(X,b,'basses','hold',{v:.75});if(S.k==='intro'){if(S.n>2)X.add('vlntrem',S.b+2*q,q*(S.n-2)-.1,S.key+72,.4);continue}
   /* the clock: short low strings, always the key note, whatever the harmony does */
   b.forEach(B=>{for(let k=0;k<q*2;k++)X.add('vcspic',B.b+k/2,.4,near(B.key,40),(k%4?.42:.6)+(C?.25:.12*e))});
   if(S.k!=='A')pad(X,b,[['vctrem',0],['vlatrem',1]],{lo:45,hi:62,v:C?.85:.5});
   if(t){if(S.k==='A'||S.k==='outro')tune(X,{...S,k:'A'},'cello',{lo:43,hi:60,v:.95});else if(B)lead(X,S,'mandtrem',{lo:62,hi:79,v:.8,bars:i=>i%4<3});else if(C){tune(X,S,'horn',{lo:48,hi:65,v:1,full:1});tune(X,S,'violins',{lo:60,hi:77,v:.9,full:1});pad(X,b,[['trombone',0]],{n:3,lo:40,hi:55,v:.8})}else{tune(X,S,'trpmute',{lo:58,hi:74,v:.8});counter(X,S,'cello',{lo:43,hi:58,v:.75})}}
   if(e>.4||C)b.forEach(B=>{if(B.j%2===1){X.add('timp',B.b+3,.8,timpOf(B),.6);X.add('tbnstac',B.b+3.5,.4,bassOf(B,36),.6);X.add('tubastac',B.b+3.5,.4,bassOf(B,29),.6)}})}
  X.close=(B,d)=>{for(const m of [24,36])X.add('piano',B.b,d*3,bassOf(B,m),1);X.add('cbspic',B.b,.5,bassOf(B,28),1);X.add('vcspic',B.b,.5,bassOf(B,36),1);X.add('tubastac',B.b,.5,bassOf(B,29),.9);X.add('tbnstac',B.b,.5,bassOf(B,36),.9);X.add('timp',B.b,3,timpOf(B),1);hitp(X,36,B.b,1)};rises(X);return}
 if(X.kind==='vendetta'){const o1=pick(r,[[0,1,2,1,2,1],[0,2,1,2,0,2],[0,0,1,0,2,0]]);
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B';
   ost(X,b,'vcspic',o1,{st:.5,lo:40,v:C?.95:.72,acc:[0]});b.forEach(B=>{X.add('cbspic',B.b,.6,bassOf(B,28),.9);if(e>.35||C)for(const k of [1,2])chords(X,[B],['vlaspic','vlaspic','vlnspic'],[[k,.3,k===1?1:.8]],{lo:55,v:C?.75:.5});if(B.j%2===0){X.add('piano',B.b,q*1.5,bassOf(B,24),.7);hitp(X,36,B.b,.45+.35*e)}});
   if(S.k==='intro')continue;pad(X,b,[['cellos',0],['violas',1]],{lo:45,hi:62,v:C?.8:.42});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,{...S,k:'A'},'mandtrem',{lo:62,hi:79,v:1,full:1});else if(B){tune(X,S,'horn',{lo:50,hi:67,v:.9,full:1});b.forEach(B=>{if(B.j%4===3)run(X,'violins2',B.b+q,near(B.key+79,79),6,{st:.25,v:.75})})}else if(C){tune(X,S,'trumpet',{lo:62,hi:79,v:1,full:1});tune(X,S,'violins',{lo:69,hi:86,v:1,full:1});tune(X,S,'horn',{lo:50,hi:67,v:.9,full:1});pad(X,b,[['trombone',0]],{n:3,lo:41,hi:55,v:.8})}else{tune(X,S,'trumpet',{lo:60,hi:77,v:.9,full:1});counter(X,S,'cello',{lo:43,hi:58,v:.8})}}
   if(e>.45||C)b.forEach(B=>{X.add('timp',B.b,1,timpOf(B),.6+.25*e);if(B.j%4===3)for(let k=0;k<3;k++)X.add('timp',B.b+k,.8,timpOf(B,k===1),.5+.2*e);if(C&&B.j%8===0)hitp(X,49,B.b,.6)})}
  rises(X);return}
 const v=pick(r,['trumpet','trumpet','clarinet']);
 const oom=(b,vv,who)=>b.forEach(B=>{X.add('cbpizz',B.b,1.6,B.j%2&&B.ch.bass===B.ch.t[0]?near(B.key+B.ch.t[2],33):bassOf(B,28),vv);const w=voices(B.ch,B.key,3,55,71,X.mw);X.mw=w;for(const k of [1,2])w.forEach((m,i)=>X.add(who,B.b+k+i*.012*X.sb,.8,m,vv*(k===1?.75:.65),{tag:'chords'}))});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B';
  if(S.k==='intro'){oom(b,.95,'agtr');if(t&&S.n>2)lead(X,{...S,k:'A'},'mandtrem',{lo:69,hi:84,v:.7,bars:i=>i>=2});continue}
  oom(b,C?1:.95,'agtr');pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:46,hi:C?72:67,v:C?.88:S.k==='A'?.42:.62});if(S.k!=='A')bass(X,b,'basses','hold',{v:.7});
  if(t){if(S.k==='A'||S.k==='outro')tune(X,{...S,k:'A'},v,{lo:62,hi:79,v:.85});else if(B){lead(X,S,'mandtrem',{lo:67,hi:84,v:.9});lead(X,S,'accordion',{lo:60,hi:74,v:.5,as:'A',bars:i=>i%4>=2})}else if(C){tune(X,S,'violins',{lo:72,hi:89,v:1,full:1});tune(X,S,'trumpet',{lo:60,hi:77,v:.85,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.85});counter(X,S,'horn',{lo:50,hi:64,v:.6,slow:1})}else{tune(X,S,'violins',{lo:67,hi:84,v:.88,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.75});lead(X,S,'mandolin',{lo:69,hi:86,v:.4,trem:.25})}}
  if(C)b.forEach(B=>{X.add('timp',B.b,1.5,timpOf(B),.45)})}
 rises(X,{soft:1})}

/* ---- Italy: a tarantella (two bars of 6/8 in one of ours, so places are thirds of a beat), or a slow waltz that remembers ---- */
const tar=[[[0,2/3],[T3(2),T3(1)],[1,T3(2)],[T3(5),T3(1)],[2,T3(2)],[T3(8),T3(1)],[3,1]],[[0,T3(1)],[T3(1),T3(1)],[T3(2),T3(1)],[1,T3(2)],[T3(5),T3(1)],[2,T3(1)],[T3(7),T3(1)],[T3(8),T3(1)],[3,1]],[[0,1],[1,T3(2)],[T3(5),T3(1)],[2,T3(1)],[T3(7),T3(1)],[T3(8),T3(1)],[3,T3(2)],[T3(11),T3(1)]]];
genre('italy','Italy','w',{keys:[0,2,5,7,9],band:italy,
 by:{tarantella:{mode:'harmonic',bpm:[126,140],q:4,A:['i i V7 i','i iv V7 i','i V7 i V7'],B:['bIII bVII bIII V7','iv i V7 i'],C:['bIII bIII bVII bVII iv i V7 V7','i i iv iv V7 V7 i V7'],a:tar,b:[[[0,1],[1,T3(2)],[T3(5),T3(1)],[2,1],[3,1]],[[0,T3(2)],[T3(2),T3(1)],[1,1],[2,1],[3,1]]],cad:[[[0,1],[1,1],[2,1.5]]],con:[[1,-1,1,1,-1,-1],[-1,-1,1,-1,2,-1],[1,1,-1,-1,-1,2]],form:'build',lean:'V7',home:'i',end:'hit'},
  nostalgia:{mode:'major',bpm:[78,92],q:3,A:['I I ii V7','I vi ii V7','I I/3 IV V7'],B:['vi iii IV I/5','IV iv6 I/3 V7'],C:['IV V7 iii7 vi ii V7 I V7','I III7 vi vi IV iv6 I/5 V7'],a:W,b:WB,cad:WCAD,a3:W,b3:WB,cad3:WCAD,con:[[2,-1,-1],[5,-1,-1],[1,1,-1],[-1,2,-1]],form:'arch',rub:1.5,rit:1.4,lean:'V7'}}},[['tarantella','Tarantella'],['nostalgia','Nostalgia (slow waltz)']]);
function italy(X){const r=X.R('band'),q=X.q;
 if(X.kind==='nostalgia'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B';
   b.forEach(B=>{const w=voices(B.ch,B.key,3,55,72,X.iw);X.iw=w;X.add('agtr',B.b,2.6,near(B.key+B.ch.bass,44),.95);w.forEach((m,k)=>X.add('agtr',B.b+.5+k*.5,1.8,m,.68));X.add('agtr',B.b+2,1,w[1],.62);X.add('agtr',B.b+2.5,1,w[0],.58)});
   if(S.k==='intro'){if(t&&S.n>2)lead(X,{...S,k:'A'},'accordion',{lo:67,hi:82,v:.5,bars:i=>i>=2});continue}
   if(S.k!=='A'){pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v:C?.8:.5});bass(X,b,'cbpizz','hold',{v:.75})}
   if(t){if(S.k==='A'||S.k==='outro')lead(X,{...S,k:'A'},'mandtrem',{lo:67,hi:84,v:.9});else if(B){lead(X,S,'accordion',{lo:64,hi:81,v:.75,how:'grace',p:.25});tune(X,S,'clarinet',{lo:58,hi:72,v:.5,as:'A',bars:i=>i%4>=2})}else if(C){tune(X,S,'violins',{lo:71,hi:88,v:.95,full:1});lead(X,S,'mandtrem',{lo:71,hi:88,v:.85});counter(X,S,'clarinet',{lo:55,hi:70,v:.65})}else{tune(X,S,'clarinet',{lo:62,hi:79,v:.75});lead(X,S,'mandolin',{lo:69,hi:86,v:.5,bars:i=>i%4===3,as:'B',trem:.25})}}}
  finish(X,[['agtr',[0,7,12,16,19,24],43,2,.7,.07],['mandtrem',[4],76,1,.7],['cellos',[0],48,1,.5],['violas',[7],55,1,.45],['accordion',[4,7],64,1,.35]]);big(X,[['hand',54,.7],['perc',49,.3]]);return}
 const tb=[[0,54,.9],[T3(1),55,.35],[T3(2),55,.5],[1,54,.6],[T3(4),55,.35],[T3(5),55,.5],[2,54,.8],[T3(7),55,.35],[T3(8),55,.5],[3,54,.62],[T3(10),55,.35],[T3(11),55,.55]],roll=[0,1,2,3].flatMap(k=>[0,1,2].map(j=>[k+j/3,54,.4+.05*(k*3+j)]));
 const go=(b,v,who)=>b.forEach(B=>{const m=near(B.key+B.ch.bass,40),f=near(B.key+B.ch.t[2],38),w=voices(B.ch,B.key,3,55,71,X.iw);X.iw=w;[0,1,2,3].forEach(k=>{X.add('cbpizz',B.b+k,.7,(k%2?f:m)-(m>45?12:0),v*(k%2?.8:1));w.forEach((x,i)=>X.add(who,B.b+k+2/3+i*.01*X.sb,.28,x,v*.62,{tag:'chords'}))})});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B';
  go(b,C?.95:.82,'agtr');if(S.k==='intro'){if(S.n>2)hands(X,{...S,bars:b.slice(2)},'hand',tb,{v:.7});continue}
  hands(X,S,'hand',tb,{v:C?1:.8,fill:roll});if(S.k!=='A'){chords(X,b,'accordion',[[0,.6,1],[1,.6,.8],[2,.6,1],[3,.6,.8]],{lo:55,v:.42})}
  if(C||e>.55){bass(X,b,'vcpizz','two',{lo:40,v:.75});b.forEach(B=>{hands(X,{...S,bars:[B]},'hand',[[0,36,.6],[2,36,.5]])})}
  if(!t)continue;
  if(S.k==='A'||S.k==='outro')lead(X,{...S,k:'A'},'mandolin',{lo:69,hi:86,v:1,trem:T3(.5),how:'grace',p:.2});else if(B)lead(X,S,'accordion',{lo:65,hi:82,v:.8,how:'mord'});
  else if(C){lead(X,S,'violin',{lo:71,hi:88,v:.85});lead(X,S,'mandolin',{lo:71,hi:88,v:1,trem:T3(.5)});lead(X,S,'accordion',{lo:62,hi:79,v:.75});tune(X,S,'clarinet',{lo:71,hi:88,v:.6})}
  else{tune(X,S,'clarinet',{lo:64,hi:81,v:.85});lead(X,S,'mandolin',{lo:69,hi:86,v:.75,trem:T3(.5)})}}
 finish(X,[['agtr',[0,7,12,15,19],43,1,.95,.02],['cbpizz',[0],36,1,1],['mandolin',[0,3,7,12],67,1,.9,.02],['accordion',[0,3,7],62,.8,.6,0],['hand',54,0,1,.9],['hand',36,0,1,.7]]);big(X,[['hand',54,1],['hand',36,1],['perc',49,.5]])}
/* ---- Tibet: bowls, bells and the big frame drum of a temple, or a flute over the high plain. No recording free to use exists of the long horns: low brass and basses hold their note ---- */
genre('tibet','Tibet','w',{mode:'mpenta',mode2:'mpenta',keys:[0,2,4,7,9],rest:[0,3,5,7,10],A:['I5 I5 bVII5 I5','I5 I5 IV5 I5'],B:['bIII5 bVII5 IV5 I5','IV5 IV5 bVII5 I5'],C:['I5 bVII5 IV5 I5 bIII5 bVII5 IV5 I5','I5 I5 bIII5 bIII5 bVII5 bVII5 IV5 I5'],lean:'bVII5',home:'I5',maj:false,a:[[[0,1.5],[1.5,.5],[2,2]],[[0,3],[3,.5],[3.5,.5]],[[0,1],[1,.5],[1.5,2.5]]],b:[[[0,4]],[[0,2],[2,2]],[[0,1],[1,3]]],cad:[[[0,4]],[[0,3]]],con:[[1,-1,1],[1,1,-1],[-1,-1,1],[2,-1,-1]],band:tibet,rub:1.6,rit:1,
 by:{temple:{bpm:[50,58],form:'low',end:'ring'},plain:{bpm:[60,70],form:'arch'}}},[['temple','Temple'],['plain','The high plain']]);
function tibet(X){const r=X.R('band'),q=X.q,temple=X.kind==='temple';
 const bowls=(b,v)=>b.forEach(B=>{const k=B.key+(B.key>6?-12:0);if(B.j%2===0)X.add('bowl',B.b,q*2,62+k%12,v);if(B.j%4===1)X.add('bowl',B.b+2,q*2,near(k+67,66),v*.7)});
 /* the drum that starts slowly and closes in on itself, with the cymbals after it */
 const closing=(b0,n,v)=>{let t=0,st=1.5;while(t<n){X.add('hand',b0+t,2,36,v*(.5+.5*t/n),{x:1});t+=st;st=Math.max(.125,st*.84)}};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],M=S.k[0]==='B';
  bowls(b,temple?.85:.6);drone(X,b,'basses',[0],{at:33,v:.75});
  if(temple){drone(X,b,'trombone',[0],{at:41,v:.62});if(S.k!=='intro'){drone(X,b,'cellos',[0,7],{at:40,v:.5});b.forEach(B=>{X.add('hand',B.b,4,36,.75,{x:1});X.add('hand',B.b+2,3,37,.4,{x:1});if(B.j%2)X.add('hand',B.b+3,3,pick(r,[81,82,83]),.45,{x:1});if(B.j%4===3){X.add('hand',B.b+q-1.5,5,80,.5,{x:1})}})}
   if(S.k==='intro'){hitp(X,52,S.b,.45,{d:8});continue}
   if(t&&!C)lead(X,S.k==='outro'?{...S,k:'A'}:S,'bansuri',{lo:70,hi:87,v:M?.7:.6,how:'slide',p:.7,bars:S.k==='outro'?i=>i%4<2:i=>i%4!==3});
   if(C){drone(X,b,'tuba',[0],{at:33,v:.8,every:1});drone(X,b,'horn',[7],{at:45,v:.6});pad(X,b,[['violas',0],['violins2',1]],{lo:52,hi:72,v:.7});if(t){lead(X,S,'bansuri',{lo:74,hi:91,v:1,how:'slide',full:1});tune(X,S,'violins',{lo:67,hi:84,v:.66,full:1})}b.forEach(B=>{if(B.j%2===0)hitp(X,52,B.b,.55,{d:8});hitp(X,36,B.b,.6);hitp(X,36,B.b+2,.45)})}
   continue}
  /* the plain: a lute-like figure, wide strings, the flute far away */
  const fig=pick(X.R('fig'),[[0,2,4,3,2,3,1,2],[0,1,2,3,4,3,2,1],[0,2,1,3,2,4,3,1]]),sc=new Set([0,3,5,7,10]);
  b.forEach(B=>{let m=near(B.key+B.ch.bass,46);if(m<44)m+=12;const L=[m];while(L.length<5)L.push(stepBy(L.at(-1),L.length===1?2:1,sc,B.key));fig.forEach((k,j)=>X.add('gayageum',B.b+j/2,j?1.6:3,L[k],(S.k==='intro'?.6:.72)*(j%4?.75:1)))});
  if(S.k==='intro')continue;pad(X,b,[['cellos',0],['violas',1],['violins2',2],...(C?[]:[['violins',3]])],{lo:45,hi:74,v:C?.72:.42});
  if(t){if(C){tune(X,S,'violins',{lo:72,hi:89,v:.72,full:1});tune(X,S,'horn',{lo:53,hi:70,v:.65,full:1});lead(X,S,'bansuri',{lo:74,hi:91,v:1,how:'slide'})}else if(M){tune(X,S,'cello',{lo:50,hi:67,v:.85});lead(X,S,'bansuri',{lo:72,hi:89,v:.5,as:'A',how:'slide',bars:i=>i%4===3})}else lead(X,S.k==='outro'?{...S,k:'A'}:S,'bansuri',{lo:70,hi:87,v:.8,how:'slide'})}
  if(e>.4||C)b.forEach(B=>{X.add('hand',B.b,3,36,.6,{x:1});X.add('hand',B.b+1.5,2,41,.35,{x:1});X.add('hand',B.b+3,2,37,.4,{x:1});if(B.j%4===0)X.add('hand',B.b,5,80,.4,{x:1})})}
 starts(X,(S,P)=>{if(S.k==='outro')return;if(temple)closing(S.b-Math.min(P.n*q,8),Math.min(P.n*q,8)-.1,S.k==='C'?.9:.55);if(S.k==='C'){swell(X,S.b,.7);hitp(X,52,S.b,.7,{d:8})}});
 finish(X,[['bowl',[0,7],62,3,.9,.3],['basses',[0],33,1.3,.75],['cellos',[0,7],45,1.2,.5,0],...(temple?[['trombone',[0],41,1,.5]]:[['gayageum',[0,7,12,19],46,3,.6,.12]]),['hand',36,0,1,.8],['hand',81,0,1,.5]]);big(X,[['hand',36,1],['perc',52,.9],['perc',36,.9],['hand',80,.8]])}

/* ---- Japan: koto, shakuhachi and the silence between them, or the big drums. A taiko free to use in film does not exist among open recordings: concert bass drum, toms and frame drums play its part ---- */
genre('japan','Japan','w',{mode:'insen',maj:false,keys:[0,2,4,7,9],rest:[0,7],A:['I5 I5 bII5 I5','I5 IV5 I5 I5'],B:['IV5 IV5 bVI5 I5','bVI5 bII5 bVI5 I5'],C:['I5 IV5 bVI5 I5 IV5 bVI5 bII5 I5','I5 I5 bVI5 bVI5 IV5 IV5 bII5 I5'],lean:'bII5',home:'I5',b:[[[0,4]],[[0,2],[2,2]],[[1,1],[2,2]]],cad:[[[0,4]],[[0,3]]],con:[[-1,-1,1],[1,-1,-1],[2,-1,-1],[-1,1,-1]],band:japan,
 by:{garden:{bpm:[56,66],form:'low',rub:2,rit:1.4,a:[[[0,1],[1,.5],[1.5,2.5]],[[0,1.5],[1.5,.5],[2,2]],[[.5,.5],[1,1],[2,2]]]},drums:{bpm:[96,110],form:'build',end:'hit',a:[[[0,1.5],[1.5,.5],[2,2]],[[0,2],[2,1],[3,1]],[[0,.5],[.5,.5],[1,3]]]}}},[['garden','Garden'],['drums','Big drums']]);
function japan(X){const r=X.R('band'),q=X.q,sc=new Set([0,1,5,7,8]);
 /* the koto's open strings: a slow broken figure with the string pressed after the pluck, and now and then a run down all of them */
 const strings=(b,v,dense)=>b.forEach(B=>{const m=near(B.key+B.ch.bass,48),L=[m];while(L.length<7)L.push(stepBy(L.at(-1),L.length===1?3:1,sc,B.key));const F=dense?[[0,0],[.5,3],[1,2],[1.5,4],[2,1],[2.5,3],[3,2],[3.5,5]]:pick(r,[[[0,0],[1.5,2],[2,3]],[[0,0],[1,3],[2.5,2]],[[0,0],[2,4],[2.5,3],[3,2]]]);
  F.forEach(([t,k],j)=>X.add('gayageum',B.b+t,q,L[k],v*(j?.72:1),j&&!dense&&r()<.3?{g:[-1,.08,.15]}:{}));if(!dense&&B.j%4===3){let x=near(B.key,84);for(let j=0;j<7;j++){X.add('koto',B.b+2+j*.11*X.sb,1.5,x,v*(.75-.05*j));x=stepBy(x,-1,sc,B.key)}}});
 const taiko=(b,how)=>b.forEach(B=>{const R=how===2?[[0,36,1],[.75,41,.55],[1,41,.6],[1.5,36,.75],[2,36,.95],[2.5,45,.55],[2.75,45,.5],[3,41,.8],[3.5,45,.65]]:[[0,36,.9],[1.5,41,.6],[2,36,.7],[3,41,.55],[3.5,45,.45]];R.forEach(([t,k,v])=>{hitp(X,k,B.b+t,v,{d:2});if(k===36)X.add('hand',B.b+t,2,36,v*.9,{x:1})});for(const t of how===2?[0,.5,1,1.5,2,2.5,3,3.5]:[1,3])hitp(X,77,B.b+t,.3,{d:.5})});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],M=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(X.kind==='garden'){strings(b,S.k==='intro'?.7:.8);if(S.k==='intro'){X.add('bowl',S.b,q*2,near(S.key+60,64),.45);continue}
   if(S.k!=='A')pad(X,b,[['violas',0],['violins2',1]],{lo:55,hi:74,v:C?.6:.38});
   if(t){if(M)lead(X,S,'koto',{lo:64,hi:81,v:.95,ring:2,press:1});else{lead(X,Z,'shaku',{lo:60,hi:77,v:.9,how:'slide',p:.75,bars:i=>i%4!==3||i===S.n-1});if(C){tune(X,S,'violins',{lo:67,hi:84,v:.62,full:1});tune(X,S,'cello',{lo:48,hi:65,v:.5})}}}
   b.forEach(B=>{if(B.j%4===0&&S.k!=='A')hitp(X,36,B.b,.4);if(B.j%4===2)hitp(X,76,B.b+3,.3,{d:1});if(C){hitp(X,36,B.b,.55);hitp(X,41,B.b+2.5,.35)}});if(e>.3)drone(X,b,'cellos',[0],{at:38,v:.55});continue}
  if(S.k==='intro'){b.forEach(B=>{hitp(X,36,B.b,.8);X.add('hand',B.b,2,36,.8,{x:1});if(B.j%2)hitp(X,41,B.b+2,.5,{d:2})});if(t&&S.n>2)lead(X,{...S,k:'A'},'shaku',{lo:60,hi:77,v:.75,how:'slide',bars:i=>i>=2});continue}
  if(M){strings(b,.85,1);taiko(b.filter(B=>B.j%2===0),1);if(t)lead(X,S,'shaku',{lo:62,hi:78,v:.9,how:'slide'});drone(X,b,'basses',[0],{at:33,v:.7});continue}
  taiko(b,C||e>.5?2:1);drone(X,b,'basses',[0],{at:33,v:.75});ost(X,b,'vcspic',[0,0,1,0,0,2,0,1],{st:.5,lo:40,v:C?.85:.6,acc:[0,3,6]});if(C||e>.45)strings(b,.7,1);
  if(t){if(C){tune(X,S,'violins',{lo:69,hi:86,v:.8,full:1});tune(X,S,'horn',{lo:53,hi:70,v:.75,full:1});lead(X,S,'shaku',{lo:62,hi:78,v:.95});drone(X,b,'trombone',[0],{at:43,v:.7})}else{lead(X,Z,'shaku',{lo:60,hi:77,v:.95,how:'slide'});if(S.k!=='A')tune(X,Z,'violins',{lo:67,hi:84,v:.7,full:1})}}}
 /* wood on wood, faster and faster, before the big part */
 starts(X,(S,P)=>{if(S.k==='C'||X.kind==='drums'&&S.k==='A2'){let t=0,st=.75;const n=Math.min(4,P.n*q);while(t<n-.05){hitp(X,76,S.b-n+t,.3+.4*t/n,{d:.5});t+=st;st=Math.max(.11,st*.8)}if(S.k==='C'){swell(X,S.b,.6);if(X.kind==='drums')hitp(X,52,S.b,.7,{d:8})}}});
 finish(X,X.kind==='garden'?[['gayageum',[0,7,12,19],45,3,.8,.18],['koto',[0,7,12],67,3,.7,.2],['violas',[7],55,1.1,.35],['basses',[0],33,1.2,.5]]:[['perc',36,0,1,1],['hand',36,0,1,1],['perc',41,0,1,.9],['gayageum',[0,7,12],45,2,.9,.02],['basses',[0],33,1,.8],['violins',[0],72,1,.7],['horn',[7],53,1,.7]]);big(X,[['perc',36,1],['hand',36,1],['perc',52,.8],['perc',41,.9]])}

/* ---- Arabic: the scales are maqamat, with real quarter tones in Bayati (its second step) and Rast (its third and seventh). Everyone plays the tune, each in their own way ---- */
const RH={maqsum:[[0,60,1],[.5,61,.7],[1.5,61,.75],[2,60,.95],[3,61,.75]],saidi:[[0,60,1],[.5,61,.7],[1.5,60,.85],[2,60,.95],[3,61,.75]],malfuf:[[0,60,1],[.75,61,.75],[1.5,61,.75],[2,60,.95],[2.75,61,.75],[3.5,61,.75]]},ghost=[[.25,62,.28],[1,63,.35],[1.25,62,.25],[2.5,63,.36],[2.75,62,.25],[3.5,62,.38],[3.75,62,.28]];
genre('arabic','Arabic','w',{keys:[2,7,0,9],maj:false,rest:[0,7,5],lean:'bVII5',home:'I5',band:arabic,
 by:{desert:{mode:'bayati',cents:{2:-50},bpm:[58,68],form:'low',rub:1.8,rit:1.2,A:['I5 I5 IV5 I5','I5 bVII5 IV5 I5'],B:['IV5 IV5 bVII5 I5','bVI5 IV5 bVII5 I5'],C:['I5 IV5 bVII5 I5 bVI5 IV5 bVII5 I5'],a:[[[0,1.5],[1.5,.25],[1.75,.25],[2,2]],[[0,1],[1,.5],[1.5,.5],[2,2]],[[.5,.5],[1,.5],[1.5,.5],[2,2]]],b:[[[0,4]],[[0,2],[2,1],[3,1]]],cad:[[[0,4]],[[0,3]]],con:[[1,-1,-1],[1,1,-1],[-1,1,1],[-1,-1,1]]},
  market:{mode:'hijaz',bpm:[96,110],form:'build',end:'hit',A:['I5 I5 bII5 I5','I5 IV5 bVII5 I5'],B:['IV5 IV5 bVII5 I5','bII5 bII5 bVII5 I5'],C:['I5 bII5 bVII5 I5 IV5 bII5 bVII5 I5'],lean:'bVII5',a:[[[0,.5],[.5,.5],[1,.5],[1.5,.5],[2,1],[3,1]],[[0,.75],[.75,.25],[1,.5],[1.5,.5],[2,.5],[2.5,1.5]],[[0,1],[1,.5],[1.5,.5],[2,.5],[2.5,.5],[3,1]]],b:[[[0,1.5],[1.5,.5],[2,2]],[[0,1],[1,1],[2,2]]],cad:[[[0,1],[1,2]],[[0,3]]],con:[[1,1,-1,-1],[-1,1,-1,-1,1],[1,-1,1,1,-1],[-1,-1,1,-1]]},
  feast:{mode:'rast',maj:true,cents:{4:-50,11:-50},bpm:[108,120],form:'build',end:'hit',A:['I5 I5 V5 I5','I5 IV5 V5 I5'],B:['IV5 IV5 V5 I5','V5 V5 IV5 I5'],C:['I5 IV5 V5 I5 IV5 IV5 V5 I5'],lean:'V5',a:[[[0,.5],[.5,.5],[1,.5],[1.5,.5],[2,.5],[2.5,.5],[3,1]],[[0,1],[1,.5],[1.5,.5],[2,1],[3,.5],[3.5,.5]],[[.5,.5],[1,.5],[1.5,.5],[2,.5],[2.5,.5],[3,1]]],b:[[[0,1],[1,1],[2,2]],[[0,1.5],[1.5,.5],[2,2]]],cad:[[[0,1],[1,2]]],con:[[1,1,-1,1],[1,-1,-1,1],[-1,-1,1,1],[1,1,1,-2]]}}},[['desert','Desert (Bayati)'],['market','Old market (Hijaz)'],['feast','Feast (Rast)']]);
function arabic(X){const r=X.R('band'),q=X.q,slow=X.kind==='desert',beat=[...RH[X.kind==='feast'?'malfuf':pick(r,['maqsum','saidi'])],...ghost],roll=[...RH.maqsum.slice(0,3),...[2,2.25,2.5,2.75,3,3.25,3.5,3.75].map((t,i)=>[t,i%2?62:61,.5+.06*i])],riq=[[0,54,.6],[.5,55,.35],[1,55,.35],[1.5,54,.45],[2,54,.55],[2.5,55,.35],[3,54,.45],[3.5,55,.35]];
 const oud=(b,v)=>b.forEach(B=>{const m=near(B.key+B.ch.bass,43),f=B.ch.bass===0?m-5<38?m+7:m-5:m;(slow?[[0,m,1],[1.5,f,.6],[2,m,.75],[3.5,f,.5]]:[[0,m,1],[.5,m,.6],[1.5,f,.7],[2,m,.9],[3,f,.7],[3.5,m,.55]]).forEach(([t,x,a])=>X.add('oud',B.b+t,1.5,x,v*a))});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],M=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  oud(b,slow?.85:.9);drone(X,b,'basses',[0],{at:36,v:.6});
  if(slow){if(S.k==='intro'){drone(X,b,'cellos',[0,7],{at:45,v:.42});if(t&&S.n>2)lead(X,{...S,k:'A'},'ney',{lo:66,hi:79,v:.7,how:'slide',bars:i=>i>=2});continue}
   drone(X,b,'violas',[0,7],{at:55,v:.4});
   if(t){if(C){for(const [i,l] of [['violins',67],['violins2',55],['cello',50]])lead(X,S,i,{lo:l,hi:l+17,v:i==='cello'?.5:.75,full:1,how:'slide',p:.3});lead(X,S,'qanun',{lo:67,hi:84,v:.8,trem:.125,tremFrom:1})}else if(M)lead(X,S,'qanun',{lo:62,hi:79,v:.95,how:'grace',trem:.125,tremFrom:2});else lead(X,Z,'ney',{lo:66,hi:79,v:.95,how:'slide',p:.7})}
   if(S.k!=='A'||C)hands(X,{...S},'hand',[[0,36,.8],[1.5,42,.4],[2,41,.55],[3,42,.45],[3.5,42,.3]],{v:C?1:.8});continue}
  if(S.k==='intro'){hands(X,S,'hand',beat,{v:.8});continue}
  hands(X,S,'hand',beat,{v:C?1:.88,fill:roll});if(S.k!=='A')hands(X,S,'hand',riq,{v:C?.9:.7});if(C||e>.5)hands(X,S,'hand',[[0,36,.7],[2,36,.6]],{});
  if(!t){drone(X,b,'violas',[0,7],{at:55,v:.4});continue}
  if(S.k==='A'||S.k==='outro')lead(X,Z,'qanun',{lo:62,hi:79,v:1,how:'grace',trem:.125,tremFrom:1});
  else if(M){lead(X,S,'ney',{lo:66,hi:79,v:.9,how:'cut'});lead(X,S,'qanun',{lo:74,hi:88,v:.55,as:'A',how:'grace',bars:i=>i%2===1})}
  else{lead(X,S,'qanun',{lo:62,hi:79,v:.95,how:'grace',trem:.125,tremFrom:1});for(const [i,l] of C?[['violins',67],['violins2',55],['cello',50]]:[['violins2',62]])lead(X,S,i,{lo:l,hi:l+17,v:i==='cello'?.55:.85,how:'cut'});if(C)lead(X,S,'ney',{lo:66,hi:79,v:.8})
   /* the strings answer in the holes */if(C)b.forEach(B=>{if(B.j%4===3)run(X,'violins2',B.b+q,near(B.key+79,79),6,{st:.25,v:.7})})}}
 starts(X,S=>{if(S.k==='C'){swell(X,S.b,.5);hitp(X,36,S.b,.6)}});
 finish(X,[['oud',[0,7],43,2,.95,.03],['qanun',[0,7,12],62,2,.95,.03],['basses',[0],36,1,.75],['cellos',[0,7],48,1,.6,0],['violins2',[0],62,1,.6],['hand',60,0,1,1],['hand',36,0,1,.8]]);big(X,[['hand',60,1],['hand',36,1],['hand',54,.8],['perc',36,.8]])}

/* ---- India: a raga over a drone, with slides between the notes. No free recording of a tanpura exists: the sitar's open strings, softly plucked, play its figure. Tabla in a cycle of sixteen beats ---- */
genre('india','India','w',{keys:[0,1,2],rest:[0,7],lean:'I5',home:'I5',band:india,A:['I5 I5 I5 I5'],B:['I5 I5 I5 I5'],C:['I5 I5 I5 I5 I5 I5 I5 I5'],
 by:{dawn:{mode:'bhairav',maj:true,bpm:[54,62],form:'low',rub:2,rit:1.2,a:[[[0,2],[2,1],[3,1]],[[0,1.5],[1.5,.5],[2,2]],[[0,1],[1,3]]],b:[[[0,4]],[[0,3],[3,1]]],cad:[[[0,4]]],con:[[1,-1,1],[1,1,-1],[-1,1,1],[-1,-1,1]]},
  dance:{mode:'kafi',maj:false,bpm:[88,100],form:'build',end:'hit',a:[[[0,.5],[.5,.5],[1,1],[2,.5],[2.5,.5],[3,1]],[[0,1],[1,.5],[1.5,.5],[2,1],[3,.5],[3.5,.5]],[[0,.5],[.5,.25],[.75,.25],[1,1],[2,1],[3,1]]],b:[[[0,1],[1,1],[2,2]],[[0,1.5],[1.5,.5],[2,2]]],cad:[[[0,1],[1,3]],[[0,4]]],con:[[1,1,-1,1],[1,-1,-1,1],[-1,1,1,-1],[1,1,1,-1]]}}},[['dawn','Dawn (slow raga)'],['dance','Dance (tabla)']]);
function india(X){const r=X.R('band'),q=X.q,slow=X.kind==='dawn';
 const tab=(b,rows,v)=>b.forEach(B=>{const c=100*(((B.key+5)%12)-6);for(const [t,k,a] of rows[B.j%4])if(!(a<.35&&r()<.2))X.add('tabla',B.b+t,1,k,v*a*(.92+.16*r()),{x:1,...(k>40?{c}:{})})});
 const dha=(t,a=1)=>[[t,36,a],[t,41,a*.9]],dhin=(t,a=1)=>[[t,38,a*.9],[t,42,a*.75]],tin=(t,a=1)=>[[t,42,a*.8]],na=(t,a=1)=>[[t,41,a*.85]],te=(...T)=>T.map(t=>[t,45,.32]);
 const theka=[[...dha(0),...dhin(1),...dhin(2),...dha(3,.9),...te(.5,1.5,2.5,3.5)],[...dha(0,.9),...dhin(1),...dhin(2),...dha(3,.9),...te(.5,2.75,3.5)],[...dha(0,.8),...tin(1),...tin(2),...na(3),...te(.5,1.5,3.5)],[...na(0),...dhin(1),...dhin(2),...dha(3),...te(.5,.75,2.5,3.25),...na(3.5,.7),...na(3.75,.8)]];
 const quick=theka.map((R,i)=>[...R,...te(.25,.75,1.25,1.75,2.25,3.75),...dha(1.5,.6),...(i===3?[...dha(3.25,.8),...dha(3.5,.9)]:na(2.5,.55))]);
 const tanpura=(b,v)=>b.forEach(B=>{const k=near(B.key,49);(slow?[[0,k-5<43?k+7:k-5],[1,k+12],[2,k+12],[3,k]]:[[0,k-5<43?k+7:k-5],[1,k+12],[1.5,k+12],[2.5,k]]).forEach(([t,m],i)=>X.add('sitar',B.b+t,q*1.5,m,v*(i===3?1:.8),{tag:'drone'}))});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],M=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S,wind=(v,p)=>lead(X,Z,'bansuri',{lo:71,hi:88,v,how:'slide',p,as:M?'B':'A'});
  tanpura(b,.42);drone(X,b,'cellos',[0,7],{at:45,v:S.k==='intro'?.3:.42,every:4});if(S.k==='intro'){if(S.n>2&&t)lead(X,{...S,k:'A'},'sitar',{lo:58,hi:75,v:.8,press:1,ring:2,bars:i=>i>=2});continue}
  if(slow){if(S.k!=='A')pad(X,b,[['violas',0],['violins2',1]],{lo:52,hi:69,v:C?.7:.35});if(t){if(M)lead(X,S,'sitar',{lo:58,hi:75,v:1,press:1,ring:2,how:'mord'});else{wind(C?.95:.85,.8);if(C){lead(X,S,'violins',{lo:67,hi:84,v:.85,how:'slide',p:.5,full:1});lead(X,S,'sitar',{lo:58,hi:75,v:.8,ring:1.5})}}}
   if(S.k!=='A'&&S.k!=='outro')tab(b,theka,C?.85:.6);continue}
  tab(b,C||e>.5?quick:theka,C?1:.85);
  if(C||e>.45)drone(X,b,'basses',[0],{at:36,v:.55,every:4});
  if(!t)continue;
  if(M){wind(.85,.5);b.forEach(B=>{if(B.j%2)for(let k=0;k<8;k++)X.add('sitar',B.b+k/2,.8,near(B.key,72),.34*(k%4?.8:1),{tag:'drone'})})}
  else{lead(X,Z,'sitar',{lo:58,hi:75,v:1,press:1,how:'mord',p:.3,ring:1});if(C){lead(X,S,'violins',{lo:67,hi:84,v:.85,how:'slide',p:.4,full:1});lead(X,S,'violins2',{lo:55,hi:72,v:.75,full:1});wind(.8,.3);b.forEach(B=>{for(let k=0;k<16;k++)if(k%4)X.add('sitar',B.b+k/4,.6,near(B.key,72),.3,{tag:'drone'})})}}}
 /* a figure played three times that lands on the first beat of the new part */
 starts(X,(S,P)=>{if(slow||S.k==='outro'||P.n<2)return;for(let k=0;k<3;k++)[[0,36,.9],[0,41,.8],[.25,45,.5],[.5,41,.85],[.75,41,.7]].forEach(([t,i,v])=>X.add('tabla',S.b-3+k+t,1,i,v,{x:1}));if(S.k==='C')swell(X,S.b,.4)});
 finish(X,[['sitar',[0,7,12,19,24],49,3,.8,.09],['bansuri',[0],72,1.3,.55],['cellos',[0,7],45,1.2,.5,0],['tabla',36,0,1,.9],['tabla',42,0,1,.8]]);big(X,[['tabla',36,1],['tabla',42,1],['hand',80,.7],['perc',36,.6]])}
/* ---- Greece: bouzoukis in thirds at the tavern, a round dance in seven, or a slow lonely dance in nine. In the last two a beat of ours is an eighth note ---- */
genre('greece','Greece','w',{keys:[0,2,4,7,9],band:greece,
 by:{tavern:{mode:'harmonic',bpm:[96,112],q:4,form:'build',end:'hit',A:['i i iv V7','i V7 i i','i iv V7 i'],B:['bIII bVII iv V7','iv i V7 i'],C:['iv iv i i V7 V7 i V7','i bVII bVI V7 iv i V7 V7'],lean:'V7',home:'i',a:[[[0,.5],[.5,.5],[1,1],[2,.5],[2.5,.5],[3,1]],[[0,1.5],[1.5,.5],[2,1],[3,.5],[3.5,.5]],[[0,1],[1,.5],[1.5,.5],[2,.5],[2.5,1.5]]],b:[[[0,1],[1,.5],[1.5,.5],[2,2]],[[0,2],[2,1],[3,1]]],cad:[[[0,1],[1,2]],[[0,3]]],con:[[1,-1,1,1,-1],[-1,-1,1,-1],[1,1,-1,-1],[-1,2,-1,-1]]},
  round:{mode:'mixolydian',bpm:[228,252],q:7,form:'build',end:'hit',A:['I I bVII I','I IV bVII I','I bVII IV I'],B:['IV IV I I','vi vi bVII I'],C:['I I IV IV bVII bVII I I','IV IV I I vi bVII I I'],lean:'bVII',home:'I',a:[[[0,2],[2,1],[3,1],[4,1],[5,1],[6,1]],[[0,3],[3,2],[5,2]],[[0,1],[1,1],[2,1],[3,2],[5,1],[6,1]],[[0,2],[2,1],[3,2],[5,2]]],b:[[[0,3],[3,4]],[[0,3],[3,2],[5,1],[6,1]]],cad:[[[0,3],[3,3]]],con:[[1,1,-1,-1,1],[-1,-1,1,1,-1],[1,-1,-1,1],[-1,1,1,-1]]},
  night:{mode:'hijaz',maj:false,bpm:[112,126],q:9,form:'low',A:['I I bII I','I iv bII I'],B:['iv iv bII I','bvii iv bII I'],C:['iv iv I I bvii bII bII I','iv bII I I bvii iv bII I'],lean:'bII',home:'I',rub:1,rit:1.2,a:[[[0,3],[3,1],[4,2],[6,3]],[[0,2],[2,1],[3,1],[4,2],[6,3]],[[1,1],[2,2],[4,1],[5,1],[6,3]]],b:[[[0,4],[4,2],[6,3]],[[0,2],[2,2],[4,5]]],cad:[[[0,2],[2,4]],[[0,6]]],con:[[1,-1,-1,1],[-1,1,-1,-1],[1,1,-1,-1]]}}},[['tavern','Tavern by the harbour'],['round','Round dance (7/8)'],['night','Late night dance (9/8)']]);
function greece(X){const r=X.R('band'),q=X.q,K=X.kind,duo=(S,o={})=>{const lo=o.lo??67,p={how:'grace',p:.25,trem:K==='tavern'?.125:.25*X.sb/2.2,tremFrom:K==='tavern'?1:K==='night'?2:3,v:o.v??1,tag:'melody',bars:o.bars,as:o.as};lead(X,S,'bouzouki',{...p,lo,hi:lo+14});if(o.two)lead(X,S,'bouzouki',{...p,lo,hi:lo+14,third:-2,v:(o.v??1)*.75,tag:'second'})};
 /* low string, then the chord in the holes */
 const comp=(b,v,P)=>b.forEach(B=>{const m=near(B.key+B.ch.bass,42),f=near(B.key+B.ch.t[2],40),w=voices(B.ch,B.key,3,55,70,X.gw);X.gw=w;for(const [t,k,a] of P){if(typeof k==='string'){const x=k==='f'?f:m;X.add('nylon',B.b+t,1.4,x,v*a);X.add('cbpizz',B.b+t,1.2,x-12<28?x:x-12,v*a*.85)}else w.forEach((x,i)=>X.add('agtr',B.b+t+i*.009*X.sb,k,x,v*a*.6,{tag:'chords'}))}});
 const CP={tavern:[[0,'b',1],[1,.4,1],[2,'f',.85],[3,.4,1],[3.5,.3,.7]],round:[[0,'b',1],[1,.7,.7],[2,.7,.8],[3,'f',.85],[4,.8,.9],[5,'b',.8],[6,.8,.9]],night:[[0,'b',1],[1,.7,.7],[2,'f',.8],[3,.7,.7],[4,'b',.9],[5,.7,.7],[6,'b',.95],[7,'f',.8],[8,1,.9]]}[K];
 const DR={tavern:[[0,60,.8],[1,61,.5],[2,60,.6],[3,61,.6],[3.5,62,.35],[1.5,62,.3],[1,55,.4],[3,55,.45]],round:[[0,60,1],[2,62,.35],[3,61,.75],[4,62,.3],[5,61,.75],[6,62,.35],[0,54,.6],[3,55,.5],[5,55,.5],[1,62,.28]],night:[[0,60,.8],[2,61,.5],[4,60,.7],[6,60,.75],[7,61,.5],[8,61,.6],[5,62,.3],[3,62,.3]]}[K];
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S,wind=K==='round'?'clarinet':'accordion';
  comp(b,C?1:.88,CP);
  if(S.k==='intro'){if(t&&S.n>1)duo({...S,k:'A'},{v:.8,bars:i=>i>=S.n/2});continue}
  if(K!=='night'||S.k!=='A')hands(X,S,'hand',DR,{v:C?1:.72});
  if(K==='night'){if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:46,hi:67,v:C?.55:.3})}else if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1]],{lo:48,hi:65,v:C?.48:.28});
  if(!t)continue;
  if(S.k==='A'||S.k==='outro')duo(Z,{two:K!=='night'||S.k==='outro'});
  else if(B)lead(X,S,wind,{lo:wind==='clarinet'?64:62,hi:81,v:.85,how:wind==='clarinet'?'slide':'grace',p:.45});
  else if(C){duo(S,{two:1});lead(X,S,'violins',{lo:K==='night'?64:69,hi:86,v:.62,full:1});if(K!=='night')lead(X,S,wind,{lo:60,hi:77,v:.75,how:'grace'});else lead(X,S,'cello',{lo:45,hi:62,v:.6,how:'slide',p:.4})}
  else{lead(X,S,K==='night'?'clarinet':'violin',{lo:K==='night'?58:67,hi:K==='night'?75:84,v:.85,how:'cut'});duo(S,{v:.7,as:'B',bars:i=>i%4===3})}}
 starts(X,S=>{if(S.k==='C'){if(K!=='night')run(X,'bouzouki',S.b,81,8,{st:K==='tavern'?.125:.25,v:.8});swell(X,S.b,.35)}});
 finish(X,[['nylon',[0,7,12],43,2,.95,.03],['agtr',[0,K==='tavern'?3:4,7],60,1.5,.75,.02],['cbpizz',[0],33,1.5,.95],['bouzouki',[0,K==='tavern'?3:4,7,12],67,2,.9,.03],['cellos',[0,7],48,1,.5,0],['hand',60,0,1,K==='night'?.5:1]]);big(X,[['hand',60,1],['hand',36,.9],['hand',54,.8],['perc',36,.5]])}

/* ---- Spain: flamenco in its circle of twelve beats (two bars of three here: accents 12, 3 and then 6, 8, 10), with claps, box drum and castanets, or one guitar alone in the evening ---- */
genre('spain','Spain','w',{mode:'hijaz',maj:false,q:3,keys:[4,9,2,7],lean:'bII',home:'I',band:spain,
 by:{fiesta:{bpm:[100,112],form:'build',end:'hit',A:['I I bII I','iv bIII bII I','I bII bII I'],B:['iv iv bIII bII','bvii bVI bII I'],C:['iv iv bIII bIII bII bII I I','I bII I bII iv bIII bII I'],a:[[[0,1],[1,.5],[1.5,1.5]],[[0,.5],[.5,.5],[1,.5],[1.5,.5],[2,1]],[[.5,.5],[1,.5],[1.5,.5],[2,.5],[2.5,.5]]],b:[[[0,1],[1,1],[2,1]],[[0,1],[1,.5],[1.5,.5],[2,1]]],cad:[[[0,1],[1,1.5]],[[0,2]]],con:[[-1,-1,1,-1],[1,-1,-1,-1],[1,1,-1,-1],[-1,1,-1,-1]]},
  alone:{bpm:[52,60],form:'low',rub:2.6,rit:1.8,A:['iv bIII bII I','I bII I I','iv bVI bII I'],B:['iv iv bVI bII','bvii iv bII I'],C:['iv bvii bIII bVI iv bII I I','bVI bVI bIII bIII iv bII bII I'],a:[[[0,1.5],[1.5,.5],[2,1]],[[0,1],[1,.5],[1.5,.5],[2,1]],[[.5,.5],[1,.5],[1.5,1.5]]],b:[[[0,2],[2,1]],[[0,3]]],cad:[[[0,3]],[[0,2.5]]],con:[[-1,-1,1],[1,-1,-1],[2,-1,-1],[-1,1,-1]]}}},[['fiesta','Flamenco (claps and castanets)'],['alone','Lonely guitar']]);
function spain(X){const r=X.R('band'),q=X.q;
 const grip=B=>{const s=new Set(B.ch.t),L=[near(B.key+B.ch.bass,45)];while(L[0]<40)L[0]+=12;while(L.length<6)L.push(stepBy(L.at(-1),1,s,B.key));if(L[1]-L[0]<5)L.splice(1,1);return L.slice(0,5)};
 const hitg=(B,t,v,up,d=.4)=>{const L=grip(B);(up?L.slice(-3).reverse():L).forEach((m,i)=>X.add('nylon2',B.b+t+i*.006*X.sb,d,m,v*(up?.75:1)))};
 /* rasgueado: the fingers roll out over the strings one after the other, the last stroke rings */
 const roll=(B,t,v,n=4,ring=.9)=>{const st=.068*X.sb;for(let k=0;k<=n;k++)hitg(B,t+k*st,v*(k===n?1:.55+.09*k),k%2===1&&k<n,k===n?ring:st*1.1)};
 if(X.kind==='alone'){
  /* thumb and fingers of the one guitar: bass, then a broken chord. trem: the tune as quick repeated notes over the thumb */
  const arp=(b,v)=>b.forEach(B=>{const L=grip(B),w=L.slice(1);X.add('nylon',B.b,q,L[0],v);pick(r,[[0,1,2,1,2],[0,2,1,2,1],[1,2,3,2,1]]).forEach((k,i)=>X.add('nylon',B.b+.5+i*.5,1.6,w[Math.min(k,w.length-1)],v*(.62-.04*(i%2))))});
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   arp(b,S.k==='intro'?.7:.62);if(S.k==='intro'){if(S.n>1)roll(b[0],0,.4,3,2.5);continue}
   if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?72:67,v:C?.42:.24});
   if(t){if(B)lead(X,S,'nylon',{lo:67,hi:83,v:.72,trem:.125,tremFrom:.9,ring:1,tag:'melody'});else lead(X,Z,'nylon',{lo:64,hi:81,v:1,how:'mord',p:.5,ring:1.4,slide:0,tag:'melody'});
    if(C){lead(X,S,'violins',{lo:69,hi:86,v:.5,full:1});lead(X,S,'cello',{lo:45,hi:62,v:.45,how:'slide',p:.4})}
    b.forEach(B=>{if(B.j%4===3&&r()<.8)run(X,'nylon',B.b+2.95,near(B.key+76,76),6,{st:.11,v:.6,down:1,len:.3})})}
   if(C)b.forEach(B=>{if(B.j%2)X.add('palma',B.b+2,.5,41,.35);if(B.j%4===0)hitp(X,36,B.b,.35)})}
  finish(X,[['nylon',[0,7,12,16,19,24],40,3,.8,.14],['violas',[7],55,1,.35],['cellos',[0],48,1,.4]]);big(X,[['hand',36,.5],['palma',41,.5]]);return}
 const ACC=[[0,1.5],[0,1,2]];
 const claps=(b,v,full)=>b.forEach(B=>{const A=ACC[B.j%2];for(let k=0;k<6;k++){const t=k/2,a=A.includes(t);X.add('palma',B.b+t,.5,39,v*(a?.95:.4)*(.92+.12*r()),{x:1});if(full)X.add('palma',B.b+t+.25,.5,40,v*(.4+.1*r()),{x:1})}});
 const box=(b,v)=>b.forEach(B=>{for(const t of ACC[B.j%2])X.add('palma',B.b+t,.6,t===0?36:38,v*(t===0?1:.75),{x:1});for(const t of [.75,1.25,2.25,2.75])if(r()<.6)X.add('palma',B.b+t,.5,38,v*.25,{x:1});if(B.j%2)X.add('palma',B.b+2.5,.6,36,v*.7,{x:1})});
 const cast=(b,v)=>b.forEach(B=>{for(const t of ACC[B.j%2])X.add('palma',B.b+t,.4,41,v,{x:1});for(let k=0;k<4;k++)X.add('palma',B.b+(B.j%2?2.5:1)+k*.125,.3,42,v*(.45+.1*k),{x:1})});
 const gtr=(b,v,big)=>b.forEach(B=>{if(B.j%2===0){hitg(B,0,v,0,.45);hitg(B,.5,v*.5,1,.4);hitg(B,1,v*.55,0,.4);if(big)roll(B,1.5,v*.95,3,.5);else hitg(B,1.5,v*.95,0,.45);hitg(B,2,v*.5,1,.4);hitg(B,2.5,v*.6,0,.4)}else{hitg(B,0,v,0,.4);hitg(B,.5,v*.5,1,.4);hitg(B,1,v*.95,0,.4);hitg(B,1.5,v*.5,1,.4);if(B.j%4===3||big)roll(B,2,v,4,.6);else hitg(B,2,v*.95,0,.6)}});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  gtr(b,C?.95:.75,C||e>.6);claps(b,S.k==='intro'?.6:C?1:.72,S.k!=='intro'&&S.k!=='A'||C);if(S.k==='intro')continue;
  box(b,C?1:.75);if(C||e>.5)cast(b,C?.8:.5);bass(X,b,'cbpizz','hold',{v:.8});
  if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?72:67,v:C?.5:.28});
  if(!t)continue;
  if(B){lead(X,S,'violins',{lo:67,hi:84,v:.8,full:1});lead(X,S,'nylon',{lo:64,hi:81,v:.7,as:'A',bars:i=>i%4===3,tag:'melody'})}
  else{lead(X,Z,'nylon',{lo:64,hi:81,v:1,how:'mord',p:.4,tag:'melody'});if(C){lead(X,S,'trumpet',{lo:62,hi:79,v:.85,how:'grace',p:.4});lead(X,S,'violins',{lo:69,hi:86,v:.65,full:1})}else if(S.k!=='A'&&S.k!=='outro')lead(X,S,'flute',{lo:69,hi:86,v:.85,how:'cut'})}
  /* picado: quick runs down to the key note in the last bar of a phrase */
  b.forEach(B=>{if(B.j%4===3&&B.j<S.n-1)run(X,'nylon',B.b+3,near(B.key+64,64),9,{st:1/6,v:.9,down:1,len:.3})})}
 starts(X,S=>{if(S.k==='C'){run(X,'nylon',S.b,near(S.key+76,76),12,{st:1/6,v:.95,len:.3});for(let k=0;k<8;k++)X.add('palma',S.b-1+k/8,.3,42,.35+.07*k,{x:1})}});
 finish(X,[['nylon2',[0,7,12,16,19,24],40,1.5,1,.008],['nylon',[0,12],52,1.5,.9,0],['cbpizz',[0],28,1.5,1],['violins',[0],76,.6,.7],['trumpet',[0],64,.5,.7],['palma',36,0,1,1],['palma',39,0,1,1],['palma',41,0,1,.8]]);big(X,[['palma',36,1],['palma',39,1],['palma',41,.9],['hand',36,.8]])}

/* ---- Mexico: a mariachi whose bars change between two groups of three and three of two, or a trumpet over the desert ---- */
genre('mexico','Mexico','w',{band:mexico,lean:'V7',
 by:{fiesta:{mode:'major',q:3,keys:[0,2,5,7,9],bpm:[160,174],form:'build',end:'hit',home:'I',A:['I I V7 V7 V7 V7 I I','I I IV IV V7 V7 I I'],B:['IV IV I I V7 V7 I I','vi vi iii iii IV IV V7 V7'],C:['IV IV I I V7 V7 I I','I I7 IV IV I/5 V7 V7 V7'],a:[[[0,.5],[.5,.5],[1,.5],[1.5,1.5]],[[0,1],[1,1],[2,1]],[[0,1.5],[1.5,1.5]],[[0,1],[1,.5],[1.5,.5],[2,1]]],b:[[[0,3]],[[0,1],[1,1],[2,1]],[[0,2],[2,1]]],cad:[[[0,1],[1,1.5]],[[0,2.5]]],con:[[1,1,-1],[-1,-1,1],[2,-1,-1],[1,-1,-1]]},
  desert:{mode:'harmonic',q:4,keys:[2,4,7,9],bpm:[58,66],form:'low',home:'i',rub:1.8,rit:1.6,A:['i i iv i','i bVI V7 i','i iv i V7'],B:['bVI bIII V7 i','iv i bVI V7'],C:['iv iv i i bVI bVI V7 V7','bIII bVII bVI V7 iv i V7 V7'],a:[[[0,1.5],[1.5,.5],[2,2]],[[.5,.5],[1,.5],[1.5,2.5]],[[0,3],[3,.5],[3.5,.5]]],b:[[[0,4]],[[0,2],[2,1],[3,1]]],cad:[[[0,4]],[[0,3]]],con:[[2,-1,-1],[4,-1,-1],[1,1,-1],[-1,2,-1]]}}},[['fiesta','Mariachi'],['desert','Desert trumpet']]);
function mexico(X){const r=X.R('band'),q=X.q;
 if(X.kind==='desert'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   b.forEach(B=>{const m=near(B.key+B.ch.bass,43),w=voices(B.ch,B.key,3,55,70,X.dw);X.dw=w;X.add('nylon',B.b,3.5,m,.85);[[.5,0],[1,1],[1.5,2],[2,1],[3,2],[3.5,1]].forEach(([t,k])=>X.add('nylon',B.b+t,1.8,w[k],.5+.05*(k===2)));X.add('nylon',B.b+2.5,1.4,near(B.key+B.ch.t[2],45),.6);if(B.j%4===0&&S.k!=='intro')w.forEach((x,i)=>X.add('agtr',B.b+i*.05*X.sb,4,x,.55))});
   if(S.k==='intro'){pad(X,b,[['violins2',2]],{n:3,lo:60,hi:79,v:.3});continue}
   pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?74:67,v:C?.52:.28});if(S.k!=='A')hands(X,S,'palma',[[0,70,.35],[1,70,.5],[1.5,70,.3],[2,70,.35],[3,70,.5],[3.5,70,.3]],{});if(S.k!=='A')bass(X,b,'cbpizz','two',{v:.75});
   if(t){if(B){lead(X,S,'nylon',{lo:64,hi:81,v:.95,how:'grace',ring:1.5,tag:'melody'});lead(X,S,'nylon',{lo:64,hi:81,v:.7,third:-2,ring:1.5,tag:'second'})}else{lead(X,Z,'trumpet',{lo:62,hi:79,v:1,how:'slide',p:.35,full:1});if(C){lead(X,S,'trumpet2',{lo:62,hi:79,v:.9,third:-2,full:1});tune(X,S,'violins',{lo:69,hi:86,v:.6,full:1});tune(X,S,'cello',{lo:45,hi:62,v:.45})}}}
   if(C)b.forEach(B=>{X.add('timp',B.b,2,timpOf(B),.4)})}
  finish(X,[['nylon',[0,7,12,15,19],43,3,.8,.12],['trumpet',[7],62,1,.5],['violas',[3],55,1,.42],['cellos',[0],43,1,.5],['violins2',[7],67,1,.4]]);big(X,[['perc',49,.4],['hand',36,.6]]);return}
 /* six eighths as three and three, then as two, two and two. The big bass guitar plays octaves: plucked bass and a low guitar string */
 const vih=(b,v)=>b.forEach(B=>{const w=voices(B.ch,B.key,4,57,76,X.vw);X.vw=w;const P=B.j%2?[[0,1,1],[.5,.5,-1],[1,.95,1],[1.5,.5,-1],[2,.95,1],[2.5,.55,-1]]:[[0,1,1],[.5,.55,1],[1,.5,-1],[1.5,1,1],[2,.55,1],[2.5,.5,-1]];for(const [t,a,d] of P)(d<0?w.slice().reverse():w).forEach((m,i)=>X.add('agtr',B.b+t+i*.008*X.sb,.38,m,v*a*.62,{tag:'chords'}))});
 const gui=(b,v)=>b.forEach(B=>{const m=bassOf(B,28),f=near(B.key+B.ch.t[2],m+4);(B.j%2?[[0,m,1],[1,f,.85],[2,m,.9]]:[[0,m,1],[1.5,f,.9]]).forEach(([t,x,a])=>{X.add('cbpizz',B.b+t,.9,x,v*a);X.add('nylon',B.b+t,.9,x+12,v*a*.7)})});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  vih(b,C?1:.85);gui(b,C?1:.9);if(S.k==='intro'){if(t&&S.n>2)for(const [i,h] of [['trumpet',0],['trumpet2',-2]])lead(X,{...S,k:'A'},i,{lo:67,hi:83,v:.8,third:h,bars:i=>i>=S.n/2});continue}
  if(S.k!=='A'||C)hands(X,S,'palma',[[[0,70,.8],[.5,70,.4],[1,70,.4],[1.5,70,.75],[2,70,.4],[2.5,70,.4]],[[0,70,.8],[.5,70,.4],[1,70,.75],[1.5,70,.4],[2,70,.75],[2.5,70,.4]]],{v:C?.9:.6});
  if(!t){pad(X,b,[['violas',1],['violins2',2]],{lo:55,hi:72,v:.4});continue}
  const brass=(v,o={})=>{lead(X,Z,'trumpet',{lo:67,hi:83,v,...o});lead(X,Z,'trumpet2',{lo:67,hi:83,v:v*.82,third:-2,...o})},fid=(v,o={})=>{lead(X,Z,'violins',{lo:69,hi:86,v,full:1,...o});lead(X,Z,'violins2',{lo:69,hi:86,v:v*.85,third:-2,full:1,...o})};
  if(S.k==='A'||S.k==='outro')brass(.92);
  else if(B){fid(.9);brass(.7,{as:'A',bars:i=>i%4===3})}
  else if(C){brass(1);fid(.9);lead(X,S,'violin',{lo:81,hi:96,v:.45,full:1});b.forEach(B=>{if(B.j%8===7)for(let k=0;k<4;k++)X.add('trpstac',B.b+1+k*.5,.3,near(B.key+B.ch.t[k%3],74),.7)})}
  else{fid(.85,{bars:i=>i%4<2});brass(.85,{bars:i=>i%4>=2})}}
 starts(X,S=>{if(S.k==='C'){run(X,'violins',S.b,86,10,{st:.25,v:.8});for(let k=0;k<6;k++)X.add('palma',S.b-1.5+k/4,.3,70,.4+.08*k,{x:1})}});
 finish(X,[['agtr',[0,4,7,12],60,.8,.75,.01],['nylon',[0,7,12],40,.9,.9,.01],['cbpizz',[0],28,1,1],['trumpet',[4],72,.6,.95],['trumpet2',[0],72,.6,.85],['violins',[0,7],79,.6,.8,0],['violins2',[4],72,.6,.7]]);big(X,[['palma',70,1],['hand',36,.8],['perc',49,.5]])}

/* ---- Africa: balafons, drums and bell in twelve pulses, or thumb piano and harp over the savanna. Of a kora only two free notes exist: the folk harp plays its part ---- */
const P12=(k,s,v=1)=>[...s].flatMap((c,i)=>c==='.'?[]:[[i/3,k,v*(c==='X'?1:c==='x'?.7:.38)]]);
genre('africa','Africa','w',{band:africa,keys:[0,2,5,7,9],
 by:{village:{mode:'mixolydian',mode2:'penta',bpm:[112,124],form:'build',end:'hit',home:'I',lean:'V',A:['I I IV I','I IV I V','I I V IV'],B:['IV IV I I','vi IV I V'],C:['I I IV IV I I V V','IV I V I IV I V V'],a:[[[0,T3(2)],[T3(2),T3(1)],[1,T3(2)],[T3(5),T3(4)],[3,1]],[[T3(1),T3(1)],[T3(2),T3(1)],[1,T3(2)],[T3(5),T3(1)],[2,2]],[[0,1],[1,T3(2)],[T3(5),T3(1)],[2,T3(2)],[T3(8),T3(4)]]],b:[[[0,1],[1,1],[2,2]],[[0,T3(5)],[T3(5),T3(1)],[2,2]]],cad:[[[0,T3(2)],[T3(2),T3(4)]],[[0,2]]],con:[[-1,-1,1,-1],[1,-1,-1,-1],[1,1,-1,-1],[-1,1,-1,-1]]},
  savanna:{mode:'major',mode2:'penta',bpm:[70,80],form:'arch',home:'Iadd9',lean:'V',rub:.8,rit:1.4,A:['I iii vi IV','I vi IV V','I V vi IV'],B:['vi iii IV I','IV I/3 ii7 V'],C:['I V vi iii IV I/3 IV V','IV V vi vi IV V I V'],a:[[[0,1.5],[1.5,.5],[2,2]],[[0,1],[1,T3(2)],[T3(5),T3(1)],[2,2]],[[0,3],[3,1]]],b:[[[0,2],[2,2]],[[0,4]]],cad:[[[0,4]],[[0,3]]],con:[[1,1,-1],[2,-1,-1],[-1,2,-1],[1,2,-1]]}}},[['village','Village drums'],['savanna','Savanna']]);
function africa(X){const r=X.R('band'),q=X.q,sc5=new Set([0,2,4,7,9]);
 /* two players' hands lock together: one in groups of two pulses, one in groups of three */
 const lock=(b,inst,v,lo,tags)=>b.forEach(B=>{const s=new Set(B.ch.t),L=[near(B.key+B.ch.t[0],lo)];while(L.length<6)L.push(stepBy(L.at(-1),1,s,B.key));const F=X.mf||(X.mf=[0,1,2,3].map(()=>Math.floor(r()*3)));for(let k=0;k<12;k++){if(k%3!==2)X.add(inst,B.b+k/3,.8,L[(k%3===0?0:2)+(F[k>>2]===1&&k%3===0?1:0)],v*(k%3?.7:.95),{tag:tags?.[0]});if(k%2===0)X.add(inst,B.b+k/3,.7,L[3+(k/2+F[(k>>2)%4])%3],v*(k%4?.62:.8),{tag:tags?.[1]})}});
 if(X.kind==='savanna'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',e=S.e[0],Z=S.k==='outro'?{...S,k:'A'}:S;
   lock(b,'mbira',S.k==='intro'?.9:C?.8:.85,52);
   if(S.k==='intro')continue;
   b.forEach(B=>{const s=new Set(B.ch.t),L=[bassOf(B,36)];while(L.length<9)L.push(stepBy(L.at(-1),1,s,B.key));[0,3,5,4,6,5,7,6,5,4,3,5].forEach((k,i)=>{if(i%6!==1)X.add('folkharp',B.b+i/3,1.6,L[k],(C?.8:.62)*(i%6?.75:1))});if(B.j%4===3){let m=near(B.key,86);for(let k=0;k<8;k++){X.add('folkharp',B.b+2.4+k*.15,1.4,m,.6-.03*k);m=stepBy(m,-1,sc5,B.key)}}});
   bass(X,b,'basses','hold',{v:C?.8:.55});pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v:C?.65:S.k==='A'?.28:.42});
   if(S.k!=='A')hands(X,S,'phu',[...P12(70,'x.ox.ox.ox.o',.6),...P12(36,'X.....x.....',.55),...(C||e>.5?P12(40,'...x....x.x.',.5):[])],{v:C?1:.75});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'flute',{lo:67,hi:84,v:.8,how:'cut'});else if(B)tune(X,S,'cello',{lo:50,hi:67,v:.95,full:1});else if(C){tune(X,S,'violins',{lo:71,hi:88,v:1,full:1});tune(X,S,'horn',{lo:53,hi:70,v:.9,full:1});b.forEach(B=>X.add('timp',B.b,2,timpOf(B),.45))}else{tune(X,S,'violins',{lo:67,hi:84,v:.8,full:1});lead(X,S,'balafon',{lo:74,hi:88,v:.6,as:'B',bars:i=>i%4===3,trem:T3(.5),tremFrom:1})}}}
  rises(X,{soft:1});finish(X,[['mbira',[0,7,12,16],52,2,.8,.12],['folkharp',[0,7,12,16,19,24],43,2.5,.8,.1],['cellos',[0,7],48,1,.55,0],['violins2',[4],64,1,.5],['flute',[7],74,.9,.4],['basses',[0],36,1,.5]]);big(X,[['phu',36,1],['hand',36,.8],['perc',49,.4]]);return}
 const bell=P12(68,'X.x.xx.x.x.x',.75).map(([t,k,v],i)=>[t,i===0?68:67,v]),sh=P12(70,'XooXooXooXoo',.6),low=[...P12(36,'X.....X..x..',1),...P12(38,'...x.x...x.x',.8)],mid=[...P12(40,'..xX..o.xX..',.85),...P12(41,'x....x.x....',.6)],hi=[...P12(43,'.xx.xx.xx.xx',.5),...P12(45,'X..X..X..X..',.55)],talk=[...P12(39,'X.xX.xX.xXxx',.9),...P12(44,'.x..x..x....',.7)];
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  const I=S.k==='intro';hands(X,S,'phu',bell,{v:I?1.3:.7});hands(X,S,'phu',sh,{v:I?1.2:.6});if(I){hands(X,S,'hand',[[0,36,.9],[2,36,.6]],{});if(S.n>1)hands(X,{...S,bars:b.slice(S.n>>1)},'phu',low,{v:1.2});continue}
  hands(X,S,'phu',low,{v:1});if(!X.talk&&(S.k!=='A'||e>.4))hands(X,S,'phu',mid,{v:.85});if(C||e>.45&&!B)hands(X,S,'phu',hi,{v:.8,fill:talk});if(C)hands(X,S,'hand',[[0,36,.9],[2,36,.7]],{});
  lock(b,'balafon',C?.8:t?.62:.7,65,['left hand','right hand']);bass(X,b,'cbpizz','332',{v:.95});
  if(S.k!=='A'){pad(X,b,[['cellos',0],['violas',1]],{lo:48,hi:65,v:C?.45:.28})}
  if(!t)continue;
  /* one calls, the others answer */
  if(S.k==='A'||S.k==='outro'){lead(X,Z,'balafon',{lo:72,hi:89,v:1,tag:'melody',trem:T3(.5),tremFrom:1});lead(X,Z,'balafon',{lo:72,hi:89,v:.7,third:-2,tag:'second',trem:T3(.5),tremFrom:1})}
  else if(B){lead(X,S,'bansuri',{lo:71,hi:88,v:.85,how:'cut',bars:i=>i%4<2});for(const [i,h] of [['violins',0],['violins2',-2]])lead(X,S,i,{lo:67,hi:84,v:.6,third:h,full:1,bars:i=>i%4>=2})}
  else if(C){lead(X,S,'balafon',{lo:72,hi:89,v:1,tag:'melody',trem:T3(.5),tremFrom:1});for(const [i,h,v] of [['violins',0,.7],['violins2',-2,.6]])lead(X,S,i,{lo:69,hi:86,v,third:h,full:1});tune(X,S,'horn',{lo:53,hi:70,v:.7,full:1});chords(X,b,'tbnstac',[[0,.3,1],[T3(5),.3,.8]],{lo:46,v:.6})}
  else{lead(X,S,'balafon',{lo:72,hi:89,v:.95,tag:'melody',bars:i=>i%4<2,trem:T3(.5),tremFrom:1});for(const [i,h] of [['clarinet',0],['flute',2]])lead(X,S,i,{lo:62,hi:79,v:.7,third:h,bars:i=>i%4>=2})}}
 starts(X,S=>{if(S.k==='C'||S.k==='A2'){[0,1,2,3,4,5].forEach(k=>X.add('phu',S.b-2+k/3,1,k%2?41:39,.6+.07*k,{x:1}));X.add('phu',S.b-.0001,2,36,.9,{x:1})}});
 finish(X,[['phu',36,0,1,1],['phu',39,0,1,.9],['phu',68,0,1,.7],['hand',36,0,1,.9],['balafon',[0,4,7,12],72,1,.7,.01],['cbpizz',[0],36,1,1],['violins',[0],76,.6,.7],['horn',[0],60,.6,.7]]);big(X,[['phu',36,1],['phu',39,.9],['hand',36,1],['perc',49,.4]])}
return {G,GENRES,MOODS,LEVEL}}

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
const S4=n=>Array(n).fill(.25),T3=x=>x/3; /* triplet places */
/* the last chord: [instrument, notes as steps above the key note, near which key, length, strength, spread] */
const finish=(X,L)=>{X.close=(B,d)=>{for(const [i,ms,at,len=1,v=.7,sp=.05] of L)if(FILM[i].drum)X.add(i,B.b,4,ms,v);else ms.forEach((m,k)=>X.add(i,B.b+(X.end==='hit'?0:sp*k*X.sb),d*len,near(B.key,at)+m,v,{tag:FILM[i].solo&&k?String(k+1):undefined}))}};
const big=(X,L)=>{X.big=B=>{for(const [i,k,v=1,t=0] of L)X.add(i,B.b+t,4,k,v,{x:1})}};

const G={},GENRES=[],MOODS={},LEVEL={'history:solemn':.7,'history:forward':.8,'ocean:surface':.75,'ocean:deep':.95,'mafia:waltz':.95,'mafia:debt':.95,'mafia:vendetta':.85,'spaghetti:ride':1.2,'spaghetti:duel':.95,'spaghetti:fire':1.55,'italy:tarantella':1.25,'italy:nostalgia':1.15,'tibet:temple':1,'tibet:plain':.82,'japan:garden':1.27,'japan:drums':.95,'arabic:desert':1.4,'arabic:market':1,'arabic:feast':1,'india:dawn':1.25,'india:dance':1.25,'greece:tavern':1.15,'greece:round':1,'greece:night':1.15,'spain:fiesta':.95,'spain:alone':2,'mexico:fiesta':1.3,'mexico:desert':1.25,'africa:village':.92,'africa:savanna':1.08,'scotland:march':1.15,'scotland:highlands':1,'ireland:jig':1.2,'ireland:reel':1.2,'ireland:air':1.45,'sweden:polska':1.15,'sweden:ballad':1.6,'norway:halling':1.45,'norway:fjord':0.85,'germany:waltz':1.3,'germany:polka':1.3,'germany:alps':1.6,'germany:cabaret':1.6,'france:musette':1.75,'france:swing':1.6,'france:montmartre':1.42,'egypt:temple':1.2,'egypt:pharaoh':0.73,'egypt:cairo':1.15,'rome:arena':1,'rome:legion':1.22,'rome:villa':2.1,'sami:circle':1,'sami:plateau':1,'sami:herd':1,'sami:yoik':1.4,'medieval:dance':1.5,'medieval:abbey':1.2,'medieval:tavern':1.33,'renaissance:pavane':1.1,'renaissance:galliard':1.25,'renaissance:lute':1.8,'silent:chase':1.13,'silent:comic':1.45,'silent:love':1.55,'silent:villain':1.48,'finland:runo':1.4,'finland:tango':1.3,'finland:agents':1.35,'finland:agentsfast':1.45,'finland:indie':1.2}; /* how loud each player runs, so that all cues are about as loud on Play */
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

/* ---- Spaghetti western (Dary, Dec 27): a ride with a whistled tune and an electric guitar, the slow minute before a duel, or alone at the camp fire. New tunes, only the way of playing is theirs: gallop on guitar and field drum, a whip and an anvil, a chime, one lonely trumpet ---- */
genre('spaghetti','Spaghetti western','',{keys:[0,2,4,7,9],band:spaghetti,lean:'V',home:'i',
 by:{ride:{bpm:[104,116],mode:'minor',form:'build',end:'hit',rit:.3,A:['i i bVII i','i bVII bVI i','i i iv i'],B:['bIII bVII i i','bVI bVII i V'],C:['i bVII bVI V bIII bVII i i','bVI bVII i i iv i V V'],a:[[[0,.5],[.5,.5],[1,1],[2,2]],[[0,1],[1,.5],[1.5,.5],[2,2]],[[0,.75],[.75,.25],[1,1],[2,1],[3,1]],[[0,.5],[.5,.5],[1,3]]],b:[[[0,3],[3,1]],[[0,1.5],[1.5,2.5]]],cad:[[[0,4]],[[0,3]]],con:[[4,-1,-1,-1],[2,1,-1,-1],[-1,-1,1,2],[3,-1,1,-1]]},
  duel:{q:3,bpm:[66,74],mode:'harmonic',form:'build',end:'hit',rub:1,rit:.8,A:['i i i i','i i iv i','i i bVI V'],B:['iv iv i i','bVI bVI iv V'],C:['i iv bVII bIII bVI iv V V','i i iv iv bVI V i V'],a:[[[0,2],[2,1]],[[0,1.5],[1.5,.5],[2,1]],[[0,1],[1,2]],[[0,.5],[.5,.5],[1,2]]],b:[[[0,3]],[[0,2],[2,1]]],cad:[[[0,3]]],a3:[[[0,2],[2,1]],[[0,1.5],[1.5,.5],[2,1]],[[0,.5],[.5,.5],[1,2]]],b3:[[[0,3]],[[0,2],[2,1]]],cad3:[[[0,3]]],con:[[4,-1,-1],[1,1,-1],[-1,-1,2],[3,1,-1]]},
  fire:{bpm:[66,74],mode:'dorian',form:'arch',rub:1.3,rit:1.2,A:['i i IV i','i bVII IV i','i bIII IV i'],B:['bVI bIII bVII i','bIII IV i bVII'],C:['i bIII bVII IV bVI bIII IV V','bVI bVII i IV bIII bVII i V'],a:LYR,b:LYRB,cad:LCAD,con:[[3,1,-1],[2,-1,-1],[-1,-1,2],[4,-1,-1]]}}},[['ride','The ride'],['duel','The duel'],['fire','Alone at the camp fire']]);
function spaghetti(X){const r=X.R('band'),q=X.q,root=(B,lo)=>{let m=B.key+B.ch.t[0];while(m>=lo+12)m-=12;while(m<lo)m+=12;return m};
 const strums=(b,pat,v)=>strum(X,b,'agtr',pat,{lo:43,v,n:5}),arp=(b,v)=>b.forEach(B=>{const l=root(B,40),w=voices(B.ch,B.key,3,55,70,X.sw);X.sw=w;const P=q===3?[0,1,2,1,2,1]:[0,1,2,1,0,1,2,1];X.add('nylon',B.b,q*.9,l,v);P.forEach((k,i)=>{if(i)X.add('nylon',B.b+i/2,1.6,w[k],v*(.55+.06*(k===2)))})});
 const chime=(b,v,at=79)=>b.forEach(B=>{const L=[0,2,1,2,0,1].slice(0,q*2),w=voices(B.ch,B.key,3,at,at+14,X.sc);X.sc=w;L.forEach((k,i)=>X.add('glock',B.b+i/2,1.5,w[k],v*(i?.75:1)))});
 if(X.kind==='ride'){
  const gal=()=>[0,1,2,3].flatMap(t=>[[t,t%2?.95:.85,1],[t+.5,.5,-1],[t+.75,.6,1]]),lick=pick(r,[[[0,0],[.5,2],[1,3],[1.5,2],[2,0]],[[0,3],[.5,2],[.75,1],[1.5,0],[2,0]],[[0,0],[.75,1],[1,2],[1.5,1],[2,0]]]),mp=new Set([0,3,5,7,10]);
  const answer=(b,who,lo,v)=>b.forEach(B=>{const L=[near(B.key,lo)];while(L.length<4)L.push(stepBy(L.at(-1),1,mp,B.key));lick.forEach(([t,n],i)=>X.add(who,B.b+t,i===4?1.8:.45,L[n],v*(i?.9:1),{tag:'answer'}))});
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S,odd=b.filter(B=>B.j%4===3);
   strums(b,gal(),C?.8:.66);b.forEach(B=>{for(const k of [0,1,2,3]){X.add('side',B.b+k,.3,38,(k%2?.95:.6)*(C?1:.9),{x:1});X.add('side',B.b+k+.5,.2,38,.36,{x:1});X.add('side',B.b+k+.75,.2,38,.46,{x:1})}});
   if(S.k==='intro'){hitp(X,37,S.b,.55,{d:1});if(t)answer(b.filter(B=>B.j%2===1),'bari',45,1);b.forEach(B=>X.add('ebass',B.b,3.5,bassOf(B,28),.75));continue}
   b.forEach(B=>{const m=bassOf(B,28),f=near(B.key+B.ch.t[2],m+4);for(const [k,x,v] of [[0,m,1],[1.5,m,.6],[2,f<28?f+12:f,.85],[3.5,m,.6]])X.add('ebass',B.b+k,.7,x,v*.85);if(B.j%4===0&&(C||S.i>1)){hitp(X,37,B.b,.5,{d:1})}if(C||B.S.k==='A2'){hitp(X,90,B.b+1,.16,{d:1});hitp(X,90,B.b+3,.19,{d:1})}});
   if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v:C?.55:.35});
   if(t){if(S.k==='A'||S.k==='outro'){lead(X,Z,'whistle',{lo:74,hi:91,v:.95,how:'slide',p:.55,full:1});answer(odd,'bari',45,.95)}
    else if(B){lead(X,S,'bari',{lo:52,hi:69,v:1,full:1,tag:'melody'});pad(X,b,[['horn',2]],{n:3,lo:52,hi:67,v:.6})}
    else if(C){lead(X,S,'trumpetw',{lo:67,hi:83,v:1,full:1});tune(X,S,'violins',{lo:69,hi:86,v:.68,full:1});lead(X,S,'whistle',{lo:77,hi:93,v:.55,how:'slide',full:1});counter(X,S,'horn',{lo:50,hi:65,v:.75});answer(odd,'bari',45,.9)}
    else{lead(X,S,'whistle',{lo:74,hi:91,v:.9,how:'slide',p:.5,full:1,bars:i=>i%4<2});lead(X,S,'trumpetw',{lo:65,hi:82,v:.85,full:1,bars:i=>i%4>=2})}}
   if(C)b.forEach(B=>{X.add('timp',B.b,1.5,timpOf(B),.6);X.add('timp',B.b+2,1,timpOf(B,1),.5);if(B.j%4===0){X.add('tubular',B.b,6,B.key+B.ch.t[0]+60,.6);hitp(X,49,B.b,.4)}})}
  rises(X,{soft:1});finish(X,[['bari',[0,7,12],45,1,1,.01],['agtr',[0,7,12,15],45,1,.85,.01],['ebass',[0],33,1,.9],['timp',[0],43,1,.8],['trumpetw',[0],72,.5,.8],['violins',[0,7],74,.5,.7,0]]);big(X,[['perc',37,.9],['side',38,1],['perc',49,.7],['perc',36,.9]]);return}
 if(X.kind==='duel'){
  /* a chime that never changes, a low string, long silences; then the trumpet and everybody */
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   if(!C)chime(b,S.k==='intro'?1:B?.75:.88);b.forEach(B=>{if(B.j%2===0){X.add('piano',B.b,q*2,bassOf(B,24),.7+.2*e);if(!C)X.add('bari',B.b,q*2,bassOf(B,36),.6)}});
   if(S.k==='intro'){if(S.n>2)X.add('vlntrem',S.b+q*2,q*(S.n-2)-.1,near(S.key,74),.32);continue}
   arp(b,C?.95:.8);bass(X,b,'basses','hold',{v:C?.85:.5});pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?74:67,v:C?.62:.3});
   if(B||C)b.forEach(B=>{for(let k=0;k<(B.j%2?6:2);k++)X.add('palma',B.b+(B.j%2?q-1+k/6:k/4),.3,k%2?41:42,.3+.05*k,{x:1})});
   if(B)b.forEach(B=>{if(B.j%4===3)for(let k=0;k<12;k++)X.add('side',B.b+q-1.5+k/8,.2,38,.12+.03*k,{x:1})});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,S.i<2||S.k==='outro'?'harmonica':'trumpetw',{lo:64,hi:81,v:.85,how:'slide',p:.4,full:1});else if(B)lead(X,S,'bari',{lo:52,hi:69,v:1,full:1,tag:'melody'});else if(C){lead(X,S,'trumpetw',{lo:69,hi:84,v:1,how:'mord',p:.35,full:1});tune(X,S,'violins',{lo:69,hi:86,v:.72,full:1});counter(X,S,'horn',{lo:50,hi:65,v:.75});pad(X,b,[['trombone',0]],{n:3,lo:43,hi:57,v:.5})}else{lead(X,S,'trumpetw',{lo:64,hi:81,v:.88,how:'slide',p:.35,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.6})}}
   if(C)b.forEach(B=>{X.add('timp',B.b,2,timpOf(B),.65);if(B.j%2){X.add('timp',B.b+2,.6,timpOf(B,1),.5);X.add('timp',B.b+2.5,.6,timpOf(B,1),.55)}if(B.j%4===0){X.add('tubular',B.b,6,B.key+B.ch.t[0]+60,.7);hitp(X,49,B.b,.45)}for(const [k,v] of [[0,.5],[1,.3],[1.5,.25],[1.75,.3],[2,.45]])X.add('side',B.b+k,.3,38,v,{x:1})})}
  rises(X);finish(X,[['bari',[0,7,12],45,1,1,.01],['nylon',[0,7,12,15],45,1,1,.01],['piano',[0,12],28,1,.95,.01],['tubular',[0],62,1,.75],['timp',[0],43,1,.9],['violins',[0,3],72,.5,.7,0],['trombone',[0],48,.5,.75]]);big(X,[['perc',36,1],['perc',49,.7],['side',38,1]]);return}
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',e=S.e[0],Z=S.k==='outro'?{...S,k:'A'}:S;
  arp(b,.9);if(S.k==='intro'){if(t)X.add('whistle',S.b+q*(S.n>1?1:.5),q*.8,near(S.key+7,79),.55,{g:[-2,.18]});continue}
  b.forEach(B=>{if(B.j%2===0){const w=[root(B,45),...voices(B.ch,B.key,3,57,72)];w.forEach((m,k)=>X.add('bari',B.b+k*.05*X.sb,q*2,m,.42))}hitp(X,54,B.b+1,.12,{d:1});hitp(X,54,B.b+3,.14,{d:1})});
  pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:67,v:C?.55:S.k==='A'?.2:.36});bass(X,b,'cbpizz','two',{v:.7});
  if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'whistle',{lo:74,hi:91,v:.85,how:'slide',full:1});else if(B)lead(X,S,'harmonica',{lo:64,hi:81,v:.9,how:'slide',p:.45,full:1});else if(C){tune(X,S,'violins',{lo:69,hi:86,v:.64,full:1});lead(X,S,'trumpetw',{lo:62,hi:79,v:.7,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.6})}else{lead(X,S,'harmonica',{lo:64,hi:81,v:.85,how:'slide',p:.4,full:1,bars:i=>i%4<2});lead(X,S,'whistle',{lo:74,hi:91,v:.75,how:'slide',full:1,bars:i=>i%4>=2})}}}
 finish(X,[['nylon',[0,7,12,15,19],43,3,.85,.14],['bari',[0,7],45,2,.5,.1],['whistle',[7],79,.9,.45],['cellos',[0],48,1,.4],['violins2',[3],64,1,.35]]);big(X,[['perc',49,.4],['perc',36,.5]])}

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
function greece(X){const r=X.R('band'),q=X.q,K=X.kind,duo=(S,o={})=>{const lo=o.lo??67,p={how:'grace',p:.15,trem:K==='tavern'?.25:K==='round'?1:.5,tremFrom:K==='tavern'?1.5:3, /* Dary, Dec 27: "bouzoukin lite väl snabba toner": long notes as calm repeated picks, about six in a second at most */v:o.v??1,tag:'melody',bars:o.bars,as:o.as};lead(X,S,'bouzouki',{...p,lo,hi:lo+14});if(o.two)lead(X,S,'bouzouki',{...p,lo,hi:lo+14,third:-2,v:(o.v??1)*.75,tag:'second'})};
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
 starts(X,S=>{if(S.k==='C'){if(K!=='night')run(X,'bouzouki',S.b,81,K==='tavern'?4:6,{st:K==='tavern'?.25:.5,v:.75});swell(X,S.b,.35)}});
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
   if(t){if(B){lead(X,S,'nylon',{lo:64,hi:81,v:.95,how:'grace',ring:1.5,tag:'melody'});lead(X,S,'nylon',{lo:64,hi:81,v:.7,third:-2,ring:1.5,tag:'second'})}else{lead(X,Z,'trumpetw',{lo:62,hi:79,v:1,how:'slide',p:.35,full:1});if(C){lead(X,S,'trumpetw2',{lo:62,hi:79,v:.72,third:-2,full:1});tune(X,S,'violins',{lo:69,hi:86,v:.6,full:1});tune(X,S,'cello',{lo:45,hi:62,v:.45})}}}
   if(C)b.forEach(B=>{X.add('timp',B.b,2,timpOf(B),.4)})}
  finish(X,[['nylon',[0,7,12,15,19],43,3,.8,.12],['trumpetw',[7],62,1,.5],['violas',[3],55,1,.42],['cellos',[0],43,1,.5],['violins2',[7],67,1,.4]]);big(X,[['perc',49,.4],['hand',36,.6]]);return}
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

/* ---- Africa: the drums lead (Dary: "ingen afrika känsla, mer bongotrummor"). Six or seven players on hand drums and three big drums, each with one short figure, locked together in sixteenths; one drum talks over them and calls the changes.
   Balafon and kora play the same short riff round and round, one calls and everybody answers. The orchestra only joins for the big part ---- */
const P12=(k,s,v=1)=>[...s].flatMap((c,i)=>c==='.'?[]:[[i/3,k,v*(c==='X'?1:c==='x'?.7:.38)]]),P16=(k,s,v=1)=>P12(k,s,v).map(([t,a,w])=>[t*.75,a,w]);
genre('africa','Africa','w',{band:africa,keys:[0,2,5,7,9],mode:'mixolydian',mode2:'penta',home:'I',lean:'V',
 by:{village:{bpm:[106,116],form:'build',end:'hit',A:['I I I I','I I IV I','I I I IV'],B:['IV IV I I','I IV I IV'],C:['I I IV IV I I V I','I I IV I I I IV V'],a:[S4(8).map((x,i)=>[i/2,.5])],b:[S4(4).map((x,i)=>[i,1])],cad:[[[0,1],[1,3]]],con:[[-1,-1,1,-1]]},
  savanna:{bpm:[88,96],mode:'major',form:'arch',home:'Iadd9',rub:.3,rit:1.2,A:['I I vi IV','I I IV IV','I V vi IV'],B:['vi IV I V','IV IV I I'],C:['I V vi IV I V IV IV','IV I V vi IV I V V'],a:[[[0,1.5],[1.5,.5],[2,2]],[[0,.75],[.75,.75],[1.5,.5],[2,2]],[[0,3],[3,1]]],b:[[[0,2],[2,2]],[[0,3],[3,1]]],cad:[[[0,4]],[[0,3]]],con:[[1,1,-1],[2,-1,-1],[-1,2,-1],[1,2,-1]]}}},[['village','Village drums'],['savanna','Savanna, kora and drums']]);
function africa(X){const r=X.R('band'),q=X.q,five=new Set([0,2,4,7,9]),D='congas',big1=[P16(36,'X.....x.X.......'),P16(36,'X.....x.X..x..x.')],big2=pick(r,['...x..X....x..X.','..x...X...x...X.']),small='x..x..x.x..x..x.';
 const PLAY={bell:[...P16(68,'X.....X.......X.',.6),...P16(67,'...x......x.....',.6)],shake:[...P16(70,'X...X...X...X...',.6),...P16(69,'..xo..xo..xo..xo',.5)],
  low:big1,mid:P16(38,big2,.95),high:P16(40,small,.75),
  one:[...P16(57,'X..X....X..X....',.8),...P16(48,'.....xX......xX.',.95),...P16(45,'.......o.......o',.8)],
  two:[...P16(44,'X.......X.......',1),...P16(50,'..xX......xX....',.9),...P16(58,'......x.......x.',.75)],
  bongo:[...P16(55,'X..x..X...X.x...',.95),...P16(56,'.oo.oo.ooo.o.oo.',.9),...P16(52,'.............xXx',.95)]};
 const say=(S,...L)=>L.forEach(([k,v])=>{const o=k==='bell'||k==='shake';hands(X,S,o?'phu':D,PLAY[k],{v:(o?v*1.7:v)*(S.e[0]>.6?1:1.3-.4*S.e[0])})}) /* drums are drums from the first bar on */;
 /* the talking drum: it says a phrase, waits, says it again and then changes it. s slap, t open, b palm, h and l bongos */
 const KEY={s:57,S:58,t:50,o:48,b:44,h:55,l:52},WORDS=['s.tt.tts.tt.t...','tttts.s.tttts.s.','s..s..s..s..tttt','h.hl.hl.h.hl.l..','b.ttb.ttb.tts.s.','hhl.hhl.hhl.l.l.','s.t.tts...t.tts.','t..tt..tt..tsss.'],CALL='s.ss.s.ss.s.s...';
 const speak=(b,w,v)=>[...w].forEach((c,i)=>{if(KEY[c])X.add(D,b+i/4,.6,KEY[c],v*(i%4===0?1:c==='s'?.95:.8)*(.94+.12*r()),{x:1,tag:'lead drum'})});
 const talk=(S,v,on)=>{let w=pick(r,WORDS);S.bars.forEach(B=>{if(B.last&&S.i<X.secs.length-1)return;if(!on(B.j))return;if(B.j%4===0)w=pick(r,WORDS);speak(B.b,B.j%4===3?w.slice(0,8)+pick(r,WORDS).slice(8):w,v)})};
 const call=S=>{const n=S.bars.at(-1);if(S.i<X.secs.length-1&&S.n>1)speak(n.b,CALL,1)};
 /* one short riff in falling steps, two bars long: first bar the call, second bar the answer */
 const rf=X.R('riff'),CR=pick(rf,[[0,.75,1.5,2,3],[0,.5,1.25,2,2.75],[.5,1,1.5,2.25,3],[0,.75,1.25,2,2.5,3.25]]),AR=pick(rf,[[0,.75,1.5,2.5],[.5,1.25,2,2.5],[0,.5,1.5,2.25,3]]),cs=pick(rf,[[5,4,5,3,2,1],[4,5,4,3,2,3],[3,4,5,4,2,1]]),as=pick(rf,[[2,1,0,0,0],[2,3,1,0,0],[1,2,1,0,0]]);
 const riff=(b,who,part,lo,v,o={})=>b.forEach(B=>{const c=B.j%2===0;if(part==='call'&&!c||part==='answer'&&c)return;const R=c?CR:AR,L=c?cs:as,root=near(B.key,lo);R.forEach((t,i)=>{let m=root;const up=B.j%8===4&&c&&i<2?1:0;for(let k=0;k<L[Math.min(i,L.length-1)]+up;k++)m=stepBy(m,1,five,B.key);if(o.third)m=stepBy(m,o.third,five,B.key);const d=(R[i+1]??4)-t;X.add(who,B.b+t,o.short?Math.min(d,.45):Math.min(d,1)*.92,m,v*(i?.88:1),{tag:o.tag});
   if(o.roll&&i===R.length-1&&d>=1)for(let k=1;k<d*8-1;k++)X.add(who,B.b+t+k/8,.4,m,v*.5*(1-.06*k),{tag:o.tag})})});
 /* two players on one balafon, or thumb and finger on the kora: their notes fall between each other */
 const weave=(b,inst,lo,v,L1,L2,tags=[])=>b.forEach(B=>{const s=new Set(B.ch.t.length>3?B.ch.t.slice(0,3):B.ch.t),L=[near(B.key+B.ch.t[0],lo)];while(L.length<7)L.push(stepBy(L.at(-1),1,L.length>2?five:s,B.key));for(const [k,n] of L1)X.add(inst,B.b+k/4,1,L[n],v*(k%8?.8:1),{tag:tags[0]});for(const [k,n] of L2)X.add(inst,B.b+k/4,.8,L[n],v*(k%4?.62:.75),{tag:tags[1]})});
 const LH=[[0,0],[3,2],[6,1],[8,0],[11,2],[14,1]],RH=pick(r,[[[2,4],[4,5],[5,3],[7,4],[10,6],[12,5],[13,4],[15,3]],[[1,5],[4,4],[5,3],[7,5],[9,6],[12,4],[13,5],[15,3]]]);
 if(X.kind==='savanna'){
  /* the kora: thumbs below on the real kora's low strings, fingers above; its long falling runs are the folk harp's */
  const kora=(b,v)=>b.forEach(B=>{const s=new Set(B.ch.t),L=[near(B.key+B.ch.t[0],47)];while(L.length<6)L.push(stepBy(L.at(-1),1,s,B.key));for(const [k,n] of [[0,0],[3,1],[6,2],[8,0],[11,2],[14,1]])X.add('kora',B.b+k/4,1.5,L[n],v*(k%8?.82:1));let u=L[3];while(u<60)u+=12;const H=[u];while(H.length<5)H.push(stepBy(H.at(-1),1,five,B.key));for(const [k,n] of RH)X.add('folkharp',B.b+k/4,1,H[n-2],v*(k%4?.5:.62))});
  const fall=(B,v)=>{let m=near(B.key,88);for(let k=0;k<12;k++){X.add('folkharp',B.b+1+k/4,1.2,m,v*(1-.03*k)*(k%4?.85:1),{tag:'runs'});m=stepBy(m,k%4===2?1:-1,five,B.key)}};
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',e=S.e[0],Z=S.k==='outro'?{...S,k:'A'}:S;
   kora(b,C?1:.95);if(S.k==='intro'){say(S,['shake',.7]);if(S.n>1)say({...S,bars:b.slice(S.n>>1)},['one',.75]);continue}
   say(S,['shake',.7],['low',C?1:.7],['one',C?.9:.75],...(S.k!=='A'||e>.4?[['bongo',C?1:.8]]:[]),...(C||B?[['two',.8],['bell',.5]]:[]),...(C?[['mid',.9]]:[]));call(S);
   b.forEach(B=>{if(B.j%4===3)fall(B,C?.75:.6)});bass(X,b,'cbpizz','332',{v:C?.9:.7});if(S.k!=='A')weave(b,'mbira',58,.75,LH.map(([k,n])=>[k,n+1]),RH);
   if(S.k!=='A'&&S.k!=='outro')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v:C?.45:.3});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'bansuri',{lo:70,hi:87,v:.95,how:'slide',p:.4});else if(B){riff(b,'balafon','call',72,.9,{tag:'melody'});riff(b,'bansuri','answer',76,.85);talk(S,.75,j=>j%2===1)}else if(C){tune(X,S,'violins',{lo:69,hi:86,v:.66,full:1});tune(X,S,'horn',{lo:53,hi:70,v:.8,full:1});riff(b,'balafon','answer',72,.85,{tag:'melody',roll:1})}else{lead(X,S,'bansuri',{lo:70,hi:87,v:.95,how:'cut',bars:i=>i%4<2});riff(b,'balafon','answer',72,.85,{tag:'melody',roll:1})}}}
  finish(X,[['kora',[0,7,12],43,2,.95,.12],['folkharp',[0,4,7,12,16],60,2.5,.75,.12],['bansuri',[7],74,.9,.5],['cellos',[0,7],48,1,.4,0],[D,36,0,1,.8],[D,44,0,1,.6]]);X.big=B=>{for(const k of [36,38,40,57,58,55,44])X.add(D,B.b,4,k,1,{x:1});X.add('perc',B.b,4,49,.4,{x:1});X.add('perc',B.b,4,36,.7,{x:1})};return}
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro',I=S.k==='intro';
  if(I){/* one drum calls, the others come in one by one */if(t)speak(b[0].b,CALL,1.5);else say({...S,bars:b.slice(0,1)},['one',.8]);const L=[['shake',1],['one',.95],['low',1],['bongo',.95]];L.forEach((x,i)=>{const from=1+Math.floor(i*(S.n-1)/L.length);if(from<S.n)say({...S,bars:b.slice(from)},x)});if(S.n>2)say({...S,bars:b.slice(1)},['bell',.8]);if(t)call(S);continue}
  say(S,['shake',.8],['bell',.7],['low',1],['one',.9],['bongo',C?1:.92],...(t&&(S.k!=='A'||e>.4)?[['mid',.95],['two',.9]]:[]),...(C?[['high',.8]]:[]));if(t)call(S);
  weave(b,'balafon',65,C?.62:.55,LH,RH,['left hand','right hand']);b.forEach(B=>{const m=bassOf(B,31);for(const [k,v] of [[0,1],[1.5,.75],[2,.9],[3.5,.7]])X.add('cbpizz',B.b+k,.5,k===3.5?near(B.key+7,m+5):m,v*.9)});
  if(!t)continue;
  if(S.k==='A'||Z){riff(b,'balafon','call',72,1,{tag:'melody',roll:1});for(const [i,h] of [['balafon',0],['marimba',-2]])riff(b,i,'answer',i==='marimba'?60:72,.95,{tag:i==='balafon'?'melody':undefined,third:h});if(S.i>1||S.n<8)talk(S,.8,j=>j%4===3)}
  else if(B){talk(S,1,j=>j%2===0);riff(b,'balafon','answer',72,1,{tag:'melody'});riff(b,'bansuri','answer',72,.85);riff(b,'marimba','answer',60,.8,{third:-2})}
  else if(C){riff(b,'balafon','call',72,1,{tag:'melody',roll:1});riff(b,'balafon','call',72,.8,{tag:'second',third:2});for(const [i,lo,v] of [['violins',72,.75],['horn',60,.9],['trombone',48,.75]])riff(b,i,'answer',lo,v);riff(b,'balafon','answer',72,.95,{tag:'melody'});talk(S,.95,j=>j%4>1);b.forEach(B=>{if(B.j%4===0)X.add('perc',B.b,4,36,.6,{x:1})})}
  else{riff(b,'bansuri','call',76,.95);riff(b,'balafon','answer',72,1,{tag:'melody',roll:1});talk(S,.9,j=>j%4===3)}}
 X.close=(B,d)=>{speak(B.b,'s',1);for(const k of [36,38,44,50])X.add(D,B.b,4,k,1,{x:1});for(const m of [0,4,7,12])X.add('balafon',B.b,d,near(B.key,72)+m,.5);X.add('cbpizz',B.b,1,near(B.key,36),1);X.add('phu',B.b,2,68,.7)};X.big=B=>{for(const k of [36,38,40,57,58,55,44])X.add(D,B.b,4,k,1,{x:1});X.add('perc',B.b,4,49,.5,{x:1});X.add('perc',B.b,4,36,.7,{x:1})}}
/* ---- The north and the middle of Europe. No free recordings exist of tin whistle, uilleann pipes, nyckelharpa or Hardanger fiddle: flutes, the bagpipe's drones and solo fiddles with open strings ringing along play their parts ---- */
const E8=(...L)=>{let t=0;return L.map(d=>{const x=[t,d];t+=d;return x})},J3=n=>Array(n).fill(T3(1));
/* a fiddle that lets an open string sound under the tune. ring: the strings under the bridge answer (a bowed psaltery, very softly) */
function fiddle(X,S,inst,o={}){lead(X,S,inst,{how:'cut',lo:67,hi:84,full:1,...o});if(o.open!==0)drone(X,o.bars?S.bars.filter(B=>o.bars(B.j)):S.bars,o.under||'violin2',[o.fifth?7:0],{at:o.at||60,v:(o.v||.85)*.42,every:1,tag:'open string'});if(o.ring)lead(X,S,'psaltery',{lo:69,hi:86,v:o.ring,full:1,bars:o.bars,as:o.as})}
/* the foot that beats time */
const foot=(X,b,L,v)=>b.forEach(B=>L.forEach(([t,a])=>X.add('palma',B.b+t,.5,36,v*a,{x:1})));

/* ---- Scotland: pipes and drums on the march, or the wide Highlands with harp and fiddle. The pipes keep to their nine notes ---- */
genre('scotland','Scotland','w',{keys:[7,8,9],band:scotland,mode:'mixolydian',lean:'bVII',home:'I',
 by:{march:{bpm:[80,88],form:'build',end:'hit',A:['I I bVII bVII','I IV I bVII','I I IV bVII'],B:['IV IV I bVII','I bVII IV bVII'],C:['I IV I bVII I IV bVII bVII','IV I bVII bVII IV I bVII bVII'],a:[E8(.75,.25,.75,.25,1,1),E8(1,.75,.25,.25,.75,1),E8(.75,.25,1,.75,.25,1),E8(1,1,.75,.25,.75,.25)],b:[E8(1.5,.5,1,1),E8(.75,.25,.75,.25,2)],cad:[E8(.75,.25,1,2),E8(1,.75,.25,2)],con:[[1,1,-1,1,-1],[-1,1,-1,-1,2],[2,-1,-1,1,-1],[1,-1,2,-1,-1]]},
  highlands:{bpm:[58,66],form:'arch',rub:1.6,rit:1.4,mode2:'yo',home:'Iadd9',A:['Iadd9 vi IV I','I IV I/3 bVII','I vi bVII IV'],B:['vi IV I bVII','IV I/3 bVII vi'],C:['I bVII IV I vi IV bVII bVII','IV I bVII vi IV I bVII bVII'],a:[E8(1.5,.5,1,1),E8(1.5,.25,.25,2),E8(.5,1.5,2),E8(1,.5,1.5,1)],b:[E8(3,1),E8(2,1.5,.5)],cad:[E8(4),E8(1,3)],con:[[1,1,-1],[2,-1,-1],[-1,2,1],[4,-1,-1]]}}},[['march','Pipes and drums'],['highlands','The Highlands']]);
function scotland(X){const r=X.R('band'),q=X.q,PL=near(X.key,68)-2,P=(S,o={})=>lead(X,S,'pipes',{lo:PL,hi:PL+14,v:1,how:'pipe',full:1,...o}),dr=(b,v=.8)=>drone(X,b,'drones',[0],{at:45,v,every:4,tag:'bass'});
 const dr2=(b,v)=>drone(X,b,'drones',[0],{at:57,v:v||.7,every:4,tag:'tenor'});
 if(X.kind==='highlands'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   b.forEach(B=>{const s=new Set(B.ch.t),L=[bassOf(B,40)];while(L.length<8)L.push(stepBy(L.at(-1),1,s,B.key));(B.j%2?[0,2,3,4,5,4,3,2]:[0,2,4,5,6,5,4,3]).forEach((k,i)=>X.add('folkharp',B.b+i/2,2.4,L[k],(S.k==='intro'?.75:C?.8:.62)*(i%4?.78:1)))});
   if(S.k==='intro'){pad(X,b,[['violas',0],['violins2',1]],{lo:55,hi:74,v:.3});continue}
   pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:46,hi:C?74:68,v:C?.5:S.k==='A'?.24:.34});if(S.k!=='A')bass(X,b,'basses','hold',{v:C?.8:.5});
   if(t){if(S.k==='A'||S.k==='outro')fiddle(X,Z,'violin',{v:1.15,how:'grace',p:.45,open:0});else if(B){lead(X,S,'flute',{lo:67,hi:84,v:.9,how:'cut'});counter(X,S,'cello',{lo:46,hi:62,v:.6})}else if(C){dr(b,.55);P(S,{v:1});tune(X,S,'violins',{lo:PL,hi:PL+14,v:.55,full:1,up:12});tune(X,S,'horn',{lo:PL-12,hi:PL+2,v:.75,full:1})}else{fiddle(X,S,'violin',{v:1.1,open:0,how:'cut'});lead(X,S,'flute',{lo:67,hi:84,v:.7,third:2})}}
   if(C)b.forEach(B=>{X.add('timp',B.b,3,timpOf(B),.5);if(B.j%4===0)hitp(X,49,B.b,.4)})}
  rises(X,{soft:1});finish(X,[['folkharp',[0,7,12,16,19,24],43,2.5,.8,.12],['violas',[7],55,1,.45],['violins2',[4],64,1,.45],['cellos',[0,7],48,1,.5,0],['violin',[0],79,.9,.5],['basses',[0],36,1,.5]]);big(X,[['hand',36,.9],['perc',49,.5]]);return}
 /* snare drums in dotted time, with rolls that lead into the strong beats */
 const rl=(B,t,len,v)=>{const n=Math.round(len*8*(X.sb>1.6?.75:1));for(let k=0;k<n;k++)X.add('side',B.b+t+k*len/n,.2,38,v*(.42+.25*k/n)*(k%2?.86:1),{x:1})},st=(B,t,v)=>{X.add('side',B.b+t-.045*X.sb,.2,38,v*.35,{x:1});X.add('side',B.b+t,.4,38,v,{x:1})};
 const sn=(b,v)=>b.forEach(B=>{st(B,0,v);X.add('side',B.b+.75,.2,38,v*.5,{x:1});st(B,1,v*.8);if(B.j%2){rl(B,1.5,.5,v);st(B,2,v);rl(B,2.5,.5,v);st(B,3,v*.9);X.add('side',B.b+3.75,.2,38,v*.6,{x:1})}else{X.add('side',B.b+1.75,.2,38,v*.5,{x:1});st(B,2,v);rl(B,3,1,v)}});
 const bd=(b,v)=>b.forEach(B=>{for(const [t,a] of [[0,1],[2,.8]]){hitp(X,36,B.b+t,v*a*.6,{d:2});X.add('hand',B.b+t,1,36,v*a,{x:1})}X.add('hand',B.b+1,.8,41,v*.5,{x:1});X.add('hand',B.b+3,.8,41,v*.55,{x:1})});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(S.k==='intro'){sn(b,1.15);if(S.n>1){dr(b.slice(S.n>>1),.8);dr2(b.slice(S.n>>1))}continue}
  sn(b,C?1.25:1.05);bd(b,C?1:.8);dr(b,t?.8:.5);if(t)dr2(b);
  if(C||e>.4){pad(X,b,[['cellos',0],['violas',1]],{lo:46,hi:64,v:C?.5:.36});bass(X,b,'basses','two',{v:.75})}
  if(!t){pad(X,b,[['horn',0]],{n:3,lo:50,hi:62,v:.35});continue}
  if(B){fiddle(X,S,'violins',{v:.72,open:0,lo:67,hi:84});lead(X,S,'horn',{lo:PL-12,hi:PL+2,v:.7,full:1})}else P(Z);
  if(C){tune(X,S,'violins',{lo:PL,hi:PL+14,up:12,v:.55,full:1});tune(X,S,'trumpet',{lo:PL,hi:PL+14,v:.55,full:1});chords(X,b,'tbnstac',[[0,.6,1],[2,.6,.85]],{lo:46,v:.6});b.forEach(B=>B.j%4===0&&hitp(X,49,B.b,.45))}}
 finish(X,[['pipes',[0],69,1.2,.95],['drones',[0],45,1.4,.8],['violins',[0,7],69,1,.65,0],['cellos',[0,7],48,1,.6,0],['basses',[0],33,1,.75],['side',38,0,1,1],['hand',36,0,1,1],['perc',36,0,1,.7]]);big(X,[['hand',36,1],['side',38,1],['perc',49,.6]])}

/* ---- Ireland: a jig, a reel, or a slow air. Flutes (the high one for the whistle), fiddle, harp, plucked strings and a frame drum played like a bodhrán ---- */
genre('ireland','Ireland','w',{keys:[2,7,9,4],band:ireland,
 by:{jig:{mode:'mixolydian',bpm:[108,118],form:'build',end:'hit',home:'I',lean:'bVII',A:['I I bVII I','I IV I bVII','I bVII I V'],B:['vi IV I bVII','IV I bVII I'],C:['I IV I bVII I IV bVII bVII','IV I bVII I IV I bVII bVII'],a:[E8(...J3(12)),E8(T3(2),...J3(4),T3(2),...J3(4)),E8(...J3(3),T3(2),T3(1),...J3(3),T3(2),T3(1)),E8(...J3(6),T3(2),T3(1),1)],b:[E8(T3(2),T3(1),T3(2),T3(1),...J3(3),1),E8(1,...J3(3),1,T3(2),T3(1))],cad:[E8(...J3(3),T3(2),T3(1),1),E8(...J3(6),1)],con:[[1,1,-1,-1,1,-1,1],[-2,1,1,-1,2,-1,-1],[2,-1,-1,1,1,-2,1],[1,-2,1,1,-1,1,-1]]},
  reel:{mode:'dorian',bpm:[98,106],form:'build',end:'hit',home:'i',lean:'bVII',A:['i i bVII bVII','i bVII i bVII','i IV i bVII'],B:['bIII bVII i bVII','bIII IV i bVII'],C:['i bIII bVII i bIII IV bVII bVII','i i bVII bVII bIII IV i bVII'],a:[E8(...S4(16)),E8(.5,...S4(6),.5,...S4(6)),E8(...S4(4),.5,...S4(2),...S4(4),.5,...S4(2)),E8(.5,.25,.25,.5,.25,.25,...S4(8))],b:[E8(.5,.5,...S4(4),.5,...S4(6)),E8(...S4(8),.5,.5,1)],cad:[E8(...S4(8),.5,.5,1),E8(...S4(6),.5,1)],con:[[1,1,-1,-1,1,-1,2],[-2,1,1,1,-1,-1,1],[2,-2,1,1,-1,1,-1],[1,-1,-1,2,-1,1,-1]]},
  air:{mode:'major',mode2:'penta',bpm:[56,64],form:'low',home:'I',lean:'V',rub:2.4,rit:1.8,A:['I IV I V','I vi IV I/3','I I/3 IV vi'],B:['vi iii IV V','IV I/3 ii7 V'],C:['I vi IV I/3 IV I ii7 V','vi IV I V vi iii IV V'],a:[E8(1.5,.5,1.5,.5),E8(1,.5,.5,2),E8(.5,.5,3),E8(2,1.5,.5)],b:[E8(3,.5,.5),E8(2,1,1)],cad:[E8(4),E8(1,3)],con:[[1,1,-1],[2,1,-1],[-1,-1,1],[4,-1,-1]]}}},[['jig','Jig'],['reel','Reel'],['air','Slow air']]);
function ireland(X){const r=X.R('band'),q=X.q,K=X.kind,harp=(b,v,quick)=>b.forEach(B=>{const s=new Set(B.ch.t),L=[bassOf(B,40)];while(L.length<8)L.push(stepBy(L.at(-1),1,s,B.key));const P=quick?(K==='jig'?[0,3,4,5,4,3,2,3,4,5,4,3]:[0,3,4,5,2,4,5,3]):[0,2,3,4,5,4,3,2],st=q/P.length;P.forEach((k,i)=>X.add('folkharp',B.b+i*st,quick?1.2:2.4,L[k],v*(i%(P.length/4)?.72:1)))});
 if(K==='air'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   harp(b,S.k==='intro'?.8:.66);if(S.k==='intro'){drone(X,b,'drones',[0],{at:45,v:.28,every:4});continue}
   drone(X,b,'violas',[0,7],{at:52,v:C?.4:.28,every:4});if(S.k!=='A'){pad(X,b,[['cellos',0],['violins2',2]],{n:3,lo:47,hi:C?74:68,v:C?.45:.28});bass(X,b,'basses','hold',{v:.5})}
   if(t){if(B)fiddle(X,S,'violin',{v:.9,how:'cut',open:0});else lead(X,Z,'flute',{lo:67,hi:84,v:.95,how:'cut',slide:1,p:.3});if(C){tune(X,S,'violins',{lo:67,hi:84,v:.75,full:1});counter(X,S,'cello',{lo:46,hi:62,v:.65})}}}
  finish(X,[['folkharp',[0,7,12,16,19,24],43,2.5,.8,.15],['flute',[0],74,.9,.45],['violas',[7],55,1,.35],['cellos',[0],48,1,.42]]);big(X,[['hand',36,.6],['perc',49,.3]]);return}
 const bod=K==='jig'?[[0,36,1],[T3(1),42,.35],[T3(2),42,.5],[1,41,.7],[T3(4),42,.35],[T3(5),42,.55],[2,36,.9],[T3(7),42,.35],[T3(8),42,.5],[3,41,.7],[T3(10),42,.4],[T3(11),41,.55]]:[[0,36,1],[.25,42,.3],[.5,42,.5],[.75,42,.35],[1,41,.75],[1.25,42,.3],[1.5,42,.5],[1.75,41,.5],[2,36,.9],[2.25,42,.3],[2.5,42,.5],[2.75,42,.35],[3,41,.75],[3.25,42,.35],[3.5,41,.55],[3.75,42,.45]];
 const bz=K==='jig'?[[0,1,1],[T3(2),.45,-1],[1,.8,1],[T3(5),.45,-1],[2,.95,1],[T3(8),.45,-1],[3,.8,1],[T3(11),.45,-1]]:[[0,1,1],[.5,.5,-1],[.75,.45,1],[1,.8,1],[1.5,.55,-1],[2,.95,1],[2.5,.5,-1],[2.75,.45,1],[3,.8,1],[3.5,.6,-1]];
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  strum(X,b,'bouzouki',bz,{lo:43,n:4,v:C?.5:.46,tag:'chords'});if(S.k==='intro'){hands(X,S,'hand',bod,{v:.55});continue}
  hands(X,S,'hand',bod,{v:C?1:.8});bass(X,b,'cbpizz','two',{v:.85});if(S.k!=='A'||C)harp(b,.55,1);drone(X,b,'drones',[0],{at:45,v:C?.4:.28,every:4});
  if(!t)continue;
  if(S.k==='A'||S.k==='outro'){lead(X,Z,'flute',{lo:69,hi:86,v:1.2,how:'cut'});lead(X,Z,'piccolo',{lo:81,hi:98,v:.8,how:'cut'});if(S.i>2||S.k==='outro')fiddle(X,Z,'violin',{v:.8,open:0,lo:69,hi:86})}
  else if(B){fiddle(X,S,'violin',{v:.95,under:'violin2',fifth:0});lead(X,S,'accordion',{lo:62,hi:79,v:.55,bars:i=>i%4>=2})}
  else if(C){lead(X,S,'violins',{lo:69,hi:86,v:.55,full:1});fiddle(X,S,'violin',{v:.85,open:0,lo:69,hi:86});lead(X,S,'piccolo',{lo:81,hi:98,v:1.2,how:'cut'});lead(X,S,'accordion',{lo:57,hi:74,v:.7});pad(X,b,[['cellos',0],['violas',1]],{lo:46,hi:63,v:.42});b.forEach(B=>X.add('timp',B.b,1,timpOf(B),.45))}
  else{fiddle(X,S,'violin',{v:.85,lo:69,hi:86,open:0});lead(X,S,'flute',{lo:69,hi:86,v:.8,how:'cut'});lead(X,S,'mandolin',{lo:69,hi:86,v:.5})}}
 starts(X,S=>{if(S.k==='C'){swell(X,S.b,.4);hitp(X,36,S.b,.5)}});
 finish(X,[['bouzouki',[0,7,12],50,1.5,.9,.02],['violin',[0],69,.6,.9],['flute',[0],74,.6,.85],['folkharp',[0,7,12],50,2,.8,.03],['cbpizz',[0],36,1,.95],['cellos',[0,7],48,.6,.6,0],['hand',36,0,1,1]]);big(X,[['hand',36,1],['hand',54,.7],['perc',36,.5]])}

/* ---- Sweden: a polska, whose three beats are not equally long, or a ballad in the summer night ---- */
genre('sweden','Sweden','w',{q:3,band:sweden,keys:[2,7,9,0],
 by:{polska:{mode:'dorian',mode2:'dorian',beat:[.93,1.12,.95],bpm:[94,104],form:'build',home:'i',lean:'V',rit:1,A:['i i IV i','i bVII i v','i bIII bVII i'],B:['bIII bVII i v','bIII IV bVII i'],C:['i IV bVII bIII i v bVII V','bIII bVII i i IV i v V'],a:[E8(.75,.25,.5,.5,.5,.5),E8(.25,.25,.25,.25,1,1),E8(.5,.25,.25,.75,.25,1),E8(.75,.25,.25,.25,.5,1)],b:[E8(1,.5,.5,1),E8(.5,.5,1,.5,.5),E8(.25,.25,.5,.5,.5,1)],cad:[E8(.75,.25,2),E8(.5,.5,2)],con:[[1,1,-1,-1,1],[-1,1,1,-2,1],[2,-1,-1,1,-1],[1,-1,2,-1,-1]]},
  ballad:{mode:'minor',bpm:[80,92],form:'arch',home:'i',lean:'V7',rub:1.6,rit:1.6,A:['i iv V7 i','i bVI bIII V7','i iv bVII bIII'],B:['bIII bVII iv i','bVI bIII iv V7'],C:['iv bVII bIII bVI iv i V7 V7','bVI bIII iv i iv i/5 V7 V7'],a:W,b:WB,cad:WCAD,con:[[1,1,-1],[-1,-1,1],[3,-1,-1],[-1,2,-1]]}}},[['polska','Polska (fiddles)'],['ballad','Summer night ballad']]);
function sweden(X){const r=X.R('band'),q=X.q;
 if(X.kind==='ballad'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   b.forEach(B=>{const w=voices(B.ch,B.key,3,55,71,X.vw);X.vw=w;X.add('nylon',B.b,2.8,near(B.key+B.ch.bass,43),.8);[[.5,0],[1,1],[1.5,2],[2,1],[2.5,0]].forEach(([t,k])=>X.add('nylon',B.b+t,1.6,w[k],.48+.06*(t%1===0)))});
   if(S.k==='intro'){pad(X,b,[['violas',1]],{n:3,lo:52,hi:69,v:.28});continue}
   if(S.k!=='A'){pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?74:67,v:C?.42:.26});bass(X,b,'cbpizz','hold',{v:.8})}
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'clarinet',{lo:57,hi:74,v:1.15,how:'grace',p:.2});else if(B){lead(X,S,'accordion',{lo:62,hi:79,v:1.1,how:'grace',p:.3});lead(X,S,'accordion',{lo:62,hi:79,v:.8,third:-2,tag:'second'})}else if(C){lead(X,S,'violin',{lo:69,hi:86,v:.95,full:1,slide:1,p:.25});tune(X,S,'violins',{lo:69,hi:86,v:.55,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.45});lead(X,S,'accordion',{lo:57,hi:74,v:.7})}else{fiddle(X,S,'violin',{v:.85,how:'grace',p:.3,open:0});counter(X,S,'clarinet',{lo:53,hi:67,v:.55})}}}
  finish(X,[['nylon',[0,7,12,15,19],43,2.5,.75,.12],['accordion',[0,3,7],60,1,.35,0],['violas',[3],55,1,.35],['cellos',[0],48,1,.42]]);big(X,[['hand',36,.5],['perc',49,.3]]);return}
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  /* the foot marks one and three */
  foot(X,b,[[0,1],[2,.75]],S.k==='intro'?.5:C?.8:.6);drone(X,b,'cello',[0],{at:38,v:C?.55:.42,every:2,tag:'drone'});
  b.forEach(B=>{const m=bassOf(B,40);X.add('vcpizz',B.b,1.6,m,.7);X.add('vcpizz',B.b+2,.9,near(B.key+B.ch.t[2],m+4),.55)});
  if(S.k==='intro'){if(t)fiddle(X,{...S,k:'A'},'violin',{v:.75,at:55,bars:i=>i>=S.n>>1});else drone(X,b,'violin2',[7],{at:62,v:.4});continue}
  if(S.k!=='A')pad(X,b,[['violas',1],['violins2',2]],{n:3,lo:50,hi:69,v:C?.55:.28});if(C||e>.5)bass(X,b,'basses','hold',{v:.65});
  if(!t){strum(X,b,'nylon',[[0,.8,1],[1,.5,1],[2,.7,1]],{lo:43,v:.5});continue}
  if(S.k==='A')fiddle(X,Z,'violin',{v:1.1,at:55,ring:.8});
  else{const lo=B?64:67;lead(X,Z,'violin',{lo,hi:lo+17,v:.95,how:'cut',full:1});lead(X,Z,'violin2',{lo,hi:lo+17,v:.8,third:-2,full:1});if(!B)lead(X,Z,'psaltery',{lo:69,hi:86,v:.8,full:1});if(C){tune(X,S,'violins',{lo:67,hi:84,v:.7,full:1});lead(X,S,'accordion',{lo:55,hi:72,v:.6});b.forEach(B=>{X.add('hand',B.b,1,36,.7,{x:1});X.add('hand',B.b+2,1,41,.45,{x:1})})}}}
 finish(X,[['violin',[0],74,1,.8],['violin2',[7],62,1,.65],['cellos',[0,7],48,1,.55,0],['vcpizz',[0,7,12],38,1.5,.8,.04],['violas',[3],58,1,.4],['palma',36,0,1,.6]]);big(X,[['palma',36,1],['hand',36,.9]])}

/* ---- Norway: a halling with stamping feet, or the cold light over a fjord ---- */
genre('norway','Norway','w',{band:norway,keys:[2,9,7,4],
 by:{halling:{mode:'lydian',bpm:[98,108],form:'build',end:'hit',home:'I5',lean:'V5',maj:true,rest:[0,7],A:['I5 I5 V5 I5','I5 I5 I5 V5'],B:['V5 V5 I5 I5','II I5 V5 I5'],C:['I5 V5 I5 II V5 V5 I5 V5','II I5 V5 I5 II I5 V5 V5'],a:[E8(.5,.25,.25,.5,.5,.5,.5,1),E8(T3(1),T3(1),T3(1),.5,.5,T3(1),T3(1),T3(1),1),E8(.75,.25,.5,.5,.75,.25,1),E8(.5,.5,.25,.25,.5,.5,.5,1)],b:[E8(1,.5,.5,1,1),E8(.5,.5,1,.5,.5,1)],cad:[E8(.5,.5,1,2),E8(.75,.25,1,1.5)],con:[[1,1,-1,-1,1],[-1,1,2,-1,-1],[2,-1,-1,1,-1],[1,-1,1,1,-2]]},
  fjord:{mode:'lydian',bpm:[50,58],form:'arch',home:'Iadd9',lean:'V',rub:1.6,rit:1.6,A:['Iadd9 II/I Iadd9 vi','Iadd9 iii vi II','Iadd9 V/3 vi IV'],B:['vi II iii I/3','IV I/3 II V'],C:['I V/3 vi II iii vi II V','IV I/3 II iii IV I/3 II V'],a:[E8(1.5,.25,.25,2),E8(3,.5,.5),E8(1,1,2),E8(.5,.5,3)],b:[E8(4),E8(2,2)],cad:[E8(4),E8(3)],con:[[1,1,-1],[4,-1,-1],[-1,2,-1],[2,2,-1]]}}},[['halling','Halling (stamping dance)'],['fjord','Cold fjord']]);
function norway(X){const r=X.R('band'),q=X.q;
 /* a langeleik: the tune's drone strings, struck all together (a zither plays it) */
 const lang=(b,v,P)=>b.forEach(B=>P.forEach(([t,a])=>[0,7,12,19].forEach((m,i)=>X.add('zither',B.b+t+i*.014*X.sb,1.6,near(B.key,67)+m,v*a*(i===3?.8:1),{tag:'drone strings'}))));
 if(X.kind==='fjord'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   if(!C)drone(X,b.filter(B=>B.ch.t.includes(0)&&!B.ch.t.includes(11)),'violins',[12],{at:72,v:.3,every:1});lang(b.filter(B=>B.j%2===0),S.k==='intro'?.55:.42,[[0,1]]);drone(X,b,'basses',[0],{at:33,v:C?.7:.45,every:2});
   if(S.k==='intro'){b.forEach(B=>B.j%2===0&&X.add('vibesbow',B.b+1,q*1.5,near(B.key,74)+7,.45));continue}
   pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?76:69,v:C?.75:.36});
   if(t){if(S.k==='A'||S.k==='outro')fiddle(X,Z,'violin',{v:.9,how:'grace',p:.4,lo:67,hi:84,at:57,ring:.75});else if(B){lead(X,S,'horn',{lo:52,hi:69,v:.8,full:1});lead(X,S,'flute',{lo:69,hi:86,v:.6,as:'A',how:'cut',bars:i=>i%4===3})}else if(C){tune(X,S,'violins',{lo:71,hi:88,v:.95,full:1});tune(X,S,'horn',{lo:55,hi:72,v:.8,full:1});counter(X,S,'cello',{lo:45,hi:60,v:.7})}else{fiddle(X,S,'violin',{v:.9,how:'grace',at:57,ring:.75});counter(X,S,'cello',{lo:46,hi:60,v:.55})}}
   if(C)b.forEach(B=>{X.add('timp',B.b,3,timpOf(B),.45);if(B.j%4===0)hitp(X,49,B.b,.4)})}
  rises(X,{soft:1});finish(X,[['zither',[0,7,12,19],67,2,.6,.12],['violins',[12],72,1,.35],['cellos',[0,7],45,1,.5,0],['violas',[4],57,1,.4],['basses',[0],33,1,.5],['violin',[7],74,.8,.4]]);big(X,[['perc',49,.5],['perc',36,.6]]);return}
 const st=[[0,1],[1,.6],[1.5,.45],[2,.9],[3,.65],[3.5,.4]];
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  foot(X,b,st,S.k==='intro'?.75:C?.95:.7);drone(X,b,'violas',[0],{at:50,v:C?.5:.36,every:2});if(S.k==='intro'){lang(b,.55,[[0,1],[2,.7]]);continue}
  lang(b,C?.6:.42,[[0,1],[1,.5],[2,.8],[3,.5]]);if(S.k!=='A')bass(X,b,'basses','two',{v:.7});if(C||e>.5)hands(X,S,'hand',[[0,36,.9],[1.5,41,.4],[2,36,.7],[3,41,.55],[3.5,41,.4]],{v:C?1:.7});
  if(!t)continue;
  if(B){const lo=62;fiddle(X,S,'violin',{lo,hi:lo+17,v:.95,at:57,ring:.8});lead(X,S,'cello',{lo:45,hi:62,v:.75,how:'cut',bars:i=>i%4>=2})}
  else{fiddle(X,Z,'violin',{v:1,ring:.9,at:62,open:C?0:1,lo:69,hi:86});if(C){tune(X,S,'violins',{lo:69,hi:86,v:.55,full:1});lead(X,S,'horn',{lo:52,hi:69,v:.6,full:1});drone(X,b,'trombone',[0],{at:50,v:.5})}else if(S.k!=='A')lead(X,Z,'violins2',{lo:57,hi:74,v:.65,how:'cut',full:1})}}
 starts(X,S=>{if(S.k==='C')swell(X,S.b,.45)});
 finish(X,[['violin',[0],74,.8,.95],['violin2',[7],62,.8,.8],['violins',[0],74,.8,.6],['violas',[0,7],50,.8,.6,0],['zither',[0,7,12],67,2,.7,.02],['basses',[0],38,.8,.75],['palma',36,0,1,1],['hand',36,0,1,.9]]);big(X,[['palma',36,1],['hand',36,1],['perc',36,.6]])}

/* ---- Germany: a brass band in waltz time or a polka, a zither in the Alps, or a cabaret in the Berlin of the twenties ---- */
genre('germany','Germany','w',{band:germany,
 by:{waltz:{q:3,mode:'major',keys:[10,5,3,8],bpm:[150,166],form:'build',end:'hit',home:'I',lean:'V7',A:['I I V7 V7 V7 V7 I I','I I IV IV V7 V7 I I'],B:['IV IV I I V7 V7 I I','ii ii V7 V7 iii VI7 ii V7'],C:['IV IV I I V7 V7 I I','I I7 IV IV I/5 VI7 ii V7'],a:[E8(1,1,1),E8(2,1),E8(.5,.5,.5,.5,1),E8(1,.5,.5,1)],b:[E8(3),E8(2,1),E8(1,1,1)],cad:[E8(1,1.5),E8(2.5)],con:[[2,-1,-1],[1,1,1],[-1,-1,2],[1,-1,-2]]},
  polka:{q:4,mode:'major',keys:[10,5,3,8],bpm:[118,130],form:'build',end:'hit',home:'I',lean:'V7',A:['I I V7 I','I IV V7 I','I V7 V7 I'],B:['IV I V7 I','ii V7 I VI7'],C:['IV IV I I V7 V7 I V7','I VI7 ii V7 IV I/5 V7 V7'],a:[E8(.5,.5,.5,.5,1,1),E8(.75,.25,.5,.5,.5,.5,1),E8(.5,.25,.25,.5,.5,.5,.5,1),E8(1,.5,.5,1,1)],b:[E8(2,1,1),E8(1,1,.5,.5,1)],cad:[E8(.5,.5,1,1),E8(1,1,1)],con:[[1,1,-1,-1,2],[-1,-1,1,1,-1],[2,-1,2,-1,-1],[1,-2,1,1,-1]]},
  alps:{q:3,mode:'major',keys:[0,2,5,7],bpm:[92,104],form:'arch',home:'I',lean:'V7',rub:1.8,rit:1.6,A:['I V7 V7 I','I IV V7 I','I vi ii V7'],B:['IV I V7 I','vi iii IV V7'],C:['IV I ii V7 vi IV V7 V7','I I7 IV iv6 I/5 V7 V7 V7'],a:[E8(1,1,1),E8(1.5,.5,1),E8(.5,.5,1,1),E8(2,1)],b:[E8(3),E8(2,.5,.5)],cad:[E8(3),E8(2.5)],con:[[2,-1,-1],[2,2,-1],[-1,-1,2],[1,-1,-1]]},
  cabaret:{q:4,mode:'harmonic',keys:[0,2,5,7],bpm:[102,116],form:'flat',end:'hit',home:'i',lean:'V7',swing:.1,A:['i i iv V7','i V7 V7 i','i bVI V7 i'],B:['iv i II7 V7','bIII bVI ii7b5 V7'],C:['iv iv i i II7 II7 V7 V7','i #idim7 iv i bVI i/5 II7 V7'],a:[E8(1,.5,.5,1.5,.5),[[.5,.5],[1,.5],[1.5,.5],[2,1.5]],E8(.5,.5,.5,.5,1,1),E8(1.5,.5,1,1)],b:[[[0,1],[1.5,.5],[2,2]],E8(.5,.5,1,2)],cad:[E8(1,1,1.5),E8(1.5,1.5)],con:[[1,-1,-1,2],[-1,-1,1,-1],[1,1,-2,1],[2,-1,-1,-1]]}}},[['waltz','Brass band waltz'],['polka','Polka'],['alps','Zither in the Alps'],['cabaret','Berlin cabaret, 1920s']]);
function germany(X){const r=X.R('band'),q=X.q,K=X.kind;
 if(K==='alps'){for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   b.forEach(B=>{const m=near(B.key+B.ch.bass,43),w=voices(B.ch,B.key,3,55,70,X.aw);X.aw=w;X.add('nylon',B.b,1.6,B.j%2?near(B.key+B.ch.t[2],43):m,.78);for(const k of [1,2])w.forEach((x,i)=>X.add('nylon',B.b+k+i*.012*X.sb,.8,x,k===1?.42:.36,{tag:'chords'}))});
   if(S.k==='intro'){if(t&&S.n>2)lead(X,{...S,k:'A'},'zither',{lo:72,hi:88,v:.8,ring:1.5,bars:i=>i>=S.n/2});continue}
   if(S.k!=='A'){pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:47,hi:C?74:67,v:C?.4:.24});bass(X,b,'cbpizz','hold',{v:.8})}
   if(t){if(B){lead(X,S,'clarinet',{lo:62,hi:79,v:1});lead(X,S,'clarinet',{lo:62,hi:79,v:.55,third:-2,tag:'second'})}else{lead(X,Z,'zither',{lo:72,hi:88,v:1.3,ring:1.5,trem:.125,tremFrom:1.5,tag:'melody'});lead(X,Z,'zither',{lo:72,hi:88,v:.7,ring:1.5,third:-2,trem:.125,tremFrom:1.5,tag:'second'});if(C){tune(X,S,'violins',{lo:67,hi:84,v:.5,full:1});tune(X,S,'horn',{lo:55,hi:72,v:.5,full:1})}else if(S.k!=='A')lead(X,S,'accordion',{lo:60,hi:77,v:.45})}}}
  finish(X,[['zither',[0,4,7,12],72,2.5,.8,.1],['nylon',[0,7,12],43,2.5,.75,.08],['cellos',[0,7],48,1,.42,0],['violins2',[4],64,1,.4]]);big(X,[['perc',49,.3],['hand',36,.4]]);return}
 if(K==='cabaret'){const w3=B=>X.cw=voices(B.ch,B.key,3,55,72,X.cw);for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   b.forEach(B=>{const m=bassOf(B,36),f=near(B.key+B.ch.t[2],m-3<33?m+5:m-3),w=w3(B);[[0,m],[2,f]].forEach(([t,x])=>{X.add('piano',B.b+t,.7,x,.72,{tag:'left hand'});X.add('piano',B.b+t,.7,x-12<24?x:x-12,.5,{tag:'left hand'});X.add('cbpizz',B.b+t,1.2,x-12<28?x:x-12,.85)});for(const t of [1,3])w.forEach(x=>X.add('piano',B.b+t,.32,x,.5,{tag:'chords'}));if(B.j%4===3&&S.k!=='intro'&&t)[0,1,2,3].forEach(k=>X.add('piano',B.b+2+k*.5,.4,stepBy(near(B.key,84),-k,scaleOn('harmonic',B.ch),B.key),.55,{tag:'fills'}))});
   hands(X,S,'brush',[[0,39,.5],[1,38,.7],[2,39,.45],[3,38,.7],[2.5,42,.3],[.5,42,.25]],{v:S.k==='intro'?.6:C?1:.8});if(S.k==='intro')continue;
   if(C||S.k==='B2')pad(X,b,[['cellos',0],['violas',1]],{lo:46,hi:62,v:.35});if(!t)continue;
   if(S.k==='A'||S.k==='outro')lead(X,Z,'clarinet',{lo:60,hi:77,v:.95,how:'slide',p:.55});else if(B)lead(X,S,'trpmute',{lo:62,hi:79,v:.95,how:'grace',p:.35});
   else if(C){lead(X,S,'trpmute',{lo:64,hi:81,v:.9,how:'grace'});lead(X,S,'clarinet',{lo:72,hi:89,v:.7,third:2,how:'cut'});lead(X,S,'violin',{lo:64,hi:81,v:.6,how:'slide'});b.forEach(B=>chords(X,[B],'tbnstac',[[1,.3,1],[3,.3,1]],{lo:48,v:.4}))}
   else{lead(X,S,'clarinet',{lo:60,hi:77,v:.9,how:'slide',p:.4,bars:i=>i%4<2});lead(X,S,'trpmute',{lo:62,hi:79,v:.85,bars:i=>i%4>=2});lead(X,S,'accordion',{lo:55,hi:72,v:.35,as:'B'})}}
  finish(X,[['piano',[0,3,7,12],60,1,.6,0],['piano',[0,12],36,1,.55,0],['cbpizz',[0],36,1,1],['clarinet',[0],72,.5,.8],['trpmute',[7],67,.5,.8],['brush',38,0,1,.9],['perc',49,0,1,.35]]);big(X,[['brush',38,1],['perc',49,.4],['perc',36,.4]]);return}
 /* the band: tuba on the strong beats, short horns and trumpets after them */
 const three=q===3;const oom=(b,v)=>b.forEach(B=>{const m=bassOf(B,31),f=near(B.key+B.ch.t[2],m-5<29?m+7:m-5),w=voices(B.ch,B.key,3,55,70,X.hw);X.hw=w;(three?[[0,B.j%2?f:m]]:[[0,m],[2,f]]).forEach(([t,x])=>{X.add('tubastac',B.b+t,.8,x,v*1.35);X.add('perc',B.b+t,1.5,36,v*.42,{x:1})});for(const t of three?[1,2]:[1,3]){w.forEach((x,i)=>X.add('hornstac',B.b+t,.35,x,v*.85));X.add('perc',B.b+t,.5,38,v*.3,{x:1})}if(!three)for(const t of [.5,1.5,2.5,3.5])w.forEach(x=>X.add('accordion',B.b+t,.28,x,v*.25,{tag:'chords'}))});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  oom(b,S.k==='intro'?.85:C?1:.88);if(S.k==='intro'){if(S.n>2&&t)lead(X,{...S,k:'A'},'accordion',{lo:67,hi:84,v:.7,bars:i=>i>=S.n/2});continue}
  if(!t){pad(X,b,[['accordion',0]],{n:3,lo:55,hi:70,v:.35});continue}
  const tp=(v,o={})=>{lead(X,Z,'trumpet',{lo:67,hi:83,v,...o});lead(X,Z,'trumpet2',{lo:67,hi:83,v:v*.8,third:-2,...o})},cl=(v,o={})=>{lead(X,Z,'clarinet',{lo:72,hi:89,v,...o});lead(X,Z,'clarinet',{lo:72,hi:89,v:v*.7,third:-2,tag:'second',...o})};
  if(S.k==='A'||S.k==='outro'){cl(.85);lead(X,Z,'accordion',{lo:60,hi:77,v:.65})}else if(B){lead(X,S,'trombone',{lo:48,hi:65,v:.9});cl(.6,{as:'A',bars:i=>i%4===3})}
  else if(C){tp(1);cl(.75);lead(X,S,'piccolo',{lo:84,hi:100,v:1.1,how:'mord',p:.5});lead(X,S,'accordion',{lo:60,hi:77,v:.7});counter(X,S,'trombone',{lo:46,hi:60,v:.8});b.forEach(B=>B.j%2===0&&hitp(X,49,B.b,.32))}else{tp(.9);counter(X,S,'horn',{lo:50,hi:64,v:.7});lead(X,S,'accordion',{lo:60,hi:77,v:.5})}}
 starts(X,S=>{if(S.k==='C')for(let k=0;k<8;k++)X.add('perc',S.b-1+k/8,.2,38,.25+.05*k,{x:1})});
 finish(X,[['tubastac',[0],34,1,1],['trumpet',[4],72,.6,.95],['trumpet2',[0],72,.6,.8],['clarinet',[7],79,.6,.8],['hornstac',[0,4,7],58,1,.7,0],['trombone',[0],58,.6,.8],['accordion',[0,4,7],65,.7,.6,0],['perc',36,0,1,.7],['perc',49,0,1,.6]]);big(X,[['perc',36,.8],['perc',49,.6],['perc',38,.7]])}
/* ---- Finland (Dary: "finsk, tänk också agents och maustetytöt"): a rune song in five beats, a tango, twang guitar with echo, or dry, wistful pop. New tunes in the manner of each, never an existing one.
   No concert kantele is free to pass on, so a lyre and a folk harp play the kantele's part ---- */
const R5=()=>[.5,.5,.5,.5,.5,.5,1,1];
genre('finland','Finland','w',{band:finland,
 by:{runo:{q:5,mode:'minor',keys:[2,4,7,9],bpm:[108,120],form:'arch',home:'i',lean:'bVII',rit:1,rest:[0,7],A:['i i bVII i','i bIII bVII i','i iv i bVII'],B:['bIII bVII i i','bIII iv bVII i'],C:['i bVII bIII bVII iv i bVII bVII','bIII bVII i iv bIII bVII i bVII'],a:[E8(...R5()),E8(.5,.5,.5,.5,1,1,1),E8(1,.5,.5,.5,.5,1,1)],b:[E8(1,1,1,1,1),E8(1.5,.5,1,1,1)],cad:[E8(.5,.5,.5,.5,1,2),E8(.5,.5,.5,.5,.5,.5,2)],con:[[1,1,-1,1,-1,-1,1],[0,1,1,1,-1,-1,-1],[2,-1,-1,1,0,-1,1],[1,0,1,-1,0,-1,1]]},
  tango:{q:4,mode:'harmonic',keys:[9,2,4,7],bpm:[112,122],form:'build',home:'i',lean:'V7',rit:1.2,A:['i i V7 V7','i iv V7 i','i V7 V7 i'],B:['iv i V7 i','bIII V7/3 iv V7'],C:['iv iv i i II7 II7 V7 V7','iv bVII bIII bVI ii7b5 V7 i V7'],a:[E8(1.5,.5,1,1),E8(.5,.5,.5,.5,2),[[.5,.5],[1,.5],[1.5,.5],[2,2]],E8(3,.5,.5)],b:[E8(2,1,1),E8(1.5,.5,2)],cad:[E8(4),E8(1,3)],con:[[1,1,-1,-1],[4,-1,-1,-1],[-1,1,2,-1],[2,-1,-1,1]]},
  agents:{q:4,mode:'minor',keys:[4,9,2],bpm:[76,88],form:'arch',home:'i',lean:'V7',rit:1.3,rub:.6,A:['i i iv V7','i bVI iv V7','i bVII bVI V7'],B:['iv i V7 i','bVI bIII iv V7'],C:['iv bVII bIII bVI iv i V7 V7','bVI bVII i i iv i V7 V7'],a:[E8(.5,.5,3),E8(1,.5,2.5),[[.5,.5],[1,3]],E8(1.5,.5,2)],b:[E8(4),E8(1,3)],cad:[E8(4),E8(3)],con:[[1,1,-1],[3,-1,-1],[-1,-1,2],[2,1,-1]]},
  indie:{q:4,mode:'minor',keys:[9,2,4,0],bpm:[112,124],form:'flat',home:'i',lean:'bVII',rit:0,rub:0,A:['i bVI bIII bVII','i bIII bVII bVI','i iv bVI bVII'],B:['bVI bVII i i','iv bVII bIII bVI'],C:['i bVI bIII bVII i bVI iv bVII','bVI bIII bVII i bVI bIII iv bVII'],a:[E8(.5,.5,.5,.5,1,1),[[.5,.5],[1,.5],[1.5,.5],[2,.5],[2.5,1.5]],E8(1,.5,.5,2),E8(.5,.5,.5,1,1.5)],b:[E8(2,2),E8(1,1,2)],cad:[E8(1,3),E8(.5,.5,2)],con:[[0,0,1,-1,-1],[0,1,0,-1,0],[1,-1,-1,0,1],[-1,0,1,0,-1]]}}},[['runo','Folk song in 5/4 (kantele style)'],['tango','Finnish tango'],['agents','Singing guitar, slow (Agents style)'],['agentsfast','Singing guitar, a little faster (Agents style)'],['indie','Dry, wistful pop (Maustetytöt style)']]);
/* the same band and the same way of playing, a little faster (Dary, Dec 27) */
G.finland.by.agentsfast={...G.finland.by.agents,bpm:[88,98],rub:.5,rit:1.1};
function finland(X){const r=X.R('band'),q=X.q,K=X.kind,kit=(k,b,v)=>X.add('kit',b,k===49||k===51||k===46?4:1,k,v,{x:1});
 const strings=(b,C,v)=>pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v});
 if(K==='runo'){/* one sings a line, the others say it again. The kantele's few strings go round under everything */
  const PT=pick(r,[[0,2,4,2,3,1,2,4,3,1],[0,1,2,4,2,1,3,2,1,2],[4,2,0,2,3,2,1,2,3,1]]);
  const kan=(b,v,few)=>b.forEach(B=>{const s=new Set(B.ch.t),L=[near(B.key+B.ch.t[0],62)];if(L[0]<60)L[0]+=12;while(L.length<5)L.push(stepBy(L.at(-1),1,L.length===1?new Set([0,2,3,5,7,8,10]):s,B.key));
   /* Dary: "lite mycket cittra". Alone it plays its whole figure, under a tune only a few notes on the soft harp */
   PT.forEach((k,i)=>{if(few&&![2,4,8].includes(i))return;X.add('folkharp',B.b+i/2,1.4,L[k],v*(few?.5:i===0?.8:i===6?.72:i%2?.5:.6));if(!few&&i%2===0)X.add('lyre',B.b+i/2,1.4,L[k],v*.42)});X.add('folkharp',B.b,2.4,near(B.key+B.ch.bass,45),v*.85,{tag:'low'});X.add('folkharp',B.b+3,1.8,near(B.key+B.ch.t[2],50),v*.6,{tag:'low'})});
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   kan(b,S.k==='intro'?1:.9,t&&S.k!=='intro');if(S.k==='intro'){drone(X,b,'violas',[0],{at:50,v:.3,every:2});continue}
   drone(X,b,'violas',[0],{at:50,v:C?.42:.3,every:2});if(S.k!=='A'){bass(X,b,'cbpizz','hold',{v:.85});foot(X,b,[[0,1],[3,.7]],C?.9:.6)}
   if(C){strings(b,1,.42);hands(X,S,'hand',[[0,36,1],[1,42,.4],[2,41,.5],[3,36,.75],[4,41,.55],[4.5,42,.4]],{v:.95})}
   if(t){if(S.k==='A'||S.k==='outro'){fiddle(X,Z,'violin',{v:1,open:0,how:'grace',p:.2,lo:62,hi:77,bars:i=>i%2===0});lead(X,Z,'accordion',{lo:62,hi:77,v:.85,bars:i=>i%2===1})}
    else if(B){lead(X,S,'flute',{lo:67,hi:82,v:1,how:'cut'});lead(X,S,'violin',{lo:62,hi:77,v:.75,third:-2,full:1})}
    else if(C){lead(X,S,'violin',{lo:69,hi:84,v:1.1,full:1,how:'cut'});tune(X,S,'violins',{lo:69,hi:84,v:.55,full:1});lead(X,S,'accordion',{lo:57,hi:72,v:.9})}
    else{lead(X,S,'accordion',{lo:62,hi:77,v:.9,bars:i=>i%4<2});fiddle(X,S,'violin',{v:1,open:0,lo:62,hi:77,bars:i=>i%4>=2})}}}
  finish(X,[['lyre',[0,7],62,2.5,.4,.14],['folkharp',[0,7,12],45,2.5,.8,.14],['violas',[7],55,1,.35],['cellos',[0],48,1,.4]]);big(X,[['hand',36,1],['palma',36,.9],['perc',49,.35]]);return}
 if(K==='tango'){
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S,I=S.k==='intro';
   /* four even, short beats and a push into the next bar */
   b.forEach(B=>{const m=bassOf(B,28),f0=near(B.key+B.ch.t[2],m+4),f=f0<28?f0+12:f0,w=voices(B.ch,B.key,3,50,67,X.tw);X.tw=w;
    /* the beat: bowed strings, short and firm, over a double bass (Dary: the piano, guitar and brushes sounded bad) */
    for(const [k,x,v] of [[0,m,1],[2,f,.9],[3.5,m,.6]]){X.add('cbspic',B.b+k,.4,x,v*.85);X.add('cbpizz',B.b+k,k===3.5?.4:1.4,x,v*.9)}
    for(const [k,v] of [[0,.9],[1,.72],[2,.84],[3,.72],[3.5,.66]]){X.add('vcspic',B.b+k,.3,w[0],v*.8);X.add('vlaspic',B.b+k,.3,w[1],v*.8);X.add('vlaspic',B.b+k,.3,w[2],v*.74)}
    if(!I)for(const [k,v] of [[0,.2],[1,.3],[2,.2],[3,.3],[3.5,.36],[3.75,.26]])kit(38,B.b+k,v*(C?1.2:1))});
   if(I){if(t&&S.n>2)lead(X,{...S,k:'A'},'accordion',{lo:64,hi:81,v:.8,bars:i=>i>=S.n/2});continue}
   if(S.k!=='A')strings(b,C,C?.5:.3);
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'accordion',{lo:64,hi:81,v:1.1,how:'grace',p:.3});else if(B){lead(X,S,'violin',{lo:67,hi:84,v:1.05,full:1,slide:1,p:.4});counter(X,S,'cello',{lo:46,hi:60,v:.5})}
    else if(C){tune(X,S,'violins',{lo:69,hi:86,v:.72,full:1});lead(X,S,'accordion',{lo:64,hi:81,v:1.1});lead(X,S,'accordion',{lo:64,hi:81,v:.75,third:-2,tag:'second'});b.forEach(B=>{if(B.j%4===3)run(X,'violins2',B.b+q,near(B.key+79,79),6,{st:.25,v:.6})})}
    else{lead(X,S,'clarinet',{lo:60,hi:77,v:1,how:'grace',bars:i=>i%4<2});lead(X,S,'accordion',{lo:64,hi:81,v:1,bars:i=>i%4>=2})}}}
  finish(X,[['accordion',[0,3,7],64,.8,.8,0],['violins',[0],72,.8,.6],['cellos',[0,7],48,.8,.5,0],['cbpizz',[0],33,1,1],['cbspic',[0],33,1,1],['vcspic',[0,7],45,1,.95,0],['vlaspic',[0,3],60,1,.9,0]]);big(X,[['kit',38,.8],['perc',49,.5],['perc',36,.6]]);return}
 if(K==='agents'||K==='agentsfast'){
  /* what is written about the band (Wikipedia, Tampere University's Finnishness blog, the 2023 Emma award text): one singing Fender Stratocaster, clear and with much reverb, melancholy, tune and answer in one;
     rhythm guitar, bass and drums; twang music, slow Finnish hits and early rock and roll. So: four players, a slow beat in triplets or straight, long notes that ring out, and nothing else but quiet strings in the big part */
  const tri=pick(r,[true,false]),e3=tri?T3(2):.5;
  const beat=(S,how)=>S.bars.forEach(B=>{const fill=B.last&&S.n>=4&&S.i<X.secs.length-1;for(let t=0;t<4;t++){if(fill&&t===3)break;kit(how>1?51:42,B.b+t,.42);if(tri)kit(how>1?51:42,B.b+t+T3(1),.2);kit(how>1?51:42,B.b+t+e3,.28)}kit(36,B.b,.72);kit(36,B.b+2,.62);kit(36,B.b+1+e3,.42);for(const t of fill?[1]:[1,3])kit(how?38:37,B.b+t,how?.5:.5);if(fill)(tri?[[3,48,.5],[3+T3(1),48,.55],[3+T3(2),45,.65]]:[[3,48,.5],[3.5,45,.6]]).forEach(([t,k,v])=>kit(k,B.b+t,v));if(how>1&&B.j%8===0)kit(49,B.b,.4)});
  const low=(b,v)=>b.forEach(B=>{const m=bassOf(B,28),f=near(B.key+B.ch.t[2],m+4),F=f<28?f+12:f,n=X.bars[B.i+1],to=n?bassOf(n,28):m;for(const [k,x,a,d] of [[0,m,1,1.5],[1+e3,m,.7,.4],[2,F,.9,1.4],[3+e3,to===m?F:to+(to>F?-1:1),.65,.35]])X.add('ebass',B.b+k,d,x<28?x+12:x,v*a)});
  /* rhythm guitar: a low string, then the chord let ring, soft */
  const rhy=(b,v)=>b.forEach(B=>{let m=B.key+B.ch.t[0];while(m>=52)m-=12;while(m<40)m+=12;const w=voices(B.ch,B.key,3,52,67,X.rg);X.rg=w;X.add('strat2',B.b,1,m,v*.8);for(const [t,a,d] of [[1,1,.8],[1+e3,.55,.3],[2,.6,.9],[3,1,.8],[3+e3,.5,.3]])w.forEach((x,k)=>X.add('strat2',B.b+t+k*.014*X.sb,d,x,v*a*.72))});
  /* the solo guitar: every note sounds until the next one, long ones get the arm's slow vibrato, some begin a hair low, a phrase ends in a low answer */
  const solo=(S,lo,o={})=>{const g=X.R('arm'+S.i),T=X.sing(S,lo,lo+15,o.as);T.forEach((n,i)=>{if(o.bars&&!o.bars(n.i))return;const nx=T[i+1],d=(nx?nx.b:n.b+n.d+.5)-n.b;X.add('strat',n.b,Math.max(.2,Math.min(d,n.d+.6)),n.m,(o.v||.9)*(n.k===0?1.05:.95),{tag:o.tag,...(n.d>=1.5&&g()<.45?{g:[-.6,.12]}:{})})})};
  const answer=(B,v=.7)=>{const l=near(B.key+B.ch.t[0],45),s=new Set(B.ch.t),L=[l,stepBy(l,1,s,B.key),stepBy(l,2,s,B.key)];[[2,2],[2.5,1],[3,0]].forEach(([t,k])=>X.add('strat',B.b+t,t===3?1.2:.5,L[k],v,{tag:'low answer'}))};
  for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
   if(S.k==='intro'){/* the solo guitar alone: chord notes picked slowly from the low string up */b.forEach(B=>{const l=near(B.key+B.ch.t[0],45),s=new Set(B.ch.t),L=[l];while(L.length<5)L.push(stepBy(L.at(-1),1,s,B.key));[0,2,3,4,3,2].forEach((k,i)=>X.add(t?'strat':'strat2',B.b+[0,1,1.5,2,3,3.5][i],2,L[k],i?.6:.85,{tag:t?'low answer':undefined}))});if(S.n>1)low(b.slice(S.n>>1),.8);continue}
   rhy(b,C?.8:.68);low(b,C?1:.9);beat(S,C?2:S.k==='A'&&S.i<2?0:1);if(C)strings(b,1,.3);else if(B)pad(X,b,[['violas',1],['violins2',2]],{n:3,lo:55,hi:72,v:.2});
   if(!t)continue;
   if(B){solo(S,52,{v:.95,tag:'melody'})}else if(C){solo(S,59,{v:1,tag:'melody'});tune(X,S,'violins',{lo:69,hi:86,v:.24,full:1})}else solo(Z,55,{v:.95,tag:'melody'});
   b.forEach(B=>{if(B.j%4===3&&!B.last&&!C)answer(B,.55)})}
  finish(X,[['strat',[0,7,12,15,19],45,3,.8,.13],['strat2',[0,7,12],40,2,.45,.02],['ebass',[0],33,1.6,.8],['kit',36,0,1,.5],['kit',51,0,1,.35]]);big(X,[['kit',36,.9],['kit',38,.7],['kit',49,.7]]);return}
 /* the pop song: nobody hurries, nobody smiles. Straight drums, eighths on the bass, a flanged guitar and a small organ that plays the tune */
 const beat=(S,how)=>S.bars.forEach(B=>{const fill=B.last&&S.n>=4&&S.i<X.secs.length-1;for(let k=0;k<8;k++)if(!(fill&&k>5))kit(42,B.b+k/2,k%2?.4:.58);for(const t of how?[0,2,2.5]:[0,2])kit(36,B.b+t,t===2.5?.65:.85);for(const t of fill?[1]:[1,3])kit(how?38:37,B.b+t,how?.8:.6);if(fill)[[3,38,.7],[3.5,38,.75],[3.75,38,.6]].forEach(([t,k,v])=>kit(k,B.b+t,v));if(how&&B.j===0)kit(49,B.b,.55)});
 const low=(b,v)=>b.forEach(B=>{const m=bassOf(B,28);for(let k=0;k<8;k++)X.add('ebass',B.b+k/2,.44,m,v*(k===0?1:k%2?.78:.86))});
 const arp=pick(r,[[0,2,3,2,4,2,3,2],[0,3,2,3,4,3,2,3]]),pick8=(b,inst,v)=>b.forEach(B=>{let m=B.key+B.ch.t[0];while(m>=52)m-=12;while(m<40)m+=12;const s=new Set(B.ch.t),L=[m];while(L.length<6)L.push(stepBy(L.at(-1),1,s,B.key));if(L[1]-L[0]<5)L.splice(1,1);arp.forEach((k,i)=>X.add(inst,B.b+i/2,1.2,L[k],v*(i%4?.8:1)))});
 const st=[[0,1,1],[1,.75,1],[1.5,.6,-1],[2,.85,1],[2.5,.6,-1],[3,.8,1],[3.5,.65,-1]];
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',B=S.k[0]==='B',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(S.k==='intro'){pick8(b,'flgtr',1);b.forEach(B=>{for(let k=0;k<4;k++)kit(42,B.b+k,.5)});if(S.n>2)low(b.slice(S.n>>1),.85);continue}
  low(b,1);beat(S,S.k==='A'&&S.i<2||X.talk?0:1);if(C||B)strum(X,b,'flgtr',st,{lo:43,n:4,v:C?.8:.6});else pick8(b,'flgtr',1);
  if(C){strum(X,b,'agtr',st,{lo:43,v:.55});strings(b,1,.36)}else if(S.k!=='A')pad(X,b,[['violas',1],['violins2',2]],{n:3,lo:55,hi:72,v:.28});
  if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'hammond',{lo:62,hi:75,v:1,full:1,tag:'melody'});else if(B){lead(X,S,'twang',{lo:60,hi:74,v:1,full:1,tag:'melody'});pad(X,b,[['hammond',0]],{n:3,lo:55,hi:70,v:.45})}
   else if(C){lead(X,S,'hammond',{lo:62,hi:75,v:1,full:1,tag:'melody'});lead(X,S,'hammond',{lo:62,hi:75,v:.8,full:1,third:-2,tag:'second'});lead(X,S,'glock',{lo:79,hi:92,v:.7})}else{lead(X,S,'hammond',{lo:62,hi:75,v:.95,full:1,tag:'melody'});lead(X,S,'twang',{lo:55,hi:70,v:.7,as:'B',tag:'answer'})}}}
 finish(X,[['flgtr',[0,7,12,15],45,2,1,.03],['ebass',[0],33,1.4,.95],['hammond',[0,3,7],62,1,.6,0],['kit',36,0,1,.85],['kit',49,0,1,.55]]);big(X,[['kit',36,1],['kit',38,1],['kit',49,.85]])}

/* ---- Medieval (Dary, Dec 27: "gör genrer medeltid, renesans"). No chords as we know them: a drone, open fifths, everybody on the same tune with his own ornaments, church modes, triple time.
   Recorded recorders, plucked and bowed psaltery, folk harp, a small organ, bagpipe, frame drums and bells. No free recording of a hurdy-gurdy, shawm or medieval fiddle: a solo violin and cello without vibrato chords hold the drones ---- */
genre('medieval','Medieval','',{band:medieval,mode:'dorian',keys:[0,2,4,5,7],rest:[0,2,7],maj:false,home:'I5',lean:'bVII5',end:'hit',
 A:['I5 I5 bVII5 I5','I5 bVII5 IV5 I5','I5 I5 I5 bVII5'],B:['V5 I5 bVII5 I5','bIII5 bVII5 IV5 I5'],C:['I5 bVII5 bIII5 bVII5 IV5 I5 bVII5 bVII5','IV5 I5 bVII5 I5 bIII5 IV5 bVII5 bVII5'],
 by:{dance:{q:3,bpm:[148,164],form:'build',rit:.4,a:[E8(1,.5,.5,1),E8(.5,.5,.5,.5,1),E8(1,1,1),E8(1.5,.5,1),E8(1,.5,.5,.5,.5)],b:[E8(2,1),E8(1,2),E8(1,1,1)],cad:[E8(3),E8(1,2)],con:[[1,1,-1,-1],[4,-1,-1,-1],[-1,-1,1,2],[2,-1,-1,1],[1,1,1,-2]]},
  abbey:{q:4,bpm:[54,62],form:'arch',end:'ring',rub:1.8,rit:1.8,a:[E8(1,1,1,1),E8(2,1,1),E8(1,1,2),E8(1.5,.5,1,1)],b:[E8(2,2),E8(1,3)],cad:[E8(4),E8(3)],con:[[1,1,-1],[1,-1,-1],[-1,1,1],[2,-1,-1]]},
  tavern:{q:4,bpm:[118,130],mode:'mixolydian',maj:true,form:'flat',A:['I5 I5 bVII5 I5','I5 IV5 bVII5 I5'],B:['bVII5 bVII5 I5 I5','V5 V5 bVII5 I5'],C:['I5 I5 bVII5 bVII5 IV5 IV5 bVII5 I5','IV5 IV5 I5 I5 bVII5 bVII5 I5 bVII5'],a:[E8(1,.5,.5,1,1),E8(.5,.5,.5,.5,1,1),E8(1.5,.5,1,1),E8(1,1,.5,.5,1)],b:[E8(1,1,2),E8(2,1,1)],cad:[E8(1,1,2),E8(2,2)],con:[[1,1,-1,1],[2,-1,-1,-1],[-1,-1,3,-1],[4,-1,-1,-1]]}}},[['dance','Dance (estampie)'],['abbey','The abbey'],['tavern','Tavern and market']]);
function medieval(X){const r=X.R('band'),q=X.q,K=X.kind,first=pick(r,['recalto','rectenor']);
 const fifths=(X,S,i,o)=>{lead(X,S,i,{...o,full:1});X.sing(S,o.lo,o.hi,o.as).forEach(n=>{if(!o.bars||o.bars(n.i))X.add(i,n.b,n.d-.04,n.m-5<o.lo-12?n.m+7:n.m-5,(o.v||.8)*.8,{tag:o.tag||(FILM[i].solo?'second':undefined)})})};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='abbey'){/* stone, candles, bells: a slow chant line, answered in bare fifths */
   drone(X,b,'portative',[0,7],{at:43,v:C?.62:.45,every:2});if(!I&&S.k!=='A')drone(X,b,'cellos',[0,7],{at:43,v:C?.36:.24,every:2});if(C)drone(X,b,'basses',[0],{at:31,v:.5,every:2});
   b.forEach(B=>{if(B.j%4===0)X.add('tubular',B.b,q*2,near(B.key+(B.ch.t[0]===0?0:7),64),I||C?.95:.75);if(B.j%4===2&&S.k!=='A')X.add('hand',B.b,4,81+B.j%3,.4,{x:1})});if(I)continue;
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'rectenor',{lo:62,hi:76,v:.85,how:'mord',p:.25,full:1});else if(B)fifths(X,S,'portative',{lo:60,hi:74,v:.7});else if(C){fifths(X,S,'portative',{lo:60,hi:74,v:.8});lead(X,S,'recalto',{lo:69,hi:84,v:.9,full:1});lead(X,S,'recbass',{lo:57,hi:71,v:.8,full:1});tune(X,S,'violas',{lo:57,hi:71,v:.5,full:1})}else{lead(X,S,'solocello',{lo:50,hi:64,v:.85,full:1});lead(X,S,'recalto',{lo:69,hi:84,v:.7,how:'mord',p:.3,full:1,bars:i=>i%4>=2})}}continue}
  if(K==='tavern'){/* bagpipe, clapping and a drum that everybody knows */
   const P=[[0,36,1],[1,41,.55],[1.5,41,.45],[2,36,.8],[3,41,.7],[3.5,41,.4]];hands(X,S,'hand',C?[...P,[0,54,.6],[1,54,.8],[2,54,.6],[3,54,.8]]:P,{v:I?.75:C?1.05:.9});if(!I&&(B||C))b.forEach(B=>{X.add('palma',B.b+1,1,39,.5,{x:1});X.add('palma',B.b+3,1,40,.55,{x:1})});
   drone(X,b,'drones',[0,7],{at:48,v:.6,every:2});if(I){strum(X,b,'strum2',[[0,1,1],[2,.8,1],[3,.6,-1]],{lo:50,n:3,v:.6});continue}
   strum(X,b,'strum2',[[0,1,1],[1,.6,1],[1.5,.5,-1],[2,.9,1],[3,.65,1],[3.5,.5,-1]],{lo:50,n:3,v:C?.7:.58});b.forEach(B=>{X.add('cellos',B.b,1.7,near(B.key+B.ch.t[0],43),.6);X.add('cellos',B.b+2,1.6,near(B.key+B.ch.t[2],45),.5)});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'pipes',{lo:65,hi:80,v:.85,how:'pipe',full:1});else if(B){lead(X,S,'recsop',{lo:74,hi:91,v:.95,how:'cut',full:1});lead(X,S,'psalpl',{lo:72,hi:88,v:.75,full:1})}else if(C){lead(X,S,'pipes',{lo:65,hi:80,v:.95,how:'pipe',full:1});lead(X,S,'recsop',{lo:77,hi:94,v:.75,how:'cut',full:1});tune(X,S,'violin',{lo:62,hi:79,v:.75,full:1})}else{lead(X,S,'pipes',{lo:65,hi:80,v:.85,how:'pipe',full:1,bars:i=>i%4<2});lead(X,S,'recsop',{lo:74,hi:91,v:1,how:'cut',full:1,bars:i=>i%4>=2})}}continue}
  /* the round dance: one drum, strings that ring, and more of them join each time the tune comes back */
  const D=[[[0,36,1],[1,41,.5],[1.5,41,.4],[2,41,.65]],[[0,36,.85],[1,41,.6],[2,36,.5],[2.5,41,.4]]],row=D.map((x,i)=>C?[...x,[0,54,.55],[2,54,.5],...(i?[]:[[0,80,.4]])]:x);hands(X,S,'hand',row,{v:I?.75:C?1.05:.88});
  b.forEach(B=>{const f=near(B.key+B.ch.t[0],50);[[0,0,1],[1,7,.6],[2,12,.7]].forEach(([k,m,v])=>X.add('folkharp',B.b+k,2.2,f+m,v*(C?.85:.7)))});if(I){drone(X,b,'violin2',[0],{at:62,v:.35,every:2});continue}
  drone(X,b,'violin2',[0],{at:62,v:C?.5:.36,every:2});if(S.k!=='A')drone(X,b,'solocello',[0],{at:50,v:C?.55:.42,every:2});
  if(t){if(S.k==='A'||S.k==='outro'){lead(X,Z,first,{lo:first==='recalto'?69:62,hi:first==='recalto'?86:79,v:.95,how:'mord',p:.3,full:1})}else if(B){lead(X,S,'psalpl',{lo:72,hi:89,v:1,ring:1.5,full:1});lead(X,S,first,{lo:first==='recalto'?69:62,hi:first==='recalto'?86:79,v:.7,as:'A',how:'cut',bars:i=>i%4===3})}
   else if(C){lead(X,S,'recsop',{lo:76,hi:93,v:.95,how:'cut',full:1});lead(X,S,'violin',{lo:64,hi:81,v:.6,how:'cut',full:1});lead(X,S,'psalpl',{lo:72,hi:89,v:.85,full:1});b.forEach(B=>X.add('perc',B.b,3,36,.4,{x:1}))}
   else{lead(X,S,first,{lo:first==='recalto'?69:62,hi:first==='recalto'?86:79,v:.95,how:'cut',full:1});lead(X,S,'psalpl',{lo:72,hi:89,v:.8,ring:1.5,full:1})}}}
 starts(X,S=>{if(S.k==='C'&&K!=='abbey')X.add('hand',S.b,2,54,.7,{x:1})});
 finish(X,K==='abbey'?[['portative',[0,7,12],48,1,.55,.1],['tubular',[0],64,1,.5],['cellos',[0,7],43,1,.4,0],['rectenor',[0],69,.9,.5]]:K==='tavern'?[['pipes',[0],70,1,.85],['drones',[0,7],48,1,.6,0],['strum2',[0,7,12],50,1.5,.8,.02],['hand',36,0,1,1],['hand',54,0,1,.7]]:[['folkharp',[0,7,12,19],50,1.5,.8,.03],[first,[0],72,.8,.8],['violin2',[0],62,.8,.5],['hand',36,0,1,1],['hand',80,0,1,.4]]);big(X,[['hand',36,1],['hand',54,.8],['perc',36,.6]])}

/* ---- Renaissance: four voices that all have something to say, bright major chords in old modes, the drum's long-short-short of the pavane and the leap of the galliard. New pieces only.
   A real consort of recorders, an Italian harpsichord, an organ of Renaissance build. For the lute a strumstick with bare fingers, for the viol a solo cello: no free lute or viol was found ---- */
genre('renaissance','Renaissance','',{band:renaissance,mode:'dorian',keys:[0,2,5,7,9],maj:false,home:'I',lean:'V',rit:1,
 by:{pavane:{q:4,bpm:[66,76],form:'arch',rub:.6,A:['i V i bVII','i bVII bIII V','bIII bVII i V'],B:['bIII bVII bIII V','IV bVII bIII V'],C:['bIII bVII i V bIII bVII i V','i bVII IV V bIII bVII IV V'],a:[E8(2,1,1),E8(1.5,.5,1,1),E8(1,1,1.5,.5),E8(2,.5,.5,1)],b:[E8(2,2),E8(1,1,2)],cad:[E8(4),E8(1,3)],con:[[1,1,-1],[-1,-1,1],[2,-1,-1],[4,-1,-1],[-1,2,1]]},
  galliard:{q:3,bpm:[138,152],mode:'mixolydian',maj:true,form:'build',end:'hit',rit:.6,A:['I V I V','I IV bVII I','I IV I V'],B:['bVII IV I V','vi IV V V'],C:['I IV bVII IV I IV V V','bVII IV I V IV I V V'],a:[E8(1,1,1),E8(1.5,.5,1),E8(1,.5,.5,1),E8(1,1,.5,.5)],b:[E8(1.5,.5,1),E8(2,1)],cad:[E8(3),E8(2,1)],con:[[1,1,1,-1],[2,-1,-1,1],[-1,-1,3,-1],[4,-1,-1,-1]]},
  lute:{q:4,bpm:[60,70],form:'low',rub:2,rit:1.8,A:['i iv V i','i bVII bVI V','i V bIII bVII'],B:['bIII bVII i V','iv bVII bIII V'],C:['iv bVII bIII bVI iv i V V','bIII bVII i V iv i V V'],a:[E8(1.5,.5,1,1),E8(1,.5,.5,2),E8(.5,.5,1,2),E8(2,1,1)],b:[E8(2,2),E8(3,1)],cad:[E8(4),E8(3)],con:[[1,1,-1],[-1,-1,-1],[2,-1,-1],[5,-1,-1],[-1,1,-1]]}}},[['pavane','Court procession (pavane)'],['galliard','Court dance (galliard)'],['lute','Lute by candlelight']]);
function renaissance(X){const q=X.q,K=X.kind;
 /* the lower voices of a recorder consort, each its own player */
 const consort=(b,v,top)=>pad(X,b,[['recbass',0],['rectenor',1],...(top?[['recalto',2]]:[])],{n:3,lo:55,hi:top?79:74,v,tie:1});
 const pluck=(b,inst,v,hi)=>b.forEach(B=>{const L=[bassOf(B,50)],s=new Set(B.ch.t);while(L.length<5)L.push(stepBy(L.at(-1),1,s,B.key));const P=q===3?[0,2,3,4,3,2]:[0,2,3,4,1,3,4,2];P.forEach((k,i)=>X.add(inst,B.b+i*.5,1.6,L[k]>hi?L[k]-12:L[k],v*(i?.68+.1*(i%4===0):1)))});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='lute'){pluck(b,'strum',C?.8:.68,83);if(I)continue;b.forEach(B=>X.add('solocello',B.b,q-.05,bassOf(B,38),C?.62:.42));if(C)b.forEach(B=>voices(B.ch,B.key,3,55,72).forEach((m,k)=>X.add('harpsi',B.b+k*.05,q,m,.55)));
   if(t){if(S.k==='A')lead(X,S,'strum',{lo:67,hi:81,v:1.05,how:'mord',p:.3,ring:2,tag:'melody'});else if(S.k==='outro')lead(X,Z,'strum',{lo:67,hi:81,v:.95,ring:2,tag:'melody'});else if(B){lead(X,S,'rectenor',{lo:64,hi:79,v:.85,how:'mord',p:.3,full:1})}else if(C){lead(X,S,'violin',{lo:67,hi:84,v:.6,full:1});lead(X,S,'rectenor',{lo:62,hi:78,v:.85,full:1});counter(X,S,'recbass',{lo:55,hi:69,v:.7})}else{lead(X,S,'strum',{lo:67,hi:81,v:1.05,how:'mord',p:.4,ring:2,tag:'melody'});counter(X,S,'rectenor',{lo:62,hi:76,v:.6})}}continue}
  if(K==='galliard'){/* five steps and a leap over two bars */
   const two=[[[0,36,1],[1,41,.6],[2,41,.7]],[[0,36,.55],[1.5,41,.85],[2,41,.5]]];hands(X,S,'hand',C?two.map(x=>[...x,[0,54,.6],[2,54,.5]]):two,{v:I?.8:C?1.05:.85});
   strum(X,b,'strum2',[[0,1,1],[1,.6,1],[2,.75,-1]],{lo:50,n:4,v:.62});b.forEach(B=>{const m=bassOf(B,41);X.add('harpsi',B.b,1,m,.85);X.add('harpsi',B.b,1,m-(m>45?12:0),.6);if(I||!B)return;const v=voices(B.ch,B.key,3,57,74);for(const k of [1,2])v.forEach(x=>X.add('harpsi',B.b+k,.8,x,k===2?.5:.42))});
   if(I)continue;if(S.k!=='A')consort(b,C?.62:.48);b.forEach(B=>X.add('solocello',B.b,q-.3,bassOf(B,38),C?.7:.5));if(C)b.forEach(B=>{if(B.j%2===0)X.add('side',B.b,1,38,.5,{x:1});X.add('side',B.b+2,1,38,.35,{x:1})});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'recsop',{lo:74,hi:91,v:.95,how:'cut',full:1});else if(B){lead(X,S,'harpsi',{lo:69,hi:84,v:1,how:'mord',p:.4,full:1,tag:'melody'});lead(X,S,'recalto',{lo:69,hi:86,v:.7,as:'A',bars:i=>i%4>=2,full:1})}else if(C){lead(X,S,'recsop',{lo:77,hi:94,v:1,how:'cut',full:1});lead(X,S,'recalto',{lo:67,hi:84,v:.8,third:-2,full:1});lead(X,S,'violin',{lo:67,hi:84,v:.6,full:1})}else{lead(X,S,'recsop',{lo:74,hi:91,v:.95,how:'cut',full:1});lead(X,S,'recalto',{lo:67,hi:84,v:.7,third:-2,full:1})}}continue}
  /* the slow procession into the hall */
  hands(X,S,'hand',[[0,36,1],[2,41,.6],[3,41,.7]],{v:I?.7:C?1:.75});if(C)b.forEach(B=>{X.add('side',B.b,1,38,.45,{x:1});X.add('side',B.b+2,1,38,.3,{x:1});X.add('side',B.b+3,1,38,.38,{x:1})});
  if(I){pluck(b,'strum',.6,83);continue}consort(b,C?.72:.55,C||B);b.forEach(B=>X.add('solocello',B.b,q-.05,bassOf(B,38),C?.7:.45));if(S.k!=='A')pluck(b,'strum',C?.7:.55,83);if(C){pad(X,b,[['portative',0],['portative',1],['portative',2]],{lo:52,hi:72,v:.33});b.forEach(B=>voices(B.ch,B.key,4,48,72).forEach((m,k)=>X.add('harpsi',B.b+k*.04,2,m,.6)))}
  if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'recalto',{lo:69,hi:86,v:.9,how:'mord',p:.3,full:1});else if(B)lead(X,S,'violin',{lo:67,hi:84,v:.65,how:'mord',p:.25,full:1});else if(C){lead(X,S,'recsop',{lo:76,hi:93,v:.95,full:1});lead(X,S,'violin',{lo:64,hi:81,v:.6,full:1})}else{lead(X,S,'recsop',{lo:74,hi:91,v:.85,how:'mord',p:.3,full:1});lead(X,S,'recalto',{lo:67,hi:84,v:.65,third:-2,full:1})}}}
 starts(X,S=>{if(S.k==='C'&&K!=='lute')X.add('hand',S.b,2,54,.6,{x:1})}); /* no cymbals or kettledrums here */
 finish(X,K==='lute'?[['strum',[0,7,12,16,19],50,1.6,.75,.07],['solocello',[0],38,1,.4],['rectenor',[4],64,.9,.4]]:[['harpsi',[0,7,12,16,19,24],43,1.6,.8,.03],['strum',[0,7,12,16],50,1.6,.8,.03],['recbass',[0],60,1,.6],['rectenor',[7],67,1,.6],['recalto',[4],76,1,.6],['solocello',[0],38,1,.6],['hand',36,0,1,.9]]);big(X,[['hand',36,1],['side',38,.8],['hand',54,.7]])}

/* ---- Silent film (Dary, Dec 27: "gör genre stumfilm"): the pianist and the little band under the screen. Everything is acted: hurry, tumble, tiptoe, swoon. Old upright piano, violin, clarinet, trumpet, trombone, tuba, drums and noises.
   New music in the style of the cue books of the 1910s and 20s, never an existing piece ---- */
const RAG=[E8(.5,1,.5,.5,1,.5),E8(.5,.5,1,.5,.5,1),E8(1,.5,1,.5,1),E8(.5,1,.5,1,1)];
genre('silent','Silent film','',{band:silent,mode:'major',keys:[0,2,5,7,10],
 by:{chase:{q:4,bpm:[156,172],mode:'harmonic',maj:false,keys:[0,2,4,7,9],form:'build',end:'hit',A:['i i V7 V7 V7 V7 i i','i i iv iv i i V7 V7','i V7 i V7 i iv V7 i'],B:['bIII bIII bVII7 bVII7 bIII bIII V7 V7','bVI bVI bIII bIII iv i V7 V7'],C:['i i #ivdim7 #ivdim7 V7 V7 i V7','iv iv i i #ivdim7 #ivdim7 V7 V7'],a:[E8(.5,.5,.5,.5,1,1),E8(.5,.5,.5,.5,.5,.5,.5,.5),E8(1,.5,.5,.5,.5,1),E8(.5,.5,1,.5,.5,1)],b:[E8(1,1,1,1),E8(.5,.5,.5,.5,2)],cad:[E8(1,1,1),E8(.5,.5,1,1)],con:[[1,1,1,-1,-1],[-1,1,-1,2,1],[-1,-1,-1,1,3],[1,-1,1,-1,4]]},
  comic:{q:4,bpm:[112,126],form:'flat',end:'hit',swing:.05,A:['I I VI7 VI7 II7 V7 I V7','I I IV #ivdim7 I/5 VI7 II7 V7','I III7 vi I7 IV I/5 V7 I'],B:['IV IV I I II7 II7 V7 V7','vi III7 vi III7 II7 II7 V7 V7'],C:['I I7 IV #ivdim7 I/5 VI7 II7 V7','IV #ivdim7 I/5 VI7 II7 V7 I V7'],a:RAG,b:[E8(.5,1,1.5,1),E8(1,1,.5,.5,1)],cad:[E8(1,1,1),E8(.5,.5,1)],con:[[1,1,-2,1,2],[-1,2,-1,2,-1],[2,2,-1,-1,-1],[-1,-1,4,-1,-1]]},
  love:{q:3,bpm:[88,100],form:'arch',rub:2.4,rit:2,A:['Iadd9 I/3 ii7 V7','I VI7 ii7 V7','I iii7 vi ii7'],B:['vi III7 vi II7','IV iv6 I/5 VI7'],C:['IV #ivdim7 I/5 VI7 ii7 V7 I V7','I I7 IV iv6 I/5 VI7 II7 V7'],a:[[[0,2],[2,1]],[[0,1.5],[1.5,.5],[2,1]],[[0,3]],[[0,1],[1,1],[2,1]]],b:[[[0,3]],[[0,2],[2,.5],[2.5,.5]]],cad:[[[0,3]],[[0,2.5]]],con:[[5,-1,-1],[4,-1,1],[2,1,-1],[-1,7,-1],[1,1,-2]]},
  villain:{q:4,bpm:[92,104],mode:'harmonic',maj:false,keys:[0,2,4,7,9],form:'waves',end:'hit',A:['i i V7 i','i #ivdim7 V7 i','i bVI ii7b5 V7'],B:['iv iv i i','bVI bVI V7 V7'],C:['i #ivdim7 i #ivdim7 iv i V7 V7','iv #ivdim7 V7 i bVI iv V7 V7'],a:[E8(1,1,1,1),E8(.5,.5,1,.5,.5,1),E8(1,1,2)],b:[E8(2,2),E8(1,1,2)],cad:[E8(1,1,1),E8(1,2)],con:[[1,1,1],[-1,-1,2],[1,-1,-1],[2,-1,-1]]}}},[['chase','The chase'],['comic','Slapstick'],['love','The sweethearts'],['villain','The villain creeps in']]);
function silent(X){const r=X.R('band'),q=X.q,K=X.kind,gag=X.R('gags');use(X,'upright','violin','clarinet','trumpet','tuba','trombone','perc');
 /* left hand of the pianist: low note, chord, low note, chord */
 const stride=(b,v,o={})=>b.forEach(B=>{const m=bassOf(B,31),five=(()=>{let x=B.key+B.ch.t[2];while(x>m+7)x-=12;while(x<m-5)x+=12;return x})(),c=voices(B.ch,B.key,3,52,68);for(let k=0;k<q;k++){if(q===3?k>0:k%2)c.forEach(x=>X.add('upright',B.b+k,o.len||.42,x,v*.72));else{X.add('upright',B.b+k,.5,k?five:m,v);X.add('upright',B.b+k,.5,(k?five:m)-12<28?(k?five:m):(k?five:m)-12,v*.7)}}});
 const oct=(S,lo,v,o={})=>{lead(X,S,'upright',{lo,hi:lo+17,v,full:1,...o,tag:'right hand'});X.sing(S,lo,lo+17,o.as).forEach(n=>{if(!o.bars||o.bars(n.i))X.add('upright',n.b,n.d-.03,n.m+12,v*.75,{tag:'right hand'})})};
 const shake=(b,lo,v,every=1)=>b.forEach(B=>{if(B.j%every)return;const L=voices(B.ch,B.key,3,lo,lo+13),st=.125;for(let k=0;k<q/st;k++)X.add('upright',B.b+k*st,st*1.3,k%2?L[0]:L[1+(k%4?1:0)],v*(.55+.45*k*st/q))}); /* tremolo */
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='chase'){if(I){shake(b,43,.8);X.add('perc',S.b,1,38,.8,{x:1});continue}stride(b,C?.9:.78);b.forEach(B=>{for(let k=0;k<q;k++){X.add('perc',B.b+k,.3,76,k%2?.4:.55,{x:1});X.add('perc',B.b+k+.5,.3,77,.3,{x:1})}if(C||S.k==='A2')for(const k of [1,3])X.add('perc',B.b+k,.5,38,.45,{x:1});X.add('tubastac',B.b,.5,bassOf(B,31),.8);X.add('tubastac',B.b+2,.5,bassOf(B,31),.6)});
   if(t){if(S.k==='A'||S.k==='outro')oct(Z,69,.95);else if(B){lead(X,S,'clarinet',{lo:65,hi:82,v:.95,how:'cut',full:1});oct(S,72,.6,{as:'A',bars:i=>i%2===1})}else if(C){lead(X,S,'violin',{lo:74,hi:91,v:.95,full:1});oct(S,74,.85);lead(X,S,'trumpet',{lo:62,hi:79,v:.8,full:1});lead(X,S,'xylo',{lo:77,hi:94,v:.75,full:1})}else{oct(S,69,.85);lead(X,S,'xylo',{lo:77,hi:94,v:.8,full:1})}}
   b.forEach(B=>{if(B.last&&S.i<X.secs.length-1)run(X,'upright',B.b+q,near(B.key,86),12,{st:.125,v:.8});if(B.j%8===7&&gag()<.7)X.add('trombone',B.b+2,1.2,near(B.key+7,50),.7,{g:[-5,.35]})});continue}
  if(K==='comic'){if(I){oct({...S,k:'A'},69,.85);continue}stride(b,.74);b.forEach(B=>{X.add('tubastac',B.b,.6,bassOf(B,31),.75);X.add('tubastac',B.b+2,.6,bassOf(B,31),.55);if(S.k!=='A')for(const k of [1,3])X.add('perc',B.b+k,.3,76,.42,{x:1});if(C)for(const k of [1,3])X.add('perc',B.b+k,.5,38,.4,{x:1})});
   if(t){if(S.k==='A'||S.k==='outro')oct(Z,69,.95);else if(B){lead(X,S,'clarinet',{lo:64,hi:81,v:1,how:'slide',p:.4,full:1});tune(X,S,'bassoonstac',{lo:43,hi:60,v:.7,as:'A',bars:i=>i%4===3})}else if(C){oct(S,72,.85);lead(X,S,'trpmute',{lo:67,hi:84,v:.95,full:1});lead(X,S,'clarinet',{lo:72,hi:88,v:.75,how:'cut',full:1});lead(X,S,'violin',{lo:67,hi:84,v:.7,full:1})}else{lead(X,S,'violin',{lo:69,hi:86,v:.9,how:'slide',p:.35,full:1});oct(S,72,.6,{bars:i=>i%4>=2})}}
   b.forEach(B=>{if(B.j%4===3){const z=gag();if(z<.34){X.add('trombone',B.b+2,1.4,near(B.key+B.ch.t[0],48),.75,{g:[4,.5]})}else if(z<.55)X.add('perc',B.b+3,1,37,.7,{x:1});else if(z<.72)X.add('perc',B.b+2.5,1,56,.55,{x:1});else if(z<.82)X.add('perc',B.b+2,1,86,.4,{x:1})}});continue}
  if(K==='love'){if(I){b.forEach(B=>harpish(B,.55));continue}b.forEach(B=>{const m=bassOf(B,36),c=voices(B.ch,B.key,3,55,71);X.add('upright',B.b,q*.95,m,.62);c.forEach(x=>{X.add('upright',B.b+1,.9,x,.4);X.add('upright',B.b+2,.8,x,.34)});X.add('cello',B.b,q-.05,bassOf(B,36),C?.55:.36)});if(C)shake(b,62,.4);
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'violin',{lo:67,hi:84,v:1,how:'slide',p:.6,full:1});else if(B){oct(S,69,.8);lead(X,S,'clarinet',{lo:60,hi:76,v:.6,as:'A',full:1,bars:i=>i%4>=2})}else if(C){lead(X,S,'violin',{lo:74,hi:91,v:1.05,how:'slide',p:.5,full:1});oct(S,70,.7);lead(X,S,'solocello',{lo:53,hi:70,v:.85,full:1})}else{lead(X,S,'violin',{lo:69,hi:86,v:1,how:'slide',p:.6,full:1});counter(X,S,'clarinet',{lo:58,hi:74,v:.65})}}continue}
  /* cape and moustache: tiptoe in the bass, a shudder, a chord that jumps out of the dark */
  if(I){shake(b,38,.7);X.add('perc',S.b,5,24,.4,{x:1});continue}
  const T=B?{...S,k:'A2'}:Z;b.forEach(B=>{const m=bassOf(B,31),st=[0,3,5,6].map(x=>m+x);if(!C)[0,1,2,3].forEach(k=>{X.add('cbpizz',B.b+k,.4,B.ch.t[0]===0?m+[0,3,7,3][k]:k%2?near(B.key+B.ch.t[1],m+4):m,.75);X.add('upright',B.b+k,.3,(B.ch.t[0]===0?m+[0,3,7,3][k]:k%2?near(B.key+B.ch.t[1],m+4):m)+12,.55)});if(B.j%4===3&&!C){voices(B.ch,B.key,4,48,70).forEach(x=>X.add('upright',B.b+2,.35,x,1));X.add('perc',B.b+2,.5,38,.5,{x:1})}else if(B.j%2)X.add('perc',B.b+3.5,.3,76,.35,{x:1})});
  if(B||C)shake(b,C?43:50,C?.75:.45);if(C){pad(X,b,[['violas',1],['cellos',0]],{n:3,lo:43,hi:62,v:.6});b.forEach(B=>{X.add('tuba',B.b,q-.2,bassOf(B,31),.75);if(B.j%2===0)X.add('perc',B.b,3,36,.6,{x:1})})}
  if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'bassoon',{lo:45,hi:62,v:1,full:1});else if(B){lead(X,S,'clarinet',{lo:53,hi:69,v:.95,how:'slide',p:.5,full:1})}else if(C){lead(X,S,'trombone',{lo:50,hi:67,v:.95,how:'slide',p:.4,full:1});lead(X,S,'violin',{lo:69,hi:86,v:.85,full:1})}else{lead(X,S,'bassoon',{lo:45,hi:62,v:.95,full:1});tune(X,S,'vlnpizz',{lo:67,hi:84,v:.7,full:1})}}}
 function harpish(B,v){const s=new Set(B.ch.t),L=[bassOf(B,36)];while(L.length<9)L.push(stepBy(L.at(-1),1,s,B.key));L.forEach((m,k)=>X.add('upright',B.b+k*q/9,q-k*q/9+.4,m,v*(.8+.05*k)))}
 if(K==='love')starts(X,()=>{});else rises(X);
 finish(X,K==='love'?[['upright',[0,7,12,16,19,24],36,1.4,.6,.09],['violin',[7],79,1,.7],['cello',[0],43,1,.45]]:K==='villain'?[['upright',[0,3,7,12,15],36,.5,1,0],['cbpizz',[0],31,1,1],['bassoon',[0],43,.4,.9],['perc',38,0,1,.6]]:[['upright',[0,K==='chase'?3:4,7,12],48,.6,1,0],['upright',[0],36,.6,1],['tubastac',[0],36,1,1],['trumpet',[0],72,.4,.8],['clarinet',[7],76,.4,.7],['perc',38,0,1,.7],['perc',49,0,1,.5]]);big(X,[['perc',49,.8],['perc',38,.9],['perc',36,.8]])}

/* ---- Egypt (Dary, Dec 27: "lägg till etno egypt och rome"). How ancient Egypt sounded nobody knows; its pictures show harps, lyres, flutes, frame drums, rattles and clapping hands, so those play. Cairo is the big string orchestra
   of the film songs of the 1950s and 60s: violins sliding as one, accordion and qanun that answer, darbuka and riq. New tunes only. No free recording of a sistrum or arghul: tambourine jingles and sleigh bells rattle, a reed flute plays ---- */
genre('egypt','Egypt','w',{band:egypt,maj:false,keys:[2,4,7,9],rest:[0,7],home:'I5',lean:'bVII5',
 by:{temple:{q:4,mode:'phrygian',bpm:[62,70],form:'arch',rub:1.4,rit:1.6,A:['I5 I5 bVII5 I5','I5 IV5 I5 I5'],B:['IV5 I5 bVII5 I5','bIII5 IV5 bVII5 I5'],C:['I5 bIII5 bVII5 I5 IV5 bIII5 bVII5 I5','IV5 IV5 I5 I5 bIII5 IV5 bVII5 bVII5'],lean:'bVII5',a:[E8(1.5,.5,2),E8(1,.5,.5,2),E8(1,1,2),E8(2,.5,.5,1)],b:[E8(2,2),E8(3,1)],cad:[E8(4),E8(3)],con:[[1,-1,-1],[2,-1,-1],[-1,1,1],[3,-1,-1]]},
  pharaoh:{q:4,mode:'hijaz',bpm:[80,90],form:'build',end:'hit',rit:1,A:['I5 I5 bII5 I5','I5 bII5 bVII5 I5'],B:['iv I5 bII5 I5','bVI bII5 bVII5 I5'],C:['I5 bII5 I5 bVII5 iv bVI bII5 bVII5','iv iv I5 I5 bVI bII5 bVII5 bVII5'],lean:'bII5',a:[E8(1.5,.5,2),E8(2,.5,.5,1),E8(1,1,1.5,.5),E8(3,.5,.5)],b:[E8(2,2),E8(3,1)],cad:[E8(4),E8(1,3)],con:[[1,1,-1],[4,-1,-1],[-1,1,-1],[1,-1,3]]},
  cairo:{q:4,mode:'harmonic',bpm:[94,106],form:'build',end:'hit',rit:.6,home:'i',lean:'V',rest:[0,2,7],A:['i i iv V','i iv bVII bIII','i i V i'],B:['iv iv i i','bVI iv V V'],C:['iv bVII bIII bVI iv V i V','i i iv iv bVI bVI V V'],a:[E8(1.5,.5,.5,.5,1),E8(.5,.5,.5,.5,1,1),E8(1,.5,.5,2),E8(.5,1,.5,1,1)],b:[E8(2,2),E8(1,1,2)],cad:[E8(1,1,1),E8(3)],con:[[1,1,-1,-1],[-1,1,-1,-1,1],[4,-1,-1,-1],[-1,-1,1,-1]]}}},[['temple','Temple by the Nile'],['pharaoh','The pharaohs'],['cairo','Cairo at night (1960s film)']]);
function egypt(X){const q=X.q,K=X.kind;
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='temple'){const L=[0,7,12,14,12,7,12,7];b.forEach(B=>{const f=near(B.key+B.ch.t[0],43);L.forEach((k,i)=>X.add('folkharp',B.b+i*.5,2.4,f+(k===14?12+(B.ch.t[0]===0?3:7):k),(i?.45:.7)*(C?1:.85)));X.add('hand',B.b,4,36,.7,{x:1});if(!I){X.add('hand',B.b+2,2,41,.45,{x:1});X.add('hand',B.b+3,1,41,.35,{x:1})}
     if(B.j%2===1)for(let k=0;k<4;k++)X.add('hand',B.b+2+k*.5,.5,55,.4+.08*k,{x:1});if(B.j%4===0)X.add('hand',B.b,3,80,.45,{x:1});if(C||B&&S.k==='A2')for(const k of [1,3])X.add('palma',B.b+k,1,39,.42,{x:1})});
   drone(X,b,'cellos',[0,7],{at:43,v:C?.5:.3,every:2});if(I)continue;if(C)drone(X,b,'violas',[0,7],{at:55,v:.4,every:2});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'ney',{lo:66,hi:79,v:.95,how:'slide',p:.6,full:1});else if(B){lead(X,S,'lyre',{lo:62,hi:79,v:1.05,how:'grace',ring:2});lead(X,S,'folkharp',{lo:62,hi:79,v:.95,ring:2,tag:'melody'})}else if(C){lead(X,S,'ney',{lo:66,hi:79,v:1,how:'slide',p:.4,full:1});lead(X,S,'lyre',{lo:62,hi:79,v:.9,ring:2});lead(X,S,'solocello',{lo:50,hi:64,v:.55,how:'slide',p:.4,full:1})}else{lead(X,S,'lyre',{lo:62,hi:79,v:1,how:'grace',ring:2,bars:i=>i%4<2});lead(X,S,'ney',{lo:66,hi:79,v:.95,how:'slide',p:.5,full:1,bars:i=>i%4>=2})}}continue}
  if(K==='pharaoh'){/* stone and sand, seen from far above */
   const P=[[0,36,1],[1.5,36,.55],[2,36,.8],[3,41,.6],[3.5,41,.5]];hands(X,S,'hand',C?[...P,[1,54,.6],[3,54,.7]]:P,{v:I?.7:C?1.1:.85});b.forEach(B=>{if(B.j%2===0||C)X.add('perc',B.b,4,36,I?.4:C?.75:.5,{x:1});if(C)X.add('timp',B.b,1.5,timpOf(B),.6)});
   bass(X,b,'basses','hold',{v:C?.9:.65});b.forEach(B=>[0,7].forEach(k=>X.add('cellos',B.b,q-.03,near(B.key+B.ch.t[0],41)+k,C?.6:.42)));if(I){if(t)b.forEach(B=>{if(B.j%2)X.add('horn',B.b,q-.3,near(B.key+B.ch.t[0],55),.55)});continue}
   ost(X,b,'vcspic',[0,0,1,0,0,2,1,0],{st:.5,lo:43,v:C?.7:.5,acc:[0,3]});if(S.k!=='A')pad(X,b,[['trombone',0],['horn',1]],{n:3,lo:43,hi:62,v:C?.75:.45});
   if(t){if(S.k==='A'||S.k==='outro')for(const [i,l] of [['violas',57],['cello',45]])lead(X,Z,i,{lo:l,hi:l+16,v:.95,how:'slide',p:.35,full:1});else if(B){lead(X,S,'ney',{lo:66,hi:79,v:1,how:'slide',p:.6,full:1});lead(X,S,'qanun',{lo:62,hi:79,v:.6,as:'A',trem:.125,tremFrom:1,bars:i=>i%2===1})}else if(C){for(const [i,l] of [['violins',69],['violins2',57]])lead(X,S,i,{lo:l,hi:l+17,v:1,how:'slide',p:.3,full:1});lead(X,S,'trumpet',{lo:62,hi:79,v:.7,full:1})}else for(const [i,l] of [['violins2',62],['violas',50]])lead(X,S,i,{lo:l,hi:l+17,v:.9,how:'slide',p:.35,full:1})}continue}
  /* Cairo: maqsum on darbuka and riq, the whole string section on one line */
  const M=[[0,36,1],[.5,62,.75],[1.5,62,.7],[2,36,.8],[3,62,.8],[1,42,.3],[2.5,42,.3],[3.5,42,.35],[3.75,42,.25]],R=[[0,54,.55],[.5,55,.35],[1,55,.35],[1.5,54,.45],[2,54,.55],[2.5,55,.35],[3,54,.5],[3.5,55,.35]];hands(X,S,'hand',M,{v:I?.8:C?1:.88});if(!I)hands(X,S,'hand',R,{v:C?.85:.65});
  b.forEach(B=>{const m=bassOf(B,31),f=near(B.key+B.ch.t[2],m+3);[[0,m,1,1.3],[1.5,m,.6,.4],[2,f,.85,.9],[3,m,.75,.9]].forEach(([k,x,v,d])=>{X.add('cbpizz',B.b+k,d,x,v*.9);X.add('oud',B.b+k,1.5,near(x,43),v*.7)})});if(I){if(t)lead(X,{...S,k:'A'},'qanun',{lo:62,hi:79,v:.9,how:'grace',trem:.125,tremFrom:1});continue}
  pad(X,b,[['violas',0],['cellos',0]],{n:3,lo:50,hi:67,v:C?.55:.36});const sec=(Z,v,bars)=>{for(const [i,l] of [['violins',67],['violins2',55]])lead(X,Z,i,{lo:l,hi:l+17,v,how:'slide',p:.45,full:1,bars})};
  if(t){if(S.k==='A'||S.k==='outro'){sec(Z,.95,i=>i%4!==3);lead(X,Z,'accordion',{lo:62,hi:79,v:.8,how:'cut',bars:i=>i%4===3})}else if(B){lead(X,S,'accordion',{lo:62,hi:79,v:.95,how:'cut',full:1});b.forEach(B=>{if(B.j%2)run(X,'violins2',B.b+q,near(B.key+B.ch.t[0],76),4,{st:.25,v:.75})})}else if(C){sec(S,1.05);lead(X,S,'cello',{lo:45,hi:62,v:.5,how:'slide',p:.4,full:1});lead(X,S,'qanun',{lo:67,hi:84,v:.75,trem:.125,tremFrom:1})}else{sec(S,.95,i=>i%4<2);lead(X,S,'ney',{lo:66,hi:79,v:1,how:'slide',p:.4,bars:i=>i%4>=2});lead(X,S,'qanun',{lo:62,hi:79,v:.6,how:'grace',trem:.125,tremFrom:1})}}}
 if(K==='pharaoh')rises(X);else starts(X,S=>{if(S.k==='C')X.add('hand',S.b,2,54,.7,{x:1})});
 finish(X,K==='temple'?[['folkharp',[0,7,12,19,24],43,1.6,.7,.08],['ney',[7],72,.9,.6],['cellos',[0,7],43,1,.4,0],['hand',36,0,1,.6],['hand',80,0,1,.4]]:K==='pharaoh'?[['violins',[0],74,1,.9],['violas',[0,7],55,1,.8,0],['trombone',[0],45,1,.8],['horn',[7],57,1,.8],['basses',[0],33,1,.9],['timp',[0],45,1,.9],['perc',36,0,1,1],['hand',36,0,1,1]]:[['violins',[0],74,.7,1],['violins2',[0],62,.7,.9],['oud',[0,7],43,1.6,.9,.03],['qanun',[0,7,12],62,1.6,.9,.03],['cbpizz',[0],33,1,1],['accordion',[0,3,7],62,.7,.6,0],['hand',36,0,1,1],['hand',62,0,1,.9]]);big(X,[['hand',36,1],['perc',36,1],['hand',54,.8]])}

/* ---- Ancient Rome (the same message; Italy already has its own place). Nobody knows the tunes. Curved horns and straight trumpets call in the few notes a valveless horn has, the arena had a water organ, the villa a lyre and double pipes.
   French horn, trombone and trumpet stand in for cornu and tuba, the Renaissance organ for the hydraulis, oboe and clarinet for the tibia. No snare drum: Rome had none ---- */
genre('rome','Rome (ancient)','w',{band:rome,maj:true,mode:'mixolydian',keys:[0,2,5,7,10],rest:[0,4,7],home:'I5',lean:'V5',
 by:{arena:{q:4,bpm:[88,98],form:'build',end:'hit',rit:1,A:['I5 I5 V5 I5','I5 bVII5 I5 V5'],B:['IV5 I5 bVII5 I5','bVII5 bVII5 IV5 V5'],C:['I5 bVII5 IV5 I5 I5 bVII5 V5 V5','IV5 I5 bVII5 V5 IV5 I5 bVII5 V5'],a:[E8(1.5,.5,1,1),E8(1,.5,.5,2),E8(2,1.5,.5),E8(.5,.5,1,2)],b:[E8(2,2),E8(1,1,2)],cad:[E8(4),E8(1,3)],con:[[2,2,-1],[4,-2,-1],[-2,2,3],[2,-2,4]]},
  legion:{q:4,mode:'dorian',maj:false,rest:[0,3,7],bpm:[104,114],form:'build',end:'hit',rit:.6,A:['I5 I5 bVII5 I5','I5 bVII5 IV5 I5'],B:['bIII5 bVII5 I5 I5','IV5 I5 bVII5 I5'],C:['I5 bIII5 bVII5 I5 IV5 bIII5 bVII5 bVII5','bIII5 bVII5 I5 I5 IV5 bIII5 bVII5 bVII5'],lean:'bVII5',a:[E8(1,1,1,1),E8(1.5,.5,1,1),E8(1,.5,.5,2),E8(2,1,1)],b:[E8(2,2),E8(1,1,2)],cad:[E8(3),E8(1,1,2)],con:[[1,1,-1],[2,-1,-1],[4,-1,-1],[-1,-1,2]]},
  villa:{q:3,bpm:[84,96],form:'low',rub:1.4,rit:1.4,A:['I5 I5 bVII5 I5','I5 IV5 I5 V5'],B:['IV5 I5 bVII5 I5','V5 I5 IV5 V5'],C:['IV5 I5 bVII5 I5 IV5 I5 V5 V5','I5 bVII5 IV5 I5 IV5 I5 V5 V5'],a:[E8(1,1,1),E8(1.5,.5,1),E8(2,1),E8(1,.5,.5,1)],b:[E8(2,1),E8(3)],cad:[E8(3)],con:[[1,1,-1],[2,-1,-1],[-1,-1,1],[4,-1,-1]]}}},[['arena','The arena'],['legion','The legion marches'],['villa','The villa']]);
function rome(X){const q=X.q,K=X.kind;
 /* a call: only the notes a horn without valves can play, two players a fifth apart */
 const call=(B,at,v,hi)=>{const k=near(B.key,hi?60:55);[[0,0,.7],[.75,0,.2],[1,7,.9],[2,12,1.7]].forEach(([t,m,d])=>{X.add(hi?'trumpet':'horn',B.b+at+t,d,k+m,v);X.add('trombone',B.b+at+t,d,(hi?k-12:k-12)+m,v*.8)})};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='villa'){/* a garden, water, somebody plays for the guests */
   b.forEach(B=>{const f=near(B.key+B.ch.t[0],48);[[0,0,.9],[.5,7,.5],[1,12,.65],[1.5,7,.45],[2,B.ch.t[0]===0?16:12,.6],[2.5,7,.4]].forEach(([k,m,v])=>X.add('folkharp',B.b+k,2,f+m,v*(C?.75:.6)));if(!I){X.add('hand',B.b,2,41,.55,{x:1});X.add('hand',B.b+2,1,42,.3,{x:1});if(B.j%2===0)X.add('hand',B.b+1,2,80,.32,{x:1})}});if(I)continue;drone(X,b,'violas',[0,7],{at:50,v:C?.4:.25,every:2});
   if(t){if(S.k==='A'||S.k==='outro'){lead(X,Z,'lyre',{lo:65,hi:82,v:1.05,how:'grace',p:.35,ring:1.5});lead(X,Z,'folkharp',{lo:65,hi:82,v:.9,ring:1.5,tag:'melody'})}else if(B){lead(X,S,'oboe',{lo:62,hi:79,v:.75,how:'cut',full:1});drone(X,b,'clarinet',[0],{at:55,v:.4,every:1})}else if(C){lead(X,S,'oboe',{lo:65,hi:82,v:.8,how:'cut',full:1});lead(X,S,'clarinet',{lo:58,hi:75,v:.75,third:-2,full:1});lead(X,S,'lyre',{lo:65,hi:82,v:.9,ring:1.5})}else{lead(X,S,'lyre',{lo:65,hi:82,v:1,how:'grace',p:.35,ring:1.5});lead(X,S,'folkharp',{lo:65,hi:82,v:.85,ring:1.5,tag:'melody'});lead(X,S,'flute',{lo:67,hi:84,v:.6,as:'B',full:1,bars:i=>i%4>=2})}}continue}
  const L=K==='legion';
  if(L){/* left, right: ten thousand sandals */hands(X,S,'hand',C?[[0,36,1],[1,37,.6],[2,36,.85],[3,37,.6],[3.5,41,.5]]:[[0,36,1],[1,37,.5],[2,36,.8],[3,37,.55]],{v:I?.7:C?1.1:.9});b.forEach(B=>{for(const k of [0,2])X.add('palma',B.b+k,1,36,I?.4:.6,{x:1});X.add('perc',B.b,3,36,I?.35:C?.75:.5,{x:1});if(C)X.add('perc',B.b+2,3,36,.5,{x:1})})}
  else{hands(X,S,'hand',[[0,36,1],[.5,41,.45],[1,41,.6],[2,36,.85],[2.5,41,.45],[3,41,.65],[3.5,41,.5]],{v:I?.75:C?1.1:.85});b.forEach(B=>{if(B.j%2===0||C)X.add('perc',B.b,4,36,C?.8:.55,{x:1});if(C)X.add('timp',B.b,1.5,timpOf(B),.65)})}
  if(I){drone(X,b,'cellos',[0,7],{at:43,v:.4,every:2});if(t)b.forEach(B=>{if(B.j%2===(S.n>1?1:0))call(B,0,.75,!L&&S.n>2&&B.j>2)});continue}
  bass(X,b,'basses',L?'two':'hold',{v:C?.9:.65});if(L)b.forEach(B=>{const f=near(B.key+B.ch.t[0],43);for(const k of [0,1,2,3])X.add('vcspic',B.b+k,.5,f+(k%2?7:0),C?.8:.6)});else if(S.k==='A2')pad(X,b,[['portative',0],['portative',1]],{lo:48,hi:69,v:.5});
  if(C||S.k==='A2')drone(X,b,'cellos',[0,7],{at:43,v:C?.6:.4,every:2});
  if(t){if(S.k==='A'||S.k==='outro'){lead(X,Z,L?'trombone':'horn',{lo:L?48:55,hi:L?64:72,v:.95,full:1});if(!L)lead(X,Z,'trombone',{lo:43,hi:60,v:.7,full:1})}
   else if(B){if(L){lead(X,S,'oboe',{lo:62,hi:79,v:.95,how:'cut',full:1});drone(X,b,'clarinet',[0],{at:55,v:.55,every:1})}else{lead(X,S,'portative',{lo:67,hi:84,v:1,full:1,tag:'melody'});lead(X,S,'portative',{lo:55,hi:72,v:.8,full:1,tag:'melody, low'});b.forEach(B=>{if(B.j%4===3)call(B,0,.65,1)})}}
   else if(C){lead(X,S,'trumpet',{lo:62,hi:79,v:1,full:1});lead(X,S,'trumpet2',{lo:60,hi:77,v:.7,third:-2,full:1});lead(X,S,'horn',{lo:50,hi:67,v:.95,full:1});tune(X,S,'violins',{lo:69,hi:86,v:.6,full:1});if(!L)lead(X,S,'portative',{lo:62,hi:79,v:.45,full:1,tag:'melody'})}
   else{lead(X,S,'horn',{lo:53,hi:70,v:.95,full:1});lead(X,S,'trombone',{lo:43,hi:60,v:.75,full:1});if(L)lead(X,S,'violas',{lo:55,hi:72,v:.7,full:1})}}
  if(C&&t&&S.i)hitp(X,49,S.b,.5)}
 if(K==='villa')starts(X,()=>{});else rises(X);
 finish(X,K==='villa'?[['folkharp',[0,7,12,16,19],48,1.6,.7,.08],['lyre',[12],72,1,.6],['violas',[0,7],50,1,.35,0],['hand',80,0,1,.35]]:[['trumpet',[0],72,1,1],['trumpet2',[4-(K==='legion'?1:0)],67,1,.8],['horn',[7],60,1,.95],['trombone',[0],48,1,.95],['basses',[0],33,1,.95],['cellos',[0,7],43,1,.8,0],['violins',[0],74,1,.85],['timp',[0],45,1,1],['perc',36,0,1,1],['hand',36,0,1,1]]);big(X,[['perc',36,1],['hand',36,1],['perc',49,.7]])}

/* ---- France (Dary, Dec 27: "etno ska frankrike också med"): the bal musette waltz with an accordion whose two reeds beat against each other (the same recording twice, one 13 cents up), string swing of 1930s Paris, a quiet waltz up on Montmartre ---- */
genre('france','France','w',{band:france,keys:[0,2,5,7,9],
 by:{musette:{q:3,mode:'harmonic',maj:false,bpm:[156,170],form:'build',end:'hit',rit:.5,A:['i i V7 V7 V7 V7 i i','i i iv iv V7 V7 i i','i VI7 iv iv V7 V7 i V7'],B:['bIII bIII bVII7 bVII7 bIII bIII V7 V7','iv iv i i II7 II7 V7 V7'],C:['iv iv i i V7 V7 i i','bVI bVI bIII bIII iv iv V7 V7'],a:[E8(.5,.5,.5,.5,.5,.5),E8(1,.5,.5,1),E8(.5,.5,1,1),E8(1,1,1)],b:[E8(2,1),E8(3)],cad:[E8(3),E8(1,1)],con:[[1,1,1,-1,-1],[-1,-1,2,-1,-1],[-1,1,-1,3,-1],[4,-1,-1,-1,1]]},
  swing:{q:4,mode:'major',bpm:[168,188],form:'flat',end:'hit',swing:.13,A:['I6 I6 VI7 VI7 II7 V7 I6 V7','I6 VI7 II7 V7 I6 VI7 II7 V7','i6 i6 V7 V7 V7 V7 i6 i6'],B:['III7 III7 VI7 VI7 II7 II7 V7 V7','IV iv6 I6 VI7 II7 II7 V7 V7'],C:['I6 I6 VI7 VI7 II7 V7 I6 V7','IV #ivdim7 I/5 VI7 II7 V7 I6 V7'],home:'I6',a:[E8(.5,.5,1,.5,1.5),E8(1,.5,.5,.5,.5,1),E8(.5,.5,.5,.5,.5,.5,1),E8(1.5,.5,.5,1.5)],b:[E8(2,1,1),E8(1.5,2.5)],cad:[E8(1,2),E8(.5,2.5)],con:[[1,1,2,-1,-1],[-1,-1,1,2,-1],[4,-1,-1,-1,1],[2,2,-1,-1,-2]]},
  montmartre:{q:3,mode:'minor',maj:false,bpm:[96,108],form:'arch',rub:1.8,rit:1.8,A:['i bVI bIII bVII','i v bVI bIII','i i bVI V'],B:['iv bVII bIII bVI','bVI bIII iv V'],C:['i bVI bIII bVII iv i bVI V','iv bVII bIII bVI iv i V V'],home:'i',lean:'V',a:[E8(1,1,1),E8(1.5,.5,1),E8(.5,.5,1,1),E8(2,1)],b:[E8(3),E8(2,1)],cad:[E8(3)],con:[[1,1,-1],[4,-1,-1],[-1,-1,1],[2,-1,-1]]}}},[['musette','Musette waltz, Paris dance hall'],['swing','String swing, 1930s Paris'],['montmartre','Montmartre, quiet waltz']]);
function france(X){const q=X.q,K=X.kind,r=X.R('band');
 /* two reeds a little apart */
 const musette=(S,o)=>{lead(X,S,'accordion',{...o,tag:'melody'});X.sing(S,o.lo,o.hi,o.as).forEach(n=>{if(!o.bars||o.bars(n.i))X.add('accordion',n.b,n.d-.03,n.m,(o.v||.9)*.8,{c:13,tag:'second reed'})})};
 const oom=(b,v,C)=>b.forEach(B=>{const m=bassOf(B,31),f=near(B.key+B.ch.t[2],m+4),c=voices(B.ch,B.key,3,53,69);X.add('cbpizz',B.b,1,B.j%2?f:m,v);for(const k of [1,2]){c.forEach((x,i)=>{X.add('agtr',B.b+k+i*.015,.45,x,v*(k===1?.7:.6));if(C)X.add('accordion',B.b+k,.35,x,.34,{tag:'left hand'})})}});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='musette'){oom(b,C?.95:.82,C);if(I){b.forEach(B=>voices(B.ch,B.key,3,60,76).forEach((m,k)=>{X.add('accordion',B.b,q-.05,m,.5,{tag:'first reed'});if(k===2)X.add('accordion',B.b,q-.05,m,.4,{c:13,tag:'second reed'})}));continue}
   b.forEach(B=>{for(const k of [1,2])X.add('brush',B.b+k,.5,k===1?38:42,C?.45:.3,{x:1});if(C)X.add('brush',B.b,.5,42,.3,{x:1})});
   if(t){if(S.k==='A'||S.k==='outro')musette(Z,{lo:67,hi:84,v:.95,how:'mord',p:.3,full:1});else if(B){lead(X,S,'violin',{lo:67,hi:84,v:.95,how:'slide',p:.4,full:1});musette(S,{lo:62,hi:78,v:.6,as:'A',full:1,bars:i=>i%4===3})}else if(C){musette(S,{lo:72,hi:82,v:1,full:1});lead(X,S,'violin',{lo:67,hi:84,v:.8,third:-2,full:1})}else{musette(S,{lo:67,hi:84,v:.95,how:'cut',full:1});counter(X,S,'clarinet',{lo:58,hi:74,v:.6})}}continue}
  if(K==='swing'){/* two guitars keep the pump going, short on 2 and 4 */
   b.forEach(B=>{const c=voices(B.ch,B.key,4,45,64);for(let k=0;k<4;k++)for(const [i,v] of [['agtr',1],...(C||S.k==='A2'?[['nylon2',.7]]:[])])c.forEach((x,n)=>X.add(i,B.b+k+n*.02,k%2?.22:.6,x,v*(k%2?.85:.6)*(C?.95:.82)))});bass(X,b,'cbpizz',C||B?'walk':'two',{lo:28,v:.95});
   if(I){if(t)b.forEach(B=>{if(B.last)run(X,'violin',B.b+q,near(B.key+7,79),6,{st:.33,v:.8})});continue}
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'violin',{lo:67,hi:84,v:.95,how:'slide',p:.5,full:1});else if(B)lead(X,S,'nylon',{lo:64,hi:81,v:1.1,how:'grace',p:.45,full:1,trem:.25,tremFrom:2});else if(C){lead(X,S,'violin',{lo:72,hi:89,v:1,how:'slide',p:.4,full:1});lead(X,S,'clarinet',{lo:62,hi:79,v:.8,third:-2,full:1})}else{lead(X,S,'clarinet',{lo:62,hi:79,v:.95,how:'slide',p:.4,full:1,bars:i=>i%4<2});lead(X,S,'violin',{lo:67,hi:84,v:.9,how:'slide',p:.4,full:1,bars:i=>i%4>=2})}}continue}
  /* steps, street lamps, rain: a piano that goes round, an accordion far off */
  flow(X,b,'piano',{lo:36,mid:55,v:C?.62:.5});if(I)continue;if(S.k!=='A')pad(X,b,[['violas',0],['violins2',1]],{n:3,lo:52,hi:70,v:C?.5:.32});if(C)b.forEach(B=>X.add('cbpizz',B.b,2,bassOf(B,28),.7));
  if(t){if(S.k==='A')lead(X,S,'piano',{lo:72,hi:88,v:.9,full:1,tag:'melody'});else if(S.k==='outro'){lead(X,Z,'piano',{lo:72,hi:88,v:.75,full:1,tag:'melody'});lead(X,Z,'glock',{lo:84,hi:98,v:.35,bars:i=>i%2===0})}else if(B)lead(X,S,'accordion',{lo:60,hi:77,v:.9,how:'mord',p:.25,full:1,tag:'melody'});else if(C){musette(S,{lo:65,hi:82,v:.95,full:1});lead(X,S,'violin',{lo:69,hi:86,v:.75,full:1});lead(X,S,'glock',{lo:84,hi:98,v:.4,bars:i=>i%2===0})}else{lead(X,S,'piano',{lo:72,hi:88,v:.85,full:1,tag:'melody'});lead(X,S,'accordion',{lo:60,hi:77,v:.65,third:-2,full:1,tag:'melody'})}}}
 starts(X,()=>{});
 finish(X,K==='musette'?[['accordion',[0,3,7,12],60,.8,.8,0],['cbpizz',[0],33,1,1],['agtr',[0,7,12,15],43,.8,.9,.02],['violin',[7],79,.8,.8],['brush',38,0,1,.6]]:K==='swing'?[['agtr',[0,7,12,16,21],43,.8,1,.02],['nylon2',[0,4,9],55,.8,.8,.02],['cbpizz',[0],33,1,1],['violin',[9],76,.8,.85]]:[['piano',[0,7,12,15,19,24],36,1.5,.55,.1],['accordion',[0,3],60,1,.45,0],['glock',[24],72,1,.35]]);big(X,[['brush',38,1],['palma',36,.8]])}

/* ---- Sámi (Dary, Dec 27): written after what is told about the yoik: mostly five notes without half steps, wide leaps, shifted accents, no beginning and no end but a circle, and a drum.
   The yoik itself is sung and belongs to the one it is about. There is no recorded yoiker here and nothing imitates one: a low clarinet stands in for the fadno (a small reed pipe) and a cello for the singing line. New tunes only.
   Dary the same day: "lägg till jojk". The mood `yoik` is sung by a real man, a trained singer on open vowels (joik in src/filmorch.js), with a frame drum. He is no yoiker, there are no words, and the tune is new and nobody's own ---- */
genre('sami','Sápmi (Sámi)','w',{band:sami,mode:'penta',keys:[0,2,4,5,7],rest:[0,2,4,7,9],maj:true,home:'I5',lean:'V5',
 by:{circle:{q:5,bpm:[132,146],form:'build',rit:.8,A:['I5 I5 I5 I5','I5 I5 V5 I5'],B:['V5 I5 V5 I5','vi vi V5 I5'],C:['I5 I5 V5 V5 vi vi V5 I5','I5 V5 I5 vi I5 V5 V5 I5'],a:[E8(1,.5,.5,1,2),E8(.5,1,.5,1,1,1),E8(1.5,.5,1,.5,.5,1),E8(1,1,.5,1.5,1)],b:[E8(2,1,2),E8(1,2,2),E8(1.5,1.5,2)],cad:[E8(1,1,3),E8(1.5,.5,2)],con:[[2,-1,-2,2,-1],[3,-2,1,-1,-1],[-2,2,1,-2,1],[2,1,-3,1,0]]},
  plateau:{q:4,bpm:[54,62],mode:'mpenta',maj:false,rest:[0,3,5,7,10],home:'I5',lean:'bVII5',form:'arch',rub:1.8,rit:1.6,A:['I5 I5 bVII5 I5','I5 bIII5 bVII5 I5'],B:['bIII5 bVII5 I5 I5','IV5 I5 bVII5 I5'],C:['bIII5 bVII5 I5 I5 IV5 bIII5 bVII5 bVII5','I5 bIII5 bVII5 IV5 I5 bIII5 bVII5 bVII5'],a:[E8(1.5,.5,2),E8(.5,.5,3),E8(1,1,2)],b:[E8(4),E8(2,2)],cad:[E8(4),E8(3)],con:[[2,-1,-1],[3,-2,1],[-1,2,-1],[-2,1,1]]},
  herd:{q:4,bpm:[116,126],mode:'mpenta',maj:false,rest:[0,3,5,7,10],home:'I5',lean:'bVII5',form:'build',end:'hit',rit:.5,A:['I5 I5 I5 bVII5','I5 I5 bIII5 I5'],B:['bIII5 bVII5 I5 I5','IV5 IV5 bVII5 I5'],C:['I5 bIII5 bVII5 I5 IV5 bIII5 bVII5 bVII5','bIII5 bVII5 I5 I5 IV5 I5 bVII5 bVII5'],a:[E8(1,.5,1,.5,1),E8(.5,.5,.5,1,1.5),E8(1.5,.5,.5,1.5),E8(.5,1,.5,1,1)],b:[E8(2,2),E8(1.5,1.5,1)],cad:[E8(1,3),E8(1.5,2.5)],con:[[2,-1,-1,1],[3,-2,1,-1],[-1,2,1,-2],[2,-3,1,1]]},
  yoik:{q:4,bpm:[104,116],form:'build',rit:.6,A:['I5 I5 I5 I5','I5 I5 V5 I5'],B:['V5 I5 V5 I5','vi vi I5 V5'],C:['I5 I5 V5 V5 vi vi V5 I5','I5 V5 I5 V5 vi vi I5 V5'],a:[E8(.5,.5,1,.5,.5,1),E8(1,.5,.5,1.5,.5),E8(.5,1,.5,.5,.5,1),E8(.5,.5,.5,1,.5,1)],b:[E8(1,1,2),E8(.5,1.5,.5,1.5)],cad:[E8(1,1,1.5),E8(.5,.5,2)],con:[[0,3,-1,-1,0],[2,0,-1,-2,1],[-1,-1,3,0,-1],[3,-1,-2,2,0]]}}},[['yoik','Yoik, sung, with drum'],['circle','Yoik-like circle song with drum'],['plateau','The wide plateau'],['herd','The herd on the move']]);
function sami(X){const q=X.q,K=X.kind;
 /* the singer. Every note its own syllable, pushed from below or cut off with the throat; two short notes in one beat are often one syllable on two pitches. The same bar of the tune always has the same syllables */
 const voice=(S,o={})=>{const g=X.R('voice'+S.i),W=[1,0,3,2,1,5,0,3],T=X.sing(S,o.lo||50,o.hi||64,o.as);let y=0;T.forEach((n,i)=>{if(o.bars&&!o.bars(n.i))return;const nx=T[i+1],p=T[i-1],at=n.b%1,tied=p&&n.k>0&&at===.5&&n.d<=.5&&p.m!==n.m&&Math.abs(p.m-n.m)<=5&&(n.i+n.k)%3!==0;
   y=tied?y-y%2:W[(n.i%4*3+n.k)%8];const long=n.d>=1.5,m=n.m+(o.up||0),d=tied?n.d*.86:nx&&nx.k>0&&nx.b%1===.5&&nx.d<=.5&&nx.m!==n.m&&Math.abs(nx.m-n.m)<=5&&(nx.i+nx.k)%3!==0?n.d:long?n.d-.22:n.d*.84;
   X.add('joik',n.b,d,m,(o.v||.95)*(at===0?1.05:.92),{y,tag:o.tag,...(tied?{}:g()<(long?.8:.35)?{g:[g()<.7?-2:3,.07+.05*g()]}:{})})})};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B=S.k[0]==='B',I=S.k==='intro',Z=S.k==='outro'?{...S,k:'A'}:S;
  if(K==='yoik'){/* one voice and one drum. Round and round; a low string joins, then a cello sings along an octave below and the drum doubles */
   const P=[[0,36,1],[1,36,.6],[2,36,.85],[3,36,.6]],D=C?[...P,[.5,41,.4],[1.5,41,.45],[2.5,41,.4],[3.5,41,.5]]:e>.45?[...P,[3.5,41,.4]]:P;hands(X,S,'hand',D,{v:I?.8:C?1.05:.85});
   if(I){drone(X,b,'cellos',[0],{at:38,v:.3,every:2});continue}if(S.k!=='A')drone(X,b,'cellos',[0,7],{at:38,v:C?.5:.36,every:2});if(C){drone(X,b,'violas',[0],{at:50,v:.4,every:2});b.forEach(B=>{X.add('perc',B.b,3,36,.5,{x:1});X.add('cbspic',B.b,.8,bassOf(B,28),.7)})}
   if(t){voice(Z);if(B)lead(X,S,'clarinet',{lo:55,hi:70,v:.55,as:'A',how:'slide',full:1,bars:i=>i%4===3});if(C)lead(X,S,'solocello',{lo:38,hi:52,v:.5,full:1})}continue}
  if(K==='plateau'){/* wind and distance: a fifth that never stops, a drum like a slow heart, somebody far away */
   drone(X,b,'cellos',[0,7],{at:43,v:C?.55:.38,every:2});drone(X,b,'violins',[12],{at:67,v:.24,every:2});b.forEach(B=>{if(B.j%2===0){X.add('hand',B.b,4,36,.62,{x:1});X.add('hand',B.b+.75,4,36,.36,{x:1})}if(B.j%4===1)X.add('vibesbow',B.b+1,q*1.6,near(B.key+B.ch.t[0],76),.5);if(B.j%4===3)X.add('glass',B.b,q*1.2,near(B.key+7,74),.42)});
   if(I)continue;if(S.k!=='A')pad(X,b,[['violas',0],['violins2',1]],{n:3,lo:52,hi:C?74:69,v:C?.6:.3});if(C)bass(X,b,'basses','hold',{v:.7});
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'clarinet',{lo:52,hi:69,v:.9,how:'slide',full:1});else if(B){lead(X,S,'horn',{lo:50,hi:67,v:.75,full:1});lead(X,S,'flute',{lo:67,hi:84,v:.6,as:'A',how:'cut',bars:i=>i%4===3})}else if(C){lead(X,S,'solocello',{lo:55,hi:72,v:1.1,how:'slide',full:1});tune(X,S,'violins',{lo:67,hi:84,v:.7,full:1})}else{lead(X,S,'solocello',{lo:48,hi:65,v:1,how:'slide',full:1});lead(X,S,'clarinet',{lo:52,hi:69,v:.6,third:-1,full:1,bars:i=>i%4>=2})}}continue}
  if(K==='circle'){/* the drum walks on and never answers, the tune goes round and round above it with its weight in new places */
   const P=[[0,36,1],[1,36,.58],[2,36,.7],[3,36,.85],[4,36,.55]];hands(X,S,'hand',C?[...P,[1.5,42,.4],[3.5,41,.45],[4.5,41,.5]]:e>.45?[...P,[4.5,41,.4]]:P,{v:I?.75:C?1.05:.85});drone(X,b,'violas',[0],{at:48,v:C?.5:.34,every:2});
   if(I)continue;if(S.k!=='A')drone(X,b,'cellos',[0,7],{at:43,v:C?.6:.4,every:2});if(C){b.forEach(B=>{X.add('perc',B.b,3,36,.5,{x:1});X.add('cbspic',B.b,.8,bassOf(B,28),.8);X.add('cbspic',B.b+3,.8,bassOf(B,28),.6)});pad(X,b,[['violins2',1],['horn',0]],{n:3,lo:53,hi:69,v:.45})}
   if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'clarinet',{lo:55,hi:72,v:1,how:'slide',p:.5,full:1});else if(B){lead(X,S,'solocello',{lo:48,hi:65,v:1.1,how:'slide',p:.6,full:1});lead(X,S,'clarinet',{lo:60,hi:77,v:.75,as:'A',how:'cut',bars:i=>i%4===3})}else if(C){lead(X,S,'clarinet',{lo:60,hi:77,v:1.1,how:'cut',full:1});lead(X,S,'solocello',{lo:48,hi:65,v:1.1,full:1});tune(X,S,'violins',{lo:67,hi:84,v:.6,full:1})}else{lead(X,S,'solocello',{lo:48,hi:65,v:1.05,how:'slide',p:.5,full:1,bars:i=>i%4<2});lead(X,S,'clarinet',{lo:55,hi:72,v:1,how:'slide',p:.5,full:1,bars:i=>i%4>=2})}}continue}
  /* on the move: the sound of today, a frame drum in front of bass guitar and a ringing electric guitar */
  hands(X,S,'hand',[[0,36,1],[.75,41,.4],[1.5,36,.7],[2,41,.5],[2.5,36,.75],[3.25,41,.4],[3.5,36,.55]],{v:C?1:.85});b.forEach(B=>{const m=bassOf(B,28);if(!I)for(const [k,v,d] of [[0,1,1.4],[1.5,.75,.9],[2.5,.85,1.3]])X.add('ebass',B.b+k,d,m,v*(C?1:.85));if(C||e>.5){X.add('perc',B.b,3,36,.55,{x:1});X.add('perc',B.b+2.5,3,36,.4,{x:1})}
   const L=[0,7,12,14,12,7],f=near(B.key+B.ch.t[0],50);if(!C)L.forEach((k,i)=>X.add('strat2',B.b+[0,.5,1,1.5,2.5,3.5][i],1.6,f+(k===14?(B.ch.t[0]===0||B.ch.t[0]===5?17:19):k),i?.5:.7))});
  if(C)strum(X,b,'strat2',[[0,1,1],[1.5,.7,1],[2.5,.8,1]],{lo:40,n:4,v:.7});if(I){drone(X,b,'violas',[0],{at:50,v:.35,every:2});continue}
  if(S.k!=='A')drone(X,b,'cellos',[0,7],{at:43,v:.45,every:2});if(C)pad(X,b,[['violas',1],['violins2',2]],{n:3,lo:52,hi:72,v:.5});
  if(t){if(S.k==='A'||S.k==='outro')lead(X,Z,'clarinet',{lo:55,hi:72,v:1.1,how:'slide',p:.5,full:1});else if(B){lead(X,S,'strat',{lo:55,hi:72,v:.85,full:1,ring:1})}else if(C){lead(X,S,'solocello',{lo:53,hi:70,v:1.2,how:'slide',full:1});tune(X,S,'violins',{lo:67,hi:84,v:.8,full:1});lead(X,S,'clarinet',{lo:60,hi:77,v:.9,full:1})}else lead(X,S,'solocello',{lo:50,hi:67,v:1.15,how:'slide',p:.6,full:1})}}
 if(K==='plateau')rises(X,{soft:1});else starts(X,S=>{if(S.k==='C')swell(X,S.b,.35)});
 finish(X,K==='yoik'?[['hand',36,0,1,1],['cellos',[0,7],38,1,.45,0]]:K==='herd'?[['strat2',[0,7,12],40,2,.7,.03],['ebass',[0],33,1.4,.9],['solocello',[0],50,1,.8],['cellos',[0,7],43,1,.6,0],['hand',36,0,1,1],['perc',36,0,1,.8]]:[['cellos',[0,7],43,1,.45,0],['violas',[0],55,1,.4],['clarinet',[7],55,.8,.45],['hand',36,0,1,.6]]);big(X,[['hand',36,1],['perc',36,.8],['palma',36,.7]])}
return {G,GENRES,MOODS,LEVEL}}

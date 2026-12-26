import './ideas.css';
import {Midi} from '@tonejs/midi';
import {PATTERNS,STEP,STYLES as PSTY,DEF as KPDEF,load as loadPat,makeKeyPat} from './keypat.js';
import {MEL,family} from './melodies.js';
import {STARTERS,SONGS,GENRES,SINST,starter,idea,secBars} from './starters.js';
// Ideas: chord and MIDI tools that help you write.
//  1 Chord assistant   - reads the song's chords (and your piano roll), shows the chords of the key with their numbers,
//                        suggests what can come next, ready-made progressions by mood, key changes, and lets you build
//                        and save your own progressions ("My chords: …"), also per song section.
//  2 Playing styles    - arpeggios, strums, broken chords and bass lines for each band part; they follow the chords.
//  3 Melody and riffs  - a generator from a scale and a few rules (density, range, contour, repetition, rhythm).
//  4 One-finger chords - each key plays a full chord, with voicings and smooth voice leading, plus an arpeggiator.
//  5 Groove generator  - the beat varies itself while it plays (density, ghost notes, flams, dynamics), and
//                        Euclidean rhythm layers on any drum, in their own cycle length.
// Everything plays the app's recorded instruments and drums (never a synth). Nothing is written into your beat,
// band or piano roll unless you press a button that says so, and Ctrl+Z undoes it.

const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const SCALES={auto:null,major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],mixo:[0,2,4,5,7,9,10],harm:[0,2,3,5,7,8,11],pmaj:[0,2,4,7,9],pmin:[0,3,5,7,10],blues:[0,3,5,6,7,10]};
const SCALE_NAMES=[['auto','The song\'s key'],['major','Major'],['minor','Natural minor'],['dorian','Dorian (minor, bright 6th)'],['phrygian','Phrygian (dark, flat 2nd)'],['mixo','Mixolydian (major, flat 7th)'],['harm','Harmonic minor'],['pmaj','Major pentatonic'],['pmin','Minor pentatonic'],['blues','Blues scale']];
const MINQ=new Set(['min','min7','dim','m7b5','min6','min9','madd9','dim7']);
const euclid=(k,n,rot=0)=>{n=Math.max(1,n|0);k=Math.max(0,Math.min(n,k|0));const p=[...Array(n)].map((_,i)=>((i*k)%n)<k);return p.map((_,i)=>p[(i+n-((rot%n)+n)%n)%n])};
const hash=(...a)=>{let x=0x9e3779b9;for(const v of a){x^=(v|0)+0x7f4a7c15+(x<<6)+(x>>>2);x=Math.imul(x^(x>>>15),0x85ebca6b)>>>0}x^=x>>>13;x=Math.imul(x,0xc2b2ae35)>>>0;return ((x^(x>>>16))>>>0)/4294967296};

export function initIdeas(A){
 const BN=()=>A.BAND.filter(b=>!b.x||A.S().xr?.[b.id]); /* only band members that exist: empty extra slots x1-x6 showed as six broken "Guitar 2" rows (UX review Dec 20) */
 const root=document.getElementById('ideasBody');if(!root)return;
 const S=()=>A.S();
 const D={sty:{},riff:{part:'harp',kind:'melody',scale:'auto',dens:50,range:'normal',len:'mixed',rep:60,contour:'arch',rhy:'free',ek:5,en:16,bars:2,ct:true,seed:1},
  key:{mode:'off',ext:'triad',voi:'close',lead:true,bass:false,strum:0,hum:0,arp:'off',pat:'up',rate:'2',oct:1,gate:80,rhy:'all',ek:5,en:8,acc:'beats'},
  kp:KPDEF,
  gv:{on:false,den:0,vary:30,ghost:20,flam:0,dyn:30,every:2,keep:true,seed:1},eu:[],
  st:{g:'',mg:'',mpart:'harp',song:''}};
 const I=()=>{const s=S();s.idea=s.idea||{};for(const k of Object.keys(D)){if(s.idea[k]==null)s.idea[k]=JSON.parse(JSON.stringify(D[k]));else if(!Array.isArray(D[k])&&typeof D[k]==='object')for(const j of Object.keys(D[k]))if(s.idea[k][j]===undefined)s.idea[k][j]=D[k][j]}return s.idea};
 const save=()=>A.save();
 const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const key=()=>S().key|0,minor=()=>A.minor?A.minor():A.isMinor(S().prog);
 const SC=()=>minor()?SCALES.minor:SCALES.major;
 const cname=c=>NN[(key()+c.r)%12]+(A.SUF[c.q]??'');
 const parse=s=>A.parseProg(s);
 const enc=list=>list.map(c=>c.r+':'+c.q).join(' ');

 /* ---------- harmony helpers ---------- */
 const DEG_MAJ={0:'I',1:'♭II',2:'II',3:'♭III',4:'III',5:'IV',6:'♯IV',7:'V',8:'♭VI',9:'VI',10:'♭VII',11:'VII'};
 const DEG_MIN={0:'I',1:'♭II',2:'II',3:'III',4:'♮III',5:'IV',6:'♭V',7:'V',8:'VI',9:'♮VI',10:'VII',11:'♮VII'};
 function roman(c,mi=minor()){let d=(mi?DEG_MIN:DEG_MAJ)[((c.r%12)+12)%12];if(MINQ.has(c.q))d=d.replace(/[IV]+/,x=>x.toLowerCase());
  const suf={dim:'°',m7b5:'ø7',dim7:'°7',aug:'+','7':'7',maj7:'maj7',min7:'7',sus2:'sus2',sus4:'sus4',add9:'add9',madd9:'(add9)','6':'6',min6:'6','9':'9',maj9:'maj9',min9:'9','7sus4':'7sus4'}[c.q]||'';return d+suf}
 function triadQ(a,b){return a===4&&b===7?'maj':a===3&&b===7?'min':a===3&&b===6?'dim':a===4&&b===8?'aug':'maj'}
 function diatonic(mi=minor()){const sc=mi?SCALES.minor:SCALES.major,g=i=>sc[i%7]+12*Math.floor(i/7);
  return sc.map((r,i)=>{const t=triadQ(g(i+2)-r,g(i+4)-r),s7=g(i+6)-r;const q7=t==='maj'?(s7===11?'maj7':'7'):t==='min'?'min7':t==='dim'?(s7===10?'m7b5':'dim7'):'maj7';return {r,t:{r,q:t},s:{r,q:q7}}})}
 const COLOR={maj:[[5,'min','Borrowed iv: sweet sadness'],[10,'maj','♭VII: rock and Beatles colour'],[8,'maj','♭VI: big, cinematic'],[3,'maj','♭III: bold, borrowed from minor'],[2,'7','II7: leads strongly to V'],[4,'7','III7: leads to vi'],[0,'7','I7: leads to IV'],[7,'sus4','Vsus4: tension before V'],[0,'add9','Iadd9: open and modern'],[0,'sus2','Isus2: airy']],
  min:[[7,'maj','V major: strong pull home'],[7,'7','V7: the strongest pull home'],[5,'maj','IV major: Dorian lift'],[1,'maj','♭II: Neapolitan, dark drama'],[0,'madd9','i(add9): melancholic shimmer'],[0,'sus2','isus2: open, cold'],[10,'7','VII7: leads to III'],[0,'maj','I major: bright ending'],[5,'min6','iv6: film noir'],[7,'7sus4','V7sus4: suspense']]};
 const NEXT={maj:{0:[[5,'maj','lift to IV'],[7,'maj','to V, tension'],[9,'min','to vi, a sad turn'],[2,'min','ii, moves on'],[4,'min','iii, gentle']],
   2:[[7,'7','ii–V: the classic step'],[5,'maj','to IV'],[11,'dim','vii°, tension']],4:[[9,'min','to vi'],[5,'maj','to IV']],
   5:[[7,'maj','IV–V: build up'],[0,'maj','IV–I: amen, home'],[5,'min','iv: borrowed, bittersweet'],[2,'min','to ii'],[9,'min','to vi']],
   7:[[0,'maj','home (resolves)'],[9,'min','surprise: deceptive turn to vi'],[5,'maj','V–IV: rock, blues']],9:[[5,'maj','vi–IV: pop'],[2,'min','to ii'],[7,'maj','to V'],[4,'min','to iii']],
   11:[[0,'maj','home']],10:[[5,'maj','♭VII–IV: rock'],[0,'maj','♭VII–I: mixolydian home']],8:[[10,'maj','♭VI–♭VII–I: epic'],[7,'maj','to V']]},
  min:{0:[[5,'min','down to iv'],[8,'maj','to VI, sad and warm'],[10,'maj','to VII'],[7,'7','to V7, tension'],[3,'maj','to III, brighter']],
   2:[[7,'7','ii°–V: dramatic']],3:[[8,'maj','to VI'],[10,'maj','to VII'],[5,'min','to iv']],5:[[7,'7','iv–V: drama'],[0,'min','home'],[10,'maj','to VII'],[8,'maj','to VI']],
   7:[[0,'min','home (resolves)'],[8,'maj','surprise: deceptive to VI']],8:[[10,'maj','VI–VII: rising, epic'],[3,'maj','to III'],[5,'min','to iv'],[7,'7','to V, Andalusian']],
   10:[[3,'maj','VII–III: relative major'],[0,'min','VII–i: rock home'],[8,'maj','to VI']],1:[[7,'7','♭II–V: Neapolitan'],[0,'min','home']]}};
 function nextFor(c){const mi=minor(),T=NEXT[mi?'min':'maj'][((c.r%12)+12)%12];return (T||[[0,mi?'min':'maj','back home'],[7,mi?'7':'maj','to V']]).map(([r,q,why])=>({r,q,why}))}
 const MOODS={maj:[['Happy pop','I–V–vi–IV','0:maj 7:maj 9:min 5:maj'],['Hopeful','I–IV–vi–V','0:maj 5:maj 9:min 7:maj'],['Nostalgic 50s','I–vi–ii–V7','0:maj 9:min 2:min 7:7'],
   ['Epic, rising','I–V–vi–iii–IV–I–IV–V','0:maj 7:maj 9:min 4:min 5:maj 0:maj 5:maj 7:maj'],['Bittersweet','I–iii–vi–IV','0:maj 4:min 9:min 5:maj'],['Sweet sadness','I–IV–iv–I','0:maj 5:maj 5:min 0:maj'],
   ['Rock with a flat seven','I–♭VII–IV–I','0:maj 10:maj 5:maj 0:maj'],['Dreamy','Imaj7–IVmaj7','0:maj7 0:maj7 5:maj7 5:maj7'],['Soulful','Imaj7–iii7–vi7–IVmaj7','0:maj7 4:min7 9:min7 5:maj7'],
   ['Jazz turnaround','Imaj7–vi7–ii7–V7','0:maj7 9:min7 2:min7 7:7'],['Folk and country','I–IV–I–V','0:maj 5:maj 0:maj 7:maj'],['Anthem','IV–V–iii–vi','5:maj 7:maj 4:min 9:min'],['Cinematic','I–♭VI–♭VII–I','0:maj 8:maj 10:maj 0:maj']],
  min:[['Sad','i–VI–III–VII','0:min 8:maj 3:maj 10:maj'],['Dark and cold','i–VI','0:min 0:min 8:maj 8:maj'],['Melancholic ballad','i–iv–VII–III','0:min 5:min 10:maj 3:maj'],['Nordic melancholy','i–iv–i–V7','0:min 5:min 0:min 7:7'],
   ['Epic minor','i–VII–VI–VII','0:min 10:maj 8:maj 10:maj'],['Dramatic','i–iv–V7–i','0:min 5:min 7:7 0:min'],['Spanish (Andalusian)','i–VII–VI–V7','0:min 10:maj 8:maj 7:7'],['Dorian groove','i7–IV7','0:min7 0:min7 5:7 5:7'],
   ['Lament','i–v–VI–III','0:min 7:min 8:maj 3:maj'],['Mysterious','i–♭II','0:min 1:maj 0:min 1:maj'],['Tension','i–VI–iv–V7','0:min 8:maj 5:min 7:7'],['Minor jazz','iiø7–V7–i7','2:m7b5 7:7 0:min7 0:min7'],['Post-punk drive','i–III–VII–VI','0:min 3:maj 10:maj 8:maj']]};
 const MODS=[['up1','Up a half step (the big final lift)',1,null],['up2','Up a whole step',2,null],['rel','To the relative major / minor',null,'rel'],['dom','To the key of V (brighter)',7,null],['sub','To the key of IV (softer)',5,null],['par','Parallel major / minor (same root)',0,'par'],['dn2','Down a whole step',10,null],['up3','Up a minor third',3,null]];
 function modPlan(id){const m=MODS.find(x=>x[0]===id);if(!m)return null;const mi=minor();let d=m[2],tm=mi;
  if(m[3]==='rel'){d=mi?3:9;tm=!mi}else if(m[3]==='par'){d=0;tm=!mi}
  const home=diatonic(mi).map(x=>x.t),tgt=diatonic(tm).map(x=>({r:(x.t.r+d)%12,q:x.t.q}));
  const piv=home.filter(h=>h.r!==0&&tgt.some(t=>t.r===h.r&&t.q===h.q)).map(h=>({...h,tr:((h.r-d)%12+12)%12}));
  const pref=piv.sort((a,b)=>([5,2,9,3,8].indexOf(a.tr)+10)%15-([5,2,9,3,8].indexOf(b.tr)+10)%15)[0];
  const dom={r:(d+7)%12,q:'7'},ton={r:d,q:tm?'min':'maj'};
  const chords=(m[2]===1||m[2]===2||!pref)?[dom,ton]:[pref,dom,ton];
  const tk=(key()+d)%12;
  const why=pref&&chords.length===3?`${cname(pref)} belongs to both keys, ${cname(dom)} pulls into the new key, ${cname(ton)} is the new home.`:`${cname(dom)} is the new key's V7: a straight push into ${cname(ton)}.`;
  return {d,tm,chords,tk,why,label:`${NN[tk]} ${tm?'minor':'major'}`}}

 /* ---------- analysis: the chords that play now, and what the piano roll says ---------- */
 const KS_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KS_MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
 function keyOf(w){let best=null;for(let k=0;k<12;k++)for(const [mi,P] of [[false,KS_MAJ],[true,KS_MIN]]){let sx=0,sy=0,sxy=0,sxx=0,syy=0;for(let i=0;i<12;i++){const x=w[(i+k)%12],y=P[i];sx+=x;sy+=y;sxy+=x*y;sxx+=x*x;syy+=y*y}
   const n=12,r=(n*sxy-sx*sy)/Math.sqrt(Math.max(1e-9,(n*sxx-sx*sx)*(n*syy-sy*sy)));if(!best||r>best.r)best={k,mi,r}}return best}
 const TPL=['maj','min','7','min7','maj7','dim','sus4'];
 function chordOf(w){let best=null;for(let r=0;r<12;r++)for(const q of TPL){const iv=A.Q[q].map(x=>(r+x)%12);let sc=0;for(let i=0;i<12;i++)sc+=iv.includes(i)?w[i]:-.6*w[i];sc+=w[r]*.5-(iv.length-3)*.15*Math.max(...w);if(!best||sc>best.sc)best={r,q,sc}}return best}
 function rollNotes(){const L=S().roll?.[S().cur]||{};return Object.entries(L).flatMap(([p,N])=>(N||[]).map(n=>({...n,p})))}
 function analyse(){const s=S(),n=Math.max(1,A.prog().length),chords=[];for(let b=0;b<Math.min(16,n);b++)chords.push(A.chordAt(b));
  const out={chords,key:key(),minor:minor()};const N=rollNotes();if(N.length>=4){const w=Array(12).fill(0),bars=[0,1,2,3].map(()=>Array(12).fill(0));
   N.forEach(x=>{const wt=(x.d||1)*(x.v||.7)*(x.p==='bass'?1.5:1);w[x.m%12]+=wt;bars[Math.min(3,Math.floor(x.s/16))][x.m%12]+=wt});
   const k=keyOf(w);out.roll={key:k.k,minor:k.mi,fit:k.r,chords:bars.map(b=>b.some(v=>v>0)?chordOf(b):null)}}
  return out}

 /* ---------- voicings ---------- */
 function chordInts(c,ext){let q=A.Q[c.q]||[0,4,7];const tri=q.slice(0,3);
  if(ext==='triad')return tri;if(ext==='power')return [0,7,12];if(ext==='sus4')return [0,5,7];if(ext==='sus2')return [0,2,7];
  const th=tri[1],sev=q[3]!=null&&q[3]<12?q[3]:(c.q==='dim'?9:th===3?10:((c.r%12)===7||c.q==='7'?10:11));
  if(ext==='add9')return [...tri,14];if(ext==='7')return [...tri,sev];if(ext==='9')return [...tri,sev,14];return q}
 let prevV=null;
 function voiceIt(pc,ints,center,voi,lead){let v=A.voice(pc,ints.filter(x=>x<12),center-6);const ext=ints.filter(x=>x>=12).map(x=>lowIn(pc,center-6)+x);v=[...v,...ext].sort((a,b)=>a-b);
  if(lead&&prevV){let best=v,bc=1e9;for(let inv=0;inv<v.length;inv++)for(const sh of [-12,0,12]){let c=v.slice();for(let k=0;k<inv;k++){c.push(c.shift()+12)}c=c.map(x=>x+sh);const cost=c.reduce((a,x)=>a+Math.min(...prevV.map(p=>Math.abs(p-x))),0)+Math.abs((c[0]+c[c.length-1])/2-center)*.3;if(cost<bc){bc=cost;best=c}}v=best}
  if(voi==='open'&&v.length>=3)v=[v[0],v[2],v[1]+12,...v.slice(3)];
  else if(voi==='drop2'&&v.length>=3){const i=v.length-2;v=[v[i]-12,...v.filter((_,j)=>j!==i)]}
  else if(voi==='spread')v=[v[0]-12,...v.slice(1),v[1]+12];
  v=[...new Set(v)].sort((a,b)=>a-b);prevV=v;return v}
 const lowIn=A.lowIn;

 /* ---------- playing styles: each returns one bar of events for a part ---------- */
 const STY={
  keys:[['','The band\'s own style'],['pad1','Held chords, whole bar'],['pad2','Chords on 1 and 3'],['pulse8','Chord pulse, eighths'],['pballad','Piano ballad (bass note + chord)'],['arpUp8','Arpeggio up, eighths'],['arpUD8','Arpeggio up and down, eighths'],['arpDn8','Arpeggio down, eighths'],['arpUp16','Arpeggio up, sixteenths'],['arpTrip','Arpeggio in triplets'],['alberti','Broken chord (low-high-middle-high)'],['roll16','Rolling two-hand arpeggio'],['travis','Fingerpicking (alternating bass)'],['strumD8','Strum: down eighths'],['strumFolk','Strum: folk (D, D-U, U-D-U)'],['strumBal','Strum: ballad'],['strumOff','Strum: offbeats (reggae, ska)'],['stabChar','Stabs: Charleston'],['stabFunk','Stabs: syncopated funk'],['idea','Melody / riff idea (below)']],
  bass:[['','The band\'s own style'],['bRoot1','Root, whole notes'],['bRoot2','Root, half notes'],['bRoot8','Root, driving eighths'],['bR5','Root and fifth'],['bR5O','Root, fifth, octave'],['bArp','Arpeggio (root-3rd-5th-3rd)'],['bWalk','Walking quarters'],['bOct','Octaves (disco)'],['bSoul','Melodic soul line'],['bDrop','Reggae one-drop'],['bFunk','Syncopated funk'],['bPedal','Pedal on the key\'s root'],['idea','Melody / riff idea (below)']],
  vox:[['','The band\'s own style'],['pad1','Held chords, whole bar'],['pad2','Chords on 1 and 3'],['idea','Melody / riff idea (below)']]};
 const styList=id=>id==='bass'?STY.bass:id==='vox'?STY.vox:STY.keys;
 const E=A.E;
 function styleBar(id,sty,bar,x){const bl=x.bl,pc=x.pc,ints=x.ints,th=x.th,sev=x.sev,lo=id==='gtr'?52:id==='harp'?60:55,ch=A.voice(pc,ints.slice(0,Math.min(4,ints.length)),lo),tri=A.voice(pc,ints.slice(0,3),lo),ev=[],R=A.rng((bar*7919+11)>>>0);
  const steps=(st,f)=>{for(let s=0;s<bl-.01;s+=st)f(s,Math.round(s/st))};const acc=s=>s%8===0?.62:s%4===0?.52:.42;
  const ar=[...ch,ch[0]+12],ar3=[...tri,tri[0]+12];
  const gtrV=A.voice(pc,[0,7,12,th+12,19],lowIn(pc,40)),strumV=id==='gtr'?gtrV:ch;
  switch(sty){
   case 'pad1':ev.push(E(0,ch,bl-.5,.42));break;
   case 'pad2':ev.push(E(0,ch,bl/2-.4,.45),E(bl/2,ch,bl/2-.4,.4));break;
   case 'pulse8':steps(2,s=>ev.push(E(s,ch,1.6,acc(s))));break;
   case 'pballad':{const b=lowIn(pc,id==='gtr'?40:43);ev.push(E(0,[b],bl-.5,.5),E(0,ch,bl/2,.42),E(bl/2,[b+7],bl/2-.3,.38),E(bl/2,ch,bl/2-.3,.38));break}
   case 'arpUp8':steps(2,(s,i)=>ev.push(E(s,[ar[i%ar.length]],2.6,acc(s))));break;
   case 'arpDn8':steps(2,(s,i)=>ev.push(E(s,[ar[ar.length-1-i%ar.length]],2.6,acc(s))));break;
   case 'arpUD8':{const ud=[...ar,...ar.slice(1,-1).reverse()];steps(2,(s,i)=>ev.push(E(s,[ud[i%ud.length]],2.6,acc(s))));break}
   case 'arpUp16':steps(1,(s,i)=>ev.push(E(s,[ar[i%ar.length]],1.6,acc(s)*.9)));break;
   case 'arpTrip':steps(4/3,(s,i)=>ev.push(E(Math.round(s*1000)/1000,[ar3[i%ar3.length]],1.6,i%3===0?.55:.42)));break;
   case 'alberti':{const o=[tri[0],tri[2],tri[1],tri[2]];steps(1,(s,i)=>ev.push(E(s,[o[i%4]],1.2,i%4===0?.5:.38)));break}
   case 'roll16':{const b=lowIn(pc,id==='gtr'?40:36),seq=[b,b+7,b+12,...tri.map(n=>n+(n<b+12?12:0)),b+12,b+7];steps(1,(s,i)=>ev.push(E(s,[seq[i%seq.length]],2,i%8===0?.55:.38)));break}
   case 'travis':{const b=lowIn(pc,id==='gtr'?40:43),b2=b+7>lowIn(pc,40)+12?b-5:b+7,top=tri.map(n=>n+12*(n<b+12?1:0));
    steps(4,(s,i)=>ev.push(E(s,[i%2?b2:b],3.4,.55)));[[2,top[1]],[6,top[2]],[8,top[0]],[10,top[1]],[14,top[2]]].forEach(([s,m])=>{if(s<bl)ev.push(E(s,[m],2.2,.4))});break}
   case 'strumD8':steps(2,s=>ev.push(E(s,strumV,1.7,acc(s)+.05)));break;
   case 'strumFolk':[[0,0],[4,0],[6,1],[10,1],[12,0],[14,1]].forEach(([s,u])=>{if(s<bl)ev.push(E(s,strumV,u?1.5:2,u?.42:.58,{up:!!u}))});break;
   case 'strumBal':[[0,0,6],[6,1,2],[8,0,3.5],[12,0,2],[14,1,2]].forEach(([s,u,d])=>{if(s<bl)ev.push(E(s,strumV,d,u?.4:.55,{up:!!u}))});break;
   case 'strumOff':steps(4,s=>ev.push(E(s+2,tri.map(n=>n+(id==='gtr'?12:0)),.8,.55)));break;
   case 'stabChar':ev.push(E(0,ch,1.2,.58),E(6,ch,1,.5));if(bl>12)ev.push(E(12,ch,.8,.36));break;
   case 'stabFunk':[[0,.55],[3,.42],[6,.5],[10,.45],[11,.38],[14,.48]].forEach(([s,v])=>{if(s<bl)ev.push(E(s,ch,.6,v))});break;
   /* bass */
   case 'bRoot1':ev.push(E(0,[x.br],bl-.5,.9));break;
   case 'bRoot2':ev.push(E(0,[x.br],bl/2-.4,.9),E(bl/2,[x.br],bl/2-.4,.8));break;
   case 'bRoot8':steps(2,s=>ev.push(E(s,[x.br],1.7,s%8===0?.95:.82)));break;
   case 'bR5':ev.push(E(0,[x.br],bl/2-.5,.92),E(bl/2,[x.br+7>45?x.br-5:x.br+7],bl/2-.5,.84));break;
   case 'bR5O':[[0,0],[4,7],[8,12],[12,7]].forEach(([s,i])=>{if(s<bl)ev.push(E(s,[x.br+i],3.4,s===0?.94:.8))});break;
   case 'bArp':[[0,0],[4,th],[8,7],[12,th]].forEach(([s,i])=>{if(s<bl)ev.push(E(s,[x.br+i],3.4,s===0?.94:.8))});break;
   case 'bWalk':{const n=A.chordAt(bar+1),tg=lowIn((key()+n.r)%12,33),ap=tg>x.br?tg-1:tg+1;[[0,x.br],[4,x.br+th],[8,x.br+7],[12,ap]].forEach(([s,m])=>{if(s<bl)ev.push(E(s,[m],3.6,s===0?.94:.8))});break}
   case 'bOct':steps(2,(s,i)=>ev.push(E(s,[x.br+(i%2?12:0)],1.6,i%2?.78:.92)));break;
   case 'bSoul':[[0,0,6],[6,7,1.5],[8,12,1.5],[10,10,2],[14,7,2]].forEach(([s,i,d])=>{if(s<bl)ev.push(E(s,[x.br+(i===10?sev:i)],d,s===0?.92:.8))});break;
   case 'bDrop':[[8,0,3],[11,0,1],[12,7,2],[14,th,2]].forEach(([s,i,d])=>{if(s<bl)ev.push(E(s,[x.br+i],d,s===8?.95:.8))});break;
   case 'bFunk':[[0,0,1.2],[3,12,.8],[6,0,1],[7,0,.6],[10,7,1],[12,10,.8],[14,12,1]].forEach(([s,i,d])=>{if(s<bl)ev.push(E(s,[x.br+i],d,.86))});break;
   case 'bPedal':steps(2,s=>ev.push(E(s,[lowIn(key(),33)],1.7,s%8===0?.92:.8)));break;
  }
  return ev.map(e=>({...e,v:Math.min(1,e.v*(.94+.12*R()))}))}

 /* ---------- melody and riff generator ---------- */
 const RC={sig:'',ph:null};
 function rhythmBar(R,o,bl){const d=o.dens/100,on=[];
  if(o.rhy==='euclid'){const n=Math.max(2,o.en|0),p=euclid(o.ek,n),st=16/n;p.forEach((h,i)=>{const s=i*st;if(h&&s<bl-.01)on.push(Math.round(s*1000)/1000)})}
  else if(o.rhy==='triplet'){for(let s=0,i=0;s<bl-.01;s+=4/3,i++)if(i%3===0?R()<.5+d*.5:R()<d*.75)on.push(Math.round(s*1000)/1000)}
  else if(o.rhy==='straight'){for(let s=0;s<bl;s+=2)if(s%4===0?R()<.55+d*.45:R()<d*.85)on.push(s)}
  else if(o.rhy==='sync'){[0,3,6,8,10,11,14,2,13].forEach((s,i)=>{if(s<bl&&R()<(i<5?.45+d*.5:d*.6))on.push(s)})}
  else{const g=d>.72?1:2;for(let s=0;s<bl;s+=g){const p=s%8===0?.85:s%4===0?.6:s%2===0?.4:.28;if(R()<p*(.35+d*1.05))on.push(s)}}
  const u=[...new Set(on)].sort((a,b)=>a-b);if(!u.length)u.push(0);return u}
 function phrase(){const o=I().riff,bl=A.BL(),sig=JSON.stringify(o)+bl;if(RC.sig===sig)return RC.ph;
  const R=A.rng(((o.seed|0)*2654435761+17)>>>0),P=Math.max(1,o.bars|0),span={narrow:5,normal:8,wide:12}[o.range]||8,riff=o.kind==='riff',hook=o.kind==='hook';
  const oo=hook?{...o,dens:Math.min(o.dens,40)}:o,rep=hook?Math.max(o.rep,80):riff?Math.max(o.rep,70):o.rep;
  const motifR=rhythmBar(R,oo,bl),bars=[];let k=riff?0:Math.round(span*.3),motifK=null;
  const goal=p=>({rise:span*p,fall:span*(1-p),arch:span*Math.sin(Math.PI*p)*.85,wave:span*.5*(1+Math.sin(Math.PI*4*p))*.8})[o.contour];
  for(let j=0;j<P;j++){const same=j>0&&R()<rep/100,ons=j===0||same?motifR:rhythmBar(R,oo,bl),notes=[];
   if(same&&motifK&&R()<rep/100){const sh=riff?0:[0,1,-1,2][Math.floor(R()*4)];ons.forEach((s,i)=>notes.push({s,k:motifK[i]+sh}))} /* the motif again, maybe a step higher or lower: a sequence */
   else ons.forEach((s,i)=>{const p=(j*bl+s)/(P*bl),g=goal(p);let st=[-2,-1,-1,1,1,2,-3,3,0][Math.floor(R()*(R()<.85?6:9))];if(o.range==='wide'&&R()<.15)st*=2;
    if(g!=null&&R()<.55)st+=Math.sign(g-k);const lo=riff?-1:-2;if(!st)st=R()<.5?1:-1;if(k+st<lo||k+st>span)st=-st;k=Math.max(lo,Math.min(span,k+st));notes.push({s,k}) /* bounce off the edges of the range instead of sticking there */});
   if(j===0)motifK=notes.map(n=>n.k);
   notes.forEach((n,i)=>{const nx=i+1<notes.length?notes[i+1].s:bl,gap=nx-n.s;n.d=o.len==='short'?Math.min(gap,1):o.len==='long'?gap:Math.max(.8,gap*(R()<.5?.9:.55));n.str=n.s%8===0||(i===0&&n.s%4===0);n.v=n.s%8===0?.8:n.s%4===0?.72:.6});
   bars.push(notes)}
  if(!riff){const last=bars[P-1];if(last.length){const e=last[last.length-1];e.end=true;e.d=Math.max(e.d,bl-e.s-.5)}}
  RC.sig=sig;RC.ph=bars;return bars}
 const BASE={harp:60,ep:60,gtr:57,vox:55,bass:33};
 function ideaBar(id,bar,x){const o=I().riff,ph=phrase(),P=ph.length,notes=ph[((bar%P)+P)%P];if(!notes)return [];
  const riff=o.kind==='riff'||id==='bass';const cpc=x.pc,cts=x.ints.map(i=>(cpc+i)%12);
  let sc,base;if(riff){sc=SCALES[o.scale]||(x.th===3?SCALES.pmin:[0,2,4,7,9]);base=lowIn(cpc,id==='bass'?31:id==='gtr'?45:BASE[id]-5)}
  else{sc=SCALES[o.scale]||SC();base=lowIn(key(),BASE[id]-(id==='bass'?0:2));
   if(o.scale==='auto'){const k0=key(),rel=cts.map(c=>((c-k0)%12+12)%12);let x=sc.slice();for(const c of rel){if(x.includes(c))continue;const gap=a=>{const t=[...a].sort((p,q)=>p-q);let g=0;t.forEach((v,i)=>g=Math.max(g,((t[(i+1)%t.length]-v)+12)%12||12));return g};const cand=[(c+1)%12,(c+11)%12].filter(n=>n!==0&&x.includes(n));let best=null,bg=99;for(const n of cand){const g=gap([...x.filter(y=>y!==n),c]);if(g<bg){bg=g;best=n}}x=[...x.filter(y=>y!==best),c].sort((p,q)=>p-q)}sc=x}} /* the key's scale bent to the chord: over C7 the melody uses Bb, not B */
  const at=k=>{const L=sc.length,q=Math.floor(k/L),r=((k%L)+L)%L;return base+sc[r]+12*q};
  let prev=null;const snap=(m,dir)=>{if(cts.includes(((m%12)+12)%12))return m;for(const d of dir<0?[-1,1,-2,2,-3,3]:[1,-1,2,-2,3,-3])if(cts.includes((((m+d)%12)+12)%12))return m+d;return m}; /* a beat note moves to the nearest chord tone in the direction the line is going */
  return notes.map(n=>{let m=at(n.k);const dir=prev==null?0:Math.sign(m-prev);if(o.ct&&(n.str||n.end))m=snap(m,dir);if(n.end&&!riff){const r=lowIn(cpc,m-6);m=Math.abs(r-m)<=4?r:snap(m,dir)}
   prev=m;return E(n.s,[m],n.d,n.v)})}

 /* ---------- the band hook: playing styles and the idea replace a part's own notes ---------- */
 window.__ideasRender=()=>{try{render()}catch(e){}}; /* the rhythm guitar's own Plays choice clears its Ideas style: redraw so the picker shows it */
 window.__ideaBand=(bar,ev,x)=>{const st=I().sty;for(const id of Object.keys(st)){const v=st[id];if(!v||!ev[id])continue;ev[id]=v==='idea'?ideaBar(id,bar,x):styleBar(id,v,bar,x)}};

 /* ---------- groove generator and Euclidean layers (drums), applied as the beat plays ---------- */
 const TX=A.TIX;
 window.__ideaDrums=(hits,st,bar,pat)=>{const X=I(),g=X.gv,eu=X.eu||[];if(!g.on&&!eu.some(e=>e.on))return hits;let h=hits.slice();
  if(g.on){const blk=Math.floor(bar/Math.max(1,g.every|0)),r=k=>hash(g.seed|0,blk,st,k),bl=A.BL(),keep=i=>g.keep&&((i===TX.kick&&st===0)||(i===TX.snare&&bl===16&&(st===4||st===12)));
   const isFill=x=>x[3];
   if(g.den<0)h=h.filter(x=>isFill(x)||keep(x[0])||r(x[0]+1)>-g.den/100*.85);
   /* move a kick or snare by one step now and then (decided on the step before, so the hit really moves) */
   const mv=(i,s)=>i!==undefined&&hash(g.seed|0,blk,s,500+i)<g.vary/100*.22;
   h=h.filter(x=>isFill(x)||keep(x[0])||!((x[0]===TX.kick||x[0]===TX.snare)&&st%4!==0&&mv(x[0],st)));
   for(const i of [TX.kick,TX.snare]){const ps=(st+bl-1)%bl;if(pat[i]?.[ps]&&ps%4!==0&&mv(i,ps)&&!h.some(x=>x[0]===i))h.push([i,pat[i][ps]])}
   /* swap a sound for a neighbour: closed hat to open hat or ride, snare to rimshot, tom to tom */
   h=h.map(x=>{if(isFill(x))return x;const s=r(900+x[0]);if(s>g.vary/100*.25)return x;const sw={[TX.ch]:st%4===2?TX.oh:TX.ride,[TX.snare]:st%4===0?null:TX.rim,[TX.lt]:TX.ht,[TX.ht]:TX.lt}[x[0]];return sw!=null?[sw,x[1],...x.slice(2)]:x});
   if(g.den>0){const used=i=>pat[i]?.some(v=>v>0),has=i=>h.some(x=>x[0]===i);
    if(used(TX.ch)&&!has(TX.ch)&&!has(TX.oh)&&r(31)<g.den/100*(st%2?.45:.7))h.push([TX.ch,.35+.2*r(32)]);
    if([3,6,7,10,11,14].includes(st)&&!has(TX.kick)&&r(33)<g.den/100*.28)h.push([TX.kick,.55+.2*r(34)]);
    if(used(TX.sh)&&!has(TX.sh)&&r(35)<g.den/100*.4)h.push([TX.sh,.3+.25*r(36)])}
   if(g.ghost>0&&st%2===1&&!h.some(x=>x[0]===TX.snare)&&r(41)<g.ghost/100*.42)h.push([TX.snare,.16+.14*r(42)]);
   if(g.flam>0)h.filter(x=>!isFill(x)&&(x[0]===TX.snare||x[0]===TX.lt||x[0]===TX.ht)&&(x[1]===2||x[1]===1||x[1]>.5)&&r(51+x[0])<g.flam/100*.5).forEach(x=>h.push([x[0],.32,0,0,-.11])); /* a flam: a soft grace note just before */
   if(g.dyn>0)h=h.map(x=>{if(isFill(x)||x[4])return x;const v=x[1]===2?1:x[1]===1?.62:x[1],acc=st%4===0?1:st%2===0?.9:.8;return [x[0],Math.max(.12,Math.min(1,v*(1-g.dyn/100*.45*r(61+x[0]))*(1-(1-acc)*g.dyn/100))),...x.slice(2)]})}
  for(const e of eu){if(!e.on)continue;const n=Math.max(2,e.n|0),i=TX[e.tr];if(i==null)continue;const gs=bar*A.BL()+st,idx=((gs%n)+n)%n,p=euclid(e.k,n,e.rot|0);
   if(p[idx]&&!h.some(x=>x[0]===i&&!x[4])){const first=p.findIndex(Boolean),ac=e.acc==='first'?idx===first:e.acc==='alt'?p.slice(0,idx+1).filter(Boolean).length%2===1:false;h.push([i,ac?2:(+e.vel||.62)])}}
  return h};

 /* ---------- one-finger chords and the arpeggiator: the Keyboard (mouse, computer keys, MIDI) goes through here ---------- */
 const ARP={held:[],latched:false,timer:0,i:0,next:0,dir:1};
 const WHITE=[0,2,4,5,7,9,11];
 function trigChord(m,o){const K=I().key;if(K.mode==='off')return null;const s=S();let c=null,center=Math.max(48,Math.min(72,m));
  if(K.mode==='key'){const rel=((m-key())%12+12)%12,sc=SC(),i=sc.indexOf(rel);if(i<0)return [m];const dc=diatonic()[i];c=K.ext==='triad'||K.ext==='power'||K.ext==='sus4'||K.ext==='sus2'||K.ext==='add9'?dc.t:dc.s;if(K.ext==='9')c={r:dc.s.r,q:dc.s.q}}
  else{const list=builder().length?builder():A.prog();const pc=m%12,wi=WHITE.indexOf(pc)>=0?WHITE.indexOf(pc):WHITE.indexOf(pc-1),oct=Math.floor(m/12);c=list[((wi+7*(oct-5))%list.length+list.length)%list.length]}
  const pc=(key()+c.r)%12,ints=chordInts(c,K.ext);let v=voiceIt(pc,ints,center,K.voi,K.lead);if(K.bass)v=[lowIn(pc,36),...v];return v}
 function arpSeq(){const K=I().key;let N=ARP.held.flatMap(h=>h.notes);if(!N.length)return [];const asPlayed=K.pat==='played';if(!asPlayed)N=[...new Set(N)].sort((a,b)=>a-b);
  const oct=Math.max(1,K.oct|0),X=[];for(let o=0;o<oct;o++)N.forEach(n=>X.push(n+12*o));
  if(K.pat==='down')return X.reverse();if(K.pat==='updown')return X.length>2?[...X,...X.slice(1,-1).reverse()]:X;if(K.pat==='downup'){const d=X.slice().reverse();return d.length>2?[...d,...d.slice(1,-1).reverse()]:d}
  if(K.pat==='conv'){const o=[];let a=0,b=X.length-1;while(a<=b){o.push(X[a++]);if(a<=b)o.push(X[b--])}return o}return X}
 const RATE={'4':4,'2':2,'2t':4/3,'1':1,'1t':2/3,'0.5':.5}; /* in sixteenths */
 function arpTick(){const ac=A.ctx(),K=I().key;if(K.arp==='off'||!ARP.held.length){clearInterval(ARP.timer);ARP.timer=0;return}
  const r=RATE[K.rate]||2,g=A.grid(),sd=g.sd;const ahead=ac.currentTime+.12;
  if(!ARP.next||ARP.next<ac.currentTime){let t=ac.currentTime+.02;if(g.playing){const idx0=g.bar*A.BL()+g.step,k=Math.ceil(((t-g.nextT)/sd+idx0)/r-1e-6);t=g.nextT+(k*r-idx0)*sd;ARP.k=k}else ARP.k=0;ARP.next=t}
  while(ARP.next<ahead){const t=ARP.next,k=ARP.k++,seq=arpSeq();ARP.next+=r*sd;if(!seq.length)break;
   let play=true,accent=false;if(K.rhy==='euclid'){const n=Math.max(2,K.en|0);play=euclid(K.ek,n)[((k%n)+n)%n]}else if(K.rhy==='dotted')play=k%3!==2;else if(K.rhy==='skip')play=k%4!==3;
   if(K.acc==='beats')accent=Math.abs(((k*r)%4))<.01;else if(K.acc==='first')accent=ARP.i%Math.max(1,seq.length)===0;
   if(!play){ARP.i++;continue}
   const notes=K.pat==='chord'?[...new Set(seq)]:K.pat==='random'?[seq[Math.floor(hash(k,ARP.held.length,7)*seq.length)]]:[seq[ARP.i%seq.length]];ARP.i++;
   const vel=Math.min(1,(ARP.v||.8)*(accent?1:.78)),dur=r*sd*Math.max(.1,Math.min(1.2,K.gate/100));
   notes.forEach(n=>{const h=A.keyPlay(n,t,vel*(notes.length>1?.8:1),{snd:ARP.snd,raw:true,notes:[n]});try{h?.off?.(t+dur)}catch(e){}})}}
 function arpAdd(m,notes,v,o){const K=I().key;if(K.arp==='latch'&&ARP.latched&&!ARP.held.some(h=>!h.gone)){ARP.held=[];ARP.i=0}ARP.latched=false;
  const h={m,notes,gone:false};ARP.held.push(h);ARP.v=v;ARP.snd=o.snd;if(!ARP.timer){ARP.next=0;ARP.i=0;arpTick();ARP.timer=setInterval(arpTick,25)}
  return {off(){h.gone=true;if(K.arp==='latch'){if(ARP.held.every(x=>x.gone))ARP.latched=true;return}ARP.held=ARP.held.filter(x=>x!==h)}}}
 /* one key plays a pattern or a phrase (src/keypat.js) */
 let kpLit=[];const KP=makeKeyPat(A,{get:()=>I().kp,scale:()=>SC(),shown:(i,t)=>{if(i<0){kpLit.forEach(clearTimeout);kpLit=[];root.querySelectorAll('.kpg .now').forEach(x=>x.classList.remove('now'));return}
  if(kpLit.length>40)kpLit.splice(0,20);kpLit.push(setTimeout(()=>{root.querySelectorAll('.kpg .now').forEach(x=>x.classList.remove('now'));root.querySelectorAll(`.kpg [data-s="${i}"]`).forEach(x=>x.classList.add('now'))},Math.max(0,(t-A.ctx().currentTime)*1000)))}});
 window.__keypat=KP;
 window.__ideaArpOn=()=>I().key.arp!=='off'||KP.on(); /* the Keyboard's triplets step aside while the arpeggiator runs */
 window.__ideaKey=(m,t,v,o)=>{const K=I().key;if(K.mode==='off'&&K.arp==='off'&&!KP.on())return null;
  const ns=trigChord(m,o)||A.chordNotes(m,o.chord);
  if(KP.on())return KP.key(m,ns,t,v,o);
  if(K.arp!=='off')return arpAdd(m,ns,v,o);
  if(K.mode==='off')return null;
  const sg=(K.strum|0)/1000,hu=(K.hum|0)/100,hs=ns.map((n,i)=>A.keyPlay(n,t+i*sg+(hu?Math.random()*hu*.035:0),v*(i?.85:1)*(1-hu*.35*Math.random()),{snd:o.snd,raw:true,notes:[n]}));showHeld(ns);
  return {off(t2){hs.forEach(h=>h?.off?.(t2))}}};
 function showHeld(ns){const el=root.querySelector('#idKeyNow');if(el)el.textContent=ns.length?'Plays: '+ns.map(n=>NN[n%12]+(Math.floor(n/12)-1)).join(' '):''}

 /* ---------- UI ---------- */
 const sel=(id,opts,v,label,title='')=>`<label class="ctl"${title?` title="${esc(title)}"`:''}><span>${label}</span><select id="${id}">${opts.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
 const rng=(id,min,max,v,label,title='')=>`<label class="ctl"${title?` title="${esc(title)}"`:''}><span>${label} <b id="${id}V">${v}</b></span><input type="range" id="${id}" min="${min}" max="${max}" value="${v}"></label>`;
 let B=[]; /* the progression you are building: [{r,q}] relative to the song's key */
 const builder=()=>B;
 /* the card for patterns and phrases on one key */
 function kpCard(K){const cur=PATTERNS.find(p=>p[0]===K.name),gs=[...new Set(PATTERNS.map(p=>p[1]))],pat=K.mode!=='phrase',L=MEL[K.sty]||MEL[family(S().genre,A.BL())]||MEL.pop,n=K.steps.length;
  const rate=Object.keys(STEP).map(Number).sort((a,b)=>a-b).find(r=>Math.abs(r-K.rate)<.01)??1;
  return `<div class="idcard idwide" id="idKp"><h3>Patterns and phrases on one key</h3>
   <p class="edited">Hold one key on the Keyboard and it plays a whole figure with the instrument you have chosen there. Choose the figure here.</p>
   <div class="idform">
   ${sel('idPmode',[['off','Off'],['pattern','A pattern'],['phrase','A phrase (melody)']],K.mode,'One key plays')}
   ${pat?`<label class="ctl"><span>Pattern</span><select id="idPlib">${cur?'':'<option value="" selected>Your own</option>'}${gs.map(g=>`<optgroup label="${g}">${PATTERNS.filter(p=>p[1]===g).map(p=>`<option${p===cur?' selected':''}>${esc(p[0])}</option>`).join('')}</optgroup>`).join('')}</select></label>
   ${sel('idPsrc',[['chord','The chord'],['scale','The scale, step by step']],K.src,'Rows go up through','The chord: one key becomes the chord that belongs to it, or hold your own chord. The scale: the rows are the notes of the key from the one you press')}
   ${sel('idPrate',Object.keys(STEP).sort((a,b)=>a-b).map(r=>[r,STEP[r]]),rate,'Each step is')}${sel('idPlen',[...new Set([8,12,16,n])].sort((a,b)=>a-b).map(x=>[x,x+' steps']),n,'Length')}
   ${rng('idPgate',10,400,K.gate,'Note length %')}<label class="chk" title="Notes outside the song's key are moved to the nearest one inside"><input type="checkbox" id="idPlock"${K.lock?' checked':''}> Stay in the key</label>`
   :`${sel('idPsty',PSTY,K.sty,'Style')}${sel('idPph',L.map((x,i)=>[i,x[0]]),K.ph,'Phrase')}${rng('idPvary',0,100,K.vary,'Variation %','How much it changes from round to round')}`}
   ${sel('idPfrom',[['band','In step with the band\'s bars'],['key','At its beginning, from the key']],K.from,'Starts','While the band plays: join the figure where the bar is, or always from its first note')}
   ${rng('idPhum',0,100,K.hum,'Humanize %','Small differences in time and strength')}
   <label class="chk" title="The figure goes on when you let go; the next key takes over"><input type="checkbox" id="idPlatch"${K.latch?' checked':''}> Keep playing after I let go</label></div>
   ${pat?`<div class="kpg" role="group" aria-label="Pattern steps" style="--n:${n}">${[8,7,6,5,4,3,2,1].map(l=>`<span class="kpl">${l}</span>${K.steps.map((s,i)=>{const h=s.find(x=>x[0]===l);return `<button type="button" class="kps${i%4?'':' b'}${h?' v'+h[1]:''}" data-l="${l}" data-s="${i}" aria-label="Row ${l}, step ${i+1}: ${h?h[1]===2?'accent':'on':'off'}"></button>`}).join('')}`).join('')}</div><p class="edited">Click a step: on, accent, off. Row 1 is the lowest note.</p>`:''}
   <div class="bar idbar"><button type="button" class="btn sm" id="idPshow">Show the Keyboard</button><button type="button" class="btn sm" id="idPstop">Stop</button>${pat?'<button type="button" class="btn sm" id="idPclear">Empty the steps</button>':'<button type="button" class="btn sm" id="idPnew">New variations</button>'}</div></div>`}
 root.addEventListener('click',e=>{const b=e.target.closest('.kps');if(!b)return;const K=I().kp,i=+b.dataset.s,l=+b.dataset.l,st=K.steps[i],j=st.findIndex(x=>x[0]===l),v=j<0?1:st[j][1]===1?2:0;
  if(j>=0)st.splice(j,1);if(v)st.push([l,v]);K.name='';const o=root.querySelector('#idPlib');if(o&&o.options[0].value!=='')o.insertAdjacentHTML('afterbegin','<option value="">Your own</option>');if(o)o.selectedIndex=0;
  b.className=`kps${i%4?'':' b'}${v?' v'+v:''}`;b.setAttribute('aria-label',`Row ${l}, step ${i+1}: ${v===2?'accent':v?'on':'off'}`);save()});
 root.addEventListener('input',e=>{const k={idPgate:'gate',idPvary:'vary',idPhum:'hum'}[e.target.id];if(k){I().kp[k]=+e.target.value;save()}});
 const msg=(t)=>{const el=root.querySelector('#idMsg');if(el){el.textContent=t;clearTimeout(el._t);el._t=setTimeout(()=>el.textContent='',6000)}};
 function hear(list,each=1){const ac=A.ctx(),sd=A.stepDur(),bar=sd*A.BL()*each;stopHear();const part=root.querySelector('#idHearOn')?.value||'ep';
  list.forEach((c,i)=>{HT.push(setTimeout(()=>{const pc=(key()+c.r)%12,ints=A.Q[c.q]||[0,4,7],t=A.ctx().currentTime+.03;const v=part==='bass'?[lowIn(pc,33)]:[lowIn(pc,part==='gtr'?40:43),...A.voice(pc,ints.slice(0,4),part==='gtr'?52:57)];
   A.playEv(part,E(0,v,Math.max(2,A.BL()*each-1),.55),t);const pads=root.querySelectorAll('#idBuild .idchip');pads.forEach((p,j)=>p.classList.toggle('on',j===i&&list===B))},i*bar*1000))});HT.push(setTimeout(()=>root.querySelectorAll('#idBuild .idchip').forEach(p=>p.classList.remove('on')),list.length*bar*1000))}
 const HT=[];function stopHear(){HT.splice(0).forEach(clearTimeout)}
 function hearOne(c){hear([c],.5)}

 function render(){const X=I(),s=S(),mi=minor(),dia=diatonic(mi),an=analyse(),K=X.key,R=X.riff,G=X.gv;
  const pad=(c,sub,why='')=>`<button type="button" class="idpad${MINQ.has(c.q)?' mi':''}" data-r="${c.r}" data-q="${c.q}" title="${esc((why?why+'. ':'')+'Click to hear it and add it to My progression')}"><b>${esc(cname(c))}</b><small>${esc(sub)}</small></button>`;
  const my=s.myprogs||[];
  const rollTxt=an.roll?`<p class="edited">Your piano roll (loop ${'ABCDEFGH'[s.cur]}) sounds like <b>${NN[an.roll.key]} ${an.roll.minor?'minor':'major'}</b>${an.roll.key!==key()||an.roll.minor!==mi?' – not the song\'s key':''}. Chords heard per bar: ${an.roll.chords.map(c=>c?NN[c.r]+(A.SUF[c.q]??''):'–').join(' · ')} <button type="button" class="btn sm" id="idUseRoll">Use these chords</button></p>`:'';
  root.innerHTML=`
  <div class="idgrid">
  ${starterCard()}
  <div class="idcard idwide">
   <h3>Chord assistant</h3>
   <p class="idnow">Your song: <b>${NN[key()]} ${mi?'minor':'major'}</b> · ${an.chords.map(c=>`<span title="${esc(roman(c))}">${esc(cname(c))}</span>`).join(' ')} <small class="edited">(${an.chords.map(c=>roman(c)).join(' – ')})</small> <button type="button" class="btn sm" id="idTakeSong" title="Copy the song's chords into My progression to change them">Edit these chords</button></p>
   ${rollTxt}
   <div class="idrows">
    <div><div class="idlbl">Chords in ${NN[key()]} ${mi?'minor':'major'}</div><div class="idpads">${dia.map(d=>pad(d.t,roman(d.t))).join('')}</div></div>
    <div><div class="idlbl">With sevenths</div><div class="idpads">${dia.map(d=>pad(d.s,roman(d.s))).join('')}</div></div>
    <div><div class="idlbl">Colour and borrowed chords</div><div class="idpads">${COLOR[mi?'min':'maj'].map(([r,q,why])=>pad({r,q},roman({r,q}),why)).join('')}</div></div>
   </div>
   <div class="idbuild"><div class="idlbl">My progression <small class="edited">one chord per bar · click a chord to remove it</small></div>
    <div id="idBuild" class="idchips">${B.length?B.map((c,i)=>`<button type="button" class="idchip" data-i="${i}" title="Remove">${esc(cname(c))}<small>${esc(roman(c))}</small></button>`).join(''):'<span class="edited">Click chords above, pick a mood, or Edit these chords.</span>'}</div>
    <div class="bar idbar">
     <button type="button" class="btn sm" id="idHear">Listen</button><button type="button" class="btn sm" id="idStopHear">Stop</button>
     ${sel('idHearOn',[['ep','Keys'],['gtr','Rhythm guitar'],['bass','Bass'],['harp','Lead'],['vox','Voices']],'ep','Hear on')}
     <button type="button" class="btn sm" id="idUndoChip">Remove last</button><button type="button" class="btn sm" id="idClear">Clear</button>
     <label class="ctl"><span>Name</span><input id="idName" maxlength="24" value="${esc(s.idea.bname||'Verse')}" autocomplete="off"></label>
     <button type="button" class="btn" id="idUse" title="Saves it as My chords: name, and the band plays it">Use in the band</button>
    </div>
    ${my.length?`<p class="edited">Saved: ${my.map(p=>`<span class="idsaved">${esc(p.n)} <button type="button" class="btn sm" data-load="${esc(p.n)}">Edit</button><button type="button" class="btn sm" data-del="${esc(p.n)}" aria-label="Delete ${esc(p.n)}">✕</button></span>`).join(' ')} · pick one per section in Song parts.</p>`:''}
   </div>
   <div class="idrows">
    <div><div class="idlbl">What could come next${B.length?' after '+esc(cname(B[B.length-1])):''}</div><div class="idpads">${nextFor(B[B.length-1]||an.chords[an.chords.length-1]||{r:0,q:'maj'}).map(n=>pad(n,roman(n),n.why)).join('')}</div></div>
   </div>
   <div class="bar idbar">
    ${sel('idMood',[['','Ready-made progressions by mood…'],...MOODS[mi?'min':'maj'].map(([n,r])=>[n,n+' ('+r+')'])],'','Mood')}
    ${sel('idMod',[['','Change key…'],...MODS.map(([id,l])=>[id,l])],'','Key change','Modulation: the chords that lead smoothly into a new key')}
    <span id="idModTxt" class="edited"></span>
   </div>
  </div>

  <div class="idcard">
   <h3>Playing styles</h3>
   <p class="edited">How each part plays the chords. They follow every chord change, and your choice wins over the band's style.</p>
   ${BN().map(b=>sel('idSty-'+b.id,styList(b.id),X.sty[b.id]||'',b.n)).join('')}
   <button type="button" class="btn sm" id="idStyOff">All parts back to the band's style</button>
  </div>

  <div class="idcard">
   <h3>Melody and riff ideas</h3>
   <div class="idform">
   ${sel('idRpart',[['harp','Lead'],['ep','Keys'],['gtr','Rhythm guitar'],['bass','Bass'],['vox','Voices']],R.part,'Part')}
   ${sel('idRkind',[['melody','Melody (follows the key)'],['hook','Hook (short and catchy)'],['riff','Riff (moves with each chord)']],R.kind,'Kind')}
   ${sel('idRscale',SCALE_NAMES,R.scale,'Scale')}
   ${sel('idRrhy',[['free','Free'],['straight','Straight eighths'],['sync','Syncopated'],['triplet','Triplets'],['euclid','Euclidean']],R.rhy,'Rhythm')}
   ${R.rhy==='euclid'?rng('idRek',1,16,R.ek,'Hits')+rng('idRen',2,16,R.en,'Steps'):''}
   ${rng('idRdens',0,100,R.dens,'Density')}
   ${sel('idRrange',[['narrow','Narrow'],['normal','Normal'],['wide','Wide']],R.range,'Range')}
   ${sel('idRlen',[['short','Short, detached'],['mixed','Mixed'],['long','Long, legato']],R.len,'Note lengths')}
   ${sel('idRcont',[['arch','Arch (up, then down)'],['rise','Rising'],['fall','Falling'],['wave','Wave'],['free','Free']],R.contour,'Shape')}
   ${rng('idRrep',0,100,R.rep,'Repetition')}
   ${sel('idRbars',[[1,'1 bar'],[2,'2 bars'],[4,'4 bars']],R.bars,'Phrase')}
   <label class="chk"><input type="checkbox" id="idRct"${R.ct?' checked':''}> Chord tones on the beats</label>
   </div>
   <div class="bar idbar"><button type="button" class="btn" id="idRnew">New idea</button><button type="button" class="btn sm${X.sty[R.part]==='idea'?' on':''}" id="idRplay" aria-pressed="${X.sty[R.part]==='idea'}">${X.sty[R.part]==='idea'?'Playing in the band':'Play it in the band'}</button><button type="button" class="btn sm" id="idRroll" title="Writes 4 bars into the piano roll of this loop (Ctrl+Z undoes it)">Write to piano roll</button><button type="button" class="btn sm" id="idRmidi">Save MIDI</button></div>
   <p class="edited">Idea number ${R.seed}. Same number, same settings: same idea.</p>
  </div>

  <div class="idcard">
   <h3>One-finger chords and arpeggiator</h3>
   <p class="edited">For the Keyboard (mouse, computer keys, MIDI keyboard).</p>
   <div class="idform">
   ${sel('idKmode',[['off','Off: one key, one note'],['key','Chords in the key (each key its own chord)'],['pads','My progression on the white keys']],K.mode,'Each key plays','My progression on the white keys: C plays the first chord, D the second and so on (or the song\'s chords when My progression is empty)')}
   ${sel('idKext',[['triad','Triad'],['7','Seventh'],['9','Ninth'],['add9','Add 9'],['sus4','Sus4'],['sus2','Sus2'],['power','Power chord']],K.ext,'Chord')}
   ${sel('idKvoi',[['close','Close'],['open','Open'],['drop2','Drop 2 (jazz)'],['spread','Wide, two hands']],K.voi,'Voicing')}
   <label class="chk"><input type="checkbox" id="idKlead"${K.lead?' checked':''}> Smooth voice leading</label>
   <label class="chk"><input type="checkbox" id="idKbass"${K.bass?' checked':''}> Add a bass note</label>
   ${rng('idKstrum',0,80,K.strum,'Strum ms')}
   ${rng('idKhum',0,100,K.hum,'Humanize %','Small differences in time and strength between the notes of the chord')}
   ${sel('idKarp',[['off','Off'],['on','On (while keys are held)'],['latch','Latch (keeps playing)']],K.arp,'Arpeggiator')}
   ${sel('idKpat',[['up','Up'],['down','Down'],['updown','Up and down'],['downup','Down and up'],['conv','Converge (outside in)'],['played','As played'],['random','Random'],['chord','Whole chord, repeated']],K.pat,'Pattern')}
   ${sel('idKrate',[['4','Quarters'],['2','Eighths'],['2t','Eighth triplets'],['1','Sixteenths'],['1t','Sixteenth triplets'],['0.5','Thirty-seconds']],K.rate,'Speed')}
   ${sel('idKoct',[[1,'1 octave'],[2,'2 octaves'],[3,'3 octaves'],[4,'4 octaves']],K.oct,'Range')}
   ${rng('idKgate',10,120,K.gate,'Note length %')}
   ${sel('idKrhy',[['all','Every step'],['dotted','Skip every 3rd'],['skip','Skip every 4th'],['euclid','Euclidean']],K.rhy,'Rhythm')}
   ${K.rhy==='euclid'?rng('idKek',1,16,K.ek,'Hits')+rng('idKen',2,16,K.en,'Steps'):''}
   ${sel('idKacc',[['none','None'],['beats','On the beats'],['first','First note of the pattern']],K.acc,'Accent')}
   </div>
   <div class="bar idbar"><button type="button" class="btn sm" id="idKstop">Stop arpeggio</button><button type="button" class="btn sm" id="idKshow">Show the Keyboard</button><span id="idKeyNow" class="edited"></span></div>
  </div>

  ${kpCard(X.kp)}

  <div class="idcard idwide">
   <h3>Groove generator</h3>
   <p class="edited">The beat changes itself as it plays, like a drummer. Your beat stays as you wrote it.</p>
   <div class="idform">
   ${sel('idGon',[['0','Off'],['1','On']],G.on?'1':'0','Vary the beat')}
   ${rng('idGden',-100,100,G.den,'Density','Fewer hits (−) or more hits (+)')}
   ${rng('idGvary',0,100,G.vary,'Variation','How much moves and changes sound')}
   ${rng('idGghost',0,100,G.ghost,'Ghost notes')}
   ${rng('idGflam',0,100,G.flam,'Flams')}
   ${rng('idGdyn',0,100,G.dyn,'Dynamics','How much the hits vary in strength')}
   ${sel('idGevery',[[1,'Every bar'],[2,'Every 2 bars'],[4,'Every 4 bars'],[8,'Every 8 bars']],G.every,'New variation')}
   <label class="chk"><input type="checkbox" id="idGkeep"${G.keep?' checked':''}> Keep kick on 1 and the backbeat</label>
   </div>
   <div class="bar idbar"><button type="button" class="btn sm" id="idGnew">Another variation (${G.seed})</button><button type="button" class="btn sm" id="idGwrite" title="Writes one bar of the variation into the current drum loop (Ctrl+Z undoes it)">Write into loop ${'ABCDEFGH'[s.cur]}</button></div>
   <h3 class="idh2">Euclidean rhythms</h3>
   <p class="edited">Spreads a number of hits as evenly as possible over a number of steps. Steps other than 16 make a pattern that drifts against the bar (polyrhythm).</p>
   <div id="idEu">${(X.eu||[]).map((e,i)=>{const p=euclid(e.k,e.n,e.rot);return `<div class="ideu" data-i="${i}"><label class="chk"><input type="checkbox" data-eu="on"${e.on?' checked':''}> On</label>
     <label class="ctl"><span>Drum</span><select data-eu="tr">${A.TRACKS.map(t=>`<option value="${t.id}"${t.id===e.tr?' selected':''}>${esc(t.n)}</option>`).join('')}</select></label>
     <label class="ctl"><span>Hits <b>${e.k}</b></span><input type="range" min="1" max="${e.n}" value="${e.k}" data-eu="k"></label>
     <label class="ctl"><span>Steps <b>${e.n}</b></span><input type="range" min="2" max="16" value="${e.n}" data-eu="n"></label>
     <label class="ctl"><span>Rotate <b>${e.rot}</b></span><input type="range" min="0" max="${e.n-1}" value="${e.rot}" data-eu="rot"></label>
     <label class="ctl"><span>Accent</span><select data-eu="acc"><option value="none"${e.acc==='none'?' selected':''}>None</option><option value="first"${e.acc==='first'?' selected':''}>First hit</option><option value="alt"${e.acc==='alt'?' selected':''}>Every other hit</option></select></label>
     <div class="eumap" aria-label="Pattern">${p.map(h=>`<i class="${h?'h':''}"></i>`).join('')}</div>
     <button type="button" class="btn sm" data-euw="${i}" title="Writes it into this drum track of the current loop (Ctrl+Z undoes it)">Into the beat</button><button type="button" class="btn sm" data-eud="${i}" aria-label="Remove layer">✕</button></div>`}).join('')}</div>
   <div class="bar idbar"><button type="button" class="btn sm" id="idEuAdd">Add a Euclidean layer</button>${sel('idEuTpl',[['','Classic patterns…'],['3,8','3 of 8: tresillo'],['5,8','5 of 8: cinquillo'],['5,16','5 of 16: bossa'],['7,16','7 of 16: samba feel'],['4,12','4 of 12: 12/8 pulse'],['5,12','5 of 12: West African bell'],['7,12','7 of 12: bell pattern'],['3,4','3 of 4: drifting'],['5,13','5 of 13: odd cycle']],'','Start from')}</div>
  </div>
  </div>
  <p id="idMsg" class="edited" role="status"></p>`;
  root.querySelectorAll('select[data-sti]').forEach(el=>{const src=document.getElementById(el.dataset.sti==='drums'?'kit':'snd-'+el.dataset.sti);if(src)el.value=src.value}); /* the Parts grid shows the instrument each part really plays (copied options lose the picked one: every row read "Acoustic steel", Dary 20 Dec) */
 }


 /* ---------- song starters and starter melodies (src/starters.js) ---------- */
 const tr=()=>{const k=key();return k>6?k-12:k}; /* C-based ideas moved to the song's key, staying near the written octave */
 const PARTS=()=>[['drums','Drums'],...BN().map(b=>[b.id,b.n])];
 const chordTxt=x=>x.ch.map(c=>NN[(key()+c.r)%12]+(A.SUF[c.q]??'')).join(' ');
 /* play ideas one after another (each 4 bars) on the real instruments: chords on Keys, root on Bass, melody on the chosen part */
 function hearIdeas(list,part,tag){stopHear();if(A.playing())A.stop();const sd=A.stepDur(),off=tr();let b0=0;
  list.forEach(x=>{for(let b=0;b<4;b++){const bar=b0+b,c=x.ch[b],pc=(key()+c.r)%12,ints=A.Q[c.q]||[0,4,7],notes=x.mel.filter(n=>Math.floor(n.s/16)===b);
   HT.push(setTimeout(()=>{const t=A.ctx().currentTime+.05;A.playEv('ep',E(0,A.voice(pc,ints.slice(0,4),55),15,.42),t);A.playEv('bass',E(0,[lowIn(pc,33)],15,.6),t);
    notes.forEach(n=>A.playEv(part,E(0,[n.m+off],n.d,.8),t+(n.s%16)*sd));root.querySelectorAll('[data-playing]').forEach(el=>el.toggleAttribute('data-on',el.dataset.playing===tag))},bar*16*sd*1000))}b0+=4});
  HT.push(setTimeout(()=>root.querySelectorAll('[data-playing]').forEach(el=>el.removeAttribute('data-on')),b0*16*sd*1000))}
 const rollOf=(x,id)=>x.mel.map(n=>({s:n.s,m:n.m+tr()+(id==='bass'?-24:0),d:n.d,v:.8}));
 function keepProg(n,x){const s=S();n=n.slice(0,24);s.myprogs=(s.myprogs||[]).filter(p=>p.n!==n);s.myprogs.push({n,s:x.prog,minor:x.minor});return 'My chords: '+n}
 /* Load: genre drums and band, tempo, verse + chorus with their own chords and melody, song mode on. One Ctrl+Z step. */
 function loadSong(i){const [n,,dg,bpm,vn,cn]=SONGS[i],v=idea(vn),c=idea(cn),s=S(),X=I();stopHear();if(A.playing())A.stop();
  /* a starter is the whole song (Dary 20 Dec: Load gave "en olyssningsbar kakafoni"): whatever else plays or bends the band stops first.
     Other songs, remixes, stems and Live stop; a song's or remix's chords no longer replace the starter's; the Timeline stops gating parts. Saved songs, loops and instruments stay. */
  try{window.__songBand?.on?.()&&window.__songBand.off()}catch(x){}try{window.__songStop?.()}catch(x){}
  try{window.__p16desks?.forEach(d=>{try{if(d.playing())d.stop()}catch(x){}})}catch(x){}try{if(window.__stemSrc?.playing?.())window.__stemSrc.stop()}catch(x){}
  try{if(window.__live?.on)document.getElementById('lvOn')?.click()}catch(x){}
  if(window.__p16chord&&!/^bounce:/.test(window.__p16chordSig||'')){window.__p16chord=null;window.__p16chordSig=''}
  if(s.tl?.on)s.tl.on=false;s.form='A';
  Object.keys(s.bon).forEach(id=>{s.bon[id]=false});X.sty={}; /* the genre's band recipe below says which parts play, nothing left over from the last starter (extra instruments and playing styles too) */
  const ps=document.getElementById('preset');if(ps&&[...ps.options].some(o=>o.value===dg)){ps.value=dg;ps.dispatchEvent(new Event('change'))}
  const gb=!!s.bon.gtrb; /* rock, punk and metal recipes bring a second guitar instead of keys */
  for(const [id,v] of Object.entries(SINST[n]||{})){const el=document.getElementById('snd-'+id);if(el&&[...el.options].some(o=>o.value===v)&&el.value!==v){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}} /* the starter's own instruments, through the band's own pickers (amps follow) */
  const bi=document.getElementById('bpm');if(bi){bi.value=bpm;bi.dispatchEvent(new Event('input'))}else s.bpm=bpm;
  const pv=keepProg(n+' verse',v),pc=keepProg(n+' chorus',c);
  const pat=s.pat.map(r=>r.slice()),cho=pat.map(r=>r.slice()),ci=A.TIX.crash;if(ci!=null)cho[ci][0]=2; /* the chorus opens with a crash */
  s.loops[0]=pat;s.loops[1]=cho;s.cur=0;s.pat=s.loops[0];
  s.roll=s.roll||{};s.roll[0]={harp:rollOf(v,'harp')};s.roll[1]={harp:rollOf(c,'harp')};
  s.band=true;s.dmute=false;Object.keys(s.bon).forEach(id=>{s.bon[id]=false});Object.assign(s.bon,{bass:true,gtr:true,ep:!gb,gtrb:gb,harp:true});
  const bars=secBars(bpm);s.arr=[{name:'Verse',loop:0,bars,bv:'1',prog:pv},{name:'Chorus',loop:1,bars,bv:'3',prog:pc}];s.song=true;s.useArr=true;
  X.st.song=n;A.refresh();A.setProg(pv);A.progOpts();A.drawDrums();A.rollDraw();window.dispatchEvent(new Event('p16-band'));save();render();A.start();
  msg(`"${n}" is loaded: ${bars*2} bars, about ${Math.round(bars*2*240/bpm)} s. Switch parts on and off and pick instruments below. Ctrl+Z undoes it.`)}
 /* a starter melody into the piano roll of this loop, and its chords to the band */
 function useMelody(nm){const x=idea(nm),s=S(),id=I().st.mpart||'harp';stopHear();
  s.roll=s.roll||{};const L=s.roll[s.cur]=s.roll[s.cur]||{};L[id]=rollOf(x,id);const pg=keepProg(nm,x);
  if(!s.bon[id]){s.bon[id]=true;s.band=true;window.dispatchEvent(new Event('p16-band'))}A.refresh();A.setProg(pg);A.progOpts();A.rollDraw();save();render();
  msg(`"${nm}" is in the piano roll, loop ${'ABCDEFGH'[s.cur]}, and the band plays its chords ("My chords: ${nm}"). Ctrl+Z undoes it.`)}
 window.__ideasUse={song:i=>loadSong(i),melody:(n,part)=>{const X=I();X.st.mpart=part||'harp';useMelody(n)}}; /* the Workflow view (src/workflow.js) starts from the same starters and melodies */
 function midiOf(list,name){const mid=new Midi(),bpm=S().bpm,sd=60/bpm/4,off=tr();mid.header.setTempo(bpm);
  const m=mid.addTrack(),ch=mid.addTrack(),bs=mid.addTrack();m.name='Melody';ch.name='Chords';bs.name='Bass';
  list.forEach((x,k)=>{const t0=k*64*sd;x.mel.forEach(n=>m.addNote({midi:n.m+off,time:t0+n.s*sd,duration:Math.max(.05,n.d*sd*.95),velocity:.8}));
   x.ch.forEach((c,b)=>{const pc=(key()+c.r)%12,ints=A.Q[c.q]||[0,4,7];A.voice(pc,ints.slice(0,4),55).forEach(q=>ch.addNote({midi:q,time:t0+b*16*sd,duration:16*sd*.98,velocity:.5}));
    [0,8].forEach(st=>bs.addNote({midi:lowIn(pc,33),time:t0+(b*16+st)*sd,duration:7*sd,velocity:.7}))})});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([mid.toArray()],{type:'audio/midi'}));a.download=`pulse16-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.mid`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);msg(`Saved "${name}" as MIDI (melody, chords, bass) in ${NN[key()]}. Drag it into any music program.`)}
 function partOn2(id){const s=S();return id==='drums'?!s.dmute:!!(s.band&&s.bon[id])}
 function togglePart(id){if(id==='drums'){document.getElementById('dmute')?.click()}else{const s=S();if(!s.band&&!s.bon[id]){s.band=true}const b=document.querySelector(`#players [data-bo="${id}"]`);if(b&&s.band)b.click();else{s.bon[id]=!s.bon[id];A.refresh();save()}}setTimeout(render,30)}
 const FAMG={tango:'Tango',waltz:'Waltz',march:'March',disco:'Disco',bossa:'Bossa nova',blues:'Blues',rock:'Rock',punk:'Punk',postpunk:'Post-punk',metal:'Metal',pop:'Pop',funk:'Funk',hiphop:'Hip hop',rnb:'Soul',jazz:'Jazz',dance:'Dance',reggae:'Reggae',heartland:'Rock',finnpop:'Pop',abba:'Disco',motown:'Soul',elo:'Pop',floyd:'Rock',hendrix:'Rock',gated80s:'Synth-pop'}; /* the melody genre follows the app's genre until you pick one (Dary 19 Dec: tango had none) */
 function starterCard(){const X=I(),s=S(),T=X.st,g=T.g,list=SONGS.map((r,i)=>[r,i]).filter(([r])=>!g||r[1]===g),mg=T.mg&&GENRES.includes(T.mg)?T.mg:(GENRES.includes(FAMG[A.fam?.()])?FAMG[A.fam()]:GENRES[0]),mel=STARTERS.filter(r=>r[0]===mg).map(starter);
  const arr=s.song&&s.useArr&&s.arr?.length?s.arr:null;
  const srcSel=id=>document.getElementById(id==='drums'?'kit':'snd-'+id);
  const rows=PARTS().map(([id,nm])=>{const src=srcSel(id),on=partOn2(id);return `<div class="strow${on?'':' off'}"><button type="button" class="pon${on?' on':''}" data-stp="${id}" aria-pressed="${on}" aria-label="${esc(nm)} on or off"></button><b>${esc(nm)}</b>
   ${src?`<select data-sti="${id}" aria-label="${esc(nm)} ${id==='drums'?'drum kit':'instrument'}">${src.innerHTML}</select>`:''}
   ${id!=='drums'?`<select data-sts="${id}" aria-label="${esc(nm)} playing style">${styList(id).map(([a,b])=>`<option value="${esc(a)}"${(X.sty[id]||'')===a?' selected':''}>${esc(b)}</option>`).join('')}</select>`:'<span></span>'}
   <span class="stcells">${(arr||[{name:'Loop '+'ABCDEFGH'[s.cur],bars:4}]).map(x=>`<i style="flex:${x.bars}" class="${on?'on':''}" title="${esc(x.name)} · ${x.bars} bars">${esc(x.name)}</i>`).join('')}</span></div>`}).join('');
  return `<div class="idcard idwide idstart">
   <h3>Song starters</h3>
   <p class="edited">Ready-made songs of about 30 seconds with drums, bass, chords and a melody. Listen, Load one, then switch parts on and off and pick their instruments and playing styles. It plays in ${NN[key()]} (change the key at the top). Ctrl+Z undoes a Load.</p>
   <div class="bar idbar">${sel('idStG',[['','All genres'],...GENRES.filter(x=>SONGS.some(r=>r[1]===x)).map(x=>[x,x])],g||'','Genre')}</div>
   <div class="sttiles">${list.map(([r,i])=>{const v=idea(r[4]),c=idea(r[5]);return `<div class="sttile${T.song===r[0]?' cur':''}" data-playing="s${i}"><b>${esc(r[0])}</b><small>${esc(r[1])} · ${r[3]} BPM · ${v.minor?'minor':'major'}</small><small class="stch">Verse ${esc(chordTxt(v))} · Chorus ${esc(chordTxt(c))}</small>
    <span class="stbtn"><button type="button" class="btn sm" data-sth="${i}">Listen</button><button type="button" class="btn sm" data-stl="${i}" title="Loads drums, band, tempo, chords and melody as a song (Ctrl+Z undoes it)">Load</button><button type="button" class="btn sm" data-stm="${i}">MIDI</button></span></div>`}).join('')}</div>
   <div class="bar idbar"><button type="button" class="btn sm" id="idStStop">Stop listening</button><span class="edited">${T.song?`Loaded: <b>${esc(T.song)}</b>`:''}</span></div>
   <h3 class="idh2">Parts</h3>
   <p class="edited">Each row is a part of the band. ${arr?'The blocks are the song’s sections (Song parts).':'Load a starter to get verse and chorus here.'}</p>
   <div class="strows">${rows}</div>
   <h3 class="idh2">Starter melodies</h3>
   <p class="edited">Four-bar melodies with their chords, by genre. Use writes the melody into the piano roll of loop ${'ABCDEFGH'[s.cur]} and gives the band its chords.</p>
   <div class="bar idbar">${sel('idStMg',GENRES.map(x=>[x,x]),mg,'Genre')}${sel('idStMp',[['harp','Lead'],['ep','Keys'],['bass','Bass']],T.mpart||'harp','Melody on')}</div>
   <div class="sttiles">${mel.map(x=>`<div class="sttile" data-playing="m${esc(x.n)}"><b>${esc(x.n)}</b><small>${esc(x.feel)} · ${x.minor?'minor':'major'} · ${x.bpm} BPM</small><small class="stch">${esc(chordTxt(x))}</small>
    <span class="stbtn"><button type="button" class="btn sm" data-smh="${esc(x.n)}">Listen</button><button type="button" class="btn sm" data-smu="${esc(x.n)}" title="Into the piano roll of this loop, chords to the band (Ctrl+Z undoes it)">Use</button><button type="button" class="btn sm" data-smm="${esc(x.n)}">MIDI</button></span></div>`).join('')}</div>
  </div>`}

 /* ---------- events ---------- */
 const setStyle=(id,v)=>{const X=I();if(v)X.sty[id]=v;else delete X.sty[id];A.refresh();save()};
 const partOn=id=>{const s=S();if(!s.bon[id]){s.bon[id]=true;s.band=true;A.refresh();save();window.dispatchEvent(new Event('p16-band'));return true}return false};
 function useBuilder(){if(!B.length)return msg('Add some chords first.');const s=S(),n=(root.querySelector('#idName')?.value||'Verse').trim().slice(0,24)||'Verse';s.myprogs=(s.myprogs||[]).filter(p=>p.n!==n);s.myprogs.push({n,s:enc(B),minor:minor()});s.idea.bname=n;A.setProg('My chords: '+n);A.progOpts();msg(`The band now plays "My chords: ${n}". Change it any time under Chords.`);render()}
 function writeRoll(){const X=I(),id=X.riff.part;if(!['harp','bass','ep'].includes(id))return msg('The piano roll has Lead, Bass and Keys. Pick one of those parts to write it there.');
  const s=S();s.roll=s.roll||{};const L=s.roll[s.cur]=s.roll[s.cur]||{};const N=[];const bl=A.BL();
  for(let b=0;b<4;b++){const c=A.chordAt(b),pc=(key()+c.r)%12,ints=A.Q[c.q]||[0,4,7];ideaBar(id,b,{pc,ints,th:ints[1],sev:ints[3]??10,bl}).forEach(e=>e.n.forEach(m=>N.push({s:Math.round(b*16+e.s),m,d:Math.max(1,Math.round(e.d)),v:Math.round(e.v*100)/100})))}
  L[id]=N.filter(n=>n.s<64).map(n=>({...n,d:Math.min(n.d,64-n.s)}));save();A.rollDraw();window.__win?.show?.('roll');msg(`Written into the piano roll, loop ${'ABCDEFGH'[s.cur]} (${N.length} notes). Ctrl+Z undoes it.`)}
 function saveMidi(){const X=I(),id=X.riff.part,mid=new Midi(),bpm=S().bpm,sd=60/bpm/4,bl=A.BL(),bars=Math.max(4,A.prog().length,X.riff.bars|0);mid.header.setTempo(bpm);
  const tr=mid.addTrack();tr.name='Idea – '+(A.BAND.find(b=>b.id===id)?.n||id);const ch=mid.addTrack();ch.name='Chords';
  for(let b=0;b<bars;b++){const c=A.chordAt(b),pc=(key()+c.r)%12,ints=A.Q[c.q]||[0,4,7];
   ideaBar(id,b,{pc,ints,th:ints[1],sev:ints[3]??10,bl}).forEach(e=>e.n.forEach(m=>tr.addNote({midi:m,time:(b*bl+e.s)*sd,duration:Math.max(.05,e.d*sd*.95),velocity:e.v})));
   A.voice(pc,ints.slice(0,4),55).forEach(m=>ch.addNote({midi:m,time:b*bl*sd,duration:bl*sd*.98,velocity:.5}))}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([mid.toArray()],{type:'audio/midi'}));a.download=`pulse16-idea-${X.riff.seed}.mid`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);msg('Saved as a MIDI file with the idea and the chords. Drag it into any music program.')}
 root.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const X=I(),s=S();
  if(t.classList.contains('idpad')){const c={r:+t.dataset.r,q:t.dataset.q};hearOne(c);if(B.length<16){B.push(c);render()}else msg('My progression holds 16 chords.');return}
  if(t.classList.contains('idchip')){B.splice(+t.dataset.i,1);render();return}
  if(t.dataset.load){const p=(s.myprogs||[]).find(x=>x.n===t.dataset.load);if(p){B=parse(p.s);s.idea.bname=p.n;render()}return}
  if(t.dataset.del){const n=t.dataset.del;s.myprogs=(s.myprogs||[]).filter(p=>p.n!==n);if(s.prog==='My chords: '+n){const mi=minor();A.setProg(mi?'Minor i–VI–III–VII':'Pop I–V–vi–IV')}(s.arr||[]).forEach(x=>{if(x.prog==='My chords: '+n)delete x.prog});A.progOpts();save();render();return}
  if(t.dataset.euw!=null){const e2=X.eu[+t.dataset.euw],i=A.TIX[e2.tr],p=euclid(e2.k,e2.n,e2.rot),bl=A.BL();if(i==null)return;s.pat[i]=s.pat[i].map((_,k)=>k<bl&&p[k%e2.n]?(e2.acc==='first'&&k%e2.n===p.findIndex(Boolean)?2:1):0);if(s.loops)s.loops[s.cur]=s.pat;A.drawDrums();save();msg(`Written into ${A.TRACKS[i].n}, loop ${'ABCDEFGH'[s.cur]}${16%e2.n?' (the first 16 steps of a cycle that does not fit the bar)':''}. Ctrl+Z undoes it.`);return}
  if(t.dataset.eud!=null){X.eu.splice(+t.dataset.eud,1);save();render();return}
  if(t.dataset.stg!=null){X.st.g=t.dataset.stg;save();render();return}
  if(t.dataset.sth!=null){const r=SONGS[+t.dataset.sth];hearIdeas([idea(r[4]),idea(r[5])],'harp','s'+t.dataset.sth);return}
  if(t.dataset.stl!=null){loadSong(+t.dataset.stl);return}
  if(t.dataset.stm!=null){const r=SONGS[+t.dataset.stm];midiOf([idea(r[4]),idea(r[5])],r[0]);return}
  if(t.dataset.stp){togglePart(t.dataset.stp);return}
  if(t.dataset.smh){hearIdeas([idea(t.dataset.smh)],X.st.mpart||'harp','m'+t.dataset.smh);return}
  if(t.dataset.smu){useMelody(t.dataset.smu);return}
  if(t.dataset.smm){midiOf([idea(t.dataset.smm)],t.dataset.smm);return}
  if(t.id==='idStStop'){stopHear();root.querySelectorAll('[data-playing]').forEach(el=>el.removeAttribute('data-on'));return}
  switch(t.id){
   case 'idTakeSong':B=analyse().chords.slice(0,16);render();break;
   case 'idUseRoll':{const r=analyse().roll;if(r){B=r.chords.filter(Boolean).map(c=>({r:((c.r-key())%12+12)%12,q:c.q}));render()}break}
   case 'idHear':if(B.length)hear(B);else hear(analyse().chords);break;
   case 'idStopHear':stopHear();break;
   case 'idUndoChip':B.pop();render();break;
   case 'idClear':B=[];render();break;
   case 'idUse':useBuilder();break;
   case 'idStyOff':X.sty={};A.refresh();save();render();msg('Every part plays the band\'s own style again.');break;
   case 'idRnew':X.riff.seed=(X.riff.seed|0)+1;A.refresh();save();render();if(!A.playing()&&X.sty[X.riff.part]==='idea')A.start();break;
   case 'idRplay':{const id=X.riff.part,on=X.sty[id]!=='idea';setStyle(id,on?'idea':'');let extra='';if(on&&partOn(id))extra=' The part was off, so it is switched on.';if(on&&!A.playing())A.start();render();msg(on?`${A.BAND.find(b=>b.id===id).n} plays the idea and follows the chords.${extra}`:'Back to the band\'s own part.');break}
   case 'idRroll':writeRoll();break;
   case 'idRmidi':saveMidi();break;
   case 'idKstop':ARP.held=[];ARP.latched=false;break;
   case 'idPstop':KP.stop();break;
   case 'idPshow':window.__win?.show?.('kb');break;
   case 'idPclear':X.kp.steps=X.kp.steps.map(()=>[]);X.kp.name='';save();render();break;
   case 'idPnew':X.kp.seed=(X.kp.seed|0)+1;save();msg('New variations of the same phrase. Hold a key to hear them.');break;
   case 'idKshow':window.__win?.show?.('kb');break;
   case 'idGnew':X.gv.seed=(X.gv.seed|0)+1;if(!X.gv.on)X.gv.on=true;save();render();if(!A.playing())A.start();break;
   case 'idGwrite':{const bl=A.BL(),was=X.gv.on;X.gv.on=true;const pat=s.pat.map(r=>r.slice()),np=pat.map(r=>r.map(()=>0));for(let st=0;st<bl;st++)window.__ideaDrums(pat.map((r,i)=>[i,r[st]]).filter(x=>x[1]&&!s.mute[x[0]]),st,0,pat).forEach(([i,v,,fl,dt])=>{if(dt||fl)return;np[i][st]=v>=.9?2:1});X.gv.on=was;s.pat=np.map((r,i)=>s.mute[i]?pat[i]:r);if(s.loops)s.loops[s.cur]=s.pat;A.drawDrums();save();msg(`One bar of the variation is now loop ${'ABCDEFGH'[s.cur]}. Ctrl+Z brings the old beat back.`);break}
   case 'idEuAdd':X.eu.push({on:true,tr:'rim',k:3,n:8,rot:0,acc:'none'});save();render();if(!A.playing())A.start();break}
 });
 root.addEventListener('input',e=>{const t=e.target,X=I();const v=t.type==='range'?+t.value:t.value;const lab=root.querySelector('#'+t.id+'V');if(lab)lab.textContent=v;
  const R={idRdens:'dens',idRrep:'rep',idRek:'ek',idRen:'en'}[t.id],K={idKstrum:'strum',idKhum:'hum',idKgate:'gate',idKek:'ek',idKen:'en'}[t.id],G={idGden:'den',idGvary:'vary',idGghost:'ghost',idGflam:'flam',idGdyn:'dyn'}[t.id];
  if(R){X.riff[R]=v;A.refresh();save()}else if(K){X.key[K]=v;save()}else if(G){X.gv[G]=v;save()}
  if(t.dataset.eu&&t.type==='range'){const i=+t.closest('.ideu').dataset.i,e2=X.eu[i];e2[t.dataset.eu]=v;if(e2.k>e2.n)e2.k=e2.n;if(e2.rot>=e2.n)e2.rot=0;const b=t.closest('label').querySelector('b');if(b)b.textContent=v;const p=euclid(e2.k,e2.n,e2.rot),mp=t.closest('.ideu').querySelector('.eumap');if(mp)mp.innerHTML=p.map(h=>`<i class="${h?'h':''}"></i>`).join('');save()}});
 root.addEventListener('change',e=>{const t=e.target,X=I(),v=t.type==='checkbox'?t.checked:t.value;
  if(t.id.startsWith('idSty-')){setStyle(t.id.slice(6),v);render();if(v&&!A.playing())msg('Press Play to hear it.');return}
  if(t.dataset.sts){setStyle(t.dataset.sts,v);render();return}
  if(t.dataset.sti){const src=document.getElementById(t.dataset.sti==='drums'?'kit':'snd-'+t.dataset.sti);if(src){src.value=v;src.dispatchEvent(new Event('input',{bubbles:true}));src.dispatchEvent(new Event('change',{bubbles:true}))}setTimeout(render,50);return}
  if(t.id==='idStG'){X.st.g=v;save();render();return} /* genre filter is a drop-down (Dary dislikes rows of pill buttons) */
  if(t.id==='idStMg'){X.st.mg=v;save();render();return}
  if(t.id==='idStMp'){X.st.mpart=v;save();return}
  const R={idRpart:'part',idRkind:'kind',idRscale:'scale',idRrange:'range',idRlen:'len',idRcont:'contour',idRrhy:'rhy',idRbars:'bars',idRct:'ct'}[t.id];
  if(R){X.riff[R]=R==='bars'?+v:v;A.refresh();save();if(['part','rhy'].includes(R))render();return}
  const K={idKmode:'mode',idKext:'ext',idKvoi:'voi',idKlead:'lead',idKbass:'bass',idKarp:'arp',idKpat:'pat',idKrate:'rate',idKoct:'oct',idKrhy:'rhy',idKacc:'acc'}[t.id];
  const KQ={idPmode:'mode',idPlatch:'latch',idPrate:'rate',idPsrc:'src',idPlock:'lock',idPsty:'sty',idPph:'ph',idPfrom:'from'}[t.id];
  if(KQ){X.kp[KQ]=KQ==='rate'||KQ==='ph'?+v:v;KP.stop();if(KQ==='sty')X.kp.ph=0;if(KQ==='mode'&&v!=='off'){X.key.arp='off';ARP.held=[]}save();if(['mode','sty'].includes(KQ))render();if(KQ==='mode'&&v!=='off')msg('Hold a key on the Keyboard to hear it. Start the band to play along in time.');return}
  if(t.id==='idPlib'){const x=PATTERNS.find(p=>p[0]===v);if(x){Object.assign(X.kp,loadPat(x));save();render()}return}
  if(t.id==='idPlen'){const n=+v,o=X.kp.steps;X.kp.steps=[...Array(n)].map((_,i)=>(o[i]||o[i%o.length]||[]).map(s=>s.slice()));X.kp.name='';save();render();return}
  if(K==='arp'&&v!=='off'&&X.kp.mode!=='off'){X.kp.mode='off';KP.stop();X.key.arp=v;save();render();return}
  if(K){X.key[K]=K==='oct'?+v:v;prevV=null;if(K==='arp'&&v==='off')ARP.held=[];save();if(K==='rhy')render();if(K==='mode'&&v!=='off')msg(v==='key'?'Each key of the Keyboard now plays the chord that belongs to it in the key.':'C, D, E … on the Keyboard now play the chords of My progression in order.');return}
  if(t.id==='idGon'){X.gv.on=v==='1';save();if(X.gv.on&&!A.playing())A.start();return}
  if(t.id==='idGevery'){X.gv.every=+v;save();return}if(t.id==='idGkeep'){X.gv.keep=v;save();return}
  if(t.id==='idName'){S().idea.bname=v;save();return}
  if(t.dataset.eu){const i=+t.closest('.ideu').dataset.i;X.eu[i][t.dataset.eu]=v;save();if(t.dataset.eu==='on'&&v&&!A.playing())A.start();return}
  if(t.id==='idEuTpl'&&v){const [k,n]=v.split(',').map(Number);X.eu.push({on:true,tr:n===12||n===8?'cb':'rim',k,n,rot:0,acc:'first'});save();render();if(!A.playing())A.start();return}
  if(t.id==='idMood'&&v){const m=MOODS[minor()?'min':'maj'].find(x=>x[0]===v);if(m){B=parse(m[2]);render();hear(B);msg(`"${m[0]}" is in My progression. Listen, change it, then Use in the band.`)}return}
  if(t.id==='idMod'&&v){const p=modPlan(v);if(!p)return;const box=root.querySelector('#idModTxt');box.innerHTML=`To <b>${p.label}</b>: ${p.chords.map(c=>esc(cname(c))).join(' → ')}. ${esc(p.why)} <button type="button" class="btn sm" id="idModAdd">Add to My progression</button> <button type="button" class="btn sm" id="idModGo">Move the song to ${esc(p.label)}</button>`;
   box.querySelector('#idModAdd').onclick=()=>{B.push(...p.chords);B=B.slice(0,16);render();hear(p.chords)};
   box.querySelector('#idModGo').onclick=()=>{A.setKey(p.tk);if(p.tm!==minor())A.setMinor(p.tm);render();msg(`The song is now in ${p.label}.`)};return}
 });
 /* the panel follows the song: key, chords and loop changes elsewhere redraw it when it is visible */
 let rt=0;const later=()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!root.closest('.closed,.tabhide,.winoff')&&!root.contains(document.activeElement))render()},120)};
 ['change','click'].forEach(ev=>document.addEventListener(ev,e=>{if(!root.contains(e.target))later()}));
 render();
}

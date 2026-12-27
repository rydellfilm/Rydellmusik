// The film composer (Dary, Dec 27: "jag vill kunna få ut nyskriven musik som jag kan använda till mina filmprojekt. gör tonsättningarna i midi ... val av genre ex drama, skräck, komedi
// få en färdig instrumentering som passar temat. låten ska gå att anpassa i längd"). No sound and no page here: a genre, a length and a number in, a song (notes per instrument) out.
// The same number always gives the same music, so a cue can be made longer or shorter and still be the same theme.
// How it works: the form is laid out so that the last chord lands where the length asks for it (and the big moment on its second), chords come from progressions written per genre,
// the tune is one motif that is repeated, moved and developed over the chords (many are tried, the best one is kept), and the genre's instrumentation decides who plays what at which strength.
import {FILM,swellTo} from './filmorch.js';
import {more} from './filmworld.js';

export const GENRES=[['drama','Drama'],['sad','Sadness'],['romance','Romance'],['comedy','Comedy'],['feelgood','Feel-good'],['horror','Horror'],['suspense','Suspense, thriller'],['action','Action, chase'],['epic','Epic, adventure'],['mystery','Mystery, noir'],['fantasy','Fantasy, magic'],['western','Western'],['doc','Documentary, nature'],['art','Arthouse'],['youth','Youth, coming of age'],['city','Youth, city jungle']];
/* genres with moods of their own to choose between; none chosen: the number of the piece decides */
export const MOODS={art:[['curious','Curious'],['dream','Dreamy'],['play','Playful']]};
export const ENDS=[['ring','Last chord rings out'],['hit','Short, hard ending'],['fade','Fades away'],['open','Unresolved, left hanging']];
export const MINLEN=8,MAXLEN=600;

/* ---- small tools ---- */
function rngOf(...k){let h=2166136261;for(const c of k.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,n)=>((x%n)+n)%n,lerp=(a,b,t)=>a+(b-a)*t;
const Q={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],sus4:[0,5,7],sus2:[0,2,7],add9:[0,4,7,2],madd9:[0,3,7,2],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],aug:[0,4,8],6:[0,4,7,9],m6:[0,3,7,9],mmaj7:[0,3,7,11],5:[0,7,7]};
const DEG={I:0,II:2,III:4,IV:5,V:7,VI:9,VII:11};
/* "bVI", "iv6", "V7", "I/3" (third in the bass), "II/I" (over the key note), as steps from the key note */
export function chordOf(s){const [a,b]=s.split('/'),m=/^([b#]?)([IV]+|[iv]+)(.*)$/.exec(a),low=m[2]===m[2].toLowerCase();let q=m[3];if(low&&!/^(dim|m7b5|sus)/.test(q))q='m'+q;const r=mod(DEG[m[2].toUpperCase()]+(m[1]==='b'?-1:m[1]==='#'?1:0),12),t=Q[q];if(!t)throw new Error('chord '+s);
 let bass=r;if(b){if(/^\d$/.test(b))bass=b==='3'?r+t[1]:b==='5'?r+t[2]:r+(t[3]??10);else bass=chordOf(b).r}return {r,q,t:t.map(x=>mod(r+x,12)),bass:mod(bass,12),s}}
const MODES={major:[0,2,4,5,7,9,11],lydian:[0,2,4,6,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],harmonic:[0,2,3,5,7,8,11],mixolydian:[0,2,4,5,7,9,10],
 /* around the world: hijaz, bayati and rast (their quarter tones are in the genre's `cents`), the Japanese in scale, five-note scales, ragas */
 hijaz:[0,1,4,5,7,8,10],bayati:[0,2,3,5,7,8,10],rast:[0,2,4,5,7,9,11],insen:[0,1,5,7,8],penta:[0,2,4,7,9],mpenta:[0,3,5,7,10],yo:[0,2,5,7,9],bhairav:[0,1,4,5,7,8,11],kafi:[0,2,3,5,7,9,10],folkminor:[0,2,3,5,7,8,10]};
/* the scale while a chord sounds: a borrowed chord brings its own notes, the neighbour they replace steps aside (never the key note or the fifth) */
function scaleOn(mode,ch){const s=new Set(MODES[mode]),maj=s.has(4);for(const p of ch.t)if(!s.has(p)){const L=maj?[p+1,p-1]:[p-1,p+1];for(const x of L.map(x=>mod(x,12)))if(s.has(x)&&x!==0&&x!==7&&!ch.t.includes(x)){s.delete(x);break}s.add(p)}return s}
const snapTo=(m,set,key,dir=0)=>{for(let d=0;d<8;d++){const a=dir>=0?m+d:m-d,b=dir>=0?m-d:m+d;if(set.has(mod(a-key,12)))return a;if(set.has(mod(b-key,12)))return b}return m};
const stepBy=(m,n,set,key)=>{const u=Math.sign(n);let k=Math.abs(n),x=m;while(k>0){x+=u;if(set.has(mod(x-key,12)))k--}return x};

/* ---- the genres ----
 q: quarters per bar, bpm: from-to, mode, A/B/C: chord rows for the main, the middle and the big part, a/b: one-bar rhythms of the tune [start,length], cad: closing bars, con: how the tune moves (scale steps),
 form: how strength runs through the piece, band(x): the instrumentation */
const LYR=[[[0,1.5],[1.5,.5],[2,1],[3,1]],[[0,3],[3,1]],[[0,1],[1,1],[2,2]],[[0,2],[2,1],[3,1]],[[0,1.5],[1.5,.5],[2,2]],[[0,2.5],[2.5,.5],[3,1]]],LYRB=[[[0,2],[2,2]],[[0,3],[3,.5],[3.5,.5]],[[0,1],[1,2],[3,1]],[[0,2],[2,1.5],[3.5,.5]]],LCAD=[[[0,4]],[[0,3]],[[0,1],[1,3]]],
 W=[[[0,2],[2,1]],[[0,1.5],[1.5,.5],[2,1]],[[0,1],[1,1],[2,1]],[[0,1],[1,2]]],WB=[[[0,3]],[[0,2],[2,.5],[2.5,.5]],[[0,2],[2,1]]],WCAD=[[[0,3]],[[0,2.5]]];
const ARCH='arch',G={
 drama:{bpm:[64,76],mode:'minor',keys:[0,2,4,7,9],A:['i bVI bIII bVII','i v bVI iv','i bVI iv V','i iv bVI V'],B:['bVI bVII i i/3','iv i/3 bVI bVII','bIII bVII iv bVI'],C:['i bVI bIII bVII iv i/3 bVI V','i/3 bVI iv V i bVI bIII bVII'],a:LYR,b:LYRB,cad:LCAD,con:[[1,1,-1],[2,-1,-1],[-1,2,-1],[4,-1,-1],[1,-2,1]],form:'arch',band:drama,rub:1,rit:1},
 sad:{bpm:[52,62],mode:'minor',keys:[2,4,7,9,11],A:['i v bVI bIII','i i/7 bVI V','i iv i V','iv i/3 bVI i/5'],B:['bVI bIII iv i','bIII v iv bVI'],C:['iv bVII bIII bVI iv i/5 V i','bVI bVII v i iv i/3 V V7'],a:LYR,b:LYRB,cad:LCAD,con:[[-1,-1,1],[-1,-1,-1],[2,-1,-1],[5,-1,-1],[1,-1,-2]],form:'low',band:sad,rub:1.5,rit:1.4},
 romance:{q:[3,4],bpm:[74,90],mode:'major',keys:[0,2,3,5,7,10],A:['Iadd9 vi7 IVmaj7 V','Imaj7 I/3 IV V','I V/3 vi7 IV','Iadd9 iii7 IVmaj7 iv6'],B:['vi7 iii7 IV I/3','ii7 V vi IV','IV V/IV iii7 vi7'],C:['I V/3 vi7 I/5 IV I/3 ii7 V','IVmaj7 V iii7 vi7 ii7 iv6 I/5 V7'],a:LYR,b:LYRB,cad:LCAD,a3:W,b3:WB,cad3:WCAD,con:[[5,-1,-1],[2,1,-1],[4,-1,1],[1,1,-1],[-1,5,-1]],form:'arch',band:romance,rub:1.3,rit:1.3},
 comedy:{bpm:[116,136],mode:'major',keys:[0,2,5,7,10],A:['I I V7 V7 V7 V7 I I','I VI7 II7 V7 I VI7 II7 V7','I I IV I II7 II7 V7 V7','I #idim7 ii7 V7 I vi II7 V7'],B:['IV IV I I II7 II7 V7 V7','vi III7 vi III7 IV I/5 II7 V7'],C:['I I7 IV iv6 I/5 VI7 II7 V7','I I IV #ivdim7 I/5 VI7 II7 V7'],
  a:[[[0,.5],[.5,.5],[1,.5],[2,.5],[2.5,.5],[3,.5]],[[0,.5],[1,.5],[1.5,.5],[2,.5],[3,.5]],[[0,.75],[.75,.25],[1,.5],[1.5,.5],[2,.5],[3,.5]],[[.5,.5],[1,.5],[1.5,.5],[2,1],[3.5,.5]]],b:[[[0,.5],[1,.5],[2,.5],[2.5,.5],[3,.5],[3.5,.5]],[[0,.5],[.5,.5],[1,.5],[1.5,.5],[2,1]],[[0,1],[1.5,.5],[2,.5],[3,.5]]],cad:[[[0,.5],[1,.5],[2,.5]],[[0,.5],[.5,.5],[1,.5],[2,.75]]],con:[[1,1,-2,1,1],[-1,1,2,-1,2],[2,2,-1,-1,-1],[-1,-1,3,-1,1],[1,-1,1,2,-3]],form:'flat',band:comedy,end:'hit',swing:.06},
 feelgood:{bpm:[100,114],mode:'major',keys:[0,2,4,5,7,9],A:['I V vi IV','I IV vi V','Iadd9 I/3 IV V'],B:['vi IV I V','ii7 IV I V/3'],C:['IV V vi I/3 IV I/3 ii7 V','I V/3 vi I/5 IV I/3 IV V'],a:[[[0,1],[1,.5],[1.5,1],[2.5,.5],[3,1]],[[0,.5],[.5,.5],[1,1],[2,.5],[2.5,1.5]],[[.5,.5],[1,.5],[1.5,1],[2.5,.5],[3,1]],[[0,1.5],[1.5,1],[2.5,1.5]]],b:[[[0,1.5],[1.5,.5],[2,2]],[[0,.5],[.5,1],[1.5,.5],[2,1],[3,1]],[[0,1],[1,1],[2,1.5],[3.5,.5]]],cad:[[[0,1.5],[1.5,2]],[[0,3]]],con:[[1,1,-1,1],[2,-1,-1,2],[0,1,1,-2],[-1,2,1,-1]],form:'build',band:feelgood},
 horror:{bpm:[48,60],mode:'phrygian',keys:[0,1,2,4,9],A:['i i bII i','i bVm i bII','i i #ivdim bII'],B:['bVIm i bIIm i','iiim bVm im bII'],C:['i bII #ivdim i bVIm bVm bII i','im bVm bII bVIIm im #ivdim bII V'],a:[[[0,1],[1,1],[2,2]],[[0,.5],[.5,.5],[1,3]],[[1,.5],[1.5,.5],[2,2]],[[0,1.5],[1.5,.5],[2,2]]],b:[[[0,4]],[[1,1],[2,2]],[[0,.5],[.5,.5],[1,.5],[1.5,2]]],cad:[[[0,4]],[[2,2]]],con:[[1,-1,1],[-1,4,-1],[1,-2,1],[3,-1,-1]],form:'waves',band:horror,end:'open'},
 suspense:{bpm:[88,104],mode:'minor',keys:[0,2,4,5,9],A:['i i bVI bVI','i i i/7 bII','i bVI i V'],B:['iv iv i i/3','bVI bVI bII bII'],C:['i i bVI bVI iv iv bII V','i bIIIm bVI V i #ivdim bII V'],a:[[[0,.5],[.5,.5],[1,3]],[[0,1],[1,.5],[1.5,2.5]],[[1,.5],[1.5,.5],[2,2]],[[0,3],[3,1]]],b:[[[0,4]],[[0,2],[2,2]],[[0,.5],[.5,.5],[1,2.5]]],cad:[[[0,4]],[[0,3]]],con:[[1,-1,2],[-1,2,-1],[2,-1,-1],[1,1,-2]],form:'build',band:suspense},
 action:{bpm:[132,150],mode:'minor',keys:[0,2,4,5,7],A:['i i bVI bVII','i i bIII bVII','i i iv bVI'],B:['bVI bVII i i','iv iv bVI bII'],C:['i i bVI bVI bIII bIII bVII bVII','i bVI iv V i bVI bII V'],a:[[[0,1.5],[1.5,.5],[2,2]],[[0,1],[1,1],[2,1],[3,1]],[[0,3],[3,.5],[3.5,.5]],[[0,1.5],[1.5,1.5],[3,1]]],b:[[[0,4]],[[0,3],[3,1]],[[0,1.5],[1.5,2.5]]],cad:[[[0,4]],[[0,1.5],[1.5,2.5]]],con:[[2,1,-1],[1,1,-2],[4,-1,-1],[-1,2,1]],form:'build',band:action,end:'hit'},
 epic:{bpm:[88,104],mode:'minor',keys:[0,2,4,5,7,9],alt:'major',A:['i bVI bIII bVII','i bVII bVI bVII','i bIII bVII IV'],A2:['I V/3 bVII IV','I bVII IV I','I IV bVI bVII'],B:['bVI bIII bVII i','iv bVI bVII V'],B2:['vi IV I V/3','bVI bVII I I/3'],C:['i bVI bIII bVII iv bVI bVII V','bVI bVII i i/3 bVI bVII iv V'],C2:['I V/3 vi IV bVI bVII I V','I I/3 IV I/5 bVI bVII IV V'],a:[[[0,1.5],[1.5,.5],[2,2]],[[0,2],[2,.75],[2.75,.25],[3,1]],[[0,1],[1,2],[3,1]],[[0,3],[3,.5],[3.5,.5]]],b:[[[0,2],[2,1],[3,1]],[[0,3],[3,1]],[[0,1.5],[1.5,.5],[2,1],[3,1]]],cad:[[[0,4]],[[0,1],[1,3]]],con:[[4,-1,1],[3,1,-1],[2,2,-1],[4,3,-1],[1,1,2]],form:'build',band:epic,rit:1},
 mystery:{bpm:[72,86],mode:'harmonic',keys:[0,2,5,7,9],A:['im6 im6 bVI7 V7','immaj7 iv6 ii7b5 V7','im6 bII im6 V7'],B:['iv6 im6 bVI7 V7','bIII bVI ii7b5 V7'],C:['im6 iv6 ii7b5 V7 bVI bII V7 V7','iv6 bVII7 bIII bVI ii7b5 V7 im6 V7'],a:[[[0,1.5],[1.5,.5],[2,2]],[[.5,.5],[1,.5],[1.5,2.5]],[[0,1],[1,.5],[1.5,.5],[2,2]],[[1,.5],[1.5,.5],[2,1.5],[3.5,.5]]],b:[[[0,3]],[[.5,1],[1.5,.5],[2,2]],[[0,2],[2.5,.5],[3,1]]],cad:[[[0,3]],[[0,4]]],con:[[1,1,-1],[-1,-1,2],[4,-1,-1],[2,-1,-2],[-1,2,1]],form:'low',band:mystery,swing:.12,rub:.6,rit:1},
 fantasy:{q:[4,3],bpm:[92,108],mode:'lydian',keys:[0,2,5,7,9],A:['I II/I I II/I','I II iii I/3','I bVImaj7 I II'],B:['vi II IV I','iii bVII IV I/3'],C:['I II iii vi IV I/3 II V','bVI bVII I I/3 bVI bVII II V'],a:LYR,b:LYRB,cad:LCAD,a3:W,b3:WB,cad3:WCAD,con:[[4,-1,1],[2,2,-1],[1,2,-1],[-1,3,-1],[2,1,2]],form:'arch',band:fantasy,rub:.7,rit:1},
 western:{bpm:[92,108],mode:'minor',keys:[2,4,7,9],A:['i bVII i bVII','i bIII bVII IV','i bVII bVI V'],B:['bIII bVII i V','iv i bVI V'],C:['i bVII bVI V bIII bVII bVI V','bVI bVII i i iv i V V'],a:[[[0,1.5],[1.5,.5],[2,2]],[[0,.5],[.5,.5],[1,3]],[[0,1],[1,1],[2,1.5],[3.5,.5]],[[0,3],[3,.5],[3.5,.5]]],b:[[[0,4]],[[0,2],[2,1],[3,1]],[[0,1.5],[1.5,2.5]]],cad:[[[0,4]],[[0,3]]],con:[[3,1,-1],[4,-1,-1],[-1,-1,2],[1,2,-1]],form:'build',band:western,rit:.8},
 doc:{bpm:[84,98],mode:'major',keys:[0,2,4,5,7,9],A:['Iadd9 vi7 IVmaj7 Vsus4','Iadd9 V/3 IVmaj7 IVmaj7','IVmaj7 Iadd9 Vsus4 vi7'],B:['vi7 IVmaj7 ii7 Vsus4','ii7 vi7 IVmaj7 Iadd9'],C:['IV V vi7 I/3 IV V Iadd9 I/3','I V/3 vi7 IV I V/3 IV V'],a:LYR,b:LYRB,cad:LCAD,con:[[1,1,-1],[2,-1,1],[4,-1,-1],[-1,1,2]],form:'arch',band:doc,rit:.6},
 art:{q:[4,3],bpm:[76,92],mode:'lydian',keys:[0,2,4,5,7,9,11],A:['Imaj7 Imaj7 II/I II/I','Imaj7 iii7 IVmaj7 Imaj7','Iadd9 bVIImaj7 Iadd9 IVmaj7','Imaj7 II vi7 IVmaj7'],B:['vi7 II IVmaj7 I/3','bIIImaj7 bIIImaj7 IVmaj7 I/3','iii7 vi7 II IVmaj7'],C:['Imaj7 II/I iii7 vi7 IVmaj7 I/3 II II','IVmaj7 I/3 vi7 II Iadd9 bVIImaj7 IVmaj7 II'],a:[[[0,.5],[.5,.5],[1.5,1.5]],[[.5,.5],[1,.5],[1.5,.5],[2.5,1.5]],[[0,1],[1.5,.5],[2,2]],[[0,.5],[1,.5],[2,.5],[2.5,1.5]]],b:[[[0,3]],[[1,.5],[1.5,2.5]],[[0,1.5],[2,2]]],cad:[[[0,3]],[[0,1],[1,2]]],a3:[[[0,.5],[.5,.5],[1,2]],[[0,1],[1.5,.5],[2,1]],[[.5,.5],[1,.5],[1.5,1.5]]],b3:[[[0,3]],[[0,1],[1,2]]],cad3:[[[0,3]]],con:[[1,2,-1],[2,-1,2],[4,-1,-1],[-1,3,-1],[1,1,-3]],form:'low',band:art,end:'open',rub:1.2,rit:1.2},
 youth:{bpm:[108,126],mode:'major',keys:[0,2,4,7,9],A:['I I IVadd9 IVadd9','I IVadd9 vi7 IVadd9','Iadd9 V vi7 IVadd9'],B:['vi7 IVadd9 I V','ii7 IV vi7 V'],C:['I V vi IV I V IV IV','IV I V vi IV I V V','vi IV I V vi IV I/3 V'],a:[[[0,.5],[.5,.5],[1,1],[2.5,1.5]],[[0,1.5],[1.5,1],[2.5,1.5]],[[.5,.5],[1,.5],[1.5,1],[2.5,1.5]],[[0,1],[1.5,.5],[2,2]]],b:[[[0,3],[3,1]],[[0,1.5],[1.5,2.5]],[[0,2],[2.5,1.5]]],cad:[[[0,4]],[[0,1.5],[1.5,2.5]]],con:[[1,1,-1],[-1,2,-1],[2,-1,-1],[4,-1,1],[0,1,-1]],form:'build',band:youth},
 city:{bpm:[100,116],mode:'minor',keys:[2,4,5,7,9],A:['i i i bVII','i i bVI bVII','i i bIII IV'],B:['bVI bVI bVII bVII','iv iv i bII'],C:['i bIII bVII IV i bIII bVI bVII','i i bVI bVI bIII bIII bVII bII'],a:[[[0,.5],[.5,.25],[.75,.75],[2,1.5]],[[0,.75],[.75,.75],[1.5,1.5]],[[.5,.5],[1,.5],[1.5,.5],[2.5,1]],[[0,.5],[1.5,.5],[2,.5],[2.5,1.5]]],b:[[[0,3]],[[0,1.5],[1.5,2.5]],[[0,.75],[.75,2.25]]],cad:[[[0,3]],[[0,.75],[.75,2.25]]],con:[[1,-1,1],[-1,-1,2],[2,-1,-1],[0,1,-1],[-1,2,-1]],form:'tough',band:city,end:'hit'}
};
/* the genres of src/filmworld.js, with their moods */
const MORE=more({FILM,chordOf,scaleOn,snapTo,stepBy,mod,pick,clamp,lerp,rngOf,voices,pad,bass,ost,flow,harpUp,run,tune,counter,chords,swell,roll,rises,hitp:(...a)=>hitp(...a),starts:(...a)=>starts(...a),bassOf:(...a)=>bassOf(...a),timpOf:(...a)=>timpOf(...a),use:(...a)=>use(...a),LYR,LYRB,LCAD,W,WB,WCAD});
Object.assign(G,MORE.G);GENRES.push(...MORE.GENRES);Object.assign(MOODS,MORE.MOODS);
for(const g of Object.values(G).flatMap(g=>[g,...Object.values(g.by||{})]))for(const k of ['A','B','C','A2','B2','C2'])if(g[k])g[k]=g[k].map(s=>s.split(' ').map(x=>chordOf(x.replace(/^(i+|iv|v|vi+)m(?=[67]|maj|$)/,'$1').replace(/^([b#]?)([IV]+)m$/,(_,a,b)=>a+b.toLowerCase()).replace(/^(ii+|i|iv|v|vi+)7b5$/,'$1m7b5'))));

/* how loud each genre's player runs, so that all cues are about as loud on Play (measured Dec 27, two cues each) */
const LEVEL={drama:.8,sad:1.2,romance:1.1,comedy:1.45,feelgood:1.1,horror:.95,suspense:1.15,action:.82,epic:.78,mystery:1.4,fantasy:1.08,western:.9,doc:1.15,art:2.15,youth:1.05,city:.95,...MORE.LEVEL};

/* ---- form ---- */
/* parts of the piece and their lengths in bars: a way in, the tune, something else, the tune in full, the way out */
function formOf(n,talk){if(n<=2)return [['A',n]];const o=[],intro=n<9?0:n<17?2:n<40?4:n<90?4:8;let r=n-intro;if(intro)o.push(['intro',intro]);
 const out=n>=22?4:n>=12?2:0;r-=out;const big=r>=20||r===16||r===18?8:r>=12?4:r>=6?Math.ceil(r/2):0,L=[];let m=r-big;while(m>0){const s=m>=12||m===8?8:m>4&&m<8?(m>=6?4:m):Math.min(4,m);L.push(s);m-=s}
 const names=['A','A2','B','A3','B2','A2','B','A3','B2'];L.forEach((s,i)=>o.push([L.length===1&&!big?'A':names[i%names.length]==='A'&&i?'A2':names[i%names.length],s]));if(big)o.push(['C',big]);if(out)o.push(['outro',out]);return o}
/* strength (0..1) at the start and end of each part */
function strengths(F,form,lv){const n=F.length,o=[];F.forEach(([k],i)=>{const x=n<2?.6:i/(n-1),w=i%3;let a,b;
  if(form==='flat'){a=.5+.12*x;b=a+.06;if(k==='B'||k==='B2'){a-=.12;b-=.1}}
  else if(form==='low'){a=.2+.35*x;b=a+.12}
  else if(form==='build'){a=.22+.52*x;b=a+.14;if((k==='B'||k==='B2')&&n>4){a-=.08}}
  else if(form==='tough'){a=.55+.25*x;b=a+.12}
  else if(form==='waves'){a=.18+.12*w;b=.38+.14*w+.1*x}
  else{a=.22+.42*x;b=a+.14;if(k==='B')b=a+.06}
  if(k==='intro'){a={flat:.4,tough:.45}[form]??.12;b={flat:.5,tough:.6}[form]??.3}if(k==='C'){a={flat:.78,low:.62,waves:.85}[form]??.88;b={flat:.9,low:.75,waves:.98}[form]??1}if(k==='outro'){a={flat:.6,build:.75,tough:.8,waves:.4}[form]??.45;b={flat:.7,build:.7,tough:.85}[form]??.15}
  const f=x=>clamp(lv===0?x*.62:lv===2?.2+x*.86:x,.06,1);o.push([f(a),f(b)])});return o}

/* ---- the tune ---- */
function motifOf(g,q,r){const three=q===3&&g.a3,A=three?g.a3:g.a,B=three?g.b3:g.b,C=three?g.cad3:g.cad,c=()=>pick(r,g.con);return {a:pick(r,A),b:pick(r,B),c:pick(r,A),ca:c(),cb:c(),cc:c().map(x=>-x),k1:pick(r,C),k2:C[0]}}
function tuneFor(bars,M,g,key,q,r,lo,hi){let best=null;
 for(let tr=0;tr<40;tr++){const out=[],top=lo+(hi-lo)*(.72+.26*r()),base=lo+(hi-lo)*(.25+.25*r()),L=bars.length,peak=Math.max(0,Math.round(L*.66)-1);let cur=null,aStart=null,turn=null;
  bars.forEach((B,i)=>{const last=i===L-1,p=i%4,half=p===3,use=last?'end':half?'half':p===0?'a':p===1?'b':i%8===6?'c':'a',cell=use==='end'?M.k2:use==='half'?M.k1:M[use],con=use==='a'?M.ca:use==='b'?M.cb:M.cc,sc=scaleOn(g.mode2||g.mode,B.ch),tones=new Set(g.rest?[...B.ch.t,...g.rest]:B.ch.t),aim=i<=peak?lerp(base,top,peak?i/peak:1):lerp(top,base,(i-peak)/Math.max(1,L-1-peak));
   cell.forEach(([b,d],k)=>{let m;if(k===0){const want=cur==null?base+3*r():use==='a'&&aStart!=null&&r()<.6?aStart+(aim-aStart)*.4:lerp(cur,aim,.35);m=snapTo(Math.round(want),tones,key,aim>want?1:-1);if(cur!=null&&Math.abs(m-cur)>9)m=snapTo(cur+(m>cur?5:-5),tones,key);if(m===cur&&r()<.7)m=stepBy(m,aim>=cur?1:-1,tones,key);if(use==='a')aStart=m;
     if(last){const home=new Set(B.ch.t.includes(0)?[0]:[B.ch.t[0],B.ch.t[1]]);m=snapTo(cur??Math.round(base),home,key,-1)}}
    else{let s=con[(k-1)%con.length];if(k-1>=con.length&&r()<.5)s=-s;m=stepBy(cur,s,sc,key);if(m>hi||m<lo)m=stepBy(cur,-s,sc,key);const strong=(b===0||b===2&&q===4)||d>=1.5;if(strong&&!tones.has(mod(m-key,12)))m=snapTo(m,tones,key,Math.sign(s))}
    while(m>hi)m-=12;while(m<lo)m+=12;out.push({b:B.b+b,d,m,i,k});cur=m})});
  /* how good is it: mostly steps, leaps that turn back, one highest point, no hammering on one note */
  let s=0;const ms=out.map(n=>n.m),mx=Math.max(...ms),mn=Math.min(...ms);for(let i=1;i<ms.length;i++){const d=ms[i]-ms[i-1],a=Math.abs(d);s+=a===0?-.7:a<=2?1:a<=4?.5:a<=7?.1:a<=9?-.4:-2;if(i>1){const e=ms[i-1]-ms[i-2];if(Math.abs(e)>5)s+=Math.sign(d)===-Math.sign(e)&&a<=4?.8:-.9;if(a===6)s-=1;if(d===0&&e===0)s-=2}}
  s/=ms.length||1;const tops=ms.filter(x=>x===mx).length,range=mx-mn;s-=.12*(tops-1);if(range<5)s-=.5;if(range>17)s-=.4;if(range>=7&&range<=14)s+=.25;if(!best||s>best.s)best={s,out}}
 return best.out}

/* ---- the piece ---- */
export function compose(o){const id=G[o.genre]?o.genre:'drama',g={...G[id]},seed=o.seed??1,sec=clamp(+o.seconds||60,MINLEN,MAXLEN),lv=o.level??1,talk=!!o.talk,R=k=>rngOf(id,seed,k),r0=R('base');
 const kind=g.by?(MOODS[id].some(m=>m[0]===o.mood)?o.mood:pick(R('mood'),Object.keys(g.by))):null;if(kind)Object.assign(g,g.by[kind]); /* a mood may have its own tempo, metre, scale and chords */
 const end=o.end||g.end||'ring';
 const q=Array.isArray(g.q)?(r0()<.6?g.q[0]:g.q[1]):g.q||4;if(g.cells?.[q])Object.assign(g,g.cells[q]);let key=pick(r0,g.keys);const bpm0=lerp(g.bpm[0],g.bpm[1],r0())*({'-1':.84,1:1.16}[o.speed]||1)*(q===3&&g.q?1.12:1);
 if(g.alt&&r0()<.45){g.mode=g.alt;g.A=g.A2;g.B=g.B2;g.C=g.C2}
 const fade=end==='fade',ring=fade?0:end==='hit'?Math.min(2.2,sec*.16):clamp(sec*.12,2.2,id==='horror'||id==='sad'?5.5:4.6),bar0=q*60/bpm0,T=sec-ring;
 let hit=+o.hit>0?clamp(+o.hit,Math.min(4,T*.5),T):null;if(hit!=null&&T-hit<bar0*1.2)hit=null; /* too close to the end: the last chord is the big moment */
 const barsIn=t=>Math.max(1,Math.round(t/bar0));let F,n1=0;
 if(hit!=null){n1=barsIn(hit);const n2=Math.max(1,barsIn(T-hit)),pre=formOf(n1).map(x=>x[0]==='C'?['A3',x[1]]:x[0]==='outro'?['rise',x[1]]:x),C=n2<=8?n2:n2<=12?8:n2<=26?8:16,post=[['C',C]],rest=n2-C;if(rest>8){post.push(...formOf(rest).filter(x=>x[0]!=='intro'&&x[0]!=='C').map(x=>[x[0]==='A'?'A2':x[0],x[1]]));let miss=rest-post.slice(1).reduce((a,x)=>a+x[1],0);if(miss)post.push(['outro',miss])}else if(rest)post.push(['outro',rest]);F=[...pre,...post]}
 else F=formOf(Math.max(2,barsIn(T)));
 const N=F.reduce((a,x)=>a+x[1],0),E=strengths(F,g.form,talk?0:lv);
 /* time: beats of slightly different length (phrases breathe, the end holds back), scaled so that the big moment and the last chord land exactly */
 const w=[];for(let i=0;i<N*q;i++){const bar=Math.floor(i/q),ph=(bar%4)+(i%q)/q;w.push(1+(g.rub||0)*.02*(ph>3.4?1.6:ph>2.9?.6:ph<.6?.5:-.35));if(g.beat)w[i]*=g.beat[i%q]/* a dance whose beats are not equally long */}if(!fade&&g.rit&&end!=='hit')for(let k=0;k<Math.min(q,w.length);k++)w[w.length-1-k]*=1+g.rit*.16*(1-k/q);
 const beats=[0],fit=(a,b,t0,t1)=>{const s=w.slice(a,b).reduce((x,y)=>x+y,0)||1;let t=t0;for(let i=a;i<b;i++){t+=w[i]/s*(t1-t0);beats.push(t)}};if(hit!=null){fit(0,n1*q,0,hit);fit(n1*q,N*q,hit,T)}else fit(0,N*q,0,T);
 const lastB=(beats.at(-1)-beats.at(-2))||bar0/q;for(let i=0;i<Math.ceil((ring+4)/lastB)+q;i++)beats.push(beats.at(-1)+lastB);
 const tm=b=>{if(b<=0)return Math.max(0,b*(beats[1]||.5));const i=Math.min(beats.length-2,Math.floor(b));return beats[i]+(beats[i+1]-beats[i])*(b-i)};
 /* chords for every bar */
 const rP=R('chords'),rows={A:pick(rP,g.A),B:pick(rP,g.B),C:pick(rP,g.C)},bars=[],secs=[];let b0=0;const lift=N>=40&&rP()<.7&&id!=='horror'?pick(rP,[2,2,1,3]):0; /* a long piece ends in a higher key */
 F.forEach(([k,n],si)=>{const row=rows[k==='C'?'C':k[0]==='B'?'B':'A'],S={k,n,i:si,b:b0*q,bar:b0,e:E[si],key:key+(lift&&k!=='intro'&&F.slice(si).every(x=>x[0]==='C'||x[0]==='outro'||x[0]==='A2')&&F.slice(0,si).some(x=>x[0]==='B')?lift:0),bars:[]};secs.push(S);
  for(let i=0;i<n;i++){let ch=row[i%row.length];if(k==='intro'&&n<=4)ch=rows.A[i%rows.A.length];if(k==='outro')ch=i<n-1?rows.A[i%rows.A.length]:ch;
   if(i===n-1&&si===F.length-1&&end!=='open'&&n>1)ch=g.lean?chordOf(g.lean):id==='horror'?chordOf('bII'):/minor|harm|phry|dor/.test(g.mode)?chordOf(id==='epic'||id==='western'?'bVII':'V'):chordOf(id==='fantasy'?'II':id==='doc'?'Vsus4':'V'); /* the bar before the last chord leans on it */
   const B={i:b0+i,b:(b0+i)*q,j:i,S,ch,key:S.key,e:lerp(S.e[0],S.e[1],n>1?i/(n-1):.5),last:i===n-1};S.bars.push(B);bars.push(B)}b0+=n});
 /* ---- who plays ---- */
 const parts=new Map(),P=(inst,tag='')=>{const k=inst+tag;if(!parts.has(k))parts.set(k,{name:FILM[inst].n+(tag?` ${tag}`:''),inst,notes:[],f:1});return parts.get(k)};
 const X={id,g,q,R,kind,sb:N*q/T,mood:MOODS[id]?.some(m=>m[0]===o.mood)?o.mood:null,secs,bars,N,key,talk,lv,end,fade,tm,ring,hitBar:hit!=null?n1:null,
  add(inst,b,d,m,v=.8,o={}){if(!(d>0)||m==null)return;const f=FILM[inst];if(!f.drum){while(m<f.lo)m+=12;while(m>f.hi)m-=12}let c=0;if(g.cents&&!f.drum){const i=clamp(Math.floor(b/q),0,N-1);c=g.cents[mod(m-bars[i].key,12)]||0}P(inst,o.tag).notes.push({b,d,m,v:clamp(v,.05,1),...(o.x?{x:o.x}:{}),...(c||o.c?{c:c||o.c}:{}),...(o.g?{g:o.g}:{}),...(o.y!=null?{y:o.y}:{})})},
  tune:{},mot:{}};
 X.mot.A=motifOf(g,q,R('motif A'));X.mot.B=motifOf(g,q,R('motif B'));
 /* the tune of a part of the piece, within a register */
 X.sing=(S,lo=60,hi=79,as)=>{const w=as||(S.k[0]==='B'?'B':'A'),k=S.k+'/'+S.i+'/'+lo+w;return X.tune[k]||(X.tune[k]=tuneFor(S.bars,X.mot[w],g,S.key,q,rngOf(id,seed,'tune',w,S.n),lo,hi))};
 g.band(X);
 const Z=secs.at(-1),home=end==='open'?null:chordOf(g.home?g.home:id==='horror'?'im'.replace('im','i'):/major|lyd/.test(g.mode)?(id==='doc'||id==='romance'?'Iadd9':'I'):'i');
 if(!fade)lastChord(X,N*q,home||Z.bars.at(-1).ch,Z);
 if(X.hitBar!=null)moment(X,X.hitBar);
 /* ---- to a song ---- */
 const eAt=b=>{const i=clamp(Math.floor(b/q),0,N-1),B=bars[i],n=bars[i+1],e2=n&&n.S===B.S?n.e:B.e+(B.e-(bars[i-1]?.S===B.S?bars[i-1].e:B.e));return b>=N*q?(end==='hit'?.95:Math.max(.3,Z.e[1])):lerp(B.e,clamp(e2,0,1),(b/q)%1)};
 const hum=R('hands'),L=[];
 for(const p of parts.values()){if(!p.notes.length)continue;const f=FILM[p.inst],held=!f.ring;p.notes.sort((a,b)=>a.b-b.b||a.m-b.m);
  const notes=[];for(const n of p.notes){const sw=g.swing&&Math.abs(n.b%1-.5)<.01?g.swing:0,t=tm(n.b+sw)+(f.drum&&n.x?0:(hum()-.5)*(held?.016:.012)),e=tm(n.b+n.d);let d=Math.max(.05,e-t);if(t>=sec-.05)continue;if(t+d>sec)d=sec-t;const a=n.x?clamp(eAt(n.b)*.5+.5,0,1)*n.v:n.v;
    notes.push({t:+Math.max(0,t).toFixed(4),d:+d.toFixed(4),m:n.m,v:+clamp(a*(.96+.08*hum()),.04,1).toFixed(3),...(n.c?{c:n.c}:{}),...(n.g?{g:n.g}:{}),...(n.y!=null?{y:n.y}:{})})}
  if(!notes.length)continue;notes.sort((a,b)=>a.t-b.t);
  if(f.solo)for(let i=1;i<notes.length;i++)for(let j=i-1;j>=0&&j>i-4;j--){const x=notes[j],y=notes[i];if(y.t>x.t+.03&&x.t+x.d>y.t)x.d=+Math.max(.05,y.t-x.t).toFixed(4)} /* one player: the note before ends when the next one starts */
  /* swells: the strength of the piece, and every phrase of four bars grows and falls a little */
  const ex=[],stepB=.5;let was=-1;for(let b=0;b<=N*q+Math.ceil(ring/lastB)+1;b+=stepB){const ph=((b/q)%4)/4,arc=Math.sin(Math.PI*Math.min(1,ph*1.08))*.09,e=eAt(b);let v=clamp((.3+.66*e+(held?arc-.03:arc*.5))*p.f,.05,1);if(b>=N*q&&held&&end!=='hit')v*=Math.max(.35,1-(b-N*q)*lastB/ring*.6);
    if(fade){const left=sec-tm(b);if(left<Math.min(8,sec*.25))v*=Math.max(0,left/Math.min(8,sec*.25))}v=+v.toFixed(3);if(Math.abs(v-was)>.004||!ex.length){ex.push([+tm(b).toFixed(3),v]);was=v}}
  L.push({name:p.name,slot:'film',inst:p.inst,program:f.prog,...(f.drum?{drum:true}:{}),vol:100,notes,...(f.drum&&!fade?{}:{cc:{ex}})})}
 const order=Object.keys(FILM);L.sort((a,b)=>order.indexOf(a.inst)-order.indexOf(b.inst));
 return {name:o.name||GENRES.find(x=>x[0]===id)[1],bpm:Math.round(60*(N*q)/T*100)/100,qpb:q,beats:beats.filter((t,i)=>i<2||t<sec+1).map(t=>+t.toFixed(4)),key0:{key:mod(key,12),minor:g.maj!=null?!g.maj:!/major|lyd/.test(g.mode)},parts:L,secs:sec,
  film:{v:1,g:LEVEL[id+(kind?':'+kind:'')]??LEVEL[id],...(g.hall!=null?{hall:g.hall}:{}),genre:id,...(X.mood?{mood:X.mood}:{}),seconds:sec,seed,level:lv,speed:o.speed||0,hit:hit!=null?+(+o.hit).toFixed(2):null,end,talk,plan:secs.map(S=>({k:S.k,t:+tm(S.b).toFixed(2),bars:S.n})),last:+tm(N*q).toFixed(2)}}}

/* ---- building blocks: each writes one kind of playing for a stretch of bars ---- */
/* chord notes for a group of players, moving as little as possible from chord to chord */
function voices(ch,key,n,lo,hi,prev){const C=[];for(let m=lo;m<=hi;m++)if(ch.t.includes(mod(m-key,12)))C.push(m);let best=null;const need=ch.t.length>3?[ch.t[1],ch.t[3]]:[ch.t[1]];
 const go=(i,a)=>{if(a.length===n){const pc=new Set(a.map(m=>mod(m-key,12)));let s=0;for(const x of need)if(!pc.has(x))s+=7;s+=(Math.min(n,ch.t.length)-pc.size)*2.5;if(prev)a.forEach((m,k)=>s+=Math.abs(m-prev[k])*1);else s+=Math.abs(a.reduce((x,y)=>x+y,0)/n-(lo+hi)/2)*.6;for(let k=1;k<n;k++){const g=a[k]-a[k-1];if(g<3)s+=4;if(g>12)s+=2;if(a[k-1]<52&&g<5)s+=3}if(!best||s<best.s)best={s,a:a.slice()};return}
  for(let k=i;k<C.length;k++){a.push(C[k]);go(k+1,a);a.pop()}};go(0,[]);return best?.a||C.slice(0,n)}
const bassOf=(B,lo=28)=>{let m=B.key+B.ch.bass;while(m>=lo+12)m-=12;while(m<lo)m+=12;return m};
/* who: [[instrument, voice], ...] from the lowest voice up. A note that stays in the next chord is held */
function pad(X,bs,who,o={}){const n=o.n||who.length,lo=o.lo||48,hi=o.hi||72;let prev=X['pad'+lo]||null;const open=who.map(()=>null),flush=k=>{const h=open[k];if(h)X.add(who[k][0],h.b,h.d-(h.gap||0),h.m,o.v||.8,{tag:o.tag});open[k]=null};
 for(const B of bs){const v=voices(B.ch,B.key,n,lo,hi,prev);prev=v;who.forEach((w,k)=>{const m=v[Math.min(n-1,w[1]??k)]+(w[2]||0),h=open[k];if(h&&h.m===m&&h.d<X.q*(o.tie??2)&&Math.abs(h.b+h.d-B.b)<.01){h.d+=X.q}else{flush(k);open[k]={b:B.b,d:X.q,m}}})}who.forEach((_,k)=>flush(k));X['pad'+lo]=prev}
function bass(X,bs,inst,style='hold',o={}){for(const B of bs){const m=bassOf(B,o.lo||28),q=X.q,five=(()=>{const t=B.key+B.ch.t[2];let x=t;while(x>m+9)x-=12;while(x<m-3)x+=12;return x})(),v=o.v||.8;
  if(style==='hold')X.add(inst,B.b,q-.02,m,v);
  else if(style==='two'){X.add(inst,B.b,1,m,v);X.add(inst,B.b+(q===3?0:2),1,q===3?m:five,v*.85)}
  else if(style==='eight')for(let k=0;k<q*2;k++)X.add(inst,B.b+k/2,.45,m,v*(k%2?.72:k%4?.86:1));
  else if(style==='gallop')for(let k=0;k<q;k++){X.add(inst,B.b+k,.45,m,v);X.add(inst,B.b+k+.5,.22,m,v*.66);X.add(inst,B.b+k+.75,.22,m,v*.76)}
  else if(style==='332')for(const [k,a] of [[0,1],[1.5,.85],[3,.9]])X.add(inst,B.b+k,.5,m,v*a);
  else if(style==='walk'){const next=X.bars[B.i+1],to=next?bassOf(next,o.lo||28):m,sc=scaleOn(X.g.mode,B.ch),L=[m,snapTo(m+4,new Set(B.ch.t),B.key,1),five,to+(to>five?-1:1)];L.forEach((x,k)=>{let y=x;while(y<28)y+=12;while(y>50)y-=12;X.add(inst,B.b+k,.9,y,v*(k%2?.82:1))})}}}
/* short notes that drive: pat is a list of chord-note numbers (0 = lowest) per step, null = rest */
function ost(X,bs,inst,pat,o={}){const st=o.st||.25,lo=o.lo||48,acc=o.acc||[0];let prev=X['ost'+inst]||null;for(const B of bs){const v=voices(B.ch,B.key,3,lo,lo+(o.span||16),prev);prev=v;const n=Math.round(X.q/st);for(let k=0;k<n;k++){const p=pat[k%pat.length];if(p==null)continue;const m=typeof p==='string'?stepBy(v[0],+p,scaleOn(X.g.mode,B.ch),B.key):p>2?v[p-3]+12:v[p];X.add(inst,B.b+k*st,st*(o.len||.9),m,(o.v||.75)*(acc.includes(k%(o.per||n))?1.12:.82),{x:o.x})}}X['ost'+inst]=prev}
/* a flowing broken chord with the pedal down: left hand wide, right hand close */
function flow(X,bs,inst,o={}){const st=o.st||.5,q=X.q;let prev=X['flow'+inst];for(const B of bs){const b=bassOf(B,o.lo||36),v=voices(B.ch,B.key,3,o.mid||57,(o.mid||57)+17,prev);prev=v;const t=B.ch.t[2],five=(()=>{let x=B.key+t;while(x<b+5)x+=12;while(x>b+12)x-=12;return x})(),L=o.pat?o.pat.map(p=>p==='b'?b:p==='5'?five:p==='o'?b+12:p==null?null:v[p]):q===3?[b,five,v[0],v[1],v[2],v[1]]:[b,five,v[0],v[1],v[2],v[1],v[0],v[1]],n=Math.round(q/st);
  for(let k=0;k<n;k++){const m=L[k%L.length];if(m==null)continue;X.add(inst,B.b+k*st,q-k*st+(o.over||0),m,(o.v||.62)*(k===0?1.1:k%2?.8:.92),{tag:o.tag})}}X['flow'+inst]=prev}
function harpUp(X,B,o={}){const v=[bassOf(B,36)],s=new Set(B.ch.t);while(v.length<8)v.push(stepBy(v.at(-1),1,s,B.key)+(v.length===1?0:0));const st=o.st||X.q/8;v.forEach((m,k)=>X.add('harp',B.b+k*st,X.q-k*st+1,m,(o.v||.6)*(.8+.04*k)))}
/* a fast run up (or down) the scale that arrives on beat b */
function run(X,inst,b,to,n=8,o={}){const B=X.bars[clamp(Math.ceil(b/X.q)-1,0,X.N-1)],sc=scaleOn(X.g.mode,B.ch),st=o.st||.125,u=o.down?1:-1;let m=snapTo(to,sc,B.key);const L=[];for(let k=0;k<n;k++){m=stepBy(m,u,sc,B.key);L.unshift(m)}L.forEach((x,k)=>X.add(inst,b-(n-k)*st,o.len||st*.95,x,(o.v||.6)*(.6+.4*k/n)))}
/* the tune, played. short: detached. A small gap before a repeated note, so it is bowed or blown again */
function tune(X,S,inst,o={}){const f=FILM[inst],lo=o.lo??60,T=X.sing(S,lo,o.hi??lo+17,o.as),up=o.up||0;T.forEach((n,i)=>{if(o.bars&&!o.bars(n.i))return;const nx=T[i+1],same=nx&&nx.m===n.m,ph=n.d>=X.q*.9&&!o.full?.12:0;let d=o.short?Math.min(n.d*.55,.4):n.d-(same?.12:0)-ph;X.add(inst,n.b,d,n.m+up,(o.v||.85)*(n.k===0?1.05:.94),{tag:o.tag})})}
/* a second voice in longer notes: moves by step, against the tune, never on the tune's own note */
function counter(X,S,inst,o={}){const lo=o.lo||48,hi=o.hi||65,T=X.sing(S,o.tlo??60,(o.tlo??60)+17);let cur=X['cnt'+inst]||Math.round((lo+hi)/2);for(const B of S.bars){const hs=X.q===3?[[0,3]]:o.slow?[[0,4]]:B.j%2?[[0,2],[2,2]]:[[0,4]];for(const [b,d] of hs){const at=T.filter(n=>n.b<=B.b+b+.01).at(-1),tp=at?mod(at.m,12):-1,c=[];for(let m=lo;m<=hi;m++)if(B.ch.t.includes(mod(m-B.key,12)))c.push(m);let best=cur,bs=1e9;for(const m of c){const s=Math.abs(m-cur)*(m===cur?0:1)+(m===cur?2.2:0)+(mod(m,12)===tp?4:0);if(s<bs){bs=s;best=m}}cur=best;X.add(inst,B.b+b,d-.04,cur,o.v||.72)}}X['cnt'+inst]=cur}
function chords(X,bs,who,beats,o={}){for(const B of bs){const v=voices(B.ch,B.key,3,o.lo||55,(o.lo||55)+16,X['ch'+who]);X['ch'+who]=v;for(const x of beats){const [b,d,a]=Array.isArray(x)?x:[x,.4,1];if(b<X.q)v.forEach((m,i)=>{const w=Array.isArray(who)?who[i%who.length]:who;if(w)X.add(w,B.b+b,d,m,(o.v||.7)*(a??1))})}}}
const hitp=(X,k,b,v,o)=>X.add('perc',b,o?.d||4,k,v,{x:1});
/* a cymbal swell whose loudest moment is on beat b */
function swell(X,b,v=.7){const t=X.tm(b),k=[59,57,55].find(k=>swellTo(k)<Math.min(t,4.2))||55,back=swellTo(k);let s=b;while(s>0&&X.tm(b)-X.tm(s)<back)s-=.05;X.add('perc',Math.max(0,s),b-Math.max(0,s)+.4,k,v)}
function roll(X,b0,b1,m,v=.8){X.add('timproll',b0,b1-b0,m,v)}
const timpOf=(B,five)=>{let m=B.key+(five?B.ch.t[2]:B.ch.bass);while(m>50)m-=12;while(m<39)m+=12;return m};
const starts=(X,f)=>X.secs.forEach((S,i)=>{if(i)f(S,X.secs[i-1],i)}),strong=S=>S.e[0]>.6;
/* the last chord: everybody who is playing, spread over the orchestra */
function lastChord(X,b,ch,S){const B={b,ch,key:S.key,i:X.N-1},d=X.end==='hit'?.5:Math.max(1,X.ring*.62/((X.tm(b+1)-X.tm(b))||.6)),e=S.e[1],end=X.end==='hit',in_=i=>X.used.has(i),low=bassOf(B),t=ch.t.map(x=>x+S.key),near=(p,m)=>{let x=p;while(x<m-6)x+=12;while(x>m+5)x-=12;return x},third=ch.t[1];
 if(X.close)return X.close(B,d,e);
 if(in_('basses'))X.add('basses',b,d,low,.85);if(in_('cellos'))X.add('cellos',b,d,near(low,43),.85);if(in_('violas'))X.add('violas',b,d,near(t[1],57),.8);if(in_('violins2')||in_('violins'))X.add('violins2',b,d,near(t[2],64),.8);if(in_('violins'))X.add('violins',b,d,near(t[0],e>.55?79:72),.8);
 if(in_('piano')){[low+12>35?low+12:low+24,near(t[2],52),near(t[0],60),near(t[1],64),near(t[0],72)].forEach((m,k)=>X.add('piano',b+(end?0:k*.06),d*1.5,m,.5+.3*e))}if(in_('harp')&&!end)[0,1,2,0,1,2,0].forEach((k,i)=>X.add('harp',b+i*.1,d*1.5,near(t[k],43+i*6.5),.5));
 if(e>.5||end){if(in_('horn')){X.add('horn',b,d,near(t[2],55),.8);X.add('horn',b,d,near(t[1],60),.75,{tag:'2'})}if(in_('trombone'))X.add('trombone',b,d,near(low,45),.8);if(in_('tuba'))X.add('tuba',b,d,near(low,34),.8);if(in_('trumpet'))X.add('trumpet',b,d,near(t[0],72),.72);if(in_('timp'))X.add('timp',b,4,timpOf(B),.85);if(in_('perc')&&e>.55){hitp(X,36,b,.8);hitp(X,49,b,.6)}}}
/* the big moment on its second: everything the orchestra has for it, after a short breath */
function moment(X,bar){const B=X.bars[bar];if(!B)return;const b=B.b;if(X.big)return X.big(B);if(X.id==='art'){/* no drums: a bright, open chord, plucked and struck, and everyone lets it ring */const l=bassOf(B,33);[l,l+12,...voices(B.ch,B.key,4,64,88)].forEach((m,k)=>X.add('piano',b+(k>1?.06*k:0),X.q*2,m,k<2?.85:1));harpUp(X,B,{v:.9,st:.0625});voices(B.ch,B.key,3,74,91).forEach((m,k)=>X.add('glock',b+.1*k,X.q,m,.8));X.add('cbpizz',b,2,bassOf(B,28),1);return}
 if(X.id==='youth'||X.id==='city'){/* the whole band at once */swell(X,b,.6);for(const k of [36,49,51])X.add('kit',b,4,k,1);for(const l of [24,36])X.add('piano',b,4,bassOf(B,l),.95);return}swell(X,b,.95);X.add('timp',b,4,timpOf(B),1);hitp(X,36,b,1);hitp(X,52,b,.8,{d:8});if(X.id!=='comedy'){hitp(X,49,b,.85);roll(X,b-X.q*.75,b-.04,timpOf(B),.9)}}

/* ---- instrumentation per genre ---- */
const bsOf=S=>S.bars,use=(X,...l)=>{X.used=new Set(l)};
function rises(X,o={}){starts(X,(S,P)=>{if(S.k==='outro')return;const up=S.e[0]-P.e[0];if(S.k==='C'||up>.12&&S.e[0]>.45){swell(X,S.b,S.k==='C'?.8:.55);if(S.e[0]>.6&&!o.soft){roll(X,S.b-Math.min(X.q,P.n*X.q),S.b-.03,timpOf(S.bars[0]),.75);X.add('timp',S.b,4,timpOf(S.bars[0]),.85);hitp(X,36,S.b,.8)}}})}
function drama(X){const r=X.R('band'),v=pick(r,['cello','piano','violin']),mid=pick(r,['oboe','clarinet','horn']);use(X,'piano','basses','cellos','violas','violins','violins2','horn','timp','perc','harp');
 for(const S of X.secs){const b=S.bars,t=!X.talk;
  if(S.k==='intro'||S.k==='outro'){flow(X,b,'piano',{v:.6,...(S.k==='intro'?{pat:['b',null,0,1,2,null,1,null]}:{})});if(S.n>2||S.k==='outro')pad(X,b,[['cellos',0],['violas',1]],{lo:45,hi:64,v:.6});bass(X,b,'basses','hold',{v:.6});if(S.k==='outro'&&t)tune(X,{...S,k:'A'},'piano',{lo:67,v:.75,tag:'melody'});continue}
  if(S.k==='A'){flow(X,b,'piano',{v:.6});pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:69,v:.62});bass(X,b,'basses','hold',{v:.7});if(t)v==='piano'?tune(X,S,'piano',{lo:69,v:.85,tag:'melody'}):v==='cello'?tune(X,S,'cello',{lo:52,hi:69,v:1}):tune(X,S,'violin',{lo:64,v:.95})}
  else if(S.k[0]==='A'||S.k==='rise'){flow(X,b,'piano',{v:.58});pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:69,v:.75});bass(X,b,'basses','hold',{v:.8});if(t){tune(X,S,'violins',{lo:67,v:.95});counter(X,S,S.k==='A2'?'cello':'horn',{lo:48,hi:62,v:.72})}}
  else if(S.k[0]==='B'){pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:69,v:.72});bass(X,b,'basses','hold',{v:.7});b.forEach(B=>harpUp(X,B,{v:.5}));if(t)tune(X,S,mid,{lo:mid==='horn'?55:62,hi:mid==='horn'?70:79,v:.9})}
  else{pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:74,v:.9});bass(X,b,'basses','hold',{v:.95});bass(X,b,'cello','hold',{v:.8,lo:36});flow(X,b,'piano',{v:.72,lo:31});if(t){tune(X,S,'violins',{lo:72,hi:91,v:1,full:1});tune(X,S,'violin',{lo:60,v:.85,up:0,full:1})}counter(X,S,'horn',{lo:50,hi:67,v:.88});pad(X,b,[['trombone',0]],{n:3,lo:41,hi:57,v:.7});b.forEach(B=>{X.add('timp',B.b,2,timpOf(B),.7);if(B.j%4===0&&B.j)hitp(X,49,B.b,.45)})}}
 rises(X)}
function sad(X){const r=X.R('band'),v=pick(r,['violin','cello','piano']),w=v==='piano'?'oboe':'piano';use(X,'piano','basses','cellos','violas','violins2','violins');
 for(const S of X.secs){const b=S.bars,t=!X.talk,p3=X.q===3;
  const sparse={pat:p3?['b',null,0,2,1,null]:['b',null,0,null,2,null,1,null],v:.5};
  if(S.k==='intro'){flow(X,b,'piano',sparse);if(t&&S.n>=4)tune(X,{...S,k:'A'},'piano',{lo:69,v:.55,tag:'melody',bars:i=>i>=2});continue}
  if(S.k==='outro'){flow(X,b,'piano',sparse);pad(X,b,[['cellos',0],['violas',1]],{lo:48,hi:64,v:.55});if(t)tune(X,{...S,k:'A'},v==='piano'?'cello':v,{lo:v==='violin'?62:52,v:.7});continue}
  const hi=S.k==='C';pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:hi?72:67,v:hi?.85:.62});if(S.i>0||hi)bass(X,b,'basses','hold',{v:.65});
  if(S.k==='A'){flow(X,b,'piano',{v:.5});if(t)v==='piano'?tune(X,S,'piano',{lo:67,v:.8,tag:'melody'}):tune(X,S,v,{lo:v==='cello'?52:64,v:.95})}
  else if(S.k[0]==='B'){if(t)tune(X,S,w,w==='piano'?{lo:67,v:.75,tag:'melody'}:{lo:62,v:.85});flow(X,b,'piano',sparse);counter(X,S,'cello',{lo:45,hi:60,v:.65})}
  else if(hi){flow(X,b,'piano',{v:.62});if(t){tune(X,S,'violins',{lo:69,v:1,full:1});tune(X,S,'violin',{lo:69,up:0,v:.8,full:1})}counter(X,S,'cello',{lo:48,hi:62,v:.85});counter(X,S,'horn',{lo:50,hi:62,v:.55,slow:1})}
  else{flow(X,b,'piano',{v:.52});if(t)tune(X,S,S.k==='A3'?'violins':v==='cello'?'violin':'cello',{lo:S.k==='A3'?64:v==='cello'?64:52,v:.92})}}}
function romance(X){const r=X.R('band'),v=pick(r,['flute','oboe','violin','clarinet']),v2=pick(r,['violins','cello']);use(X,'harp','basses','cellos','violas','violins2','violins','horn','piano','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,arp=X.q===3?['b','5',0,1,2,1]:['b','5',0,1,2,1,0,1];
  if(S.k==='intro'){flow(X,b,'harp',{pat:arp,v:.62});if(S.n>2)pad(X,b.slice(2),[['violas',0],['violins2',1]],{lo:55,hi:70,v:.5});continue}
  if(S.k==='outro'){flow(X,b,'harp',{pat:arp,v:.55});pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:71,v:.6});if(t)tune(X,{...S,k:'A'},v,{lo:67,v:.75});bass(X,b,'basses','hold',{v:.5});continue}
  const C=S.k==='C';pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:C?74:70,v:C?.88:.62});bass(X,b,'basses',S.k==='A'?'hold':'hold',{v:C?.85:.65});flow(X,b,S.k[0]==='B'?'piano':'harp',{pat:arp,v:.58});
  if(S.k==='A'){if(t)tune(X,S,v,{lo:v==='clarinet'?62:67,v:.92})}
  else if(S.k[0]==='B'){if(t)tune(X,S,v==='oboe'?'clarinet':'oboe',{lo:64,v:.85});counter(X,S,'cello',{lo:48,hi:62,v:.72})}
  else if(C){if(t){tune(X,S,'violins',{lo:74,hi:91,v:1,full:1});tune(X,S,'violins2',{lo:62,tag:'melody',v:.85,full:1})}counter(X,S,'horn',{lo:52,hi:67,v:.8});flow(X,b,'piano',{v:.5,st:.5});b.forEach(B=>{if(B.j%4===0)X.add('timp',B.b,3,timpOf(B),.5)})}
  else{if(t)tune(X,S,v2,{lo:v2==='cello'?52:67,v:.95});counter(X,S,'horn',{lo:50,hi:64,v:.6,slow:1});if(S.k==='A3'&&t)tune(X,S,'flute',{lo:67,up:12,v:.55})}}
 rises(X,{soft:1});starts(X,S=>{if(S.k==='C')run(X,'harp',S.b,84,14,{st:.11,v:.65,len:1.5})})}
function comedy(X){const r=X.R('band'),v=pick(r,['bassoonstac','clarstac']),w=v==='clarstac'?'bassoonstac':'clarstac',top=pick(r,['xylo','glock','flutestac']);use(X,'cbpizz','vcpizz','vlapizz','vlnpizz','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',pz=who=>chords(X,b,who,[[1,.4,1],[3,.4,.9]],{lo:55,v:.7});
  bass(X,b,'cbpizz','two',{v:.85});if(C)bass(X,b,'tubastac','two',{v:.75});
  if(S.k==='intro'){if(S.n>2)pz(['vcpizz','vlapizz','vlnpizz']);b.forEach(B=>{hitp(X,76,B.b+1,.4,{d:1});hitp(X,76,B.b+3,.35,{d:1})});continue}
  pz(['vcpizz','vlapizz','vlnpizz']);
  b.forEach(B=>{if(S.k!=='B')for(const k of [1,3])hitp(X,k===1?76:77,B.b+k,.42,{d:1});if(C||S.k==='A2'){hitp(X,80,B.b+(B.j%2?3.5:2),.35,{d:1})}if(B.last&&S.i<X.secs.length-1&&t){const z=pick(r,['slap','slide','bell','guiro']);z==='slap'?hitp(X,37,B.b+3,.6,{d:1}):z==='bell'?hitp(X,81,B.b+3,.5):z==='guiro'?hitp(X,73,B.b+3,.6,{d:1}):0}});
  const seg=S.n>=4;if(!t)continue; /* two players answer each other every four bars */
  if(S.k==='A'||S.k==='outro'){tune(X,S,v,{lo:v==='bassoonstac'?48:60,short:1,v:.9});if(S.n>=4)tune(X,S,top,{lo:72,hi:89,short:1,v:.6,bars:i=>S.bars[i]?.j%4===3})}
  else if(S.k[0]==='B'){tune(X,S,'oboe',{lo:65,v:.75});pad(X,b,[['violas',0],['violins2',1]],{lo:55,hi:70,v:.45});tune(X,S,w,{lo:w==='bassoonstac'?48:60,short:1,v:.55,as:'A',bars:i=>i%2===1})}
  else if(C){tune(X,S,'trpmute',{lo:62,short:0,v:.8});tune(X,S,top==='flutestac'?'flutestac':'xylo',{lo:74,hi:91,short:1,v:.75});tune(X,S,'vlnpizz',{lo:74,hi:91,short:1,v:.8});chords(X,b,['hornstac','hornstac','trpstac'],[[1,.3,1],[3,.3,.9]],{lo:55,v:.55});b.forEach(B=>{hitp(X,38,B.b+1,.28,{d:1});hitp(X,38,B.b+3,.3,{d:1});if(B.j%2===0)hitp(X,36,B.b,.45)})}
  else{tune(X,S,w,{lo:w==='bassoonstac'?48:62,short:1,v:.9});tune(X,S,'vlnpizz',{lo:67,short:1,v:.65})}}
 /* the way into a new part: a little chromatic slide */
 starts(X,(S)=>{if(X.talk||S.k==='outro')return;const m=62+mod(S.key+7-62,12);for(let k=0;k<4;k++)X.add('clarstac',S.b-1+k*.25,.2,m-4+k,.5+.08*k)});
 X.close=(B,d,e)=>{const k=B.key,n=(p,m)=>{let x=p;while(x<m-6)x+=12;while(x>m+5)x-=12;return x};/* the button: a rest, then plink */
  [['cbpizz',36],['vcpizz',48],['vlapizz',55],['vlnpizz',67],['bassoonstac',43],['clarstac',64],['tubastac',36]].forEach(([i,m],j)=>X.add(i,B.b,.4,n(k+(j===2?7:j===5?4:0),m),.85));hitp(X,76,B.b,.6);if(!X.talk){X.add('xylo',B.b,.4,n(k,84),.8);hitp(X,37,B.b,.5);hitp(X,81,B.b+1,.35)}}}
function feelgood(X){const r=X.R('band'),v=pick(r,['glock','piano','clarinet']),pl=pick(r,['marimba','kalimba']);use(X,'piano','basses','cellos','violas','violins2','violins','perc','glock');const pt=pick(r,[[0,1,2,1,3,2,1,2],[0,2,1,2,3,2,1,2],[0,1,2,3,2,1,2,1]]);
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C';
  if(S.k==='intro'){ost(X,b,pl,pt,{st:.5,lo:60,v:.65,len:1.6});b.forEach(B=>{if(B.j>=2)hitp(X,70,B.b+1,.4,{d:1})});continue}
  ost(X,b,pl,pt,{st:.5,lo:60,v:C?.75:.62,len:1.6});bass(X,b,'cbpizz',S.k==='A'?'two':'332',{v:.85});
  if(S.k!=='A'){chords(X,b,'piano',[[0,1.4,1],[1.5,1.4,.8],[3,.9,.85]],{lo:57,v:.55});bass(X,b,'vcspic','eight',{lo:36,v:.5})}
  if(S.k!=='A'||S.n>4)pad(X,S.k==='A'?b.slice(4):b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:71,v:C?.8:.55});
  if(t){if(S.k==='A')tune(X,S,v,{lo:v==='glock'?79:67,hi:v==='glock'?96:84,v:.72,tag:v==='piano'?'melody':''});else if(S.k[0]==='B')tune(X,S,'clarinet',{lo:62,v:.85,as:'B'});else if(C){tune(X,S,'violins',{lo:72,hi:89,v:.95});tune(X,S,'glock',{lo:84,hi:100,v:.55});counter(X,S,'horn',{lo:52,hi:66,v:.7})}else{tune(X,S,'violins',{lo:67,v:.88});if(S.k==='A3')tune(X,S,'flute',{lo:67,up:12,v:.6})}}
  const e=S.e[0];b.forEach(B=>{for(let k=0;k<8;k++)if(S.k!=='outro'||k%2===0)hitp(X,k%2?69:70,B.b+k/2,k%4===2?.5:.34,{d:.5});if(e>.38)for(const k of [1,3])hitp(X,39,B.b+k,C?.6:.45,{d:1});if(e>.5){hitp(X,36,B.b,.55,{d:2});hitp(X,36,B.b+2.5,.4,{d:1})}if(C)for(const k of [1,3])hitp(X,54,B.b+k,.5,{d:1})})}
 rises(X,{soft:1})}
function horror(X){const r=X.R('band'),box=pick(r,['glock','handchime','piano']),q=X.q;use(X,'basses','vctrem');X.close=(B,d)=>{X.add('basses',B.b,d*1.3,bassOf(B),.8);X.add('piano',B.b,d*2,bassOf(B,24),.7);X.add('vlntrem',B.b,d,84+mod(B.key+1,12)-(mod(B.key+1,12)>6?12:0),.45);X.add('fx',B.b,6,pick(r,[36,37]),.6);hitp(X,52,B.b,.5,{d:8})};
 const FXS=[36,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53];let lastFx=-1;const fx=(b,v)=>{let k;do k=pick(r,FXS);while(k===lastFx);lastFx=k;X.add('fx',b,Math.min(12,2*q),k,v)};
 X.secs.forEach((S,si)=>{const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  /* a low bed that never quite settles: the key note, now and then rubbed by the note above */
  b.forEach(B=>{const m=bassOf({...B,ch:{bass:0}});if(B.j%2===0)X.add('basses',B.b,q*Math.min(2,S.n-B.j)-.02,m,.75);if(C||B.j%4>1)X.add('cellos',B.b,q,m+12+(B.j%2?1:0),.55)});
  if(S.k==='intro'){fx(S.b+(r()*2|0),.55);if(S.n>2)fx(S.b+2*q+1,.5);b.forEach(B=>{if(B.j%2)X.add('glass',B.b,q,B.key+75-(B.key>8?12:0),.4)});return}
  /* clusters high up, quiet and trembling; closer and louder as it goes */
  const cl=B=>{const c=B.key+B.ch.t[0]+72-(B.key+B.ch.t[0]>12?12:0);return [c,c+1,c+6]};
  b.forEach(B=>{const c=cl(B);if(C||B.j%2===0||S.k[0]==='B'){X.add('vlntrem',B.b,q-.05,c[2],C?.95:.5);X.add('vlatrem',B.b,q-.05,c[0]-12,C?.9:.5);if(C||e>.35)X.add('vlntrem',B.b+(C?0:q/2),q-(C?.05:q/2),c[1],C?.95:.45,{tag:'2'})}if(C||S.k==='A3')X.add('vctrem',B.b,q-.05,48+mod(B.key+B.ch.t[1],12)-(mod(B.key+B.ch.t[1],12)>7?12:0),C?.95:.6)});
  /* an old musical box, or a piano in another room */
  if(t&&!C&&(S.k==='A'||S.k==='outro'||S.k==='A2'))tune(X,{...S,k:'A'},box,{lo:box==='piano'?72:79,hi:box==='piano'?86:93,v:.5,tag:box==='piano'?'melody':'',bars:S.k==='A'?undefined:i=>i%4<2});
  if(S.k[0]==='B'){b.forEach(B=>{if(B.j%2===0){X.add('vibesbow',B.b,q*1.5,B.key+B.ch.t[0]+60,.6);X.add('piano',B.b+q-1,3,bassOf(B,24),.62)}});if(t)tune(X,S,'violin',{lo:60,hi:74,v:.55,bars:i=>i%4<2})}
  if(!C)b.forEach(B=>{if(B.j%4===1&&r()<.85)fx(B.b+pick(r,[0,1,2]),.4+.3*e);if(B.j%4===3&&r()<.6){hitp(X,36,B.b+2,.4);hitp(X,36,B.b+2.5,.3)}});
  if(C){b.forEach(B=>{const low=bassOf(B,28);[0,1.5,3].forEach((k,j)=>{X.add('piano',B.b+k,1.2,bassOf(B,24),.85-.1*j);X.add('tbnstac',B.b+k,.5,low+12,.8);X.add('cbspic',B.b+k,.5,low,.9);hitp(X,36,B.b+k,.8-.15*j)});if(B.j%2===0)X.add('trombone',B.b,q*.95,low+18,.75);X.add('horn',B.b+2,1.9,low+25,.7);if(B.j%4===0){hitp(X,52,B.b,.7,{d:8});fx(B.b,.75)}
    for(let k=0;k<4;k++)X.add('vlnspic',B.b+k/2+2,.3,cl(B)[2]+(k%2),.7+.08*k)})}});
 /* it stops, and then */
 starts(X,(S,P,i)=>{if(S.k==='C'){swell(X,S.b,.95);X.add('timproll',S.b-q,q-.05,41+mod(X.key+3,12)%8,.9);hitp(X,36,S.b,1);hitp(X,49,S.b,.7);X.add('timp',S.b,4,40,1);for(const m of [0,1,6,7])X.add('piano',S.b,4,X.key+(X.key>6?24:36)+m,.95);run(X,'vlnspic',S.b,90,8,{st:.125,v:.8})}else if(S.e[0]>P.e[1])swell(X,S.b,.45)})}
function suspense(X){const r=X.R('band'),tick=pick(r,[75,76,60]),low=pick(r,['piano','vcpizz']),q=X.q,pt=pick(r,[[0,null,0,1,0,null,0,2],[0,0,1,0,0,2,0,1],[0,null,0,0,1,null,0,0]]);use(X,'basses','cellos','piano','horn','trombone','timp','perc','violas');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  bass(X,b,'basses','hold',{v:.75});b.forEach(B=>{for(let k=0;k<q;k++)hitp(X,tick,B.b+k,k?.3:.42,{d:.6});if(e>.3)for(let k=0;k<q;k++)hitp(X,70,B.b+k+.5,.28,{d:.5})});
  if(S.k==='intro'){b.forEach(B=>{if(B.j%2===0)X.add(low==='piano'?'piano':'vcpizz',B.b,3,bassOf(B,low==='piano'?26:36),.65)});if(S.n>2)X.add('vlntrem',S.b+2*q,q*(S.n-2)-.1,X.key+72,.4);continue}
  if(S.k==='outro'){b.forEach(B=>X.add('piano',B.b,3,bassOf(B,26),.65));X.add('vlntrem',S.b,q*S.n-.1,X.key+72,.45);continue}
  ost(X,b,'vcspic',pt,{st:.5,lo:40,v:C?.9:.7,acc:[0,3,6],per:8});if(e>.4||C)ost(X,b,'vlaspic',[0,1,0,2,0,1,0,2],{st:.25,lo:52,v:C?.85:.58,acc:[0,6,12]});
  if(S.k!=='A')pad(X,b,[['vlatrem',0],['vlntrem',1]],{lo:58,hi:76,v:.5});
  b.forEach(B=>{if(B.j%4===0)X.add('piano',B.b,4,bassOf(B,26),.7+.2*e);if(e>.45&&B.j%2===1)X.add('timp',B.b+3,.8,timpOf(B),.55)});
  if(e>.4)b.forEach(B=>{if(B.j%2===0){const lo=bassOf(B,28);X.add('trombone',B.b,q*1.8,lo+12,.7);X.add('horn',B.b,q*1.8,lo+19,.62)}});
  if(t){if(S.k==='A')tune(X,S,'clarinet',{lo:52,hi:67,v:.75});else if(S.k[0]==='B')tune(X,S,'vibes',{lo:64,v:.72});else if(!C)tune(X,S,'violin',{lo:64,v:.8});else{tune(X,S,'violins',{lo:72,hi:88,v:.95,full:1});tune(X,S,'horn',{lo:55,hi:72,v:.9,tag:'melody',full:1})}}
  if(C){bass(X,b,'cbspic','eight',{v:.85});b.forEach(B=>{hitp(X,41,B.b,.75);hitp(X,41,B.b+1.5,.6);hitp(X,45,B.b+3,.65);if(B.j%4===0)hitp(X,36,B.b,.85);X.add('tubastac',B.b,.5,bassOf(B,29),.8)})}}
 rises(X)}
function action(X){const r=X.R('band'),q=X.q,o1=pick(r,[[0,0,1,0,2,0,1,0],[0,1,0,2,0,1,0,2],[0,0,0,1,0,0,2,1]]),dr=pick(r,[[0,1.5,3],[0,.75,1.5,2.5,3],[0,1,1.5,2.5,3.5]]);use(X,'basses','cellos','horn','trombone','tuba','trumpet','timp','perc','violins');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],B2=S.k[0]==='B';
  ost(X,b,'vcspic',o1,{st:.25,lo:40,v:.8,acc:[0,3,6,8,11,14],per:16});if(S.k==='intro'){b.forEach(B=>{if(B.j%2===0){hitp(X,36,B.b,.7);X.add('piano',B.b,2,bassOf(B,24),.75)}});if(S.n>2)ost(X,b.slice(2),'vlaspic',o1,{st:.25,lo:52,v:.65,acc:[0,3,6,8,11,14],per:16});continue}
  bass(X,b,'cbspic','eight',{v:.85});ost(X,b,'vlaspic',o1,{st:.25,lo:52,v:.75,acc:[0,3,6,8,11,14],per:16});if(e>.5||C)ost(X,b,'vlnspic',[2,1,0,1,2,1,0,1],{st:.25,lo:64,v:.78,acc:[0,3,6,8,11,14],per:16});
  b.forEach(B=>{const lo=bassOf(B,29);dr.forEach((k,j)=>{hitp(X,j%3===2?45:41,B.b+k,.62+.25*e,{d:2});if(e>.45)hitp(X,38,B.b+k,.22+.25*e,{d:1})});if(B.j%2===0)hitp(X,36,B.b,.7+.2*e);if(e>.5||C)for(let k=0;k<8;k++)hitp(X,k%2?40:38,B.b+k/2,(k%4===2?.45:.24)*(C?1.15:1),{d:.5});if(C&&B.j%2===0)hitp(X,90,B.b+2,.5,{d:2});
   dr.slice(0,3).forEach(k=>{X.add('tbnstac',B.b+k,.4,lo+12,.6+.25*e);if(e>.45)X.add('tubastac',B.b+k,.4,lo,.65+.2*e)});if(e>.4)X.add('timp',B.b,1.5,timpOf(B),.65+.2*e);if(e>.55)X.add('timp',B.b+3,.8,timpOf(B,1),.6)});
  if(t){if(S.k==='A'){tune(X,S,'horn',{lo:55,hi:70,v:.9,full:1})}else if(B2){tune(X,S,'violins',{lo:67,hi:84,v:.9,full:1});pad(X,b,[['trombone',0],['horn',1]],{lo:45,hi:62,v:.75})}else if(C){tune(X,S,'trumpet',{lo:64,hi:81,v:.95,full:1});tune(X,S,'horn',{lo:55,hi:72,v:1,full:1});tune(X,S,'violins',{lo:76,hi:93,v:.9,full:1});pad(X,b,[['trombone',0]],{n:3,lo:43,hi:57,v:.85});bass(X,b,'tuba','hold',{lo:29,v:.8})}else{tune(X,S,'horn',{lo:55,hi:72,v:.95,full:1});tune(X,S,'violins',{lo:67,hi:84,v:.8,full:1});pad(X,b,[['trombone',0]],{n:3,lo:43,hi:57,v:.7})}}
  else pad(X,b,[['trombone',0],['horn',1]],{lo:43,hi:60,v:.65})}
 rises(X);starts(X,(S)=>{if(S.e[0]>.45){run(X,'vlnspic',S.b,84,8,{st:.125,v:.7});for(let k=0;k<4;k++)hitp(X,k%2?45:41,S.b-1+k*.25,.55+.1*k,{d:1})}})}
function epic(X){const r=X.R('band'),q=X.q,o1=pick(r,[[0,1,2,1,0,1,2,1],[0,0,1,1,2,2,1,1],[0,2,1,2,0,2,1,2]]),dr=pick(r,[[[0,1],[1.5,.7],[2,.8],[3,.75],[3.5,.6]],[[0,1],[.75,.6],[1.5,.8],[2.5,.7],[3,.85]],[[0,1],[1,.6],[2,.85],[2.75,.6],[3,.8],[3.5,.7]]]);use(X,'basses','cellos','violas','violins','violins2','horn','trombone','tuba','trumpet','timp','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],o=S.k==='outro';
  if(S.k==='intro'){pad(X,b,[['cellos',0],['violas',1]],{lo:43,hi:60,v:.7});bass(X,b,'basses','hold',{v:.75});if(t)tune(X,{...S,k:'A'},'horn',{lo:55,hi:70,v:.7,bars:i=>S.n<=2||i>=0});b.forEach(B=>{if(B.j%2===0)hitp(X,36,B.b,.5)});continue}
  pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:48,hi:C?74:69,v:C?.9:.68});bass(X,b,'basses','hold',{v:.85});
  ost(X,b,'vlaspic',o1,{st:.5,lo:55,v:.68,acc:[0,3,6]});if(e>.45)ost(X,b,'vcspic',[0,0,1,0,0,2,0,1],{st:.25,lo:40,v:.7,acc:[0,6,12]});if(C)ost(X,b,'vlnspic',[2,1,0,1,2,1,0,1],{st:.25,lo:67,v:.6,acc:[0,4,8,12]});
  if(e>.32)b.forEach(B=>{dr.forEach(([k,a])=>{hitp(X,k%1?45:41,B.b+k,a*(.5+.4*e),{d:2});if(e>.55)X.add('timp',B.b+k,1,timpOf(B,k>=2),a*(.45+.35*e))});if(B.j%2===0||C)hitp(X,36,B.b,.55+.35*e);if(e>.5)for(const k of [0,.5,.75,1,2,2.5,2.75,3])hitp(X,k%1?40:38,B.b+k,(k%1?.22:.34)*(.7+.6*e),{d:.5});if((C||e>.6)&&B.j%4===0)hitp(X,49,B.b,.6)});
  if(t||o){if(S.k==='A')tune(X,S,'horn',{lo:55,hi:72,v:.92,full:1});else if(S.k[0]==='B'){tune(X,S,'violins',{lo:69,hi:86,v:.92,full:1});counter(X,S,'cello',{lo:48,hi:64,v:.85})}else if(C){tune(X,S,'trumpet',{lo:65,hi:82,v:.95,full:1});tune(X,S,'horn',{lo:55,hi:72,v:1,full:1});tune(X,S,'violins',{lo:77,hi:94,v:.95,full:1})}else{tune(X,S,'violins',{lo:67,hi:84,v:.9,full:1});tune(X,S,'horn',{lo:55,hi:70,v:.8,full:1})}}
  if(e>.5||C){pad(X,b,[['trombone',0]],{n:3,lo:43,hi:58,v:.78});bass(X,b,'tuba','hold',{lo:29,v:.75})}}
 rises(X);starts(X,S=>{if(S.e[0]>.5){run(X,'violins2',S.b,79,8,{st:.125,v:.75});run(X,'flute',S.b,91,8,{st:.125,v:.7})}})}
function mystery(X){const r=X.R('band'),v=pick(r,['trpmute','clarinet','vibes']),q=X.q;use(X,'cbpizz','vibes','violas','cellos','violins2');X.close=(B,d)=>{X.add('cbpizz',B.b,3,bassOf(B,28),.8);const w=voices(chordOf('im6'.replace('im6','i6')),B.key,4,55,76);w.forEach((m,k)=>X.add('vibes',B.b+k*.12,6,m,.6));pad(X,[{...B,ch:chordOf('i')}],[['cellos',0],['violas',1],['violins2',2]],{lo:46,hi:67,v:.55});X.add('piano',B.b,5,bassOf(B,28),.5);hitp(X,51,B.b,.35)};
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  bass(X,b,'cbpizz',S.k==='intro'||S.k==='outro'?'two':'walk',{v:.8,lo:28});
  b.forEach(B=>{const v4=voices(B.ch,B.key,4,55,74,X.vb);X.vb=v4;v4.forEach((m,k)=>X.add('vibes',B.b+(B.j%2?1.5:0),3,m,.5));if(S.k!=='intro'){hitp(X,51,B.b,.16,{d:3});hitp(X,70,B.b+1,.24,{d:1});hitp(X,70,B.b+3,.26,{d:1});hitp(X,69,B.b+1.62,.16,{d:1});hitp(X,69,B.b+3.62,.18,{d:1})}});
  if(S.k==='intro'){if(S.n>2)X.add('vibesbow',S.b+2*q,q*1.8,S.key+67,.4);continue}
  if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:46,hi:68,v:C?.8:.55});
  if(t){if(S.k[0]==='B')tune(X,S,v==='clarinet'?'flute':'clarinet',{lo:v==='clarinet'?60:52,hi:v==='clarinet'?76:70,v:.8});else if(C){tune(X,S,'violins',{lo:67,hi:84,v:.9});tune(X,S,'trpmute',{lo:62,hi:79,v:.8});counter(X,S,'cello',{lo:45,hi:60,v:.75})}else tune(X,S,S.k==='A'||S.k==='outro'?v:v==='trpmute'?'clarinet':'trpmute',{lo:v==='vibes'&&S.k==='A'?65:62,v:.85})}
  if(e>.42)b.forEach(B=>{if(B.j%4===3){X.add('piano',B.b+2.5,1.5,bassOf(B,28),.6);X.add('bassoonstac',B.b+2.5,.4,bassOf(B,36),.6)}})}
 rises(X,{soft:1})}
function fantasy(X){const r=X.R('band'),q=X.q,v=pick(r,['flute','oboe','clarinet']),sp=pick(r,['glock','handchime']),pt=q===3?[0,1,2,3,2,1]:pick(r,[[0,1,2,3,4,3,2,1],[0,2,1,3,2,4,3,2]]);use(X,'harp','basses','cellos','violas','violins','violins2','horn','perc','glock');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  ost(X,b,sp,pt,{st:.5,lo:sp==='glock'?79:72,v:S.k==='intro'?.5:.42,len:2});flow(X,b,'harp',{v:.55,st:q===3?.5:.5,pat:q===3?['b','5',0,1,2,1]:['b','5',0,1,2,1,2,1]});
  if(S.k==='intro'){hitp(X,84,S.b,.5,{d:6});if(S.n>2)pad(X,b.slice(2),[['violas',0],['violins2',1]],{lo:58,hi:74,v:.5});continue}
  pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:C?76:72,v:C?.88:.58});if(S.k!=='A'||S.n>4)bass(X,b,'basses','hold',{v:C?.85:.6});
  if(t){if(S.k==='A'||S.k==='outro')tune(X,S,v,{lo:v==='clarinet'?62:69,v:.88});else if(S.k[0]==='B'){tune(X,S,'horn',{lo:55,hi:72,v:.8});tune(X,S,'flute',{lo:72,hi:89,v:.55,as:'A',bars:i=>i%4>=2})}else if(C){tune(X,S,'violins',{lo:74,hi:91,v:1,full:1});tune(X,S,'horn',{lo:55,hi:72,v:.92,full:1});tune(X,S,'flute',{lo:74,hi:93,v:.7});X.bars}else{tune(X,S,'violins',{lo:69,hi:86,v:.85});counter(X,S,'cello',{lo:50,hi:65,v:.7})}}
  if(C||e>.55){b.forEach(B=>{X.add('timp',B.b,2,timpOf(B),.6);if(B.j%4===0){hitp(X,49,B.b,.5);hitp(X,36,B.b,.6)}hitp(X,81,B.b+q-1,.3)});pad(X,b,[['trombone',0]],{n:3,lo:45,hi:60,v:.62})}}
 rises(X);starts(X,(S)=>{if(S.k==='outro')return;hitp(X,84,Math.max(0,S.b-2),.45,{d:6});run(X,'harp',S.b,88,12,{st:.125,v:.55,len:1.5});if(S.e[0]>.4)run(X,'flute',S.b,86,8,{st:.125,v:.55})})}
function western(X){const r=X.R('band'),q=X.q,v=pick(r,['harmonica','twang','trumpet']);use(X,'twang','basses','cellos','violas','violins','violins2','horn','trumpet','timp','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  /* the guitar: a low string and two high ones, a horse at a walk */
  flow(X,b,'twang',{lo:40,mid:52,v:.7,st:.5,pat:['b',null,1,2,'5',null,1,2]});
  if(S.k==='intro'){b.forEach(B=>{if(B.j%2===0)X.add('tubular',B.b,6,B.key+B.ch.t[0]+60,.5)});if(t&&S.n>2)tune(X,{...S,k:'A'},'harmonica',{lo:67,v:.6,bars:i=>i>=2});continue}
  bass(X,b,'cbpizz','two',{v:.8});b.forEach(B=>{for(let k=0;k<q;k++){hitp(X,60,B.b+k,.34,{d:.5});hitp(X,61,B.b+k+.5,.26,{d:.5});if(e>.4)hitp(X,61,B.b+k+.75,.22,{d:.5})}hitp(X,54,B.b+1,.34,{d:1});hitp(X,54,B.b+3,.36,{d:1})});
  if(S.k!=='A')pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:C?74:70,v:C?.88:.6});
  if(t){if(S.k==='A'||S.k==='outro')tune(X,S,v,{lo:v==='twang'?64:67,hi:v==='twang'?78:82,v:.85,tag:v==='twang'?'melody':''});else if(S.k[0]==='B')tune(X,S,v==='harmonica'?'trumpet':'harmonica',{lo:66,v:.8});else if(C){tune(X,S,'trumpet',{lo:67,hi:84,v:.95,full:1});tune(X,S,'violins',{lo:74,hi:91,v:.92,full:1});counter(X,S,'horn',{lo:52,hi:67,v:.85})}else{tune(X,S,'violins',{lo:69,hi:86,v:.85});counter(X,S,'horn',{lo:50,hi:64,v:.65})}}
  if(e>.5||C){bass(X,b,'vcspic','gallop',{lo:38,v:.7});b.forEach(B=>{X.add('timp',B.b,1.5,timpOf(B),.6+.2*e);X.add('timp',B.b+3,.8,timpOf(B,1),.55);if(C){hitp(X,38,B.b+1,.35,{d:1});hitp(X,38,B.b+3,.4,{d:1});if(B.j%4===0){hitp(X,49,B.b,.55);X.add('tubular',B.b,6,B.key+B.ch.t[0]+60,.7)}}})}
  if(B2(S)&&t)X.add('perc',S.b,2,58,.35)}
 rises(X)}
const B2=S=>S.k==='B';
function doc(X){const r=X.R('band'),q=X.q,p1=pick(r,[[0,2,1,2,3,1,2,1],[0,1,3,1,2,1,3,1],[0,3,2,1,3,2,1,2]]),pl=pick(r,['marimba','piano','kalimba']),v=pick(r,['clarinet','oboe','cello','horn']);use(X,'piano','basses','cellos','violas','violins','violins2','perc');
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  ost(X,b,pl,p1,{st:.5,lo:pl==='kalimba'?62:60,v:.55,len:1.8,acc:[0,3,6]});if(S.k==='intro'){b.forEach(B=>{if(B.j%2===0)X.add('piano',B.b,7,bassOf(B,33),.5)});continue}
  if(S.k!=='A'||S.i>1)ost(X,b,pl==='marimba'?'piano':'marimba',[0,null,null,1,null,null,2,null],{st:.5,lo:67,v:.45,len:2.4});
  pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:50,hi:C?74:71,v:C?.82:.55});if(S.k!=='A')bass(X,b,'basses','hold',{v:.7});else b.forEach(B=>X.add('piano',B.b,q,bassOf(B,33),.52));
  if(t){if(S.k==='A'||S.k==='outro')tune(X,S,v,{lo:v==='cello'?52:v==='horn'?55:64,hi:v==='cello'?69:v==='horn'?70:81,v:.82});else if(S.k[0]==='B')tune(X,S,'flute',{lo:69,v:.78});else if(C){tune(X,S,'violins',{lo:72,hi:89,v:.95,full:1});counter(X,S,'horn',{lo:52,hi:66,v:.78})}else{tune(X,S,'violins',{lo:67,hi:84,v:.82});counter(X,S,'cello',{lo:48,hi:62,v:.62})}}
  if(e>.42||C)b.forEach(B=>{for(let k=0;k<8;k++)hitp(X,k%2?69:70,B.b+k/2,k%4===2?.36:.22,{d:.5});if(C){hitp(X,36,B.b,.5);hitp(X,41,B.b+2.5,.32);if(B.j%4===0)hitp(X,51,B.b,.4)}});if(C)bass(X,b,'vcspic','eight',{lo:36,v:.55})}
 rises(X,{soft:1})}
/* few players, a small figure that stays the same while the harmony moves under it, and room between the phrases. No drums, no swells into the parts */
/* curious, dreaming or playful, never heavy (Dary, Dec 27, on the first version: "för ödesmättade"): few and light instruments, high register, air between the phrases */
function art(X){const r=X.R('band'),q=X.q,any=pick(r,['curious','dream','play']),kind=X.mood||any,bell=pick(r,['vibes','kalimba','handchime']),wind=pick(r,['clarinet','flute']),
 pt=q===3?pick(r,[[0,null,2,1,null,3],[null,0,2,null,3,1]]):pick(r,[[0,null,2,1,null,3,null,2],[0,2,null,3,null,1,2,null],[null,0,2,null,3,null,1,null]]);use(X);
 const step=(b,v)=>b.forEach(B=>{const m=bassOf(B,33),t=B.key+B.ch.t[2];let f=t;while(f>m+9)f-=12;while(f<m)f+=12;X.add('vcpizz',B.b,1,m+(m<36?12:0),v);if(B.j%2||q===3)X.add('vlapizz',B.b+(q===3?2:2.5),.6,f+12,v*.75);if(B.j%4===3)X.add('vlnpizz',B.b+q-.5,.5,snapTo(f+26,scaleOn(X.g.mode,B.ch),B.key),v*.7)});
 const left=(b,v)=>b.forEach(B=>{const m=bassOf(B,40),w=voices(B.ch,B.key,2,57,71,X.al);X.al=w;X.add('piano',B.b,q,m,v);w.forEach((x,k)=>X.add('piano',B.b+1+k*.5,q-1-k*.5,x,v*.78))});
 const dots=(b,inst,lo,v)=>ost(X,b,inst,pt,{st:.5,lo,v,len:3,acc:[0]});
 const air=(b,v)=>pad(X,b,[['violas',0],['violins2',1],['violins',2]],{lo:60,hi:81,v});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',M=S.k[0]==='B',sing=i=>i%4!==3||i===S.n-1; /* every fourth bar nobody sings */
  const own=kind==='curious'?()=>step(b,.95):kind==='dream'?()=>dots(b,bell,bell==='vibes'?62:67,.6):()=>left(b,.78);
  if(S.k==='intro'){own();continue}
  if(S.k==='outro'){own();if(t)tune(X,{...S,k:'A'},'piano',{lo:72,v:.7,tag:'melody',bars:i=>i%2===0});continue}
  if(kind==='curious'){step(b,1);if(S.k!=='A')dots(b,'piano',67,.45);if(C)air(b,.42)}
  else if(kind==='dream'){dots(b,bell,bell==='vibes'?62:67,.8);b.forEach(B=>{if(B.j%2===0)X.add('piano',B.b,q*2,bassOf(B,38),.5)});if(S.k!=='A')air(b,C?.5:.34)}
  else{left(b,.8);step(b,S.k==='A'?.7:.85);if(C){air(b,.42);dots(b,'glock',79,.34)}}
  if(M)b.forEach(B=>{if(B.j%4===2)harpUp(X,B,{v:.45,st:.25})});
  if(!t)continue;
  const up=wind==='flute'?{lo:69,hi:86}:{lo:62,hi:79};
  if(C){tune(X,S,'violin',{lo:69,hi:86,v:.62});tune(X,S,'piano',{lo:72,hi:89,v:.75,tag:'melody'});counter(X,S,'clarinet',{lo:55,hi:69,v:.5})}
  else if(M)tune(X,S,kind==='dream'?'oboe':wind==='flute'?'clarinet':'flute',{lo:wind==='flute'||kind==='dream'?64:69,v:.62,bars:sing});
  else if(kind==='dream')tune(X,S,'piano',{lo:71,hi:88,v:.85,tag:'melody',bars:sing});
  else tune(X,S,wind,{...up,v:.68,bars:sing})}
 X.close=(B,d)=>{const l=bassOf(B,38);X.add('piano',B.b,d*2,l,.55);voices(B.ch,B.key,4,64,86).forEach((m,k)=>X.add('piano',B.b+.4+k*.4,d*2,m,.6-.05*k));if(kind!=='play')X.add(kind==='dream'?bell:'vlnpizz',B.b+2.2,2,snapTo(81,new Set(B.ch.t),B.key),.6)}}
function youth(X){const r=X.R('band'),q=X.q,lead=pick(r,['piano','twang','glock']),pt=pick(r,[[0,2,3,2,4,2,3,2],[0,3,2,3,4,3,2,1],[0,2,4,2,3,2,4,3]]),kick=pick(r,[[0,1.5,2.5],[0,2,2.5],[0,.5,2.5]]),str=pick(r,[[[0,1],[1,.7],[1.5,.6],[2.5,.75],[3,.8],[3.5,.6]],[[0,1],[1,.75],[1.5,.6],[2,.7],[2.5,.65],[3.5,.7]]]);use(X);
 const K=(k,b,v)=>X.add('kit',b,k===49||k===51||k===46?4:1,k,v,{x:1});
 const gtr=B=>{let m=B.key+B.ch.t[0];while(m>=52)m-=12;while(m<40)m+=12;const s=new Set(B.ch.t),L=[m];while(L.length<6)L.push(stepBy(L.at(-1),1,s,B.key));if(L[1]-L[0]<5)L.splice(1,1);return L.slice(0,5)}; /* low string first */
 const arp=(b,v)=>b.forEach(B=>{const g=gtr(B);pt.forEach((k,n)=>X.add('twang',B.b+n/2,n?1.4:3.5,g[k],v*(n%4?.8:1)))});
 const strum=(b,v)=>b.forEach(B=>{const g=gtr(B);str.forEach(([t,a],n)=>{const d=(str[n+1]?.[0]??q)-t,up=t%1>0,N=up?g.slice(2).reverse():g;N.forEach((m,k)=>X.add('agtr',B.b+t+k*.028,d-k*.028,m,v*a*(up?.85:1)))})});
 const power=(b,v)=>b.forEach(B=>{let m=B.key+B.ch.bass;while(m>=52)m-=12;while(m<40)m+=12;for(let k=0;k<8;k++)[m,m+7,m+12].forEach((x,i)=>X.add('egtr',B.b+k/2+i*.012,.45,x,v*(k===0?1:k%2?.62:.76)))});
 const keys=(b,v)=>b.forEach(B=>{const w=voices(B.ch,B.key,3,57,74,X.yk);X.yk=w;for(const [t,d,a] of [[0,1.5,1],[1.5,1,.75],[2.5,1.5,.85]])w.forEach(m=>X.add('piano',B.b+t,d,m,v*a));X.add('piano',B.b,q,bassOf(B,33),v*.95)});
 const low=(b,full)=>b.forEach(B=>{const m=bassOf(B,28),L=full?[0,.5,1,1.5,2,2.5,3,3.5]:[0,1.5,2.5];L.forEach((t,n)=>X.add('ebass',B.b+t,(L[n+1]??q)-t-.04,m,full?(n%2?.66:.82):.72))});
 /* how: 1 rim and closed hats, 2 the full beat, 3 open hats and crash. The last bar of a part leads into the next */
 const beat=(S,how)=>S.bars.forEach(B=>{const fill=B.last&&S.n>=4&&S.i<X.secs.length-1;for(let k=0;k<(fill?6:8);k++)K(how===3&&k%2===0?46:42,B.b+k/2,how===3?(k%2?.4:.55):k%2?.32:.5);
  (how===1?[0,2.5]:kick).forEach(t=>K(36,B.b+t,how===1?.55:t?.72:.88));for(const t of [1,3])if(!(fill&&t===3))K(how===1?37:38,B.b+t,how===1?.45:.82);if(how>1&&(B.j===0||how===3&&B.j===4))K(49,B.b,B.j?.65:how===3?.85:.6);
  if(fill)(how===1?[[3,38,.4],[3.5,38,.55]]:[[3,38,.7],[3.25,38,.6],[3.5,48,.75],[3.75,45,.85]]).forEach(([t,k,v])=>K(k,B.b+t,v))});
 const sing=(S,o={})=>{if(lead==='twang')tune(X,S,'twang',{lo:62,hi:76,v:1,tag:'melody',...o});else if(lead==='glock')tune(X,S,'glock',{lo:79,hi:96,v:1,...o});else tune(X,S,'piano',{lo:69,hi:86,v:.95,tag:'melody',...o})};
 const str3=(b,hi,v)=>pad(X,b,[['cellos',0],['violas',1],['violins2',2]],{lo:51,hi,v});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0];
  if(S.k==='intro'){arp(b,.8);if(S.n>2){low(b.slice(2),false);b.slice(2).forEach(B=>{for(let k=0;k<4;k++)K(42,B.b+k,.35)})}continue}
  if(S.k==='outro'){arp(b,.75);keys(b,.55);low(b,false);if(t)sing({...S,k:'A'},{bars:i=>i%4<2});continue}
  if(S.k==='A'){arp(b,.8);low(b,false);beat(S,1);if(t)sing(S)}
  else if(S.k[0]==='B'){keys(b,.72);str3(b,71,.5);low(b,false);if(t)tune(X,S,'violin',{lo:64,v:.62});b.forEach(B=>{K(36,B.b,.6);K(37,B.b+2,.45);if(B.last&&S.i<X.secs.length-1)for(let k=0;k<8;k++)K(38,B.b+2+k/4,.3+.07*k)})}
  else if(C){strum(b,X.talk?.6:.85);keys(b,.66);low(b,true);beat(S,X.talk?2:3);str3(b,74,.62);if(t){power(b,.8);tune(X,S,'violins',{lo:72,hi:89,v:.72,full:1});sing(S,{full:1})}}
  else{strum(b,.8);arp(b,.55);low(b,e>.45);beat(S,2);if(e>.45)keys(b,.6);if(t)sing(S)}}
 X.close=(B,d,e)=>{gtr(B).forEach((m,k)=>{X.add('agtr',B.b+k*.04,d*2,m,.8);X.add('twang',B.b+k*.04,d*2,m,.6)});X.add('ebass',B.b,d*1.4,bassOf(B,28),.8);X.add('piano',B.b,d*2,bassOf(B,33),.7);voices(B.ch,B.key,3,57,74).forEach(m=>X.add('piano',B.b,d*2,m,.65));if(e>.4||X.end==='hit'){K(36,B.b,.9);K(49,B.b,.75)}}}
/* the tougher one beside it (Dary, Dec 27: "en tuffare storstadsdjungel variant"): one riff on dirty bass and two crunch guitars, a hard groove, strings that never let go */
function city(X){const r=X.R('band'),q=X.q,riff=pick(r,[[[0,0],[.75,0],[1.5,3],[2,0],[2.75,-2],[3.25,3],[3.5,5]],[[0,0],[.5,0],[.75,3],[1.5,0],[2.5,5],[3,3],[3.5,-2]],[[0,0],[1,0],[1.5,5],[1.75,3],[2.5,0],[3,-2],[3.5,3]],[[0,0],[.25,0],[.75,0],[1.5,6],[2,5],[2.5,3],[3.25,0]]]),kick=pick(r,[[0,.75,2.5],[0,1.5,1.75,2.5],[0,.75,1.75,2.75]]),hook=pick(r,['trpmute','egtr','twang']),nerve=pick(r,[[0,0,3,0,0,2,0,3],[0,3,0,2,0,3,2,0],[0,0,2,3,0,0,3,2]]);use(X);
 const K=(k,b,v)=>X.add('kit',b,k===49||k===51||k===46?4:1,k,v,{x:1}),pent=new Set([0,3,5,6,7,10]);
 const root=B=>{let m=B.key+B.ch.bass;while(m>=40)m-=12;while(m<28)m+=12;return m};
 /* the riff belongs to the key; on another chord it moves with the bass and keeps to the scale. The last bar of four leaves its tail open */
 const line=B=>{const m=root(B),home=B.ch.bass===0,sc=scaleOn(X.g.mode,B.ch),L=B.j%4===3?riff.filter(x=>x[0]<2.5):riff;return L.map(([b,n],i)=>{const nx=L[i+1]?.[0]??(B.j%4===3?3:q);let x=n?snapTo(m+n,home?pent:sc,B.key,n>0?1:-1):m;while(x<28)x+=12;return [b,Math.min(1,nx-b)-.06,x]})};
 const low=(b,v)=>b.forEach(B=>line(B).forEach(([t,d,m],i)=>X.add('dbass',B.b+t,d,m,v*(i?.84:1))));
 const gtr=(b,v,two)=>b.forEach(B=>line(B).forEach(([t,d,m],i)=>{const g=m+12<40?m+24:m+12;for(const [k,x] of [g,g+7].entries()){X.add('egtr',B.b+t+k*.01,d,x,v*(i?.82:1));if(two)X.add('egtr2',B.b+t+.02+k*.012,d,x,v*(i?.8:1))}}));
 const wall=(b,v)=>b.forEach(B=>{let g=root(B)+12;if(g<40)g+=12;for(const [t,d] of [[0,1.4],[1.5,.9],[2.5,1.4]])for(const [k,x] of [g,g+7,g+12].entries()){X.add('egtr',B.b+t+k*.012,d,x,v);X.add('egtr2',B.b+t+.02+k*.014,d,x,v*.95)}});
 /* how: 1 rim and hats, 2 the full beat, 3 with open hats and crashes, 0 half time on the toms */
 const beat=(S,how)=>S.bars.forEach(B=>{const fill=B.last&&S.n>=4&&S.i<X.secs.length-1,end=fill?3:4;
  if(how===0){for(const [t,k,v] of [[0,45,.8],[.75,45,.5],[1.5,48,.6],[2,38,.85],[2.75,45,.55],[3.5,48,.55]])if(t<end)K(k,B.b+t,v);K(36,B.b,.85);for(let k=0;k<4;k++)K(51,B.b+k,.38)}
  else{for(let k=0;k<end*4;k++)if(how<3||k%2===0)K(how===3&&k%4===2?46:42,B.b+k/4,how===3?(k%4?.5:.6):k%4===0?.55:k%2?.24:.4);
   kick.forEach(t=>K(36,B.b+t,how===1?.7:t?.8:.95));for(const t of [1,3])if(t<end)K(how===1?37:38,B.b+t,how===1?.55:.92);if(how>1)for(const t of [1.75,2.25])K(38,B.b+t,.2)}
  if(how&&how>1&&(B.j===0||how===3&&B.j%4===0))K(49,B.b,B.j?.7:.85);
  if(fill)[[3,38,.75],[3.25,38,.65],[3.5,48,.85],[3.75,45,.95]].forEach(([t,k,v])=>K(k,B.b+t,v))});
 const nervous=(b,v)=>ost(X,b,'vlaspic',nerve,{st:.25,lo:55,v,acc:[0,3,6,8,11,14],per:16}),dread=(b,v)=>{pad(X,b,[['vlatrem',1],['vlntrem',2]],{n:3,lo:57,hi:76,v})};
 const sing=(S,o={})=>hook==='trpmute'?tune(X,S,'trpmute',{lo:62,hi:78,v:.9,...o}):tune(X,S,hook,{lo:hook==='egtr'?60:62,hi:76,v:1,tag:'melody',...o});
 const stab=b=>b.forEach(B=>{if(B.j%2===1){const m=root(B)+12;for(const t of [2.5,3.25]){X.add('tbnstac',B.b+t,.3,m,.75);X.add('tbnstac',B.b+t,.3,m+7,.7);X.add('trpstac',B.b+t,.3,snapTo(66,new Set(B.ch.t),B.key),.65)}}});
 for(const S of X.secs){const b=S.bars,t=!X.talk,C=S.k==='C',e=S.e[0],calm=X.talk;
  if(S.k==='intro'){low(b,.85);b.forEach(B=>{for(let k=0;k<16;k++)if(B.j||k%2===0)K(42,B.b+k/4,k%4===0?.5:.26)});if(S.n>2){dread(b.slice(2),.5);for(const B of b.slice(2))kick.forEach(t=>K(36,B.b+t,.7))}continue}
  if(S.k==='outro'){low(b,.9);gtr(b,1,1);beat(S,2);continue}
  if(S.k==='A'){low(b,.9);beat(S,calm?1:2);if(!calm)gtr(b,.95);if(t)sing(S,{bars:i=>i%4!==1})}
  else if(S.k[0]==='B'){b.forEach(B=>X.add('dbass',B.b,q-.1,root(B),.85));beat(S,calm?1:0);dread(b,.62);b.forEach(B=>{const v=voices(B.ch,B.key,3,57,74);[0,1.5,3].forEach((t,k)=>X.add('twang',B.b+t,2,v[k],.7))});if(t)tune(X,S,'violins',{lo:67,hi:84,v:.66,full:1})}
  else if(C){low(b,1);beat(S,calm?2:3);nervous(b,.55);if(t){wall(b,1);stab(b);tune(X,S,'violins',{lo:72,hi:89,v:.6,full:1});sing(S,{full:1})}else gtr(b,.6)}
  else{low(b,.95);beat(S,calm?1:2);nervous(b,.48);if(!calm){gtr(b,1,1);stab(b)}if(t)sing(S)}}
 X.close=(B,d,e)=>{let g=root(B)+12;if(g<40)g+=12;X.add('dbass',B.b,d,root(B),1);for(const x of [g,g+7,g+12])for(const i of ['egtr','egtr2'])X.add(i,B.b,d,x,.95);X.add('piano',B.b,d,bassOf(B,24),.9);K(36,B.b,1);K(38,B.b,.8);K(49,B.b,.95)}}

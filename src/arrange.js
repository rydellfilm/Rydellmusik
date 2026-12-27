/* New arrangements of an opened song (Dary, Dec 27: "göra nya arr av midi låtar efter genrer ex onelissin kaansa med piano och stråkar").
   The tune, the chords and the form of the song stay. Who plays, how they play and the rhythm are written anew.
   No sound and no page here, so it can be tested alone: tools/arrange-check.mjs. The song is read by addpart.js (bars, chords, key, tune);
   everything is worked out in beats and put on the song's own beats last, so singing from a recording still fits.
   A style is a list of players: i = instrument, w = what it writes, at = how full the song must be before it joins (0 quiet, 1 middle, 2 full). */
import {readSong,writePart,toNotes,voicing,inRange,topLine} from './addpart.js';

const mod=(a,n)=>((a%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* instruments: how a song part names them, their range, and their General MIDI program */
const film=(inst,lo,hi,gm,o)=>({slot:'film',inst,lo,hi,gm,...o}),ep=(snd,gm,lo=48,hi=79)=>({slot:'ep',snd,lo,hi,gm,dec:1}),gtr=(snd,gm=27)=>({slot:'gtr',snd,lo:45,hi:74,gm,dec:1}),bas=(snd,gm=33)=>({slot:'bass',snd,lo:28,hi:50,gm}),harp=(snd,lo,hi,gm)=>({slot:'harp',snd,lo,hi,gm});
export const INST={
 piano:ep('Grand piano',0),upright:ep('Upright piano',1),rhodes:ep('Rhodes-style',4),wurli:ep('Wurlitzer',5),clav:ep('Clavinet',7),vibes:ep('Vibraphone',11,55,84),
 organ:{...ep('Hammond M100 (gospel)',16),dec:0},reggaeorgan:{...ep('Hammond M100 (jazz, percussion)',17),dec:0},pizz:film('vlapizz',50,76,45,{dec:1}),violins2:film('violins2',55,79,48),shortviola:film('vlaspic',50,72,48,{dec:1}),
 violins:film('violins',58,90,48),violas:film('violas',50,72,41),cellos:film('cellos',38,62,42),basses:film('basses',28,48,43),violin:film('violin',57,90,40),violin2:film('violin2',55,76,40),solocello:film('solocello',36,64,42),
 horn:film('horn',46,68,60),flute:film('flute',65,91,73),clarinet:film('clarinet',55,82,71),trumpet:film('trumpet',57,81,56),
 brass:{...ep('Big band brass (trumpets, trombones)',61,50,77),dec:0},saxes:{...ep('Big band saxes (clarinet lead)',65,50,76),dec:0},
 tenor:harp('Tenor sax',46,74,66),harmonica:harp('Harmonica',60,84,22),steel:harp('Steel guitar',52,79,26),solo:harp('Hollow-body lead guitar',52,79,26),lead:harp('Humbucker lead guitar (LP-style)',50,79,29),
 nylon:gtr('Nylon',24),acoustic:gtr('Acoustic steel',25),jazzgtr:gtr('Recorded hollow-body',26),clean:gtr('Recorded solid-body clean',27),crunch:gtr('Recorded solid-body crunch',29),dist:gtr('Recorded solid-body distortion',30),
 mandolin:harp('Mandolin',55,86,105),upbass:bas('Upright',32),jbass:bas('Finger bass (round, soft touch)'),punchbass:bas('Finger bass (round, soft touch)'),pick:bas('Finger bass (round, soft touch)')};

/* one bar of drums, sixteen steps: X hard, x normal, o soft, g ghost. [quiet, middle, full]; null = no drums there */
const DR={
 jazz:[{51:'x...x.o.x...x.o.',44:'....x.......x...'},{51:'x...X.o.x...X.o.',44:'....x.......x...',36:'g...g...g...g...'},{51:'x...X.o.x...X.o.',44:'....x.......x...',36:'o...g...o...g...',38:'......g.......o.'}],
 swing:[{51:'x...X.o.x...X.o.',44:'....x.......x...',36:'g...g...g...g...'},{51:'x...X.o.x...X.o.',44:'....x.......x...',36:'o...o...o...o...',38:'....o.......o...'},{51:'X...X.x.X...X.x.',44:'....x.......x...',36:'x...o...x...o...',38:'....x.......x.o.'}],
 bossa:[{37:'x..x..x...x..x..',42:'o.o.o.o.o.o.o.o.'},{36:'x.....ox......o.',37:'x..x..x...x..x..',42:'x.o.x.o.x.o.x.o.'},{36:'x.....xx......x.',37:'X..x..x...x..x..',42:'x.x.x.x.x.x.x.x.'}],
 blues:[{42:'x.o.x.o.x.o.x.o.',37:'....x.......x...',36:'x.......x.......'},{42:'x.o.x.o.x.o.x.o.',38:'....X.......X...',36:'X.......X.....o.'},{51:'X.x.X.x.X.x.X.x.',38:'....X.......X...',36:'X.....x.X.....x.'}],
 soul:[{42:'x.o.x.o.x.o.x.o.',37:'....x.......x...',36:'x.......x.o.....'},{42:'x.x.x.x.x.x.x.x.',38:'....X.......X...',36:'X.......X.x.....'},{42:'x.x.x.x.x.x.x.x.',38:'....X..g....X...',36:'X..x....X.x.....',54:'....x.......x...'}],
 funk:[{42:'x.x.x.x.x.x.x.x.',37:'....x.......x...',36:'X.....x...x.....'},{42:'xoxoxoxoxoxoxoxo',38:'....X..g.g..X...',36:'X..x..x...x.....'},{42:'xoxoxoxoxoxoxo.o',46:'..............x.',38:'....X..g.g..X..g',36:'X..x..x...x..x..'}],
 disco:[{36:'x...x...x...x...',42:'..o...o...o...o.'},{36:'X...X...X...X...',38:'....X.......X...',42:'x.x.x.x.x.x.x.x.'},{36:'X...X...X...X...',38:'....X.......X...',42:'xo..xo..xo..xo..',46:'..x...x...x...x.'}],
 reggae:[{37:'........x.......',36:'........x.......',42:'x.o.x.o.x.o.x.o.'},{38:'........X.......',36:'........X.......',42:'x.o.x.o.x.o.x.o.'},{38:'........X.......',36:'X...X...X...X...',42:'x.x.x.x.x.x.x.x.',46:'..............o.'}],
 country:[{38:'g.o.o.o.g.o.o.o.',36:'x.......x.......'},{38:'g.o.X.o.g.o.X.o.',36:'X.......X.......'},{42:'x.x.x.x.x.x.x.x.',38:'....X.......X...',36:'X.....x.X.......'}],
 folk:[null,{36:'x.......x.......',54:'..o.x.o...o.x.o.'},{36:'X.......X.......',38:'....o.......o...',54:'x.o.X.o.x.o.X.o.'}],
 rock:[{42:'x.o.x.o.x.o.x.o.',37:'....x.......x...',36:'x.......x.......'},{42:'X.x.X.x.X.x.X.x.',38:'....X.......X...',36:'X.......X.x.....'},{51:'X.x.X.x.X.x.X.x.',38:'....X.......X...',36:'X.....x.X.x.....'}],
 punk:[{42:'x.x.x.x.x.x.x.x.',36:'X.......X.......',38:'....X.......X...'},{42:'X.X.X.X.X.X.X.X.',36:'X.....x.X.x.....',38:'....X.......X...'},{49:'X...x...x...x...',36:'X...X.x.X...X.x.',38:'..X...X...X...X.'}],
 tango:[null,{37:'o...o...o...o...',36:'x...............'},{36:'x.......x.......',37:'x...x...x...x.o.'}]};
/* three beats in the bar: the same drums play a waltz */
const DR3=[{42:'o...o...o...',36:'o...........'},{36:'x...........',42:'o...x...x...'},{36:'X...........',38:'....x...x...',42:'x...x...x...'}];
const VEL={X:.86,x:.6,o:.4,g:.24};

const V=(i,o={})=>({i,w:'tune',...o}),H=(i,o={})=>({i,w:'held',...o}),L=(i,o={})=>({i,w:'line',...o}),C=(i,p,o={})=>({i,w:'comp',p,...o}),B=(i,p,o={})=>({i,w:'bass',p,...o});
/* chord rhythms [beat, length, strength, up-stroke] */
const P={charl:[[[0,.5,.8],[1.5,.4,.7]],[[.5,.4,.7],[2.5,.9,.75]],[[1.5,.4,.75],[3.5,.5,.7]]],bossa:[[[0,.9,.7],[1.5,.4,.6],[2.5,1.2,.7]],[[.5,.4,.6],[1.5,.9,.7],[3,.9,.65]]],skank:[[[1,.2,.8],[3,.2,.8]]],bubble:[[[.5,.2,.6],[1.5,.2,.7],[2.5,.2,.6],[3.5,.2,.7]]],
 four:[[[0,.45,.7],[1,.45,.62],[2,.45,.7],[3,.45,.62]]],shuffle:[[[0,.5,.75],[.5,.3,.5],[1,.5,.8],[1.5,.3,.5],[2,.5,.75],[2.5,.3,.5],[3,.5,.8],[3.5,.3,.5]]],soul:[[[1,.3,.75],[3,.3,.75]],[[1,.3,.75],[2.5,.3,.55],[3,.3,.75]]],
 funk:[[[0,.15,.8],[.75,.12,.55],[1.25,.12,.5],[2,.15,.75],[2.75,.12,.55],[3.5,.12,.6]],[[.5,.15,.7],[1.25,.12,.55],[1.75,.12,.6],[2.5,.15,.7],[3.25,.12,.6]]],disco:[[[.5,.2,.75],[1.5,.2,.75],[2.5,.2,.75],[3.5,.2,.75]]],
 boom:[[[1,.45,.7],[3,.45,.7]]],strum:[[[0,.95,.8],[1,.45,.62],[1.5,.45,.5,1],[2.5,.45,.55,1],[3,.45,.65],[3.5,.45,.5,1]]],eight:[[...Array(8)].map((_,i)=>[i/2,.46,i%4===0?.85:i%2?.62:.72])],whole:[[[0,4,.75]]],tango:[[[0,.4,.85],[1,.35,.65],[2,.4,.75],[3,.35,.65],[3.5,.35,.75]]],
 hits:[[[0,.35,.8],[1.5,1.2,.75]],[[2.5,.3,.7],[3.5,.4,.8]]],offpiano:[[[0,1.4,.7],[1.5,.45,.55],[2,1.4,.66],[3.5,.45,.55]]],pulse:[[[0,.9,.78],[1,.9,.62],[2,.9,.72],[3,.9,.62]]]};
/* bass rhythms [beat, step (1 root, 5 fifth, 8 octave, a = towards the next chord), length, strength] */
const BP={half:[[0,1,1.9,.8],[2,5,1.9,.68]],whole:[[0,1,3.9,.75]],bossa:[[0,1,1.4,.8],[1.5,5,.45,.62],[2,5,1.4,.75],[3.5,'a',.45,.62]],shuffle:[[0,1,.9,.85],[1,3,.9,.72],[2,5,.9,.8],[3,6,.9,.72]],soul:[[0,1,1.3,.85],[1.5,1,.4,.65],[2.5,5,.4,.7],[3,8,.45,.66],[3.5,'a',.45,.66]],
 funk:[[0,1,.4,.92],[.75,1,.2,.62],[1.5,8,.25,.72],[2.5,1,.4,.78],[3.25,5,.2,.64],[3.5,'a',.4,.7]],disco:[[0,1,.4,.85],[.5,8,.35,.68],[1,1,.4,.8],[1.5,8,.35,.68],[2,1,.4,.85],[2.5,8,.35,.68],[3,1,.4,.8],[3.5,8,.35,.68]],reggae:[[0,1,.9,.85],[1.5,1,.4,.7],[2,5,.45,.74],[2.5,3,.45,.7],[3.5,1,.4,.68]],
 eight:[...Array(8)].map((_,i)=>[i/2,1,.46,i%2?.7:.85]),tango:[[0,1,.9,.88],[1.5,1,.4,.66],[2,5,.9,.78],[3,5,.9,.7]]};

/* rich: chords with sevenths ('jazz'), or blues sevenths ('blues'). sw: where the off-beat eighth falls. tempo: what suits the style, in BPM */
export const ARR={
 /* Dary, Dec 27, on the first version: "ta ner på sången och låt pianot spela lugnare och en mindre stråkensemble" */
 pianostr:{label:'Piano and strings',g:'Line-ups',tempo:[66,108],who:'grand piano, two violins and a cello, one player each',parts:[
  {n:'Piano',i:'piano',w:'ballad',calm:1,vol:185,at:[0,1,2]},V('violin',{n:'Violin',at:[2],vocal:'line',also:{w:'line',at:[1]},vol:150,calm:1}),H('violin2',{n:'Second violin',v:1,at:[1,2],vol:80}),L('solocello',{n:'Cello',at:[0,1,2],from:1,vol:110,calm:1})]},
 piano:{label:'Solo piano',g:'Line-ups',tempo:[60,112],who:'grand piano alone',parts:[{n:'Piano',i:'piano',w:'ballad',solo:1,vol:159,at:[0,1,2]}]},
 quartet:{label:'String quartet',g:'Line-ups',tempo:[60,120],who:'two violins, viola and cello',parts:[V('violin',{n:'First violin',at:[0,1,2],vocal:'line',vol:95}),{n:'Second violin',i:'violin2',w:'harmony',alt:'line',at:[1,2],vol:55},H('violas',{n:'Viola',v:1,at:[0],vol:57,also:{w:'comp',p:P.eight,v:1,at:[1,2]}}),B('solocello','half',{n:'Cello',at:[0,1,2],vol:64})]},
 orchestra:{label:'Orchestra',g:'Line-ups',tempo:[60,120],who:'strings, flute, clarinet, French horns and trumpet',parts:[V('clarinet',{n:'Clarinet',at:[0],vol:119}),V('violins',{n:'Violins',at:[1,2],vocal:'line',vol:72,oct:1}),{n:'Flute',i:'flute',w:'answer',at:[0,1],vol:125},H('violas',{n:'Violas',v:2,at:[0,1,2],vol:43}),H('horn',{n:'French horns',v:2,at:[2],vol:43}),V('trumpet',{n:'Trumpet',at:[2],vocal:'answer',vol:62}),L('cellos',{n:'Cellos',at:[0,1,2],vol:53}),B('basses','half',{n:'Double basses',at:[1,2],vol:78})]},
 guitarcello:{label:'Acoustic guitar and cello',g:'Line-ups',tempo:[66,112],who:'steel-string guitar and cello',parts:[{n:'Guitar',i:'acoustic',w:'pick',at:[0,1,2],vol:97},V('cellos',{n:'Cello',at:[0,1,2],vocal:'line',vol:57})]},
 jazz:{label:'Jazz trio',g:'Genres',sw:.667,rich:'jazz',tempo:[96,160],kit:'Small acoustic kit',drums:'jazz',dvol:117,who:'piano, double bass and drums',parts:[V('piano',{n:'Piano, tune',at:[0,1,2],vocal:'answer',vol:189}),C('piano',P.charl,{n:'Piano, chords',at:[0,1,2],v:3,lo:50,hi:69,vol:229}),{n:'Double bass',i:'upbass',w:'walk',at:[0,1,2],vol:73}]},
 bigband:{label:'Big band swing',g:'Genres',sw:.64,rich:'jazz',tempo:[120,176],kit:'Small acoustic kit',drums:'swing',dvol:106,who:'saxes, brass, tenor sax, guitar, double bass and drums',parts:[V('tenor',{n:'Tenor sax',at:[0,1],vocal:'answer',vol:128}),V('saxes',{n:'Saxes',at:[2],vocal:'held',v:3,vol:94,also:{w:'held',v:3,at:[1]}}),C('brass',P.hits,{n:'Brass',at:[2],v:4,vol:98}),C('jazzgtr',P.four,{n:'Guitar',at:[0,1,2],v:3,vol:97}),{n:'Double bass',i:'upbass',w:'walk',at:[0,1,2],vol:73}]},
 bossa:{label:'Bossa nova',g:'Genres',rich:'jazz',tempo:[104,144],kit:'Small acoustic kit',drums:'bossa',dvol:89,who:'nylon guitar, flute, piano, double bass and drums',parts:[V('flute',{n:'Flute',at:[0,1,2],vocal:'answer',vol:70}),C('nylon',P.bossa,{n:'Nylon guitar',at:[0,1,2],v:4,vol:111}),{n:'Piano',i:'piano',w:'answer',at:[1,2],vol:189},B('upbass','bossa',{n:'Double bass',at:[0,1,2],vol:68}),H('violins',{n:'Violins',v:1,at:[2],lo:67,vol:56})]},
 blues:{label:'Blues shuffle',g:'Genres',sw:.667,rich:'blues',tempo:[84,132],kit:'Vintage kit (Unruly)',drums:'blues',dvol:115,who:'lead guitar, rhythm guitar, piano, bass and drums',parts:[V('solo',{n:'Lead guitar',at:[0,1,2],vocal:'answer',vol:176}),C('clean',P.shuffle,{n:'Rhythm guitar',at:[1,2],v:3,vol:74}),{n:'Piano',i:'upright',w:'answer',at:[1,2],vol:190},B('jbass','shuffle',{n:'Bass',at:[0,1,2],vol:72})]},
 soul:{label:'Soul',g:'Genres',tempo:[76,120],kit:'Studio kit (Naked)',drums:'soul',dvol:121,who:'electric piano, organ, guitar, horns, bass and drums',parts:[V('tenor',{n:'Tenor sax',at:[0,1,2],vocal:'answer',vol:115}),C('wurli',P.offpiano,{n:'Electric piano',at:[0,1,2],v:3,vol:175}),C('clean',P.soul,{n:'Guitar',at:[1,2],v:3,lo:55,vol:99}),H('organ',{n:'Organ',v:3,at:[2],vol:153}),C('brass',P.hits,{n:'Horns',at:[2],v:3,vol:98}),B('jbass','soul',{n:'Bass',at:[0,1,2],vol:81})]},
 funk:{label:'Funk',g:'Genres',tempo:[92,116],kit:'Studio kit (Naked)',drums:'funk',dvol:113,who:'clavinet, guitar, horns, bass and drums',parts:[V('tenor',{n:'Tenor sax',at:[0,1,2],vocal:'answer',vol:135}),C('clav',P.funk,{n:'Clavinet',at:[1,2],v:3,vol:174}),C('clean',P.funk,{n:'Guitar',at:[0,1,2],v:3,lo:57,vol:90}),C('brass',P.hits,{n:'Horns',at:[2],v:3,vol:124}),B('punchbass','funk',{n:'Bass',at:[0,1,2],vol:81})]},
 disco:{label:'Disco',g:'Genres',tempo:[112,128],kit:'Studio drums',drums:'disco',dvol:68,who:'strings, electric piano, guitar, bass and drums',parts:[V('violins',{n:'Violins',at:[0,1,2],vocal:'line',vol:72,oct:1}),C('rhodes',P.offpiano,{n:'Electric piano',at:[0,1,2],v:4,vol:74}),C('clean',P.disco,{n:'Guitar',at:[1,2],v:3,lo:57,vol:99}),H('violas',{n:'Violas',v:2,at:[2],vol:47}),B('punchbass','disco',{n:'Bass',at:[0,1,2],vol:68})]},
 reggae:{label:'Reggae',g:'Genres',tempo:[68,92],kit:'Vintage kit (Unruly)',drums:'reggae',dvol:106,who:'guitar, organ, trumpet, bass and drums',parts:[V('trumpet',{n:'Trumpet',at:[0,1,2],vocal:'answer',vol:83}),C('clean',P.skank,{n:'Guitar',at:[0,1,2],v:3,lo:57,vol:128}),C('reggaeorgan',P.bubble,{n:'Organ',at:[1,2],v:3,vol:156}),B('jbass','reggae',{n:'Bass',at:[0,1,2],vol:75})]},
 country:{label:'Country',g:'Genres',tempo:[88,132],kit:'Vintage kit (Unruly)',drums:'country',dvol:100,who:'acoustic guitar, steel guitar, fiddle, piano, bass and drums',parts:[V('steel',{n:'Steel guitar',at:[0,1],vocal:'answer',vol:168}),V('violin',{n:'Fiddle',at:[2],vocal:'line',vol:95}),C('acoustic',P.strum,{n:'Acoustic guitar',at:[0,1,2],v:4,vol:78}),{n:'Piano',i:'upright',w:'answer',at:[1,2],vol:240},B('upbass','half',{n:'Double bass',at:[0,1,2],vol:81})]},
 folk:{label:'Folk',g:'Genres',tempo:[80,126],kit:'Small acoustic kit',drums:'folk',dvol:86,who:'acoustic guitar, mandolin, fiddle, double bass and light percussion',parts:[V('violin',{n:'Fiddle',at:[0,1,2],vocal:'line',vol:95}),{n:'Guitar',i:'acoustic',w:'pick',at:[0],vol:90,also:{w:'comp',p:P.strum,v:4,at:[1,2]}},C('mandolin',P.boom,{n:'Mandolin',at:[1,2],v:3,lo:62,vol:161}),B('upbass','half',{n:'Double bass',at:[1,2],vol:83})]},
 rock:{label:'Rock',g:'Genres',tempo:[96,148],kit:'Rock studio kit (DRS)',drums:'rock',dvol:70,who:'two electric guitars, organ, lead guitar, bass and drums',parts:[V('lead',{n:'Lead guitar',at:[0,1,2],vocal:'answer',vol:161}),C('crunch',P.eight,{n:'Guitar',at:[2],pw:1,vol:70,also:{w:'comp',p:P.whole,pw:1,at:[1]}}),{n:'Clean guitar',i:'clean',w:'pick',at:[0,1],vol:145},H('organ',{n:'Organ',v:3,at:[1,2],vol:98}),B('pick','eight',{n:'Bass',at:[0,1,2],vol:66})]},
 punk:{label:'Punk',g:'Genres',tempo:[150,190],kit:'Rock kit (DRS)',drums:'punk',dvol:99,who:'distorted guitar, lead guitar, bass and drums',parts:[V('lead',{n:'Lead guitar',at:[0,1,2],vocal:'answer',vol:161}),C('dist',P.eight,{n:'Guitar',at:[0,1,2],pw:1,vol:59}),B('pick','eight',{n:'Bass',at:[0,1,2],vol:68})]},
 tango:{label:'Tango',g:'Genres',tempo:[104,132],kit:'Small acoustic kit',drums:'tango',dvol:104,who:'violin, piano, plucked strings, double bass and light percussion',parts:[V('violin',{n:'Violin',at:[0,1,2],vocal:'line',vol:95}),C('piano',P.tango,{n:'Piano',at:[0,1,2],v:4,vol:109}),C('pizz',P.tango,{n:'Plucked strings',at:[2],v:3,vol:49}),L('cellos',{n:'Cellos',at:[1,2],vol:52}),B('upbass','tango',{n:'Double bass',at:[0,1,2],vol:60})]}};

/* ---------- the song's own shape ---------- */
/* 0 quiet, 1 middle, 2 full, in stretches of four bars. A song that is equally full all the way is given a shape: starts small, grows, rests, ends full */
export function shape(S){const N=S.bars.length,o=Array(N).fill(1),K=Math.max(1,Math.ceil(N/4)),A=[];
 for(let k=0;k<K;k++){const a=S.raw.slice(k*4,k*4+4);A.push(a.reduce((x,y)=>x+y,0)/(a.length||1))}
 const s=[...A].sort((a,b)=>a-b),lo=s[Math.floor(K*.15)],hi=s[Math.floor(K*.85)],flat=hi-lo<.22;let Z=A.map((x,k)=>flat?[0,0,1,1,2,2,1,1][k%8]:x<lo+(hi-lo)*.36?0:x<lo+(hi-lo)*.7?1:2);
 if(flat&&K>4)for(let k=Math.max(0,K-3);k<K;k++)Z[k]=2;if(K>3&&Z[0]>1)Z[0]=1;
 for(let k=1;k<K-1;k++)if(Z[k]!==Z[k-1]&&Z[k-1]===Z[k+1])Z[k]=Z[k-1]; /* a single stretch does not jump out and back */
 return o.map((_,i)=>Z[Math.floor(i/4)])}
/* the tune, and in the places where it rests a bar or more, the line another part plays there (an intro melody, a riff) */
export function lines(S,busy){const T=busy?[]:S.tune.map(n=>({...n})),H=[],gaps=[];let e=0;for(const n of busy||T){if(n.b-e>=3)gaps.push([e,n.b]);e=Math.max(e,n.b+n.d)}if(S.end-e>=3)gaps.push([e,S.end]);
 const C=S.parts.filter(p=>!p.drum&&(busy||p.i!==S.tuneIdx)&&p.slot!=='bass'&&p.notes.length).map(p=>({p,top:topLine(p.notes)}));
 for(const [a,z] of gaps)for(let b=a;b<z-.5;b+=8){const z1=Math.min(z,b+8);let best=null,bs=.8;
  for(const {p,top} of C){const L=top.filter(n=>n.b>=b-.02&&n.b<z1-.05),all=p.notes.filter(n=>n.b>=b-.02&&n.b<z1-.05);if(L.length<3||new Set(L.map(n=>n.m)).size<2)continue;const mean=L.reduce((s,n)=>s+n.m,0)/L.length,one=L.length/all.length;if(one<.6||mean<52)continue;
   const s=one+Math.min(1,new Set(L.map(n=>n.m)).size/5)*.6+(mean-60)/60;if(s>bs){bs=s;best=L}}
  if(best)H.push(...best.map(n=>({...n,d:Math.min(n.d,z1-n.b),hook:true})))}
 return {tune:T,hook:H}}
/* sevenths where the style wants them, unless the tune sits on a note that would grate */
function enrich(S,kind){const segs=S.segs;segs.forEach((s,i)=>{const nx=segs[i+1],t=S.tune.filter(n=>n.b<s.b+s.len&&n.b+n.d>s.b&&n.d>=.9).map(n=>mod(n.m-s.root,12));let q=s.q,iv=null;
  if(kind==='blues'){if(q==='maj'){q='7';iv=[0,4,7,10]}else if(q==='min'){q='min7';iv=[0,3,7,10]}}
  else if(q==='maj'){const dom=nx&&mod(nx.root-s.root,12)===5&&mod(s.root-s.key.k,12)===7;if(dom){q='7';iv=[0,4,7,10]}else if(t.includes(0)){q='6';iv=[0,4,7,9]}else{q='maj7';iv=[0,4,7,11]}}
  else if(q==='min'){q='min7';iv=[0,3,7,10]}
  if(iv&&!t.some(x=>{const d=mod(x-iv[3],12);return d===1||d===11})){s.q=q;s.tones=iv.map(x=>mod(s.root+x,12));if(!s.scale.includes(s.tones[3]))s.scale=[...s.scale.filter(x=>![1,11].includes(mod(x-s.tones[3],12))||s.tones.includes(x)),s.tones[3]]}})}

/* ---------- writing ---------- */
/* o: {seed, vocals: the singing is heard, so no instrument plays the sung tune, sung: [[from,to] in seconds] where the singer sings, when the song has the singing only as sound}. Returns the parts, in the song's own time */
export function arrange(song,id,o={}){
 const A=ARR[id];if(!A)throw new Error('no such arrangement: '+id);
 const S=readSong(song,{key:o.key,tune:o.tune}),R=rng((o.seed||1)*104729+7),E=shape(S),sw0=S.sw,sw=A.sw||.5,src=song.parts[S.tuneIdx],read=!!(src&&(src.fromVox||/vocal|vox|voice|s[aå]ng|sing/i.test(src.name||''))),busy=o.vocals&&!read&&o.sung?.length?o.sung.map(([a,z])=>{const b=S.clock.toBeat(a)-S.up;return {b,d:Math.max(.05,S.clock.toBeat(z)-S.up-b),m:0,v:.7}}).filter(n=>n.b+n.d>0):null,sung=!!(o.vocals&&(read||busy));
 if(!S.segs.length)throw new Error('no chords');
 /* the tune gets the style's swing, or loses the song's */
 const feel=b=>{const i=Math.floor(b+1e-6),f=b-i;return i+(f<sw0?f*sw/sw0:sw+(f-sw0)*(1-sw)/(1-sw0))};
 const F=lines(S,busy),swing=L=>sung?L:L.map(n=>{const b=feel(n.b),e=feel(n.b+n.d);return {...n,b,d:Math.max(.08,e-b)}});S.tune=F.tune;if(A.rich)enrich(S,A.rich);S.tune=swing(F.tune);S.sw=sw;const hook=swing(F.hook);
 const play=sung?hook:[...S.tune,...hook].sort((a,b)=>a.b-b.b),at8=x=>{const i=Math.floor(x+1e-6),f=x-i;return Math.abs(f-.5)<.01?i+sw:x};
 const NB=S.bars.length,bar=b=>S.barAt(Math.max(0,b)),seg=b=>S.segs.find(s=>b>=s.b-.01&&b<s.b+s.len-.01)||S.segs.filter(s=>s.b<=b+.01).at(-1)||S.segs[0];
 const lift=b=>.8+.12*(E[bar(b)]??1),fast=(song.bpm||120)>146,last=NB-1,busyTune=(a,z)=>S.tune.some(n=>n.b<z&&n.b+n.d>a);
 const near=(pc,lo)=>lo+mod(pc-lo,12);

 function write(p,I,G){const out=[],put=(b,d,m,v,x)=>{if(d>.03&&b>=-.02&&m>=12&&m<=115)out.push({b:Math.max(0,b),d,m:Math.round(m),v:clamp(v*lift(b),.16,1),...x})};
  const on=b=>p.at.includes(E[bar(b)])&&(!p.from||bar(b)>=p.from*4),lo=p.lo??I.lo,hi=p.hi??I.hi,mid=(lo+hi)/2,prof={lo,hi,poly:p.v||1,dec:I.dec,st:[],gm:I.gm};
  const own=(style,poly,amount=2)=>writePart(style==='answer'&&busy?{...S,tune:busy}:S,{...prof,poly},{style,amount,seed:(o.seed||1)+G}).filter(n=>on(n.b)).map(n=>({...n,v:clamp(n.v*lift(n.b),.16,1)}));
  let w=p.w;if(w==='harmony'&&sung)w=p.alt||'line';
  if(w==='tune'){const T=play.filter(n=>on(n.b));if(T.length){/* one octave for the whole line, so it keeps its shape */let best=0,bc=1e9;for(let k=-36;k<=36;k+=12){const c=T.reduce((s,n)=>s+Math.max(0,lo-n.m-k,n.m+k-hi)*3+Math.abs(n.m+k-(mid+(p.oct?6:0)))*.05,0)/T.length+Math.abs(k)*.008;if(c<bc){bc=c;best=k}}
     T.forEach(n=>{let m=n.m+best;while(m<lo-3)m+=12;while(m>hi+3)m-=12;put(n.b,n.d*.98,m,.62+.38*n.v)})}
    if(sung&&p.vocal){const free=n=>!hook.some(h=>h.b<n.b+n.d&&h.b+h.d>n.b);out.push(...own(p.vocal,p.vocal==='held'?p.v||2:1,p.calm?1:2).filter(free).map(n=>({...n,v:n.v*.85})))}return out}
  if(w==='held')return own('held',p.v||2,p.v===1?1:Math.max(1,(p.v||2)-1));
  if(w==='line')return own('line',1,p.calm?1:2);if(w==='answer')return own('answer',1,1);
  if(w==='harmony')return own('harmony',1);
  if(w==='bass'){let prev=null;const fold=m=>{while(m>hi)m-=12;while(m<lo)m+=12;return m};S.bars.forEach((x,i)=>{if(!on(x.b))return;
    if(i===last){put(x.b,x.q,near(seg(x.b).root,lo),.8);return}
    const H=BP[p.p].filter(h=>h[0]<x.q-.05).map(h=>[...h]);for(const s of S.segs)if(s.b>x.b+.1&&s.b<x.b+x.q-.1&&!H.some(h=>Math.abs(x.b+h[0]-s.b)<.05))H.push([s.b-x.b,1,1,.78]);H.sort((a,b)=>a[0]-b[0]);
    H.forEach((h,k)=>{const b=x.b+h[0],s=seg(b),start=Math.abs(b-s.b)<.05,r=near(s.root,lo),root=prev!=null&&r+12<=lo+14&&Math.abs(r+12-prev)<Math.abs(r-prev)?r+12:r;let m=root,step=start?1:h[1];
     if(step===5)m=s.tones.includes(mod(s.root+7,12))?(root+7<=hi?root+7:root-5>=lo?root-5:root):root;else if(step===3)m=fold(root+mod(s.tones[1]-s.root,12));else if(step===6)m=fold(root+9);else if(step===8)m=root+12<=hi+4?root+12:root;
     else if(step==='a'){const n=seg(x.b+x.q+.01);if(n&&n.root!==s.root){const t=near(n.root,lo),u=Math.abs(t+12-root)<Math.abs(t-root)?t+12:t;let q=u>root?u-1:u+1;if(!s.scale.includes(mod(q,12))){const q2=u>root?u-2:u+2;if(s.scale.includes(mod(q2,12)))q=q2}m=fold(q)}}
     if(step===1)prev=m;const e=H[k+1]?x.b+H[k+1][0]:x.b+x.q;put(at8(b),Math.min(h[2]*(p.p==='whole'?x.q/4:1),e-b),m,h[3])})});return out}
  if(w==='walk'){let m=null;S.bars.forEach((x,i)=>{if(!on(x.b))return;if(i===last){put(x.b,x.q,near(seg(x.b).root,lo),.82);return}
    const two=E[i]===0&&x.q===4;for(let k=0;k<x.q-.05;k+=two?2:1){const b=x.b+k,s=seg(b),n=seg(b+(two?2:1)+.01),start=Math.abs(b-s.b)<.05;let q;
     if(start||m==null){const c=inRange([s.root],lo,hi-4);q=c.reduce((a,z)=>m==null?a:Math.abs(z-m)<Math.abs(a-m)?z:a,c[0])}
     else if(n&&n.root!==s.root&&!two){const c=inRange([n.root],lo,hi-4),t=c.reduce((a,z)=>Math.abs(z-m)<Math.abs(a-m)?z:a,c[0]),D=[t-1,t+1,t-2,t+2].filter(v=>v!==m&&v>=lo&&v<=hi);q=D[Math.floor(R()*2)]??D[0]??t}
     else{const c=inRange(k%2?s.scale:s.tones,lo,hi).filter(v=>v!==m&&Math.abs(v-m)<=(k%2?4:7));q=c.length?c[Math.floor(R()*c.length)]:m}
     m=q;put(b,two?1.85:.93,q,k%2?.76:.84);if(!two&&E[i]===2&&k===x.q-1&&R()<.25)put(at8(b+.5),.3,q,.5)}});return out}
  if(w==='comp'){let prev=null,was=null,Vc=[];const Z=p.p[Math.floor(R()*p.p.length)];S.bars.forEach((x,i)=>{if(!on(x.b))return;
    const strike=(b,d,v,up)=>{const s=seg(b+.02);if(!s)return;if(p.pw){const r=near(s.root,40);Vc=[r,r+7,r+12]}else if(s!==was){Vc=voicing(s,p.v||3,lo,hi,prev,mid);prev=Vc;was=s}
      const e=Math.min(b+d,(s.b+s.len>b+.3?s.b+s.len:1e9));Vc.forEach((m,j)=>put(b,e-b,m,v*(j===Vc.length-1?1:.93),up?{up:true}:null))};
    if(i===last){strike(x.b,x.q,.78);return}
    const pat=p.p.length>1?(i%4===3?p.p[Math.floor(R()*p.p.length)]:i%2&&p.p.length>1?p.p[(p.p.indexOf(Z)+1)%p.p.length]:Z):Z;let H=pat.filter(h=>h[0]<x.q-.05);if(!H.length)H=[[0,x.q,.7]];
    H.forEach(([a,d,v,up])=>strike(at8(x.b+a),Math.min(d,x.q-a),v,up));
    if(p.p!==P.skank&&p.p!==P.bubble&&p.p!==P.funk&&p.p!==P.disco&&p.p!==P.soul&&p.p!==P.boom)for(const s of S.segs)if(s.b>x.b+.1&&s.b<x.b+x.q-.1&&!H.some(h=>Math.abs(x.b+h[0]-s.b)<.26))strike(s.b,.9,.68)});return out}
  if(w==='pick'){/* fingerpicked chords: the thumb on the low strings, the fingers in between */let prev=null;for(const s of S.segs){if(!on(s.b))continue;const Vc=voicing(s,4,Math.max(45,lo),Math.min(72,hi),prev,58);prev=Vc;if(Vc.length<3)continue;const r=near(s.root,40),five=s.tones.includes(mod(s.root+7,12))?r+7:r,u=fast?1:.5,e=s.b+s.len;
     if(s.b+s.len>=S.end-.1&&s.len>=2){[r,...Vc].forEach((m,j)=>put(s.b+j*.03,e-s.b,m,.62));continue}
     const T=[0,2,1,3,0,2,1,3];for(let k=0,x=0;x<s.len-.05;x+=u,k++){const b=at8(+(s.b+x).toFixed(3)),q=k%8;if(q===0||q===4)put(b,Math.min(2,e-b),q?five:r,.72);if(q!==0||s.len<1)put(b,Math.min(1.6,e-b),Vc[Math.min(Vc.length-1,T[q])],q%2?.5:.56)}}return out}
  if(w==='ballad'){ballad(p,on,put);return out}
  return out}

 /* a pianist with two hands. Quiet: the left hand in broken chords, the right hand sings. Middle: chords join. Full: octaves in the left hand, big chords, the pedal through each chord */
 function ballad(p,on,put){let prev=null;const melody=!sung,T=play,has=b=>T.some(n=>n.b<b+.3&&n.b+n.d>b+.1);
  /* the tune is played where nobody else has it: all of it alone, the quiet and middle parts with the strings */
  const mine=n=>on(n.b)&&(p.solo||sung||E[bar(n.b)]<2),sum=T.length?T.reduce((s,n)=>s+n.m,0)/T.length:72,up=12*Math.round((74-sum)/12);
  /* calm: between the sung lines only the notes that carry the line, not its runs */
  const keep=n=>!p.calm||!sung||n.d>=.9||Math.abs(n.b-Math.round(n.b))<.1&&n.d>=.4;
  T.filter(n=>mine(n)&&keep(n)).forEach(n=>{const m=n.m+up;put(n.b,Math.max(n.d,.3),m,.64+.36*n.v,{top:1});const s=seg(n.b);
   if(n.d>=.9&&E[bar(n.b)]>0){const c=inRange(s.tones,m-9,m-3);if(c.length)put(n.b,n.d,c.at(-1),.46)}if(p.solo&&E[bar(n.b)]===2&&n.d>=.45)put(n.b,n.d,m+12<=100?m+12:m-12,.5)});
  for(const s of S.segs){if(!on(s.b))continue;const lv=E[bar(s.b)],e=s.b+s.len,r=near(s.root,s.root<4?36:33),five=s.tones.includes(mod(s.root+7,12))?r+7:r+mod(s.tones[2]-s.root,12),ten=r+12+mod(s.tones[1]-s.root,12),tops=T.filter(n=>mine(n)&&n.b<e&&n.b+n.d>s.b).map(n=>n.m+up),roof=tops.length?Math.min(72,Math.min(...tops)-2):76;
   const ring=b=>Math.max(.4,e-b);
   if(e>=S.end-.1&&s.len>=2){[r-12>=24?r-12:r,r,five,ten,...inRange(s.tones,60,Math.min(78,roof+4)).slice(0,3)].forEach((m,j)=>put(s.b+j*.05,e-s.b,m,.62));continue} /* the last chord is rolled and left to ring */
   if(p.calm){/* one low note and one held chord, four beats at a time; when the song grows a few single notes walk up through it */
    const c=voicing(s,3,lv===2?57:55,Math.max(66,Math.min(75,roof)),prev,lv===2?66:63);prev=c;
    for(let x=0;x<s.len-.05;x+=4){const b=s.b+x,n=Math.min(4,e-b);if(lv===2&&r-12>=24)put(b,n,r-12,.5);put(b,n,r,lv===2?.52:.46);c.forEach((m,j)=>put(b+j*.035,n-j*.035,m,(lv===2?.44:.37)*(j===c.length-1?1.08:.94)));
     if(lv&&n>1.6)put(b+1,n-1,five,.34);if(lv&&n>2.6)put(b+2,n-2,r+12,.36);if(lv===2&&n>3.6)put(b+3,n-3,ten,.34)}
    continue}
   if(lv<2||p.solo&&lv<2){const Q=[r,five,r+12,ten,r+12,five],u=fast?1:.5;for(let k=0,x=0;x<s.len-.05;x+=u,k++){const b=s.b+x;let m=Q[k%6];if(s.len>=3.9&&k===7)m=five;put(at8(b),ring(b),m,k===0?.66:x%1===0?.48:.42)}}
   else for(let x=0;x<s.len-.05;x+=2){const b=s.b+x,n=Math.min(2,e-b);if(r-12>=24)put(b,n,r-12,.72);put(b,n,r,.7);if(n>1){put(at8(b+.5)+0,n-.5,five,.44);put(b+1,n-1,r+12,.52);if(n>1.6)put(at8(b+1.5),n-1.5,five,.44)}}
   if(lv===0){if(sung||!has(s.b)){const c=voicing(s,2,60,Math.min(76,roof),prev,67);prev=c;c.forEach(m=>put(s.b,ring(s.b),m,.42))}continue}
   const c=voicing(s,lv===2?4:3,lv===2?57:55,Math.max(66,Math.min(lv===2?80:74,roof)),prev,lv===2?68:63);prev=c;const pat=lv===2?P.pulse[0]:P.offpiano[0];
   for(let x0=0;x0<s.len-.05;x0+=4)for(const [a,,v] of pat){const x=x0+a;if(x>=s.len-.05)continue;const b=at8(s.b+x);c.forEach((m,j)=>put(b,Math.min(e-b,lv===2?1:1.5),m,v*(lv===2?.74:.6)*(j===c.length-1?1.06:.94)))}}}

 function drums(D){const out=[];const put=(b,m,v)=>out.push({b,d:.1,m,v:clamp(v*lift(b),.12,1)});S.bars.forEach((x,i)=>{const lv=E[i],D1=Math.abs(x.q-4)<.01?D[lv]:Math.abs(x.q-3)<.01?DR3[lv]:D[lv];if(!D1)return;
   if(i===last){put(x.b,36,.7);if(D[2][38]||D[2][49])put(x.b,49,.6);else put(x.b,51,.5);return}
   const up=E[i+1]>lv&&x.q>=3,wait=S.barAt(S.segs[0].b);if(i<wait)return;
   for(const [m,s] of Object.entries(D1))[...s].forEach((c,k)=>{const y=k/4;if(!VEL[c]||y>=x.q-.05)return;if(up&&A.drums!=='bossa'&&y>=x.q-1&&+m!==36)return;put(at8(x.b+y),+m,VEL[c]*(.93+.12*R()))});
   if(up&&A.drums!=='bossa'){const k=D1[38]||D[2][38]?38:37;[[x.q-1,k,.5],[x.q-.5,k,.62],[x.q-.25,k===38?45:37,.72]].forEach(([y,m,v])=>put(at8(x.b+y),m,v))} /* a short fill only where the song grows, never on a fixed count */
   if(i&&lv>E[i-1]&&lv===2&&D[2][38])put(x.b,49,.66)});return out}

 /* bowed and blown parts breathe: each four bars swell a little and sink again, and the full parts are played stronger than the quiet ones */
 const swells=[];S.bars.forEach((x,i)=>{const base=[.62,.76,.92][E[i]],k=i%4;swells.push([+Math.max(0,S.clock.toSec(x.b+S.up)).toFixed(3),+Math.min(1,base*[.92,1,1.08,1][k]).toFixed(3)])});
 const parts=[];A.parts.forEach((p,k)=>{const I=INST[p.i];let N=write(p,I,k*17);if(p.also)N.push(...write({...p,vocal:null,...p.also,also:null},I,k*17+5));if(N.length<1)return;
   N=clean(N,I);const J=rng(k*31+(o.seed||1)*7),strum=I.slot==='gtr',hum={};
   N.forEach(n=>{const g=n.b.toFixed(3);hum[g]??=(J()-.5)*2;n.v=clamp(n.v*(1+hum[g]*.05),.12,1)});
   let T=toNotes(S,N);if(!strum)T.forEach((n,i)=>{n.t=+Math.max(0,n.t+hum[N[i]?.b.toFixed(3)]*.006).toFixed(4)});else{const up=new Set(N.filter(n=>n.up).map(n=>n.b.toFixed(3)));T.forEach((n,i)=>{if(up.has(N[i].b.toFixed(3)))n.up=true})}
   T.sort((a,b)=>a.t-b.t||a.m-b.m);const q={name:p.n,slot:I.slot,program:I.gm,vol:p.vol??80,noHarm:true,arr:id,notes:T};if(I.snd)q.snd=I.snd;if(I.inst)q.inst=I.inst;if(I.slot!=='film')q.own=true;else if(!I.dec)q.cc={ex:swells};if(strum)q.band=true;parts.push(q)});
 if(A.drums){const N=drums(DR[A.drums]).sort((a,b)=>a.b-b.b||a.m-b.m);if(N.length)parts.push({name:'Drums',slot:'drums',drum:true,program:0,vol:A.dvol||78,arr:id,notes:toNotes(S,N)})}
 return {parts,kit:A.kit||null,shape:E,sung,tune:src?.name||'',bars:NB,S}}

/* the same key is never struck twice at once, and a key that is struck again is let go first */
function clean(N){N.sort((a,b)=>a.b-b.b||b.v-a.v);const lastOf={},o=[];for(const n of N){const z=lastOf[n.m];if(z&&n.b-z.b<.09){z.d=Math.max(z.d,n.d);continue}if(z&&z.b+z.d>n.b-.01)z.d=Math.max(.05,n.b-z.b-.02);lastOf[n.m]=n;o.push(n)}return o.sort((a,b)=>a.b-b.b||a.m-b.m)}

/* the tempo that suits the style, as a speed against the song's own: the nearest edge of the style's range (half and double time count as the same). With singing at most 8 % away */
export function tempoFor(id,bpm,vocals){const [lo,hi]=ARR[id].tempo;let best=1,bc=9;for(const k of [1,2,.5]){const b=bpm*k,r=clamp(b,lo,hi)/b,c=Math.abs(Math.log(r));if(c<bc-.001){bc=c;best=r}}const m=vocals?.08:.45;return clamp(best,1-m,1+m)}

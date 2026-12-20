/* Solo march snare: one field drum on its own, as it plays with a piper (Dary, 20 Dec).
   Each beat is written out bar by bar in the traditional rudiments: taps, flams, drags, rimshots and closed rolls.
   The beats are original, written in the style of Scottish pipe band and military field drumming.

   Notation, one string per bar, one space-separated group per beat (a group's length is its subdivision:
   4 characters = sixteenths, 3 = triplet eighths, 2 = eighths, 6 = sextuplets):
     .  rest            t  tap            T  accented tap     g  ghost note
     f  flam            F  accented flam  d  drag (ruff)      D  accented drag
     x  rimshot (accent on the rim)
     r  soft roll starts   R  roll starts at medium strength
     ~  the roll goes on   <  the roll grows (crescendo)   >  the roll fades (diminuendo)
   A roll lasts from its r/R through every following ~ < > and stops where the next note or rest begins,
   so a roll at the end of a bar runs straight into the next bar's first stroke. */

export const FD={
 slow4:{n:'Slow march 4/4',meter:4,bars:[
  'F... ..t. r<<< <<<.',
  'F... t.t. F... r~~~',
  'F... ..t. r<<< <<<.',
  'F..t F..t F... ....',
  'r<<< <<<< F... t.t.',
  'F... ..d. F... r~~~',
  'R>>> >>t. F..t t.t.',
  'F..t r~~~ F... ....']},
 slow3:{n:'Slow march 3/4',meter:3,bars:[
  'F... r<<< <<<.',
  'F... t.t. d...',
  'F... r<<< <<<.',
  'F..t F... ....',
  'F... ..t. r~~~',
  'F... d..t t.t.',
  'R>>> >>t. F..t',
  'F... r~~~ ~~~.',
  'F... .... ....']},
 reveille:{n:'Reveille (revelj)',meter:4,bars:[ /* 2/4, two short bars to each bar here: wakes the camp, bright and busy */
  'tTt T.t. tTt T...',
  'd.T. d.T. r~~~ T...',
  'tTt T.t. tTt T.t.',
  'F.tt F.tt r~~~ ~~~T',
  'x.t. x.t. ttt ttt',
  'D.t. D.t. r<<< T...',
  'tTt T.t. tTt T.t.',
  'F.t. r~~~ F... T...']},
 quick:{n:'Quick march',meter:4,bars:[ /* 2/4 pipe band quick march: flams on the beat, a roll into every new phrase */
  'F..t t.f. F..t r~~~',
  'T.tt F.t. d.t. r~~~',
  'F..t t.f. F..t r~~~',
  'T.d. T.d. F.t. T...',
  'r~~~ ~~~T t.tt F...',
  'D..t F..t ttt T.t.',
  'F..t t.f. F..t r~~~',
  'F.t. D.t. F... T...']},
 tattoo:{n:'Tattoo (tapto)',meter:4,bars:[ /* the evening beat: long rolls and rimshots, unhurried */
  'R~~~ ~~~. F.t. F.t.',
  'T.tt T.tt r~~~ x...',
  'R~~~ ~~~. F.t. F.t.',
  'd.d. D... r~~~ x...',
  'F..t ttt F..t ttt',
  'x..t x..t r<<< <<<.',
  'F... T.t. F... T.t.',
  'r~~~ ~~~. x... ....']},
 sroll:{n:'Snare roll',meter:4,bars:[ /* one long closed roll that breathes: swells, accents, dies away */
  'R~~~ ~~~~ <<<< <<<<',
  'F~~~ ~~~~ ~~~~ >>>>',
  'r<<< <<<< <<<< <<<<',
  'T~~~ >>>> >>>> F...']},
 exec:{n:'Execution beat (arkebusering)',meter:4,muffle:1,bars:[ /* the drum draped and its snares slack: heavy single strokes, short rolls between, a long swelling roll before the volley */
  'T... .... T... ....',
  'r~~~ ~~~. T... ....',
  'T... .... T... ....',
  'r<<< <<<. T... ....',
  'T... .... T... ....',
  'r~~~ ~~~. T... ....',
  'r<<< <<<< <<<< <<<<',
  'T... .... .... ....']}};

const TAP={t:.55,T:1,g:.3,f:.6,F:1,d:.6,D:1,x:1},ROLLV={r:.42,R:.7},RC=new Set(['r','R','~','<','>']);
/* one bar -> notes {b: beat, k: kind, v} and rolls {b, e, pts: [[beat, level]]} */
export function parseBar(s){const out={notes:[],rolls:[]};let roll=null,lvl=0;
 const end=b=>{if(roll){roll.e=b;out.rolls.push(roll);roll=null}};
 s.trim().split(/\s+/).forEach((grp,bi)=>{const L=grp.length;[...grp].forEach((c,j)=>{const b=bi+j/L,w=1/L;
  if(RC.has(c)){if(c==='r'||c==='R'){end(b);lvl=ROLLV[c];roll={b,pts:[[b,lvl]]}}
   else{if(!roll){lvl=.42;roll={b,pts:[[b,lvl]]}}if(c==='<')lvl=Math.min(1,lvl+.12);else if(c==='>')lvl=Math.max(.22,lvl-.12)}
   roll.pts.push([b+w,lvl]);return}
  end(b);if(c==='.')return;if(TAP[c]==null)throw new Error('fielddrum: unknown mark '+c+' in '+s);out.notes.push({b,k:c,v:TAP[c]})})});
 end(s.trim().split(/\s+/).length);return out}

const lvlAt=(pts,b)=>{for(let i=1;i<pts.length;i++)if(b<=pts[i][0]){const [b0,v0]=pts[i-1],[b1,v1]=pts[i];return b1>b0?v0+(v1-v0)*(b-b0)/(b1-b0):v1}return pts[pts.length-1][1]};
export const ROLL_RATE=24; /* strokes a second in a closed roll, whatever the tempo */
/* extra drums for a solo snare beat (Dary, 20 Dec: "möjlighet att lägga till stor bastrumma som i pipeband och tenortrumma"): [beat, 'kick'|'lt'|'ht', strength] */
export function fdExtra(P,bar,o){const h=[],m=P.meter,quick=/reveille|quick|tattoo/.test(P.fd),B=quick?[...Array(m).keys()]:m===3?[0]:[0,2];
 if(o.bd)B.forEach(b=>h.push([b,'kick',b===0?1:quick&&b%2?.7:.85]));
 if(o.ten){B.forEach(b=>h.push([b,'lt',b===0?.95:.75]));for(let b=0;b<m;b++)if(!B.includes(b)||quick)h.push([b+.5,'ht',.6])}
 return h}
/* the hits of one bar: [seconds from the bar's start, 'snare' | 'rim', strength 0..1] (grace notes can start a little before 0) */
export function fdBar(P,bar,beatSec){const B=P.parsed[((bar%P.parsed.length)+P.parsed.length)%P.parsed.length],h=[];
 for(const n of B.notes){const t=n.b*beatSec;
  if(n.k==='x'){h.push([t,'rim',n.v]);continue}
  if(n.k==='f'||n.k==='F')h.push([t-.03,'snare',n.v*.3]); /* flam: one soft grace stroke just before */
  if(n.k==='d'||n.k==='D'){h.push([t-.06,'snare',n.v*.28]);h.push([t-.03,'snare',n.v*.32])} /* drag: two grace strokes */
  h.push([t,'snare',n.v])}
 for(const r of B.rolls){const d=(r.e-r.b)*beatSec,n=Math.max(2,Math.round(d*ROLL_RATE));
  for(let k=0;k<n;k++){const b=r.b+(r.e-r.b)*k/n;h.push([b*beatSec,'snare',lvlAt(r.pts,b)*(k%2?.9:1)])}} /* the two hands, the second a little lighter */
 return h.sort((a,b)=>a[0]-b[0])}
for(const k in FD){FD[k].fd=k;FD[k].parsed=FD[k].bars.map(parseBar)}

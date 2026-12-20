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
 slow4:{n:'Slow march 4/4',meter:4,rate:14,bars:[
  'F.gt T.gt r<<T F...',
  'g.tg T.tt ttt F...',
  'F.gt T.gt r<<T F.gt',
  'D.gt D.gt r<<< <<<.',
  'F... gtg T... gtg',
  'F.gt T.gt r<<T ttt',
  'TgT. TgT. r>>> >>t.',
  'F.gt F.gt F... D...']},
 slow3:{n:'Slow march 3/4',meter:3,rate:14,bars:[
  'F.gt T.gt r<<T',
  'g.tg ttt F...',
  'F.gt T.gt r<<T',
  'D.gt r<<< <<<.',
  'F... gtg T...',
  'F.gt T.gt ttt',
  'TgT. r>>> >>t.',
  'F.gt F... D...']},
 reveille:{n:'Reveille (revelj)',meter:4,bars:[ /* 2/4, two short bars to each bar here: wakes the camp, bright and busy */
  'Ttt Ttt T.t. T...',
  'Ttt Ttt r~~~ T...',
  'Ttt Ttt T.t. T.t.',
  'F.tt F.tt r~~~ F...',
  'tTt tTt Ttt T...',
  'D.t. D.t. r~~~ T...',
  'Ttt Ttt T.t. T.t.',
  'F.t. r~~~ F... T...']},
 quick:{n:'Quick march',meter:4,bars:[ /* 2/4 pipe band quick march: flams on the beat, a roll into every new phrase */
  'F..t F.t. r~~~ T...',
  'F..t F.t. ttt T...',
  'F..t F.t. r~~~ T...',
  'F.tt F.tt R~~~ F...',
  'T.t. T.t. tTt tTt',
  'F..t F.t. r~~~ T...',
  'D.t. D.t. r~~~ ~~~.',
  'F.t. T.t. F... ....']},
 tattoo:{n:'Tattoo (tapto)',meter:4,bars:[ /* the evening beat: long rolls and rimshots, unhurried */
  'F.t. F.t. r~~~ x...',
  'F.tt F.tt r~~~ x...',
  'F.t. F.t. r~~~ x...',
  'R~~~ ~~~~ F... x...',
  'x.t. x.t. F.tt F...',
  'x.t. x.t. r~~~ T...',
  'F.t. F.t. r~~~ x...',
  'R~~~ ~~~~ F... ....']},
 sroll:{n:'Snare roll',meter:4,rate:14,bars:[ /* one long closed roll that breathes: swells, accents, dies away */
  'F~~~ t~~~ F~~~ t~~~',
  'F~~~ t~~~ F~~~ t~~T',
  'F~~~ t~~~ F~~~ t~~~',
  'F<<< <<<< <<<< F...']},
 slow4b:{n:'Slow march 4/4 (B)',meter:4,rate:14,bars:[ /* alternatives (Dary, 20 Dec: the slow marches too static): accents that move, ghost notes, swells */
  'F.t. tTt F.t. tTt',
  'F.t. tTt r<<< T...',
  'F.t. tTt F.t. ttT',
  'g.tg T... r<<< <<<.',
  'F.tt gTg F.tt gTg',
  'F.tt gTg r<<T F...',
  'Ttt Ttt Ttt r<<T',
  'F... D... F.t. T...']},
 slow4c:{n:'Slow march 4/4 (C)',meter:4,rate:14,bars:[
  'r<<< <<<T t.t. F...',
  'F.tt T.tt ttt T...',
  'r<<< <<<T t.t. F...',
  'D.tt D.tt r<<< <<<.',
  'F... r<<T t.t. F...',
  'F.tt T.tt ttt T...',
  'r>>> >>>t r<<< <<<.',
  'F.tt F.tt F... ....']},
 slow3b:{n:'Slow march 3/4 (B)',meter:3,rate:14,bars:[
  'F.t. tTt tTt',
  'F.t. r<<< T...',
  'F.t. tTt ttT',
  'g.tg r<<< <<<.',
  'F.tt gTg gTg',
  'F.tt r<<T F...',
  'Ttt Ttt r<<T',
  'F... D... T...']},
 slow3c:{n:'Slow march 3/4 (C)',meter:3,rate:14,bars:[
  'r<<< <<<T F...',
  'F.tt ttt T...',
  'r<<< <<<T F...',
  'D.tt r<<< <<<.',
  'F... r<<T t.t.',
  'F.tt ttt T...',
  'r>>> >>>t r<<.',
  'F.tt F... ....']},
 sroll2:{n:'Snare roll (slow swells)',meter:4,rate:12,bars:[
  'r<<< <<<T r<<< <<<T',
  'r<<< <<<T r<<< <<<T',
  'r<<< <<<< <<<< <<<T',
  'F... t.t. F... ....']},
 exec2:{n:'Execution beat (B, very slow)',meter:4,muffle:1,rate:12,bars:[
  'T... .... T... ....',
  'T... .... r<<< <<<T',
  '.... .... T... ....',
  'T... .... r<<< <<<T',
  'T... .... T... ....',
  'T... .... r<<< <<<T',
  'r<<< <<<< <<<< <<<<',
  'T... .... .... ....']},
 exec:{n:'Execution beat (arkebusering)',meter:4,muffle:1,rate:12,bars:[ /* the drum draped and its snares slack: heavy single strokes, short rolls between, a long swelling roll before the volley */
  'T... t... T... r<<T',
  'T... t... T... ....',
  'T... t... T... r<<T',
  'T... r>>> T... ....',
  'T... t... T... r<<T',
  'T... t... T... ....',
  'r<<< <<<< <<<< <<<<',
  'T... .... T... ....']}};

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
export const ROLL_RATE=24; /* about this many strokes a second in a closed roll... */
const rollDiv=(beatSec,rate=ROLL_RATE)=>[4,6,8,12,16].reduce((a,k)=>Math.abs(k-beatSec*rate)<Math.abs(a-beatSec*rate)?k:a,8); /* ...but locked to the beat: 32nds, 32nd triplets or 64ths, so a roll never drifts off the pulse (Dary, 20 Dec: "orytmiska") */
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
 const K=rollDiv(beatSec,P.rate),iv=beatSec/K;for(const r of B.rolls){const n=Math.max(2,Math.round((r.e-r.b)*K));
  for(let k=0;k<n;k++){const b=r.b+k/K,v=Math.min(1,lvlAt(r.pts,b)*(k%2?.86:1)*(.94+.12*Math.random())),last=k===n-1;
   h.push([b*beatSec,'snare',v,last?0:iv*1.5]); /* each roll stroke is a short press: it is damped by the next one, as on a real drum, instead of every hit ringing out (Dary, 20 Dec: "kulspruta", "konstig efterklang") */
   if(!last)h.push([(b+.5/K)*beatSec,'snare',v*.5,iv*.9])}} /* the stick's bounce between strokes: a closed (buzz) roll */
 return h.sort((a,b)=>a[0]-b[0])}
for(const k in FD){FD[k].fd=k;FD[k].parsed=FD[k].bars.map(parseBar)}

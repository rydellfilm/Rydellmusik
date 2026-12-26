import {MEL,family,realise} from './melodies.js';
/* One key plays a whole pattern or phrase on the Keyboard (Dary, Dec 26: "implementera allt som verkar bra" from a page about free music tools).
   Pattern - 8, 12 or 16 steps on eight lanes. Lane 1 is the lowest note you hold, the lanes above go up through the chord or the scale. Every step can be changed.
   Phrase  - one of the app's own melodies (melodies.js, five per style). The key you press decides how high it lies; it stays in the song's key.
   All notes go out through the Keyboard's own player, so they are the instrument you have chosen there (nothing here makes a sound of its own).
   The pure parts (library, lanes, phrases) are tested by node tools/keypat-check.mjs, the panel by node tools/keypat-check.cjs. */

/* [name, group, step length in sixteenths, note length % of a step, steps]. A step = lanes played together ("135"), . = rest, ! after it = accent */
export const PATTERNS=[
 ['Up in eighths','Arpeggios',2,90,'1! 2 3 4 5! 4 3 2'],['Rolling sixteenths','Arpeggios',1,90,'1! 2 3 4 2! 3 4 5 3! 4 5 6 4! 5 6 7'],['Folk picking','Arpeggios',1,180,'1! . 4 . 2 . 4 3 1! . 4 . 3 . 5 .'],
 ['Up and over','Arpeggios',1,90,'1! 3 5 6 5 3 1! 3 5 6 5 3 2! 4 6 4'],['Falling water','Arpeggios',1,140,'8! 6 5 3 7! 5 4 2 6! 4 3 1 5! 3 2 1'],['Alberti','Arpeggios',2,95,'1! 3 2 3 1! 3 2 3'],['Three over four','Arpeggios',1,90,'1! 3 5 1! 3 5 1! 3 5 1! 3 5 1! 3 5 6'],
 ['Slow bloom','Chords',4,390,'1! 13 135 1356'],['Off-beat stabs','Chords',1,80,'. . 234! . . . 234! . . . 234! . . . 234! .'],['House piano','Chords',1,85,'123! . . 123 . . 123! . . 123 . . 234! . . .'],['Skank','Chords',2,35,'. 234! . 234! . 234! . 234!'],
 ['Two hands','Chords',2,95,'1! 234 2 234 1! 234 2 345'],['Charleston','Chords',1,130,'123! . . . . . 123 . . . . . . . . .'],['Ballad','Chords',2,190,'1! 345 3 345 1! 345 2 345'],['Gated','Chords',1,55,'123! 123 . 123 123! . 123 123 . 123 123! . 123 . 123! 123'],
 ['Root and fifth','Bass',2,85,'1! . 3 . 1! . 3 1'],['Octave bounce','Bass',2,70,'1! 4 1 4 1! 4 1 4'],['Eighth pump','Bass',2,85,'1! 1 1 1 1! 1 1 1'],['Dub space','Bass',1,170,'1! . . 1 . . 3 . . . 2 . . . . .'],
 ['Sixteenth push','Bass',1,75,'1! . 1 1 . 1 . 1 1! . 1 1 . 3 4 .'],['Walk up the chord','Bass',4,95,'1! 2 3 4'],['Tresillo','Bass',1,190,'1! . . 1! . . 3! . 1! . . 1! . . 3! .'],
 ['Acid line','Dance',1,65,'1! 1 4 1 . 2 1! 1 5 . 1 1! 3 1 4! .'],['Trance gate','Dance',1,80,'1 1 13! 1 1 1 13! 1 1 1 14! 1 1 14 13! 1'],['Pluck in fives','Dance',1,60,'1! 3 5 4 2 1! 3 5 4 2 1! 3 5 4 2 1!'],['Trap bells','Dance',1,160,'5! . . 4 . . 5 . 3! . . . 2 . 3 .'],
 ['Garage skip','Dance',1,65,'1! . . 234 . . 1 . . 234! . 1 . . 234 .'],['Drum and bass keys','Dance',1,120,'135! . . . . . 246! . . . . 135 . . . .'],['Synthwave drive','Dance',1,80,'1! 1 4 1 1 1 4 1 1! 1 4 1 1 5 4 3'],
 ['Music box','Melodic',1,200,'5! . 6 . 8! . 6 5 . 4 . 5 3! . . .'],['Bell answer','Melodic',2,150,'1! 5 . 4 . 3 2 .'],['Leaps','Melodic',2,95,'1! 5 2 6 3! 7 4 8'],['Call and wait','Melodic',1,95,'3! 4 5 . 4 . . . 5! 4 3 . 1 . . .'],
 ['Pendulum','Melodic',2,110,'3! 4 5 4 3 2 1 2'],['Pairs','Melodic',1,90,'1! 1 2 2 3! 3 4 4 5! 5 4 4 3! 3 2 2'],['Echo down','Melodic',1,90,'8! . 7 . 6 . 5! . 4 . 3 . 2 . 1 .'],
 ['Bossa','World',1,110,'1! . 234 . . 234 . 3! . . 234 . 1 . 234 .'],['Afro guitar','World',1,85,'1! . 3 5 . 4 . 3 5! . 4 3 . 2 3 .'],['Son montuno','World',1,95,'1! . 3 . . 5 . 3 . 5! . 3 . 4 5 .'],['Highlife','World',1,80,'5! . 3 5 . 6 5 . 4! . 2 4 . 5 4 .'],
 ['Tango','World',2,60,'1! . 135 1 1! . 135 135!'],['Kora','World',1,190,'1! 5 3 6 4! 7 5 8 6! 5 4 3 5! 3 2 1'],
 ['Waltz','In 12 steps',1,150,'1! . . . 234 . . . 234 . . .'],['Jig','In 12 steps',1,85,'1! . 3 . 5 . 6! . 5 . 3 .'],['Shuffle triplets','In 12 steps',4/3,80,'1! . 2 3 . 2 4! . 3 2 . 1'],['Twelve-string roll','In 12 steps',1,170,'1! 4 2 5 3 6 4! 6 3 5 2 4']];
export const STEP={'0.5':'Thirty-seconds','0.6666':'Sixteenth triplets',1:'Sixteenths','1.3333':'Eighth triplets',2:'Eighths',4:'Quarters'};
export const parsePat=s=>s.trim().split(/\s+/).map(t=>{const a=t.endsWith('!');return t==='.'?[]:[...t.replace('!','')].map(c=>[+c,a?2:1])});
export const load=x=>({name:x[0],rate:x[2],gate:x[3],steps:parsePat(x[4])});
const mod=(a,n)=>((a%n)+n)%n;
/* the nearest note of the scale (sc = semitones over the key); on a tie the one below */
export const snap=(m,key,sc)=>{for(let d=0;d<7;d++){if(sc.includes(mod(m-d-key,12)))return m-d;if(sc.includes(mod(m+d-key,12)))return m+d}return m};
/* move a note of the scale up or down a number of scale steps */
export const walk=(m,n,key,sc)=>{let i=sc.indexOf(mod(m-key,12));const o=Math.floor((m-key)/12);i+=n;return key+12*(o+Math.floor(i/sc.length))+sc[mod(i,sc.length)]};
/* which note each of the eight lanes plays. held = the notes held. src: 'chord' (one key becomes the scale's own chord, several keys are used as they are) or 'scale' */
export function lanes(held,{src='chord',lock=true,key=0,sc}){
 let N=[...new Set(held.map(m=>lock?snap(m,key,sc):m))].sort((a,b)=>a-b);if(!N.length)return [];
 if(src==='scale'){const r=snap(N[0],key,sc);return [...Array(8)].map((_,i)=>walk(r,i,key,sc))}
 if(N.length===1){const r=snap(N[0],key,sc),seven=sc.length>=7;N=seven?[N[0],walk(r,2,key,sc),walk(r,4,key,sc)]:[N[0],walk(r,1,key,sc),walk(r,3,key,sc)]}
 const span=12*Math.max(1,Math.ceil((N[N.length-1]-N[0]+1)/12));return [...Array(8)].map((_,i)=>N[i%N.length]+span*Math.floor(i/N.length))}
/* repeatable chance: the same step in the same round always gives the same answer */
export const chance=(...a)=>{let x=0x9e3779b9;for(const v of a){x^=(v|0)+0x7f4a7c15+(x<<6)+(x>>>2);x=Math.imul(x^(x>>>15),0x85ebca6b)>>>0}x^=x>>>13;x=Math.imul(x,0xc2b2ae35)>>>0;return ((x^(x>>>16))>>>0)/4294967296};
/* a phrase of four bars, placed from the key you press: the song's key note = as written, other keys move it in scale steps, so it never leaves the key.
   chords: one {r,ints} per bar; strong notes are put on them. pass + vary: small changes from round to round */
export function phrase(x,{m=60,key=0,sc,chords=[],bl=16,vary=0,pass=0,seed=1}){
 const base=realise(x,{bars:4,key,scale:sc.length===7?sc:[0,2,4,5,7,9,11],chords,bl}),home=mod(key+3,12)+57,r=snap(m,key,sc),oct=12*Math.round((r-home)/12),V=vary/100;
 let n=0;if(r!==home+oct){let a=home+oct;const up=r>a;while(a!==r&&n<12&&n>-12){n+=up?1:-1;a=walk(home+oct,n,key,sc)}}
 const out=[];for(const e of base){const bar=Math.floor(e.s/16),c=chords.length?chords[bar%chords.length]:null,strong=e.s%8===0||e.d>=6;let p=e.m+oct;
  if(n){const s=snap(p,key,sc);p=walk(s,n,key,sc)+(p-s);if(strong)p=snap(p,key,sc)}
  if(n&&strong&&c){const ct=c.ints.map(i=>mod(c.r+i,12));p=snap(p,key,ct)}
  let v=e.v,d=e.d;if(V&&!strong){const k=chance(pass,e.s,seed);if(k<V*.22)continue;if(k<V*.5)p=walk(snap(p,key,sc),chance(pass,e.s,seed+9)<.5?1:-1,key,sc)}
  if(V&&d>=4&&chance(pass,e.s,seed+31)<V*.3){out.push({s:e.s,m:p,d:d/2,v});out.push({s:e.s+d/2,m:walk(snap(p,key,sc),chance(pass,e.s,seed+40)<.5?1:-1,key,sc),d:d/2,v:v*.9});continue}
  out.push({s:e.s,m:p,d,v})}
 for(const e of out){while(e.m>96)e.m-=12;while(e.m<28)e.m+=12}
 return out}
export const STYLES=[['','The genre you play now'],['blues','Blues'],['slowblues','Slow blues'],['rock','Rock'],['pop','Pop'],['punk','Punk'],['postpunk','Post-punk'],['metal','Metal'],...Object.keys(MEL).filter(k=>!['blues','slowblues','rock','pop','punk','postpunk','metal'].includes(k)).map(k=>[k,k[0].toUpperCase()+k.slice(1)])];
export const DEF={mode:'off',latch:false,name:'Folk picking',rate:1,gate:180,steps:load(PATTERNS[2]).steps,src:'chord',lock:true,hum:15,sty:'',ph:0,vary:25,from:'band',seed:1};

/* the player. A = the Ideas panel's api, get() = the settings, scale() = semitones of the song's scale */
export function makeKeyPat(A,{get,scale,shown=()=>{}}){
 const H=[];let timer=0,k=0,next=0,snd,sink=false,latched=false,ORG=0,was='';
 const key=()=>A.S().key|0,bl=()=>A.BL(),free=()=>!A.playing(),bars=[]; /* bars: the chords of the four bars around now */
 const ch=c=>({r:c.r,ints:A.Q[c.q]||[0,4,7]}),tonic=()=>({r:0,ints:[0,scale()[2]??4,7]});
 let PH={sig:'',L:[]};
 const alive=now=>{for(let i=H.length;i--;)if(H[i].end<=now)H.splice(i,1);return H.length};
 const active=t=>H.filter(h=>h.t<=t+1e-3&&h.end>t+1e-3);
 function play(n,t,v,d){const K=get(),hm=(K.hum|0)/100;const t2=t+(hm?Math.random()*hm*.03:0),v2=Math.max(.05,Math.min(1,v*(1-hm*.35*Math.random())));
  const h=A.keyPlay(n,t2,v2,{snd,raw:true,notes:[n],kl:sink?1:undefined});try{h?.off?.(t2+d)}catch(e){}}
 function phraseAt(m,bar,pass){const K=get(),L=MEL[K.sty]||MEL[family(A.S().genre,bl())]||MEL.pop,x=L[Math.min(L.length-1,K.ph|0)],p=free()?null:A.prog(),cs=[0,1,2,3].map(i=>p?ch(A.chordAt(bar+i)):tonic());
  const sig=[m,key(),scale(),K.sty,A.S().genre,K.ph,K.vary,K.seed,pass,JSON.stringify(cs)].join('|');if(sig!==PH.sig)PH={sig,L:phrase(x,{m,key:key(),sc:scale(),chords:cs,bl:bl(),vary:+K.vary||0,pass,seed:+K.seed||1})};return PH.L}
 /* time runs in steps: abs = sixteenths since bar 1 while the band plays (so everything sits on its bars), otherwise since the first key */
 function tick(){const ac=A.ctx(),K=get(),now=ac.currentTime;if(K.mode==='off'||!alive(now)){stop();return}
  const g=A.grid(),sd=g.sd,r=K.mode==='phrase'?1:(+K.rate||1),mode=g.playing?'band':'free';
  if(was!==mode||next<now-.15||next>now+2*r*sd+.4){was=mode;const t=Math.max(now+.01,Math.min(...H.map(h=>h.t)));
   if(g.playing){const i0=g.bar*bl()+g.step;k=Math.ceil(((t-g.nextT)/sd+i0)/r-.35);next=g.nextT+(k*r-i0)*sd;if(next<now)next=now+.005;ORG=K.from==='key'?k:0}else{k=0;ORG=0;next=t}}
  while(next<now+.12){const t=next,i=k++;const g2=A.grid();next=g2.playing?g2.nextT+(k*r-(g2.bar*bl()+g2.step))*sd:t+r*sd;const on=active(t+.006);if(!on.length)continue;const j=i-ORG,vel=on[on.length-1].v;
   if(K.mode==='phrase'){const len=4*bl(),pos=mod(j,len),pass=Math.floor(j/len),bar=Math.floor(pos/bl()),st=bar*16+pos%bl(),b0=Math.floor((i-pos)/bl());
    for(const e of phraseAt(on[on.length-1].m,Math.max(0,b0),pass))if(e.s===st)play(e.m,t,vel*e.v/.82,e.d*sd*.94)}
   else{const n=K.steps.length,S=K.steps[mod(j,n)]||[];shown(mod(j,n),t);if(!S.length)continue;const L=lanes(on.flatMap(h=>h.notes),{src:K.src,lock:K.lock,key:key(),sc:scale()});
    S.forEach(([l,a])=>{const m=L[l-1];if(m>=12&&m<=108)play(m,t,vel*(a===2?1:.72)/(S.length>1?Math.sqrt(S.length)*.8:1),r*sd*Math.max(.1,(K.gate||90)/100))})}}}
 function stop(){clearInterval(timer);timer=0;H.length=0;latched=false;shown(-1)}
 return {stop,on:()=>get().mode!=='off',held:()=>H.length,
  /* ns: the notes this key stands for (a one-finger chord gives several) */
  key(m,ns,t,v,o){const K=get(),now=A.ctx().currentTime;snd=o.snd;sink=!!o.kl;if(K.latch&&!o.kl){if(latched)H.length=0;latched=false}
   const h={m,notes:ns,t:Math.max(now,t),v:v||.8,end:Infinity,down:true};H.push(h);if(!timer){timer=setInterval(tick,25);next=-1;tick()}
   return {off(t2){h.down=false;if(get().latch&&!o.kl){latched=H.every(x=>!x.down);return}h.end=Math.max(t2||0,h.t+.02)}}}}}

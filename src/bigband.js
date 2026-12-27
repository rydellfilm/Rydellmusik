// Big band horn section: saxes (clarinet lead over four tenor saxes), four trumpets, three trombones and a bass trombone.
// Real recordings only: VSCO 2 CE trumpet, tenor trombone and clarinet, VCSL tenor saxophone (both CC0), each player through the
// expressive lead engine (lead.js) with its own monophonic voice, so every player breathes, scoops and releases on its own.
// The patterns below are written for Pulse 16 in the swing big band idiom (sustained sax pads, brass punches, call-and-response riffs,
// shout choruses with falls). They follow the band's chords bar by bar; no arrangement of an existing song is copied.
import {initLead} from './lead.js';
import VSCO from './vsco.json';

const SAX={vcsl:'Aerophones/Reed Aerophones/Tenor Saxophone - Vibrato'},SAXS={vcsl:'Aerophones/Reed Aerophones/Tenor Saxophone - Staccato'};
const P={cl:['Clarinet',{vsco:'Clarinet'}],ts:['Tenor sax',SAX],tss:['Tenor sax (staccato)',SAXS],tp:['Trumpet',{vsco:'Trumpet'}],tpm:['Trumpet (straight mute)',{vsco:'Trumpet (straight mute)'}],tb:['Trombone',{vsco:'Trombone'}]};
const pcOf=m=>((m%12)+12)%12;
const E=(s,n,d,v,x={})=>({s,n:Array.isArray(n)?n:[n],d,v,...x});

/* the chord as the section voices it: four different notes. Swing colours: major takes the sixth, minor the seventh,
   dominants keep their seventh, ninth chords leave out the root (the bass has it) */
export function colour(pc,q,ints){let iv;
 if(q==='maj'||q==='6'||q==='add9')iv=[0,4,7,9];
 else if(q==='min'||q==='madd9')iv=[0,3,7,10];
 else if(q==='min6')iv=[0,3,7,9];
 else if(q==='dim'||q==='dim7')iv=[0,3,6,9];
 else if(q==='sus4'||q==='7sus4')iv=[0,5,7,10];
 else if(q==='sus2')iv=[0,2,7,9];
 else if(q==='aug')iv=[0,4,8,10];
 else if(ints.length>4)iv=[ints[1],ints[2],ints[3],ints[4]];
 else iv=ints.length===4?ints:[...ints,10];
 return [...new Set(iv.map(i=>pcOf(pc+i)))]}
/* four-way close: the lead on top, the next chord tones straight down within an octave */
export function close(top,pcs,k=4){const out=[top],used=new Set([pcOf(top)]);for(let x=top-1;x>top-12&&out.length<k;x--){const p=pcOf(x);if(pcs.includes(p)&&!used.has(p)){out.push(x);used.add(p)}}
 for(let x=top-12;out.length<k;x-=12)out.push(x);return out}
const near=(pcs,target,lo,hi)=>{let b=null;for(let m=lo;m<=hi;m++)if(pcs.includes(pcOf(m))&&(b==null||Math.abs(m-target)<Math.abs(b-target)))b=m;return b??target};

/* the patterns: m = how the section plays, ch = {pc,q,ints,th}, nx = next bar's chord (for pushes), R = seeded random */
const TOP={sax:72,brass:79};let lastTop={sax:72,brass:79};
function topFor(sec,pcs,bar,lift=0){const base=TOP[sec]+lift,prev=lastTop[sec];const t=near(pcs,bar%8===0?base:(prev*2+base)/3,base-5,base+5);lastTop[sec]=t;return t}
const ev=(s,top,pcs,d,v,sec,x={})=>E(s,close(top,pcs),d,v,{bb:{sec,top,pcs,...x}});
export const BB_PLAYS=[['bbarr','Big band: arranger (pads, punches, riffs, shout chorus)'],['bbpad','Big band: sustained pads (saxes, clarinet lead)'],['bbswing','Big band: swing comping (brass punches over sax pad)'],['bbriff','Big band: riff (saxes call, brass answer)'],['bbshout','Big band: shout chorus (full band hits and falls)'],['bbmiller','Miller style: arranger (clarinet lead, sax riffs, muted brass)'],['bbmpad','Miller style: clarinet over the saxes'],['bbmriff','Miller style: sax riff with muted brass answers'],['bbmloud','Miller style: sax riff with open brass']];

/* Miller style (Dary 22 Dec: "mer Glenn Miller", "klarinett är det mycket i"): the clarinet leading the saxes, a riff the saxes play in
   unison and octaves over and over in groups of three eighths across the four beats, muted trumpets answering doo-wah, open brass in the
   loud chorus. Twelve-bar choruses: clarinet sound, riff, the same riff soft, riff loud with open brass, shout. The riff cells are written
   for Pulse 16 from the chord's own notes; no existing arrangement is copied. */
function millerPattern(m,bar,ch,nx,vr,pcs,npcs){const b4=((bar%4)+4)%4,c12=((bar%12)+12)%12;
 if(m==='bbmiller'){const plan=['bbmpad','bbmriff','bbmsoft','bbmloud','bbshout'][((Math.floor(bar/12)%5)+5)%5];m=vr===5?'bbmpad':vr===3?'bbshout':vr===4?'bbmloud':vr===2?'bbmsoft':plan;if(m==='bbshout')return null}
 const dom=ch.ints.includes(10),six=9,sev=dom?10:9;
 if(m==='bbmpad'){ /* the clarinet sings a slow line on top of the saxes, the line moves on beat three; muted brass breathe in at the end of each four bars */
  const t=topFor('sax',pcs,bar,b4===2?-1:-3),t2=near(pcs,b4%2?t-2:t+2,t-4,t+4);
  const o=[ev(0,t,pcs,7.6,.56,'clar'),ev(8,t2,pcs,b4===3?4:7.6,.52,'clar')];
  if(b4===3)o.push(ev(12,near(npcs,topFor('brass',npcs,bar),75,82),npcs,1.2,.5,'mute'),ev(14,near(npcs,77,74,81),npcs,2,.56,'mute',{push:1}));return o}
 /* the riff: three-note cells over the eighths, so the accent walks across the beat; the fourth bar of each line ends on a held note */
 const soft=m==='bbmsoft',loud=m==='bbmloud',root=near([ch.pc],62,56,67);
 const CELL=(Math.floor(bar/12)%2)?[[0,six],[0,7],[0,ch.th]]:[[0,7],[0,sev],[1,0]],o=[];
 const last=b4===3?4:8;for(let i=0;i<last;i++){const k=bar*8+i,[oct,iv]=CELL[((k%3)+3)%3],top=root+iv+oct*12,acc=k%3===0;
  o.push(E(i*2,[top],1.6,(acc?.84:.66)*(soft?.6:1),{bb:{sec:'uni',top,pcs,line:1}}))}
 if(b4===3)o.push(E(8,[root+ch.th+12],6,soft?.5:.8,{bb:{sec:'uni',top:root+ch.th+12,pcs,line:1}}));
 /* the answers: doo-wah from the muted trumpets in bars two and four; loud chorus: open brass punches and a fall */
 if(b4%2===1){const t=topFor('brass',pcs,bar);if(loud){o.push(ev(6,t,pcs,1,.78,'brass'),ev(10,near(pcs,t+3,t,t+6),pcs,b4===3?4:3,.84,'brass',{fall:b4===3&&c12!==11}))}
  else o.push(ev(4,t,pcs,1,soft?.42:.6,'mute'),ev(6,near(pcs,t+3,t+1,t+5),pcs,3,soft?.48:.68,'mute'))}
 return o}
export function bbPattern(m,bar,ch,nx,vr,R){const pcs=colour(ch.pc,ch.q,ch.ints),npcs=nx?colour(nx.pc,nx.q,nx.ints):pcs,b4=((bar%4)+4)%4,b8=((bar%8)+8)%8;
 if(/^bbm/.test(m)){const o=millerPattern(m,bar,ch,nx,vr,pcs,npcs);if(o)return o;m='bbshout'}
 if(m==='bbarr'){m=vr===5?'bbpad':vr===3?'bbshout':vr===4?'bbriff':vr===2?'bbpad':['bbpad','bbswing','bbriff','bbshout'][((Math.floor(bar/8)%4)+4)%4]}
 if(m==='bbpad'){ /* the saxes hold the chord, clarinet on top; in the second half of the phrase the trombones join underneath, and the last bar breathes */
  const t=topFor('sax',pcs,bar);const o=[ev(0,t,pcs,b8===7?11:15.6,.5,b8>=4?'padfull':'sax')];if(b8===7)o.push(ev(14,near(npcs,t,t-4,t+4),npcs,4,.42,'sax',{push:1}));return o}
 if(m==='bbswing'){ /* brass punches on the off-beats (four different bars), the saxes a soft pad under them */
  const t=topFor('brass',pcs,bar),pad=ev(0,topFor('sax',pcs,bar),pcs,15.6,.36,'sax');
  const hits=[[[6,1,.72],[12,1.6,.7]],[[2,1,.7],[10,3,.74]],[[4,1,.68],[6,1,.66],[14,3,.76,1]],[[0,1.6,.74],[6,1,.68],[10,1,.7]]][b4];
  return [pad,...hits.map(([s,d,v,push])=>push?ev(s,near(npcs,t,t-4,t+4),npcs,d,v,'brass',{push:1}):ev(s,t,pcs,d,v,'brass'))]}
 if(m==='bbriff'){ /* call and response: the saxes play a riff from the chord's own notes, the brass answer in the next bar */
  const I={'1':0,'3':ch.th,'5':7,'6':9,'b7':10,'8':12},root=near([ch.pc],70,64,75);
  const CELLS=[[[0,'5',1.6,.78],[2,'6',1.6,.66],[4,'5',1.6,.74],[6,'3',5,.8]],[[2,'8',1.6,.74],[4,'6',1.6,.64],[6,'5',1.6,.7],[8,'3',1.6,.72],[10,'5',4,.8]],
   [[0,'3',3,.8],[4,'5',1,.68],[6,'6',1,.68],[8,'8',1,.72],[10,'6',1,.66],[12,'5',3,.78]],[[0,'8',1.6,.78],[2,'b7',1.6,.68],[4,'6',1.6,.7],[6,'5',1.6,.7],[8,'3',4,.78]]];
  if(b4%2===0){const c=CELLS[(b4/2+(Math.floor(bar/4)%2)*2)%4];return c.map(([s,iv,d,v])=>{const top=root+I[iv]+(I[iv]>=9&&root+I[iv]>79?-12:0);return E(s,close(top,pcs),d,v,{bb:{sec:'sax',top,pcs,line:1}})})}
  const t=topFor('brass',pcs,bar);return [ev(0,topFor('sax',pcs,bar),pcs,5.6,.38,'sax'),ev(6,t,pcs,1,.74,'brass'),ev(10,t,pcs,1,.7,'brass'),ev(12,near(pcs,t+3,t,t+6),pcs,b4===3?2:3,.8,'brass',{fall:b4===3})].concat(b4===3?[ev(14,near(npcs,t,t-4,t+4),npcs,3,.76,'tutti',{push:1})]:[])}
 if(m==='bbshout'){ /* the shout chorus: the whole band in rhythm, the trumpets high; the end of every four bars falls off the last note */
  const t0=topFor('brass',pcs,bar,2),up=k=>near(pcs,t0+k,t0+k-2,t0+k+2);
  const S=[[[0,3,.9,0],[6,1,.78,2],[8,1,.8,3],[10,4.5,.86,5]],[[2,1,.8,3],[4,1,.78,2],[6,6,.88,0]],[[0,1,.84,0],[2,1,.8,2],[6,1,.82,3],[12,3.5,.88,5]],[[0,7,.92,5,1],[10,1,.8,3],[14,3,.86,0,0,1]]][b4];
  return S.map(([s,d,v,k,fall,push])=>push?ev(s,near(npcs,t0,t0-3,t0+3),npcs,d,v,'tutti',{push:1}):ev(s,up(k),pcs,d,v,'tutti',{fall:!!fall}))}
 return []}

/* the players: who plays which note of a voicing, in which section */
export function initBigBand({ctx,dest}){
 const LD=initLead({ctx,dest:()=>dest(),status:()=>{},own:()=>'bb'}),BUS={};
 function bus(out){let b=BUS.cur;if(b&&b.out===out)return b; /* one bus per output (the part's channel), each section its own spot on the stage */
  const ac=ctx(),mk=(pan,g)=>{const p=ac.createStereoPanner(),x=ac.createGain();p.pan.value=pan;x.gain.value=g;x.connect(p);p.connect(out);return x};
  b=BUS.cur={out,sax:mk(-.28,.62),tb:mk(.3,.62),tp:mk(.08,.55)};return b}
 const pl=(k,name,t,m,dur,v,voice,o)=>{const [n,c]=P[k];return LD.play(name||n,c,VSCO,t,m,dur,v,{voice,...o})};
 const fitTp=m=>{while(m>86)m-=12;while(m<60)m+=12;return m},fitTb=m=>{while(m>67)m-=12;while(m<43)m+=12;return m},fitTs=m=>{while(m>79)m-=12;while(m<46)m+=12;return m},fitCl=m=>{while(m>84)m-=12;while(m<55)m+=12;return m};
 function saxes(t,top,pcs,dur,v,B,o={}){const short=dur<.22,ts=short?'tss':'ts',vs=close(top,pcs); /* clarinet lead; the tenors take the three notes under it and the lead an octave down */
  pl('cl',null,t,fitCl(top),dur,v*.92,'cl',{dest:B.sax});[vs[1],vs[2],vs[3],top-12].forEach((m,i)=>pl(ts,P[ts][0],t,fitTs(m),dur,v*(i===3?.8:.7),'ts'+i,{dest:B.sax}))}
 function trumpets(t,top,pcs,dur,v,B,o={}){close(top,pcs).forEach((m,i)=>pl('tp',null,t,fitTp(m),dur,v*(i?.72:.85),'tp'+i,{dest:B.tp,fall:o.fall}))}
 function clarLead(t,top,pcs,dur,v,B){ /* the Miller sound: the clarinet carries the lead an octave above the tenor sax lead, the tenors close under it */
  const ct=fitCl(top);pl('cl',null,t,ct,dur,v*1.1,'cl',{dest:B.sax});const vs=close(ct-12,pcs);vs.forEach((m,i)=>pl('ts',null,t,fitTs(m),dur,v*(i?.58:.7),'ts'+i,{dest:B.sax}))}
 function unison(t,m,dur,v,B,brass){const short=dur<.22,ts=short?'tss':'ts'; /* the riff: tenors in unison and an octave down, the clarinet an octave up on top */
  if(brass){pl('tpm',null,t,fitTp(m+12),dur,v*.8,'tp0',{dest:B.tp});pl('tb',null,t,fitTb(m),dur,v*.6,'tb0',{dest:B.tb});return}
  pl('cl',null,t,fitCl(m+12),dur,v*.78,'cl',{dest:B.sax});[0,0,-12,-12].forEach((x,i)=>pl(ts,P[ts][0],t,fitTs(m+x)+(i===1&&fitTs(m+x)===fitTs(m)?0:0),dur,v*(i<2?.62:.55),'ts'+i,{dest:B.sax}))}
 function muted(t,top,pcs,dur,v,B){close(fitTp(top),pcs).forEach((m,i)=>pl('tpm',null,t,fitTp(m),dur,v*(i?.7:.82),'tp'+i,{dest:B.tp}));close(near(pcs,top-12,top-15,top-9),pcs,2).forEach((m,i)=>pl('tb',null,t,fitTb(m),dur,v*.45,'tb'+i,{dest:B.tb}))}
 function trombones(t,top,pcs,dur,v,B,root,o={}){const g=close(near(pcs,top-12,top-15,top-9),pcs,3);g.forEach((m,i)=>pl('tb',null,t,fitTb(m),dur,v*.68,'tb'+i,{dest:B.tb,fall:o.fall&&i===0}));
  if(root!=null)pl('tb',null,t,fitTb(root)-(fitTb(root)>50?12:0),dur,v*.62,'btb',{dest:B.tb})}
 /* kind: 'full' (all sections), 'sax' (sax section only), 'brass' (trumpets and trombones only) */
 function play(e,t,sd,kind,out){const B=bus(out),dur=Math.max(.06,e.d*sd),bb=e.bb;
  let pcs,top,sec,root=null,shift=0;
  if(bb){pcs=bb.pcs;shift=Math.max(...e.n)-Math.max(...close(bb.top,pcs));top=bb.top+shift;sec=bb.sec}
  else{pcs=[...new Set(e.n.map(pcOf))];top=Math.max(...e.n);if(e.n.length===1){sec='sax'}else{sec=dur<.4?'brass':'sax';if(pcs.length<4){const r=pcOf(Math.min(...e.n));pcs=colour(r,pcs.includes(pcOf(r+3))&&!pcs.includes(pcOf(r+4))?'min':'maj',[0,4,7])}}} /* a melody line becomes a sax soli; a short chord is a brass punch, a long one a sax pad */
  root=bb?null:pcOf(Math.min(...e.n));
  if(sec==='uni'){unison(t,top,dur,e.v,B,kind==='brass');return}
  if(sec==='clar'){if(kind==='brass'){muted(t,fitTp(top+12),pcs,dur,e.v*.8,B);return}clarLead(t,top+12,pcs,dur,e.v,B);return}
  if(sec==='mute'){if(kind==='sax'){saxes(t,fitCl(top),pcs,dur,e.v,B);return}muted(t,top,pcs,dur,e.v,B);return}
  if(kind==='sax'||(kind==='full'&&(sec==='sax'))){saxes(t,fitCl(top<64&&!bb?top+12:top),pcs,dur,e.v,B);return}
  if(kind==='brass'||sec==='brass'){const tt=fitTp(top<70?top+12:top);trumpets(t,tt,pcs,dur,e.v,B,bb||{});trombones(t,tt,pcs,dur,e.v,B,sec==='tutti'?null:root,bb||{});return}
  if(sec==='padfull'){saxes(t,top,pcs,dur,e.v,B);trombones(t,top+12,pcs,dur,e.v*.75,B,null);return}
  if(sec==='tutti'){const tt=fitTp(top<70?top+12:top);trumpets(t,tt,pcs,dur,e.v,B,bb||{});trombones(t,tt,pcs,dur,e.v*.95,B,null,bb||{});
   close(tt-12,pcs).forEach((m,i)=>pl(dur<.22?'tss':'ts',null,t,fitTs(m),dur,e.v*.62,'ts'+i,{dest:B.sax}));pl('cl',null,t,fitCl(tt),dur,e.v*.5,'cl',{dest:B.sax});return}}
 const NEED={full:['cl','ts','tss','tp','tpm','tb'],sax:['cl','ts','tss'],brass:['tp','tpm','tb']};
 return {rest:LD.rest,play,load(kind){(NEED[kind]||NEED.full).forEach(k=>LD.load(P[k][0],P[k][1],VSCO))},ready(kind){return (NEED[kind]||NEED.full).every(k=>LD.ready(P[k][0]))}}}

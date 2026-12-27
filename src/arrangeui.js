/* The New arrangement choice under Play a song (Dary, Dec 27). src/arrange.js writes the notes; this keeps the versions apart.
   song.arr = {id, orig: the song's own parts, vers: {style: {parts, seed}}, mix0, rate0, bed0}: everything is saved in the song file, and Original is always there,
   with the kit, amps, tempo and recorded tracks it had. What is changed by hand in an arrangement stays with it when another one is chosen. */
import {ARR,arrange,tempoFor} from './arrange.js';
const $=id=>document.getElementById(id);
const AMP={'Recorded solid-body clean':'Marshall clean (JCM2000)','Recorded hollow-body':'Jazz warm','Hollow-body lead guitar':'Marshall clean (JCM2000)','Humbucker lead guitar (LP-style)':'Marshall crunch (JCM2000)'};
/* where the singer sings, in seconds of the song: the loud stretches of the vocal file, gaps shorter than a third of a second closed */
export function sungIn(buf,at=0){const d=buf.getChannelData(0),w=Math.round(buf.sampleRate*.05),E=[];for(let i=0;i+w<=d.length;i+=w){let s=0;for(let k=i;k<i+w;k+=4)s+=d[k]*d[k];E.push(Math.sqrt(s*4/w))}
 const o=[...E].sort((a,b)=>a-b),top=o[Math.floor(o.length*.95)]||0,th=Math.max(.002,top*.09),L=[];E.forEach((e,i)=>{if(e<th)return;const t=i*.05+at,z=L.at(-1);if(z&&t-z[1]<.33)z[1]=t+.05;else L.push([t,t+.05])});return L.filter(x=>x[1]-x[0]>.12)}

export function initArrange(H){const sel=$('songArr');if(!sel)return {paint(){},sung(){}};let of=null;
 const G={};for(const [id,a] of Object.entries(ARR))(G[a.g]??=[]).push([id,a.label]);
 sel.innerHTML='<option value="">Original</option>'+Object.entries(G).map(([g,L])=>`<optgroup label="${g}">${L.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</optgroup>`).join('');
 const slim=L=>{L.forEach(p=>{delete p.sung;delete p._x});return L};
 const wantTempo=()=>$('songArrTempo').checked;
 function paint(){const s=H.song(),id=s?.arr?.id||'',a=ARR[id];if(s!==of){of=s;$('songArrTempo').checked=!!s?.arr?.tempo}
  sel.disabled=!s||H.busy();sel.value=a?id:'';$('songArrNew').disabled=$('songArrTempo').disabled=!a;
  $('songArrInfo').textContent=!s?'Open a song first':a?`Played by ${a.who}${s.arr.vers[s.arr.cur]?.sung?'. The singing carries the tune':''}`:'Pick a line-up or a genre to hear the song in a new way'}
 function make(s,id,seed){const A=s.arr,v=H.vocals(),src={...s,parts:A.orig};return arrange(src,id,{key:H.key(),seed,vocals:!!v,sung:v?sungIn(v.buf,v.at):null})}
 function sound(id,r){const a=ARR[id],amp={bass:'Direct',gtr:'Clean combo',ep:'Direct',harp:'Direct'};for(const p of r)if(amp[p.slot]&&AMP[p.snd])amp[p.slot]=AMP[p.snd];
  const all=k=>({bass:k,gtr:k,ep:k,harp:k}),m={amp,bvol:{bass:80,gtr:65,ep:70,harp:60},soct:all(0)};
  for(const p of r)if(p._x){m.amp[p._x]=AMP[p.snd]||amp[p.slot];m.bvol[p._x]=m.bvol[p.slot];m.soct[p._x]=0} /* the players with a channel of their own start as their neighbours do */
  if(a.kit)m.kit=a.kit;H.mixSet(m)}
 const beds=(on)=>{const B=H.bed(),A=H.song().arr;if(!B.has())return;if(!on){A.bed0??=B.tracks().map(t=>[t.k,t.on!==false]);B.tracks().forEach(t=>B.on(t.k,false))}else{(A.bed0||[]).forEach(([k,v])=>B.on(k,v));delete A.bed0}H.bedUi()};
 const tempo=()=>{const A=H.song().arr;if(A.id&&A.tempo){A.rate0??=H.rate();H.setRate(tempoFor(A.id,H.song().bpm||120,!!H.vocals()))}else if(A.rate0!=null){H.setRate(A.rate0);delete A.rate0}};
 /* the singing sits in the arrangement, not on top of it: 4 dB down (Dary, Dec 27: "ta ner på sången"). Once per song, after that the slider is the user's; Original has its own level back */
 const vox=()=>{const A=H.song().arr;if(A.id){if(A.vox0==null&&H.vocals()){A.vox0=H.voxVol();A.vox1=Math.round(A.vox0*.75);H.setVoxVol(A.vox1)}}else if(A.vox0!=null){if(H.voxVol()===A.vox1)H.setVoxVol(A.vox0);delete A.vox0;delete A.vox1}};
 /* a version with the singing and one where an instrument has the tune are kept apart, so changes made by hand in either are not lost */
 const keyOf=(id,singing)=>id+(singing?'+singing':'');
 function go(id,fresh){const s=H.song();if(!s)return;const was=s.arr?.id||'',singing=!!H.vocals();if(id===was&&!fresh)return;
  try{if(!s.arr)s.arr={id:'',orig:s.parts,vers:{}};const A=s.arr,keep=()=>{if(was)A.vers[A.cur]={...A.vers[A.cur],parts:slim(s.parts)};else A.orig=slim(s.parts)};
   if(id){const k=keyOf(id,singing);let v=A.vers[k];if(!v||fresh==='new'){const seed=v?v.seed+1:1,r=make(s,id,seed);v={parts:r.parts,seed,sung:r.sung}}
    keep();if(!was)A.mix0=H.mix();A.vers[k]=v;A.id=id;A.cur=k;A.g=2.4; /* the film orchestra plays 7.6 dB stronger here than in a film cue, level with the band and the singer */
    H.parts(v.parts);sound(id,v.parts);beds(false);tempo();vox();H.msg(`${ARR[id].label}: ${v.parts.length} parts. Every part can be changed below and in the mixer. Original brings the song back as it was.`)}
   else{keep();A.id='';delete A.cur;delete A.g;H.parts(A.orig);if(A.mix0)H.mixSet(A.mix0);delete A.mix0;beds(true);tempo();vox();H.msg('The song as it was opened.')}}
  catch(e){console.warn('New arrangement',e);H.msg(e.message==='no chords'?'No chords could be read from this song, so it cannot be arranged (only drums?).':'That arrangement could not be made. The song is unchanged.')}
  paint()}
 sel.addEventListener('change',()=>go(sel.value));
 $('songArrNew').addEventListener('click',()=>go(H.song()?.arr?.id,'new'));
 $('songArrTempo').addEventListener('change',e=>{const A=H.song()?.arr;if(!A)return;A.tempo=e.target.checked;tempo()});
 window.__songArr={go,styles:()=>Object.keys(ARR),state:()=>H.song()?.arr||null}; /* for tests */
 /* the singing is switched on or off: the arrangement is written again, with or without an instrument on the tune */
 return {paint,sung(){const A=H.song()?.arr;if(A?.id)go(A.id,'sung')}}}

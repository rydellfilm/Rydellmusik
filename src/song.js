// Song import: load a MIDI file or sheet music (MusicXML, .mxl, MuseScore, ABC, Guitar Pro; see formats.js), assign each part
// to a band member or the drums, and play it with the app's own recorded instruments.
import {tonePlayer} from './ownsound.js';
import {FILM,filmPlayer,filmHall,HALL,slur} from './filmorch.js';
import {Midi} from '@tonejs/midi';
import {Mellotron,Scheduler} from 'smplr';
import {SONGS,buildSong} from './library.js';
import {songFronts} from './turns.js';
import {isAudio,audioToSong,cancelAudio,stemsAvailable,separate,toWav} from './audio2song.js';
import {readChords,findUpbeat,harmChords,chartChords,chordSummary,chordLabel} from './songband.js';
import {sniff,fromZip,fromMscx,abcToMidi,fromAlphaTab,midiBytes} from './formats.js';
import {mkWin} from './polish.js';
import {analyze,SR as ASR} from './analyze.js';
import {readSong as readForm,starts,offsetOf,centsOf,sungDb} from './songread.js';
import {RECIPE,planOf,answerAt,songOf,applyFeel,balanceOf,volAt} from './bandsong.js';
import {feelOf,bassNote,leadLine,timeAt} from './songfeel.js';
import {bufGain} from './level.js';
import {oscSet,modSet,names as ssNames,find as ssFind,save as ssSave,KNOBS as SSK,value as ssVal,turn as ssTurn} from './songsynth.js';
import {createBed} from './bed.js';
import {beatGrid,SR as WSR} from './wellplayed.js';
import {initSongTone,trackBands} from './songtone.js';
import {initAddPart,instPicker} from './addpartwin.js';
import {songWaves,HZ as WHZ} from './songwaves.js';
import {initArrange} from './arrangeui.js';
import {barClock,cutNotes,cutCurve,gateLine,lineAt,blockAt,blockGain} from './songblocks.js';
import {levelAt,timed,times} from './levelline.js';

/* Dary, Dec 20 ("hur spelar jag upp midi med synth eller ocilator"): a song part can be played by one of the keyboard synths, ONLY when picked by hand in the part's instrument list (never by the file, GM mapping, genres or presets) */
const SYNP=[['polyd','Poly D-style synth'],['juno','Juno-D6-style synth'],['obx','OB-X8-style synth'],['montage','Montage M8x-style workstation'],['braams','Braams (Inception-style)'],['cs80','CS-80-style brass and pads'],['supersaw','Supersaw (JP-8000-style)'],['fmbass','FM growl bass'],['synclead','Sync lead (Prophet-5-style)'],['mxbass','Wavetable bass (modern, big)'],['osc','Oscillator']],SYNS=new Set(SYNP.map(x=>x[0]));
const SLOTS=[['off','Off'],['bass','Bass'],['gtr','Rhythm guitar'],['ep','Keys'],['harp','Lead'],['gtrb','Rhythm guitar 2'],['harpb','Second lead'],['choir','Choir (band Voices sound)'],['aahs','Choir aahs'],['oohs','Voice oohs'],['solo','Solo voice'],['drums','Drums']];
// Wordless singing voices: recorded Mellotron choir tapes (never General MIDI soundfont voices)
const VOX={choir:'band',aahs:'8VOICE CHOIR',oohs:'CHMB FEMALE',solo:'CHMB FEMALE'},VOCT={'8VOICE CHOIR':1,'CHMB FEMALE':2}; /* recorded Mellotron choir tapes (archived tapes are labelled 1-2 octaves low); never a General MIDI soundfont voice */
// General MIDI drum notes to the app's drum tracks
const GM={35:'kick',36:'kick',37:'rim',38:'snare',40:'snare',39:'clap',42:'ch',44:'ch',46:'oh',
 41:'lt',43:'lt',45:'lt',47:'ht',48:'ht',50:'ht',49:'crash',57:'crash',52:'crash',55:'crash',51:'ride',53:'ride',59:'ride',
 56:'cb',54:'sh',69:'sh',70:'sh',82:'sh',60:'conga',61:'conga',62:'conga',63:'conga',64:'conga',75:'rim'};

/* Every General MIDI program goes to the best real recording the app has (never a synth, never a weak default).
   [slot, instrument]: band slots get their own instrument for that part (p.snd), 'orch' parts an orchestra instrument (p.inst).
   Synth leads, pads and effects (80-103) go to recorded instruments that play the same role. Checked by tools/no-synth-check.mjs. */
export const GMMAP=(()=>{const B=(s,n)=>[s,n],O=n=>['orch',n],m=[];
 const set=(a,b,v)=>{for(let i=a;i<=b;i++)m[i]=v};
 set(0,2,B('ep','Grand piano'));m[3]=B('ep','Upright piano');m[4]=B('ep','Rhodes-style');m[5]=B('ep','Wurlitzer');m[6]=B('ep','Harpsichord');m[7]=B('ep','Clavinet');
 m[8]=B('ep','Glockenspiel');m[9]=B('ep','Glockenspiel');m[10]=B('ep','Glockenspiel');m[11]=B('ep','Vibraphone');m[12]=B('ep','Marimba');m[13]=B('ep','Marimba');m[14]=B('ep','Tubular bells');m[15]=B('ep','Concert harp');
 m[16]=B('ep','Tonewheel organ (jazz)');m[17]=B('ep','Tonewheel organ (soul, percussion)');m[18]=B('ep','Tonewheel organ (rock)');m[19]=B('ep','Church organ (loud)');m[20]=B('ep','Pipe organ');m[21]=B('ep','Tonewheel organ (ballad)');m[22]=B('harp','Harmonica');m[23]=B('ep','Tonewheel organ (ballad)');
 m[24]=B('gtr','Nylon');m[25]=B('gtr','Acoustic steel');m[26]=B('gtr','Jazz');m[27]=B('gtr','Clean electric');m[28]=B('gtr','Muted');m[29]=B('gtr','Overdrive');m[30]=B('gtr','Distortion');m[31]=B('gtr','Clean electric');
 m[32]=B('bass','Upright');m[33]=B('bass','Finger bass (round, soft touch)');m[34]=B('bass','Finger bass (round, soft touch)');m[35]=B('bass','Fretless');m[36]=B('bass','Slap');m[37]=B('bass','Slap');m[38]=B('bass','Finger bass (round, soft touch)');m[39]=B('bass','Finger bass (round, soft touch)'); /* Dary picked this one by ear for songs from files (Dec 27): the Jazz bass was "för klent, spelat utan förstärkare" */
 m[40]=O('Violin');m[41]=O('Violas (section)');m[42]=O('Cellos (section)');m[43]=O('Contrabass (arco)');m[44]=B('ep','String orchestra (tremolo)');m[45]=B('ep','String orchestra (pizzicato)');m[46]=B('ep','Concert harp');m[47]=['timp'];
 set(48,51,O('Violins (section)'));m[52]=B('aahs');m[53]=B('oohs');m[54]=B('oohs');m[55]=O('Violins (section)');
 m[56]=O('Trumpet');m[57]=O('Trombone');m[58]=O('Tuba');m[59]=B('harp','Trumpet (straight mute)');m[60]=O('French horn');m[61]=O('French horn');m[62]=O('French horn');m[63]=O('French horn');
 m[64]=B('harp','Soprano sax');m[65]=B('harp','Tenor sax');m[66]=B('harp','Tenor sax');m[67]=B('harp','Tenor sax (straight)');m[68]=O('Oboe');m[69]=O('Oboe');m[70]=O('Clarinet');m[71]=O('Clarinet');
 m[72]=O('Flute');m[73]=O('Flute');m[74]=B('harp','Recorder');m[75]=O('Flute');m[76]=B('harp','Ocarina');m[77]=O('Flute');m[78]=B('harp','Ocarina');m[79]=B('harp','Ocarina');
 set(80,83,B('harp','Clean lead guitar'));m[84]=B('harp','Distorted lead guitar');m[85]=B('harp','Clean lead guitar');m[86]=B('harp','Clean lead guitar');m[87]=B('harp','Overdriven solo guitar');
 set(88,103,O('Violins (section)'));m[91]=B('oohs');m[94]=B('oohs');
 m[104]=B('harp','Steel guitar');m[105]=B('gtr','Banjo');m[106]=B('gtr','Acoustic steel');m[107]=B('ep','Concert harp');m[108]=B('ep','Marimba');m[109]=B('harp','Highland bagpipe');m[110]=O('Violin');m[111]=O('Oboe');
 m[112]=B('ep','Glockenspiel');set(113,118,B('ep','Marimba'));set(119,127,['off']);
 return m})();
function guessSlot(p){
 if(p.drum)return 'drums';
 const g=GMMAP[p.program|0],n=(p.name||'').toLowerCase();
 if(p.program==null||(p.program===0&&!/piano|key/.test(n))){ /* no program in the file: go by the track name */
  if(/bass|bas\b/.test(n))return 'bass';
  if(/guit|gitarr/.test(n))return 'gtr';
  if(/drum|perc|trumm/.test(n))return 'drums';
  if(/organ|orgel/.test(n)){p.snd='Tonewheel organ (jazz)';return 'ep'}
  if(/piano|key/.test(n))return 'ep'}
 if(!g)return 'harp';
 if(g[0]==='orch'){if(API?.orchList?.().includes(g[1])){p.inst=g[1];return 'orch'}return 'harp'}
 if(g[1])p.snd=g[1]; /* this part's own recorded instrument */
 return g[0];
}

// Key finding (Krumhansl-Schmuckler) so choir harmonies stay in the song's scale
const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function findKey(parts){
 const h=Array(12).fill(0);parts.forEach(p=>{if(!p.drum)p.notes.forEach(n=>h[n.m%12]+=n.d)});
 let best={r:-2};
 for(let k=0;k<12;k++)for(const [prof,minor] of [[MAJ,false],[MIN,true]]){
  const x=h.map((_,i)=>h[(i+k)%12]),mx=x.reduce((a,b)=>a+b)/12,my=prof.reduce((a,b)=>a+b)/12;
  let num=0,dx=0,dy=0;for(let i=0;i<12;i++){num+=(x[i]-mx)*(prof[i]-my);dx+=(x[i]-mx)**2;dy+=(prof[i]-my)**2}
  const r=num/Math.sqrt(dx*dy||1);if(r>best.r)best={r,k,minor}}
 return best;
}
const NAMES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
// move a note a number of scale steps (negative = down) inside the key
function stepIn(m,steps,key){
 const sc=(key.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(i=>(i+key.k)%12);
 let n=m;while(!sc.includes(((n%12)+12)%12))n--; // snap to the scale first
 let left=Math.abs(steps);const dir=Math.sign(steps);
 while(left>0){n+=dir;if(sc.includes(((n%12)+12)%12))left--}
 return n;
}
// harmony voices under a melody: 3rd below, 5th below (or 6th), bass an octave down
function harmonize(notes,mode,key){
 if(mode==='0')return notes;
 const out=[];notes.forEach(n=>{out.push(n);
  const add=m=>out.push({...n,m,v:n.v*.8});
  add(stepIn(n.m,-2,key));
  if(+mode>=3)add(stepIn(n.m,-4,key));
  if(+mode>=4)add(stepIn(n.m,-7,key)-0);
 });
 return out.sort((a,b)=>a.t-b.t);
}

// a song (or some of its parts) as a Standard MIDI File: one track per part, drums on channel 10, the part's GM instrument, the song's tempo and meter
export function songMidi(song,parts=song.parts){
 const m=new Midi(),bpm=song.bpm||120,q=song.qpb||4,tune=+song.tune||0;m.name=song.name||'';m.header.setTempo(bpm);
 const B=song.beats;let off=0;if(B?.length>4){ /* a song read from a recording: the file's bar lines follow the players, so the notes land on the grid in any music program. What comes before the song's bar 1 gets whole lead-in bars */
  const P=60/bpm,lead=B[0]<.06?0:4*Math.ceil(B[0]/P/4),tp=lead?[[0,bpm]]:[];off=lead*P-B[0];
  for(let i=0,at=B[0],v=0;i<B.length-1;i++){const ok=x=>x&&Math.abs(at+60/x-B[i+1])<.001,w=ok(v)?v:ok(bpm)?bpm:60/(B[i+1]-at);if(w!==v)tp.push([lead+i,v=w]);at+=60/v} /* a new tempo only where the beat moves by more than a thousandth of a second */
  m.header.tempos=tp.map(([b,v])=>({ticks:Math.round(b*m.header.ppq),bpm:Math.max(20,Math.min(400,v))}))}
 const lead0=B?.length>4&&B[0]>=.06?4*Math.ceil(B[0]*bpm/60/4):0,sig=q=>Number.isInteger(q)?[q,4]:[Math.round(q*2),8]; /* also where the meter changes along the way */
 for(const [b,x] of song.meters?.length?song.meters:[[0,q]])m.header.timeSignatures.push({ticks:b>0?Math.round((b+lead0)*m.header.ppq):0,timeSignature:sig(x)});m.header.update();
 let ch=0;for(const p of parts){const t=m.addTrack();t.name=p.name||'Part';
  if(p.drum||p.slot==='drums'){t.channel=9}else{t.channel=ch;ch=(ch+1)%16;if(ch===9)ch=10;t.instrument.number=Math.max(0,Math.min(127,p.program|0));
   if(tune)t.addPitchBend({time:0,value:Math.round(tune/200*8192)})} /* the song's tuning, in cents: a pitch wheel goes two semitones each way */
  let cl=-1;for(const [x,v] of p.cc?.ex||[]){const c=Math.round(v*127);if(c!==cl)t.addCC({number:11,time:Math.max(0,x+off),value:(cl=c)/127})}
  let bent=0;if(p.notes.some(n=>n.c))for(const n of p.notes)if((n.c||0)!==bent){bent=n.c||0;t.addPitchBend({time:Math.max(0,n.t+off-.002),value:Math.round((bent+tune)/200*8192)})} /* quarter tones: the wheel moves just before the note */
  for(const n of p.notes)if(n.m>=0&&n.m<=127&&n.t>=0)t.addNote({midi:n.m,time:Math.max(0,n.t+off),duration:Math.max(.02,n.d||.1),velocity:Math.max(.05,Math.min(1,n.v??.8))})}
 /* what only this app understands, as one text event: which of its recorded instruments play the parts, their levels, the kit, and where the vocals start. Other music programs skip it */
 const pk={v:1,tune,key:song.key0||(song.well?{key:song.well.key,minor:!!song.well.minor}:null),mix:API?.songMix?.(parts.map(CHN)),vox:song.voxAt!=null?+(song.voxAt+off).toFixed(4):undefined,voxVol:song.voxVol,bandTone:song.bandTone||undefined,parts:parts.map(p=>{const o={slot:p.slot,vol:p.vol??100};for(const k of ['snd','inst','band','own','early','noHarm','timbre','tone','srcKey'])if(p[k]!=null)o[k]=p[k];if(/^Mine: /.test(o.snd||''))delete o.snd;
  if(p.band){const u=chordsOf(p.notes).flatMap((c,i)=>c[0].up?[i]:[]);if(u.length)o.up=u}return o})};
 m.header.meta.push({ticks:0,type:'text',text:'Pulse 16 '+JSON.stringify(pk).replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))});
 return m.toArray();
}
/* a part played the way the band plays it (p.band): the notes that start together are one chord */
export const chordsOf=ns=>{const o=[];for(const n of ns){const c=o.at(-1);if(c&&n.t-c[0].t<.003)c.push(n);else o.push([n])}return o};
const CHN=p=>p._x||(p.slot==='choir'?'vox':p.slot); /* the mixer channel a song part plays on: its band member's, or one of its own (own) */
/* the playing gestures of a MIDI track, kept for the keyboard-synth parts (Dary Dec 20: "viktigt att syntharna tolkar midifilerna på rätt sätt"):
   sustain pedal (CC64), pitch bend (in semitones), mod wheel (CC1), volume x expression (CC7 x CC11). Thinned to real changes */
/* how many semitones the file's pitch wheel goes each way: 2, unless the track says otherwise (registered parameter 0, value in CC6) */
const bendR=(C,time)=>{const at=k=>(C[k]||[]).filter(e=>e.time<=time+.001).at(-1),n=at(6);return n&&at(101)?.value===0&&at(100)?.value===0?Math.max(1,Math.min(24,Math.round(n.value*127))):2};
function ccOf(t){try{return ccOf1(t)}catch(e){console.warn('MIDI controllers',e);return {}}} /* never let a controller fault stop a file from opening */
function ccOf1(t){const thin=(ev,f,eps)=>{const o=[];let last=null;for(const e of ev||[]){const v=+f(e).toFixed(3);if(last!=null&&Math.abs(v-last)<eps)continue;o.push([+e.time.toFixed(3),v]);last=v}return o.slice(0,6000)};
 const C=t.controlChanges||{},o={};const ped=thin(C[64],e=>e.value>=.5?1:0,.5),pb=thin(t.pitchBends,e=>e.value*bendR(C,e.time),.02),mw=thin(C[1],e=>e.value,.02);
 const v7=C[7]||[],v11=C[11]||[];let ex=[];if(v7.length||v11.length){const all=[...v7.map(e=>({time:e.time,value:e.value,k:7})),...v11.map(e=>({time:e.time,value:e.value,k:11}))].sort((a,b)=>a.time-b.time);let a=1,b=1;ex=thin(all.map(e=>{if(e.k===7)a=e.value;else b=e.value;return {time:e.time,value:a*b}}),e=>e.value,.02)}
 if(ped.some(x=>x[1]))o.ped=ped;if(pb.some(x=>x[1]))o.pb=pb;if(mw.some(x=>x[1]))o.mw=mw;if(ex.some(x=>x[1]<.98))o.ex=ex;return Object.keys(o).length?{cc:o}:{}}
const PV=new WeakMap(),polyOf=p=>{if(PV.has(p.notes))return PV.get(p.notes);const ev=[];for(const n of p.notes){const end=p.cc?.ped?Math.max(n.t+n.d,pedUp(p.cc.ped,n.t+n.d)):n.t+n.d;ev.push([n.t,1],[end+.15,-1])} /* most notes ringing at once (incl. pedal and a short release) */
 ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let c=0,m=1;for(const [,x] of ev){c+=x;if(c>m)m=c}m=Math.min(8,m+1);PV.set(p.notes,m);return m};
const ccAt=(a,t,def)=>{if(!a?.length)return def;let lo=0,hi=a.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(a[m][0]<=t){r=m;lo=m+1}else hi=m-1}return r<0?def:a[r][1]};
const pedUp=(a,t)=>{if(!a||!ccAt(a,t,0))return t;for(const [x,v] of a)if(x>t&&!v)return x;return t}; /* note held by the sustain pedal: ends when the pedal comes up */
/* pedal, volume curve and pitch bend for the recorded instruments (Dary, Dec 27). A part played the band's way (p.band) has its own volume curve, the synths and rebuilt sounds their own handling */
const gest=p=>!!p.cc&&!p.band&&!SYNS.has(p.slot)&&!['drums','timp','rebuilt','film','off'].includes(p.slot);
const RING=/^(ep|gtrb?|choir|aahs|oohs|solo)$/;
/* how long note k sounds with the pedal down: until it comes up, or until the same key is struck again. An instrument that plays one note at a time (bass, lead, winds, bow) holds it to its next note. At most 10 s: some files never lift the pedal */
export function pedalled(ns,k,ped,slot){const n=ns[k],end=n.t+n.d,up=ccAt(ped,end,0)?Math.min(ped.find(([x,v])=>x>end&&!v)?.[0]??Infinity,n.t+10):0;if(up<=end)return n.d;const poly=RING.test(slot);
 for(let j=k+1;j<ns.length&&ns[j].t<up;j++)if(ns[j].t>n.t+.03&&(poly?ns[j].m===n.m:(ns[j].vk||0)===(n.vk||0)))return Math.max(n.d,ns[j].t-n.t);return up-n.t}
/* the file's volume curve as a gain, 1 at the part's loudest place: how loud the part is as a whole stays with the app's own balance and the fader. The MIDI standard's curve (half the value = 12 dB down) */
export function swell(ex,t){let top=0;for(const e of ex)top=Math.max(top,e[1]);return top?(ccAt(ex,t,ex[0][1])/top)**2:1}
function fromMidi(buf){
 const m=new Midi(buf);
 const parts=m.tracks.filter(t=>t.notes.length).map(t=>({
  name:t.name||t.instrument?.name||'Track',program:t.instrument?.number||0,drum:t.channel===9||t.instrument?.percussion,
  notes:t.notes.map(n=>({t:n.time,d:Math.max(.05,n.duration),m:n.midi,v:n.velocity})),...ccOf(t)}));
 const H=m.header,qb=x=>x&&x[0]&&x[1]?x[0]*4/x[1]:4,ts=H.timeSignatures||[],o={name:m.name||'',qpb:qb(ts[0]?.timeSignature),bpm:Math.round((H.tempos[0]?.bpm||120)*100)/100,parts};
 const end=Math.max(0,...parts.map(p=>{const n=p.notes.at(-1);return n?n.t+n.d:0}));
 if(new Set(H.tempos.map(x=>x.bpm.toFixed(2))).size>1){o.beats=[];for(let i=0;i<20000;i++){const t=H.ticksToSeconds(i*H.ppq);o.beats.push(+t.toFixed(4));if(t>end+2)break}} /* the time of every beat, when the tempo changes along the way */
 if(new Set(ts.map(x=>qb(x.timeSignature))).size>1)o.meters=ts.map(x=>[x.ticks/H.ppq,qb(x.timeSignature)]); /* [beat, quarters per bar] where the meter changes */
 const tx=H.meta.find(x=>x.type==='text'&&/^Pulse 16 \{/.test(x.text));if(tx)try{const d=JSON.parse(tx.text.slice(9));if(d.v===1&&d.parts?.length===parts.length){ /* written by this app: the same instruments, levels, tuning and kit come back */
  if(+d.tune)o.tune=Math.max(-50,Math.min(50,+d.tune));if(d.key)o.key0=d.key;if(d.vox!=null)o.voxAt=+d.vox;if(d.voxVol!=null)o.voxVol=+d.voxVol;if(d.mix)o.mix=d.mix;if(d.bandTone)o.bandTone=true;
  parts.forEach((p,i)=>{const q=d.parts[i];if(typeof q?.slot!=='string'||!(SLOTS.some(x=>x[0]===q.slot)||SYNS.has(q.slot)||q.slot==='orch'||q.slot==='timp'||q.slot==='film'&&FILM[q.inst]||q.slot==='rebuilt'&&q.timbre?.keys?.length))return;const {up,...z}=q;Object.assign(p,z);if(p.band)delete p.cc?.pb;
   if(up?.length){p.notes.sort((a,b)=>a.t-b.t);const c=chordsOf(p.notes);up.forEach(k=>c[k]?.forEach(n=>{n.up=true}))}})}}catch(e){console.warn('Pulse 16 text in the MIDI file',e)}
 return o;
}

const qpbOf=doc=>{const tm=doc.querySelector('time'),b=+(tm?.querySelector('beats')?.textContent||0),t=+(tm?.querySelector('beat-type')?.textContent||0);return b&&t?b*4/t:4};
// MusicXML chord symbol kinds -> the band's chord shapes (Q in main.js)
const HKIND={major:'maj',minor:'min',dominant:'7','major-seventh':'maj7','minor-seventh':'min7',diminished:'dim','diminished-seventh':'dim7',augmented:'aug','half-diminished':'m7b5','major-sixth':'6','minor-sixth':'min6','dominant-ninth':'9','major-ninth':'maj9','minor-ninth':'min9','suspended-fourth':'sus4','suspended-second':'sus2','dominant-11th':'7','dominant-13th':'7','minor-11th':'min7','minor-13th':'min7','major-minor':'min',power:'maj','augmented-seventh':'7'};
// Minimal MusicXML reader: parts, pitches, durations, chords, rests, backup/forward, tempo, ties.
function fromXml(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror')||!doc.querySelector('part'))throw new Error('not musicxml');
 const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 let bpm=+(doc.querySelector('sound[tempo]')?.getAttribute('tempo')||doc.querySelector('per-minute')?.textContent||100);
 const spq=60/bpm;const names={};
 doc.querySelectorAll('score-part').forEach(sp=>{names[sp.id]={name:sp.querySelector('part-name')?.textContent||sp.id,
  program:+(sp.querySelector('midi-program')?.textContent||1)-1,drum:+(sp.querySelector('midi-channel')?.textContent||0)===10}});
 const parts=[],harm=[];let pickQ=null;
 doc.querySelectorAll('part').forEach(part=>{
  const info=names[part.id]||{name:part.id,program:0};let div=1,pos=0,last=0;const notes=[];const open={};const hm=[];
  part.querySelectorAll('measure').forEach((meas,mi)=>{const m0=pos;
   for(const el of meas.children){
    if(el.tagName==='attributes'){const d=el.querySelector('divisions');if(d)div=+d.textContent}
    else if(el.tagName==='backup')pos-=+el.querySelector('duration').textContent/div;
    else if(el.tagName==='forward')pos+=+el.querySelector('duration').textContent/div;
    else if(el.tagName==='note'){
     const dur=+(el.querySelector('duration')?.textContent||0)/div,chord=el.querySelector('chord'),start=chord?last:pos;
     if(el.querySelector('grace')){continue}
     const p=el.querySelector('pitch'),u=el.querySelector('unpitched');
     if(p||u){
      const st=(p||u).querySelector(p?'step':'display-step').textContent,oc=+(p||u).querySelector(p?'octave':'display-octave').textContent,al=+(p?.querySelector('alter')?.textContent||0);
      const m=12*(oc+1)+STEP[st]+al,ties=[...el.querySelectorAll('tie')].map(x=>x.getAttribute('type'));
      if(ties.includes('stop')&&open[m]){open[m].d+=dur*spq;if(!ties.includes('start'))delete open[m]}
      else{const n={t:start*spq,d:dur*spq,m,v:.75};notes.push(n);if(ties.includes('start'))open[m]=n}
     }
     if(!chord){last=pos;pos+=dur}
    }
    else if(el.tagName==='harmony'){const st=el.querySelector('root-step')?.textContent?.trim();if(STEP[st]!=null){const k=el.querySelector('kind'),off=+(el.querySelector('offset')?.textContent||0)/div;
     hm.push({b:pos+off,root:(STEP[st]+ +(el.querySelector('root-alter')?.textContent||0)+12)%12,q:HKIND[k?.textContent?.trim()]||(/^m(?!aj)|min/.test(k?.getAttribute('text')||'')?'min':'maj')})}} /* chord symbols of a lead sheet */
    else if(el.tagName==='direction'){const s=el.querySelector('sound[tempo]');if(s&&!notes.length)bpm=+s.getAttribute('tempo')}
   }
   if(mi===0&&!parts.length&&pickQ==null){const full=qpbOf(doc),got=pos-m0;pickQ=meas.getAttribute('implicit')==='yes'||got>0&&got<full-.01?got:0} /* an upbeat (pickup) bar */
  });
  if(hm.length&&!harm.length)harm.push(...hm);
  if(notes.length)parts.push({...info,drum:info.drum||!!part.querySelector('unpitched'),notes});
 });
  return {qpb:qpbOf(doc),pickup:pickQ||0,harm:harm.length?harm:null,name:doc.querySelector('work-title')?.textContent||doc.querySelector('movement-title')?.textContent||'',bpm:Math.round(bpm),parts};
}

// Pick the reader from the file's bytes (falls back to the name), so a wrong file ending still works.
async function readSong(f){
 const buf=await f.arrayBuffer(),kind=sniff(buf,f.name);
 if(kind==='midi'){const b=midiBytes(buf);if(!b)throw new Error('not midi');return fromMidi(b)}
 if(kind==='alphatab')return fromAlphaTab(buf);
 if(kind==='zip'){const z=await fromZip(buf);return z.kind==='mscx'?fromMscx(z.text):fromXml(z.text)}
 const text=await f.text();
 if(kind==='abc'||/^\s*(%abc|X:\s*\d)/m.test(text.slice(0,2000))&&!/^\s*</.test(text)){const s=fromMidi(await abcToMidi(text));s.abc=true;s.parts.forEach((p,i)=>{if(!p.drum)p.name=i?'Voice '+(i+1):'Melody'});
  const t=/^T:\s*(.+)$/m.exec(text);if(t&&!s.name)s.name=t[1].trim();return s}
 if(/<museScore[\s>]/.test(text.slice(0,3000)))return fromMscx(text);
 return fromXml(text);
}

let API=null;
export function initSong(api){API=api;
 const $=id=>document.getElementById(id);
 let loadId=0,song=null,playing=false,HOLD=null,timer=null,t0=0,pos=0,idx=[],len=0,rate=1,key={k:0,minor:false};const vox={};let voxBus=null;
 const ui=$('songUi');if(!ui)return;
 const msg=t=>{$('songMsg').textContent=t;window.__timeline?.say?.(t);if(WORK.on)work(t);WZ?.say?.(t)};var WZ=null; /* WZ: the WAV guide below shows the same progress */
 /* a clear "work in progress" box right under the buttons while a file is turned into notes or the synths listen (Dary, Dec 20: "visa gärna att arbete pågår") */
 var WORK={on:0,t0:0,iv:0};
 /* songs already separated in Record audio: notes are made from their saved tracks, so nothing is split again (Dary, Dec 20) */
 var REC_ROW=`<label class="ctl inl sp-rec" hidden><span>Already separated in Record audio</span><select id="songFromRec" title="A song you have already split into tracks in Record audio: its saved tracks are turned into notes here, without splitting it again. Notes already made are reused too"><option value="">Pick a song…</option></select></label>`;
 async function fillRec(){const sel=$('songFromRec');if(!sel)return;let L=[];try{L=(await window.__stemSrc?.list?.())||[]}catch(e){}
  sel.innerHTML='<option value="">Pick a song…</option>'+L.map(x=>`<option value="${esc(x.id)}">${esc(x.name||('Song '+x.id))}</option>`).join('');sel.closest('.sp-rec').hidden=!L.length}
 async function fromRec(id){api.init();msg('Opening the separated song…');let d=null;try{d=await window.__stemSrc?.data?.(id)}catch(e){console.warn(e)}
  if(!d){msg('That song has no saved tracks any more. Separate it again in Record audio, or open the file.');return}
  load({name:(d.name||'Song').replace(/\.[^.]+$/,'')+'.wav'},{stems:d.stems,mix:d.mix,key:'rec:'+id+':'+(d.key||d.name||'')})}
 function work(t){const b=$('songWork');if(!b)return;if(t===false){WORK.on=0;clearInterval(WORK.iv);b.hidden=true;return}
  if(!WORK.on){WORK.on=1;WORK.t0=performance.now();b.hidden=false;clearInterval(WORK.iv);WORK.iv=setInterval(()=>{const s=Math.round((performance.now()-WORK.t0)/1000);$('songWorkS').textContent=`working ${s} s`},1000);$('songWorkS').textContent='working 0 s'}
  if(t){const m=/(\d{1,3})\s?%/.exec(t);$('songWorkT').textContent=t.replace(/\s*\(?\d{1,3}\s?%\)?/,'').replace(/:\s*$/,'')||'Working…';$('songWorkP').textContent=m?m[1]+' %':'';b.classList.toggle('ind',!m);$('songWorkB').style.width=m?Math.min(100,+m[1])+'%':''}}

 /* ---- Keep the original vocals (Dary, Dec 20): a sound file split into stems keeps its own singing, which plays in time
    over the band playing the notes that were heard. The melody heard in the vocals goes Off while it plays, and comes back when unticked. ---- */
 const VOC={buf:null,audio:false,src:null,gain:null,prev:null,at:0,file:null}; /* at: the song time where the sound file starts; file: vocals added by hand, {name,type,data (base64)}, saved with the song */
 const vocDest=()=>VOC.file?api.cleanOut():api.out(); /* your own vocal file plays as it is, past the band's tape, compressor and limiter */
 const VID='song:Original vocals'; /* the vocals' channel in the mixer */
 const vocOn=()=>!!(VOC.buf&&$('songVox')?.checked);
 let vgate=null;const vocIn=to=>{const ac=api.ctx();if(!vgate)vgate={g:ac.createGain(),to:null};if(vgate.to!==to){vgate.g.disconnect();vgate.g.connect(vgate.to=to)}return vgate.g}; /* the vocals' blocks on the Timeline open and close this gate */
 function vocGain(){if(!VOC.gain){api.init();const ac=api.ctx();VOC.gain=ac.createGain();VOC.gain.connect(vocDest())}VOC.gain.gain.value=(+($('songVoxVol')?.value??100)/100)**1.6*(VOC.norm||1);return VOC.gain}
 /* At 100 % the sound file plays untouched. At another tempo it goes through Signalsmith Stretch (src/vendor), which follows the tempo and keeps the pitch (Dary, Dec 26).
    One stretcher per sound file, made the first time it is needed; 80 ms blocks keep consonants clearer than the standard 120 */
 let vst=null; /* {buf, node, ready} */
 /* the vocals' speed: the song's, times their own tempo from the mixer. Their start: Vocals start, plus how far the mixer moved them. And their pitch, set by hand in the mixer (Vocal effects > Pitch). With neither changed the file plays untouched */
 const vocRate=()=>rate*tmRaw(VID).f,vocAt=()=>VOC.at+tmRaw(VID).d;let vtune={st:0,keep:true};const vocPlain=()=>Math.abs(vocRate()-1)<=1e-4&&!vtune.st;
 const vocPos=sec=>(sec-vocAt())*vocRate()/rate; /* place in the vocal file at song time sec */
 /* keeping the voice's character takes some level (measured on Dary's vocals: 1.8 dB at +2, 3.7 at +5, 1.4 at -2, 1.9 at -5): given back, so the vocals stay as loud */
 const vocLift=()=>{const a=Math.abs(vtune.st);return vtune.keep?10**(Math.min(1,a)*Math.min(5.5,vtune.st>0?.4+.68*a:1.1+.17*a)/20):1};
 const vocHow=()=>({rate:vocRate(),semitones:vtune.st,formantCompensation:!!vtune.st&&vtune.keep});
 function vocStretch(){const buf=VOC.buf;if(!buf)return null;if(vst?.buf===buf)return vst;const my=vst={buf,node:null,failed:false};
  my.p=(async()=>{try{const S=(await import('./vendor/signalsmith-stretch.mjs')).default,n=await S(api.ctx(),{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]}),hub=api.ctx().createGain();n.connect(hub);my.hub=hub;await n.configure({blockMs:80,intervalMs:20});
    if(vst!==my)return;const x=[0,Math.min(1,buf.numberOfChannels-1)].map(c=>buf.getChannelData(c).slice());await n.addBuffers(x,x.map(d=>d.buffer)); /* in one piece: it cannot read across two */
    if(vst!==my)return;my.node=n;if(playing&&vocOn()&&!vocPlain())vocStart(nowT()+.12*rate,api.ctx().currentTime+.12)}
   catch(e){console.warn('Vocals tempo and pitch',e);my.failed=true;if(vst===my&&playing&&vocOn()){vocStart(nowT()+.12*rate,api.ctx().currentTime+.12);msg(vtune.st?'This browser could not change the pitch of the vocals.':'The vocals follow the tempo, but this browser could not keep their pitch.')}}})();return my}
 const vocEnd=(s,at)=>{try{s.end(at)}catch(e){}};
 function vocStop(at){const s=VOC.src;VOC.src=null;if(s)vocEnd(s,at)}
 /* the vocals from song time sec, heard at the audio clock's w. With w given they take over from what plays now, with a short crossfade */
 function vocStart(sec,w){const go=w!=null;vocStop(go?w:undefined);const at=vocPos(sec);if(!playing||HOLD||!vocOn()||at>=VOC.buf.duration)return;
  const ac=api.ctx(),same=vocPlain(),st=same?null:vocStretch();if(st&&!st.node&&!st.failed)return; /* it starts itself when it is ready, a moment later */
  const g=ac.createGain(),W=(go?w:t0+sec/rate)+Math.max(0,-at)/vocRate();g.connect(vocIn(toneOn()&&!VOC.file?TONE.plain(vocGain()):vocGain()));const from=go?w-.006:st?.node?W:0;if(from){const a=Math.max(ac.currentTime,from);g.gain.setValueAtTime(0,ac.currentTime);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(1,a+(go?.012:.004))}
  const off=t=>{const x=ac.currentTime;if(t>x){g.gain.setValueAtTime(1,Math.max(x,t-.006));g.gain.linearRampToValueAtTime(0,Math.max(x,t-.006)+.012)}else{g.gain.cancelScheduledValues(x);g.gain.value=0}};
  if(st?.node){const n=st.node,hub=st.hub;hub.gain.setTargetAtTime(vocLift(),ac.currentTime,.03);hub.connect(g);if(!go)n.configure({}); /* empties it: nothing is left from where it played before */n.schedule({active:true,input:Math.max(0,at),output:W,...vocHow()});
   VOC.src={stretch:true,move:()=>{const t=Math.max(ac.currentTime+.09,W);hub.gain.setTargetAtTime(vocLift(),t,.03);n.schedule({active:true,input:Math.max(0,vocPos((t-t0)*rate)),output:t,...vocHow()})}, /* from the song's new clock, and soon: while the tempo is dragged the next change must not push this one away */
    end:t=>{off(t||0);setTimeout(()=>{try{hub.disconnect(g)}catch(e){}g.disconnect();if(!VOC.src?.stretch)n.schedule({active:false})},t?Math.max(0,(t-ac.currentTime)*1000)+40:0)}};return}
  const s=ac.createBufferSource();s.buffer=VOC.buf;s.playbackRate.value=vocRate();s.connect(g);const late=Math.max(0,ac.currentTime-W);s.start(W+late,Math.max(0,at)+late*vocRate());
  VOC.src={end:t=>{off(t||0);try{s.stop(t?t+.01:0)}catch(e){}setTimeout(()=>{s.disconnect();g.disconnect()},t?Math.max(0,(t-ac.currentTime)*1000)+40:0)}}}
 /* tempo or pitch changed: the vocals go on from song time p at the audio clock's T */
 function vocGoOn(p,T){const s=VOC.src;if(s?.stretch&&!vocPlain()&&p>vocAt())s.move();else if(VOC.buf&&vocOn()&&p>=0){if(!vocPlain()&&!vst?.node&&!vst?.failed)vocStretch(); /* takes over in a moment, when it is ready */else vocStart(p,T)}}
 /* the pitch in the mixer changed (or an undo, another song, a reset) */
 function vocTune(){const n=api.vxPitch?.(VID)||{st:0,keep:true};if(n.st===vtune.st&&n.keep===vtune.keep)return;vtune=n;if(playing){const T=api.ctx().currentTime+.12;vocGoOn((T-t0)*rate,T)}else if(VOC.buf&&!vocPlain())vocStretch()}
 /* the vocals' own tempo or place changed in the mixer (or by Ctrl+Z, Reset, a saved song). While a slider is dragged they wait a moment, so the words are not chopped up */
 let vocSig='',vocDue=0;const vocNow=()=>{const x=tmRaw(VID);return x.f+'|'+x.d};
 function vocTimes(){const k=vocNow(),t=performance.now();if(k===vocSig){vocDue=0;return}if(vocDue?.k!==k){vocDue={k,t};return}if(t-vocDue.t<120)return;vocSig=k;vocDue=0;window.__songVox.field();endCalc();if(playing&&VOC.buf){const T=api.ctx().currentTime+.12;vocGoOn((T-t0)*rate,T)}}
 /* the song's tempo, 1 = as written. While it plays nothing stops: what is already on its way (a quarter of a second) is played, and the rest goes on at the new tempo */
 function setRate(r){r=Math.max(.5,Math.min(1.5,+r||1));$('songRate').value=Math.round(r*100);$('songRateL').textContent=Math.round(r*1000)/10+'%';if(Math.abs(r-rate)<1e-6)return;
  if(playing){const T=api.ctx().currentTime+.25+(api.ahead?.extra()||0),p=(T-t0)*rate;rate=r;t0=T-p/r;const s=VOC.src;vocGoOn(p,T);BED.goOn(p,T)}
  else{rate=r;if(VOC.buf&&!vocPlain())vocStretch()}
  topTempo()}
 window.__songRate=()=>rate;window.__songTopMine=()=>topMine();
 /* a song with your own vocals is what Play plays: then Tempo in the top panel is that song's tempo, in both directions */
 let TTB=false;const topMine=()=>!!(song&&(VOC.file||BED.has())&&!BK.on&&window.__p16last==='song');
 function topTempo(){const e=$('bpm');if(TTB||!e||!topMine())return;const v=Math.round((song.bpm||120)*rate);if(v<+e.min||v>+e.max||Math.round(+e.value)===v)return;TTB=true;try{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}finally{TTB=false}}
 $('bpm')?.addEventListener('input',e=>{if(TTB||!topMine())return;const b=song.bpm||120,v=+e.target.value;TTB=true;try{setRate(Math.round(b)===v?1:v/b)}finally{TTB=false}});
 window.__songTempo=v=>{const b=song?.bpm||120;setRate(Math.round(b)===Math.round(v)?1:v/b)}; /* the mixer's Song tempo, in BPM */
 function vocMelody(on){const p=song?.parts.find(x=>x.fromVox);if(!p)return;const i=song.parts.indexOf(p);
  if(on){if(p.slot!=='off'){VOC.prev=p.slot;p.slot='off'}}else if(p.slot==='off'&&VOC.prev){p.slot=VOC.prev;VOC.prev=null}else return;
  const sel=$('songParts').querySelector(`[data-sp="${i}"]`);if(sel)sel.value=p.slot;soundSel(i);if(playing){api.useSlots?.(song.parts.map(CHN));applyVol(i)}resing()}
 function vocUi(){window.__timeline?.song?.();const row=$('songVoxRow');if(!row)return;row.hidden=!song;const has=!!VOC.buf,c=$('songVox');c.disabled=!has;c.closest('label').hidden=$('songVoxVol').closest('label').hidden=!has&&!VOC.audio;
  $('songVoxAdd').textContent=VOC.file?'Change vocals file…':'Add vocals…';$('songVoxDel').hidden=!VOC.file;$('songVoxFx').hidden=!has;$('songVoxAtL').hidden=!VOC.file;$('songVoxAt').value=Math.round(-vocAt()*1000);
  $('songVoxVol').disabled=!has;$('songVoxInfo').textContent=VOC.file?`${VOC.file.name} · ${fmt(VOC.buf.duration)} · kept as it is, saved with the song`:has?`${fmt(VOC.buf.duration)} of singing from the file`:VOC.audio?'No vocals: the song was not split (start Pulse 16 with the stem helper, then load the file again)':'A sound file with singing that plays along with the song'}
 function vocNew(buf,audio,o){vocStop();{const v=vst;vst=null;if(v?.node){v.node.dropBuffers();v.node.disconnect();v.hub.disconnect()}}if(VOC.gain){try{VOC.gain.disconnect()}catch(e){}VOC.gain=null}VOC.buf=buf||null;VOC.audio=!!audio;VOC.prev=null;VOC.file=buf&&o?.file||null;VOC.norm=!buf?1:VOC.file?VOC.file.norm||1:Math.max(1,bufGain(buf,-20)); /* a quiet recording is lifted to the band's normal level (src/level.js) */VOC.at=buf&&+o?.at||0;if(VOC.buf){const c=$('songVox');if(c)c.checked=VOC.file?o.on!==false:localStorage.getItem('pulse16keepvox')!=='0';if(o?.vol!=null){$('songVoxVol').value=o.vol;$('songVoxVolL').textContent=o.vol+'%'}vtune=api.vxPitch?.(VID)||vtune;if(!vocPlain())vocStretch()}vocUi()}
 /* the recording's own tracks in the song (src/bed.js): synths, strings, a lead guitar... as they sound in the recording, each with its own volume */
 const BED=createBed({ctx:()=>{api.init();return api.ctx()},out:()=>api.cleanOut(),clock:()=>({playing:playing&&!HOLD,t0,rate})}),BID=k=>'song:Original '+k;
 async function bedSet(L){const mine=song;if(!L?.length){BED.clear();bedUi();return}try{const ok=await BED.set(L);if(!ok||song!==mine)return;bedUi();mixStrips();if(playing){const w=api.ctx().currentTime+.12;BED.start((w-t0)*rate,w)}}catch(e){console.warn('Original tracks',e);msg('The recording\'s own tracks could not be opened.')}}
 function bedUi(){window.__timeline?.song?.();let el=$('songBed');if(!el){el=document.createElement('div');el.id='songBed';el.className='bar svox';el.title='Tracks from the recording itself, split out of it. They play next to the band and are saved in the song file';$('songVoxRow').after(el);
   el.addEventListener('input',e=>{const k=e.target.dataset.bv;if(k==null)return;BED.vol(k,+e.target.value);el.querySelector(`[data-bl="${k}"]`).textContent=e.target.value+'%'});el.addEventListener('change',e=>{const k=e.target.dataset.bo;if(k!=null)BED.on(k,e.target.checked)})}
  const T=song?BED.tracks():[];el.hidden=!T.length;el.innerHTML=T.length?'<b>From the recording</b>'+T.map(t=>`<label class="chk"><input type="checkbox" data-bo="${esc(t.k)}"${t.on===false?'':' checked'}> ${esc(t.name)}</label><label class="ctl inl"><b data-bl="${esc(t.k)}">${t.vol}%</b><input type="range" id="songBedV-${esc(t.k)}" data-bv="${esc(t.k)}" min="0" max="250" value="${t.vol}" aria-label="${esc(t.name)} volume"></label>`).join(''):''}
 /* a vocal file added to a loaded song: kept byte for byte and saved in the song file */
 const b64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(f)});
 async function vocFile(f,o={}){const my=loadId,mine=song;if(!song)return;msg(`Opening ${f.name}…`);
  try{api.init();const data=o.data||await b64(f),buf=await api.ctx().decodeAudioData(await f.arrayBuffer());if(my!==loadId||song!==mine)return;
   const was=playing;if(o.gain)o.vol=Math.round(Math.max(10,Math.min(200,100*(o.gain/bufGain(buf))**(1/1.6)))); /* as loud beside the rest as in the recording it was split from */
   vocNew(buf,false,{...o,at:o.at??song.voxAt??0,vol:o.vol??song.voxVol,file:{name:f.name,type:f.type,data,norm:o.data&&o.norm!==true?o.norm||1:bufGain(buf)}});song.voxAt=VOC.at;window.__p16last='song';topTempo();mixStrips();if(!o.data)ARU.sung();msg(o.data?'':`${f.name} plays along with the song. If it starts too early or too late, change Vocals start.`);if(was)vocStart(Math.max(0,(api.ctx().currentTime-t0)*rate))}
  catch(e){console.warn('Vocals',e);if(my===loadId)msg('That vocal file could not be opened. Try WAV, FLAC or MP3.')}}
 const vocSaved=()=>VOC.file?{...VOC.file,at:VOC.at,vol:+$('songVoxVol').value,on:$('songVox').checked,...(BED.has()?{bed:BED.saved()}:{})}:BED.has()?{bed:BED.saved()}:null;
 async function vocBack(v){if(v?.bed)await bedSet(v.bed);if(!v?.data)return;try{const a=atob(v.data),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);await vocFile(new File([u],v.name||'Vocals',{type:v.type||''}),v)}catch(e){console.warn('Vocals',e);msg('The vocals in this song file could not be opened.')}}
 /* p.base: how a part was when the song was loaded (an added part: when it was first made), for Reset in its notes window (Dary, Dec 26: "gör en reset till denna"). The file's own notes are p.orig */
 const KEEP=['slot','snd','inst','timbre','vol','program','sampled','patch','patchKind','patchDist','patchName'];
 const snapOf=p=>{const o={};for(const k of KEEP){const v=k==='vol'?p.vol??100:p[k];if(v!=null)o[k]=v}return o};
 /* an instrument removed in All instruments: the nearest recorded one, with a notice. Undo there gives the part its own back */
 const sndOk=p=>{if(!p.snd||p.slot==='off')return;if(p.sndWas){if(p.snd!==p.sndAlt){delete p.sndWas;delete p.sndAlt}else if(!api.sndGone(CHN(p),p.sndWas)){p.snd=p.sndWas;delete p.sndWas;delete p.sndAlt;return}}
  const a=api.still?.(CHN(p),p.snd)||p.snd;if(a!==p.snd){p.sndWas??=p.snd;p.sndAlt=p.snd=a}};
 function renderParts(){
  song?.parts.forEach(p=>{sndOk(p);if(!p.added&&!p.base)p.base=snapOf(p)});midiList();vocUi();bedUi();ARU.paint();ownCh();
  setTimeout(fillRec,0);if(!song){ /* Dary, Dec 20: the synth-version buttons were invisible until a file was open, so show where they are and what to do first */
   $('songParts').innerHTML=`<div class="sp-all"><button type="button" class="btn y" id="songWavGuide" title="A guide, step by step: split a WAV song into tracks, find the notes, give each track its original sound, compare and save. Show me does it all by itself">Make my version of a WAV song…</button><button type="button" class="btn" id="songSynWav" title="Open the song first (MIDI or audio). Then load a recording of it: each part plays its original sound, sampled from the recording (closest synth if that is not possible)">Match sounds from a recording…</button><small class="edited"> <b>Own synth version:</b> first open the song with <b>Load MIDI, sheet music or audio</b>. With a MIDI file, then press this button and pick a recording of the same song. With an audio file, <b>Make my own synth version</b> appears here when it has become notes.</small></div><div class="sp-all">${REC_ROW}</div>`;$('songPlay').disabled=true;mixStrips();window.__timeline?.song?.();return}
  $('songPlay').disabled=false;
  const allSyn=song.parts.filter(p=>p.slot!=='drums'&&p.slot!=='off').every(p=>p.slot===song.parts.find(x=>SYNS.has(x.slot))?.slot)?song.parts.find(x=>SYNS.has(x.slot))?.slot||'':'';
  $('songParts').innerHTML=`<div class="sp-all"><button type="button" class="btn y" id="songWavGuide" title="A guide, step by step: split a WAV song into tracks, find the notes, give each track its original sound, compare and save. Show me does it all by itself">Make my version of a WAV song…</button><label class="ctl inl" for="songAllSyn"><span>Play the song with</span><select id="songAllSyn" title="One choice for every part (drums keep the drum kit). Or change each part below in its Instrument menu"><option value="">The file's instruments (each part as below)</option>${SYNP.map(([v,l])=>`<option value="${v}"${allSyn===v?' selected':''}>All parts: ${esc(l)}</option>`).join('')}</select></label><small class="edited">Change one part: use the <b>Instrument</b> menu on its card below. Set the synth's sound on the Keyboard panel (Keyboard plays) or the Oscillator panel.</small>${SRCS&&song.parts.some(p=>p.srcKey&&SRCS[p.srcKey])?`<button type="button" class="btn" id="songSynVer" title="Each part plays the original sound, sampled from its own separated track (needs the stem helper on your PC). Parts with no clean track get the closest synth instead. Runs in the background">Make my own synth version</button>`:''}<button type="button" class="btn" id="songSynWav" title="Load a recording of this song (WAV, MP3…): the recording is split into tracks and each part plays its original sound, sampled from its track. Parts without a clean track get the closest synth">Match sounds from a recording…</button><input type="file" id="songSynWavF" accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a" hidden>${REC_ROW}${song.parts.some(p=>p.patch||p.sampled)?`<small class="edited"> Matched: ${song.parts.filter(p=>p.patch||p.sampled).map(p=>p.sampled?esc(p.name)+' = original sound ('+esc(String(p.snd||'').replace(/^Mine: /,''))+')':esc(p.name)+' = '+(p.patchName?esc(p.patchName)+' · ':'')+esc((SYNP.find(x=>x[0]===p.patchKind)||[])[1]||p.patchKind)+(p.patchDist!=null?` (${(+p.patchDist).toFixed(1)} dB)`:'')).join(', ')}</small>`:''}</div>`+song.parts.map((p,i)=>`<label class="sp"><span>${esc(p.name)}<small>${p.notes.length} notes</small></span>
   <span class="spv"><input type="range" min="0" max="250" value="${p.vol??100}" data-sv="${i}" aria-label="${esc(p.name)} volume"><small data-svl="${i}">${p.vol??100}%</small></span>
   <button type="button" class="btn sm" data-hush="${i}"${p.hush?'':' hidden'} title="This part was switched off in the mixer. Click to hear it again">Off in the mixer: turn on</button><small class="sp-il">Instrument</small><select data-sp="${i}" aria-label="${esc(p.name)} instrument" title="Which instrument plays this part">${partOpts(p)}</select><span class="spsnd" data-sss="${i}"></span>${p.drum||p.slot==='drums'||p.slot==='timp'?'':`<button type="button" class="btn sm spdel" data-spnotes="${i}" title="${p.added?'Change what this added part plays, or add and move notes yourself':'See the notes of this part, add new ones, move them or take them away'}">✎ ${p.added?'Change part':'Notes'}…</button>`}${p.added?`<button type="button" class="btn sm spdel" data-spdel="${i}" title="Remove this added part">Remove part</button>`:''}</label>`).join('')+
   `<button type="button" class="btn spadd" id="songAddPart" title="Pick an instrument and get notes for it that fit the song: chords in the background, a line of its own, answers to the tune, or your own notes">+ Add part…</button>`;
  song.parts.forEach((p,i)=>soundSel(i));mixStrips();window.__timeline?.song?.();
 }
 /* every part can be played by any orchestra instrument or by a band member; an orchestra part's value is "orch:<instrument>" */
 function partOpts(p){const cur=p.slot==='orch'?'orch:'+p.inst:p.slot==='film'?'film:'+p.inst:p.slot==='rebuilt'&&p.synthName?'ssyn:'+p.synthName:p.slot,ol=(api.orchList?.()||[]);
  const o=(v,l)=>`<option value="${esc(v)}"${cur===v?' selected':''}>${esc(l)}</option>`;
  return o('off','Off')+(p.timbre0||p.timbre&&!p.synthName?o('rebuilt','The song\'s own sound'):'')+(p.slot==='timp'?o('timp','Timpani'):'')+(ol.length?`<optgroup label="Orchestra">${ol.map(n=>o('orch:'+n,n.replace(' (section)',' section'))).join('')}</optgroup>`:'')+
   `<optgroup label="Film orchestra">${Object.entries(FILM).filter(([,x])=>!!x.drum===!!(p.drum||p.slot==='drums')).map(([k,x])=>o('film:'+k,x.n)).join('')}</optgroup>`+
   `<optgroup label="Band and voices">${SLOTS.filter(([v])=>v!=='off').map(([v,l])=>o(v,l)).join('')}</optgroup>`+(p.drum||p.slot==='drums'?'':`<optgroup label="Song synths (controls on the card)">${[...new Set([...ssNames(),...(p.synthName?[p.synthName]:[])])].map(n=>o('ssyn:'+n,n)).join('')}</optgroup>`)+`<optgroup label="Synths (set their sound on the Keyboard / Oscillator panels)">${SYNP.map(([v,l])=>o(v,l)).join('')}</optgroup>`}
 /* each part is a channel in the Mixer while a song is loaded: its level, instrument, EQ, dynamics and sends.
    Orchestra parts and synth parts (Poly D, Juno, OB, Montage, Oscillator) each have their own channel; parts played by a band member share that member's channel (Band group). */
 let MXIDS=[];const STRIP=p=>p.slot==='orch'||p.slot==='film'||p.slot==='rebuilt'||p.slot==='timp'||SYNS.has(p.slot); /* parts with a channel of their own (synth parts too, Dary Dec 20: "midiinstrumenten in i mixern") */
 function mixStrips(){const M=window.__mixer;if(!M?.addStrip)return;MXIDS.forEach(id=>{try{M.removeStrip(id)}catch(e){}});MXIDS=[];if(!song)return;
  song.parts.forEach((p,i)=>{if(!STRIP(p))return;const id='song:'+p.name;if(MXIDS.includes(id))return;
   try{M.addStrip({id,name:p.name,node:api.partNode('p'+i),dest:p.slot==='film'?filmOut():p.slot==='rebuilt'?api.cleanOut():SYNS.has(p.slot)?api.out():api.orchBus(),group:'Song',vol:`#songParts [data-sv="${i}"]`,snd:`#songParts [data-sp="${i}"]`,pct:true});MXIDS.push(id)}catch(e){console.warn(e)}});
  if(VOC.buf){const id=VID;try{M.addStrip({id,name:VOC.file?'Vocals':'Original vocals',node:vocGain(),dest:vocDest(),group:'Song',vol:'#songVoxVol',pct:true});MXIDS.push(id)}catch(e){console.warn(e)}}
  for(const t of BED.tracks()){const id=BID(t.name);try{M.addStrip({id,name:t.name,node:BED.node(t.k),dest:api.cleanOut(),group:'Song',vol:'#songBedV-'+t.k,pct:true});MXIDS.push(id)}catch(e){console.warn(e)}}
  M.groupAdd?.('Song',MXIDS.length||song.parts.length?{label:'+ Add part',title:'Add an instrument to the song, with notes that fit it',fn:addPart}:null)}
 /* + Add part (Dary, Dec 26: "addera noter till en midi utifrån valt nytt instrument"): the window is src/addpartwin.js, the notes are written by src/addpart.js.
    own: the part wants a mixer channel of its own. ALONE: the only part that is heard while the window listens to it by itself */
 let AP=null,ALONE=null,tapT=0;
 const nowT=()=>playing?Math.max(0,(api.ctx().currentTime-t0)*rate):pos;
 const natLen=()=>Math.max(1,...song.parts.filter(p=>p.notes.length).map(p=>Math.max(...p.notes.slice(-12).map(n=>n.t+n.d))));
 function songLen(){len=natLen();TL.fit()}
 function slotsNow(){if(!playing)return;api.useSlots?.(song.parts.map(CHN));song.parts.forEach((_,j)=>applyVol(j))}
 function loadInst(p){api.init();if(p.slot==='film')FP.need([p]);if(p.slot==='rebuilt')TPL.load(p.timbre);if(p.slot==='orch')api.orchLoad(p.inst);if(VOX[p.slot]&&VOX[p.slot]!=='band')voice(p.slot);if(p.snd)api.prepSnd?.(CHN(p),p.snd)}
 const HOST={song:()=>song,mate:p=>/^(bass|gtrb?|ep|harpb?|choir)$/.test(p.slot)?song.parts.find(q=>q!==p&&CHN(q)===CHN(p)):null, /* the part it shares a mixer channel with, when no channel of its own was free */key:()=>key,playing:()=>playing,now:nowT,len:()=>len,rate:()=>rate,orch:()=>api.orchList?.()||[],synths:()=>SYNP,
  add(p){loadInst(p);song.parts.push(p);p.sung=p.notes;if(playing){idx.push(p.notes.length);cci.push({});tmSig.push(sigOf(p))}renderParts();ownStrips(p);slotsNow();return song.parts.length-1},
  notes(i,N){const p=song.parts[i];p.notes=N;if(p.slot==='film')FP.need([p]);p.sung=VOX[p.slot]?harmonize(N.map(n=>({...n,d:n.d*1.05})),p.noHarm||p.slot==='solo'?'0':$('songHarm').value,key):N;songLen();window.__timeline?.song?.();
   if(playing){place(i,nowT()+(.27+(api.ahead?.extra()||0))*rate)} /* what is already on its way is played, the rest is the new notes */
   const el=$('songParts').querySelector(`[data-sp="${i}"]`)?.closest('.sp')?.querySelector('span small');if(el)el.textContent=N.length+' notes'},
  inst(i,o){const p=song.parts[i],had=STRIP(p);for(const k of ['snd','inst','sampled','patch','patchKind'])delete p[k];Object.assign(p,o);loadInst(p);HOST.notes(i,p.notes);renderParts();ownStrips(p,had);slotsNow()},
  snap:snapOf,put(i,o,N){const p=song.parts[i],had=STRIP(p);for(const k of KEEP)delete p[k];Object.assign(p,o);loadInst(p);HOST.notes(i,N);renderParts();ownStrips(p,had);slotsNow()}, /* a part as it was at an earlier moment, while the song plays on */
  vol(i,v){const p=song.parts[i];p.vol=v;const el=$('songParts').querySelector(`[data-sv="${i}"]`);if(el)el.value=v;const l=$('songParts').querySelector(`[data-svl="${i}"]`);if(l)l.textContent=v+'%';if(playing)applyVol(i)},
  /* one key played with the part's own instrument, while notes are written from the keyboard */
  tap(i,m,d,v){const p=song.parts[i];loadInst(p);const ac=api.ctx();ac.resume();if(!playing){api.useSlots?.([CHN(p)]);applyVol(i);clearTimeout(tapT);tapT=setTimeout(()=>{if(!playing)api.useSlots?.([])},d*1000+2500)}
   const t=ac.currentTime+.01;if(p.slot==='rebuilt')TPL.play(p.timbre,m,t,d,v,api.partNode('p'+i));else if(p.slot==='film')FP.need([{...p,notes:[{m}]}]),FP.play(p.inst,{m,d,v,t:0},t,d,api.partNode('p'+i));else if(p.slot==='orch')api.orch(p.inst,m,t,d,v,p.name+':0','p'+i);else if(VOX[p.slot])sing(p.slot,{m,d,v:VOX[p.slot]==='band'?v:Math.min(1,v*(p.vol??100)/100),t:0},t,p.snd,CHN(p));
   else if(SYNS.has(p.slot))api.synthNote?.(p.slot,m,t,d,v,i,MXIDS.includes('song:'+p.name)?'song:'+p.name:null,polyOf(p),p.patch&&p.patchKind===p.slot?p.patch:null);else if(p.slot!=='off')api.note(CHN(p),m,t,d,v,p.snd,i,song.tune||0)},
  alone(p){ALONE=p||null},del:delPart,play(sec){pos=Math.max(0,Math.min(len-.2,sec));if(playing)seek(pos);else play()},stop:()=>{if(playing)stop()},cue(sec){pos=Math.max(0,sec);if(playing)seek(pos)},named(p){renderParts();ownStrips(p,false,true)},msg};
 /* New arrangement (Dary, Dec 27): the choice is src/arrangeui.js, the notes are written by src/arrange.js */
 const ARU=initArrange({song:()=>song,key:()=>key,busy:()=>BUSY,playing:()=>playing,vocals:()=>vocOn()?{buf:VOC.buf,at:VOC.at}:null,bed:()=>BED,bedUi:()=>{bedUi();mixStrips()},rate:()=>rate,setRate:r=>setRate(r),voxVol:()=>+$('songVoxVol').value,setVoxVol:v=>{const e=$('songVoxVol');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},msg,mix:()=>api.songMix(['bass','gtr','gtrb','ep','harp','harpb','vox']),mixSet:m=>api.songMixSet(m),
  /* the song's parts are exchanged for others; it goes on from the same place */
  parts(L){const was=playing,at=nowT();if(was)stop();song.parts.forEach(p=>AP?.gone(p));ALONE=null;song.parts=L;L.forEach(loadInst);if(L.some(p=>p.slot==='timp'))api.timpLoad();songLen();resing();vocMelody(vocOn());renderParts();L.forEach(p=>{if(STRIP(p)&&p.arr)window.__mixer?.fresh?.('song:'+p.name)});pos=Math.min(at,len-.2);window.__mixer?.rebuild?.();if(was)play()}});
 const apWin=()=>AP||(AP=window.__addpart=initAddPart(HOST));
 function addPart(){if(song)apWin().open()}
 function delPart(i){const p=song?.parts[i];if(!p?.added)return;if(ALONE===p)ALONE=null;song.parts.splice(i,1);if(playing){idx.splice(i,1);cci.splice(i,1);tmSig.splice(i,1)}songLen();AP?.gone(p);renderParts();mixStrips();slotsNow()}
 /* an added orchestra or synth part has its mixer channel at once; a channel with the same name that was muted or taken away earlier does not keep the new part silent */
 function ownStrips(p,had,fresh){if(STRIP(p)||had){mixStrips();if(fresh)window.__mixer?.fresh?.('song:'+p.name)}window.__mixer?.rebuild?.()}
 // The instrument under each part: the same list as the band card's Sound (or the drum Kit), kept in step with it.
 const SRC={bass:'snd-bass',gtr:'snd-gtr',ep:'snd-ep',harp:'snd-harp',gtrb:'snd-gtrb',harpb:'snd-harpb',choir:'snd-vox',drums:'kit'};
 function soundSel(i){
  const box=$('songParts').querySelector(`[data-sss="${i}"]`);if(!box)return;
  /* a rebuilt sound or song synth: its controls on the card, heard from the next note */
  {const p=song.parts[i];if(p.slot==='rebuilt'){box.innerHTML=SSK.map(([k,n,m,h])=>`<label class="ctl inl" title="${esc(h)}"><span>${n}</span><input type="range" min="${k==='len'?20:0}" max="${m}" value="${ssVal(p.timbre,k)}" data-ssk="${k}" data-ssi="${i}" aria-label="${n} of ${esc(p.name)}"></label>`).join('')+`<button type="button" class="btn sm" data-sssave="${i}" title="Keep this sound with these settings as a synth of your own. It can then be picked for any part, in any song, under Song synths">Save as a synth</button>`;return}}
  const src=$(SRC[song.parts[i].slot]);
  if(!src){box.innerHTML='';return}
  box.innerHTML=`<select data-ss="${i}" aria-label="${esc(song.parts[i].name)} ${src.id==='kit'?'drum kit':'instrument'}" title="${src.id==='kit'?'Drum kit (same as the Kit picker at the top)':'This part\'s own recorded instrument (picked from the file\'s instrument; change it here)'}">${src.innerHTML}</select>`;{const sel=box.querySelector('select'),p=song.parts[i];if(sel&&p.snd&&src.id!=='kit'&&[...sel.options].some(o=>o.value===p.snd))sel.value=p.snd}
  if(!(song.parts[i].snd&&src.id!=='kit'))box.firstChild.value=src.value;
 }
 function syncSounds(){$('songParts').querySelectorAll('[data-ss]').forEach(sel=>{const p=song?.parts[sel.dataset.ss],src=$(SRC[p?.slot]);if(p?.snd&&src?.id!=='kit')return; /* a part with its own instrument keeps it */if(src&&sel.value!==src.value){if(sel.options.length!==src.options.length)soundSel(+sel.dataset.ss);else sel.value=src.value}})}
 /* Band takes turns (src/turns.js): every four bars the part with the tune is lifted, the others step back. Off = 1, as before */
 const TN={k:-1,sig:'',f:[],g:[],lv:''};
 const turnG=i=>{if(!TN.g.length)return 1;const s=song.parts[i].slot,c=CHN(song.parts[i]);return SHARED(s)?Math.max(...song.parts.map((p,j)=>CHN(p)===c?TN.g[j]??1:0)):TN.g[i]??1}; /* parts that share a band player share its level */
 const FP=filmPlayer(()=>api.ctx(),import.meta.env.BASE_URL);let FO=null;const filmOut=()=>{const ac=api.ctx();return FO||(FO=filmHall(ac,api.cleanOut()))}; /* the film orchestra (src/filmorch.js), in its own hall */
 const TPL=tonePlayer(()=>api.ctx()); /* a song's own sounds, rebuilt from what was measured in its tracks (src/ownsound.js) */
 const filmLoad=()=>{FP.keep(song.parts);if(song.parts.some(p=>p.slot==='film')){api.init();FP.need(song.parts);filmOut().gain.value=.62*(song.film?.g||song.arr?.g||1);filmOut().wet.value=HALL*(song.film?.hall??1)}}; /* the recordings this song's film orchestra needs, and no others */
 const SHARED=s=>!(s==='orch'||s==='film'||s==='rebuilt'||s==='timp'||SYNS.has(s));
 function turnTick(now){const T=window.__p16turns,lv=T?.get()||'',V=T?.level(),win=4*(song.qpb||4)*60/(song.bpm||120),k=lv?Math.max(0,Math.floor((now+.1)/win)):-1,sig=lv+'|'+(lv?song.parts.map(p=>p.slot+p.notes.length+TL.sig(p)).join():'');
  if(k===TN.k&&sig===TN.sig)return;if(lv&&sig!==TN.sig)TN.f=songFronts(song.parts.map(p=>({notes:TL.notes(p,p.notes),drum:p.drum||p.slot==='drums'||p.slot==='off'||p.slot==='bass'})),len,win);
  TN.k=k;TN.sig=sig;const b=lv?TN.f[Math.min(k,TN.f.length-1)]??-1:-1;
  TN.g=b<0?[]:song.parts.map((p,i)=>i===b?10**(V.up/20):p.drum||p.slot==='drums'||p.slot==='bass'?1:10**(V.back*.8/20));song.parts.forEach((_,i)=>applyVol(i))}
 window.__songTurns={at:()=>({k:TN.k,front:song?.parts[TN.f[TN.k]]?.name||null,g:TN.g.slice()})}; /* for tests */
 /* a part marked `own` gets a channel of its own when another part already plays on its band member with another sound (an organ and a glockenspiel are both Keys) */
 const ROLE={gtrb:'gtr',harpb:'harp',choir:'vox'};
 function ownCh(){const L=[];(song?.parts||[]).forEach(p=>{delete p._x;if(p.own&&/^(bass|gtrb?|ep|harpb?|choir)$/.test(p.slot)&&song.parts.some(q=>q!==p&&q.slot===p.slot&&!(q.own&&song.parts.indexOf(q)>song.parts.indexOf(p))))L.push(p)});
  const ids=api.songCh?.(L.map(p=>({role:ROLE[p.slot]||p.slot,snd:p.snd,name:p.name})))||[];L.forEach((p,i)=>{if(ids[i])p._x=ids[i]});if(L.length&&playing){api.useSlots?.(song.parts.map(CHN));song.parts.forEach((_,i)=>applyVol(i))}}
 /* the mixer's tracks of a song (Dary, Dec 26: "lägga till ett mixer spår i mixern med add+ fungerar inte på uppladdad midi"): which channel a part is heard on, on or off per channel, and + Add with an instrument already picked. p.hush: switched off in the mixer, keeps its notes, instrument and channel */
 const CHM=p=>p.slot==='off'?'off':p._x||(p.drum?'drums':({choir:'vox',aahs:'vox',oohs:'vox',solo:'vox'})[p.slot]||p.slot);
 window.__songPart={state(id){const L=(song?.parts||[]).filter(p=>CHM(p)===id);return L.length?L.some(p=>!p.hush)?'on':'off':''},
  toggle(id){const off=this.state(id)==='on';(song?.parts||[]).forEach(p=>{if(CHM(p)!==id)return;if(off)p.hush=true;else delete p.hush});hushUi()},
  names:id=>(song?.parts||[]).filter(p=>CHM(p)===id).map(p=>p.name).join(' + '),hasDrums:()=>!!song?.parts.some(p=>CHM(p)==='drums'),
  /* the parts with notes on a mixer channel, and their window (Dary, Dec 26: open what + Add shows again later, from the mixer) */
  notes:id=>(song?.parts||[]).map((p,i)=>({i,name:p.name,added:!!p.added,ch:STRIP(p)?'song:'+p.name:CHM(p),no:p.drum||p.slot==='drums'||p.slot==='timp'||p.slot==='off'})).filter(x=>x.ch===id&&!x.no),edit(i){if(song?.parts[i])apWin().open(+i)},
  owns:id=>!!song?.parts.some(p=>p._x===id),add(inst,label){if(!song)return false;apWin().open(null,inst,label);return true}};
 function hushUi(){window.__timeline?.song?.();$('songParts').querySelectorAll('[data-hush]').forEach(b=>{b.hidden=!song?.parts[b.dataset.hush]?.hush})}
 /* a sound picked for a channel (mixer, band card) is also the song's sound there: a part that came with its own sound kept playing the old one */
 window.__songPick=(id,snd)=>{if(!song||!snd||/^__/.test(snd)||!(playing||VOC.file||window.__mixer?.songView?.()))return;
  song.parts.forEach((p,i)=>{if(p.drum||p.slot==='drums'||!p.snd||p.snd===snd||CHN(p)!==id)return;p.snd=snd;api.prepSnd?.(id,snd);const e=document.querySelector(`#songParts [data-ss="${i}"]`);if(e)e.value=snd})};
 function applyVol(i){const p=song.parts[i];const x=((p.vol??100)/100)**1.6*(p.slot==='film'?1:turnG(i))*TL.gain(p);if(STRIP(p))api.partVol?.('p'+i,p.slot==='rebuilt'&&p.cc?x*exAt(p):p.slot==='orch'&&gest(p)&&p.cc.ex?x*swellAt(p):x);else if(!VOX[p.slot]||VOX[p.slot]==='band')api.slotVol?.(CHN(p),x*(p.band?exAt(p):swells(p)?swellAt(p):1));else vox[p.slot]?.g.gain.setTargetAtTime(swells(p)?swellAt(p):1,api.ctx().currentTime,.03)}
 /* a volume curve moves the part's channel. Parts that share a channel can't: there each note gets the strength of its moment */
 const alone=p=>{const c=CHN(p);return !song.parts.some(q=>q!==p&&q.slot!=='off'&&!q.hush&&CHN(q)===c)};
 const swells=p=>gest(p)&&!!p.cc.ex&&p.slot!=='orch'&&alone(p);
 const swellAt=p=>{const x=tm(p);return swell(ownCC(p,'ex',x),Math.max(0,((playing?(api.ctx().currentTime-t0)*rate:pos)-x.d)*x.f)+.02)};
 /* pitch bend: one control signal per part, on the audio clock, added to the pitch of every sound its notes start */
 const bends=new Map();const bendOff=()=>{const now=api.ctx()?.currentTime||0;for(const b of bends.values()){b.offset.cancelScheduledValues(now);b.stop(now+5)}bends.clear()}; /* what still rings out keeps its pitch */
 function bendOf(p){if(!gest(p)||!p.cc.pb)return null;let b=bends.get(p);if(!b){bends.set(p,b=api.ctx().createConstantSource());b.offset.value=0;b.start()}return b}
 /* Tempo and place in time per channel (Dary, Dec 26: "låt mig ändra individuella instruments tempo", "flytta instrument också"; set in the mixer).
    tm(p) = {f: speed against the song, d: how much later (+) or earlier (-), in seconds of the song}. A part at song time t is at its own time (t-d)*f, counted from the song's start, so the same song always sounds the same.
    Half and double time go bar by bar, as in the band: the first half of each bar stretched over the bar, or the bar played twice, so the chords stay with the others. Their notes are rewritten (ownNotes) and the speed is 1 */
 const tmRaw=id=>{const f=+api.tempoOf?.(id)||1;return {f,d:(+api.moveOf?.(id)||0)*60/(song?.bpm||120)}};
 const tm=p=>{const x=tmRaw(STRIP(p)?'song:'+p.name:'song:@'+CHM(p));x.h=x.f===.5||x.f===2?x.f:0;if(x.h)x.f=1;return x};
 let barAt=null;const barsOf=()=>{const L=song.qpb||4,b=60/(song.bpm||120),B=song.beats?.length>4?song.beats:null,o=song.pickup||0,len=natLen();if(barAt?.song===song&&barAt.len===len&&barAt.o===o)return barAt.a;
  const at=i=>!B?i*b:i<0?B[0]+i*b:i<B.length-1?B[Math.floor(i)]+(i%1)*(B[Math.floor(i)+1]-B[Math.floor(i)]):B.at(-1)+(i-B.length+1)*b,a=[];for(let i=o-L;;i+=L){a.push(at(i));if(a.at(-1)>len+4)break}barAt={song,len,o,a};return a};
 const HD=new WeakMap();function halfDbl(L,h,note){let c=HD.get(L);if(c&&c.h===h&&c.n===L.length&&c.b===barsOf())return c.out;const b=barsOf(),out=[];let k=0;
  for(const e of L){const t=note?e.t:e[0];while(k<b.length-2&&t>=b[k+1]-.03)k++;while(k>0&&t<b[k]-.03)k--;const s=b[k],w=b[k+1]-s,x=t-s,put=(t2,q)=>out.push(note?{...e,t:Math.max(0,t2),d:e.d*q}:[Math.max(0,t2),e[1]]);
   if(h===.5){if(x<w/2-.03)put(s+x*2,2)}else{put(s+x/2,.5);put(s+x/2+w/2,.5)}}
  out.sort(note?(p,q)=>p.t-q.t:(p,q)=>p[0]-q[0]);HD.set(L,{h,n:L.length,b,out});return out}
 const ownNotes=(p,x=tm(p))=>{const ns=TL.notes(p,VOX[p.slot]?p.sung:p.notes);return x.h&&ns?.length?halfDbl(ns,x.h,true):ns};
 const ownCC=(p,k,x=tm(p))=>{const a=TL.curve(p,k,p.cc?.[k]);return a&&x.h?halfDbl(a,x.h):a};
 let tmSig=[],endAt=0; /* what each part was placed with, and where the song ends when a slower or later part needs more time */
 const sigOf=p=>{const x=tm(p);return x.f+'|'+x.d+'|'+x.h+TL.sig(p)};
 const endCalc=()=>{endAt=len;for(const p of song.parts){if(p.slot==='off')continue;const x=tm(p),n=x.f===1&&!x.d?null:ownNotes(p,x)?.at(-1);if(n)endAt=Math.max(endAt,(n.t+n.d)/x.f+x.d)}
  const v=tmRaw(VID);if(vocOn()&&(v.f!==1||v.d))endAt=Math.max(endAt,Math.min(VOC.buf.duration,len-VOC.at)/v.f+vocAt())};
 /* part i's next note and controller step from song time sec on */
 function place(i,sec){const p=song.parts[i],x=tm(p),at=(sec-x.d)*x.f,ns=ownNotes(p,x);let k=0;while(k<ns.length&&ns[k].t<at)k++;idx[i]=k;tmSig[i]=sigOf(p);
  const c={};if(p.cc)for(const q of ['pb','mw','ex']){const a=ownCC(p,q,x);if(!a)continue;let j=0;while(j<a.length&&a[j][0]<at)j++;c[q]=j;if(SYNS.has(p.slot))api.synthCtl?.(i,{[CCK[q]]:ccAt(a,at,q==='ex'?1:0)},0);else if(q==='pb'){const b=bendOf(p);if(b){const now=api.ctx().currentTime,w=playing&&!HOLD?Math.max(now,t0+sec/rate):now;b.offset.cancelScheduledValues(w);b.offset.setValueAtTime(ccAt(a,at,0)*100,w)}}}cci[i]=c} /* bend, mod wheel and expression as they stand at this point of the song */
 const exAt=p=>{if(!p.cc?.ex)return 1;const x=tm(p);return ccAt(ownCC(p,'ex',x),Math.max(0,((playing?(api.ctx().currentTime-t0)*rate:pos)-x.d)*x.f)+.02,1)}; /* a band part's swells, from the song's own volume curve */
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

 // while a sound file is being listened to, the Load button becomes Stop listening
 let BUSY=false,PICKTXT='';
 /* Save as MIDI: the song's notes (also the ones heard in a sound file) as a .mid file for any music program: all parts or one */
 function midiList(){const w=$('songMidiWhich'),b=$('songMidi');if(!w||!b)return;const was=w.value;
  w.innerHTML='<option value="all">All parts</option>'+(song?song.parts.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join(''):'');
  if([...w.options].some(o=>o.value===was))w.value=was;w.disabled=b.disabled=!song}
 function saveMidi(){if(!song)return;const w=$('songMidiWhich').value,list=w==='all'?song.parts:[song.parts[+w]].filter(Boolean);if(!list.length)return;
  const file=songMidi(song,list.map(p=>song.tl?.on?{...p,notes:TL.notes(p,p.notes),cc:p.cc&&Object.fromEntries(Object.keys(p.cc).map(k=>[k,TL.curve(p,k,p.cc[k])]))}:p).filter(p=>p.notes.length)),base=(song.name||$('songName').textContent.split(' · ')[0]||'song').replace(/[\\/:*?"<>|–—]+/g,'-').trim()||'song',
   nm=`${base} - ${w==='all'?'all parts':list[0].name.replace(/[\\/:*?"<>|–—()]+/g,' ').replace(/\s+/g,' ').trim()}.mid`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([file],{type:'audio/midi'}));a.download=nm;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  const n=list.reduce((s,p)=>s+p.notes.length,0);msg(`Saved "${nm}": ${list.length===1?'1 part':list.length+' parts'}, ${n} notes at ${Math.round(song.bpm||120)} BPM. Drag it into Ableton, Logic, GarageBand or any music program.`)}
 /* "Make my own synth version" (Dary Dec 20: "lyssna hela låten och sen ge mig ett bra motsvarande egen uppspelning"): each part's own sound
    (its separated stem, or the whole mix) is analysed and every synth tries to imitate it offline in a worker; the closest wins and the part keeps that sound */
 var SRCS=null,SVB=false; /* var: renderParts can run before this line (a song restored at start) */
 /* a MIDI song + a recording of it (Dary: "tolkar midifilen och spelar upp samma därifrån"): bass parts listen to the bass stem, the top line to the vocals, the rest to "other";
    without separated stems the whole mix is used, cut to the moments where that part plays most on its own (assumes the file and the recording start together) */
 const medP=p=>{const a=p.notes.map(n=>n.m).sort((x,y)=>x-y);return a[a.length>>1]||60};
 const srcOf=p=>{if(p.srcKey&&SRCS?.[p.srcKey])return p.srcKey;if(!SRCS)return null;if(SRCS.bass&&(medP(p)<50||(p.program>=32&&p.program<40)))return 'bass';
  const pitched=song.parts.filter(x=>!x.drum&&x.slot!=='drums'&&x.notes.length);if(SRCS.vocals&&pitched.length&&medP(p)===Math.max(...pitched.map(medP))&&polyOf(p)<=2)return 'vocals';return SRCS.other?'other':'mix'};
 function clipFor(p){const k=srcOf(p),buf=SRCS[k];if(k!=='mix'||song.fromAudio)return buf;
  const others=song.parts.filter(x=>x!==p&&x.notes.length&&!x.drum&&x.slot!=='drums'),busyAt=t=>others.reduce((c,x)=>c+x.notes.filter(n=>n.t<=t&&n.t+n.d>t).length,0);
  const cand=p.notes.filter(n=>n.t<buf.duration-.2).map(n=>({n,s:busyAt(n.t+.05)*2-n.v-Math.min(1,n.d)})).sort((a,b)=>a.s-b.s).slice(0,3).sort((a,b)=>a.n.t-b.n.t);if(!cand.length)return buf;
  const sr=buf.sampleRate,segs=cand.map(({n})=>[Math.max(0,Math.floor((n.t-.02)*sr)),Math.min(buf.length,Math.floor((n.t+Math.min(n.d+.4,2.5))*sr))]),gap=Math.floor(.25*sr),len=segs.reduce((a,[x,y])=>a+y-x+gap,0);
  const out=new AudioBuffer({numberOfChannels:1,length:len,sampleRate:sr}),o=out.getChannelData(0);let w=0;for(const [x,y] of segs){for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=x;i<y;i++)o[w+i-x]+=d[i]/buf.numberOfChannels}w+=y-x+gap}return out}
 async function synthFromRecording(f){if(!song)return;api.init();const ac=api.ctx();
  try{work('Opening '+f.name+'…');msg('Opening '+f.name+'…');const a=await ac.decodeAudioData(await f.arrayBuffer());let st=null;
   if(await stemsAvailable()){try{st=await separate(ac,a,msg)}catch(e){console.warn('stems',e)}}
   SRCS={...(st||{}),mix:a};await synthVersion()}catch(e){work(false);msg('Could not read that recording: '+(e.message||e))}}
 async function synthVersion(both){ /* both (the WAV guide): sampled parts also get a matched synth, kept as the other choice in p.vers */if(!song||!SRCS||SVB)return;SVB=true;work('Making your own synth version…');const b=$('songSynVer');if(b)b.disabled=true;
  try{const mod=await window.__vsLoadFit?.();if(!mod?.fitPatch)throw new Error('the synth matcher did not load');
   let todo=song.parts.map((p,i)=>({p,i})).filter(({p})=>!p.drum&&p.slot!=='drums'&&p.notes.length&&SRCS[srcOf(p)]);
   /* 1) the real sound first (Dary Dec 20: synth matching "låter skit", chose "Sampla originalljudet"): each separated track becomes an instrument
      made of its own clean notes (the stem helper's note finder, Remix step 7), and the parts heard in that track play it. Only parts with
      no separated track, or when the helper is off or fails, get a matched synth (step 2) */
   const H=window.__stem2inst,keys=[...new Set(todo.map(({p})=>srcOf(p)))].filter(k=>k!=='mix'&&k!=='drums');
   if(keys.length&&api.mineAdd&&H&&await H.helperOk()){const nm=(window.__songName?.()||'Song').replace(/\.[a-z0-9]+$/i,'').slice(0,26),made={};
    for(let q=0;q<keys.length;q++){const k=keys[q],kind=k==='bass'?'bass':k==='vocals'?'voice':k==='guitar'?'guitar':k==='piano'?'piano':'keys',others=Object.entries(SRCS).filter(([x])=>x!==k&&x!=='mix').map(([,b])=>b);
     try{const b=await H.buildFrom(SRCS[k],others,kind,pc=>msg(`Sampling the original sound from the ${k==='other'?'instruments':k} track: ${Math.round((q+pc/100)/keys.length*100)} %`));
      if(b?._zones?.length||b?.duration>.2)made[k]=await api.mineAdd(`${nm} ${k==='other'?'sound':k}`.slice(0,40),b)}catch(e){console.warn('sample',k,e)}}
    for(const {p} of todo){const k=srcOf(p),snd=made[k];if(!snd)continue;if(!SYNS.has(p.slot)&&!p.sampled)p.slot0=p.slot;p.slot=k==='bass'?'bass':k==='guitar'?'gtr':k==='piano'?'ep':polyOf(p)>1?'ep':'harp';p.snd=snd;p.sampled=1;delete p.patch;delete p.patchKind;p.patchDist=null;p.vers={orig:{slot:p.slot,snd}}}
    if(!both)todo=todo.filter(({p})=>!p.sampled)}
   const plan=todo.map(({p})=>polyOf(p)>2?['obx','juno']:['polyd','obx','juno']),total=plan.reduce((a,k)=>a+k.length,0)||1;let done=0;const say=(f,t)=>msg(`Making your own synth version: ${Math.round((done+f)/total*100)} % (${t})`);
   for(let q=0;q<todo.length;q++){const {p}=todo[q],buf=clipFor(p);let D;say(0,'listening to '+p.name);try{D=await window.__vsAnalyze(buf)}catch(e){done+=plan[q].length;continue}
    let best=null;for(const k of plan[q]){say(0,p.name+': trying '+((SYNP.find(x=>x[0]===k)||[])[1]||k));try{const r=await mod.fitPatch(k,buf,D,{budget:360,onProgress:f=>say(f,p.name+': trying '+((SYNP.find(x=>x[0]===k)||[])[1]||k))});if(!best||r.dist<best.r.dist)best={k,r}}catch(e){console.warn('fit',k,e)}done++}
    if(best&&p.sampled&&both){p.vers={...p.vers,syn:{slot:best.k,patch:mod.patchOf(best.k,best.r),dist:+best.r.dist.toFixed(2)}}}
    else if(best){if(!SYNS.has(p.slot))p.slot0=p.slot;p.slot=best.k;p.patchKind=best.k;p.patch=mod.patchOf(best.k,best.r);p.patchDist=+best.r.dist.toFixed(2)}}
   todo.forEach(({p})=>delete p.base); /* these sounds are the song's own from now on */renderParts();if(playing){api.useSlots?.(song.parts.map(CHN));song.parts.forEach((p,i)=>applyVol(i))}
   msg(song.parts.some(p=>p.sampled)?'Ready: parts heard in a separated track play the original sound sampled from it'+(song.parts.some(p=>p.patch)?', the rest a matched synth':'')+'. Press Play song.':'Your own synth version is ready: press Play song. Each part has its own channel in the Mixer.')}
  catch(e){msg('Could not make the synth version: '+(e.message||e))}finally{SVB=false;if(!BUSY)work(false);const b2=$('songSynVer');if(b2)b2.disabled=false}}
 function busy(on){if(on)work('Turning the recording into notes…');else if(!SVB)work(false);const b=$('songPick');if(on&&!BUSY)PICKTXT=b.textContent;BUSY=on;b.textContent=on?'Stop listening':PICKTXT||b.textContent;b.classList.toggle('on',on)}
 async function load(f,pre){
  if(/\.pulse16$/i.test(f.name)&&window.__saveAs){window.__saveAs.openFile(f);return} /* a song saved with Save as: open it whole */
  if(BUSY){cancelAudio();busy(false)}stop();msg('Reading '+f.name+'…');const my=++loadId;
  try{
   const head=pre?null:await f.slice(0,64).arrayBuffer();
   if(pre||sniff(head,f.name)!=='midi'&&isAudio(head,f.name)){api.init();busy(true);
    let got;try{got=await audioToSong(api.ctx(),pre?null:await f.arrayBuffer(),f.name,t=>{if(my===loadId)msg(t)},pre)}finally{if(my===loadId)busy(false)}
    if(my!==loadId)return; /* another song was picked while this one was being listened to */
    const vb=got.vocals;delete got.vocals;SRCS=got.srcs||null;delete got.srcs;song=got;SRCO=got;vocNew(vb,true);BED.clear();api.vxClear?.(VID)}
   else{const got=await readSong(f);if(my!==loadId)return;SRCS=null;song=got;vocNew(null,false);BED.clear();api.vxClear?.(VID)}
   if(!song.parts.length)throw new Error('empty');
   api.timesClear?.();if(song.mix){api.songMixSet?.(song.mix);delete song.mix} /* saved by this app: its kit and levels (Ctrl+Z goes back) */
   song.parts.forEach(p=>{if(!p.slot){p.slot=guessSlot(p);p.guess=1}p.notes.sort((a,b)=>a.t-b.t)});
   {const seen={};song.parts.forEach(p=>{if(p.slot!=='gtr'&&p.slot!=='harp')return;if(seen[p.slot]&&p.guess)p.slot=p.slot+'b';seen[p.slot]=1})} /* a second guitar part and a second lead part get their own player (own amp, effects, mixer channel) instead of sharing one */
   if(song.abc&&song.parts[0]&&!song.parts[0].drum)song.parts[0].slot='harp'; /* an ABC tune's first voice is the melody */
   len=Math.max(...song.parts.map(p=>p.notes.at(-1).t+p.notes.at(-1).d));
   key=keyOf(song);window.__p16songKey=key?.k;resing();
   $('songName').textContent=(song.name||f.name.replace(/\.[^.]+$/,''))+` · ${NAMES[key.k]} ${key.minor?'minor':'major'} · ${Math.round(song.bpm)} BPM · ${fmt(len)}`;
   if(vocOn())vocMelody(true);
   msg(VOC.buf&&vocOn()?'The original vocals play over the band. The melody heard in them is Off; untick Keep the original vocals to hear it on an instrument instead.':'');renderParts();bandSong();
   {const b=document.querySelector('.tabs [data-tab="song"]');if(b&&!b.classList.contains('on'))b.click();setTimeout(()=>$('songAllSyn')?.closest('.sp-all')?.scrollIntoView({block:'center',behavior:'smooth'}),200)} /* show where to pick the instruments after opening a file (Dary, Dec 20: found no menu) */
  }catch(e){
   if(my!==loadId)return;
   song=null;vocNew(null,false);BED.clear();bedUi();api.vxSoloOff?.(VID);renderParts();$('songName').textContent='';
   console.warn('Song import:',e);
   msg(e.message==='empty'?'No notes were found in that file.':e.message==='audio decode'?'That sound or video file could not be opened. Try MP3 or WAV.':e.message==='stalled'?'Listening for notes got stuck and was stopped. Try again, or try a shorter piece.':/^listen/.test(e.message)?'Listening for notes failed ('+e.message.slice(8)+').':'That file could not be read. These work: MIDI (.mid .midi .kar .rmi), MusicXML (.musicxml .xml .mxl), MuseScore (.mscz .mscx), ABC (.abc), Guitar Pro (.gp .gp3 .gp4 .gp5 .gpx), Capella (.capx), and sound or video (MP3, WAV, MP4, M4A, FLAC, OGG).');
  }
 }
 function loadLib(i){const L=SONGS[i];if(!L)return;window.__p16pipeSong=L.genre==='Pipe band'; /* the bagpipe keeps its own pipe tuning and drones only in pipe band tunes */stop();pos=0;if(BUSY){cancelAudio();busy(false)}loadId++;vocNew(null,false);BED.clear();api.vxClear?.(VID);
  song=buildSong(L);api.timesClear?.();song.qpb=L.meter||4;song.chart=chartChords(L);len=Math.max(...song.parts.map(p=>p.notes.at(-1).t+p.notes.at(-1).d));key=findKey(song.parts);window.__p16songKey=key?.k;
  api.setSounds?.(song.snd||{});resing();
  filmLoad();song.parts.forEach(p=>{if(p.slot==='orch')api.orchLoad(p.inst);if(p.slot==='rebuilt'&&p.timbre)TPL.load(p.timbre);if(p.slot==='timp')api.timpLoad();if(p.snd)api.prepSnd?.(p.slot,p.snd)});
  $('songName').textContent=`${L.name} · ${L.genre} · ${NAMES[key.k]} ${key.minor?'minor':'major'} · ${Math.round(song.bpm)} BPM · ${fmt(len)}`;msg('');renderParts();bandSong()}
 const lib=$('songLib');if(lib){const cmp=(a,b)=>a.localeCompare(b,'sv',{sensitivity:'base'}),G=[...new Set(SONGS.map(s=>s.genre))].sort(cmp); /* genres A-Z, songs A-Z inside each genre; the value stays the song's place in SONGS */
  lib.innerHTML='<option value="">Pick a ready-made song…</option>'+G.map(g=>`<optgroup label="${esc(g)}">${SONGS.map((s,i)=>({s,i})).filter(o=>o.s.genre===g).sort((x,y)=>cmp(x.s.name,y.s.name)).map(({s,i})=>`<option value="${i}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  lib.addEventListener('change',()=>{if(lib.value!=='')loadLib(+lib.value)})}
 const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

 /* ---- the song on the Timeline (src/timeline.js; Dary, Dec 27: "jag vill kunna välja in valfri låt i timeline"): a track per part, and for the vocals and the recording's own tracks.
    song.tl = {on, bars (0: as written), up (the Timeline starts with the bar before bar 1), lanes: {track: [{s,l,o,v,fi,fo}]}, order, show}. A track with no entry plays all of its music.
    The parts' own notes stay as they are: what is heard is cut out of them (src/songblocks.js) ---- */
 const TL=(()=>{const st=()=>song?.tl?.on?song.tl:null,ALL=[{s:0,l:1e6}],CUT=new WeakMap(),SG=new WeakMap(),PK=new WeakMap();let ck=null,gs='';
  const tid=p=>{if(!p.tid||song.parts.find(q=>q.tid===p.tid)!==p){let k=1;const has=new Set(song.parts.map(q=>q.tid));for(const v of Object.values(song.arr?.vers||{}))v.parts?.forEach(q=>has.add(q.tid));song.arr?.orig?.forEach(q=>has.add(q.tid));while(has.has(k))k++;p.tid=k}return 't'+p.tid};
  const clock=()=>{const a=barsOf(),up=song.tl?.up??+song.parts.some(p=>p.notes[0]?.t<a[1]-.1);if(ck?.a!==a||ck.up!==up)ck={a,up,...barClock(up?a:a.slice(1))};return ck};
  const nat=()=>Math.max(1,Math.ceil(clock().at(natLen())-.02)),bars=()=>st()?.bars||0;
  const lane=p=>p.tid?st()?.lanes[tid(p)]:null,line=p=>p.tid&&st()?.lines?.[tid(p)]||null,cuts=p=>lane(p)||(bars()||line(p)?ALL:null);
  /* the volume of a block moves the part's own channel; a part that shares its channel, or has none, gets it in the strength of its notes */
  const own=p=>STRIP(p)||(!VOX[p.slot]||VOX[p.slot]==='band')&&alone(p);
  const sig=p=>{if(!st())return '';const L=lane(p),N=line(p);if(!L&&!N)return bars()?'|'+bars():'';let c=SG.get(L||N);if(!c||c.v!==song.tl.v)SG.set(L||N,c={v:song.tl.v,t:'|'+bars()+JSON.stringify([L,N])});return c.t};
  const kept=(p,k,src,f)=>{let m=CUT.get(p);if(!m)CUT.set(p,m={});const C=clock(),s=sig(p)+(k==='n'&&!own(p)?'v':''),c=m[k];if(c&&c.src===src&&c.C===C&&c.s===s&&c.n===src.length)return c.out;return (m[k]={src,C,s,n:src.length,out:f(C)}).out};
  const tracks=()=>[...song.parts.map(p=>({id:tid(p),n:p.name,p,on:p.slot!=='off'&&!p.hush})),...(VOC.buf?[{id:'vox',n:VOC.file?'Vocals':'Original vocals',audio:1,on:vocOn()}]:[]),...BED.tracks().map(t=>({id:'bed:'+t.k,n:t.name,audio:1,bed:t,on:t.on!==false}))];
  /* the gates of the sound tracks: the whole line is written on the audio clock, again when the song is moved, changes tempo or gets other blocks */
  function gates(){const L=[];if(vgate&&VOC.buf)L.push([vgate.g,'vox']);for(const t of BED.tracks())if(t.gate)L.push([t.gate,'bed:'+t.k]);if(!L.length)return;
   const T=st(),s=[t0.toFixed(4),rate,T?JSON.stringify([bars(),L.map(x=>[T.lanes[x[1]]||0,T.lines?.[x[1]]||0])]):'',L.length].join();if(s===gs)return;gs=s;const ac=api.ctx(),now=ac.currentTime+.005,at=(now-t0)*rate;
   for(const [g,id] of L){const N=T?.lines?.[id],B=T&&(T.lanes[id]||(bars()||N)&&ALL);g.gain.cancelScheduledValues(0);if(!B){g.gain.setTargetAtTime(1,now,.004);continue}let P=gateLine(B,clock(),bars());if(N?.length)P=times(P,timed(N,clock().T),lineAt);g.gain.setValueAtTime(lineAt(P,at),now);for(const [t,v] of P)if(t>at)g.gain.linearRampToValueAtTime(v,t0+t/rate)}}
  /* what a sound track looks like: its highest and lowest point per 1/WHZ s of the song */
  function peaks(t){const buf=t.bed?t.bed.buf:VOC.buf,off=t.bed?0:vocAt(),c=PK.get(buf),ln=natLen();if(c&&c.off===off&&c.ln===ln)return c;const n=Math.ceil(ln*WHZ),u=new Float32Array(2*n),d=buf.getChannelData(0),sr=buf.sampleRate;let top=1e-4;
   for(let i=0;i<n;i++){const a=Math.max(0,Math.floor((i/WHZ-off)*sr)),b=Math.min(d.length,Math.floor(((i+1)/WHZ-off)*sr));let m=0,l=0;for(let k=a;k<b;k+=4){const v=d[k];if(v>m)m=v;else if(v<l)l=v}u[2*i]=m;u[2*i+1]=-l;if(m>top)top=m;if(-l>top)top=-l}const o={off,ln,u,top};PK.set(buf,o);return o}
  /* the instruments' waves (src/songwaves.js) */
  const WV=songWaves({song:()=>song,state:()=>P().state(),len:natLen,kit:p=>{const g=P().get?.()||{},S=P().state(),c=CHM(p);return p.slot==='drums'||p.drum?[S.kit,S.mic,S.dtune]:SHARED(p.slot)?[S.amp?.[c],S.fx?.[c]?.drive,p.snd?0:S.snd?.[c]]:SYNS.has(p.slot)&&!p.patch?S[p.slot]:0},
   idle:()=>!playing&&!BUSY&&!P().playing?.()&&!SVB,changed:()=>window.__timeline?.waves?.(),say:t=>window.__timeline?.status?.(t)});
  const PICK=instPicker(HOST);let OPT='',OPTN=0;
  const ownSnd=p=>!!(p.timbre0||p.timbre&&!p.synthName);
  /* everything a part can be played by, in one list: the recorded instruments by family, your own, the film orchestra, the song's synths, the synths */
  function instHtml(p){const now=performance.now();if(!OPT||now-OPTN>3000){OPT=PICK.options();OPTN=now}const v=instVal(p),e=$('songParts').querySelector(`[data-sp="${song.parts.indexOf(p)}"]`),G=[...(e?.querySelectorAll('optgroup')||[])].filter(g=>/^(Film orchestra|Song synths)/.test(g.label)&&g.children.length);
   const h=(ownSnd(p)?'<option value="own|">The song\'s own sound</option>':'')+OPT+G.map(g=>`<optgroup label="${esc(g.label.replace(/ \(.*/,''))}">${[...g.children].map(o=>`<option value="sp|${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</optgroup>`).join('');
   return {v,html:h.includes(`value="${esc(v)}"`)?h:`<option value="${esc(v)}">${esc(p.snd||p.inst||e?.selectedOptions[0]?.textContent||p.slot)}</option>`+h}}
  const instVal=p=>p.slot==='rebuilt'?p.synthName?'sp|ssyn:'+p.synthName:'own|':p.slot==='film'?'sp|film:'+p.inst:PICK.value(p);
  function setInst(p,v){const i=song.parts.indexOf(p),was=p.slot;if(i<0||v===instVal(p))return;
   if(v.startsWith('sp|')||v==='own|'){const e=$('songParts').querySelector(`[data-sp="${i}"]`);if(e){e.value=v==='own|'?'rebuilt':v.slice(3);e.dispatchEvent(new Event('change',{bubbles:true}))}}
   else{const o=PICK.place(p,v);HOST.inst(i,{...o,own:true})} /* own: a channel of its own when another part already plays on that band member */
   /* a volume to start from: each player has its own level (as in Add part). One you have set yourself since then stays; the song's own sound gets its old one back */
   if(p.slot==='rebuilt'){if(p.volOwn!=null)HOST.vol(i,p.volOwn);delete p.volOwn;delete p.volPut}
   else if(was==='rebuilt'||p.volPut!=null&&p.vol===p.volPut){if(was==='rebuilt')p.volOwn=p.vol??100;HOST.vol(i,p.volPut=p.slot==='orch'?65:p.slot==='choir'?230:p.slot==='ep'?130:/^gtr/.test(p.slot)?75:/^(bass|harp)/.test(p.slot)?95:75)}
   window.__timeline?.song?.()}
  const find=id=>tracks().find(t=>t.id===id);
  return {sig,gates,again(){gs=''},
   notes:(p,N)=>{const L=N&&cuts(p);return L?kept(p,'n',N,C=>cutNotes(N,L,C,bars(),!own(p),line(p)&&(x=>levelAt(line(p),x)))):N},
   curve:(p,k,A)=>{const L=A&&cuts(p);return L?kept(p,k,A,C=>cutCurve(A,L,C,bars(),k==='ex'?1:0)):A},
   gain(p){const L=lane(p)||ALL,N=line(p);if(!N&&!L.some(r=>r.v||r.fi||r.fo)||!own(p))return 1;const x=clock().at(playing?(api.ctx().currentTime-t0)*rate+.03:pos),r=blockAt(L,x),q=levelAt(N,Math.max(0,x));if(r)return q*blockGain(r,x);const b=L.filter(q=>q.s+q.l<=x+1e-9).at(-1);return b?.fo?0:q} /* after a fade out it stays down: what still rings must not come back */,
   /* the song ends where its last block ends, or where the Timeline's own length says */
   fit(){const T=st();if(!T)return;const C=clock(),n=nat();if(T.bars){len=Math.max(1,C.T(T.bars));return}const E=Math.max(0,...tracks().filter(t=>t.on).map(t=>{const L=T.lanes[t.id];return L?Math.max(0,...L.map(r=>r.s+r.l)):n}));if(E>0&&E<n-1e-6)len=Math.max(.5,C.T(E))},
   api:{song:()=>song,is:'song',name:()=>window.__songName(),busy:()=>BUSY,S:()=>{if(!song.tl)song.tl={on:false,bars:0,lanes:{}};song.tl.up??=clock().up;song.tl.lanes??={};return song},
    save(){song.tl.v=(song.tl.v||0)+1;songLen();if(playing){endCalc();gates()}else pos=Math.min(pos,Math.max(0,len-.1));$('songTime').textContent=fmt(playing?nowT():pos)+' / '+fmt(len)},
    lanes:()=>tracks().map(({p,bed,...t})=>({...t,drum:!!p&&(p.drum||p.slot==='drums'),bass:p?.slot==='bass',i:p?song.parts.indexOf(p):-1})),sections:()=>null,len:()=>bars()||nat(),beats:()=>song.qpb||4,up:()=>clock().up,
    playing:()=>playing,held:()=>!!HOLD,stop:()=>{if(playing)stop()},pos:()=>playing?clock().at(HOLD?HOLD.sec:nowT()):null,cursor:()=>clock().at(pos),
    setCursor(b){pos=Math.max(0,Math.min(len-.05,clock().T(b)));if(playing)seek(pos)},startAt(b){this.setCursor(b);if(!playing)play()},
    setOn(id,on){const t=find(id);if(!t||t.on===on)return;const tick=e=>{if(e&&e.checked!==on)e.click()};if(id==='vox')tick($('songVox'));else if(t.bed)tick(document.querySelector(`#songBed [data-bo="${CSS.escape(t.bed.k)}"]`));
     else{if(on)delete t.p.hush;else t.p.hush=true;if(on&&t.p.slot==='off'){const b=t.p.base?.slot,v=b&&b!=='off'&&b!=='rebuilt'?b==='orch'||b==='film'?b+':'+t.p.base.inst:b:'harp',e=$('songParts').querySelector(`[data-sp="${song.parts.indexOf(t.p)}"]`);if(e){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}}hushUi();window.__mixer?.rebuild?.()}songLen()},
    pic(id){const t=find(id);if(!t)return null;const C=clock();if(t.audio)return {...peaks(t),done:Infinity,T:C.T};const w=WV.of(t.p);return {u:w?.u,log:true,done:w?.done||0,none:!!w?.none,T:C.T,N:t.p.notes,at:C.at,drum:t.p.drum||t.p.slot==='drums'}},hz:WHZ,
    waves:{want:ms=>WV.want(ms),stop:()=>WV.stop(),busy:()=>WV.busy()},inst:id=>{const t=find(id);return t?.p?instHtml(t.p):null},setInst(id,v){const t=find(id);if(t?.p)setInst(t.p,v)},
    tone:k=>{const p=song?.parts.find(p=>p.slot==='rebuilt'&&p.timbre&&JSON.stringify(p.timbre)===k);return p?TPL.load(p.timbre):null}, /* for a hidden copy: see ownsound.js */
    /* for the hidden copy that draws the waves: where each part enters its channel */
    taps:()=>song.parts.map((p,i)=>({tid:p.tid,ch:STRIP(p)?'p'+i:CHN(p),node:STRIP(p)?api.partNode('p'+i):api.chanIn(p.drum?'drums':CHM(p)),mute(){p.hush=true}})).filter(t=>t.node),addPart}}})();
 window.__songTl=TL.api;
 let cci=[],reach=0;const CCK={pb:'bend',mw:'modw',ex:'ex'};
 const BANDS=/^(bass|gtrb?|ep|harpb?|choir)$/;let exv=[],blv=[];
 const schedule=api.ahead?api.ahead.place(placeNotes):placeNotes;
 function placeNotes(){
  const ac=api.ctx();if(!ac||!playing||HOLD&&held())return;
  turnTick((ac.currentTime-t0)*rate);const now=(ac.currentTime-t0)*rate,T0=t0,R0=rate,was=reach;reach=now+(.25+(api.ahead?.extra()||0))*rate;const to=reach;
  song.parts.forEach((p,i)=>{
   if(sigOf(p)!==tmSig[i]){place(i,Math.max(now,was));endCalc()} /* its tempo or place was changed (mixer, Ctrl+Z): what is on its way is played, the rest is placed anew */
   placePart(p,i,tm(p),now,to,T0,R0)});
  vocTimes();TL.gates();
  const sp=Math.round(Math.max(0,Math.min(1000,now/len*1000))),st=fmt(Math.max(0,Math.min(now,len)))+' / '+fmt(len);if(+$('songPos').value!==sp)$('songPos').value=sp;if($('songTime').textContent!==st)$('songTime').textContent=st; /* only when they change: 40 times a second it kept the whole page busy */
  if(now>Math.max(len,endAt)+.5){if($('songLoop').checked){seek(0)}else stop()}
 }
 /* one part's notes up to song time to; in here t0 and rate are the part's own clock, the same as the song's unless its tempo or place is changed */
 function placePart(p,i,x,now0,to,T0,R0){
   const rate=R0*x.f,t0=T0+x.d/R0,now=(now0-x.d)*x.f,ahead=(to-x.d)*x.f;
   if(p.slot==='off'||p.hush||ALONE&&p!==ALONE){return}
   {const g=TL.gain(p);if(g!==(blv[i]??1)){blv[i]=g;applyVol(i)}} /* its block's volume and fades */
   if(p.band&&p.cc?.ex){const x=exAt(p);if(x!==exv[i]){exv[i]=x;applyVol(i)}}
   if(p.band&&BANDS.test(p.slot)){const ns=ownNotes(p,x);while(idx[i]<ns.length&&ns[idx[i]].t<ahead){let k=idx[i]+1;while(k<ns.length&&ns[k].t-ns[idx[i]].t<.003)k++;const c=ns.slice(idx[i],k),n=c[0];idx[i]=k;if(n.t<now-.05)continue; /* a chord is one stroke */
     api.band(CHN(p),c.map(x=>x.m),t0+(n.t-(p.early||0))/rate,Math.max(...c.map(x=>x.d))/rate,n.v,p.snd,{sd:15/(song.bpm||120)/rate,ct:song.tune||0,up:n.up||undefined})}return}
   if(p.cc&&SYNS.has(p.slot)){const c=cci[i]||(cci[i]={});for(const k of ['pb','mw','ex']){const a=ownCC(p,k,x);if(!a)continue;let j=c[k]??0;while(j<a.length&&a[j][0]<ahead){const [y,v]=a[j++];if(y>=now-.05)api.synthCtl?.(i,{[CCK[k]]:v},t0+y/rate)}c[k]=j}}
   const G=gest(p),B=G?bendOf(p):null,ped=G&&p.cc.ped?ownCC(p,'ped',x):null,ex=G&&p.cc.ex?ownCC(p,'ex',x):null,sw=!!ex&&(p.slot==='orch'||swells(p));
   if(sw){const v=swellAt(p);if(v!==exv[i]){exv[i]=v;applyVol(i)}}
   if(B){const a=ownCC(p,'pb',x),c=cci[i]||(cci[i]={});let j=c.pb??0;while(j<a.length&&a[j][0]<ahead){const [y,v]=a[j++];if(y>=now-.05)B.offset.setValueAtTime(v*100,Math.max(api.ctx().currentTime,t0+y/rate))}c.pb=j}
   const ns=ownNotes(p,x);
   while(idx[i]<ns.length&&ns[idx[i]].t<ahead){
    const k=idx[i]++;let n=ns[k];if(n.t<now-.05)continue;
    if(ped||ex&&!sw)n={...n,d:ped?pedalled(ns,k,ped,p.slot):n.d,v:ex&&!sw?n.v*Math.sqrt(swell(ex,n.t+.02)):n.v};
    const t=t0+n.t/rate;
    if(p.slot==='drums'){if(window.__songDrumsTaken?.())continue; /* a drum machine Dary set to play this song's drums takes their place */const tr=GM[n.m];if(tr)api.drum(tr,t-(p.early||0)/rate,n.v,TONE.on()?n.r:0)}
    else if(p.slot==='rebuilt')TPL.play(p.timbre,n.m,t,n.d/rate,n.v,api.partNode('p'+i));
    else if(p.slot==='orch')api.orch(p.inst,n.m,t,n.d/rate,n.v,p.name+':'+(n.vk||0),'p'+i,B);
    else if(p.slot==='film')FP.play(p.inst,{...n,...slur(ns,idx[i]-1)},t,(p.cc?.ped?Math.max(n.d,pedUp(ownCC(p,'ped',x),n.t+n.d)-n.t):n.d)/rate,api.partNode('p'+i),ownCC(p,'ex',x),rate);
    else if(p.slot==='timp')api.timp(t,n.m,n.v,'p'+i);
    else if(VOX[p.slot])sing(p.slot,VOX[p.slot]==='band'?n:{...n,v:Math.min(1,n.v*(p.vol??100)/100)},t,p.snd,CHN(p),rate,B);
    else if(SYNS.has(p.slot))api.synthNote?.(p.slot,n.m,t,(p.cc?.ped?Math.max(n.d,pedUp(ownCC(p,'ped',x),n.t+n.d)-n.t):n.d)/rate,n.v,i,MXIDS.includes('song:'+p.name)?'song:'+p.name:null,polyOf(p),p.patch&&p.patchKind===p.slot?p.patch:null); /* its own mixer channel (p+i): level, mute/solo, EQ, effects */
    else api.note(CHN(p),n.m,TONE.on()&&/^gtr/.test(p.slot)?t-.008:t,n.d/rate,n.v,p.snd,i,song.tune||0,B); /* a guitar string speaks 8 ms after the drums do (measured in the app) */
   }
 }
 /* the song's beat grid while it plays (bar 1 at the pickup), for a drum machine that follows the song */
 window.__songGrid=()=>{if(!playing||HOLD||!song)return null;const bpm=song.bpm||120,off=BK.on?BK.shift:(song.pickup||0);return {playing:true,song:true,beats:song.qpb||4,t:t0+off*60/bpm/rate,pos:0,sd:60/bpm/4/rate}};
 function seek(sec,keepVoc){if(HOLD){if(!keepVoc)HOLD.sec=sec;return}
  const ac=api.ctx();endCalc();let lead=0;if(keepVoc)sec=nowT()+(.25+(api.ahead?.extra()||0))*rate;
  else{if(sec<.001)for(const p of song.parts){const x=tm(p),n=x.d<0&&p.slot!=='off'&&ownNotes(p,x)?.[0];if(n)lead=Math.max(lead,Math.min(12,-(n.t/x.f+x.d)))} /* a part moved to before the song's start plays its first notes too: the others wait for it */
   if(sec<.001&&vocOn()){const v=tmRaw(VID);if(v.d<0)lead=Math.max(lead,Math.min(12,-(vocAt()+Math.max(0,-VOC.at)/v.f)))}
   sec-=lead;t0=ac.currentTime+.08-sec/rate;reach=sec} /* a change while it plays keeps the clock, so the band stays with the vocals */
  idx=[];cci=[];tmSig=[];song.parts.forEach((p,i)=>place(i,sec));
  if(!keepVoc){vocSig=vocNow();window.__songVox.field();vocStart(sec);BED.start(sec)}
 }
 // singing voices: legato, soft attack, own reverb send
 function voice(slot){
  api.init();const ac=api.ctx();if(!voxBus){voxBus=ac.createGain();voxBus.gain.value=.9;voxBus.connect(api.out());const s=ac.createGain();s.gain.value=.5;voxBus.connect(s);s.connect(api.verb())}
  let v=vox[slot];
  if(!v){v=vox[slot]={ready:false,g:ac.createGain()};v.g.connect(voxBus);msg('Loading voices…');
   try{v.inst=Mellotron(ac,{instrument:VOX[slot],destination:v.g,scheduler:Scheduler(ac,{lookaheadMs:1500})}); /* notes go to the audio clock at once, so a bend reaches them */
    v.inst.ready.then(()=>{v.ready=true;msg('')}).catch(()=>{v.failed=true;msg('The voices could not load. Check your internet connection.')})}
   catch(e){v.failed=true;msg('The voices could not load.')}}
  return v.ready?v.inst:null;
 }
 function sing(slot,n,t,snd,ch='vox',rt=rate,B=null){if(VOX[slot]==='band'){api.note(ch,n.m,t,n.d/rt+.08,n.v,snd,undefined,song.tune||0,B);return} // Mellotron choirs etc. from the Voices card
  const v=voice(slot);if(!v)return;
  api.bent(B,()=>v.start({note:n.m-12*(VOCT[VOX[slot]]||0),velocity:Math.round(35+n.v*70),time:t,duration:n.d/rt+.08,ampRelease:.35}));}
 const keyOf=s=>s.key0?{k:s.key0.key,minor:!!s.key0.minor,r:1}:s.well?{k:s.well.key,minor:s.well.minor,r:1}:findKey(s.parts);
 function resing(){ownCh();if(!song)return;const mode=$('songHarm').value;
  song.parts.forEach(p=>{p.sung=harmonize(p.notes.map(n=>({...n,d:n.d*1.05})),p.slot==='solo'||p.noHarm?'0':mode,key)});
  if(playing)seek(Math.max(0,(api.ctx().currentTime-t0)*rate),true);}
 api.ahead?.on(()=>{if(playing)schedule()});
 /* my version of a WAV song: each part takes the tone and level of its own track (src/songtone.js) */
 const TONE=initSongTone(api.toneApi);let SRCO=null,TB={src:null,b:{}};const own=()=>SRCS&&SRCO===song?SRCS:null; /* the split tracks belong to the song that was read from them, not to one opened later */const toneOn=()=>!!(song?.well||song?.bandTone)&&localStorage.pulse16wztone!=='0';
 function toneStart(){TONE.stop();if(!toneOn())return;const seen=new Set(),L=song.parts.filter(p=>p.srcKey&&!p.line&&p.slot!=='off'&&!p.sampled&&!p.patch&&(p.tone||own()?.[p.srcKey])&&!seen.has(p.slot)&&seen.add(p.slot));if(!L.length)return;
  if(own()&&TB.src!==SRCS){const T=TB={src:SRCS,b:{}};(async()=>{for(const p of L)if(SRCS[p.srcKey]&&!T.b[p.srcKey]){const b=SRCS[p.srcKey];const B=await trackBands([...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c)),b.sampleRate,()=>new Promise(r=>setTimeout(r)));if(T.src.lift)for(let i=0;i<B.length;i++)B[i]*=T.src.lift**2; /* a quiet recording at the level its own tracks are played at */T.b[p.srcKey]=B}})()}
  TONE.start(L,k=>own()&&TB.src===SRCS?TB.b[k]:null,()=>playing?(api.ctx().currentTime-t0)*rate:null)}
 /* the guide plays a few bars unheard and finds every part's tone and level, so the first listen already sounds right */
 async function toneMatch(say){if(!toneOn()||!own()||playing)return;const ps=song.parts.filter(p=>p.srcKey&&!p.line&&p.slot!=='off'&&own()[p.srcKey]),step=2,sc=[];for(let t=0;t<Math.max(1,len-10);t+=step)sc.push([Math.min(...ps.map(p=>p.notes.filter(n=>n.t>=t&&n.t<t+10).length/(p.notes.length||1))),t]);
  const from=sc.sort((a,b)=>b[0]-a[0]||a[1]-b[1])[0][1],my=song;api.init();api.hush(true);try{pos=from;play();for(let k=0;k<120;k++){await new Promise(r=>setTimeout(r,250));if(!playing||song!==my)break;const L=TONE.left(),C=L.map(x=>Math.min(60,x[1])),n=C.reduce((a,b)=>a+b,0)/(60*L.length||1);say(`Matching the sound of each part with the recording… ${Math.round(n*100)} %`);if(!L.length||C.every(x=>x>=60||!x&&k>48&&Math.max(...C)>=60))break; /* an instrument that is still loading (or cannot) is matched later, when it is heard */if((api.ctx().currentTime-t0)*rate>from+12)seek(from)}}
  finally{if(song===my){if(playing)stop();pos=0}setTimeout(()=>api.hush(false),400)}}
 window.__songTone=TONE;
 /* Play waits until the song's sounds are there (Dary, Dec 27: "mycket sagg och knaster när man startar en låt i mixern"): before, the first bars were played by the instruments that happened to be in, while the rest was still being unpacked.
    The clock stands still at the start place, the mixer's button says Loading…, and after 15 s it starts with what there is */
 const waits=()=>api.songLoads()||FP.loading()||Object.values(vox).some(v=>v&&!v.ready&&!v.failed)||vocOn()&&!vocPlain()&&!!vst&&!vst.node&&!vst.failed||BED.waits();
 function held(){const ac=api.ctx();if(waits()&&performance.now()<HOLD.until){HOLD.ok=0;t0=ac.currentTime+.08-HOLD.sec/rate;return true}
  if(++HOLD.ok<3){t0=ac.currentTime+.08-HOLD.sec/rate;return true} /* a moment's gap between two files is not the end */
  const sec=HOLD.sec;HOLD=null;seek(sec);api.ahead?.go(1);return false} /* go: the first second is placed at once, so a busy page leaves no hole in the start */
 /* everything this song's parts need to sound */
 function loads(){api.songUse(song.parts.filter(p=>p.slot!=='off').map(p=>({id:p.drum||p.slot==='drums'?'drums':CHN(p),snd:p.snd}))); /* only the sounds this song plays with are loaded */
  song.parts.forEach(p=>{if(VOX[p.slot]&&VOX[p.slot]!=='band')voice(p.slot)});
  filmLoad();song.parts.forEach(p=>{if(p.slot==='orch')api.orchLoad(p.inst);if(p.slot==='rebuilt'&&p.timbre)TPL.load(p.timbre);if(p.slot==='timp')api.timpLoad();if(p.snd)api.prepSnd?.(CHN(p),p.snd)});}
 function play(){
  if(!song)return;api.stopMain();api.init();api.ctx().resume();loads();
  api.useSlots?.(song.parts.map(CHN));TN.k=-1;TN.sig='';TN.g=[];song.parts.forEach((p,i)=>applyVol(i));playing=true;toneStart();exv=[];blv=[];TL.again();if(vocOn()&&!vocPlain())vocStretch();
  HOLD=!window.__p16isRender?{sec:pos,until:performance.now()+15000,ok:0}:null;if(HOLD){idx=[];cci=[];tmSig=[];song.parts.forEach((p,i)=>place(i,pos));held()}else seek(pos);
  timer=setInterval(schedule,25);schedule(); /* also with every sound in place the start waits for the page: Play redraws the mixer first (0.3 s on a slow computer), which used to land in the first notes */
  window.__p16last='song';topTempo();$('songPlay').textContent='Stop song';$('songPlay').classList.add('on');window.__mixer?.rebuild?.();
 }
 function stop(){TPL.stop();FP.stop();
  song?.parts.forEach((p,i)=>{if(p.cc&&SYNS.has(p.slot))api.synthCtl?.(i,{bend:0,modw:0,ex:1},0)});
  if(playing){const ac=api.ctx();pos=Math.max(0,Math.min(len,(ac.currentTime-t0)*rate));if(pos>=len-.1)pos=0}
  playing=false;HOLD=null;bendOff();clearInterval(timer);vocStop();BED.stop();if(api.ctx())api.ahead?.drop(api.ctx().currentTime);api.useSlots?.([]);TONE.stop();
  $('songPlay').textContent='Play song';$('songPlay').classList.remove('on');window.__mixer?.rebuild?.();
 }

 /* ---- The band plays the song's chords in a genre (Dary, Dec 20: a backing to play a guitar solo over) ----
    Ticking the box keeps what it changes (key, chords, tempo, which players are on) and puts it all back when unticked. */
 const BK={on:false,snap:null,chords:[],shift:0,auto:0,prev:null,prevSig:''};
 const P=()=>window.__p16;
 const LEADS=['harp','harpb'];
 function bandChord(bar){const ch=BK.chords,n=ch.length;if(!n)return null;let i=((bar%n)+n)%n,c=ch[i];
  for(let k=0;!c&&k<n;k++){i=(i-1+n)%n;c=ch[i]} /* an empty bar keeps the chord before it */
  if(!c)return null;const K=P()?.get?.().key??key.k;return {r:(c.root-K+12)%12,q:c.q}}
 function upbeat(){let s=song.pickup||(song.chart||song.harm?0:findUpbeat(song,key)); /* written bars first, else where the chords fit the notes best */
  const qpb=song.qpb||4,first=Math.min(...song.parts.filter(p=>!p.drum&&p.notes.length).map(p=>p.notes[0].t))*(song.bpm||120)/60,lead=first-s;
  if(lead>=qpb/2)s+=qpb*Math.floor((lead+qpb/2)/qpb); /* bars before the music starts (or holding only a short upbeat) are skipped, so the band starts on the song's first chord */
  return s}
 function bandChords(){if(!song)return [];return song.chart&&!BK.shift?song.chart:harmChords(song,BK.shift)||readChords(song,key,BK.shift)} /* written chords first, else read from the notes */
 function bandApply(){const p=P();if(!BK.on||!p||!song)return;
  window.__p16chord=bandChord;window.__p16chordSig='songband:'+(song.name||'')+':'+BK.shift+':'+BK.chords.length;
  const o={key:key.k,minor:key.minor,band:true,bon:{}};
  if($('songBLead').checked)LEADS.forEach(id=>o.bon[id]=false);else LEADS.forEach(id=>{if(BK.snap?.bon?.[id])o.bon[id]=true});
  if(!['bass','gtr','ep'].some(id=>p.bon(id)))o.bon.bass=o.bon.gtr=true; /* with no bass, guitar or keys on there would be no chords to hear */
  if($('songBTempo').checked&&song.bpm)o.bpm=song.bpm;
  p.set(o);p.refresh();bandInfo()}
 function bandInfo(){const el=$('songBChords');if(!el)return;
  if(!BK.on||!song){el.textContent=song?'':'Load a song first.';return}
  if(gsel&&top&&gsel.value!==top.value)gsel.value=top.value;
  el.textContent=`${NAMES[key.k]} ${key.minor?'minor':'major'} · ${BK.chords.length} bars${BK.shift!==BK.auto?` · bar 1 moved ${BK.shift>BK.auto?'+':''}${+(BK.shift-BK.auto).toFixed(2)} beat`:''} · ${chordSummary(BK.chords)}`}
 function bandOn(){const p=P();if(!song){$('songBand').checked=false;msg('Load a song or pick a ready-made one first: the band then plays its chords.');return}if(!p)return;
  if(playing)stop();BK.shift=BK.auto=upbeat();BK.chords=bandChords();if(!BK.chords.some(Boolean)){$('songBand').checked=false;msg('No chords could be read from this song (only drums?).');return}
  const g=p.get();BK.snap={bpm:g.bpm,key:g.key,prog:g.prog,bon:{...g.bon},band:g.band};BK.gbpm=g.bpm;BK.prev=window.__p16chord||null;BK.prevSig=window.__p16chordSig||'';
  BK.on=true;bandApply();if(!p.playing())p.start();msg('The band plays the song\'s chords in the genre. Pick another genre any time; press Play or Space to stop and start.')}
 function bandOff(){const p=P();if(!BK.on)return;BK.on=false;
  if(window.__p16chord===bandChord){window.__p16chord=BK.prev;window.__p16chordSig=BK.prevSig}
  if(p&&BK.snap){const z=BK.snap,cur=p.get(),bon={};Object.keys(cur.bon).forEach(id=>{if(z.bon[id]!==cur.bon[id])bon[id]=!!z.bon[id]});p.set({bpm:BK.gbpm||z.bpm,key:z.key,prog:z.prog,band:z.band,bon});p.refresh()}
  BK.snap=null;if(p?.playing())p.stop();bandInfo();msg('')}
 function bandSong(){if(!BK.on)return;if(!song){bandOff();$('songBand').checked=false;return}BK.shift=BK.auto=upbeat();BK.chords=bandChords();bandApply()} /* a new song while the box is ticked: its chords at once */
 const gsel=$('songGenre'),top=$('preset');
 function genreList(){if(gsel&&top){gsel.innerHTML=top.innerHTML;gsel.value=top.value}}
 if(gsel&&top){genreList();setTimeout(genreList,1500);
  gsel.addEventListener('focus',genreList);
  gsel.addEventListener('change',()=>{top.value=gsel.value;top.dispatchEvent(new Event('change'))});
  top.addEventListener('change',()=>{gsel.value=top.value;if(BK.on)setTimeout(()=>{BK.gbpm=P()?.get().bpm;bandApply()},0)})} /* a genre brings its own key and players: the song's key and the quiet lead come back */
 $('songBand')?.addEventListener('change',e=>{e.target.checked?bandOn():bandOff()});
 $('songBLead')?.addEventListener('change',bandApply);
 $('songBTempo')?.addEventListener('change',()=>{if(!BK.on)return;if(!$('songBTempo').checked&&BK.gbpm)P()?.set({bpm:BK.gbpm});bandApply()}); /* off: back to the genre's tempo */
 const shiftBy=d=>{if(!BK.on)return;BK.shift+=d;BK.chords=bandChords();bandApply()};
 $('songBPrev')?.addEventListener('click',()=>shiftBy(-1));$('songBNext')?.addEventListener('click',()=>shiftBy(1));
 window.__songBand={on:()=>BK.on,chords:()=>BK.chords.map(chordLabel),heard:()=>song?readChords(song,key,BK.shift).map(chordLabel):[],written:()=>!!(song?.chart||song?.harm),data:()=>({song,key,shift:BK.shift}),off:bandOff}; /* for tests */

 $('songFile').addEventListener('change',e=>{window.__p16pipeSong=false;const f=e.target.files[0];if(f)load(f);e.target.value=''});
 $('songPick').addEventListener('click',()=>{if(BUSY){loadId++;cancelAudio();busy(false);msg('Stopped listening.');return}$('songFile').click()});
 ui.addEventListener('dragover',e=>{e.preventDefault();ui.classList.add('drag')});
 ui.addEventListener('dragleave',()=>ui.classList.remove('drag'));
 ui.addEventListener('drop',e=>{e.preventDefault();ui.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)load(f)});
 $('songPlay').addEventListener('click',()=>{playing?stop():play()});
 /* ---- Guide: "Make my version of a WAV song" (Dary Dec 20: "visa mig i appen alla steg i realtid för att få till en bra variant av wav filens låt",
    "ingen film, visa i appen"). One window, six steps; a step's work starts only when you press Next, shows live what happens, and has Listen
    buttons. "Show me" walks through every step by itself (with your WAV, or a short example song), says what it does, plays a few seconds at
    each step, and you can stop it and take over at any time. Uses what is already in the app: separate() (stem helper), load() (notes per track),
    synthVersion(true) (sampled original sound per track + a matched synth as the other choice), Play song, and Save as. */
 function wizard(){
  if(!WZ){const X=mkWin({id:'wzWin',title:'Make my version of a WAV song',ls:'pulse16wzwin',w0:860,dy:80,hint:'Each step starts when you press Next. Listen whenever you like. Show me does all of it by itself and explains each step; press Stop to take over.'});
   const st={step:1,file:null,name:'',buf:null,stems:null,auto:false,busy:false,src:null,mode:['own','band','notes'].includes(localStorage.pulse16wzmode2)?localStorage.pulse16wzmode2:'own',hq:false,hqOk:false,A:null,own:null,follow:true,guitars:'big'};const B=X.body;X.W.classList.add('wz');
   const STEPS0=[['Pick the song','A WAV or MP3 of the song you want your own version of.'],['Split it into tracks','The song is split into vocals/lead, bass, drums and the other instruments. Listen to each track.'],
    ['Find the notes','Each track is listened to and turned into notes: melody, bass, chords and drums.'],['Give each track its instrument','Each track becomes an instrument made from its own original sound. A matched synth is the other choice: compare them.'],
    ['Listen: original or your version','Play the original and your version, one after the other.'],['Save','Save your version as a song (a folder with a listen file and the song).']];
   /* Backing (Dary Dec 21: "importen av wav är en katastrof ... ingen skön bakgrund utan bara massa oväsen"; chose "bygg det"): only what can be read
      reliably from a recording (tempo, key, the chord of each bar) is used, and Pulse 16's recorded band plays it. The original singing can play on top.
      Needs only the quick split (minutes, not an hour). Note by note (the steps above) stays as the other choice. */
   const STEPSB=[STEPS0[0],['Split it into tracks','Every instrument in the song gets a track of its own. Listen to each one.'],
    ['Find tempo, key and chords','The tempo, the key and the chord of every bar are read from the tracks.'],['The band records it','The app\'s own band records the song\'s chords in its tempo and key, with a steady beat. The original singing is kept on top.'],
    STEPS0[4],STEPS0[5]];
   /* My version (Dary Dec 23: "spela upp en låt från en wav fil och få den i midi med bra instrumentering"): the song's own notes, read against its beat and
      chords (src/wellplayed.js), played by recorded instruments picked from how each track sounds */
   const STEPSO=[STEPS0[0],['Split it into tracks','Every instrument in the song gets a track of its own. Listen to each one.'],
    ['Read the music','The beat, the chords and what every instrument plays are read from the tracks and written as clean notes.'],['Choose the instruments','Each part has been given a recorded instrument that suits it. Listen, and change any you like.'],
    STEPS0[4],['Save','Save your version as a song, or as a MIDI file for any music program.']];
   const isB=()=>st.mode==='band',isO=()=>st.mode==='own';
   const NMS=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
   const mono11=async b=>{const len=Math.max(1,Math.ceil(b.duration*ASR)),oc=new OfflineAudioContext(1,len,ASR),s=oc.createBufferSource();s.buffer=b;s.connect(oc.destination);s.start();return (await oc.startRendering()).getChannelData(0)};
   async function findChords(){const S={},stm=st.stems||{};for(const k of ['drums','bass','vocals','other'])if(stm[k])S[k]=await mono11(stm[k]);
    for(const k of ['guitar','piano'])if(stm[k]){const a=await mono11(stm[k]);if(!S.other)S.other=a;else for(let i=0;i<Math.min(a.length,S.other.length);i++)S.other[i]+=a[i]}
    if(!Object.keys(S).length)S.mix=await mono11(st.buf);st.S=S;st.how={};await readIt()}
   /* the form of the song (src/songread.js). Again after a correction by hand: half or double tempo, or "one" moved a beat */
   async function readIt(){const A=readForm(st.S,{...st.how,A:st.A?.A});A.dur=st.buf.duration;A.beatT=null;st.feel=null;
    if(A.loud>.5&&st.S.drums){const au={},r22=async b=>{const oc=new OfflineAudioContext(1,Math.ceil(b.duration*WSR),WSR),s=oc.createBufferSource();s.buffer=b;s.connect(oc.destination);s.start();return (await oc.startRendering()).getChannelData(0)};
     for(const k of ['drums','bass','other'])if(st.stems?.[k])au[k]=await r22(st.stems[k]);for(const k of ['guitar','piano'])if(st.stems?.[k]){const a=await r22(st.stems[k]);if(k==='guitar')st.guitar22=a;if(!au.other)au.other=a.slice();else for(let i=0;i<a.length&&i<au.other.length;i++)au.other[i]+=a[i]}st.au=au;const g=beatGrid(au,A.bpm,A.d0,A.dur);let i0=0;g.forEach((t,i)=>{if(Math.abs(t-A.d0)<Math.abs(g[i0]-A.d0))i0=i});if(Math.abs(g[i0]-A.d0)<.12){const n=A.chords.length*4+12,t=g.slice(i0);while(t.length<n)t.push(2*t.at(-1)-t.at(-2));A.beatT=t;A.barT=A.chords.map((_,b)=>t[4*b])}} /* drums you can hear: the band follows the players, also when they drift */
    st.A=A;st.instDone=false}
   const wzChord=bar=>{const ch=st.A?.chords||[],n=ch.length;if(!n||bar<0)return null;let i=Math.min(bar,n-1),c=ch[i];for(let k=0;!c&&k<n;k++){i=(i-1+n)%n;c=ch[i]} /* an empty bar keeps the chord before it */
    if(!c)return null;const K=window.__p16?.get?.().key??st.A.key;return {r:(c.root-K+12)%12,q:c.q}};
   function bandSet(){const p=window.__p16,A=st.A;if(!p||!A)return;window.__p16chord=wzChord;window.__p16chordSig='wz:'+st.name+':'+A.chords.length+':'+A.bpm.toFixed(2);
    const o={bpm:A.bpm,key:A.key,minor:A.minor,band:true,bon:{}};if(!['bass','gtr','ep'].some(id=>p.bon(id)))o.bon.bass=o.bon.gtr=true;p.set(o);p.refresh()}
   /* the band records the song (src/bandsong.js, main.js bandTake): parts of its own, with the singing on top. Quick, so it is simply done again after every change */
   const isRec=()=>(st.style??'recipe')==='recipe';
   /* who plays what: 'rec' = the track as it sounds in the recording, 'band' = the app's band. Drums and bass are played by the band, which follows the recording's own strokes; the rest is
      kept, because what a synth or a lead guitar does cannot be read well enough to be played again (Dary, Dec 27). A song whose drums can hardly be heard has the band's own backing, as approved for the first one */
   const lines=()=>{const T=st.stems?.tracks;if(!T)return [];const L=[],d=T.some(t=>t.g==='drums'),b=T.find(t=>t.g==='bass');if(d)L.push({k:'drums',g:'drums',url:st.stems.jobUrl+'drums'});if(b)L.push(b);return [...L,...T.filter(t=>!/^(drums|bass|vocals)$/.test(t.g))]};
   const useOf=t=>st.use?.[t.k]||(!st.A?.beatT||/^(drums|bass)$/.test(t.g)?'band':'midi');
   const resting=()=>{const m=new Set(),L=lines();if(!L.length)return m;const any=f=>L.some(t=>f(t.g)&&useOf(t)==='band');if(!any(g=>g==='drums')&&L.some(t=>t.g==='drums'))m.add('drums');if(!any(g=>g==='bass')&&L.some(t=>t.g==='bass'))m.add('bass');
    if(st.A?.beatT||Object.keys(st.use||{}).length){if(!any(g=>g==='guitar')){m.add('gtr');m.add('gtrb')}if(!any(g=>g==='piano'||g==='other'))m.add('ep')}return m};
   async function bedList(keep=1){const o=[];for(const t of lines())if(useOf(t)==='rec'){const f=st.files[t.k]||=await fetch(t.url+'.flac').then(async r=>({a:await r.arrayBuffer(),type:r.headers.get('content-type')||'audio/wav'}));o.push({k:t.k,name:tName(t.k),type:f.type,file:f.a,vol:st.bvol[t.k]??100,on:true,norm:keep})}return o}
   /* the song's own notes, played with its own sounds rebuilt (src/playtrack.js): read once per set of tracks */
   const low=async t=>{const b=await api.ctx().decodeAudioData(await fetch(t.url+'.flac').then(r=>r.arrayBuffer())),oc=new OfflineAudioContext(2,Math.ceil(b.duration*22050),22050),x=oc.createBufferSource();x.buffer=b;x.connect(oc.destination);x.start();const o=await oc.startRendering();return [o.getChannelData(0),o.getChannelData(1)]};
   async function played(keep){const T=lines().filter(t=>useOf(t)==='midi'&&!(t.db<-40));if(!T.length)return [];const beats=st.A?.beatT||null,key=T.map(t=>t.k).join()+'|'+(beats?beats.length+':'+beats[0].toFixed(3):'');if(st.pt?.key!==key){const {playTracks}=await import('./playtrack.js'),{listenRaw}=await import('./audio2song.js'),L=[];
     for(const t of T)L.push({k:t.k,name:tName(t.k),chans:await low(t)});
     const job=/job\/([^/]+)\//.exec(st.stems.jobUrl)?.[1]||st.name;st.pt={key,L:await playTracks(L,(x,k)=>listenRaw(x,job+':'+k),(t,f)=>say(`${t} ${Math.round(f*100)} %`),{beats})}}
    /* a flanger, where the user hears one: which speed and width comes closest to the recording is found once */
    for(const q of st.pt.L){q.fl=q.ks.some(k=>st.sw?.[k]);if(q.strum&&!q.fl)q.fl=st.pt.L.some(o=>o.strum&&o.ks.some(k=>st.sw?.[k])); /* the pieces of one strummed guitar go through the same pedal */if(!q.fl||q.sweep)continue;const twin=st.pt.L.find(o=>o!==q&&o.sweep&&(o.ks.join()===q.ks.join()||o.strum&&q.strum));if(twin){q.sweep=twin.sweep;continue} /* two parts of one instrument have the same pedal */say(`Finding the sweep of ${q.name}…`);const {matchSweep}=await import('./sweep.js'),C=[];for(const t of T.filter(t=>q.ks.includes(t.k)))C.push(await low(t));const x=C[0].map((_,c)=>Float32Array.from(C[0][c],(v,i)=>C.reduce((a,b)=>a+(b[c][i]||0),0)));const w=await matchSweep(x,22050,q.notes,q.sound.timbre);q.sweep=w?{rate:w.rate,delay:Math.max(2,w.delay),depth:Math.max(1.6,Math.min(w.depth,1.9)),mix:Math.max(.95,w.mix)}:{rate:.4,delay:2,depth:1.7,mix:.95} /* clearly heard (Dary, Dec 27: "lite mer flanger") */}
    /* the tune is played louder than in the recording, and by an instrument of its own */
    return st.pt.L.map(q=>q.tune&&tuneBy(q)==='organ'?{name:'Melody',slot:'ep',own:true,snd:'Hammond M100 (gospel)',program:16,notes:q.notes.map(n=>({...n,v:+(.6+.4*n.v).toFixed(3)})),vol:volAt('ep',20*Math.log10(q.level*keep)+TUNEUP-4),ks:q.ks,share:+q.share.toFixed(2)}:({name:q.tune?'Melody':q.name,slot:'rebuilt',program:q.one?81:89,notes:q.notes.map(n=>q.tune?{...n,v:+(n.v**.5).toFixed(3)}:{...n}),vol:100,ks:q.ks,share:+q.share.toFixed(2),timbre:{...q.sound.timbre,...(q.tune&&q.sound.timbre.side?{side:q.sound.timbre.side.map(x=>Math.max(.6,x))}:{}) /* a tune stands in the middle */,gain:+(q.level*2.5*keep*(q.tune&&!oscOf(q)?10**(TUNEUP/20):1) /* the oscillators with their clear start add those dB themselves: as loud as in clip 97, which Dary picked *//Math.sqrt(1+oscOf(q)**2)).toPrecision(3),...(oscOf(q)?{osc:oscSet(oscOf(q),drvOf(q)),mod:modSet(modOf(q))}:{}),...(q.fl&&q.sweep?{sweep:{...q.sweep}}:{})}}))}
   /* the app's oscillators under a synth's rebuilt sound, 0 to 2, and how hard they are driven, 0 to 1 (src/ownsound.js, osc). On by itself for what is called a synth or sounds like several oscillators */
   const TUNEUP=6,tuneBy=q=>st.tune?.[q.ks[0]]||'synth',playedTune=k=>{const q=(st.pt?.L||[]).find(q=>q.ks.includes(k)&&q.tune);return q?tuneBy(q):null};
   const oscOf=q=>st.osc?.[q.ks[0]]??(q.strum||q.tune&&tuneBy(q)!=='synth'?0:q.tune||q.thick||/synth|pad\b/i.test(q.ks.map(tName).join(' '))?1.4:0),drvOf=q=>st.drv?.[q.ks[0]]??.45,modOf=q=>st.mod?.[q.ks[0]]??1,playedMod=k=>{const q=(st.pt?.L||[]).find(q=>q.ks.includes(k));return q&&oscOf(q)?modOf(q):null},playedDrv=k=>{const q=(st.pt?.L||[]).find(q=>q.ks.includes(k));return q&&oscOf(q)?drvOf(q):null},playedOsc=k=>{const L=(st.pt?.L||[]).filter(q=>q.ks.includes(k));return L.length?Math.max(...L.map(oscOf)):null};
   const playedSweep=k=>{const q=(st.pt?.L||[]).find(q=>q.ks.includes(k));return q?.fl?q.sweep:null};
   const playedAs=k=>{const L=(st.pt?.L||[]).filter(q=>q.ks.includes(k));return L.length?{notes:L.reduce((a,q)=>a+q.notes.length,0),share:L[0].share,gaps:L[0].gaps||[],strum:L.some(q=>q.strum),with:L[0].ks.filter(x=>x!==k).map(tName)}:null};
   const singing=async n=>{const u=st.stems.jobUrl;if(u)try{const r=await fetch(u+'vocals.flac');if(/flac/.test(r.headers.get('content-type')||''))return new File([await r.arrayBuffer()],n+' (singing).flac',{type:'audio/flac'})}catch(e){}return new File([toWav(st.stems.vocals)],n+' (singing).wav',{type:'audio/wav'})}; /* the small copy when the helper has one */
   async function record(){const A=st.A;if(!A)return;const was=playing,at=pos;quiet();
    if(isRec()){const ps=$('preset');if(st.set!=='recipe'){ps.value=RECIPE.genre;ps.dispatchEvent(new Event('change',{bubbles:true}));api.songMixSet(RECIPE.mix)}window.__p16.set({bon:{harp:false,harpb:false,vox:false,bass:true,ep:true,gtr:true,gtrb:true}});st.set='recipe'}
    bandSet();const g=api.genreSet(),on=isRec()?RECIPE.on:g.on.filter(id=>/^(bass|gtrb?|ep)$/.test(id)&&g.snd[id]),mute=resting(),own=st.own,x=own?own.mono:st.S.vocals,vAt=own?own.at:0,db=x?sungDb(x):-99,ons=x&&db>-50?starts(x).map(([t,v])=>[t+vAt,v]):null;
    const plan=planOf(A,st.S,ons);if(st.follow===false)plan.hold=[];const quietDrums=A.loud<.5,late=quietDrums&&ons?Math.max(-.03,Math.min(.05,plan.lag||0)):0; /* without drums to go by, the beat is laid where the singer's vowels are */
    const take=api.bandTake({chords:A.chords,keys:A.keys,minor:A.minor,cuts:plan.cuts,hold:b=>plan.hold.some(h=>b>=h.a&&b<h.z),on,pat:isRec()?RECIPE.pat:null,lick:answerAt(ons,A,plan)??undefined});
    /* how the song itself is played: the band takes over its strokes, accents and rests. A song with drums that can hardly be heard has nothing to read, there the band keeps its own pattern */
    if(A.beatT&&st.au&&!st.feel){st.feel=feelOf(st.au,A.beatT,A.chords.length,plan.cuts);const x=st.guitar22||st.au.other;st.feel.lead=x?leadLine(x,A.beatT,A.chords.length,{key:A.key,minor:A.minor,chords:A.chords}).line:[]}const F=A.beatT&&st.feelOn!==false?st.feel:null,T=F?applyFeel(take,A,F,{on,guitars:st.guitars,note:(b,s,d)=>bassNote(st.au.bass,timeAt(A.beatT,b*4+s/4),d/4*60/A.bpm)}):take;
    const cents=centsOf(own?x:st.S.other||st.S.mix||x),bal=balanceOf(Object.fromEntries(['vocals','drums','bass','other'].filter(k=>st.S[k]).map(k=>[k,sungDb(st.S[k])])),[]),vols=F?balanceOf(Object.fromEntries(['vocals','drums','bass','other'].filter(k=>st.S[k]).map(k=>[k,sungDb(st.S[k])])),on.filter(x=>!mute.has(x))):null,so=songOf(A,plan,T,{vols,lead:F&&st.leadOn!==false?F.lead:null,on,snd:g.snd,late,guitars:st.guitars,early:isRec()?RECIPE.early:null,name:st.name.replace(/\.[^.]+$/,''),tune:Math.abs(cents)>=5?cents:0});st.plan=plan;for(const p of so.parts)if(mute.has(p.line?'gtr':p.slot))p.slot='off'; /* the recording's own track plays that instead; the notes stay, for MIDI and to switch on */
    /* the band's drums and bass next to the recording's own tracks: they take the tone and the level of the ones they replace (src/songtone.js) */
    const near=F&&so.parts.some(p=>p.slot==='drums'||p.slot==='bass')&&lines().some(t=>useOf(t)!=='band');if(near){so.bandTone=true;if(!st.src||st.src.lift!==vols.keep){st.src={};for(const k of ['drums','bass'])if(st.stems[k])st.src[k]=st.stems[k];Object.defineProperty(st.src,'lift',{value:vols.keep})}
     for(const p of so.parts)if((p.slot==='drums'||p.slot==='bass')&&st.src[p.slot]){p.srcKey=p.slot;p.vol=100;const t=st.tone?.[p.slot];if(t)p.tone=t}}
    so.parts.push(...await played((vols||bal).keep));
    if(song?.name!==so.name)api.timesClear?.(); /* another song: every channel at the song's own tempo and place. Recorded again after a change: kept */
    window.__songFile.set({song:so,label:`${so.name} · ${NMS[A.key]} ${A.minor?'minor':'major'} · ${Math.round(A.bpm)} BPM · ${fmt(A.dur)}`});const mine=song;if(near){SRCS=st.src;SRCO=song;renderParts()}await bedSet(await bedList((vols||bal).keep));if(song!==mine)return;
    if(db>-50){const vol=st.voxVol??vols?.vox??100; /* the singer about as far in front as in the version Dary liked */
     const f=own?own.file:st.vfile||(st.vfile=await singing(so.name));await vocFile(f,{at:vAt,vol,gain:!own&&st.voxVol==null&&lines().some(t=>useOf(t)!=='band')?(vols||bal).keep:0,on:st.vox!==false,norm:true,data:own?own.data:st.vdata});if(song!==mine)return;if(VOC.file){if(own)own.data=VOC.file.data;else st.vdata=VOC.file.data}}
    window.__p16last='song';st.instDone=true;pos=Math.min(at,len);if(was)play()}
   /* singing of your own (the vocals on a file of their own, untouched) instead of the split track: it is laid where the same singing is in the song */
   async function ownVox(f){st.busy=true;paint();say('Finding where the vocals belong in the song…');try{const buf=await api.ctx().decodeAudioData(await f.arrayBuffer()),mono=await mono11(buf),o=offsetOf(st.S.vocals||st.S.mix||await mono11(st.buf),mono);
     st.own={file:f,mono,at:o.conf>=.15?+o.at.toFixed(4):0,sure:o.conf>=.15};st.voxVol=null;await record();st.busy=false;paint();say(st.own.sure?`${f.name} is laid where the same singing is in the song.`:`${f.name} does not sound like the singing in this song, so it starts where the song starts. Move it with Vocals start under Play a song.`)}
    catch(e){console.warn('own vocals',e);st.busy=false;paint();say('That vocals file could not be opened. Try WAV, FLAC or MP3.')}}
   async function bandPlay(){if(!st.A)return;stopSrc();if(!st.instDone||!song?.bandTake)await record();if(playing)stop();if(pos>=len-.5)pos=0;play()}
   async function setGenre(v){const ps=$('preset');if(!ps||!v)return;st.style=v;st.set=v;const was=playing;if(playing)stop();if(v!=='recipe'){ps.value=v;ps.dispatchEvent(new Event('change',{bubbles:true}))}else st.set='';await new Promise(r=>setTimeout(r,60));await record();if(was&&!playing)play();paint()}
   const stopSrc=()=>{try{st.src?.stop()}catch(e){}st.src=null;if(st.pvi){clearInterval(st.pvi);st.pvi=0;clearTimeout(st.pv);TONE.stop();if(!playing)api.useSlots?.([])}clearInterval(st.onT);st.on=null;mark()};
   /* Listen buttons: one click starts, the next click stops (Dary, Dec 25: "klick på knappen ska starta och stoppa lyssningen"). The button that sounds says Stop; only one sounds at a time */
   const mark=()=>B.querySelectorAll('[data-w^="hear"]').forEach(b=>{const on=st.on===b.dataset.w+':'+(b.dataset.k||'');if(on===!!b.dataset.t0)return;if(on){b.dataset.t0=b.textContent;b.textContent=b.textContent.replace('▶','■').replace('Listen','Stop')}else{b.textContent=b.dataset.t0;delete b.dataset.t0}b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
   const quiet=()=>{stopSrc();if(playing)stop()};
   const hear=(b,go)=>{const key=b.dataset.w+':'+(b.dataset.k||''),was=st.on===key;quiet();if(was)return;go();st.on=key;mark();const t0=performance.now();st.onT=setInterval(()=>{if(performance.now()-t0>(b.dataset.w==='hearTrack'?20000:700)&&!st.src&&!st.pvi&&!playing&&!(isB()&&!st.instDone))stopSrc()},200)};
   const playBuf=(b,from=0,dur=8,lift=1)=>{stopSrc();if(!b)return;api.init();const ac=api.ctx();ac.resume();const s=ac.createBufferSource();s.buffer=b;const g=ac.createGain();g.gain.value=.9*bufGain(st.buf)*lift; /* a weak track is lifted while you listen to it alone */s.connect(g);g.connect(api.out?.()||ac.destination);s.start(ac.currentTime+.05,Math.min(from,Math.max(0,b.duration-1)),dur);st.src=s;s.onended=()=>{if(st.src===s)st.src=null}};
   const prevPart=(i,from=0,dur=8)=>{stopSrc();if(playing)stop();const p0=song?.parts[i];if(!p0)return;const p=p0.slot==='off'?{...p0,slot:'harp'}:p0; /* a part that is switched off still lets you hear its notes */api.init();const ac=api.ctx();ac.resume();api.preload();if(p.snd)api.prepSnd?.(p.slot,p.snd);api.useSlots?.([p.slot==='choir'?'vox':p.slot]);applyVol(i);if(toneOn()&&p.tone)TONE.start([p],()=>null,()=>null);const T=ac.currentTime+.15;
    const N=p.notes.filter(n=>n.t>=from&&n.t<=from+dur).sort((a,b)=>a.t-b.t);let q=0; /* a little ahead at a time, so Stop stops */
    const feed=()=>{while(q<N.length&&T+N[q].t-from<ac.currentTime+.4){const n=N[q++],t=Math.max(ac.currentTime,T+n.t-from);if(p.slot==='drums'){const tr=GM[n.m];if(tr)api.drum(tr,t,n.v)}else if(p.slot==='rebuilt')TPL.play(p.timbre,n.m,t,n.d,n.v,api.partNode('p'+i));else if(SYNS.has(p.slot))api.synthNote?.(p.slot,n.m,t,n.d,n.v,i,null,polyOf(p),p.patch&&p.patchKind===p.slot?p.patch:null);else api.note(p.slot,n.m,t,n.d,n.v,p.snd,i)}};feed();
    clearTimeout(st.pv);const me=st.pvi=setInterval(()=>{feed();if(ac.currentTime>T+dur+1&&st.pvi===me){clearInterval(me);st.pvi=0;if(!playing){api.useSlots?.([]);TONE.stop()}}},100)};
   /* where a Listen button starts: a split track where it really plays (the first second at half its usual strength), a part at its first note. Before, the split tracks started in the last,
      silent second of the song when no notes had been read yet (Dary, Dec 25: "inget ljud från listen"), and an instrument that comes in late gave silence too */
   const loudStart=b=>{if(!b)return 0;if(b.__ls!=null)return b.__ls;const d=b.getChannelData(0),n=Math.floor(b.sampleRate/2),e=[];for(let i=0;i+n<=d.length;i+=n){let x=0;for(let j=i;j<i+n;j+=4)x+=d[j]*d[j];e.push(Math.sqrt(x*4/n))}
    const lim=.5*([...e].sort((x,y)=>x-y)[Math.floor(e.length*.9)]||0),k=e.findIndex((x,i)=>x>0&&x>=lim&&(e[i+1]??x)>=lim);return b.__ls=Math.max(0,(k<0?0:k)*.5-.3)};
   const partStart=p=>Math.max(0,(p?.notes[0]?.t??0)-.2);
   const up=n=>n[0].toUpperCase()+n.slice(1),heardAs=t=>{const h=st.heard?.[t.k];return h?.sure?h.name:t.name}; /* what the split called it, or the name the user gave a track like it in another song (tools/stems/instrument_id.py) */
   const tName=k=>{if(st.names?.[k])return st.names[k];const T=st.stems?.tracks,t=T?.find(t=>t.k===k);if(!t)return LBL[k]||k;const n=heardAs(t),same=T.filter(q=>!st.names?.[q.k]&&heardAs(q)===n);return up(n)+(same.length>1&&same.indexOf(t)?' '+(same.indexOf(t)+1):'')};
   const listenIn=async()=>{const S=st.stems;if(!S?.tracks||!S.jobUrl)return;st.heard=null;try{const a=await fetch(S.jobUrl+'heard');if(!a.ok)throw new Error('heard '+a.status);const h=await a.json();if(st.stems===S&&h&&!h.error){st.heard=h;heardShow()}}catch(e){console.warn('which instrument',e)}};
   const teachAs=(k,name)=>{const j=/job\/([^/]+)\//.exec(st.stems?.jobUrl||'')?.[1];if(j)fetch(`stems-api/taught?job=${encodeURIComponent(j)}&k=${encodeURIComponent(k)}&name=${encodeURIComponent(name)}`,{method:'POST'}).catch(()=>{})};
   const heardShow=()=>{for(const t of st.stems?.tracks||[]){const n=document.querySelector(`#wzWin [data-hn="${t.k}"]`),f=document.querySelector(`#wzWin [data-w="tname"][data-k="${t.k}"]`);if(n)n.innerHTML=heardNote(t);if(f&&f!==document.activeElement)f.value=tName(t.k)}}; /* only these, so that a track being listened to keeps playing */
   const setName=(k,v)=>{if((st.names[k]||'')===v)return;if(v)st.names[k]=v;else delete st.names[k];teachAs(k,v);try{const a=JSON.parse(localStorage.pulse16trackNames||'{}');delete a[st.name];a[st.name]=st.names;for(const x of Object.keys(a).slice(0,-30))delete a[x];localStorage.pulse16trackNames=JSON.stringify(a)}catch(x){}if(BED.has()&&BED.tracks().some(t=>t.k===k)){BED.tracks().find(t=>t.k===k).name=tName(k);bedUi();mixStrips()}};
   const heardNote=t=>{const h=st.heard?.[t.k];if(!h||st.names?.[t.k])return '';if(h.sure)return h.taught?`like a track you named before (the split called it ${esc2(t.name)})`:'✓ sure';return `Not sure: ${[...new Set([t.name,...h.or])].slice(0,4).map(n=>`<button type="button" class="btn sm" data-w="isA" data-k="${t.k}" data-v="${esc2(n)}">${esc2(up(n))}</button>`).join(' ')}`};
   const esc2=esc,LBL={vocals:'Vocals / lead',bass:'Bass',drums:'Drums',other:'Other instruments',guitar:'Guitar',piano:'Piano'};
   const say=t=>{const el=B.querySelector('.wz-now');if(el&&t)el.textContent=t};
   function paint(){const i=st.step,STEPS=isB()?STEPSB:isO()?STEPSO:STEPS0;
    B.innerHTML=`<div class="wz-top"><button type="button" class="btn y" data-w="auto">${st.auto?'■ Stop showing':'▶ Show me'}</button><span class="wz-tell">${st.auto?'Showing you every step…':'Show me does every step by itself, with '+(st.file?'your song':'an example song')+', and tells you what happens.'}</span></div>
     <ol class="wz-steps">${STEPS.map(([t,d],k)=>`<li class="${k+1<i?'done':k+1===i?'on':''}"><b>${k+1}. ${t}</b><small>${d}</small>${k+1===i?`<div class="wz-body">${body(i)}</div>`:''}</li>`).join('')}</ol>`;
    B.querySelectorAll('select[data-w="snd"]').forEach(e=>{const p=song?.parts[+e.dataset.k],v=p?.slot==='drums'?$('kit').value:p?.snd||$(SRC[p?.slot])?.value;if([...e.options].some(o=>o.value===v))e.value=v});mark()}
   function body(i){const nx=(t='Next',dis)=>`<button type="button" class="btn y" data-w="next"${dis||st.busy?' disabled':''}>${t} →</button>`,now=`<p class="wz-now" role="status" aria-live="polite"></p>`;
    if(i===1)return `<div class="wz-row"><button type="button" class="btn" data-w="file">Choose a WAV/MP3…</button><span>${st.file?esc2(st.name):'No song chosen'}</span>${st.buf?'<button type="button" class="btn sm" data-w="hearMix">▶ Listen</button>':''}</div><div class="wz-row wz-sw"><span>Make:</span><button type="button" class="btn sm${isO()?' on':''}" data-w="mode" data-v="own" title="The song's own bass line, chords, drum beat and melody, cleaned up and played in time by recorded instruments. Can be saved as MIDI">My version (its own notes, well played)</button><button type="button" class="btn sm${isB()?' on':''}" data-w="mode" data-v="band" title="The tempo, the key and the chords are read from the song, and the app's own band records them with a steady beat. The original singing is kept on top. Can be saved as a song and as MIDI">The real singing, and the app's band</button><button type="button" class="btn sm${st.mode==='notes'?' on':''}" data-w="mode" data-v="notes" title="Every note heard in every track is played again, each track with its own sampled sound. Slow, and often messy">Note by note</button></div>${st.allOk?`<label class="chk" title="Without this every instrument that is in the song gets a track of its own: lead and backing vocals, kick, snare, bass, guitars, synth, organ, strings…"><input type="checkbox" data-w="quick"${st.quick?' checked':''}> Quick split: only vocals, drums, bass and the rest (a few minutes instead of 5 to 10 times the length of the song)</label>`:(isO()||isB())&&st.hqOk?`<label class="chk"><input type="checkbox" data-w="hq"${st.hq?' checked':''}> ${isB()?'The cleanest singing':'Guitar and piano on tracks of their own'} (the cleanest split; slow, about 13 times the length of the song)</label>`:''}${now}${nx('Next: split it',!st.buf)}`;
    if(i===2&&!st.stems&&!st.busy&&st.allOk&&!st.quick)return `${now}<p class="wz-note">Press Next and every instrument in the song gets a track of its own. This is slow, about 5 to 10 times the length of the song, and shows how far it is. You can play and work in the app meanwhile. A split made before is used again at once.</p>${nx('Split it')}`;
    if(i===2)return `${now}${st.stems?.tracks?`<p class="wz-res"><b>${st.stems.tracks.length} tracks.</b> Together they are exactly the recording. Where it says "Not sure", listen and pick what it is, or type a name. What you pick is remembered, and a track like it in your next songs gets that name.</p><div class="wz-list">${st.stems.tracks.map(t=>`<div class="wz-it"><span><input type="text" data-w="tname" data-k="${t.k}" value="${esc2(tName(t.k))}" maxlength="30" aria-label="Name of the track"></span><button type="button" class="btn sm" data-w="hearTrack" data-k="${t.k}">▶ Listen</button><small>${t.db<-24?'weak, can hold leftovers of other tracks':t.plays<.3?'in a small part of the song':''}</small><small data-hn="${t.k}">${heardNote(t)}</small></div>`).join('')}</div>`:st.stems?`<div class="wz-list">${Object.keys(st.stems).map(k=>`<div class="wz-it"><span>${esc2(LBL[k]||k)}</span><button type="button" class="btn sm" data-w="hearStem" data-k="${k}">▶ Listen</button></div>`).join('')}</div>`:st.busy?'':((isB()||isO())&&!st.hq?`<p class="wz-note">Press Next and the song is quickly split into vocals, bass, drums and the rest. A few minutes for a whole song; a split made before is reused at once.</p>`:`<p class="wz-note">Press Next and the song is split into up to 6 tracks (vocals, drums, bass, guitar, piano, other) with the cleanest separation installed. It can take several minutes; a split made before is reused at once.</p>`)}${nx(st.stems?(isB()?'Next: find the chords':isO()?'Next: read the music':'Next: find the notes'):'Split it',false)}`;
    if(i===3&&isB()){const A=st.A;return `${now}${A?`<p class="wz-res"><b>${Math.round(A.bpm)} BPM · ${NMS[A.key]} ${A.minor?'minor':'major'} · ${A.chords.length} bars</b><br>${esc2(chordSummary(A.chords))}</p><div class="wz-row"><button type="button" class="btn sm" data-w="hearMix">▶ The original</button></div>${fixes()}`:st.busy?'':'<p class="wz-note">Press Next: the tempo, where the bars start, the key and the chord of every bar are read from the tracks (under a minute).</p>'}${nx(A?'Next: the band records it':'Find tempo, key and chords')}`}
    if(i===4&&isB()){const ps=$('preset'),hv=!!VOC.file&&!!song?.bandTake,sty=st.style??'recipe',H=st.plan?.hold||[],bg=!!st.plan?.big,tick=(w,on,t,h)=>`<label class="chk" title="${h}"><input type="checkbox" data-w="${w}"${on?' checked':''}> ${t}</label>`;
     return `${now}${st.instDone?`<div class="wz-row"><label class="ctl inl"><span>Band</span><select data-w="genre"><option value="recipe"${sty==='recipe'?' selected':''}>Rock with Hammond (guitars in the choruses)</option>${ps?[...ps.options].map(o=>`<option value="${esc2(o.value)}"${o.value===sty?' selected':''}>${esc2(o.text)}</option>`).join(''):''}</select></label>
      <button type="button" class="btn y" data-w="hearMine">▶ Listen</button></div>
      <div class="wz-row">${tick('vox',hv&&vocOn(),'The original singing','The singing of the recording plays on top of the band')}<input type="range" min="0" max="250" value="${$('songVoxVol').value}" data-w="voxVol" aria-label="Volume of the singing" title="Volume of the singing"${hv?'':' disabled'}><button type="button" class="btn sm" data-w="ownVox" title="If you have the singing as a file of its own, it sounds better than singing split out of the song. It is used as it is, and laid in the right place by itself">${st.own?'Change your own vocals file…':'Use your own vocals file…'}</button>${st.own?`<small>${esc2(st.own.file.name)}</small><button type="button" class="btn sm" data-w="splitVox">Use the split track</button>`:'<small>split from the song</small>'}</div>
      ${lines().length?`<div class="wz-list">${lines().map(t=>{const u=useOf(t);return `<div class="wz-it"><span>${esc2(tName(t.k))}</span><span class="wz-sw"><button type="button" class="btn sm${u==='midi'?' on':''}" data-w="use" data-v="midi" data-k="${t.k}" title="The notes that are played in the track, played again with the track's own sound rebuilt. Nothing of the recording is used: you can change notes, tempo and instrument">Notes (MIDI)</button><button type="button" class="btn sm${u==='rec'?' on':''}" data-w="use" data-v="rec" data-k="${t.k}" title="The track exactly as it sounds in the recording">From the recording</button><button type="button" class="btn sm${u==='band'?' on':''}" data-w="use" data-v="band" data-k="${t.k}" title="Played by the app's band. ${t.g==='drums'||t.g==='bass'?'It follows the strokes and notes of the recording':'It plays the chords'}">The band</button></span>${u==='midi'?(q=>q?`<small>${q.notes} notes, ${q.share>=.8?'read well':'read in part: some of the sound is missing'}${q.gaps.length?`. Not all of it is played at ${q.gaps.slice(0,4).map(g=>fmt(g[0])+' to '+fmt(g[1])).join(', ')}${q.gaps.length>4?' and more':''}`:''}${q.with.length?`. Played as one instrument with ${esc2(q.with.join(', '))}: the split had broken it in pieces`:''}${q.strum?`${q.with.length?'. ':'<br>'}Strummed: read stroke by stroke, down and up, in time with the drums`:''}</small>${playedTune(t.k)?`<label class="ctl inl" title="The app found the song's melody in this track. It is played a little louder than in the recording"><span>Melody played by</span><select data-w="tune" data-k="${t.k}" aria-label="What plays the melody">${[['synth','A synth'],['organ','A Hammond organ'],['own','Its own sound']].map(([v,n])=>`<option value="${v}"${playedTune(t.k)===v?' selected':''}>${n}</option>`).join('')}</select></label>`:''}<label class="chk" title="The sound swells and sweeps slowly, as through a flanger pedal. The speed and the width that come closest to the recording are found by themselves"><input type="checkbox" data-w="sweep" data-k="${t.k}"${playedSweep(t.k)?' checked':''}> Flanger</label>${playedSweep(t.k)?`<label class="ctl inl" title="How fast the flanger sweeps. The app can only come near the recording's speed, so set it by ear"><span>Sweep</span><input type="range" min="5" max="300" value="${Math.round((playedSweep(t.k).rate||.4)*100)}" data-w="sweepRate" data-k="${t.k}" aria-label="Flanger speed for ${esc2(tName(t.k))}"></label>`:''}<label class="ctl inl" title="The app's own oscillators under this sound: six saws a little out of tune and a soft octave below, in the track's own colour. Makes a thin synth thicker. 0 is off"><span>Oscillators</span><input type="range" min="0" max="200" value="${Math.round((playedOsc(t.k)||0)*100)}" data-w="osc" data-k="${t.k}" aria-label="Oscillators under ${esc2(tName(t.k))}"></label>${playedDrv(t.k)!=null?`<label class="ctl inl" title="Overdrive on every note: rawer and with more bite. 0 is clean"><span>Drive</span><input type="range" min="0" max="100" value="${Math.round(playedDrv(t.k)*100)}" data-w="drv" data-k="${t.k}" aria-label="Drive of ${esc2(tName(t.k))}"></label><label class="ctl inl" title="Slow movement: the filter opens and closes and the pitch leans a little. 0 is still"><span>Modulation</span><input type="range" min="0" max="200" value="${Math.round(playedMod(t.k)*100)}" data-w="mod" data-k="${t.k}" aria-label="Modulation of ${esc2(tName(t.k))}"></label>`:''}`:st.pt?'<small class="wz-miss">Not played: no notes were found in it. Choose From the recording if it should be heard</small>':'')(playedAs(t.k)):''}${u==='rec'?'<small>the recording\'s own sound</small>':''}${u==='rec'?`<input type="range" min="0" max="250" value="${st.bvol[t.k]??100}" data-w="bedVol" data-k="${t.k}" aria-label="${esc2(tName(t.k))} volume">`:''}</div>`}).join('')}</div>`:''}
      ${H.length||st.follow===false?tick('follow',st.follow!==false,`Drums rest and the band follows the singer where the tempo sinks${H.length?` (bar ${H.map(h=>h.a+1+'–'+h.z).join(', ')})`:''}`,'The singer slows down there while the beat goes on. Untick to keep the beat all through'):''}
      ${bg&&(sty==='recipe'||/gtr/.test(song?.parts.map(p=>p.slot).join())&&song?.parts.some(p=>p.slot==='ep'))?tick('gtrs',st.guitars!=='all','Guitars only in the big parts','The guitars come in where the song itself grows. Untick to have them all through'):''}
      <p class="wz-note">Change the band while it plays. The song is also under Play a song, with every part in the mixer.</p>`:st.busy?'':'<p class="wz-note">Press Next and the band records the song. It takes a few seconds.</p>'}${nx(st.instDone?'Next: listen':'Let the band record it')}`}
    if(i===4&&isO()&&st.instDone&&song){const V=(p,k,v,l,on)=>p.vers?.[v]?`<button type="button" class="btn sm${on?' on':''}" data-w="ver" data-v="${v}" data-k="${k}">${l}</button>`:'';
     return `${now}<div class="wz-list">${song.parts.map((p,k)=>{const src=$(SRC[p.slot]),pick=src&&!p.sampled&&!p.patch;return `<div class="wz-it"><span>${esc2(p.name)}</span>${p.srcKey&&SRCS?.[p.srcKey]?`<button type="button" class="btn sm" data-w="hearSrc" data-k="${k}">▶ Original</button>`:''}<button type="button" class="btn sm" data-w="hearPart" data-k="${k}">▶ Yours</button>${pick?`<select data-w="snd" data-k="${k}" aria-label="${esc2(p.name)}: instrument">${src.innerHTML}</select>`:p.slot==='off'&&p.fromVox?'<small>the original singing plays instead</small>':''}${p.vers?.band?`<span class="wz-sw">${V(p,k,'band','Recorded instrument',!p.sampled&&!p.patch)}${V(p,k,'orig','Sampled from the song',p.sampled)}${V(p,k,'syn','Synth',!!p.patch)}</span>`:''}</div>`}).join('')}</div>
      ${VOC.buf?`<label class="chk"><input type="checkbox" data-w="keepVox"${vocOn()?' checked':''}> Keep the original singing</label>`:''}
      ${song.well?`<label class="chk" title="An equalizer and a level on each part, found by comparing it with its own track in the recording. Untick to hear the instruments as they are"><input type="checkbox" data-w="tone"${toneOn()?' checked':''}> Same tone and balance as the recording</label>`:''}
      <div class="wz-row"><button type="button" class="btn y" data-w="hearMine">▶ Play all</button><button type="button" class="btn" data-w="stopAll">■ Stop</button><button type="button" class="btn sm" data-w="alt" title="Also make an instrument from each track's own sound, and a matched synth, to compare with. Takes a few minutes">Try sounds made from the song itself…</button></div>${nx('Next: listen')}`}
    if(i===3)return `${now}${isO()&&song?.well&&st.notesDone?`<p class="wz-res"><b>${Math.round(song.bpm)} BPM · ${NMS[song.well.key]} ${song.well.minor?'minor':'major'} · ${song.well.bars} bars</b><br>${esc2(chordSummary(harmChords(song,song.pickup||0)||[]))}</p>`:''}${song&&st.notesDone?`<div class="wz-list">${song.parts.map((p,k)=>`<div class="wz-it"><span>${esc2(p.name)} <small>${p.notes.length} notes</small></span>${p.srcKey&&SRCS?.[p.srcKey]?`<button type="button" class="btn sm" data-w="hearSrc" data-k="${k}">▶ Original track</button>`:''}<button type="button" class="btn sm" data-w="hearPart" data-k="${k}"${p.notes.length?'':' disabled'}>▶ The notes</button></div>`).join('')}</div>`:st.busy?'':'<p class="wz-note">Press Next and each track is turned into notes.</p>'}${nx(st.notesDone?'Next: instruments':'Find the notes')}`;
    if(i===4)return `${now}${st.instDone?`<div class="wz-list">${song.parts.map((p,k)=>p.drum||p.slot==='drums'?`<div class="wz-it"><span>${esc2(p.name)} <small>the drum kit plays it</small></span><button type="button" class="btn sm" data-w="hearPart" data-k="${k}">▶ Listen</button></div>`:!p.notes.length?'':`<div class="wz-it"><span>${esc2(p.name)} <small>${p.sampled?'its original sound, sampled':p.patch?'a matched synth':'an instrument from the band'}</small></span>${p.srcKey&&SRCS?.[p.srcKey]?`<button type="button" class="btn sm" data-w="hearSrc" data-k="${k}">▶ Original</button>`:''}<button type="button" class="btn sm" data-w="hearPart" data-k="${k}">▶ Yours</button>${p.vers?.orig&&p.vers?.syn?`<span class="wz-sw"><button type="button" class="btn sm${p.sampled?' on':''}" data-w="ver" data-v="orig" data-k="${k}">Original sound</button><button type="button" class="btn sm${p.sampled?'':' on'}" data-w="ver" data-v="syn" data-k="${k}">Synth</button></span>`:''}</div>`).join('')}</div>`:st.busy?'':'<p class="wz-note">Press Next: each track becomes an instrument from its own sound (and a matched synth to compare with). A few minutes.</p>'}${nx(st.instDone?'Next: listen':'Make the instruments')}`;
    if(i===5)return `${now}<div class="wz-row"><button type="button" class="btn" data-w="hearMix">▶ Original</button><button type="button" class="btn" data-w="hearMine">▶ Your version</button><button type="button" class="btn" data-w="stopAll">■ Stop</button></div><p class="wz-note">Not right yet? ${isO()?'Go back to step 4 and change an instrument.':'Go back to step 4 and switch a track between its original sound and the synth.'}</p>${nx('Next: save')}`;
    return `${now}<div class="wz-row"><button type="button" class="btn y" data-w="save">Save my version…</button>${song?'<button type="button" class="btn" data-w="midi" title="All parts, with the tempo and bar lines of the recording">Save as MIDI</button>':''}<button type="button" class="btn" data-w="again">Start again with another song</button></div>${isB()&&st.stems?.tracks?st.gone?'<p class="wz-note">The split tracks are removed from this computer. The song has its notes, its sounds and the singing in itself. Split it again if you want to change what a track is.</p>':`<div class="wz-row"><button type="button" class="btn sm" data-w="forget"${st.instDone?'':' disabled'} title="The split of this song on this computer is not needed once the song is recorded: the song has its notes, its sounds and the singing in itself. Your own WAV or MP3 is never touched">Remove the split tracks from this computer</button><small>frees disk space; your own file is never touched</small></div>`:''}`}
   /* put right by hand: what a listener hears at once and a program can get wrong */
   function fixes(){const A=st.A,opt=c=>['–',...NMS.flatMap(n=>[n,n+'m'])].map((n,i)=>`<option value="${i}"${(c?1+c.root*2+(c.q==='min'?1:0):0)===i?' selected':''}>${n}</option>`).join('');
    return `<div class="wz-row"><span>Not right?</span><button type="button" class="btn sm" data-w="fixT" data-v=".5" title="The beat was counted twice as fast as it is">Half tempo</button><button type="button" class="btn sm" data-w="fixT" data-v="2" title="The beat was counted half as fast as it is">Double tempo</button><button type="button" class="btn sm" data-w="fixB" data-v="-1" title="The bars start one beat earlier">◀ Bars one beat earlier</button><button type="button" class="btn sm" data-w="fixB" data-v="1" title="The bars start one beat later">Bars one beat later ▶</button></div>
     <details class="wz-chd"${st.chd?' open':''}><summary>The chord of every bar</summary><div class="wz-chs">${A.chords.map((c,b)=>`<label title="Bar ${b+1}, ${fmt(A.barT[b])}"><small>${b+1}</small><select data-w="fixC" data-k="${b}" aria-label="Chord of bar ${b+1}">${opt(c)}</select></label>`).join('')}</div></details>`}
   const setVer=(p,v)=>{const o=p.vers?.[v];if(!o)return;if(v==='band'){p.slot=o.slot;p.snd=o.snd;p.sampled=0;delete p.patch;delete p.patchKind}else if(v==='orig'){p.slot=o.slot;p.snd=o.snd;p.sampled=1;delete p.patch;delete p.patchKind}else{p.slot=o.slot;p.patchKind=o.slot;p.patch=o.patch;p.patchDist=o.dist;delete p.snd;p.sampled=0}renderParts()};
   async function run(i){if(st.busy)return;st.busy=true;paint();try{
     if(i===2){api.init();if(await stemsAvailable()){const h=await fetch('stems-api/health',{cache:'no-store'}).then(r=>r.json()).catch(()=>null),all=!!h?.all&&!st.quick,hq=!all&&!!h?.hq&&!st.quick&&(!isO()&&!isB()||st.hq); /* every instrument on a track of its own (Dary, Dec 26: "minst sex spår men upp till alla möjliga"); an older helper: 6 tracks */
      say(all?'Splitting the song into all its instruments…':hq?'Splitting the song into 6 tracks with the cleanest separation (slow: about 5 times the song length, at low priority so playback keeps running)…':'Splitting the song into tracks…');st.gone=false;st.stems=await separate(api.ctx(),st.buf,t=>say(t),all?'all':hq?'hq':'',all&&isB());st.use={};st.sw={};st.osc={};st.drv={};st.mod={};st.tune={};st.bvol={};st.tone=st.src=null;st.files={};listenIn();try{st.names=JSON.parse(localStorage.pulse16trackNames||'{}')[st.name]||{}}catch(e){st.names={}}}else{st.stems=null;say('The stem helper is not running, so the whole song is used without splitting (start Pulse 16 with its desktop shortcut to get it).');st.noSplit=1}}
     if(i===3&&isB()){say('Finding the tempo, key and chords…');await new Promise(r=>setTimeout(r,30));await findChords();st.notesDone=true;say('')}
     else if(i===3){if(st.stems)await load({name:st.name},{stems:st.stems,mix:st.buf,key:'wz:'+st.name+':'+st.buf.length+(isO()?st.hq?':hq':':q':''),raw:!isO()});else await load(st.file);if(isO()&&song?.well)await toneMatch(say).catch(e=>console.warn('tone',e));st.notesDone=!!song}
     if(i===4&&isB()){say('The band records the song…');await new Promise(r=>setTimeout(r,30));await record();if(song?.bandTone&&!st.tone){await toneMatch(say).catch(e=>console.warn('tone',e));st.tone=Object.fromEntries(song.parts.filter(p=>p.tone).map(p=>[p.slot,p.tone]));say('')}}else if(i===4&&isO())st.instDone=true;else if(i===4){await synthVersion(true);st.instDone=true}
    }catch(e){say('Something went wrong: '+(e.message||e))}finally{st.busy=false}paint()}
   const fileIn=document.createElement('input');fileIn.type='file';fileIn.accept='audio/*,.wav,.mp3,.flac,.ogg,.m4a';fileIn.hidden=true;X.W.append(fileIn);
   const useFile=async f=>{api.init();st.file=f;st.name=f.name;say('Opening '+f.name+'…');try{st.buf=await api.ctx().decodeAudioData(await f.arrayBuffer())}catch(e){st.buf=null;say('Could not open that file.')}st.stems=null;st.A=null;st.S=null;st.own=null;st.vfile=st.vdata=null;st.voxVol=null;st.notesDone=st.instDone=false;st.step=1;paint()};
   const voxIn=document.createElement('input');voxIn.type='file';voxIn.accept=fileIn.accept;voxIn.hidden=true;X.W.append(voxIn);voxIn.addEventListener('change',()=>{const f=voxIn.files?.[0];voxIn.value='';if(f)ownVox(f)});
   fileIn.addEventListener('change',()=>{const f=fileIn.files?.[0];fileIn.value='';if(f)useFile(f)});
   const next=async()=>{const i=st.step;
    if(i===2&&!st.stems&&!st.noSplit){await run(2);if(!st.stems&&!st.noSplit)return;if(!st.auto)return}
    if(i===3&&!st.notesDone){await run(3);if(!st.auto)return}
    if(i===4&&!st.instDone){await run(4);if(!st.auto&&!isO())return}
    if(i<6){st.step=i+1;if(st.step===4&&isO())st.instDone=!!song;paint()}};
   /* Show me: every step by itself, a few seconds of listening at each, with a line about what happens; Stop hands over at the current step */
   const wait=ms=>new Promise(r=>setTimeout(r,ms));const live=()=>st.auto&&!X.W.hidden;
   const tell=t=>{const el=B.querySelector('.wz-tell');if(el)el.textContent=t};
   async function show(){st.auto=true;paint();
    const go=async n=>{st.step=n;paint();if(n>=2&&n<=4)await run(n)};
    try{if(!st.buf){tell('Step 1: no song chosen, so I use a short example song (synth lead and bass).');const r=await fetch(`${import.meta.env.BASE_URL}samples/demo/guide-demo-song.mp3`);await useFile(new File([await r.arrayBuffer()],'Example song.mp3'))}
     st.auto=true;st.step=1;paint();tell('Step 1: this is the song. Listen…');playBuf(st.buf,0,7);await wait(7500);if(!live())return;
     tell('Step 2: splitting the song into tracks…');if(!st.stems)await go(2);else{st.step=2;paint()}if(!live())return;
     for(const k of Object.keys(st.stems||{})){if(!live())return;tell(`Step 2: the ${LBL[k]||k} track on its own…`);playBuf(st.stems[k],loudStart(st.stems[k]),5);await wait(5500)}
     if(isB()){tell('Step 3: reading the tempo, key and chords…');if(!st.notesDone)await go(3);else{st.step=3;paint()}if(!live()||!st.A)return;
      tell(`Step 3: ${Math.round(st.A.bpm)} BPM, ${NMS[st.A.key]} ${st.A.minor?'minor':'major'}, chords ${chordSummary(st.A.chords,8)}…`);await wait(5000);if(!live())return;
      tell('Step 4: the band records the song\'s chords…');if(!st.instDone)await go(4);else{st.step=4;paint()}if(!live())return;const s0=Math.max(0,loudStart(VOC.buf)+VOC.at-4);tell('Step 4: the band, with the original singing on top…');pos=s0;play();await wait(14000);if(playing)stop();if(!live())return;
      st.step=5;paint();tell('Step 5: the original…');playBuf(st.buf,s0,8);await wait(8500);if(!live())return;
      tell('Step 5: your version…');stopSrc();pos=s0;play();await wait(10000);if(playing)stop();if(!live())return;
      st.step=6;paint();tell('Done. Save your version here, or go back to step 4 and try another band.');return}
     tell(isO()?'Step 3: reading the beat, the chords and what each instrument plays…':'Step 3: turning each track into notes…');if(!st.notesDone)await go(3);else{st.step=3;paint()}if(!live())return;
     for(let k=0;k<(song?.parts.length||0);k++){const p=song.parts[k];if(!p.notes.length||!live())continue;tell(`Step 3: the notes found in “${p.name}”…`);prevPart(k,partStart(p),5);await wait(5800)}
     if(!live())return;tell(isO()?'Step 4: every part gets a recorded instrument that suits it…':'Step 4: each track becomes an instrument from its own original sound…');if(!st.instDone)await go(4);else{st.step=4;paint()}if(!live())return;
     for(let k=0;k<(song?.parts.length||0);k++){const p=song.parts[k];if(p.drum||!p.notes.length||!live())continue;const s0=partStart(p);
      if(p.srcKey&&SRCS?.[p.srcKey]){tell(`Step 4: “${p.name}”, the original…`);playBuf(SRCS[p.srcKey],s0,4);await wait(4500);if(!live())return}
      tell(`Step 4: “${p.name}”, your version (${isO()?'a recorded instrument':p.sampled?'its original sound, sampled':p.patch?'a matched synth':'a band instrument'})…`);prevPart(k,s0,4);await wait(4800)}
     if(!live())return;st.step=5;paint();tell('Step 5: the original…');playBuf(st.buf,0,8);await wait(8500);if(!live())return;
     tell('Step 5: your version…');stopSrc();pos=0;play();await wait(8500);if(playing)stop();if(!live())return;
     st.step=6;paint();tell('Done. Save your version here, or go back to any step and change it.')}
    catch(e){tell('Show me stopped: '+(e.message||e))}finally{st.auto=false;const b=B.querySelector('[data-w="auto"]');if(b)b.textContent='▶ Show me'}}
   B.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w,k=+b.dataset.k;
    if(w==='auto'){if(st.auto){st.auto=false;stopSrc();if(playing)stop();paint()}else show();return}
    if(st.auto&&w!=='stopAll'){st.auto=false;stopSrc();paint()} /* touching anything takes over */
    if(w==='mode'){st.mode=b.dataset.v;localStorage.pulse16wzmode2=st.mode;st.stems=st.step>1&&!st.stems?.tracks?st.stems:null; /* kept in one form for the band and another for notes: fetched again, from the saved split */st.A=null;st.notesDone=st.instDone=false;st.step=1;paint();return}
    if(w==='fixT'||w==='fixB'){if(st.busy)return;quiet();const h=st.how||(st.how={});if(w==='fixT')h.mul=(h.mul||1)*+b.dataset.v;else h.shift=((h.shift||0)+ +b.dataset.v+4)%4;st.busy=true;say('Reading it again…');setTimeout(async()=>{try{await readIt()}catch(x){say('That did not work: '+(x.message||x))}st.busy=false;paint()},30);return}
    if(w==='forget'){const j=/job\/([^/]+)\//.exec(st.stems?.jobUrl||'')?.[1];if(!j||!confirm('Remove the split tracks of this song from this computer?\n\nThe song keeps its notes, its sounds and the singing. Your own file is not touched. Save the song first if you want to keep it.'))return;fetch('stems-api/forget?job='+encodeURIComponent(j),{method:'POST'}).then(r=>r.ok?r.json():null).then(o=>{if(o?.ok){st.gone=true;paint();say(`The split tracks are removed: ${Math.max(1,Math.round(o.freed/1e6))} MB freed.`)}else say('The split tracks could not be removed.')}).catch(()=>say('The split tracks could not be removed.'));return}
    if(w==='use'&&st.gone){say('The split tracks of this song are removed. Split it again (step 2) to change this.');return}
    if(w==='use'){st.use[b.dataset.k]=b.dataset.v;if(st.busy){st.more=true;paint();return} /* clicked while it works on the one before: done right after */
     st.busy=true;paint();say('One moment…');(async()=>{try{do{st.more=false;await record()}while(st.more)}catch(x){say('That did not work: '+(x.message||x))}st.busy=false;paint()})();return}

    if(w==='ownVox'){voxIn.click();return}if(w==='splitVox'){st.own=null;st.voxVol=null;record().then(paint);return}
    if(w==='isA'){setName(b.dataset.k,up(b.dataset.v));heardShow();return}
    if(w==='file')fileIn.click();if(w==='next')next();if(w==='hearMix')hear(b,()=>playBuf(st.buf,0,30));if(w==='hearTrack'){const t=st.stems.tracks.find(t=>t.k===b.dataset.k);hear(b,()=>{const lift=q=>playBuf(q,loudStart(q),30,Math.min(8,.7*10**(-(t.db||0)/20)));if(st.tb?.k===t.k)return lift(st.tb.b);say('Opening the track…');fetch(t.url+'.wav').then(r=>r.arrayBuffer()).then(a=>api.ctx().decodeAudioData(a)).then(q=>{st.tb={k:t.k,b:q};say('');if(st.on==='hearTrack:'+t.k){st.on=null;hear(b,()=>lift(q))}}).catch(()=>say('That track could not be opened.'))});return}
    if(w==='hearStem')hear(b,()=>playBuf(st.stems?.[b.dataset.k],loudStart(st.stems?.[b.dataset.k]),30));
    if(w==='hearSrc')hear(b,()=>{const p=song.parts[k];playBuf(SRCS?.[p.srcKey],partStart(p),10)});if(w==='hearPart')hear(b,()=>prevPart(k,partStart(song.parts[k]),10));
    if(w==='ver'){setVer(song.parts[k],b.dataset.v);paint()}if(w==='hearMine')hear(b,()=>{if(isB()){pos=0;bandPlay()}else{pos=0;play()}});if(w==='stopAll')quiet();
    if(w==='save')window.__saveAs?.open?.();if(w==='midi'){midiList();$('songMidiWhich').value='all';saveMidi()}if(w==='alt')altSounds();if(w==='again'){st.file=null;st.buf=null;st.stems=null;st.A=st.S=st.own=null;st.notesDone=st.instDone=false;st.step=1;paint()}});
   /* Space: stops what is being listened to, or presses the Listen button that was clicked last. Before, it started the app's own song instead */
   document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey||X.W.hidden||window.__typing?.(e.target))return;const b=B.contains(e.target)?e.target.closest('[data-w^="hear"]'):null;if(!b&&!st.on)return;e.preventDefault();e.stopPropagation();if(!e.repeat){if(st.on)quiet();else b.click()}},true);
   document.addEventListener('keyup',e=>{if(e.code==='Space'&&!X.W.hidden&&B.contains(e.target)&&e.target.closest('[data-w^="hear"]'))e.preventDefault()},true);
   /* sounds made from the song itself (each track sampled, and a matched synth): offered next to the recorded instruments, which stay chosen */
   async function altSounds(){if(st.busy||!song)return;const was=song.parts.map(p=>({slot:p.slot,snd:p.snd}));st.busy=true;stopSrc();if(playing)stop();say('Making instruments from the song itself…');
    try{await synthVersion(true);song.parts.forEach((p,k)=>{if(!p.vers&&p.patch)p.vers={syn:{slot:p.slot,patch:p.patch,dist:p.patchDist}};if(p.vers){p.vers.band=was[k];setVer(p,'band')}})}finally{st.busy=false}paint();say('Ready: switch each part between the recorded instrument and the song\'s own sound.')}
   window.__wzSynth=(ks,k,x)=>{const box=k==='len'?null:(st[k]=st[k]||{});if(box)for(const a of ks)box[a]=x}; /* a control turned on the part's card counts in the guide too */
   const again=()=>{if(st.gone){say('The split tracks of this song are removed. Split it again (step 2) to change this.');paint();return}if(st.busy){st.more=true;return}st.busy=true;paint();say('One moment…');(async()=>{try{do{st.more=false;await record()}while(st.more)}catch(x){say('That did not work: '+(x.message||x))}st.busy=false;paint()})();};
   B.addEventListener('change',e=>{const w=e.target.dataset?.w;if(w==='tune'){(st.tune=st.tune||{})[e.target.dataset.k]=e.target.value;again();return}
    if(w==='osc'||w==='drv'||w==='mod'){const k=e.target.dataset.k,x=+e.target.value/100,box=w==='osc'?(st.osc=st.osc||{}):w==='mod'?(st.mod=st.mod||{}):(st.drv=st.drv||{});for(const q of st.pt?.L||[])if(q.ks.includes(k)){const was=oscOf(q);for(const a of q.ks)box[a]=x;const now=oscOf(q);for(const p of song?.parts||[])if(p.slot==='rebuilt'&&p.name===q.name&&p.ks?.join()===q.ks.join())p.timbre={...p.timbre,gain:+(p.timbre.gain*Math.sqrt((1+was*was)/(1+now*now))).toPrecision(3),osc:now?oscSet(now,drvOf(q)):undefined,mod:now?modSet(modOf(q)):undefined}}
     paint();return} /* heard from the next note */
    if(w==='sweep'){const k=e.target.dataset.k,ks=(st.pt?.L||[]).find(q=>q.ks.includes(k))?.ks||[k];st.sw=st.sw||{};for(const x of ks)st.sw[x]=e.target.checked;again();return}
    if(w==='hq'||w==='quick'){st[w]=e.target.checked;st.stems=null;paint();return}
    if(w==='tname'){const k=e.target.dataset.k;setName(k,e.target.value.trim().slice(0,30));e.target.value=tName(k);heardShow();return}
    if(w==='snd'){const p=song?.parts[+e.target.dataset.k];if(!p)return;if(p.slot==='drums'){const k=$('kit');k.value=e.target.value;k.dispatchEvent(new Event('change',{bubbles:true}))}else{p.snd=e.target.value;api.prepSnd?.(p.slot,p.snd)}renderParts();return}
    if(w==='tone'){localStorage.pulse16wztone=e.target.checked?'1':'0';if(playing)toneStart();return}
    if(w==='keepVox'){const c=$('songVox');if(c){c.checked=e.target.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}paint();return}
    if(w==='genre')setGenre(e.target.value);if(w==='follow'){st.follow=e.target.checked;record().then(paint)}if(w==='gtrs'){st.guitars=e.target.checked?'big':'all';record().then(paint)}
    if(w==='fixC'){const v=+e.target.value;st.A.chords[+e.target.dataset.k]=v?{root:v-1>>1,q:v-1&1?'min':'maj'}:null;st.instDone=false;st.chd=true}
    if(w==='vox'){st.vox=e.target.checked;const c=$('songVox');if(c&&c.checked!==st.vox){c.checked=st.vox;c.dispatchEvent(new Event('change',{bubbles:true}))}}});
   B.addEventListener('input',e=>{if(e.target.dataset?.w==='sweepRate'){const k=e.target.dataset.k,r=+e.target.value/100;for(const q of st.pt?.L||[])if(q.ks.includes(k)&&q.sweep)q.sweep.rate=r;for(const p of song?.parts||[])if(p.slot==='rebuilt'&&p.ks?.includes(k))TPL.sweepRate(p.timbre,r);B.querySelectorAll('[data-w="sweepRate"]').forEach(x=>{if(x!==e.target&&(st.pt?.L||[]).some(q=>q.ks.includes(k)&&q.ks.includes(x.dataset.k)))x.value=e.target.value});return}
    if(e.target.dataset?.w==='bedVol'){const k=e.target.dataset.k,v=+e.target.value;st.bvol[k]=v;const c=document.getElementById('songBedV-'+k);if(c){c.value=v;c.dispatchEvent(new Event('input',{bubbles:true}))}return}if(e.target.dataset?.w==='voxVol'){st.voxVol=+e.target.value;const c=$('songVoxVol');c.value=st.voxVol;c.dispatchEvent(new Event('input',{bubbles:true}))}});
   const c0=X.close;X.close=q=>{st.auto=false;stopSrc();c0(q)};
   window.__p16owner=()=>isB()&&st.instDone&&song?.bandTake&&!X.W.hidden?{k:'wz',name:'your version of '+st.name,play:bandPlay}:null; /* while the guide is open with a backing, Play and Space play it (with the singing) */
   WZ={X,paint,say,st};}
  fetch('stems-api/health',{cache:'no-store'}).then(r=>r.json()).then(h=>{if(!!h?.hq!==WZ.st.hqOk||!!h?.all!==!!WZ.st.allOk){WZ.st.hqOk=!!h?.hq;WZ.st.allOk=!!h?.all;if(WZ.st.step===1&&!WZ.st.busy)WZ.paint()}}).catch(()=>{});
  WZ.X.show();WZ.X.tabs.innerHTML='';WZ.paint()}
 window.__wavGuide=wizard;
 document.addEventListener('click',e=>{if(e.target.id==='songWavGuide')wizard()});
 /* Synth studio (src/synthstudio.js, Dary Dec 20 "arbetsflödet med att programmera synthar ... måste byggas om"): a saved sound is put on the
    parts you tick there, by hand. The part keeps that sound as its own patch (like a matched part), with its name shown */
 window.__songPartList=()=>song?song.parts.map((p,i)=>({i,name:p.name,slot:p.slot,drum:!!p.drum||p.slot==='drums',n:p.notes.length,patchName:p.patchName||''})):[];
 window.__songPartNode=i=>api.partNode('p'+i);window.__songUsePatch=(i,k,patch,name)=>{const p=song?.parts[i];if(!p||p.drum||p.slot==='drums'||!SYNS.has(k))return false;const was=p.slot;if(!SYNS.has(p.slot))p.slot0=p.slot;p.slot=k;p.patchKind=k;p.patch=patch||null;p.patchDist=null;p.patchName=name||'';
  renderParts();if(playing){api.useSlots?.(song.parts.map(CHN));applyVol(i)}if(STRIP({slot:was})!==STRIP(p))mixStrips();return true};
 window.__songLive=()=>song;window.__songUses=()=>song?new Set(song.parts.map(CHM)):null;window.__songName=()=>song?(song.name||($('songName')?.textContent||'').split(' · ')[0]):'';window.__songBpm=()=>song?song.bpm||120:0;$('songMidi')?.addEventListener('click',saveMidi);$('songMixer').addEventListener('click',()=>window.__mixer?.open({song:true})); /* the mixer for this song: its channels only, with its own Play song */
 window.__songPlaying=()=>playing;window.__songHeld=()=>!!HOLD;window.__songLoads=()=>playing&&(!!HOLD||api.songLoads());window.__songClean=()=>!!(song?.well||VOC.file||BED.has()); /* no tape hiss under your version of a recording or your own vocals: next to them it was plain noise (Dary, Dec 25: "ett jävla brus") */window.__songStop=()=>{if(playing)stop()}; /* the main Play button and Space stop a playing song */
 $('songParts').addEventListener('change',e=>{const k=e.target.dataset.ssk;if(!k)return;const p=song?.parts[e.target.dataset.ssi];if(!p?.timbre)return;p.timbre=ssTurn(p.timbre,k,+e.target.value);if(p.ks)window.__wzSynth?.(p.ks,k,+e.target.value/100)});
 $('songParts').addEventListener('click',e=>{const i=e.target.dataset.sssave;if(i==null)return;e.preventDefault();const p=song.parts[i],n=`${p.synthName||p.name}, ${song.name||'song'}`.slice(0,60);if(!ssSave(n,p.timbre)){msg('This browser has no room left for more saved sounds.');return}renderParts();msg(`${n} is saved. Pick it for any part under Instrument, Song synths.`)});
 $('songParts').addEventListener('change',e=>{const ss=e.target.dataset.ss;if(ss!=null){const p=song.parts[ss],src=$(SRC[p.slot]);if(src&&src.id!=='kit'&&(p.slot!=='choir'||p.snd)){p.snd=e.target.value;ownCh();api.prepSnd?.(CHN(p),p.snd);return}if(src){src.value=e.target.value;src.dispatchEvent(new Event(src.id==='kit'?'change':'input',{bubbles:true}))}syncSounds();return}
  const i=e.target.dataset.sp;if(i!=null){const p=song.parts[i],v=e.target.value,was=p.slot;if(v!==was){delete p.snd;delete p.sampled}if(v.startsWith('orch:')){p.slot='orch';p.inst=v.slice(5);api.orchLoad(p.inst)}else if(v.startsWith('film:')){p.slot='film';p.inst=v.slice(5);loadInst(p)}else if(v.startsWith('ssyn:')){const n=v.slice(5),x=ssFind(n);if(x){if(p.timbre&&!p.synthName)p.timbre0=p.timbre;p.slot='rebuilt';p.synthName=n;p.timbre={...x.timbre,...(p.timbre0?.gain?{gain:p.timbre0.gain/Math.sqrt((1+(x.timbre.osc?.mix||0)**2)/(1+(p.timbre0.osc?.mix||0)**2))}:{})}}}else{if(v==='rebuilt'&&p.timbre0){p.timbre=p.timbre0;delete p.timbre0;delete p.synthName}p.slot=v}soundSel(+i);if(VOX[p.slot]&&VOX[p.slot]!=='band')voice(p.slot);
   if(playing){api.useSlots?.(song.parts.map(CHN));applyVol(+i)}resing();if(STRIP({slot:was})!==STRIP(p)||(was==='orch')!==(p.slot==='orch')||(was==='film')!==(p.slot==='film')||(was==='rebuilt')!==(p.slot==='rebuilt'))mixStrips()}});
 $('songParts').addEventListener('change',e=>{if(e.target.id!=='songAllSyn'||!song)return;const v=e.target.value; /* one hand pick for all parts (Dary, Dec 20: no menu found) */
  song.parts.forEach(p=>{if(p.slot==='drums'||p.slot==='off')return;if(v){if(!SYNS.has(p.slot))p.slot0=p.slot;p.slot=v}else if(SYNS.has(p.slot)){p.slot=p.slot0||'harp'}});
  renderParts();if(playing){api.useSlots?.(song.parts.map(CHN));song.parts.forEach((p,i)=>applyVol(i))}resing()});
 $('songParts').addEventListener('click',e=>{if(e.target.id==='songSynVer'){synthVersion();return}if(e.target.id==='songSynWav'){if(!song){msg('First open the song: press Load MIDI, sheet music or audio and pick the MIDI file. Then press Match sounds from a recording… again.');return}$('songSynWavF')?.click();return}if(e.target.id==='songAddPart'){addPart();return}const hb=e.target.dataset.hush;if(hb!=null){delete song.parts[hb].hush;hushUi();window.__mixer?.rebuild();return}const nb=e.target.dataset.spnotes;if(nb!=null){e.preventDefault();apWin().open(+nb);return}const d=e.target.dataset.spdel;if(d!=null)delPart(+d)});
 $('songParts').addEventListener('focusin',syncSounds);window.addEventListener('stemsrc',()=>fillRec());
 $('songParts').addEventListener('change',e=>{if(e.target.id==='songFromRec'){const v=e.target.value;if(v)fromRec(v);return}if(e.target.id!=='songSynWavF')return;const f=e.target.files?.[0];e.target.value='';if(f)synthFromRecording(f)}); /* the band card or a sound preset may have changed the sound since */
 $('songParts').addEventListener('pointerdown',syncSounds);
 $('songParts').addEventListener('input',e=>{const i=e.target.dataset.sv;if(i==null)return;song.parts[i].vol=+e.target.value;$('songParts').querySelector(`[data-svl="${i}"]`).textContent=e.target.value+'%';if(playing)applyVol(+i)});
 $('songHarm').addEventListener('change',resing);
 $('songVox')?.addEventListener('change',e=>{localStorage.setItem('pulse16keepvox',e.target.checked?'1':'0');vocMelody(e.target.checked);ARU.sung();
  if(playing){if(e.target.checked)vocStart(Math.max(0,(api.ctx().currentTime-t0)*rate));else vocStop()}});
 $('songVoxAdd')?.addEventListener('click',()=>$('songVoxFile').click());$('songVoxFile')?.addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';if(f)vocFile(f)});
 $('songVoxFx')?.addEventListener('click',()=>window.__mixer?.vocals?.(VID));
 $('songVoxDel')?.addEventListener('click',()=>{vocNew(null,false);api.vxSoloOff?.(VID);mixStrips();ARU.sung();msg('The vocals are taken out of the song.')});
 $('songVoxAt')?.addEventListener('input',e=>{VOC.at=-(+e.target.value||0)/1000-tmRaw(VID).d;if(song)song.voxAt=VOC.at;if(playing)vocStart(Math.max(0,(api.ctx().currentTime-t0)*rate))});
 $('songVoxVol')?.addEventListener('input',e=>{$('songVoxVolL').textContent=e.target.value+'%';if(VOC.gain)vocGain();if(VOC.file&&song)song.voxVol=+e.target.value});
 window.__songVox={retune:vocTune,field:()=>{const e=$('songVoxAt');if(e&&song)e.value=Math.round(-vocAt()*1000)},own:()=>!!(song&&(VOC.file||BED.has())),bed:()=>BED,has:()=>!!VOC.buf,on:vocOn,playing:()=>!!VOC.src,stretched:()=>!!VOC.src?.stretch}; /* for tests */
 $('songRate').addEventListener('input',e=>setRate(e.target.value/100));
 $('songPos').addEventListener('input',e=>{if(!song)return;pos=e.target.value/1000*len;if(playing)seek(pos);else $('songTime').textContent=fmt(pos)+' / '+fmt(len)});

 /* Save as / Open song (src/saveas.js): the loaded song and its band settings go into the song file, and come back from it */
 window.__songFile={uses:()=>song?song.parts.map(p=>[CHN(p),p.snd]):[] /* the channels and sounds of the loaded song: they stay in memory (src/letgo.js) */,waits,load(){if(song){api.init();loads()}},film:()=>song?.film||null,at:()=>playing&&!HOLD?(api.ctx().currentTime-t0)*rate:pos,go(sec){pos=Math.max(0,Math.min(len,sec));if(playing)seek(pos)},
  /* a cue from the Film music tab (src/filmwin.js). fresh: another piece, so the mixer starts from the instrumentation's own balance */
  cue(o,label,fresh){if(fresh){api.timesClear?.();api.filmMx?.()}setRate(1);window.__songFile.set({song:o,label})},gone(){if(song?.parts.some(p=>p.snd&&(api.still?.(CHN(p),p.snd)!==p.snd||p.sndWas&&!api.sndGone(CHN(p),p.sndWas))))renderParts()},
  tlSig:()=>song?.tl?.on?JSON.stringify([song.tl.bars,song.tl.lanes,song.tl.lines]):'',get(){if(!song)return null;const o=JSON.parse(JSON.stringify({...song,parts:song.parts.map(({sung,_x,...p})=>p)}));
   return {song:o,harm:$('songHarm').value,rate:String(Math.round(rate*1e5)/1e3),pipe:!!window.__p16pipeSong,label:$('songName').textContent,
    band:BK.on?{shift:BK.shift,snap:BK.snap,gbpm:BK.gbpm,lead:$('songBLead').checked,tempo:$('songBTempo').checked}:null}},
  vox:vocSaved,tail:()=>vocOn()?api.vxTail?.(VID)||0:0, /* how long the vocals' echo and reverb ring after the last word */
  set(o,vox){stop();if(BK.on){BK.on=false;if(window.__p16chord===bandChord){window.__p16chord=BK.prev;window.__p16chordSig=BK.prevSig}BK.snap=null}$('songBand').checked=false;
   if(BUSY){cancelAudio();busy(false)}loadId++;pos=0;vocNew(null,false);BED.clear();
   if(!o?.song?.parts?.length){song=null;len=0;$('songName').textContent='';ownCh();renderParts();bandInfo();return}
   song=o.song;window.__p16pipeSong=!!o.pipe;if(o.harm!=null)$('songHarm').value=o.harm;
   if(o.rate&&$('songRate'))setRate(o.rate/100)
   song.parts.forEach(p=>{p.notes=(p.notes||[]).sort((a,b)=>a.t-b.t)});song.parts=song.parts.filter(p=>p.notes.length);
   len=Math.max(...song.parts.map(p=>p.notes.at(-1).t+p.notes.at(-1).d));if(song.tl?.on)songLen();key=keyOf(song);window.__p16songKey=key?.k;resing();
   filmLoad();song.parts.forEach(p=>{if(p.slot==='orch')api.orchLoad(p.inst);if(p.slot==='rebuilt'&&p.timbre)TPL.load(p.timbre);if(p.slot==='timp')api.timpLoad();if(p.snd)api.prepSnd?.(p.slot,p.snd)});
   $('songName').textContent=o.label||`${song.name||'Song'} · ${NAMES[key.k]} ${key.minor?'minor':'major'} · ${Math.round(song.bpm)} BPM · ${fmt(len)}`;msg('');renderParts();
   if(o.band){$('songBLead').checked=!!o.band.lead;$('songBTempo').checked=!!o.band.tempo;BK.auto=upbeat();BK.shift=o.band.shift??BK.auto;BK.chords=bandChords();
    if(BK.chords.some(Boolean)){BK.snap=o.band.snap||null;BK.gbpm=o.band.gbpm;BK.prev=window.__p16chord||null;BK.prevSig=window.__p16chordSig||'';BK.on=true;$('songBand').checked=true;
     window.__p16chord=bandChord;window.__p16chordSig='songband:'+(song.name||'')+':'+BK.shift+':'+BK.chords.length;P()?.refresh?.()}} /* the saved settings already hold the band's key, tempo and players: only the chords are put back, nothing starts playing */
   bandInfo();vocBack(vox)},
  len:()=>song?len/rate:0,name:()=>song?(song.name||($('songName').textContent||'').split(' · ')[0]):'',
  play(at=0){if(!song)return false;stop();pos=Math.max(0,+at||0);play();return true},stop:()=>stop(),playing:()=>playing,bars:()=>BK.on?BK.chords.length:0};
 renderParts();
 return {stop};
}

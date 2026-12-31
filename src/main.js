import {initMixer} from './mixer.js';
import {initTimeline,tlOff} from './timeline.js';import {levelAt} from './levelline.js';
import {initLive} from './live.js';
import {initFilm} from './filmwin.js';
import {makeMasterFx} from './masterfx.js';
import {makeStudio} from './studio.js';
import {makeVocalFx,heard as vxHeard,presetValues as vxValues,VKEYS as VXK,VSHARED as VXS,VPITCH as VXP,pitchOf} from './vocalfx.js';
import {initSoundMap} from './soundmap.js';
import * as BRU from './brush.js';
import VD from './drumkit.json';
import SMD from './smdrums.json';
import GROOVES from './grooves.json';import {FD,fdBar,fdExtra} from './fielddrum.js'; /* solo march snare beats */ /* real drummers' performances per genre (Magenta Groove MIDI Dataset, CC BY 4.0), tools/gmd-grooves.py */
import SMDOH from './smdoh.json'; /* SM Drums open hi-hat (public domain), copied into the app: its GitHub file names have commas, which Chrome refuses and the local proxy did not always fetch (Dary's PC: 24 files missing) */
import DRS from './drskit.json';import DRSST from './drsstudio.json'; /* Rock studio kit (DRS): the same DRSKit with all 13 mics mixed like Dary's approved Rock demo (tools/drs-studio-premix.py) */
import UNR from './unrulykit.json'; /* Karoryfer Unruly Drums (CC0): small vintage kit, 20" kick, 14" snare, 13"/22" snares as toms, premixed per hit with EQ, tools/unruly-premix.py */
import RST from './rustykit.json'; /* Karoryfer Big Rusty Drums (CC0): 24" kick, 14" snare, 5-14 strengths, close mics + overheads premixed per hit, tools/rusty-premix.py */
import NKD from './nakedkit.json'; /* Wilkinson Audio Naked Drums (CC BY 4.0, SFZ port by kinwie): stereo premix per hit, tools/naked-premix.py */ /* DrumGizmo DRSKit (CC BY 4.0, Lars Muldjord / DrumGizmo): stereo premix per hit, built by tools/drs-premix.py */
import {initSong} from './song.js';
import {initSaveAs} from './saveas.js';
import {initSetlist} from './setlist.js';
import {initTuner} from './tuner.js';
import {initSoundList} from './soundlist.js';
import {inText,isGone,anyGone,keyOf,nameOf,goneKeys} from './names.js';
import {goneNotice,syncGone} from './removed.js';
import SLLV from './soundlist-levels.json';
import {initAmpDesk,micPanel} from './ampdesk.js';initAmpDesk();
import {capSet,capLoad,capReady,capNames,CAPCH} from './realamps.js';import {AMPS2,CABS,CMICS,ampOpts,kindOf,cabOpts,cmicOpts,inRec,ampNote} from './ampcab.js';import {micCaps,micKit,micVals,micG,micTrim,roomUp,micFeed,setupVals,makeMicBus,makeRoom,micRoom,roomy,roomIR,loadMics,SETUPS} from './drummics.js'; /* amps with their cabinets and mics, and how the drums are miked (27 Dec) */
import {initNotes} from './notes.js';
import {initRecorder} from './recorder.js';
import {analyze as anaSong,grid as anaGrid,feel,SR as ANSR,chordLabel as anaChord} from './analyze.js';
import {initSynth} from './synth.js';
import {initBandSynth} from './bandsynth.js';import {makePark} from './park.js';import {initReset} from './reset.js';import {initPolyD} from './polyd.js';import {initJuno} from './juno.js';import {initObx} from './obx.js';import {initMontage} from './montage.js';import {initIconic,ICONS} from './iconic.js';const ICK=new Set(ICONS.map(x=>x[0])); /* Braams, CS-80, Supersaw, FM growl bass, Sync lead: hand-picked only (Dary Dec 20) */import {initSynthTracks} from './synthtracks.js'; /* four sequencer tracks with a synth each: hand-picked only, starts off (Dary, Dec 21) */import {PARTS as RIGP} from './rig.js';import {initVDrum} from './vdrum.js'; /* Volca Drum-style synth drum machine: hand-picked only, starts off (Dary, Dec 20), see src/vdrum.js */ /* the two hand-picked keyboard synths: the only synthesized sounds allowed (Dary, Dec 20), see src/vsynth.js */
import {initOutput} from './output.js';
import {initCast,casting} from './castsound.js';
import {initGlide} from './glide.js';
import {initRjsLead} from './rjslead.js';
import {createSfzPlayer,localLibraries} from './sfz.js';
import {initLead} from './lead.js';
import {initBigBand,bbPattern,BB_PLAYS} from './bigband.js'; /* big band horn section: saxes, trumpets, trombones (VSCO 2 CE + VCSL, CC0) */
import {initTimpani} from './timpani.js'; /* timpani hits and rolls (VCSL, CC0) */
import {initJBass} from './jbass.js';
let SCRAT=-1e9;addEventListener('scroll',()=>{SCRAT=performance.now()},{passive:true,capture:true}); /* when the page last scrolled: sounds that are not needed at once wait a little longer then, so that drawing and unpacking do not take the playing song's time together (Dary, Dec 27) */
import {letGo,REST_LEFT,REST_OFF} from './letgo.js'; /* sounds nobody uses give their memory back */
import {makeLine} from './decodeline.js'; /* which recording is unpacked next: the ones that play go first */
import {Organ,ORGANS,organFree} from './organ.js'; /* Hammond M100: a real recording, looped */
import {Pluck,pluckFree} from './pluck.js'; /* mandolin, banjo, ukulele, zither, bouzouki: real recordings */
import {makePedal,PEDALS,initBoard} from './pedals.js';
import {Midi} from '@tonejs/midi';
import {initIdeas} from './ideas.js';
import {SplendidGrandPiano,ElectricPiano,DrumAbuse,Smolken,Versilian,Mellotron,Sampler,Scheduler} from 'smplr';
import {makeAhead,makeRest} from './rest.js';
import VSCO from './vsco.json';import {loud,evenOut,scaleBuf} from './levels.js'; // CC0 orchestral recordings (VSCO 2 CE): one sustained, vibrato layer per note
import {initMetronome} from './metronome.js';import {initPlayWhat} from './playwhat.js';import {initSamplerDesk} from './samplerdesk.js';import {blend as blendLoop} from './smpkit.js'; /* Sampler tab: pads, loop slicing, instrument editor */
import {TURNS,LEVEL,songTurns,loopTurn,inTurn,solo as turnSolo} from './turns.js';
import {initThVary,readyCell,vary,drumVary} from './thvary.js';
import {initInstCat,instCat} from './instcat.js';try{initInstCat()}catch(e){console.warn('instcat',e)} /* instrument pickers in categories, A–Z inside each */
import CHOIRTUNE from './choirtune.json';
import {famOf,playGroups,groupHTML} from './plays.js';import {initSubmenu} from './submenu.js';try{initSubmenu()}catch(e){console.warn('submenu',e)} /* instrument lists open with a submenu per category */
/* NO SYNTH, EVER (Dary, 13 Dec: "synt ljuden är tillbaka. fixa för all framtid"). Every oscillator in the app is checked when it is wired up:
 it may only move a parameter (vibrato, chorus, tape wow, Leslie spin) or run below 30 Hz. An oscillator at an audible pitch can never reach the speakers,
 whatever code asks for it: it is cut off and a warning is logged. tools/no-synth-check.mjs makes sure this guard stays here. */
(()=>{const B=window.BaseAudioContext||window.AudioContext;if(!B||B.prototype.__p16noSynth)return;const co=B.prototype.createOscillator,LFO=30;let warned=0;
 B.prototype.createOscillator=function(){const o=co.call(this),cn=o.connect;
  const block=()=>{o.__audio=1;if(!warned++)console.warn('Pulse 16 blocked a synthesized sound (an oscillator at an audible pitch). Only recordings may play.');window.__p16blocked=(window.__p16blocked||0)+1};
  o.connect=function(d,...a){if(d instanceof AudioParam||(o.frequency.value<LFO&&!o.__audio)){if(!(d instanceof AudioParam))o.__node=1;return cn.call(o,d,...a)}block();return d};
  const F=o.frequency,fd=Object.getOwnPropertyDescriptor(AudioParam.prototype,'value'); /* an LFO wired into the sound may not be sped up to an audible pitch later */
  Object.defineProperty(F,'value',{get(){return fd.get.call(F)},set(v){if(o.__node&&v>=LFO){try{o.disconnect()}catch(e){}block()}fd.set.call(F,v)}});
  const st=o.start;o.start=function(...a){if(o.__node&&F.value>=LFO){try{o.disconnect()}catch(e){}block()}return st.apply(o,a)};
  return o};B.prototype.__p16noSynth=1})();
{
const TRACKS=[
 {id:'kick',n:'Kick'},{id:'snare',n:'Snare'},{id:'clap',n:'Clap'},{id:'ch',n:'Closed hat'},
 {id:'oh',n:'Open hat'},{id:'lt',n:'Low tom'},{id:'ht',n:'High tom'},{id:'cb',n:'Cowbell'},
 {id:'rim',n:'Rimshot'},{id:'sh',n:'Shaker'},{id:'ride',n:'Ride'},{id:'crash',n:'Crash'},{id:'conga',n:'Conga'},{id:'bass',n:'808 bass'}];
const KEYS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const KITS={
 '808':{kf:[160,48,40],kd:.55,kc:.12,kn:0,sf:[240,170],sn:.6,sd:.2,sbp:4500,hat:'metal',td:.35,tm:1.6},
 '909':{kf:[230,60,52],kd:.38,kc:.35,kn:0,sf:[280,190],sn:.85,sd:.17,sbp:6000,hat:'noise',td:.25,tm:1.8},
 'Acoustic':{kf:[115,58,52],kd:.3,kc:.18,kn:.35,sf:[210,175],sn:.9,sd:.28,sbp:3000,hat:'noise',td:.55,tm:1.25},
 'Drum synth (morph)':{}};
const P=(o)=>TRACKS.map(t=>(o[t.id]||'................').split('').map(c=>c==='X'?2:c==='x'?1:0));
const G=(g,bpm,swing,o,sr=16)=>({g,bpm,swing,sr,p:P(o)});
const PRESETS={
 'Boom bap':G('Hip hop',90,62,{rim:'..........x.....',bass:'X.....x...x.....',kick:'X.....x...x.....',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.xx',oh:'..............x.',clap:'............x...'}),
 'R&B':G('Hip hop',88,58,{kick:'X.....x..X......',snare:'....X.......X...',clap:'....x.......x...',ch:'x.x.x.x.x.x.xxx.',rim:'..........x....x',sh:'..x...x...x...x.'}),
 'Lo-fi':G('Hip hop',78,66,{sh:'..x...x...x...x.',rim:'....x.......x...',kick:'X......x..x.....',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',oh:'......x.........'}),
 'Trap':G('Hip hop',140,50,{bass:'X......x..X.....',crash:'X...............',kick:'X......x..X.....',snare:'........X.......',clap:'........X.......',ch:'x.x.x.xxx.x.xxxx',oh:'......x.........',lt:'..............xx'}),
 'Drill':G('Hip hop',142,50,{bass:'X......x..X.x...',rim:'...x..x.....x...',kick:'X......x..X.x...',snare:'........X......x',clap:'........X.......',ch:'x..x..x.x..x..x.',lt:'.............x..',ht:'..............x.'}),
 'House':G('Electronic',124,54,{sh:'xxxxxxxxxxxxxxxx',bass:'..x...x...x...x.',kick:'X...X...X...X...',clap:'....X.......X...',ch:'..x...x...x...x.',oh:'..X...X...X...X.',cb:'...........x....'}),
 'Deep house':G('Electronic',120,58,{conga:'...x..x....x.x..',bass:'..x..x....x..x..',kick:'X...X...X...X...',clap:'....x.......x...',ch:'x.x.x.xxx.x.x.xx',oh:'..X...X...X...X.',lt:'.......x......x.'}),
 'Techno':G('Electronic',132,50,{rim:'...x.....x....x.',ride:'..x...x...x...x.',kick:'X...X...X...X...',clap:'....x.......x...',ch:'xxXxxxXxxxXxxxXx',oh:'..X...X...X...X.',lt:'x..x..x..x..x...'}),
 'Electro':G('Electronic',118,50,{kick:'X..x..X...X..x..',snare:'....X.......X...',ch:'xxXxxxXxxxXxxxXx',lt:'.............x..',ht:'..............x.',cb:'x..x..x.........'}),
 'Drum & bass':G('Electronic',174,50,{ride:'x.x.x.x.x.x.x.x.',bass:'X.........X.....',kick:'X.........X.....',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',oh:'..............x.'}),
 'Breakbeat':G('Electronic',130,54,{kick:'X.........xX....',snare:'....X..x.x..X..x',ch:'x.x.x.x.x.x.x.x.',oh:'......x.........'}),
 'Dubstep':G('Electronic',140,50,{bass:'X.x...x...xx..x.',crash:'X...............',kick:'X..........x....',snare:'........X.......',clap:'........X.......',ch:'x.x.x.x.x.x.x.x.',lt:'.............xxx'}),
 'Rock':G('Band',110,50,{crash:'X...............',ride:'..............x.',kick:'X.....x.X.......',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',oh:'X...............'}),
 'Pop':G('Band',100,50,{sh:'x.x.x.x.x.x.x.x.',bass:'X......xX.......',kick:'X......xX.......',snare:'....X.......X...',clap:'....x.......x...',ch:'x.x.x.x.x.x.x.x.'}),
 'Funk':G('Band',100,56,{conga:'..x.....x.x...x.',bass:'X..x..x...X..x..',kick:'X..x..x...X.....',snare:'....X..x.x..X..x',ch:'xXxxxXxxxXxxxXxx',oh:'.......x........'}),
 'Disco':G('Band',120,50,{bass:'x.X.x.X.x.X.x.X.',sh:'xxxxxxxxxxxxxxxx',kick:'X...X...X...X...',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',oh:'..X...X...X...X.'}),
 'Punk':G('Band',176,50,{crash:'X...............',kick:'X...X.x.X...X.x.',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.'}),
 'Post-punk':G('Band',140,50,{kick:'X.......X.......',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',lt:'..x.......x.x...',ht:'......x.......x.'}),
 'Double kick':G('Band',150,50,{crash:'X.......X.......',kick:'xxxxxxxxxxxxxxxx',snare:'....X.......X...',ride:'x.x.x.x.x.x.x.x.'}),
 'Double kick gallop':G('Band',140,50,{crash:'X...............',kick:'X.xxX.xxX.xxX.xx',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.'}),
 'Metal':G('Band',160,50,{crash:'X.......X.......',kick:'xxxxxxxxxxxxxxxx',snare:'....X.......X...',oh:'X.......X.......',ch:'..x...x...x...x.'}),
 'Blues shuffle':G('Blues',96,67,{crash:'X...............',kick:'X.....x.X.....x.',snare:'....X.......X..x',ride:'X.x.x.x.X.x.x.x.',ch:'....x.......x...',oh:'..............x.'},8),
 'Slow blues':G('Blues',62,67,{kick:'X.......X.......',snare:'....X.......X...',ride:'x.x.x.x.x.x.x.x.',oh:'............x...',crash:'X...............',bass:'X.x.X.x.X.x.X.x.'},8),
 'Minor blues':G('Blues',66,67,{kick:'X.......X.....x.',snare:'....X.......X...',ride:'x.x.x.x.x.x.x.x.',ch:'..x...x...x...x.',crash:'X...............',bass:'X.....x.X.......'},8),
 'Chicago shuffle':G('Blues',120,67,{kick:'X.......X.......',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',bass:'X.x.X.x.X.x.X.x.'},8),
 'Texas shuffle':G('Blues',132,67,{kick:'X.....x.X.....x.',snare:'....X.x.....X.x.',ride:'X.x.X.x.X.x.X.x.',bass:'X.x.X.x.X.x.X.x.'},8),
 'Boogie':G('Blues',150,67,{kick:'X.x.X.x.X.x.X.x.',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',bass:'X.x.x.x.X.x.x.x.'},8),
 'Shuffle':G('Band',110,67,{kick:'X.......X.x.....',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',ride:'x.x.x.x.x.x.x.x.'},8),
 'Reggaeton':G('World',95,50,{rim:'...x..x....x..x.',bass:'X...X...X...X...',kick:'X...X...X...X...',snare:'...x..x....x..x.',ch:'x.x.x.x.x.x.x.x.',oh:'..............x.'}),
 'Afrobeats':G('World',104,56,{sh:'xxXxxxXxxxXxxxXx',conga:'..x..x.x..x..x.x',kick:'X..x....X.x.....',clap:'....X.......X...',ch:'x.xxx.xxx.xxx.xx',cb:'x..x..x...x.x...',lt:'......x.......x.'}),
 'Reggae':G('World',76,62,{rim:'........X.......',bass:'X..x....x.x.....',kick:'........X.......',snare:'........x.......',ch:'x.x.x.x.x.x.x.x.',oh:'......x.......x.'}),
 'Bossa nova':G('World',110,56,{rim:'x..x..x...x..x..',sh:'xxxxxxxxxxxxxxxx',conga:'...x....x..x....',kick:'X..x....X..x....',snare:'..x..x...x..x...',ch:'xXxxxXxxxXxxxXxx',cb:'x.....x...x.....'}),
 'Big band swing':G('Swing and big band',150,64,{ride:'X...x.x.X...x.x.',ch:'....x.......x...',kick:'x...x...x...x...',snare:'..........x.....',crash:'................'},8), 'Big band swing (Miller style)':G('Swing and big band',172,66,{ride:'X...x.x.X...x.x.',ch:'....x.......x...',kick:'x...x...x...x...',snare:'....x.......x...',crash:'................'},8), /* the swing drummer: ride ding-ding-a-ding, hi-hat foot on 2 and 4, a feathered kick on every beat, a comping snare */
 /* march, snare roll, waltz and tango: bl = steps in a bar (12 = 3/4), roll = soft snare strokes are played as a double-stroke roll */
 'Slow march':Object.assign(G('March, waltz, tango',72,50,{crash:'X...............',kick:'X.......X.......',snare:'....X..x....Xxxx',lt:'........x.......'}),{roll:1}),
 'March':Object.assign(G('March, waltz, tango',116,50,{kick:'X...x...X...x...',snare:'X.xxX.x.X.xxX.xx',oh:'....x.......x...'}),{roll:1}),
 'Parade march':Object.assign(G('March, waltz, tango',124,50,{crash:'X...............',kick:'X...X...X...X...',snare:'XxxxX.x.XxxxX.xx',oh:'....x.......x...'}),{roll:1}),
 'Quick march (2/4)':Object.assign(G('March, waltz, tango',136,50,{kick:'X...x...X...x...',snare:'..x...x...x.xxx.',oh:'..x...x...x...x.'}),{roll:1}),
 'Snare roll':Object.assign(G('March, waltz, tango',100,50,{kick:'X...............',snare:'Xxxxxxxxxxxxxxxx'}),{roll:1,fd:'sroll'}), /* since 20 Dec a real closed roll on the snare alone (Dary: "spelar inga rolls"); "Programmed beat" in Feel > Drummer brings back the old one */
 'Roll march':Object.assign(G('March, waltz, tango',112,50,{crash:'X...............',kick:'X.......X.......',snare:'Xxxxxxx.X.x.Xxx.',oh:'....x.......x...'}),{roll:1}),
 'Slow waltz':Object.assign(G('March, waltz, tango',90,50,{kick:'X...............',snare:'....x...x.......',ch:'....x...x.......',ride:'X...x...x.......'}),{bl:12}),
 'Viennese waltz':Object.assign(G('March, waltz, tango',172,50,{crash:'X...............',kick:'X...............',snare:'....x...x.......',oh:'....x...x.......'}),{bl:12}),
 'Tango':G('March, waltz, tango',120,50,{kick:'X...X...X...X...',snare:'..........xxX...',rim:'....x.......x...'}),
 'Habanera tango':G('March, waltz, tango',100,50,{kick:'X..xX...X..xX...',rim:'......x.......x.',sh:'x.x.x.x.x.x.x.x.'}),
 'Polka':G('March, waltz, tango',126,50,{kick:'X.......X.......',snare:'....X.......X.x.',ch:'..x...x...x...x.'}),
 /* pipe band backings to play with bagpipes: drums only, no band. "snare" = the snare line alone; "full corps" = snares, tenors (low/high tom) and bass drum (kick).
    Soft snare strokes (x) are played as rolls, accents (X) as single strokes. Slow airs in 3/4 use bl:12. Piobaireachd is traditionally unaccompanied: this is a quiet ground to play over */
 'Pipe march, snare (Scotland the Brave)':Object.assign(G('Pipe band',112,50,{snare:'X.xxX.x.X.xxXxX.'}),{roll:1}),
 'Pipe march, full corps (Scotland the Brave)':Object.assign(G('Pipe band',112,50,{snare:'X.xxX.x.X.xxXxX.',kick:'X...x...X...x...',lt:'X.......X.......',ht:'....x.......x...'}),{roll:1}),
 'Slow air 3/4, snare (Amazing Grace)':Object.assign(G('Pipe band',66,50,{snare:'X.......xxxx....'}),{roll:1,bl:12}),
 'Slow air 3/4, full corps (Amazing Grace)':Object.assign(G('Pipe band',66,50,{snare:'X.......xxxx....',kick:'X...x...x.......',lt:'X...............',ht:'........x.......'}),{roll:1,bl:12}),
 'Slow air 4/4, snare (Loch Lomond)':Object.assign(G('Pipe band',76,50,{snare:'X.......X...xxxx'}),{roll:1}),
 'Slow air 4/4, full corps (Loch Lomond)':Object.assign(G('Pipe band',76,50,{snare:'X.......X...xxxx',kick:'X...x...X...x...',lt:'X.......X.......',ht:'....x.......x...'}),{roll:1}),
 'Reel, snare':Object.assign(G('Pipe band',152,50,{snare:'X.xXX.xXX.xXXxXx'}),{roll:1}),
 'Reel, full corps':Object.assign(G('Pipe band',152,50,{snare:'X.xXX.xXX.xXXxXx',kick:'X.......X.......',lt:'X.......X.......',ht:'....x.......x...'}),{roll:1}),
 /* strathspey: 4/4 with dotted rhythms and Scotch snaps; jig: 6/8, two beats of three eighths (12 steps, tempo counts 16ths like the reel) */
 'Strathspey, snare':Object.assign(G('Pipe band',128,50,{snare:'X..xXx..X..xXxXx'}),{roll:1}),
 'Strathspey, full corps':Object.assign(G('Pipe band',128,50,{snare:'X..xXx..X..xXxXx',kick:'X.......X.......',lt:'X.......X.......',ht:'....x.......x...'}),{roll:1}),
 'Jig 6/8, snare':Object.assign(G('Pipe band',180,50,{snare:'X.x.x.X.x.xx'}),{roll:1,bl:12}),
 'Jig 6/8, full corps':Object.assign(G('Pipe band',180,50,{snare:'X.x.x.X.x.xx',kick:'X.....X.....',lt:'X.....X.....',ht:'....x.....x.'}),{roll:1,bl:12}),
 'Piobaireachd, snare':Object.assign(G('Pipe band',56,50,{snare:'............xxxx'}),{roll:1}),
 'Piobaireachd, full corps':Object.assign(G('Pipe band',56,50,{snare:'............xxxx',kick:'X...............',lt:'........x.......'}),{roll:1}),
 /* solo march snare: one field drum alone, the beat written out in rudiments (src/fielddrum.js) and played bar by bar; the step grid holds a plain outline that plays if you pick "Programmed beat" */
 'Solo snare: slow march 4/4':Object.assign(G('Pipe band',72,50,{snare:'X.....x.xxxxxxx.'}),{roll:1,fd:'slow4'}),
 'Solo snare: slow march 3/4':Object.assign(G('Pipe band',66,50,{snare:'X...xxxxxxx.'}),{roll:1,bl:12,fd:'slow3'}),
 'Solo snare: reveille (revelj)':Object.assign(G('Pipe band',108,50,{snare:'xXx.X.x.xXx.X...'}),{roll:1,fd:'reveille'}),
 'Solo snare: quick march':Object.assign(G('Pipe band',112,50,{snare:'X..xx.x.X..xxxxx'}),{roll:1,fd:'quick'}),
 'Solo snare: tattoo (tapto)':Object.assign(G('Pipe band',100,50,{snare:'xxxxxxx.X.x.X.x.'}),{roll:1,fd:'tattoo'}),
 'Solo snare: execution beat (arkebusering)':Object.assign(G('Pipe band',60,50,{snare:'X.......X.......'}),{roll:1,fd:'exec'}),
 'Empty':G('Other',100,50,{})
};
const $=id=>document.getElementById(id);
const PSEL=Object.fromEntries(['gmode','pmode','bmode','lmode','vmode','gmodeNote'].map(k=>[k,document.getElementById(k)])); /* kept by reference: the window bar may have a part's group detached for a moment while it redraws */
const KITLIST_KEYS=['Studio drums','Studio drums II','Rock studio kit (DRS)','Rock kit (DRS)','Studio kit (Naked)','Big Rusty rock kit','Vintage kit (Unruly)','Heavy 4-piece kit','Small acoustic kit','Tattoo drums','TR-808','TR-909','TR-707','TR-606','LinnDrum','Oberheim DMX','SP-12'];
let RSET=null;let S={dv:6,form:'A',thB:'',thC:'',thk:{B:0,C:0},dfill:'8',bpm:96,swing:67,human:20,master:80,pat:PRESETS['Blues shuffle'].p.map(r=>r.slice()),vol:TRACKS.map(()=>80),mute:TRACKS.map(()=>false),preset:'Blues shuffle',genre:'Blues shuffle',v:4,kit:'Studio drums II',key:0,tape:0,room:6,band:true,prog:'12-bar blues',style:'Blues',bon:{bass:true,gtr:true,ep:true,harp:false,vox:false,gtrb:false,harpb:false},bvol:{bass:80,gtr:65,ep:70,harp:60,vox:45,gtrb:55,harpb:50},rig:'Studio clean',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Grand piano',harp:'Harmonica',vox:'Choir (8 voices)',gtrb:'Recorded solid-body clean',harpb:'Harmonica'},amp:{bass:'Direct',gtr:'Direct',ep:'Direct',harp:'Direct',vox:'Direct',gtrb:'Direct',harpb:'Direct'},fx:{bass:{drive:50,tone:50,rev:5},gtr:{drive:50,tone:50,rev:15},ep:{drive:50,tone:50,rev:18},harp:{drive:50,tone:50,rev:15},vox:{drive:50,tone:50,rev:30}},sres:8,cur:0,chain:'AABA',song:false};
const EMPTY=()=>TRACKS.map(()=>Array(16).fill(0));
const padPat=p=>TRACKS.map((_,i)=>Array.isArray(p?.[i])?p[i]:Array(16).fill(0));
const fit=s=>{if(!s||!Array.isArray(s.pat))return null;const n=TRACKS.length; // older saves had 8 tracks: pad them
 s.pat=TRACKS.map((_,i)=>s.pat[i]||Array(16).fill(0));s.vol=TRACKS.map((_,i)=>s.vol?.[i]??80);s.mute=TRACKS.map((_,i)=>!!s.mute?.[i]);return s};
if(/[?&]reset\b/.test(location.search)){try{localStorage.removeItem('pulse16')}catch(e){}history.replaceState(null,'',location.pathname)} // ?reset: start from the default sound
const DEF=JSON.parse(JSON.stringify(S));
/* A good start (Dary, Dec 21: "lägg det som default så man har nåt vettigt att utgå ifrån. rensa bort alla mina dåliga inställningar"): a new or reset app starts as START_GENRE with its whole recipe
   (applied further down, once the recipes exist). An app with settings from before gets it once: everything it had is first copied to pulse16before (beat, loops, song parts, sounds, mix, Workflow locks),
   and "My earlier settings" (View menu, or Start from… in Workflow) swaps it back. If the copy can't be made, nothing is reset. Songs, takes, My sounds and sampled instruments live elsewhere and are not touched. */
const START_GENRE='Blues shuffle';let FRESH=false;
try{const raw=localStorage.getItem('pulse16');if(!localStorage.getItem('pulse16start')){if(raw&&!localStorage.getItem('pulse16before'))localStorage.setItem('pulse16before',JSON.stringify({t:Date.now(),s:JSON.parse(raw)}));localStorage.removeItem('pulse16wf');FRESH=true}else if(!raw)FRESH=true}catch(e){}
try{const s=fit(JSON.parse(localStorage.getItem('pulse16')||'null'));if(s){if(!FRESH)S={...S,...s};else {for(const k of ['myprogs','live'])if(s[k]!==undefined)S[k]=s[k];if(Array.isArray(s.loops)){S.loops=s.loops.slice();S.loops[0]=S.pat}}}}catch(e){} /* your own chord progressions, the Live grid and loops B to H (Live plays them) are work you made: they stay. The new beat goes in loop A */
{const hd=fit(window.claude?.hot?.data);if(hd)S={...S,...hd}}
if(!KITS[S.kit]&&!KITLIST_KEYS.includes(S.kit))S.kit='Studio drums';
if(!(S.nsv>=1)){if(!KITLIST_KEYS.includes(S.kit)||/^TR-|Linn|DMX|SP-12/.test(S.kit))S.kit='Studio drums II';S.nsv=1}if(!KITLIST_KEYS.includes(S.kit))S.kit='Studio drums II';if(S.kitPin==null&&['Big Rusty rock kit','Vintage kit (Unruly)'].includes(S.kit))S.kitPin=1; /* no genre uses these kits, so they were picked by hand: keep them */ /* the picker only offers recorded kits now: a synthesized kit saved later (or the drum synth) goes back to recorded drums */ /* once (Dary, Dec 13: never again synth sounds): a saved synthesized or drum-machine kit goes back to recorded acoustic drums; they can still be picked by hand */
const oldV=S.v;
if(oldV!==4){for(const k of ['snd','bvol','bon','vol','mute','band','human','master','sres'])S[k]=JSON.parse(JSON.stringify(DEF[k]));} // keep loops and patterns, reset the sound to what sounded right in testing
if(oldV!==3&&oldV!==4){S.tape=0;S.room=6;S.kit='Studio drums';S.rig='Studio clean';S.amp={bass:'Direct',gtr:'Direct',ep:'Direct',harp:'Direct'};S.fx=undefined} // reset old coloured defaults once
S.v=4;
if(!(S.dv>=2)){if(S.preset==='Boom bap'){const p=PRESETS['Blues shuffle'];Object.assign(S,{preset:'Blues shuffle',genre:'Blues shuffle',bpm:p.bpm,swing:p.swing,sres:p.sr,kit:'Studio drums II',prog:'12-bar blues',style:'Blues',pat:p.p.map(r=>r.slice())});if(S.loops)S.loops[S.cur|0]=S.pat}S.dv=2}
if(S.dv===2){if(S.bon)S.bon.harp=false;S.dv=3}
if(S.dv===3){S.fat=Math.max(S.fat??60,78);S.dv=4}
if(S.dv===4){if(S.snd&&S.snd.gtr==='Clean electric'){S.snd.gtr='Recorded solid-body clean';if(S.amp)S.amp.gtr='Clean combo'}S.dv=5} /* once: recorded rhythm guitar instead of the soundfont one */ // once: heavier drums // once: Lead (harmonica) starts switched off; it only plays when you switch it on // the start beat is a blues shuffle now, Dary didn't like the old hip hop default
if(S.dv===5){if(!S.dfill||S.dfill==='off')S.dfill='8';S.dv=6} /* once: drum fills every 8 bars so the beat is less static */
if(typeof S.fat!=='number')S.fat=60;if(typeof S.dvol!=='number')S.dvol=80;if(!S.bvar)S.bvar='1';S.dmute=!!S.dmute;if(!S.vvow)S.vvow='a'; // drum punch: low end and parallel compression
S.bon={bass:true,gtr:true,ep:true,harp:false,vox:false,...S.bon};S.bvol={bass:80,gtr:65,ep:70,harp:60,vox:45,...S.bvol};
S.loops=Array.from({length:8},(_,i)=>S.loops?.[i]?padPat(S.loops[i]):i===0?S.pat:EMPTY());
S.cur=Math.min(7,Math.max(0,S.cur|0));S.pat=S.loops[S.cur];
window.claude?.hot?.snapshot?.(()=>S);
const UNDO={past:[],future:[],last:null,t:0,busy:false}; /* Ctrl+Z / Ctrl+Y: every change is a step; quick bursts (a slider drag) count as one */
const save=()=>{fixGone();if(typeof applyLfx==='function')try{applyLfx()}catch(e){};S.loops[S.cur]=S.pat;renderLoops();const js=JSON.stringify(S);
 if(!UNDO.busy&&UNDO.last!=null&&js!==UNDO.last){const now=Date.now();if(now-UNDO.t>600){UNDO.past.push(UNDO.last);if(UNDO.past.length>100)UNDO.past.shift()}UNDO.t=now;UNDO.future=[]}if(!UNDO.busy||UNDO.last==null)UNDO.last=js;
 try{localStorage.setItem('pulse16',js)}catch(e){}};

/* ---------- audio ---------- */
let DUCK=null,MUD=null,PRES=null,PG=null;const quietSwap=fn=>{if(!ac||!DUCK)return fn();const g=DUCK.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.04);setTimeout(()=>{fn();const t2=ac.currentTime;g.cancelScheduledValues(t2);g.setValueAtTime(0,t2);g.setValueAtTime(0,t2+.3);g.linearRampToValueAtTime(1,t2+.5)},60)}; /* the sound fades out for a moment while instruments, amps and effects are swapped, so a change never scrapes or clicks */
let HRN=null,fat=null,ac,out,noiseBuf,tape,drumRoom,drumBus,DR=1;const KITLVL={'Rock studio kit (DRS)':24.0,'Big Rusty rock kit':13.1,'Vintage kit (Unruly)':14.1,'Studio kit (Naked)':11.7,'Rock kit (DRS)':11.9,'Studio drums':8.3,'Studio drums II':6.3,'Tattoo drums':17.5,'TR-909':6.4,'TR-707':8.8,'TR-606':16.2,'LinnDrum':10.1,'Oberheim DMX':14.1,'TR-808':18.8,'SP-12':7.7}; /* the drum machines are peaky: the master limiter takes some of the lift, so their numbers are larger */ /* dB per kit, measured: every kit plays as loud as the loudest recorded kits (Small acoustic, Heavy) */
const KT=()=>10**(((KITLVL[S.kit]||0)+(S.kit==='Drum synth (morph)'?1.5+4.5*(S.dsM??0)/100:0))/20); /* the drum synth's lighter B sounds get a little more lift as you morph */
const dG=()=>.75*KT()*(S.dmute?0:((S.dvol??80)/80)**1.5)*(SONGSLOTS?.has?.('drums')?SONGVOL.drums??1:1); /* drums master volume: also through the band's swells and song mixes */const SMP={},BSMP={};
function applyTape(){if(!tape)return;const k=S.tape/100,g=1+k*4,R=4,c=new Float32Array(8193);for(let i=0;i<8193;i++){const x=(i/4096-1)*R*g;c[i]=Math.tanh(x)/g*1.15}if(tape.pre)tape.pre.gain.value=k>0?1/R:1; /* the curve covers input up to ±4 (same shape inside ±1), so channels pushed past full scale saturate softly instead of clipping hard */
 tape.sh.curve=k>0?c:null;tape.roll.frequency.value=18000-k*8000;tape.wow.gain.value=.0009*k;tape.flut.gain.value=.00012*k;tape.hiss.gain.value=hissOn()?.004*k:0;tape.hissK=.004*k;drumRoom.gain.value=S.room/100*.7;if(drumBus)drumBus.gain.setTargetAtTime(S.dmute?0:.75*KT()*(S.dvol/80)**1.5,ac.currentTime,.02); // whole drum kit level (80% = the measured clean level)

 if(fat){const f=S.fat/100;fat.lo.gain.value=f*6;fat.mid.gain.value=-f*2.5;fat.hi.gain.value=0;fat.par.gain.value=f*1.1*(S.kit==='Rock studio kit (DRS)'?0:1); /* the Rock studio kit is already compressed and mixed like Dary's approved demo: the extra squeeze through a 2.2 kHz low-pass made it dull */fat.dry.gain.value=1}}
/* Whose recording is it, and does it play now? (src/decodeline.js) TAGS marks files that a sample library fetched for us. sndRank: 0 = plays now, 1 = picked but its part is off, 2 = left behind */
const TAGS=new WeakMap(),tagFetch=tag=>({fetch:u=>fetch(u).then(r=>{const ab=r.arrayBuffer.bind(r);r.arrayBuffer=()=>ab().then(b=>{TAGS.set(b,tag);return b});return r})});
const jbKey=j=>'jb:'+(j===2||typeof j==='string'?j:1);
function sndKey(id,n){const c=CAT[id]?.[n];return !c?'':c.bb?'bb':c.gl?'gl:'+GL.kind(c.gl):c.jb?jbKey(c.jb):c.pk?'pk:'+c.pk:RL(id)==='harp'&&isWindLead(c,n)?'ld:'+n:id+':'+n}
const ASKED=new Map(),askSnd=(id,n)=>ASKED.set(sndKey(id,n),Date.now()); /* a sound asked for by hand (keyboard) or by a song counts as playing for half a minute */
/* the sounds a song's parts use: SONGUSE.keys = parts with a sound of their own, SONGUSE.ids = parts that play with the band's sound. While the song plays they go first, and a library instrument it does not use waits until it stops */
let SONGUSE=null;const songKey=k=>!!SONGUSE&&(SONGUSE.keys.has(k)||SONGUSE.ids.some(id=>sndKey(id,S.snd[id])===k)||[...SONGSLOTS].some(id=>!SONGSND[id]&&sndKey(id,S.snd[id])===k)),songOn=()=>!playing&&!!window.__songPlaying?.();
const sndIn=(id,n)=>{const c=CAT[id]?.[n];return !c||!((c.bb&&!BBP.ready(c.bb))||(c.timp&&!TPI.ready())||(c.jb&&!JBY(c.jb).ready())||(c.gl&&!GL.ready(c.gl))||(c.sfz&&!SFZ.has(c.sfz)&&!SFZ.failed(c.sfz))||(RL(id)==='harp'&&isWindLead(c,n)&&!LDF(id).ready(n)))}; /* the recordings of this sound are in (library instruments: INSTS) */
const songLoads=()=>!!SONGUSE&&!!ac&&(SONGUSE.own.some(([id,n])=>!sndIn(id,n))||SONGUSE.ids.some(id=>!own(id)&&!sndIn(id,S.snd[id]))||!!ac.__decFirst?.()||SONGUSE.drums&&!!KITLIST[S.kit]&&!DK?.ready||Object.entries(INSTS).some(([k,x])=>!x.ready&&!x.failed&&songKey(k)));
function sndRank(k){if(k==='kit')return 0;if(Date.now()-(ASKED.get(k)||0)<3e4)return 0;if(songOn()&&SONGUSE){if(songKey(k))return 0;if(INSTS[k])return 3}let r=2;for(const b of BAND){if(sndKey(b.id,S.snd[b.id])!==k)continue;if(S.bon[b.id]&&!own(b.id)&&!SB(b.id))return 0;r=1}
 return S.lead2&&S.lead2!=='none'&&sndKey('harp',S.lead2)===k?(S.bon.harp?0:1):r}
/* the tape's wow moves its delay by at most 1.02 ms, so 1.5 ms is enough room. It stood at 12 ms, which only made every key you play sound later (Dary, 31 Dec:
   "lead på klaviatur hänger inte med"). Whole samples are taken away, so the tape sounds exactly the same */
const TDL=sr=>.012-Math.floor(.0105*sr)/sr;
const AHEAD=makeAhead();let REST=null; /* src/rest.js: notes placed further ahead during heavy changes; the engine sleeps when nothing sounds */
function initAudio(){
 if(ac)return;
 ac=(()=>{const C=window.AudioContext||window.webkitAudioContext,L=localStorage.p16lat;try{return new C({latencyHint:L?(isNaN(+L)?L:+L):.06})}catch(e){return new C()}})();{const dec=ac.decodeAudioData.bind(ac),line=makeLine({slots:()=>playing||window.__songPlaying?.()?1:2,rank:sndRank,calm:()=>playing||window.__songPlaying?.()?(performance.now()-SCRAT<300?400:70):0});ac.__decBusy=line.busy;ac.__decWake=line.wake;ac.__decFirst=line.first;ac.__gate=line.gate;ac.__dec=(buf,tag)=>line.gate(()=>dec(buf),tag);ac.decodeAudioData=(buf,ok,bad)=>ac.__dec(buf,TAGS.get(buf)).then(b=>{ok?.(b);return b},e=>{bad?.(e);throw e})} /* __gate: other decoders (the guitars, src/glide.js) wait in the same line */ if(!window.__p16isRender)AHEAD.watch(ac) /* a bigger audio buffer by default (60 ms; Chrome's own 'playback' gave only 20 ms on Dary's laptop, so every short disturbance was heard), and at most two sounds unpacked at a time (one while music plays) so loading never starves the audio: no crackle while instruments load */ /* p16lat in localStorage tries a bigger audio buffer: interactive, balanced, playback or seconds */;setTimeout(()=>OUT&&OUT.applySaved()); // Bluetooth or other chosen output
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-4;comp.ratio.value=2;comp.attack.value=.02;comp.release.value=.25; // gentle safety limiter, no pumping
 out=ac.createGain();out.gain.value=S.master/100;DOUT=ac.createGain();DOUT.gain.value=S.master/100;OTH=ac.createGain(); /* out: everything; DOUT: the drums and the shared rooms, which only get sound from channels that are heard. Solo on one drum closes OTH, so nothing but that drum plays */
 noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
 const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 // analog tape stage: saturation, head bump, top roll-off, wow and flutter, a little hiss
 tape={sh:ac.createWaveShaper(),bump:filt('lowshelf',90),roll:filt('lowpass',15000,.6),dl:ac.createDelay(.05),wow:ac.createGain(),flut:ac.createGain(),hiss:ac.createGain()};
 tape.sh.oversample='4x';tape.bump.gain.value=2.5;tape.dl.delayTime.value=TDL(ac.sampleRate);
 const w=ac.createOscillator(),fl=ac.createOscillator();w.frequency.value=.55;fl.frequency.value=6.5;w.connect(tape.wow);fl.connect(tape.flut);tape.wow.connect(tape.dl.delayTime);tape.flut.connect(tape.dl.delayTime);w.start();fl.start();
 const hs=ac.createBufferSource(),hhp=filt('highpass',2500);hs.buffer=noiseBuf;hs.loop=true;chain(hhp,tape.hiss,comp);hs.start();tape.hs=hs;tape.hhp=hhp;
 // last stage: a soft ceiling, so loud snare and kick hits round off just below full scale instead of clipping hard (that crackle made the snare sound broken)
 const ceil=MASTER=ac.createWaveShaper();{const n=4097,c=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*1.6,a=Math.abs(x);c[i]=Math.sign(x)*(a<.85?a:.85+.13*Math.tanh((a-.85)/.13))}ceil.curve=c}ceil.oversample='4x';
 const pre=ac.createGain();pre.gain.value=1/1.6; // the curve covers input up to 1.6
 /* the whole app 2.5 dB louder (Dary, 31 Dec: "det är allmänt för lågt ljud ut ur appen"): the band's limiter stops at -3 dBFS, so the last 3 dB were never used. LIFT (band) and VLIFT (clean songs, own
    vocals, film music) are plain volume, the same for both, so nothing changes against anything else. TOP holds back a clean song's peaks at -1 dBFS; it looks 6 ms ahead, inside the wait VOUT has anyway,
    so the keyboard is not a millisecond later */
 const LIFT=ac.createGain(),VLIFT=ac.createGain();LIFT.gain.value=VLIFT.gain.value=10**(2.5/20);const TOP=ac.createDynamicsCompressor();TOP.threshold.value=-1;TOP.knee.value=0;TOP.ratio.value=20;TOP.attack.value=.001;TOP.release.value=.1;
 const TOPG=ac.createGain();TOPG.gain.value=10**(-.57/20);chain(VLIFT,TOP,TOPG,pre); /* TOPG: takes back the browser's own make-up gain (0.6 x 0.95 dB) */
 GLUE=ac.createDynamicsCompressor();GLUE.knee.value=8;GLUE.attack.value=.03;GLUE.release.value=.25;GLUEM=ac.createGain();AIR=filt('highshelf',9000,.7); /* mix bus glue: holds the band together like a mastering compressor */
 const HR=HRN=ac.createGain();HR.gain.value=.45; /* headroom: the whole band summed stays well inside the tape stage, which would hard-clip above full scale */
 const LIM=ac.createDynamicsCompressor();LIM.threshold.value=-4;LIM.knee.value=0;LIM.ratio.value=20;LIM.attack.value=.001;LIM.release.value=.12; /* peak limiter: keeps peaks under the soft ceiling's knee, so nothing is ever squashed into distortion */
 const LIMG=ac.createGain();LIMG.gain.value=.74; /* the browser's compressor adds its own make-up gain (about +2.6 dB here): take it back so peaks stay under the ceiling */
 DUCK=ac.createGain();MUD=filt('peaking',280,.8);PRES=filt('highshelf',4000,.7);MFX=makeMasterFx(ac);chain(out,OTH,MFX.in);DOUT.connect(MFX.in);chain(MFX.out,HR);MSLOT=STU().slot(HR,MUD);tape.pre=ac.createGain();chain(MUD,PRES,GLUE,GLUEM,AIR,tape.pre,tape.sh,tape.bump,tape.roll,tape.dl,comp,(PG=ac.createGain()),LIM,LIMG,DUCK,LIFT,pre,ceil);VOUT=ac.createGain();VOUT.gain.value=S.master/80;{const d=ac.createDelay(.1);d.delayTime.value=TDL(ac.sampleRate)+.0177;chain(VOUT,d,VLIFT)} /* VOUT: the person's own vocal file, straight to the last stage (whole at the usual master level 80), held back as long as the band's sound is on its way through the tape and the limiters (measured 25 ms; it was 35.7 before the tape's own delay was shortened, 31 Dec; 6 of the ms are TOP's look-ahead) */if(/debug/.test(location.search)||localStorage.p16debug)window.__P16={out,HR,GLUE,tape,comp,LIM,TOP,ceil,MX,SOLO,fxs:()=>FXS,eb:()=>EB,st:()=>ST,ms:()=>MSLOT};ceil.connect(ac.destination);
 conv=ac.createConvolver();conv.buffer=makeIR();drumRoom=ac.createGain();drumRoom.connect(conv);OREV=ac.createGain();OREV.connect(conv); /* OREV: every other instrument's way into the shared room, closed too while one drum is soloed */const rg=ac.createGain();rg.gain.value=.6;conv.connect(rg);rg.connect(DOUT);
 drumBus=ac.createGain();drumBus.gain.value=.75;{const mx=mxChain('drums');DRM=makeRoom(ac,plug,()=>getBuf(import.meta.env.BASE_URL+'samples/drumroom/room.ogg',{k:'kit'}));DRM.out.connect(mx.in);drumBus.connect(DRM.in);mx.out.connect(drumRoom);MICB=makeMicBus(ac,plug,()=>roomIR(ac))} // the recorded kit peaked above full scale on its own
 // fatter drums: low-end weight, less boxiness, a little snap, plus parallel ("New York") compression
 fat={lo:filt('lowshelf',85),mid:filt('peaking',380,1.1),hi:filt('highshelf',5000),dry:ac.createGain(),par:ac.createGain(),c:ac.createDynamicsCompressor(),sat:ac.createWaveShaper()};
 fat.c.threshold.value=-32;fat.c.ratio.value=8;fat.c.attack.value=.006;fat.c.release.value=.14;fat.c.knee.value=6;
 {const c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(1.8*x)/Math.tanh(1.8)}fat.sat.curve=c}
 chain(MX.drums.out,fat.lo,fat.mid,fat.hi); /* the dry kit goes through the mixer channel too (EQ, comp, pan, mute) */fat.hi.connect(fat.dry);fat.dry.connect(DOUT);chain(fat.hi,filt('lowpass',2200,.6),fat.c,fat.sat,fat.par,DOUT); // only the body of kick, snare and toms is squeezed: cymbals stay clean and open
 if(window.__P16)window.__P16.fat=fat;applyTape();preload();if(!window.__p16isRender)REST=makeRest(ac,{out:MASTER,busy:()=>playing||!!window.__songPlaying?.()||casting()})
}
const env=(g,t,peak,dec,att=.001)=>{g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(0.0001,t+att+dec)};
const noise=t=>{const s=ac.createBufferSource();s.buffer=noiseBuf;s.start(t);s.stop(t+2);return s};
const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]};
const filt=(type,f,q=1)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
/* unplug an effect branch that is off, so it is not computed; plugged back in before it is heard again */
const plug=(a,b,on)=>{try{on?a.connect(b):a.disconnect(b)}catch(e){}};
/* A compressor set to 0 is taken out of the path (Dary, Dec 12): Chrome's compressor is never fully neutral (it dulls sharp attacks by up to 4 dB) and costs the audio thread a lot.
 The straight path is delayed by exactly the compressor's 6 ms look-ahead, so timing between channels stays the same; switching is crossfaded. */
function compSlot(src,cp,dst){const by=ac.createDelay(.02),gOn=ac.createGain(),gBy=ac.createGain();const D=Math.floor(.006*ac.sampleRate)/ac.sampleRate;by.delayTime.value=D;gOn.gain.value=0;chain(src,by,gBy,dst);gOn.connect(dst);let on=false,tm=0;
 const xf=t=>[[gOn,on?1:0],[gBy,on?0:1]].forEach(([g,v])=>{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(1-v,t);g.gain.linearRampToValueAtTime(v,t+.02)});
 return {quick(v){by.delayTime.value=v?0:D},set(v){v=!!v;if(v===on)return;on=v;clearTimeout(tm);if(on){plug(src,cp,1);plug(cp,gOn,1);plug(src,by,1);xf(ac.currentTime+.02);tm=setTimeout(()=>{if(on)plug(src,by,0)},200)}
  else{plug(src,by,1);xf(ac.currentTime+.02);tm=setTimeout(()=>{if(!on){plug(src,cp,0);plug(cp,gOn,0)}},200)}}}}
/* mixer channel strip: EQ (low / mid / high), pan, mute and solo for every source, set from the Mixer and saved in S.mx */
/* studio processors (src/studio.js): insert slot per channel and on the master, shared vintage reverb */
let ST=null,MSLOT=null,MFX=null;setInterval(()=>{if(MFX&&S.bpm!==MFX._b){MFX._b=S.bpm;MFX.tempo(S.bpm)}},300); /* master echo follows the tempo, live */let VX=null;const STU=()=>{if(!ST){VX=makeVocalFx(ac,{bplug});ST=makeStudio(ac,{bplug,extra:VX});VX.useIr(ST.ir)}return ST};
/* vocal effects (src/vocalfx.js): the echo keeps time with the song that is playing: a loaded song has its own tempo and Speed */
const vxBpm=id=>{const b=id.startsWith('song:')?window.__songBpm?.():0;return b?b*(window.__songRate?.()||1):S.bpm||100};
setInterval(()=>{if(!ac)return;for(const [id,m] of Object.entries(MX))if(m.vf&&m.vfB!==vxBpm(id)&&S.mx?.[id]?.ve>0)vxSide(id,m)},300);
function vxSide(id,m){const x=vxHeard(S.mx?.[id])||{};if(!m.vf&&!(x.dbl>0||x.ve>0||x.vr>0))return;if(!m.vf)m.vf=VX.side(m.ps.outs,m.pan);m.vf.apply(x,m.vfB=vxBpm(id))}
/* compressor settings from the mixer values: the one Comp knob as before; Character, attack, release, ratio and knee from the channel editor when set */
function compP(x){const c=Math.max(0,Math.min(100,+x.comp||0)),T=-c*.3,R=+x.cq>0?+x.cq:1+c*.05,K=c?6+(+x.ck||0):0,M=+x.cq>0?-T*(1-1/R)*.32:c*.08;return{c,T,R,K,M,A:(8+(+x.ca||0))/1000,L:(200+(+x.cr||0))/1000}}
const MX={};let EB=null,OTH=null,DOUT=null,OREV=null,DLG=null;function echoBus(){if(EB)return EB;const i=ac.createGain(),dl=ac.createDelay(2),fb=ac.createGain(),lp=filt('lowpass',3200,.7),hp=filt('highpass',180,.7),o=ac.createGain();fb.gain.value=.38;o.gain.value=.8;chain(i,hp,dl,lp,o);lp.connect(fb);fb.connect(dl);o.connect(DOUT);EB={in:i,dl,o};return EB} /* one shared echo for the mixer: dotted eighth in time with the tempo, darker on every repeat */
function mxChain(id){if(MX[id])return MX[id];const i=ac.createGain(),lo=filt('lowshelf',120,.7),mid=filt('peaking',1000,.8),hi=filt('highshelf',6000,.7),cp=ac.createDynamicsCompressor(),mk=ac.createGain(),pan=ac.createStereoPanner(),mu=ac.createGain(),es=ac.createGain();cp.ratio.value=1;cp.threshold.value=0;cp.knee.value=6;cp.attack.value=.008;cp.release.value=.2;es.gain.value=0;const gA=ac.createGain(),gB=ac.createGain();gA.gain.value=0;const cin=ac.createGain();chain(lo,mid,hi,gA,cin);chain(i,gB,cin);const cs=compSlot(cin,cp,mk);const ps=STU().slot(mk,pan);chain(pan,mu);mu.connect(es);es.connect(echoBus().in);MX[id]={in:i,out:mu,lo,mid,hi,gA,gB,eq:false,cp,cs,mk,ps,pan,mu,es};mxApply();return MX[id]}
/* a channel whose EQ is flat (all three bands at 0 dB, which is no change at all) takes a straight path past the three filters, so they are not computed; crossfaded, so switching is silent */
function mxEq(m,on){if(on===m.eq)return;m.eq=on;clearTimeout(m.eqT);const xf=(t)=>{[[m.gA,on?1:0],[m.gB,on?0:1]].forEach(([g,v])=>{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(1-v,t);g.gain.linearRampToValueAtTime(v,t+.02)})};
 if(on){plug(m.in,m.lo,1);xf(ac.currentTime+.01)}else m.eqT=setTimeout(()=>{if(m.eq)return;xf(ac.currentTime+.01);m.eqT=setTimeout(()=>{if(!m.eq)plug(m.in,m.lo,0)},120)},400)}
/* the keyboard's synths and the Oscillator have no mixer channel: a pan of their own (S.mx.kb.pan, S.mx.osc.pan). Two channels in, so the middle changes nothing */
const PPAN={};function playPan(id){if(!ac||!out)return out;let n=PPAN[id];if(!n||n._o!==out){n=PPAN[id]=ac.createStereoPanner();n.channelCount=2;n.channelCountMode='explicit';n.pan.value=(+S.mx?.[id]?.pan||0)/100;n.connect(out);n._o=out}return n}
function mxApply(){window.__songVox?.retune();if(!ac)return;for(const k in PPAN)PPAN[k].pan.setTargetAtTime((+S.mx?.[k]?.pan||0)/100,ac.currentTime,.02);const X=S.mx||{},chS=Object.keys(MX).some(k=>X[k]?.solo),ds=dSoloAny(),solo=chS||ds;for(const g of [OTH,OREV])g?.gain.setTargetAtTime(ds&&!chS?0:1,ac.currentTime,.01);DLG?.gain.setTargetAtTime(ds?0:1,ac.currentTime,.01);for(const [k,m] of Object.entries(MX)){const x=vxHeard(X[k])||{},t=ac.currentTime;m.lo.gain.setTargetAtTime(+x.lo||0,t,.02);m.mid.gain.setTargetAtTime(+x.mid||0,t,.02);m.hi.gain.setTargetAtTime(+x.hi||0,t,.02);mxEq(m,!!(+x.lo||+x.mid||+x.hi));if(!m._sw)m.pan.pan.setTargetAtTime((+x.pan||0)/100,t,.02);m.mu.gain.setTargetAtTime(x.mute||(solo&&!x.solo&&!(ds&&k==='drums'))?0:1,t,.01);const P=compP(x),c=P.c;m.cp.threshold.setTargetAtTime(P.T,t,.02);m.cp.knee.value=P.K;m.cp.ratio.setTargetAtTime(P.R,t,.02);m.cp.attack.value=P.A;m.cp.release.value=P.L;m.mk.gain.setTargetAtTime(10**(P.M/20),t,.02);m.cs.set(c>0);m.es.gain.setTargetAtTime((+x.echo||0)/100*.7,t,.02);
  m.lo.frequency.setTargetAtTime(120+(+x.lf||0),t,.02);m.mid.frequency.setTargetAtTime(1000+(+x.mf||0),t,.02);m.mid.Q.setTargetAtTime(.8+(+x.mq||0),t,.02);m.hi.frequency.setTargetAtTime(6000+(+x.hf||0),t,.02);m.ps.apply(x);vxSide(k,m);
  if(+x.vs>0&&!m.vs){m.vs=ac.createGain();m.vs.gain.value=0;m.mu.connect(m.vs);m.vs.connect(STU().verb(DOUT).i)}if(m.vs)m.vs.gain.setTargetAtTime((+x.vs||0)/100*.8,t,.02)}
  MSLOT?.apply(X.master);MFX?.apply(X.master,S.bpm);STU().verbSet(X.vv,Object.keys(MX).some(k=>+(X[k]||{}).vs>0));if(EB){EB.dl.delayTime.setTargetAtTime(Math.min(1.9,60/(S.bpm||100)*.75),ac.currentTime,.05);bplug(EB,'o',Object.keys(MX).some(k=>+(X[k]||{}).echo>0),[],[EB.o,DOUT],8)}} /* the shared echo rests (unplugged) while no channel sends to it */ /* comp 0..100: threshold 0..-30 dB, ratio 1..6, make-up up to +8 dB */
function mxSet(id,k,v){S.mx=S.mx||{};S.mx[id]={...(S.mx[id]||{}),[k]:v};if(!v)delete S.mx[id][k];if(!Object.keys(S.mx[id]).length)delete S.mx[id];mxApply();save()}
/* a ready-made vocal setting replaces the vocal effects of that channel; '' = as recorded. EQ, pan, level, mute and solo stay */
function vxPreset(id,name){const x={...(S.mx?.[id]||{})};for(const k of [...VXK,...VXS,'fxp','fxoff'])delete x[k];if(name){for(const [k,v] of Object.entries(vxValues(name)))if(v)x[k]=v;x.fxp=name}S.mx={...(S.mx||{}),[id]:x};if(!Object.keys(x).length)delete S.mx[id];mxApply();save()}
/* another song: its vocals start as recorded, without the effects of the song before. A solo ends with the vocals it was for: left on, it made the next song silent, with no button to switch it off */
function vxSoloOff(id){if(S.mx?.[id]?.solo)mxSet(id,'solo',false)}
function vxClear(id){vxSoloOff(id);if(VXP.some(k=>S.mx?.[id]?.[k])){const y={...S.mx[id]};for(const k of VXP)delete y[k];S.mx={...S.mx,[id]:y};if(!Object.keys(y).length)delete S.mx[id];mxApply();save()}const x=S.mx?.[id];if(x&&(x.fxp||x.fxoff||VXK.some(k=>x[k])))vxPreset(id,'')}
/* Solo on a band card and the Drums header (Dary 19 Dec: "låt mig välja att spela ett instrument ensamt"): the same solo as S in the mixer, live while playing. A part that is off is switched on, so the solo is heard */
function partSolo(id){const v=!S.mx?.[id]?.solo;if(v){if(id==='drums'){if(S.dmute)document.getElementById('drumsTop')?.click()}else if(!S.bon[id])document.querySelector(`[data-bo="${id}"]`)?.click()}mxSet(id,'solo',v);soloUi()}
function soloUi(){document.querySelectorAll('[data-psolo]').forEach(b=>{const on=!!S.mx?.[b.dataset.psolo]?.solo;if(b.classList.contains('on')!==on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-psolo]');if(b){e.preventDefault();e.stopPropagation();partSolo(b.dataset.psolo)}},true);setInterval(soloUi,400); /* the mixer's S shows here too */
let ohGain=null;
/* drum synth with morph: no samples, every hit synthesized; two sounds and a morph between them */
const DSP={'808':KITS['808'],'909':KITS['909'],'Acoustic':KITS['Acoustic'],'Deep boom':{kf:[120,42,36],kd:.9,kc:.05,kn:0,sf:[200,150],sn:.5,sd:.25,sbp:3500,hat:'metal',td:.6,tm:1.4},'Tight click':{kf:[300,90,70],kd:.18,kc:.5,kn:.1,sf:[330,240],sn:1,sd:.12,sbp:7000,hat:'noise',td:.18,tm:2.2},'Metallic':{kf:[180,55,48],kd:.35,kc:.3,kn:.2,sf:[260,200],sn:.8,sd:.18,sbp:5000,hat:'metal',td:.3,tm:2.6}};
function morphKit(){const a=DSP[S.dsA]||DSP['808'],b=DSP[S.dsB]||DSP['Tight click'],m=Math.max(0,Math.min(1,(S.dsM??0)/100)),L=(x,y)=>Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*m):typeof x==='number'?x+(y-x)*m:(m<.5?x:y),o={};for(const k in a)o[k]=L(a[k],b[k]);return o}
const K=()=>S.kit==='Drum synth (morph)'?morphKit():KITS[S.kit]||KITS['808'];
function metal(t,dec,v,dest,hpf=7000,bpf=10000){ // six detuned squares, the classic analog hat recipe
 const g=ac.createGain();env(g,t,v,dec);
 const hp=filt('highpass',hpf),bp=filt('bandpass',bpf,.8);
 [205.3,304.4,369.6,522.7,540,800].forEach(f=>{const o=ac.createOscillator();o.type='square';o.frequency.value=f*1.9;o.connect(bp);o.start(t);o.stop(t+dec+.05)});
 chain(bp,hp,g,dest);return g;
}
function nhat(t,dec,v,dest,f=9000){const g=ac.createGain();env(g,t,v,dec);chain(noise(t),filt('highpass',f*.7),filt('peaking',f,2),g,dest);return g}
const hat=(t,dec,v,d)=>K().hat==='metal'?metal(t,dec,v,d):nhat(t,dec*1.2,v*1.3,d);
const VOICES={
 kick(t,v,d){const k=K(),o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(k.kf[0]*DR,t);o.frequency.exponentialRampToValueAtTime(k.kf[1]*DR,t+.1);o.frequency.exponentialRampToValueAtTime(k.kf[2]*DR,t+k.kd);env(g,t,v*1.1,k.kd);chain(o,g,d);o.start(t);o.stop(t+k.kd+.15);
  if(k.kn){const ng=ac.createGain();env(ng,t,v*k.kn,.06);chain(noise(t),filt('lowpass',900),ng,d)}
  const c=ac.createOscillator(),cg=ac.createGain();c.type='square';c.frequency.value=900;env(cg,t,v*k.kc,.012);chain(c,filt('lowpass',3000),cg,d);c.start(t);c.stop(t+.03)},
 snare(t,v,d){const k=K(),o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(k.sf[0]*DR,t);o.frequency.exponentialRampToValueAtTime(k.sf[1]*DR,t+.08);env(g,t,v*.55,.11);chain(o,g,d);o.start(t);o.stop(t+.2);
  const n=noise(t),ng=ac.createGain();env(ng,t,v*k.sn,k.sd);chain(n,filt('highpass',1200),filt('peaking',k.sbp),ng,d)},
 clap(t,v,d){const n=noise(t),g=ac.createGain();g.gain.setValueAtTime(0.0001,t);
  [0,.011,.022].forEach(o=>{g.gain.setValueAtTime(v*.9,t+o);g.gain.exponentialRampToValueAtTime(v*.15,t+o+.009)});
  g.gain.setValueAtTime(v*.7,t+.031);g.gain.exponentialRampToValueAtTime(0.0001,t+.25);chain(n,filt('bandpass',1300,1.4),g,d)},
 ch(t,v,d){if(ohGain){ohGain.gain.cancelScheduledValues(t);ohGain.gain.setTargetAtTime(0.0001,t,.008);ohGain=null}hat(t,.05,v*.5,d)},
 oh(t,v,d){ohGain=hat(t,.38,v*.45,d)},
 lt(t,v,d){tom(t,v,d,120)},ht(t,v,d){tom(t,v,d,190)},
 cb(t,v,d){const g=ac.createGain();env(g,t,v*.35,.28);const bp=filt('bandpass',800,2);[540,800].forEach(f=>{const o=ac.createOscillator();o.type='square';o.frequency.value=f;o.connect(bp);o.start(t);o.stop(t+.35)});chain(bp,g,d)},
 rim(t,v,d){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=1700;env(g,t,v*.5,.03);chain(o,filt('highpass',600),g,d);o.start(t);o.stop(t+.06);
  const ng=ac.createGain();env(ng,t,v*.3,.015);chain(noise(t),filt('bandpass',3500,1),ng,d)},
 sh(t,v,d){const g=ac.createGain();env(g,t,v*.35,.05,.012);chain(noise(t),filt('bandpass',7000,1.5),g,d)},
 ride(t,v,d){metal(t,1.1,v*.22,d,4500,8000);const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=3200;env(g,t,v*.05,.6);chain(o,g,d);o.start(t);o.stop(t+.7)},
 crash(t,v,d){metal(t,1.5,v*.25,d,4000,7000);const g=ac.createGain();env(g,t,v*.45,1.6,.003);chain(noise(t),filt('highpass',4500),g,d)},
 conga(t,v,d){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(380,t);o.frequency.exponentialRampToValueAtTime(320,t+.05);env(g,t,v*.7,.22);chain(o,g,d);o.start(t);o.stop(t+.3)},
 bass(t,v,d,acc){const f=55*2**((S.key-9)/12)*(acc?1.5:1),o=ac.createOscillator(),g=ac.createGain(),ws=ac.createWaveShaper(),c=new Float32Array(256);
  for(let i=0;i<256;i++){const x=i/128-1;c[i]=Math.tanh(2.2*x)}ws.curve=c;
  o.frequency.setValueAtTime(f*2,t);o.frequency.exponentialRampToValueAtTime(f,t+.04);env(g,t,Math.min(1,v)*.9,.75,.004);chain(o,ws,g,d);o.start(t);o.stop(t+.9)}
};
function tom(t,v,d,f){f*=DR;const k=K(),o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f*k.tm,t);o.frequency.exponentialRampToValueAtTime(f,t+.08);env(g,t,v*.8,k.td);chain(o,g,d);o.start(t);o.stop(t+.5)}
/* the mixer's drum meters: hits are placed ahead of time, so each drum keeps its coming hits, and the meter reads the last one that has sounded */
const DHIT=[];const dHit=(i,t,v)=>{const q=DHIT[i]||(DHIT[i]=[]);q.push({t:performance.now()+Math.max(0,(t-ac.currentTime)*1000),v});if(q.length>64)q.shift()};
const dHitNow=i=>{const now=performance.now();let b;for(const h of DHIT[i]||[])if(h.t<=now&&(!b||h.t>=b.t))b=h;return b};
let DPAN={};const dmx=id=>(S.dmx||{})[id]||{},dSoloAny=()=>Object.values(S.dmx||{}).some(x=>x?.s); /* the mixer's per-drum mute / solo / pan (S.dmx[track id] = {m,s,p}) */
function dkPan(id,base){const p=+dmx(id).p||0;let n=DPAN[id];if(!p&&!n)return base;if(!n){n=DPAN[id]=ac.createStereoPanner();n.connect(base);n._b=base}else if(n._b!==base){n.disconnect();n.connect(base);n._b=base}n.pan.value=p/100;return n} /* a panner only for a drum that was ever panned */
const dkOut=i=>dkPan(TRACKS[i].id,drumBus);
/* Choose drums (mixer, Dary 21 Dec: "välja in och välja bort enskilda trummor"): one on/off per drum for beats, real drummers, fills and songs. Off = S.dmx[id].m; the M in the drum grid (S.mute) is the same switch.
   A drum the beat does not use, chosen in, plays a simple figure of its own on top (S.dxt[id]), so the beat and the real drummer stay as they are */
let DPRV=false; /* ▶ in the mixer is heard also for a drum that is off */
const dkIsOn=i=>!S.mute[i]&&!dmx(TRACKS[i].id).m&&S.vol[i]>0;
const DXP=Object.fromEntries(Object.entries({kick:'X.......X.......',snare:'....X.......X...',clap:'....X.......X...',ch:'X.x.X.x.X.x.X.x.',oh:'..............X.',lt:'..............X.',ht:'............X...',cb:'X...x...X...x...',rim:'....X.......X...',sh:'X.x.X.x.X.x.X.x.',ride:'X.x.X.x.X.x.X.x.',crash:'X...............',conga:'..x...XX..x...XX'}).map(([k,p])=>[k,p.split('').map(c=>c==='X'?.8:c==='x'?.5:0)]));
const RDU=new WeakMap();function rdUses(G){let u=RDU.get(G);if(!u){u=new Set();if(G.fd)G.parsed.forEach((_,b)=>fdBar(G,b,.5).forEach(h=>u.add(TIX[h[1]])));else G.bars.forEach(B=>B.forEach(h=>u.add(h[1])));RDU.set(G,u)}return u} /* the drums a real drummer's performance touches */
const dkPats=()=>S.song?[...new Set(chainIdx())].map(l=>l===S.cur?S.pat:S.loops[l]).filter(Boolean):S.dlay?.length>1?S.dlay.map(l=>l===S.cur?S.pat:S.loops[l]).filter(Boolean):[S.pat]; /* the patterns that play */
function dkInBeat(i,G=rdGroove(),P=dkPats()){if(G)return rdUses(G).has(i);if(P.some(p=>p[i]?.some(x=>x)))return true; /* the programmed beat: its steps, and the drums its variations and fills bring in (grooveHits) */
 const id=TRACKS[i].id,ch=P.some(p=>p[TIX.ch]?.some(x=>x)),fill=S.dfill&&S.dfill!=='off';return (S.dvar||'light')!=='off'&&ch&&(id==='ride'||id==='oh')||!!fill&&(id==='crash'||id==='lt'||id==='ht')}
function dkSet(i,on){const id=TRACKS[i].id;S.dmx=S.dmx||{};const d=S.dmx[id]=S.dmx[id]||{};if(on){delete d.m;S.mute[i]=false;if(!(S.vol[i]>0)){S.vol[i]=80;syncCtl();render()}if(!dkInBeat(i)&&DXP[id])S.dxt={...(S.dxt||{}),[id]:1}}else{d.m=true;if(d.s){delete d.s;delete d.a;setTimeout(mxApply,0)}if(S.dxt?.[id]){delete S.dxt[id];if(!dkInBeat(i)){delete d.m}}}if(!Object.keys(d).length)delete S.dmx[id];dkGrid();save()}
/* Solo on one drum: only the soloed drums are heard, every other instrument is silent (Dary 21 Dec); solo off brings all back. A drum that was off comes in for as long as its solo lasts (d.a) */
function dkSolo(i,v){const id=TRACKS[i].id;S.dmx=S.dmx||{};if(v){const was=dkIsOn(i)&&(dkInBeat(i)||!!S.dxt?.[id]);if(!was)dkSet(i,true);if(S.dmute)$('drumsTop')?.click();S.dmx[id]={...(S.dmx[id]||{}),s:true,...(was?{}:{a:1})}}else{const d=S.dmx[id];if(d){const a=d.a;delete d.s;delete d.a;if(!Object.keys(d).length)delete S.dmx[id];if(a)dkSet(i,false)}}mxApply();save()}
function dkGrid(){document.querySelectorAll('#grid [data-m]').forEach(b=>{const v=S.mute[+b.dataset.m]||!!dmx(TRACKS[+b.dataset.m].id).m;b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)})}
function dkAllIn(){S.mute=TRACKS.map(()=>false);S.dxt={};if(S.dmx)for(const id in S.dmx){delete S.dmx[id].m;delete S.dmx[id].s;delete S.dmx[id].a;if(!Object.keys(S.dmx[id]).length)delete S.dmx[id]}dkGrid();mxApply()} /* the whole kit as the beat has it; also when a genre or style recipe is applied */
let VKIT=null;const VLD=()=>!!(S.vdlead&&VDR?.leads?.()); /* S.vdlead: "the drum machine leads the band", set only by its own button (or window.__p16vd.lead from the Workflow tab); it only counts while the machine is switched on */ /* set only by the Volca Drum-style machine's own kit pick (src/vdrum.js): every drum hit (beats, genres, real drummer, fills, songs) plays on it instead of the recorded kit */
function trig(i,t,vel,song){if(S.dmute&&!song)return;if(!song&&VLD()&&!dSoloAny())return; /* the drum machine leads the band (its own hand-picked choice): the app's drums rest, except a drum soloed in the mixer */if(!song&&S.dloop&&MINE[S.dloop]&&!S.dloopBeat&&!dSoloAny())return; /* a drum loop from a song replaces the beat (tick "with the beat" to keep both) */if(!(S.vol[i]>0))return;if(!DPRV){const d=dmx(TRACKS[i].id);if(d.m||(dSoloAny()&&!d.s))return}dHit(i,t,vel);if(VKIT){VKIT(TRACKS[i].id,t,vel*(S.vol[i]/80));return} /* a track pulled down to 0 is silent: beats, fills and solos alike */ /* drums off: the band and your loops play on their own */if(TRACKS[i].id==='bass'&&S.band&&!SMP[i])return; // the synth 808 line is silent while the band plays: the band's recorded bass takes over (unless you loaded your own sample)

 if(timpTom(i,t,vel))return; /* Drums > Timpani: the toms are timpani */
 const g=ac.createGain(),k=S.tape/100;g.gain.value=(S.vol[i]/100)**1.5*(DSOLO?((S.svol??80)/100)**1.5*.45:1);let gOn=0;const G=()=>{if(!gOn){gOn=1;g.connect(dkOut(i))}return g}; /* connected only when this hit uses it: recorded kits have their own path, and an unused gain on the drum bus still costs the audio thread */
 DR=1+(Math.random()-.5)*.03*k;vel*=1+(Math.random()-.5)*.1*k; // component drift: no two analog hits are identical
 {const tid=TRACKS[i].id,md=S.dstick!=='sticks'&&S.dstick&&BRU.has('brush',tid)?'brush':(S.snoff&&tid==='snare'?'off':null);if(md){BRU.init(ac);if(BRU.hit(md,tid,t,vel,G()))return}} /* brushes or snare wires off: real recordings instead of the kit's stick hits */
 if(!SMP[i]&&kitHit(i,t,vel))return; /* your own sample on a track (or a kit made from a song) plays instead of the kit's drum */
 G();
 if(SMP[i]){const s=ac.createBufferSource(),sg=ac.createGain();s.buffer=SMP[i]._zones?pickZ(SMP[i],60,vel):SMP[i];s.playbackRate.value=DR;sg.gain.value=Math.min(1.2,vel);chain(s,sg,g);s.start(t);return}
 if(KITLIST[S.kit])return; // recorded kit still loading, or a track the kit has no recording for (the drum grid's 808 bass line): stay silent rather than play a synth (Dary, 13 Dec: never synth). Your own sample on the track still plays (above)
 return; /* the old synthesized drum voices (VOICES) are never played: only recorded kits and your own samples */
}

/* ---------- band: bass, rhythm guitar, electric piano, harmonica ---------- */
const SNDLVL={"bass":{"Flatwound bass (dry)":0.8,"Flatwound bass (deep, Bass VI)":-1.4,"Timpani (rolls on long notes)":8.0,"Timpani":8.0,"Finger bass (5-string, neck pickup)":-2.3,"Finger bass (warm, bass amp)":-4.7,"Finger bass (driven, dUg pedal)":-3.9,"Picked bass (bridge pickup)":-1.4,"Picked bass (rock, dUg pedal)":-3.7,"Contrabass (bowed)":7.5,"Contrabass (pizzicato)":16.0,"Jazz bass":5.0,"Jazz bass punchy":4.0,"Slap":4.0,"Tuba":18.0},"gtr":{"Recorded solid-body clean":4.0,"Recorded solid-body single-coil":3.5,"Recorded hollow-body":4.5,"Clean electric":-0.5,"Muted":7.0,"Overdrive":-3.0,"Distortion":-3.5,"Acoustic steel":-3.0,"Humbucker crunch (LP-style)":-3.5,"Single-coil (S-style)":4.0,"Single-coil quack (S-style)":7.5,"Mellotron guitar":7.5},"ep":{"Hammond M100 (jazz, percussion)":7.5,"Hammond M100 (gospel)":3.0,"Hammond M100 (blues)":1.5,"Hammond M100 (soul, percussion)":9.5,"Hammond M100 (ballad)":8.5,"Hammond M100 (rock, all drawbars)":-5.0,"Bouzouki":3.0,"Mandolin":1.5,"Banjo":1.5,"Ukulele":3.0,"String orchestra (legato)":4.5,"String orchestra (octaves)":-1.0,"String orchestra (tremolo)":4.0,"String orchestra (pizzicato)":-4.0,"String orchestra (spiccato)":0.0,"Chamber strings (solo players)":4.5,"Violas (section)":2.5,"Cellos (section)":1.0,"Horns (brass section)":5.0,"Wurlitzer":-10.0,"Rhodes-style":-8.5,"CP80":-11.0,"Pianet":-12.0,"Clavinet":-12.0,"Mellotron strings":4.5,"Mellotron violins":7.5,"Mellotron cello":3.0,"Mellotron choir":3.5,"Strings section":13.5,"Pipe organ":-5.5,"Church organ (loud)":-4.0,"Concert harp":8.0,"Vibraphone":9.0,"Marimba":7.5,"Glockenspiel":6.0,"Tubular bells":-3.5},"harp":{"Hammond M100 (jazz, percussion)":14.5,"Hammond M100 (gospel)":12.0,"Hammond M100 (blues)":9.5,"Hammond M100 (soul, percussion)":14.0,"Hammond M100 (ballad)":14.5,"Hammond M100 (rock, all drawbars)":3.0,"Bouzouki":2.0,"Violas (section)":-4.5,"Cellos (section)":-4.0,"Violins (tremolo)":2.5,"Violins (pizzicato)":4.0,"Violin (pizzicato)":2.5,"Tenor sax":-0.5,"Tenor sax (straight)":-3.5,"Soprano sax":-3.5,"French horn":-6.0,"Clarinet":-3.0,"Violin":0.5,"Ocarina":-3.5,"Glockenspiel":3.5,"Slide guitar":3.5,"Steel guitar":5.0,"Hollow-body lead guitar":4.5,"Clean lead guitar":7.5,"Humbucker lead guitar (LP-style)":3.5,"Single-coil lead guitar (S-style)":11.0,"Overdriven solo guitar":3.5,"Distorted lead guitar":2.5,"Fuzz lead guitar":-0.5,"Mellotron flute":-0.5,"Mellotron violins":6.0},"vox":{}}; /* re-measured Dec 13 (docs/sound-audit.md): dB that brings each sound to its part's median level, gated rms through the whole chain with its own amp; sounds within 3 dB keep their old value; renamed sounds copy the recording they now use */
SNDLVL.gtrb=SNDLVL.gtr;SNDLVL.harpb=SNDLVL.harp;
const BAND=[{id:'bass',n:'Bass'},{id:'gtr',n:'Rhythm guitar'},{id:'ep',n:'Keys'},{id:'harp',n:'Lead'},{id:'vox',n:'Voices'},{id:'gtrb',n:'Rhythm guitar 2',of:'gtr'},{id:'harpb',n:'Second lead',of:'harp'}];
/* Extra instruments (Dary 19 Dec: "gör så att det går att lägga till nya instrument i mixern"): up to 6 more players, x1..x6. Each is added from the mixer's
   + Add instrument with a type (bass, guitar, keys, lead, voices): it plays that part's line its own way (same, octave up/down, off-beats) with any recorded sound,
   with its own amp, effects, volume and mixer channel. S.xr[id] = its type; a slot without a type does not exist (no audio nodes, no card) */
const XIDS=['x1','x2','x3','x4','x5','x6'],XROLE={bass:'Bass',gtr:'Guitar',ep:'Keys',harp:'Lead',vox:'Voices'},XBASE={bass:1,gtr:2,ep:1,harp:2,vox:1};S.xr=S.xr||{};
const xName=id=>{const r=S.xr[id]||'gtr';if(S.xn?.[id])return S.xn[id];const same=XIDS.filter(x=>S.xr[x]===r);return XROLE[r]+' '+(XBASE[r]+1+same.indexOf(id))};
XIDS.forEach(id=>BAND.push({id,x:1,get n(){return xName(id)},get of(){return S.xr[id]||'gtr'}}));
const XON=b=>!b.x||!!S.xr[b.id],BANDX=()=>BAND.filter(XON); /* the band members that exist now */
/* Dary (Dec 12): more rhythm and lead players at the same time. 'Rhythm guitar 2' and 'Second lead' are full band members with their own sound, amp, effects,
   volume and mixer channel; they play what the first one plays (same part, an octave up or down, or off-beats) and are off until switched on */
let PVR='ep'; /* All instruments window: the part whose sound is being listened to (channels pv and pvh, see HEAR) */
const RL=id=>id==='pv'?PVR:id==='pvh'?'harp':id==='gtrb'?'gtr':id==='harpb'?'harp':id[0]==='x'&&XIDS.includes(id)?(S.xr[id]||'gtr'):id,EXTRA=id=>id==='gtrb'||id==='harpb'||XIDS.includes(id);
const Q={maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],min7:[0,3,7,10],
 /* more colours for the chord assistant (src/ideas.js): third and seventh stay at index 1 and 3 */
 dim:[0,3,6],aug:[0,4,8],sus2:[0,2,7],sus4:[0,5,7],add9:[0,4,7,14],madd9:[0,3,7,14],'6':[0,4,7,9],min6:[0,3,7,9],'9':[0,4,7,10,14],maj9:[0,4,7,11,14],min9:[0,3,7,10,14],m7b5:[0,3,6,10],dim7:[0,3,6,9],'7sus4':[0,5,7,10]};
const SUF={maj:'',min:'m','7':'7',maj7:'maj7',min7:'m7',dim:'dim',aug:'+',sus2:'sus2',sus4:'sus4',add9:'add9',madd9:'m(add9)','6':'6',min6:'m6','9':'9',maj9:'maj9',min9:'m9',m7b5:'m7♭5',dim7:'dim7','7sus4':'7sus4'};
const PROGS={
 '12-bar blues':'0:7 0:7 0:7 0:7 5:7 5:7 0:7 0:7 7:7 5:7 0:7 7:7',
 'Quick-change blues':'0:7 5:7 0:7 0:7 5:7 5:7 0:7 0:7 7:7 5:7 0:7 7:7',
 'Minor blues':'0:min7 0:min7 0:min7 0:min7 5:min7 5:min7 0:min7 0:min7 8:7 7:7 0:min7 7:7',
 'Minor blues, quick change':'0:min7 5:min7 0:min7 0:min7 5:min7 5:min7 0:min7 0:min7 8:maj7 7:7 0:min7 7:7',
 'Pop I–V–vi–IV':'0:maj 7:maj 9:min 5:maj',
 '50s I–vi–IV–V':'0:maj 9:min 5:maj 7:maj',
 'Rock I–IV–V':'0:maj 0:maj 5:maj 7:maj',
 'Rock I–IV–V–I':'0:maj 5:maj 7:maj 0:maj', /* the major twin of Minor i–iv–v: Am Dm Em Am becomes A D E A */
 'Minor i–VI–III–VII':'0:min 8:maj 3:maj 10:maj',
 'Soul i7–iv7':'0:min7 0:min7 5:min7 5:min7',
 'Jazz ii–V–I':'2:min7 7:7 0:maj7 0:maj7',
 'Funk vamp':'0:7 0:7 0:7 5:7',
 'Reggae I–IV':'0:maj 0:maj 5:maj 5:maj',
 // minor keys
 'Minor i–iv–v':'0:min 5:min 7:min 0:min',
 'Minor i–iv–V7':'0:min 5:min 7:7 0:min',
 'Andalusian i–VII–VI–V':'0:min 10:maj 8:maj 7:7',
 'Minor rock i–VII–VI–VII':'0:min 10:maj 8:maj 10:maj',
 'Minor ballad i–VI–iv–V':'0:min 8:maj 5:min 7:7',
 'Minor i–VI–VII–i':'0:min 8:maj 10:maj 0:min',
 'Dorian i7–IV7':'0:min7 0:min7 5:7 5:7',
 'Minor jazz i7–iv7–V7':'0:min7 5:min7 7:7 0:min7',
 'Reggae minor i–iv':'0:min 0:min 5:min 5:min',
 'Post-punk i–VI':'0:min 0:min 8:maj 8:maj',
 'March I–IV–V7–I':'0:maj 5:maj 7:7 0:maj',
 'Waltz I–I–V7–V7–V7–V7–I–I':'0:maj 0:maj 7:7 7:7 7:7 7:7 0:maj 0:maj',
 'Punk I–V–vi–IV':'0:maj 7:maj 9:min 5:maj',
 /* more chords per genre (Dary 19 Dec: "fixa chords till alla genrer"); names with 'minor' count as minor keys */
 'Rock I–bVII–IV':'0:maj 10:maj 5:maj 0:maj','Punk I–IV–V–IV':'0:maj 5:maj 7:maj 5:maj','Punk I–bVII–IV':'0:maj 10:maj 5:maj 5:maj',
 'Metal minor i–bVI–bVII':'0:min 0:min 8:maj 10:maj','Metal minor i–bII':'0:min 0:min 1:maj 0:min','Pop vi–IV–I–V':'9:min 5:maj 0:maj 7:maj',
 'Funk one-chord 9':'0:9 0:9 0:9 0:9','Disco minor i7–iv7':'0:min7 5:min7 0:min7 5:min7','Disco I–vi–ii–V':'0:maj7 9:min7 2:min7 7:7',
 'Hip hop minor i7–VI7':'0:min7 0:min7 8:maj7 8:maj7','Bossa ii–V–I–VI7':'2:min7 7:7 0:maj7 9:7','Bossa I–II7–ii–V':'0:maj7 2:7 2:min7 7:7',
 'Reggae I–IV–I–V':'0:maj 5:maj 0:maj 7:maj','Polka I–V7':'0:maj 7:7 7:7 0:maj','Tango minor i–V7':'0:min 7:7 0:min 7:7',
 'Tango minor i–VI–V7':'0:min 8:maj 7:7 7:7','Afro I–IV–vi–V':'0:maj 5:maj 9:min 7:maj'};
/* the chords each genre usually uses, by melody family (FAM); shown first in the Chords picker, the first fitting one is picked with the genre */
const GPROG={blues:['12-bar blues','Quick-change blues','Minor blues','Minor blues, quick change'],
 rock:['Rock I–IV–V','Rock I–IV–V–I','Rock I–bVII–IV','50s I–vi–IV–V','Minor rock i–VII–VI–VII'],
 punk:['Rock I–IV–V','Punk I–IV–V–IV','Punk I–bVII–IV','Punk I–V–vi–IV','Minor i–iv–v'],
 postpunk:['Post-punk i–VI','Minor i–VI–III–VII','Minor i–VI–VII–i','Dorian i7–IV7'],
 metal:['Metal minor i–bVI–bVII','Minor rock i–VII–VI–VII','Metal minor i–bII','Andalusian i–VII–VI–V'],
 pop:['Pop I–V–vi–IV','50s I–vi–IV–V','Pop vi–IV–I–V','Minor i–VI–III–VII'],
 funk:['Funk vamp','Funk one-chord 9','Dorian i7–IV7','Soul i7–iv7'],
 disco:['Disco minor i7–iv7','Disco I–vi–ii–V','Dorian i7–IV7','Minor i–VI–III–VII'],
 hiphop:['Soul i7–iv7','Hip hop minor i7–VI7','Minor i–VI–III–VII','Jazz ii–V–I'],
 rnb:['Soul i7–iv7','Jazz ii–V–I','Pop I–V–vi–IV','Minor ballad i–VI–iv–V'],
 jazz:['Jazz ii–V–I','Minor jazz i7–iv7–V7','Bossa ii–V–I–VI7','Dorian i7–IV7'],
 bossa:['Jazz ii–V–I','Bossa ii–V–I–VI7','Bossa I–II7–ii–V','Minor jazz i7–iv7–V7'],
 dance:['Minor i–VI–III–VII','Soul i7–iv7','Pop vi–IV–I–V','Dorian i7–IV7'],
 reggae:['Reggae I–IV','Reggae I–IV–I–V','Reggae minor i–iv','Pop I–V–vi–IV'],
 march:['March I–IV–V7–I','Polka I–V7','Minor i–iv–V7'],
 waltz:['Waltz I–I–V7–V7–V7–V7–I–I','March I–IV–V7–I','Minor i–iv–V7'],
 tango:['Minor i–iv–V7','Tango minor i–V7','Andalusian i–VII–VI–V','Tango minor i–VI–V7'],
 afro:['Pop I–V–vi–IV','Afro I–IV–vi–V','Reggae I–IV']};
const gProgs=()=>(GPROG[FAM[S.genre]]||[]).filter(k=>PROGS[k]);
const MYP=k=>/^My chords: /.test(k||'')?(S.myprogs||[]).find(p=>'My chords: '+p.n===k):null; /* progressions you built in the chord assistant (src/ideas.js), saved with the song */
const isMinor=k=>{const my=MYP(k);return my?!!my.minor:/Minor|minor|Soul i7|Andalusian|Dorian|Post-punk i/.test(k)};
const parseProg=s=>s.split(' ').map(x=>{const[a,b]=x.split(':');return{r:+a,q:b}});
const STYLES=['Blues','Pop','Funk','Reggae','Soul','Dance','Punk','Post-punk','March','Waltz','Tango'];
const AUTO={'Boom bap':['Soul','Soul i7–iv7'],'Lo-fi':['Soul','Jazz ii–V–I'],'Trap':['Soul','Minor i–VI–III–VII'],'Drill':['Soul','Minor i–VI–III–VII'],
 'House':['Dance','Soul i7–iv7'],'Deep house':['Soul','Jazz ii–V–I'],'Techno':['Dance','Minor i–VI–III–VII'],'Electro':['Dance','Minor i–VI–III–VII'],'Drum & bass':['Dance','Minor i–VI–III–VII'],'Breakbeat':['Funk','Funk vamp'],'Dubstep':['Dance','Minor i–VI–III–VII'],
 'Rock':['Pop','Rock I–IV–V'],'Punk':['Punk','Rock I–IV–V'],'R&B':['Soul','Soul i7–iv7'],'Double kick':['Punk','Minor rock i–VII–VI–VII'],'Double kick gallop':['Punk','Minor rock i–VII–VI–VII'],'Post-punk':['Post-punk','Post-punk i–VI'],'Pop':['Pop','Pop I–V–vi–IV'],'Funk':['Funk','Funk vamp'],'Disco':['Funk','Soul i7–iv7'],'Shuffle':['Blues','12-bar blues'],'Metal':['Pop','Minor i–VI–III–VII'],
 'Slow blues':['Blues','Quick-change blues'],'Minor blues':['Blues','Minor blues'],'Blues shuffle':['Blues','12-bar blues'],'Chicago shuffle':['Blues','12-bar blues'],'Texas shuffle':['Blues','Quick-change blues'],'Boogie':['Blues','12-bar blues'],
 'Reggaeton':['Reggae','Minor i–VI–III–VII'],'Afrobeats':['Funk','Pop I–V–vi–IV'],'Reggae':['Reggae','Reggae I–IV'],'Bossa nova':['Soul','Jazz ii–V–I'],'Big band swing':['Blues','12-bar blues'],'Big band swing (Miller style)':['Blues','12-bar blues'],'Slow march':['March','Minor i–iv–V7'],'March':['March','March I–IV–V7–I'],'Parade march':['March','March I–IV–V7–I'],'Quick march (2/4)':['March','March I–IV–V7–I'],'Snare roll':['March','March I–IV–V7–I'],'Roll march':['March','March I–IV–V7–I'],'Polka':['March','March I–IV–V7–I'],'Pipe march, snare (Scotland the Brave)':['March','March I–IV–V7–I'],'Pipe march, full corps (Scotland the Brave)':['March','March I–IV–V7–I'],'Slow air 3/4, snare (Amazing Grace)':['Waltz','March I–IV–V7–I'],'Slow air 3/4, full corps (Amazing Grace)':['Waltz','March I–IV–V7–I'],'Slow air 4/4, snare (Loch Lomond)':['March','March I–IV–V7–I'],'Slow air 4/4, full corps (Loch Lomond)':['March','March I–IV–V7–I'],'Reel, snare':['March','March I–IV–V7–I'],'Reel, full corps':['March','March I–IV–V7–I'],'Piobaireachd, snare':['March','March I–IV–V7–I'],'Piobaireachd, full corps':['March','March I–IV–V7–I'],'Slow waltz':['Waltz','Waltz I–I–V7–V7–V7–V7–I–I'],'Viennese waltz':['Waltz','Waltz I–I–V7–V7–V7–V7–I–I'],'Tango':['Tango','Minor i–iv–V7'],'Habanera tango':['Tango','Andalusian i–VII–VI–V'],'Empty':['Pop','Pop I–V–vi–IV']};
const mf=m=>440*2**((m-69)/12);
const voice=(pc,ints,lo)=>ints.map(i=>lo+(((pc+i-lo)%12)+12)%12).sort((a,b)=>a-b);
const lowIn=(pc,lo)=>lo+(((pc-lo)%12)+12)%12;
const progStr=k=>PROGS[k]||MYP(k)?.s;
const progA=()=>parseProg(progStr(S.prog)||PROGS['Pop I–V–vi–IV']);
/* A, B and C themes (Dary, Dec 20): A is "Chords"; B and C are two more chord progressions. Form A, A+B, A+C or A+B+C plays them one after the other and loops. */
const FORMS=['A','A+B','A+C','A+B+C'];let THC={k:'',v:null};
const THM=()=>{const f=FORMS.includes(S.form)?S.form:'A',k=[f,S.prog,S.thB,S.thC,progStr(S.prog),progStr(S.thB),progStr(S.thC)].join('|');if(THC.k===k)return THC.v;
 const v=[{t:'A',name:S.prog,p:progA()}];if(f.includes('B')&&progStr(S.thB))v.push({t:'B',name:S.thB,p:parseProg(progStr(S.thB))});if(f.includes('C')&&progStr(S.thC))v.push({t:'C',name:S.thC,p:parseProg(progStr(S.thC))});
 v.all=v.flatMap(x=>x.p);THC={k,v};return v};
const prog=()=>THM().all;
/* A song built from a groove (Workflow; Dary, Dec 22: "jag vill kunna bygga låtar efter grooves", "som ett aktivt val eller inte"). A song part (S.arr) may carry
   th: the theme it plays, A, B or C (its chords start with the part; a theme without chords of its own uses A's), and off: the steps that rest in it ('bass','comp','melody').
   S.glead = "The groove leads the song": the drummer you chose plays on through the parts, and a genre or style never swaps the groove (src/workflow.js). Off = as before, the genre is in charge */
const secAt=bar=>{if(!(S.song&&S.useArr&&S.arr?.length))return null;let n=0;for(const x of S.arr)n+=x.bars;if(!n)return null;let i=((bar%n)+n)%n;for(const x of S.arr){if(i<x.bars)return {x,i,n:x.bars};i-=x.bars}return null};
const secTh=bar=>{const q=secAt(bar);if(!q?.x.th||q.x.prog)return null;const t=q.x.th,nm=(t==='B'?S.thB:t==='C'?S.thC:'')||S.prog,name=progStr(nm)?nm:S.prog,p=parseProg(progStr(name)||PROGS['Pop I–V–vi–IV']);return {t,name,i:q.i%p.length,n:p.length,c:p[q.i%p.length],k:q.i}};
const songTh=()=>!!(S.song&&S.useArr&&S.arr?.some(x=>x.th));
const secRest=(id,bar)=>{const o=secAt(bar)?.x.off;return !!o?.length&&id!=='drums'&&o.includes({bass:'bass',harp:'melody'}[RL(id)]||'comp')};
const thPos=bar=>{const sT=secTh(bar);if(sT)return sT;const T=THM(),n=T.all.length;let i=((bar%n)+n)%n;for(const x of T){if(i<x.p.length)return {t:x.t,name:x.name,i,n:x.p.length};i-=x.p.length}return {t:'A',name:S.prog,i:0,n:1}};
window.__p16theme=thPos;
const thVar=bar=>{if((S.form||'A')==='A'&&!secTh(bar))return S.bvar;const t=thPos(bar).t;return t==='A'?S.bvar:(S.thv?.[t]||S.bvar)}; /* each theme can have its own Variation; empty = same as A */
window.__p16thVar=thVar;
/* each theme in its own key (B and C: semitones up or down from the song key) and major or minor (the theme's chords decide; Major/Minor buttons swap them). While the band works out a bar, the key and the scale are the theme's */
let THMI=null;const MINOR=()=>THMI??isMinor(S.prog);
const thOn=()=>songTh()||(S.form||'A')!=='A'&&!(S.song&&S.useArr&&S.arr?.some(x=>x.prog));
const thKey=t=>t==='A'?0:(+S.thk?.[t]||0);
window.__p16themeAt=bar=>{if(!thOn())return null;const p=thPos(bar),o=thKey(p.t);return {...p,key:CHN[((S.key+o)%12+12)%12]+(isMinor(p.name)?'m':'')}}; /* the Timeline shows which theme plays */
function secChord(bar){if(!(S.song&&S.useArr&&S.arr?.some(x=>x.prog)))return null;let sq;try{sq=SEQ()}catch(e){return null}const n=sq.length,i=((bar%n)+n)%n,sec=sq[i];if(!sec?.prog||!progStr(sec.prog))return null;let k=i;while(k>0&&sq[k-1]===sec)k--;const p=parseProg(progStr(sec.prog));return p[(i-k)%p.length]} /* a song section can have its own chords (Song parts: Chords) */
const chordAt=bar=>{const f=window.__p16chord?.(bar)||LV()?.chord(bar)||loopChord(bar)||secChord(bar);if(f)return f;{const sT=secTh(bar);if(sT)return sT.c} /* Remix: the band follows the chords found in a song */
 const p=prog(),c=p[((bar%p.length)+p.length)%p.length];return c};
const CHN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];const chordName=c=>CHN[(S.key+c.r)%12]+SUF[c.q]; // Bb and Eb read better than A# and D# in chord charts
/* the chord the band really plays in a bar, by name (Dary Dec 20: the grid showed the chart, not what played): same source as bandBar (Remix, song backing, Live, loop and Song-part chords win) and the same key (each theme, or Live row, in its own key) */
let CPG=0; /* first bar the chord grid shows */
function barTheme(bar){const lt=LV()?.theme?.(bar),nm=lt==='A'?S.prog:lt==='B'?S.thB:lt==='C'?S.thC:null;if(nm&&progStr(nm))return lt;return thOn()&&!overChord(bar)?thPos(bar).t:null} /* the theme a bar plays in, or null (Remix, song backing, Live and loop chords win over themes, in the song key) */
function overChord(bar){try{return window.__p16chord?.(bar)||LV()?.chord(bar)||loopChord(bar)||secChord(bar)||null}catch(e){return null}}
function barKeyOff(bar){const t=barTheme(bar);return t?thKey(t):0}
const barKey=bar=>((S.key+barKeyOff(bar))%12+12)%12;
/* drawn notes (piano roll, starter melodies) in theme B and C bars: moved to the theme's key and onto its chords, so they change chords with the band (Dary Dec 20). Theme A plays them as drawn */
function thRollFit(ms,bar,s){const t=barTheme(bar);if(!t||t==='A')return ms;const nm=(t==='B'?S.thB:S.thC)||S.prog,off=thKey(t);if(nm===S.prog&&!off)return ms;
 const k0=S.key;let c,sc,key;THMI=isMinor(nm);S.key=((k0+off)%12+12)%12;try{c=chordAt(bar);sc=SCL();key=S.key}finally{S.key=k0;THMI=null}if(!c)return ms;
 const pc=(key+c.r)%12,ct=Q[c.q].map(x=>(pc+x)%12),inC=n=>ct.includes(((n%12)+12)%12),inS=n=>sc.includes(((n-key)%12+12)%12),o=off>6?off-12:off<-6?off+12:off;
 const near=(m,ok)=>{for(let d=0;d<7;d++){if(ok(m-d))return m-d;if(ok(m+d))return m+d}return m};
 return ms.map(m=>{m+=o;return s%4===0||ms.length>1?near(m,inC):inS(m)?m:near(m,inS)})} /* on the beat and in drawn chords: the nearest chord note; between beats: the nearest note of the theme's scale */
function playedChord(bar){const k0=S.key;try{S.key=((k0+barKeyOff(bar))%12+12)%12;const c=chordAt(bar);return c?CHN[((S.key+c.r)%12+12)%12]+SUF[c.q]:''}catch(e){return ''}finally{S.key=k0}}
const SG=()=>(S.strum??12)/1000; /* time between the strings in one strum */
/* tight strums (Dary 20 Dec: "jag vill kunna spela tuff och rytmisk musik"): a strum may take at most a third of a sixteenth to cross the strings (fast songs get a quicker hand),
   and it is centred on the beat the way a player aims it, not started on it: before, a six-string chord at 12 ms a string finished 60 ms late, measured 12-20 ms behind the bass */
const STRUM=(t,n,gap,sd)=>{const g=n>1?Math.min(gap,(sd||stepDur())*.35/(n-1)):0;return [Math.max(ac.currentTime,t-g*(n-1)*.4),g]};
const E=(s,n,d,v,x={})=>({s,n:Array.isArray(n)?n:[n],d,v,...x});
const pickR=a=>a[Math.floor(Math.random()*a.length)];
const HARP_LICKS=[[[0,7,2,1],[2,10,2],[4,12,6]],[[8,15,2,1],[10,12,2],[12,10,2],[14,7,2]],[[0,12,4],[6,10,2],[8,7,2],[10,3,6,1]],[[4,7,10,1]],[[2,5,1],[3,6,1,1],[4,7,4],[10,10,2],[12,12,4]]];

/* ---------- lead melody: a composed 4-bar phrase instead of random licks ---------- */
// Phrases come in pairs (A then B), repeat like a song's hook, put chord tones on the strong beats,
// move stepwise in between, rise towards bar 3 and come home on a long note in bar 4.
const MELO={sig:'',cache:{}};
const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const RHY={busy:[[[0,2],[2,2],[4,4],[10,2],[12,4]],[[2,2],[4,2],[6,2],[8,4],[12,4]],[[0,3],[3,3],[6,2],[8,8]],[[0,4],[4,2],[6,2],[8,6]]],
 calm:[[[0,6],[6,2],[8,8]],[[0,8],[8,4],[12,4]],[[0,4],[4,4],[8,8]],[[2,6],[8,8]]],
 sparse:[[[0,8],[8,8]],[[0,16]],[[0,12],[12,4]],[[4,12]]]};
const END={busy:[[0,4],[4,4],[8,8]],calm:[[0,4],[8,8]],sparse:[[0,16]]};

/* ---------- harmony helpers: diatonic in the current key ---------- */
const SCL=()=>MINOR()?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
let PBAR=null; /* the bar being played: the lead's harmony notes use that bar's theme key and scale */
function inTheme(bar,fn){const t=bar==null?null:barTheme(bar);if(!t)return fn();const k0=S.key,m0=THMI;S.key=barKey(bar);THMI=isMinor(t==='A'?S.prog:t==='B'?S.thB:S.thC);try{return fn()}finally{S.key=k0;THMI=m0}}
const thDiat=(m,k)=>THMI!=null?diatC(m,k,PBAR):inTheme(PBAR,()=>diatC(m,k,PBAR));
/* a harmony note a step in the key's scale, moved onto the chord where the scale note sits a semitone from a chord note (G over E7 in A minor becomes G#, never a minor third against a major one) */
function diatC(m,k,bar){const r=diat(m,k);if(bar==null)return r;let c;try{c=chordAt(bar)}catch(e){return r}if(!c||!Q[c.q])return r;const pc=(S.key+c.r)%12,ct=Q[c.q].map(x=>(pc+x)%12),p=((r%12)+12)%12;if(ct.includes(p))return r;for(const d of [1,-1])if(ct.includes((p+d+12)%12))return r+d;return r}
function diat(m,steps){const sc=SCL(),rel=((m-S.key)%12+12)%12;let i=sc.length-1;while(i>0&&sc[i]>rel)i--; // nearest scale tone at or below
 const base=m-(rel-sc[i]),j=i+steps,oct=Math.floor(j/sc.length),k=((j%sc.length)+sc.length)%sc.length;return base-sc[i]+sc[k]+12*oct}
function chordNotes(m,mode){if(!mode||mode==='off')return [m];
 if(mode==='song')return (MINOR()?[0,3,7]:[0,4,7]).map(x=>m+x); /* one key = a whole chord: minor in a minor song, major in a major song (Dary, 20 Dec) */
 if(mode==='diatonic')return [m,diat(m,2),diat(m,4)];if(mode==='diatonic7')return [m,diat(m,2),diat(m,4),diat(m,6)];
 return ({maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],power:[0,7,12]}[mode]||[0]).map(x=>m+x)}
const HARM={off:[],up3:[2],down3:[-2],triad:[2,4],oct:[7],down6:[-5]}; // in scale steps (7 = an octave)
/* ---------- genre melody profiles: scale, rhythm, register, articulation and ornaments typical of each genre ---------- */
const FAM={'Blues shuffle':'blues','Slow blues':'blues','Minor blues':'blues','Chicago shuffle':'blues','Texas shuffle':'blues','Boogie':'blues','Shuffle':'blues',
 'Rock':'rock','Punk':'punk','Post-punk':'postpunk','Metal':'metal','Double kick':'metal','Double kick gallop':'metal','Pop':'pop','Funk':'funk','Disco':'disco',
 'Boom bap':'hiphop','Lo-fi':'jazz','Trap':'hiphop','Drill':'hiphop','R&B':'rnb','House':'dance','Deep house':'jazz','Techno':'dance','Electro':'dance','Drum & bass':'dance','Breakbeat':'funk','Dubstep':'dance',
 'Reggaeton':'hiphop','Afrobeats':'afro','Reggae':'reggae','Bossa nova':'bossa','Big band swing':'jazz','Big band swing (Miller style)':'jazz','Slow march':'march','March':'march','Parade march':'march','Quick march (2/4)':'march','Snare roll':'march','Roll march':'march','Polka':'march','Pipe march, snare (Scotland the Brave)':'march','Pipe march, full corps (Scotland the Brave)':'march','Slow air 3/4, snare (Amazing Grace)':'march','Slow air 3/4, full corps (Amazing Grace)':'march','Slow air 4/4, snare (Loch Lomond)':'march','Slow air 4/4, full corps (Loch Lomond)':'march','Reel, snare':'march','Reel, full corps':'march','Piobaireachd, snare':'march','Piobaireachd, full corps':'march','Slow waltz':'waltz','Viennese waltz':'waltz','Tango':'tango','Habanera tango':'tango'};
const MP={ // rhythms are [step,length] in 16ths per bar; sc = scale (major, minor)
 blues:{sc:[[0,2,4,7,9,10],[0,3,5,7,10]],rhy:[[[0,3],[3,1],[4,4],[10,6]],[[0,2],[2,2],[4,8]],[[2,2],[4,2],[6,2],[8,6]],[[0,8],[12,4]]],end:[[[0,4],[4,12]],[[0,12]]],hi:0,art:.9,bend:.45,rest2:1,rep:.15,chrom:.1},
 rock:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,2],[2,2],[4,2],[6,2],[8,4],[12,4]],[[0,4],[4,2],[6,2],[8,8]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]]],end:[[[0,4],[4,4],[8,8]]],hi:0,art:.85,bend:.3,rep:.2},
 punk:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10]],rhy:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],[[0,4],[4,4],[8,4],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]]],end:[[[0,4],[4,4],[8,8]]],hi:0,art:.6,rep:.55,narrow:1},
 postpunk:{sc:[[0,2,4,7,9],[0,2,3,5,7,8,10]],rhy:[[[0,8],[8,8]],[[0,12],[12,4]],[[0,6],[6,2],[8,8]],[[4,12]]],end:[[[0,16]]],hi:12,art:1,desc:1,rep:.25},
 metal:{sc:[[0,1,4,5,7,8,10],[0,2,3,5,7,8,11]],rhy:[[[0,1],[1,1],[2,1],[3,1],[4,2],[6,2],[8,1],[9,1],[10,1],[11,1],[12,4]],[[0,2],[2,2],[4,2],[6,2],[8,8]]],end:[[[0,2],[2,2],[4,12]]],hi:0,art:.8,bend:.2},
 pop:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,2],[2,2],[4,4],[10,2],[12,4]],[[2,2],[4,2],[6,2],[8,4],[12,4]],[[0,3],[3,3],[6,2],[8,8]]],end:[[[0,4],[4,4],[8,8]]],hi:0,art:.9,rep:.3},
 funk:{sc:[[0,2,3,4,7,9,10],[0,2,3,5,7,9,10]],rhy:[[[2,1],[3,1],[6,1],[8,2],[11,1],[14,2]],[[1,1],[3,2],[6,1],[7,1],[10,2],[13,1],[14,1]],[[0,1],[3,1],[4,1],[6,2],[10,1],[12,2]]],end:[[[0,2],[3,1],[6,6]]],hi:0,art:.45,rep:.3,chrom:.15},
 disco:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10]],rhy:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,4]],[[0,4],[6,2],[8,4],[14,2]]],end:[[[0,4],[4,4],[8,8]]],hi:12,art:.7,leap:.35},
 hiphop:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,6],[6,2],[8,8]],[[0,4],[6,2],[8,4],[14,2]],[[2,2],[4,6],[12,4]]],end:[[[0,12]]],hi:0,art:.95,rep:.35},
 rnb:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,6],[6,1],[7,1],[8,8]],[[0,4],[4,2],[6,1],[7,1],[8,8]],[[2,2],[4,1],[5,1],[6,2],[8,8]]],end:[[[0,2],[2,1],[3,1],[4,12]]],hi:0,art:1,chrom:.1},
 jazz:{sc:[[0,2,4,5,7,9,10],[0,2,3,5,7,9,10]],rhy:[[[0,3],[3,1],[4,3],[7,1],[8,3],[11,1],[12,4]],[[2,2],[4,2],[6,2],[8,2],[10,6]],[[0,6],[6,2],[8,3],[11,5]]],end:[[[0,3],[3,1],[4,12]]],hi:0,art:.85,chrom:.3,leap:.25},
 bossa:{sc:[[0,2,4,7,9,11],[0,2,3,5,7,9]],rhy:[[[0,6],[6,6],[12,4]],[[0,3],[3,5],[8,6],[14,2]],[[2,4],[6,6],[12,4]]],end:[[[0,16]]],hi:0,art:1,chrom:.15},
 dance:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,2],[3,2],[6,2],[8,2],[11,2],[14,2]],[[0,1],[2,1],[4,1],[6,1],[8,1],[10,1],[12,1],[14,1]],[[0,3],[3,3],[6,2],[8,3],[11,3],[14,2]]],end:[[[0,3],[3,3],[6,10]]],hi:0,art:.8,rep:.25},
 reggae:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[2,2],[6,2],[10,2],[14,2]],[[0,6],[6,2],[10,6]],[[2,4],[8,2],[10,6]]],end:[[[2,4],[8,8]]],hi:0,art:.75,rep:.3},
 march:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,11]],rhy:[[[0,3],[3,1],[4,4],[8,4],[12,4]],[[0,4],[4,2],[6,2],[8,8]],[[0,2],[2,2],[4,2],[6,2],[8,3],[11,1],[12,4]],[[0,6],[6,2],[8,4],[12,4]]],end:[[[0,4],[4,4],[8,8]],[[0,3],[3,1],[4,12]]],hi:0,art:.75,rep:.3,leap:.3}, /* a march tune: dotted rhythms, bugle-like leaps on chord tones */
 waltz:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,11]],rhy:[[[0,8],[8,4]],[[0,4],[4,4],[8,4]],[[0,6],[6,2],[8,4]],[[0,12]]],end:[[[0,12]],[[0,8],[8,4]]],hi:0,art:.95,leap:.3,rep:.15}, /* three beats to the bar: every rhythm fits in 12 sixteenths */
 tango:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,11]],rhy:[[[0,3],[3,3],[6,2],[8,8]],[[0,2],[2,2],[4,2],[6,2],[8,6],[14,2]],[[0,6],[6,2],[8,4],[12,2],[14,2]],[[0,4],[4,4],[8,8]]],end:[[[0,3],[3,3],[6,2],[8,8]],[[0,16]]],hi:0,art:.7,chrom:.15,leap:.25}, /* tango: dramatic, clipped phrases into a long note, harmonic minor */
 afro:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,2],[3,2],[6,2],[10,2],[12,4]],[[0,3],[3,3],[6,4],[12,2],[14,2]]],end:[[[0,3],[3,3],[6,10]]],hi:0,art:.7,rep:.25},
 /* style melodies for the sound presets: original lines that move the way each style's lead usually moves (no melodies from anyone's records) */
 heartland:{sc:[[0,2,4,5,7,9],[0,3,5,7,10]],rhy:[[[0,4],[4,4],[8,8]],[[2,2],[4,6],[10,2],[12,4]],[[0,6],[6,2],[8,8]]],end:[[[0,4],[4,12]]],hi:0,art:.95,rep:.4},
 gated80s:{sc:[[0,2,4,7,9],[0,2,3,5,7,10]],rhy:[[[0,12],[12,4]],[[4,12]],[[0,6],[6,2],[8,8]]],end:[[[0,16]]],hi:0,art:1,desc:1,rep:.35},
 hendrix:{sc:[[0,3,4,7,9,10],[0,3,5,6,7,10]],rhy:[[[0,1],[1,1],[2,2],[4,4],[8,2],[10,6]],[[0,2],[2,1],[3,1],[4,2],[6,2],[8,8]],[[2,1],[3,1],[4,1],[5,1],[6,2],[8,8]]],end:[[[0,2],[2,2],[4,12]]],hi:0,art:.85,bend:.6,chrom:.1},
 finnpop:{sc:[[0,2,4,5,7,9],[0,2,3,5,7,8]],rhy:[[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,4],[4,4],[8,8]],[[2,2],[4,2],[6,2],[8,8]]],end:[[[0,4],[4,12]]],hi:0,art:.9,rep:.55,narrow:1},
 floyd:{sc:[[0,2,3,5,7,10],[0,3,5,7,10]],rhy:[[[0,8],[8,8]],[[0,12],[12,4]],[[4,4],[8,8]]],end:[[[0,16]]],hi:0,art:1,bend:.55,rep:.2},
 elo:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10]],rhy:[[[0,2],[2,2],[4,2],[6,2],[8,4],[12,4]],[[0,3],[3,3],[6,2],[8,8]],[[0,4],[4,2],[6,2],[8,8]]],end:[[[0,4],[4,4],[8,8]]],hi:12,art:.9,leap:.35,rep:.3},
 abba:{sc:[[0,2,4,5,7,9,11],[0,2,3,5,7,8,10]],rhy:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,4]],[[2,2],[4,2],[6,2],[8,8]],[[0,2],[2,2],[4,4],[8,4],[12,4]]],end:[[[0,4],[4,4],[8,8]]],hi:12,art:.8,rep:.5},
 motown:{sc:[[0,2,4,7,9],[0,3,5,7,10]],rhy:[[[0,3],[3,3],[6,2],[8,8]],[[2,2],[4,1],[5,3],[8,8]],[[0,2],[3,1],[4,4],[10,2],[12,4]]],end:[[[0,3],[3,1],[4,12]]],hi:0,art:.85,rep:.35}};
function melProfile(){if(S.mprof&&MP[S.mprof]&&S.mprofG===S.genre)return [S.mprof,MP[S.mprof]]; /* a sound preset's own style melody, until you pick another genre */
 const SF={Blues:'blues',Pop:'pop',Funk:'funk',Reggae:'reggae',Soul:'rnb',Dance:'dance',Punk:'punk','Post-punk':'postpunk',March:'march',Waltz:'waltz',Tango:'tango'};if(AUTO[S.genre]&&AUTO[S.genre][0]!==S.style&&SF[S.style])return [SF[S.style],MP[SF[S.style]]]; /* a band style picked by hand wins */
 const f=FAM[S.genre]||{Blues:'blues',Pop:'pop',Funk:'funk',Reggae:'reggae',Soul:'rnb',Dance:'dance',Punk:'punk','Post-punk':'postpunk',March:'march',Waltz:'waltz',Tango:'tango'}[S.style]||'pop';return [f,MP[f]]}
/* Lead playing styles (promised Dec 10): post-punk arpeggios, rock solo, surf tremolo, funk single-note riffs.
   Built per bar from the chord, the key's pentatonic scale and the melody, the same every time for the same bar (New melody picks another take) */
const LSTY={arp:'Post-punk arpeggio',solo:'Rock solo',surf:'Surf (tremolo)',funk:'Funk riff'};
function leadStyle(m,bar,{pc,th,ints}){const R=rng(((S.mseed||0)*7919+bar*2654435761+m.length*97)>>>0),bl=BL(),out=[];
 if(m==='arp'){const r=lowIn(pc,62),tones=[r,r+7,r+12,r+th+12,r+12,r+7];const step=S.bpm>132?4:2; /* 8ths, or quarters when it's fast */
  for(let s=0,i=0;s<bl;s+=step,i++)out.push(E(s,[tones[i%tones.length]],step*.9,s%8===0?.62:.5));return out}
 if(m==='surf'){return leadMelody(bar).flatMap(e=>{const n=e.n.map(x=>x-12),k=Math.max(1,Math.round(e.d)),a=[];for(let j=0;j<k&&e.s+j<bl;j++)a.push(E(e.s+j,n,.85,e.v*(j%2?.62:.74)));return a})}
 const minor=MINOR(),sc=minor?[0,3,5,7,10]:[0,2,4,7,9],base=lowIn(S.key,m==='funk'?50:62),deg=d=>{const o=Math.floor(d/5);return base+12*o+sc[((d%5)+5)%5]};
 if(m==='funk'){const two=bar%2,hits=two?[0,3,6,10,11,14]:[0,2,5,8,11,13],nt=[0,0,4,3,0,2];hits.filter(x=>x<bl).forEach((x,i)=>{if(R()<.15&&i)return;const d=nt[i%nt.length]+(R()<.25?1:0);out.push(E(x,[deg(d)],.55,x%4===0?.7:.55,{mute:R()<.35}))});return out}
 if(m==='solo'){let d=5+Math.floor(R()*3),s=0;const ph=((bar%4)+4)%4;
  while(s<bl-.01){if(R()<.18&&s>0){s+=2;continue} /* a breath */
   const run=ph===3&&s>=bl-4,long=!run&&R()<.22;if(long){const ct=[0,th,7].map(x=>lowIn((pc+x)%12,base)).sort((a,b)=>Math.abs(a-deg(d))-Math.abs(b-deg(d)))[0];out.push(E(s,[ct],Math.min(4,bl-s),.7,{bend:R()<.5}));s+=4;continue}
   out.push(E(s,[deg(d)],.9,s%4===0?.68:.56));d+=R()<.55?-1:1;if(R()<.2)d+=R()<.5?-2:2;d=Math.max(2,Math.min(11,d));s+=1}
  return out}
 return leadMelody(bar)}
function leadMelody(bar){
 const minor=MINOR(),[fam,P]=melProfile(),sc=P.sc[minor?1:0],blues=fam==='blues';
 const sig=[S.key,S.prog,THMI,S.form||'A',S.thB||'',S.thC||'',S.style,S.genre,S.mseed||0,window.__p16chordSig||'',S.lfol&&S.lfa?S.lfol+JSON.stringify(S.lfa):''].join('|');if(sig!==MELO.sig){MELO.sig=sig;MELO.cache={}}
 const blk=Math.floor(bar/4),pos=((bar%4)+4)%4,ab=blk%2,key=ab+':'+(blk%4===3?'x':'n')+':'+S.key+':'+[0,1,2,3].map(b=>{const c=chordAt(blk*4+b);return c?c.r+c.q:'-'}).join(','); /* the phrase is built again for each set of 4 chords: a phrase made over other chords had held notes that clashed, e.g. a major third over a minor chord (Dary Dec 20) */ // phrase A, phrase B, and a slight variation of B at the end of every 16 bars
 if(!MELO.cache[key])MELO.cache[key]=buildPhrase(blk,ab,key,sc,P,minor,blues);
 return MELO.cache[key][pos].map(e=>({...e}))}
function buildPhrase(blk,ab,key,sc,P,minor,blues){
 const R=rng(((S.mseed||0)*7919+ab*104729+(key.split(':')[1]==='x'?31:0)+1)>>>0),pick=a=>a[Math.floor(R()*a.length)];
 const home=lowIn(S.key,60)+(P.hi||0)-(P.hi&&lowIn(S.key,60)>63?12:0),inScale=m=>sc.includes(((m-S.key)%12+12)%12);
 const scaleNotes=[];for(let m=home-(P.narrow?3:5);m<=home+(P.narrow?8:14);m++)if(inScale(m))scaleNotes.push(m);
 const near=(m,ok)=>{let best=null;for(const n of scaleNotes)if(ok(n)&&(best===null||Math.abs(n-m)<Math.abs(best-m)))best=n;return best??m};
 const step=(m,d)=>{const i=scaleNotes.indexOf(near(m,()=>true));return scaleNotes[Math.max(0,Math.min(scaleNotes.length-1,i+d))]};
 const A=pick(P.rhy),B=pick(P.rhy),rhy=[A,P.rest2?pick(P.end):A,B,pick(P.end)]; /* blues: call in bar 1, answer in bar 2, space to breathe */
 const goal=P.desc?[home+9,home+7,home+4,home]:[home+2,home+4,home+9,home]; // contour: post-punk falls, the rest rise to a peak in bar 3
 let p=near(home+(ab?4:0)+(P.desc?7:0),()=>true),motif=null;const out=[];
 for(let b=0;b<4;b++){const c=chordAt(blk*4+b),cpc=(S.key+c.r)%12,ct=Q[c.q].map(x=>(cpc+x)%12),isCT=n=>ct.includes(((n%12)+12)%12),ev=[];
  const cts=scaleNotes.filter(isCT);let ai=0;
  rhy[b].forEach(([st,len],i)=>{let m;
   if(P.arp&&cts.length){m=cts[(ai++*(R()<.8?1:2))%cts.length]+(R()<.15?12:0)} // dance: an arpeggiated riff on the chord
   else if(b===1&&motif&&motif[i]!=null&&!P.rest2){m=near(motif.base+motif[i]+(goal[1]-goal[0])/2,i===0||st%8===0?isCT:()=>true)} // bar 2 echoes bar 1's shape
   else if(i>0&&R()<(P.rep||0)){m=p} // repeated notes: punk, pop hooks, riffs
   else if(st%8===0||i===rhy[b].length-1&&b===3){m=near(p+(goal[b]-p)*.5+(R()-.5)*3,isCT)} // strong beat: a chord tone, drifting towards the contour
   else{const d=goal[b]>p?1:goal[b]<p?-1:(R()<.5?1:-1);m=step(p,R()<(P.leap?1-P.leap:.75)?d:R()<.5?2*d:-d)} // in between: mostly stepwise
   if(len>=4&&!isCT(m))m=near(m,isCT); /* a held note is always a chord tone, never a clash */
   if(b===3&&i===rhy[b].length-1)m=near(home+(P.desc?0:0),n=>isCT(n)&&(((n-S.key)%12+12)%12===0||R()<.3)); // land on the root (sometimes the third)
   const v=(st%8===0?.72:st%4===0?.62:.55)+(b===2?.06:0);
   if(P.chrom&&len>=2&&st>=1&&R()<P.chrom&&ev.length){const prev=ev[ev.length-1];if(prev.s+prev.d<=st)ev.push(E(st-1,m+(R()<.5?1:-1),.9,v*.8,{}))} // a chromatic approach note: jazz, funk, blues
   ev.push(E(st,m,Math.max(.8,len*(P.art||.9)-(len>2?.3:.1)),v,{bend:(P.bend||0)>0&&len>=3&&R()<P.bend}));p=m});
  if(b===0)motif=Object.assign(ev.map(e=>e.n[0]-ev[0].n[0]),{base:ev[0].n[0]});
  out.push(ev)}
 return out}
const dynArc=bar=>S.blive===false?1:[.66,.72,.79,.87,.83,.91,1,1.1][((bar%8)+8)%8]*(Math.floor(bar/8)%2?1.04:1); /* velocity over a phrase */
/* how a second player plays the first one's part: the same (double-tracked, a hair later and softer), an octave up or down,
   or (rhythm) short chords on the off-beats */
const P2={gtrb:[['answer','Its own part (ringing and picked chords)'],['boogie','Blues boogie on the low strings'],['same','Same part (double)'],['up','Octave up'],['down','Octave down'],['off','Off-beat chords']],harpb:[['same','Same melody (unison)'],['up','Octave up'],['down','Octave down']]};
const P2X=id=>P2[id]||(RL(id)==='gtr'||RL(id)==='ep'?P2.gtrb:P2.harpb);
function part2(id,src){const m0=(S.p2||{})[id]||'same',m=/^p-/.test(m0)?'same':m0,sh=m==='up'?12:m==='down'?-12:0;
 if(m==='off'){const ch=src.find(e=>e.n.length>1)||src[0];if(!ch)return [];const out=[];for(let s=2;s<BL();s+=4)out.push(E(s,ch.n.map(x=>x+12),1.2,Math.min(1,ch.v*.85)));return out}
 return src.map(e=>({...e,s:e.s+(m==='same'?.06:0),v:e.v*(m==='same'?.85:.9),n:e.n.map(x=>x+sh)}))}
/* "Plays": how a part plays the chord, whatever the band style; each way has the typical moves of that kind of playing.
   The same ways are offered for Rhythm guitar, Keys, Lead and Voices (Dary, 19 Dec: "alla varianter av plays under alla grupper"), and bass versions for the Bass.
   Every choice takes effect at once while playing. vr = band variation of the bar (2 verse, 3 chorus, 4 groove, 5 breakdown): how hard and how busy, never the way of playing. */
const CPL=[['strum','Strummed chords'],['pick','Note by note (one string at a time)'],['arp','Arpeggio up and down'],['power','Power chords'],['ring','Held chords (let ring)'],['comp','Eighth-note chords'],['stabs','Short stabs'],['ballad','Ballad (bass note and chord)'],['rock','Rock (open hits + palm-muted chug)'],['punk','Punk (all down-strokes)'],['blues','Blues (shuffle on two low strings)'],['reggae','Reggae (skank on 2 and 4)'],['two','Two strings (double stops)'],['bossa','Bossa nova (thumb bass and off-beat chords)'],['studio','Rock studio (changes every bar: stabs, picked chords, pushes, licks)'],['bcomp','Blues comp (sparse ninth chords, on the beat)'],['four','Swing four to the bar (big band rhythm guitar)'],
 ['half','Half-note chords'],['ppop','Pop (left hand octaves, a chord on every beat)'],['broken','Broken chords (bass note and rolling eighths)'],['stride','Stride (bass note, chord, fifth, chord)'],['woogie','Boogie-woogie (walking left hand, off-beat chords)'],['montuno','Montuno (syncopated Latin octaves and chords)'],['bubble','Reggae bubble (short off-beat chords, soft low notes)'],...BB_PLAYS]; /* half to bubble: the piano's and organ's own ways (Dary, 26 Dec) */
const CPLAYS=new Set(CPL.map(x=>x[0]).filter(k=>!['comp','stabs','arp','ballad'].includes(k))); /* Keys keep their own comp/stabs/arp/ballad (with the Chord colour picker) */
const BPL=[['studio','Rock studio (own line: long notes, pushes, octaves, walks)'],['walk','Walking blues (one note on every beat)'],['kick','With the kick drum (808 style)'],['rock','Rock (driving eighths)'],['punk','Punk (root eighths, all down)'],['reggae','Reggae (one drop, space on the one)'],['blues','Blues shuffle'],['pick','Note by note (root, third, fifth, octave)'],['barp','Arpeggio up and down'],['two','Two strings (root and fifth together)'],['ring','Held notes'],['bstab','Short stabs'],['quarter','Quarter notes'],['ballad','Ballad (half notes)']];
const CHPLAYS=new Set(CPL.map(x=>x[0])),BPLAYS=new Set(BPL.map(x=>x[0]));
function vmod(o,vr,bar){const R=rng((bar*2246822519+97)>>>0);
 if(vr===2)return o.filter(e=>e.s%4===0||R()<.6).map(e=>({...e,v:e.v*.85})); // verse: lighter
 if(vr===3||vr===4)return o.map(e=>({...e,v:Math.min(1,e.v*1.12)})); // chorus and groove: harder
 if(vr===5)return bar%2?[]:o.filter(e=>e.s<4).map(e=>({...e,d:Math.max(e.d,8),mute:false})); // breakdown: one ringing hit, then space
 return o}
const SHUF=()=>S.sres===8&&S.swing>=58?2:8/3; /* the shuffle's short note: on the off-beat eighth when the beat already swings (the engine moves it), a triplet only over a straight beat. Before, the swing moved the triplet again and the boogie bass came late and sounded syncopated (Dary 19 Dec) */
function chordPlays(id,m,bar,pc,th,vr){if(/^bb/.test(m)){const c=chordAt(bar),n=chordAt(bar+1); /* big band section patterns (src/bigband.js), any part can play them; the Big band sounds voice them across saxes and brass */
  return vmod(bbPattern(m,bar,{pc,q:c.q,ints:Q[c.q]||[0,th,7],th},n?{pc:(S.key+n.r)%12,q:n.q,ints:Q[n.q]||[0,4,7]}:null,vr),vr,bar)}
 const base=S.gbase&&/^gtr/.test(id)?S.gbase:{gtr:40,ep:43,harp:52,vox:48}[id]||40,g0=lowIn(pc,base),full=voice(pc,[0,7,12,th+12,19],g0),pw=[g0,g0+7,g0+12],tri=voice(pc,[0,th,7],id==='gtr'?52:55);let o=[];
 if(m==='strum')o=[0,2,4,6,8,10,12,14].map((x,i)=>E(x,full,x%4===0?1.8:1.4,x%4===0?.62:.42,{up:i%2===1})); // strummed: down on the beat, up in between
 else if(m==='pick'){const ord=bar%2?[0,3,2,4,1,3,2,4]:[0,2,3,4,3,2,1,3];o=[0,2,4,6,8,10,12,14].map((x,i)=>E(x,[full[ord[i]]],3.2,i%4===0?.62:.48))} // note by note: the chord picked one string at a time, letting each note ring
 else if(m==='arp'){const a=[...tri,tri[0]+12];o=[0,1,2,3,2,1,0,1].map((k,i)=>E(i*2,[a[k]],2.2,i%4===0?.58:.46))}
 else if(m==='power')o=[0,2,4,6,8,10,12,14].map(x=>E(x,pw,1.1,x%4===0?.62:.5,{mute:x%4!==0}));
 else if(m==='ring'||m==='sustain')o=[E(0,full,15,.5)];
 else if(m==='four'){const sh=voice(pc,[0,th,th===3?10:9],id==='gtr'?50:53);o=[0,4,8,12].map(x=>E(x,sh,1.5,x%8===4?.5:.44))} /* swing rhythm guitar: a short three-note chord on every beat, 2 and 4 a touch stronger */
 else if(m==='comp')o=[0,2,4,6,8,10,12,14].map(x=>E(x,tri,1.2,x%4===0?.5:.38,{dry:1})); /* comping: short, damped chords */
 else if(m==='stabs')o=[E(0,tri,.8,.58),E(6,tri,.8,.5),E(10,tri,.8,.52)];
 else if(m==='ballad')o=[E(0,[g0],15,.45),E(4,tri,3.5,.38),E(8,[g0+7],7,.4),E(12,tri,3.5,.36)];
 else if(m==='half')o=[E(0,tri,7.7,.5),E(8,tri,7.5,.45)];
 else if(m==='ppop'){ /* pop piano: octaves in the left hand (the one, a push, the three), the chord on every beat in the right */
  const lo=lowIn(pc,33),L=[lo,lo+12],R=voice(pc,[0,th,7],60);o=[E(0,L,5.6,.5),E(6,L,1.8,.4),E(8,L,7.5,.48),...[0,4,8,12].map(x=>E(x,R,3.4,x%8?.42:.46))]}
 else if(m==='broken')o=[E(0,[lowIn(pc,36)],15,.42),...[0,2,4,6,8,10,12,14].map((x,i)=>E(x,[tri[[0,2,1,2][i%4]]],2,x%4?.36:.44))];
 else if(m==='stride'){const lo=lowIn(pc,33);o=[E(0,[lo,lo+12],3.2,.54),E(4,tri,1.7,.42),E(8,[lo+7],3.2,.48),E(12,tri,1.7,.42)]}
 else if(m==='woogie'){ /* boogie-woogie: the left hand walks root, third, fifth, sixth, seventh and back in shuffled eighths, the right hand answers off the beat */
  const lo=lowIn(pc,33),h=SHUF(),L=[0,th,7,th===3?8:9,10,th===3?8:9,7,th];o=[...L.map((iv,i)=>E(Math.floor(i/2)*4+(i%2?h:0),[lo+iv],i%2?1.2:2.3,i%2?.42:.52)),E(0,tri,1.6,.46),E(4+h,tri,1.1,.44),E(8+h,tri,1.1,.42)]}
 else if(m==='montuno'){ /* two bars, octaves and the chord in turns, mostly off the beat */
  const lo=lowIn(pc,55);o=(((bar%2)+2)%2?[[2,0],[4,1],[6,0],[10,1],[14,0]]:[[0,0],[2,1],[6,0],[8,1],[10,0],[14,1]]).map(([x,c])=>E(x,c?[lo+th,lo+7,lo+12+th]:[lo,lo+12],1.5,x%4?.46:.5))}
 else if(m==='bubble'){const hi=voice(pc,[0,th,7],60),lo=lowIn(pc,45);o=[0,4,8,12].flatMap(b=>[E(b+1,[lo,lo+7],.6,.26),E(b+2,hi,.9,.5),E(b+3,[lo,lo+7],.6,.28)])}
 else if(m==='reggae'){ /* the skank: a short, choked chord on beats 2 and 4, high up, no bass notes; every other bar a double skank (chk-a) */
  const hi=voice(pc,[0,th,7],62);o=[E(4,hi,.55,.6),E(12,hi,.55,.62)];if(bar%2===1)o.push(E(13.5,hi,.4,.38,{up:true}))}
 else if(m==='blues'){ /* the shuffle boogie on the two low strings: root + fifth, root + sixth, root + flat seventh, root + sixth, in swung eighths (triplet feel) */
  const six=[0,9],ivs=[[0,7],[0,7],six,six,[0,10],[0,10],six,six];
  o=ivs.map((iv,i)=>E(Math.floor(i/2)*4+(i%2?SHUF():0),iv.map(x=>g0+x),i%2?1.2:2.4,i%2?.48:.64,{mute:true}));
  if((S.form||'A')==='A'&&!secTh(bar)?/12/.test(S.prog)&&((bar%12)+12)%12===11:(()=>{const tp=thPos(bar);return /12/.test(tp.name||'')&&tp.i===11})())o=[E(0,pw,2.4,.7),E(4,pw,1,.55),E(8,[g0+7,g0+14],6,.62)]} /* last bar of a 12-bar: a stop on the V (the turnaround hit) */
 else if(m==='bcomp'){ /* blues comp (Dary, 21 Dec: the blues sounded syncopated): a ninth or thirteenth chord with the snare on 2 and 4, on the beat, and air in between. Every fourth bar one short up-stroke, the last bar of a 12-bar holds the V */
  const sv=10,n9=voice(pc,[th,sv,14],52),n13=voice(pc,[sv,th+12,21],52),k=((bar%4)+4)%4,sT=secTh(bar),last=sT?/12/.test(sT.name)&&sT.i===11:/12/.test(S.prog)&&((bar%12)+12)%12===11;
  o=last?[E(0,n9,3,.6),E(4,n9,1.2,.5),E(8,n13,6,.55)]:k===2?[E(0,n9,6,.5),E(12,n13,1.4,.52)]:[E(4,n9,1.3,.54),E(12,k===1?n13:n9,1.3,.56)].concat(k===3?[E(14,n9,.9,.34,{up:true})]:[])}
 else if(m==='rock'){ /* rock: big open chord on the one, palm-muted eighths chugging under it, an open push on the 'and' of 2 and of 4 */
  o=[[0,1,2.8,.72],[2,0,1,.48],[4,0,1,.5],[6,1,2,.66],[8,1,2.8,.7],[10,0,1,.48],[12,0,1,.5],[14,1,1.6,.64]].map(([x,op,d,v])=>E(x,op?[...pw,g0+16+(th-4)]:pw,d,v,{mute:!op}))}
 else if(m==='two'){ /* two strings at a time (double stops): the third and fifth of the chord, rocking to the fourth and sixth and back, like a soul / Keith Richards rhythm part */
  const t3=lowIn((pc+th)%12,id==='gtr'?59:62),a=[t3,t3+7-th],b=[t3+(th===3?2:1),a[1]+(th===3?1:2)];o=[[0,a,2,.62],[3,b,.8,.46],[4,a,2,.55],[8,a,1.6,.6],[10,b,.8,.46],[11,a,1,.5],[12,a,2,.56],[14,b,1.2,.44,1]].map(([x,n,d,v,u])=>E(x,n,d,v,u?{up:true}:{}))}
 else if(m==='bossa'){ /* bossa nova guitar (João Gilberto): the thumb plays the root and the fifth on the beat, the fingers pluck a soft seventh chord on the off-beats, a two-bar pattern */
  const lo=lowIn(pc,id==='gtr'?40:43),ch=voice(pc,[th,7,th===3?10:11,14],id==='gtr'?55:57),hits=bar%2?[2,4,7,10,13]:[0,3,6,10,12];
  o=[E(0,[lo],3.6,.55),E(4,[lo+7],3.6,.45),E(8,[lo],3.6,.5),E(12,[lo+7],3.6,.45)].concat(hits.map(x=>E(x,ch,1.5,x%4===0?.42:.38)))}
 else if(m==='studio'||m==='answer'){ /* the guitars of the approved Rock demo (Dary, 20 Dec, v6-v7): every bar played differently. 'studio' (left guitar): 8-bar phrases, the first half
   stabs on 2 and 4 / a chord picked one string at a time / pushes with up-strokes, the second half three rock rhythms with space; the 4th bar of each half holds a chord and
   plays a short pentatonic lick while the drummer fills. 'answer' (right guitar): big ringing chords, a push, and picked chords now and then. */
  /* in a minor song the lick stays in the key (Dary, 26 Dec: false after the key change): its flat seventh or third on a major chord was outside it, G over A in C# minor */
  const inKey=n=>{const k=x=>[0,2,3,5,7,8,10].includes((((x-S.key)%12)+12)%12);return !MINOR()||k(n)?n:k(n+1)?n+1:n-1};
  const b8=((bar%8)+8)%8,ch=b8>=4,f4=voice(pc,[0,7,12,th+12],g0),top=f4.slice(-2),q=lowIn(pc,57);
  if(m==='answer'){const k=b8%4;o=k===3?[E(0,pw,15,.6)]:ch&&k===1?[0,2,4,6,8,10,12,14].map((x,i)=>E(x,[f4[[0,1,2,3,2,1,2,3][i]]],16-x+1,i%2?.46:.52)):ch?[E(0,pw,7.6,.62),E(8,pw,7.6,.56)]:
    k===0?[E(0,pw,9.6,.6),E(10,pw,4,.5),E(14,top,2,.38,{up:true})]:[E(0,pw,5.6,.56),E(6,pw,10,.52)]}
  else if(b8%4===3){const L=[[[8,7,1.8],[10,10,1.8],[12,12,1.8],[14,10,1],[15,7,1.8]],[[8,12,1],[9,10,1],[10,7,1.8],[12,5,1],[13,7,3]],[[8,0,1.8],[10,3,1],[11,5,1],[12,7,1.8],[14,10,1.8]]][((bar>>3)%3+3)%3];
   o=[E(0,ch?pw:f4,ch?3.6:4,.66),E(ch?3:6,ch?pw:f4,1.8,.6)].concat(L.map(([x,iv,d])=>E(x,[inKey(q+iv)],d,.55)));
   if(S.lickAt!=null&&S.lickAt<8){const LO=S.lickAt,ct=ch?pw:f4,lk=L.map(([x,iv,d])=>E(x-8+LO,[inKey(q+iv)],d,.55));o=LO>=4?[E(0,ct,3.6,.66),...lk,E(12,ct,3.6,.6)]:[...lk,E(8,ct,5.6,.64),E(14,ct,1.8,.58)]}} /* the band records a song (bandTake): the lick answers the singer, in the gap between two phrases */
  else if(!ch){const k=b8%4;o=k===0?[E(4,f4,2.2,.6),E(12,f4,2.2,.6)]:k===1?[0,2,4,6,8,10,12,14].map((x,i)=>E(x,[f4[[0,1,2,3,2,1,2,3][i]]],16-x+1,i%2?.45:.5)):
    [E(4,f4,1.6,.6),E(6,top,1.6,.42,{up:true}),E(8,f4,3.6,.58),E(12,pw,.4,.3),E(14,top,1.6,.42,{up:true})]}
  else{const k=((bar%3)+3)%3;o=(k===0?[[0,5.6,.66],[6,1.8,.62],[8,3.6,.58],[14,1.8,.45,1]]:k===1?[[0,3.6,.66],[4,1.8,.45,1],[6,1.8,.62],[8,.4,.3],[10,2.8,.6],[12,1.8,.58],[14,1.8,.45,1]]:[[0,7.6,.66],[8,.4,.3],[10,1.8,.58],[12,3.6,.6]])
    .map(([x,d,v,u])=>E(x,u?top:pw,d,v,u?{up:true}:{}))}}
 else if(m==='punk'){ /* punk: nothing but down-strokes, open power chords on every eighth, hard and even; a quick 16th rush into every 4th bar */
  o=[0,2,4,6,8,10,12,14].map(x=>E(x,pw,1.7,x%4===0?.72:.66));if(bar%4===3)o=o.filter(e=>e.s<12).concat([12,13,14,15].map(x=>E(x,pw,.9,.6+(x-12)*.04)))}
 if(id==='harp')o=o.map(e=>({...e,bend:0})); /* chord parts on the lead: played straight, no lead-guitar bends */
 return vmod(o,vr,bar)}
function bassPlays(m,bar,pc,th,br,vr){const up=br+7>45?br-5:br+7,six=th===3?8:9;let o=[];
 if(m==='kick'){const sx=secAt(bar)?.x,k=((VLD()&&VDR.kickRow?.())||(sx?.dr&&partPat(bar,LP(sx.loop)||S.pat)||S.pat)?.[TIX.kick]||[]).map((v,i)=>v?i:-1).filter(i=>i>=0&&i<BL()),bl=BL();o=(k.length?k:[0]).map((x,i,a)=>E(x,br-(br>38?12:0),Math.max(1,((a[i+1]??bl)-x)-.3),x===0?.95:.85))} /* trap, drill, reggaeton, boom bap: the bass hits with the kick and holds until the next one */
 else if(m==='rock')o=[0,2,4,6,8,10,12,14].map((x,i)=>E(x,br+(i===7?12:0),2,x%4===0?.92:.8));
 else if(m==='walk'){ /* a walking blues bass (made for the upright): one long note on every beat, a new line each bar, and the fourth beat leads by a half step into the next chord when it changes */
  const r=lowIn(pc,28),nc=chordAt(bar+1),nr=lowIn((S.key+nc.r)%12,28),s7=10,k=(((bar*5+(bar>>2))%4)+4)%4,L=[[0,th,7,six],[12,s7,six,7],[0,7,six,7],[0,th,5,7]][k].slice(),p3=r+L[2],ld=nr-1>=28&&Math.abs(p3-nr+1)<=Math.abs(p3-nr-1)?nr-1:nr+1;
  o=L.map((iv,i)=>E(i*4,i===3&&nr!==r?ld:r+iv,3.7,[.95,.8,.9,.82][i]));if(k===2)o.splice(1,0,E(2,r,1.2,.5))}
 else if(m==='studio'){ /* the bass line Dary approved in the Rock demo (20 Dec, v5): its own part, not the guitar's rhythm. Four one-bar patterns rotate (long note on the one, pushes, an octave, the fifth),
   the last eighth walks a step into the next chord, and the bar before the drummer's fill holds and walks. Real pitch: E1 to D#2 roots like a bass player's low strings */
  const r=lowIn(pc,28),nc=chordAt(bar+1),nr=lowIn((S.key+nc.r)%12,28),walk=nr===r?r:nr>r?nr-2:nr+2,
   P=[[[0,3.8,1,0],[4,1.8,.75,0],[6,1.8,.85,0],[8,3.8,.95,0],[12,1.8,.8,0],[14,1.8,.85,'w']],[[0,3,1,0],[4,1.8,.7,0],[6,1.8,.9,12],[8,1.8,.9,0],[10,1.8,.7,0],[12,3.8,.9,7]],
    [[0,5.8,1,0],[6,1.8,.85,0],[8,2.8,.9,0],[12,1.8,.8,7],[14,1.8,.85,'w']],[[0,1.8,1,0],[2,1.8,.75,0],[4,1.8,.85,0],[6,1.8,.75,0],[8,1.8,.95,0],[10,1.8,.75,12],[12,1.8,.85,0],[14,1.8,.8,'w']]],
   p=((bar%8)+8)%8===7?[[0,7.6,1,0],[12,1.8,.8,0],[14,1.8,.9,'w']]:P[(((bar*3+(bar>>2))%4)+4)%4];
  o=p.map(([x,d,v,iv])=>E(x,iv==='w'?walk:r+iv,d,v))}
 else if(m==='punk')o=[0,2,4,6,8,10,12,14].map(x=>E(x,br,2,x%8===0?.95:.86)); /* full eighths, each note stopped by the next like a picked bass: at punk tempos 1.6 steps fell under the recorded bass's staccato limit and played its choked short notes (Dary 19 Dec: "märkligt bassljud") */
 else if(m==='reggae')o=[[2,0,3.5,.92],[6,7,1,.75],[8,0,2.5,.88],[11,th,1,.72],[12,7,1.5,.8],[14,12,1.5,.74]].map(([x,iv,d,v])=>E(x,br+iv,d,v)); /* one drop: the bass leaves the one empty and sits heavy just after it */
 else if(m==='blues')o=[0,th===3?3:4,7,six,10,six,7,th===3?3:4].map((iv,i)=>E(Math.floor(i/2)*4+(i%2?SHUF():0),br+iv,i%2?1.2:2.4,i%2?.8:.92));
 else if(m==='pick')o=(bar%2?[12,7,th,0]:[0,th,7,12]).map((iv,i)=>E(i*4,br+iv,3.4,i?.8:.95));
 else if(m==='barp')o=[0,th,7,12,7,th,0,th].map((iv,i)=>E(i*2,br+iv,1.8,i%4===0?.9:.78));
 else if(m==='two')o=[0,4,8,12].map(x=>E(x,[br,br+7],3.2,x===0?.92:.8));
 else if(m==='ring')o=[E(0,br,15.5,.85)];
 else if(m==='bstab')o=[E(0,br,.8,.95),E(6,br,.8,.85),E(10,up,.8,.85)];
 else if(m==='quarter')o=[0,4,8,12].map(x=>E(x,br,3.4,x===0?.95:.82));
 else if(m==='ballad')o=[E(0,br,7.5,.9),E(8,up,7.5,.82)];
 return vmod(o,vr,bar)}
/* Note length per part (Dary, 19 Dec: organ quick chords or held down longer): 100 = as played, lower = short and detached, higher = held longer */
function noteLen(ev){const N=S.nlen||{};for(const id of Object.keys(ev)){const f=(+N[RL(id)]||100)/100;if(f===1||!ev[id]?.length)continue;ev[id]=ev[id].map(e=>({...e,d:Math.max(.25,Math.min(f>1?16:e.d,e.d*f))}))}}
let LVV=null,LVE={}; /* Live: band variation asked for one clip (lvEv) */
/* Workflow view (src/workflow.js): a part you locked keeps playing the way it did when you try another genre. S.wpin[part] = the genre and style it was made in;
   the bar is worked out once more in that genre and only the pinned part is taken from it. S.wpin.drums does the same for the real drummer. No pins = exactly as before. */
const WPINK=['style','genre','mprof','mprofG'];
function bandBarW(bar){const r=bandBarL(bar),W=S.wpin;if(!W)return r;const now=WPINK.map(k=>S[k]),done=new Map();
 for(const id in W){const p=W[id];if(id==='drums'||!r.ev[id]||WPINK.every((k,i)=>p[k]===now[i]))continue;const key=JSON.stringify(p);
  if(!done.has(key)){WPINK.forEach(k=>{S[k]=p[k]});try{done.set(key,bandBarL(bar).ev)}finally{WPINK.forEach((k,i)=>{S[k]=now[i]})}}
  r.ev[id]=done.get(key)[id]||[]}
 return r}
/* Each instrument on its own in themes A, B and C (src/thvary.js, S.thi). A part with a choice for the theme that plays is worked out once more with that choice;
   parts without one are left exactly as the band plays them. Song parts, Remix and loop chords have no themes, so nothing changes there. */
const TPK={bass:'bmode',gtr:'gmode',ep:'pmode',harp:'lmode',vox:'vmode'};
function thCell(id,t){const e=S.thi?.[id];if(!e||!t)return null;const c=e.v==='own'?e.c?.[t]:readyCell(e.v,id,t,{role:RL(id),extra:EXTRA(id),style:S.style,modes:{bass:S.bmode,gtr:S.gmode,ep:S.pmode}});return c&&(c.a||c.p)?c:null}
function thCellAt(id,bar){if(LVV==null&&secRest(id,bar))return {a:'off'};if(!S.thi||LVV!=null)return null;const t=S.thi[id]&&barTheme(bar);if(!t)return null;const c=thCell(id,t);if(c?.a!=='same')return c;
 return {...(t==='A'?null:thCell(id,'A')),same:1}} /* same as in A: A's own choice, and A's variation */
const thRest=(id,bar)=>thCellAt(id,bar)?.a==='off';
const thFit=(id,bar,c,evs)=>c?.a?vary(c.a,evs,{role:RL(id),bl:BL(),after:/^(Reggae|March|Waltz|Tango)$/.test(S.style),off:S.style==='Blues'?SHUF():2,step:(m,k)=>inTheme(bar,()=>diatC(m,k,bar))}):evs;
function thBase(bar,id,p){const k0={bmode:S.bmode,gmode:S.gmode,pmode:S.pmode,lmode:S.lmode,vmode:S.vmode,p2:S.p2,idea:S.idea,rate:S.rate},v0=LVV;
 if(!(S.song&&S.useArr&&S.arr?.length))LVV=S.bvar==='auto'?'1':S.bvar||'1'; /* measured from what the part does in A, not from the band's own variation in B or C */
 if(p){if(TPK[id])S[TPK[id]]=p;else S.p2={...S.p2,[id]:p};if(S.idea?.sty?.[id])S.idea={...S.idea,sty:{...S.idea.sty,[id]:''}};if(S.rate?.[id])S.rate={...S.rate,[id]:'style'}}
 try{return bandBarW(bar).ev}finally{for(const k in k0)if(k0[k]===undefined)delete S[k];else S[k]=k0[k];LVV=v0}}
/* The band takes turns (src/turns.js, S.turns): one player steps forward and plays a small solo, the others step back. bandBar adds it last, so everything you chose below it stays.
   Off, or in Live and in the Timeline's copied blocks: nothing changes. */
const turnsLv=()=>LVV==null&&!LV()&&LEVEL[S.turns]?S.turns:'';
const klPlays=()=>!!(S.kl?.on&&S.kl.ev?.length);
function spotAt(bar){const lv=turnsLv();if(!lv||bar<0)return null;const SQ=S.song&&S.useArr&&S.arr?.length?S.arr:null,tot=SQ?SQ.reduce((a,x)=>a+x.bars,0):0,X=S.mx||{},anySolo=Object.values(X).some(x=>x?.solo);
 const on=id=>(S.bon[id]||id==='harp'&&klPlays())&&!X[id]?.mute&&(!anySolo||X[id]?.solo),plays=(id,b)=>!LOFF(id,b)&&!thRest(id,b);
 const isTimp=id=>!!CAT[id]?.[S.snd[id]]?.timp,P=BANDX().map(b=>b.id).filter(id=>on(id)&&RL(id)!=='bass'&&!isTimp(id)),lead=P.includes('harp')?'harp':P.find(id=>RL(id)==='harp')||null;
 const others=P.filter(id=>id!==lead);if(!P.length)return null;
 if(SQ){if(!tot)return null;const b=bar%tot,can=(id,f,t)=>{for(let k=f;k<t;k++)if(!plays(id,k))return false;return true};
  const q=songTurns(SQ.map(x=>({...x,noMel:!!x.off?.includes('melody')})),{lead,others,can,lv}).find(q=>b>=q.from&&b<q.to);return q?{...inTurn(q,b,lv),lv,lead,P}:null}
 const pl=prog().length||4,n=pl>=8&&pl<=16&&!thOn()?pl:8,q=loopTurn(bar,{lead,others,n,lv});if(q.front&&!plays(q.front,bar))q.front=null,q.how='band';return {...inTurn(q,bar,lv),lv,lead,P}}
const spotRests=(sp,id)=>!!sp&&sp.how==='solo'&&sp.front!==id&&(RL(id)==='harp'||RL(id)==='vox'&&/^(mel|solo)/.test(S.vmode||'')); /* two tunes at once is a mess: the melody rests while someone else plays a solo */
const spotSolo=(sp,id)=>!!sp&&sp.how==='solo'&&sp.front===id;
function soloMel(bar,id,sp){const ms=S.mseed,sg=MELO.sig,ca=MELO.cache;MELO.sig='';S.mseed=(+ms||0)+101+sp.from*7+[...id].reduce((a,c)=>a*31+c.charCodeAt(0)&1023,0);try{return leadMelody(bar)}finally{if(ms===undefined)delete S.mseed;else S.mseed=ms;MELO.sig=sg;MELO.cache=ca}} /* every solo is its own tune over the same chords, the same one each time the song plays */
function spotEv(bar,r){const sp=spotAt(bar);if(!sp)return r;const V=LEVEL[sp.lv],ev={...r.ev};
 for(const id of sp.P){if(spotRests(sp,id)){ev[id]=[];if(id==='harp')ev.harp2=[];continue}
  if(spotSolo(sp,id)){ev[id]=inTheme(bar,()=>turnSolo(soloMel(bar,id,sp),{role:RL(id),i:sp.i,n:sp.n,bl:BL(),off:S.style==='Blues'?SHUF():2,step:(m,k)=>diatC(m,k,bar),chord:r.ev[id]}));if(id==='harp')ev.harp2=[];continue}
  let L=ev[id]||[];if(sp.how==='solo'&&sp.lv==='lot'&&RL(id)!=='vox')L=thFit(id,bar,{a:'less'},L); /* a lot: the comp thins out under a solo */
  const f=!sp.front||sp.how==='comp'&&sp.front!==id?1:sp.front===id?V.fv:V.bv;ev[id]=f===1?L:L.map(e=>({...e,v:Math.min(1,e.v*f)}))}
 return {...r,ev,sp}}
/* the levels: each part's own output level after its channel (the room and echo sends are taken before it, so a player who steps back also sounds further back), gliding at the bar line */
const SPG={};let SWELL=1;const soloDb=id=>{const r=RL(id),n=(S.snd[id]||'').replace(/,?\s*pianobook\b/ig,''),c=CAT[id]?.[n]||{};return r==='gtr'?(/crunch|overdrive|distort|fuzz/i.test(n)||(AMPS[S.amp?.[id]]?.c||0)>=2?-16:-22):r==='ep'?(c.piano||/piano|harp|pizz|mandolin|banjo|zither/i.test(n)?-23:-16):r==='harp'?(c.gl?-18.5:-14):-18}; /* how loud a single-note solo comes out at full fader, per kind of sound (measured Dec 23) */
/* a comp player's fader is set for soft chords: as the soloist it is lifted most of the way to where the melody is, like an engineer riding the fader. Worked out when the solo starts, so your own fader moves are heard at once */
let RIDE={k:'',v:0};function rideUp(sp){const id=sp.front,k=id+':'+sp.from+':'+(S.snd[id]||'');if(RIDE.k===k)return RIDE.v;const db=x=>S.bon[x]&&S.bvol[x]>0?soloDb(x)+30*Math.log10(S.bvol[x]/100):-99,top=Math.max(...sp.P.map(db));RIDE={k,v:db(id)>-90?Math.min(12,.75*(top-db(id))):0};return RIDE.v}
function spotOut(sp,t){if(!sp)RIDE.k='';const V=sp&&LEVEL[sp.lv];SWELL=sp?10**(sp.swell/20):1;
 for(const b of BAND){const id=b.id;let d=0;if(sp?.front&&sp.P.includes(id)){d=sp.front===id?V.up+(sp.how==='solo'?rideUp(sp):0):sp.how==='comp'?V.back/2:V.back;if(spotRests(sp,id)&&sloop(id))d=-60}
  const g=10**(d/20);if((SPG[id]??1)===g)continue;SPG[id]=g;if(bGain[id]?._p)partGain(id,bGain[id]._p.b*g,t)}}
function bandBar(bar){return spotEv(bar,bandBarA(bar))}
function bandBarA(bar){let r=bandBarW(bar);if(LVV==null&&secAt(bar)?.x.off?.length){const ev={...r.ev};for(const id in ev)if(id!=='harp2'&&secRest(id,bar))ev[id]=[];if(!ev.harp?.length&&secRest('harp',bar))ev.harp2=[];r={...r,ev}}if(!S.thi||LVV!=null)return r;const t=barTheme(bar);if(!t)return r;const ev={...r.ev};let base=null,did=0;
 for(const id of Object.keys(S.thi)){if(id==='drums'||!r.ev[id])continue;const c=thCellAt(id,bar);if(!c)continue;did=1;
  if(c.a==='off'){ev[id]=[];if(id==='harp')ev.harp2=[];continue}
  const src=c.p?thBase(bar,id,c.p):t==='A'?r.ev:(base||(base=thBase(bar)));ev[id]=thFit(id,bar,c,src[id]||[]);if(id==='harp')ev.harp2=thFit(id,bar,c,src.harp2||[])}
 return did?{...r,ev}:r}
/* a part drawn in the piano roll follows its choice too: it rests, thins out or fills in, and a picked way of playing takes its place in that theme. null = play the drawing as it is */
/* a drawn part is 4 bars unless it says otherwise: 8, 12 or 16 bars are kept on the notes themselves (n.L), so copying, undo and saving a song need nothing extra (sheet music for the lead, Dec 22) */
const rollLen=N=>N?.length?Math.max(4,...N.map(n=>n.L||0)):4;
const rollBar=(bar,L)=>{bar-=LV()?.base()||0; /* Live: a melody starts with its row when the row has its own chords */if(L>4&&thOn()&&!overChord(bar))bar=thPos(bar).i;return ((bar%L)+L)%L}; /* longer than 4 bars: starts over with its theme, so it stays on its own chords */
function thRoll(id,rn,bar,ev){const RB=rollBar(bar,rollLen(rn));const c=thCellAt(id,bar);if(!c||!(c.a||c.p))return null;if(c.p||c.a==='off')return ev[id]||[];
 const at=new Map();for(const n of rn)if(Math.floor(n.s/16)===RB){const k=n.s%16;if(!at.has(k))at.set(k,[]);at.get(k).push(n)}
 return thFit(id,bar,c,[...at].map(([k,L])=>E(k,thRollFit(L.map(n=>n.m),bar,k),Math.max(...L.map(n=>n.d)),Math.max(...L.map(n=>n.v??.7)),L.some(n=>n.b)?{bend:Math.max(...L.map(n=>n.b||0))}:{})))}
const thStart=bar=>{const t=barTheme(bar);return !!t&&(bar===0||barTheme(bar-1)!==t)};
const DGEN=()=>S.wpin?.drums?.genre||S.genre; /* the genre the drums play */
function bandBarL(bar){const gb=LV()?.bassMode?.(bar);if(gb){const m0=S.bmode;S.bmode=gb;try{return bandBarT(bar)}finally{S.bmode=m0}}return bandBarT(bar)} /* Live: a row's basic groove picks the bass line too */
function bandBarT(bar){{const lt=LV()?.theme?.(bar),nm=lt==='A'?S.prog:lt==='B'?S.thB:lt==='C'?S.thC:null;if(nm&&progStr(nm)){const k0=S.key,off=thKey(lt);THMI=isMinor(nm);S.key=((k0+off)%12+12)%12;try{return bandBar0(bar)}finally{S.key=k0;THMI=null}}} /* Live: a row that plays theme A, B or C, in that theme's key and scale */if(!thOn()||overChord(bar))return bandBar0(bar);const tp=thPos(bar),k0=S.key,off=thKey(tp.t);THMI=isMinor(tp.name);S.key=((k0+off)%12+12)%12;try{return bandBar0(bar)}finally{S.key=k0;THMI=null}}
function bandBar0(bar){
 const c=chordAt(bar),pc=(S.key+c.r)%12,ints=Q[c.q],th=ints[1],sev=ints[3]??(c.q==='maj'?11:10);
 const br=lowIn(pc,33),gr=lowIn(pc,40),hk=lowIn(S.key,60),hc=lowIn(pc,62),st=S.style,ev={bass:[],gtr:[],ep:[],harp:[],vox:[]};
 { // voices: a sustained "aah" on the chord, sung in the alto-tenor range; funk and dance sing shorter phrases
  const vv=voice(pc,st==='Soul'||st==='Funk'||st==='Blues'?[th,sev,14]:[0,th,7],55);
  if(st==='Funk'||st==='Dance')ev.vox.push(E(0,vv,7,.4),E(8,vv,7,.35));else ev.vox.push(E(0,vv,15.5,.42))}
 const harpSparse=p=>{if(Math.random()<p){const a=pickR([[th,7],[7,12],[12,th+12]]);ev.harp.push(E(0,hc+a[0],6,.55,{bend:Math.random()<.3}),E(8,hc+a[1],7,.5))}};
 if(st==='Blues'&&(S.genre==='Slow blues'||S.genre==='Minor blues'||S.bpm<80)){ /* slow blues: a walking bass that changes every bar, soft 9th-chord comping, a real turnaround, no boogie riff */
  const q=secTh(bar)?.i??((bar%12)+12)%12,mi=th===3,t3=mi?3:4,R=rng((bar*2654435761)>>>0);
  const walk=q===10||q===11?[0,t3,5,6]:bar%2===0?[0,t3,7,9]:[12,10,9,7]; /* bars 11 and 12 climb chromatically into the next chord */
  walk.forEach((iv,i)=>ev.bass.push(E(i*4,br+iv,3.4,i===0?.95:.78)));
  if(q===11){ev.bass.length=0;[[0,0],[4,t3],[8,5],[12,6]].forEach(([x,iv],i)=>ev.bass.push(E(x,br+iv,3.4,i?.78:.95)))}
  const nine=voice(pc,[th,sev,14],52),thirteen=voice(pc,[sev,th+12,21],52);
  if(q===10){[10,9,8,7].forEach((iv,i)=>ev.gtr.push(E(i*4,[lowIn(S.key,55)+12,lowIn(S.key,55)+iv],3.2,.5)))} /* the turnaround: root on top, a line falling from the b7 */
  else if(q===11)ev.gtr.push(E(0,nine,6,.55),E(8,thirteen,7,.45));
  else{const pat=[[[4,2],[12,2]],[[4,3],[10,1],[12,3]],[[0,6],[12,2]],[[4,2],[8,1],[12,3]]][Math.floor(R()*4)];pat.forEach(([x,l],i)=>ev.gtr.push(E(x,i%2&&R()<.4?thirteen:nine,l,i?.38:.45)))}
  const pv=voice(pc,[th,sev,14],60);
  const pp=bar%4===3?[[0,4,.42],[6,2,.3],[8,8,.36]]:bar%2?[[0,7,.4],[10,5,.32]]:[[0,15,.38]];pp.forEach(([x,l,v])=>ev.ep.push(E(x,pv,l,v)));
  if(bar%4===3&&q!==11)[[8,12],[10,10],[12,9],[14,7]].forEach(([x,iv])=>ev.ep.push(E(x,[lowIn(S.key,67)+iv],1.6,.35))); /* a small piano fill at the end of a line */
  ev.vox=[E(0,voice(pc,[th,sev],55),15.5,.3)];
  if(bar%2===0||Math.random()<.35)pickR(HARP_LICKS).forEach(l=>ev.harp.push(E(l[0],(th===3?lowIn(pc,60):hk)+l[1],l[2],.65,{bend:!!l[3]}))); /* over a minor chord the blues licks sit on that chord's root, so no b9 or major-third clash (Dary Dec 20) */
 }else if(st==='Blues'){
  const mi=th===3,six=mi?8:9; // minor blues walks 1-b3-4-5-b7 and boogies with the b6
  (mi?[0,3,5,7,10,7,5,3]:[0,th,7,9,10,9,7,th]).forEach((iv,i)=>ev.bass.push(E(i*2,br+iv,1.8,i%4===0?.95:.8)));
  [[0,7],[0,7],[0,six],[0,six],[0,10],[0,10],[0,six],[0,six]].forEach((p,i)=>ev.gtr.push(E(i*2,[gr+p[0],gr+p[1]],1.4,.7,{mute:1})));
  const v=voice(pc,[th,sev,14],58);ev.ep.push(E(4,v,2,.5),E(12,v,1.6,.45));if(bar%2)ev.ep.push(E(14,v,1,.35));
  if(bar%2===0||Math.random()<.35)pickR(HARP_LICKS).forEach(l=>ev.harp.push(E(l[0],(th===3?lowIn(pc,60):hk)+l[1],l[2],.65,{bend:!!l[3]}))); /* over a minor chord the blues licks sit on that chord's root, so no b9 or major-third clash (Dary Dec 20) */
 }else if(st==='Pop'){
  [0,0,0,0,0,0,7,7].forEach((iv,i)=>ev.bass.push(E(i*2,br+iv,1.8,i===0?.95:.75)));
  const v=voice(pc,[0,th,7,12],50);[[0,4,.75],[4,2,.65],[6,2,.45,1],[10,2,.45,1],[12,2,.6],[14,2,.45,1]].forEach(a=>ev.gtr.push(E(a[0],v,a[1],a[2],{up:!!a[3]})));
  ev.ep.push(E(0,voice(pc,ints.slice(0,3),60),15,.35));harpSparse(bar%2===0?.8:.2);
 }else if(st==='Funk'){
  [[0,0,1.2],[3,12,.8],[6,0,1],[7,0,.6],[10,7,1],[12,10,.8],[14,12,1]].forEach(a=>ev.bass.push(E(a[0],br+a[1],a[2],.85)));
  const v=voice(pc,[th,sev,14],62);[0,2,3,6,8,10,11,14].forEach(s=>ev.gtr.push(E(s,v,.5,.55)));[1,5,9,13].forEach(s=>ev.gtr.push(E(s,v,.3,.25,{mute:1})));
  ev.ep.push(E(6,voice(pc,[0,th,sev],55),1,.55),E(14,voice(pc,[0,th,sev],55),1,.5));
  if(Math.random()<.35)ev.harp.push(E(8,hk+7,1,.6),E(9,hk+10,1,.6),E(10,hk+12,3,.65,{bend:true}));
 }else if(st==='Reggae'){
  [[0,0,3],[4,0,1],[6,7,2],[10,th,2],[12,7,3]].forEach(a=>ev.bass.push(E(a[0],br+a[1],a[2],.9)));
  const v=voice(pc,ints.slice(0,3),64);[2,6,10,14].forEach(s=>ev.gtr.push(E(s,v,.8,.6)));
  [3,7,11,15].forEach(s=>ev.ep.push(E(s,voice(pc,ints.slice(0,3),55),.5,.3)));harpSparse(.35);
 }else if(st==='Soul'){
  [[0,0,6],[7,0,1],[10,7,3],[14,-2,2]].forEach(a=>ev.bass.push(E(a[0],br+a[1]+(a[1]<0?12:0),a[2],.85)));
  const g=voice(pc,[th,sev,14],60);ev.gtr.push(E(6,g,1,.4),E(14,g,1,.35));
  const v=voice(pc,[th,sev,14,19],55);ev.ep.push(E(0,v,7,.5),E(7,v,3,.35),E(10,v,6,.45));harpSparse(.3);
 }else if(st==='Punk'){ // downstroked power chords and a root-note bass on every eighth
  for(let s=0;s<16;s+=2){ev.bass.push(E(s,br,1.7,s%8===0?.95:.85));ev.gtr.push(E(s,[gr,gr+7,gr+12],1.7,s%4===0?.85:.7))}
  ev.vox.length=0;if(bar%4===3)ev.vox.push(E(0,voice(pc,[0,7,12],52),15,.35));harpSparse(.1);
 }else if(st==='Post-punk'){ // melodic driving bass, high ringing guitar arpeggios, a cold pad
  [12,12,12+th,12,19,19,12+th,14].forEach((iv,i)=>ev.bass.push(E(i*2,br+iv,1.7,i%4===0?.95:.82))); // the bass carries the melody, high on the neck
  const ar=voice(pc,[0,7,th,12],64);[0,1,2,3,2,1,3,2].forEach((k,i)=>ev.gtr.push(E(i*2,ar[k%ar.length]+12,2.6,i%4===0?.6:.45)));
  ev.ep.push(E(0,voice(pc,ints.slice(0,3),55),15,.25));harpSparse(.12);
 }else if(st==='March'){ /* oom-pah: the bass (tuba) on the strong beats, root then the fifth below; the horns answer on the off-beats; a walk up into every other bar */
  const lo5=br+7>45?br-5:br+7;ev.bass.push(E(0,br,3,.95),E(8,lo5,3,.85));if(bar%2===1){ev.bass.length=1;ev.bass.push(E(8,lo5,1.8,.85),E(10,br+(th===3?3:4),1.8,.8),E(12,lo5,1.8,.82),E(14,br+9>45?br-3:br+9,1.8,.82))}
  const hv=voice(pc,ints.slice(0,3),55);[4,12].forEach(x=>ev.ep.push(E(x,hv,2.4,x===4?.55:.5)));
  const gv=voice(pc,[0,th,7],52);[4,12].forEach(x=>ev.gtr.push(E(x,gv,1,.45)));
  ev.vox=[E(0,voice(pc,[0,th,7],55),15.5,.32)];
 }else if(st==='Waltz'){ /* oom-pah-pah: bass on one, the chord on two and three; the bass takes the fifth every other bar */
  ev.bass.push(E(0,bar%2?(br+7>45?br-5:br+7):br,3.6,.92));
  const wv=voice(pc,ints.slice(0,3),57);ev.ep.push(E(4,wv,3,.5),E(8,wv,3,.42));
  const gv=voice(pc,[0,th,7],52);ev.gtr.push(E(4,gv,2.6,.4),E(8,gv,2.6,.35));
  ev.vox=[E(0,voice(pc,[0,th,7],55),11.5,.32)];
 }else if(st==='Tango'){ /* tango: marcato in four, or the habanera rhythm; a chromatic drag into the next bar */
  if(S.genre==='Habanera tango'){[[0,0,2.6],[3,7,1],[4,12,1.8],[6,7,1.8],[8,0,2.6],[11,7,1],[12,12,1.8],[14,7,1.8]].forEach(([x,iv,l])=>ev.bass.push(E(x,br+iv-(br+iv>52?12:0),l,x%8===0?.95:.8)))}
  else [[0,0],[4,0],[8,7],[12,0]].forEach(([x,iv])=>ev.bass.push(E(x,br+iv,1.6,x%8===0?.95:.82)));
  const tv=voice(pc,ints.slice(0,3),57);
  if(S.genre==='Habanera tango')[[0,.55],[3,.4],[4,.5],[6,.45],[8,.52],[11,.4],[12,.5]].forEach(([x,v])=>ev.ep.push(E(x,tv,1,v)));else[0,4,8,12].forEach(x=>ev.ep.push(E(x,tv,1.2,x%8===0?.58:.45)));
  if(bar%4===3&&S.genre!=='Habanera tango'){ev.ep=ev.ep.filter(e=>e.s<12);[12,13,14,15].forEach((x,i)=>ev.ep.push(E(x,[lowIn(pc,48)+[7,8,9,10][i]],.8,.45+i*.04)))} /* the drag: a chromatic run up to the next downbeat */
  const gv=voice(pc,[0,th,7],52);[0,8].forEach(x=>ev.gtr.push(E(x,gv,1,.4)));
  ev.vox=[E(0,voice(pc,[0,th,7],55),15.5,.3)];
 }else{ // Dance
  [2,6,10,14].forEach(s=>ev.bass.push(E(s,br+12,1.5,.9)));
  [3,10].forEach(s=>ev.ep.push(E(s,voice(pc,[0,th,7,sev],60),1.2,.5)));
  [0,4,8,12].forEach(s=>ev.gtr.push(E(s+2,voice(pc,[0,7,12],52),.4,.25,{mute:1})));harpSparse(.15);
 }
 { /* less static: at the end of every 2-bar line the bass leads into the next chord with an approach note, and the keys answer differently in every 4th bar */
  const nx=chordAt(bar+1),npc=(S.key+nx.r)%12,slow=st==='Blues'&&(S.genre==='Slow blues'||S.genre==='Minor blues'||S.bpm<80);
  if(bar%2===1&&!slow&&st!=='Punk'&&st!=='Dance'&&ev.bass.length){const lastB=ev.bass[ev.bass.length-1];if(lastB.s>=10){const tgt=lowIn(npc,33),cur=lastB.n[0];const ap=tgt===lowIn(pc,33)?tgt+7:(Math.random()<.5?tgt-1:tgt+(tgt+2<=cur?2:-1));lastB.n=[ap+(Math.abs(ap+12-cur)<Math.abs(ap-cur)?12:0)];lastB.v=Math.min(1,lastB.v+.05)}}
  if(bar%4===3&&(st==='Pop'||st==='Soul'||st==='Reggae')&&ev.ep.length){ev.ep=ev.ep.filter(e=>e.s<8);const v=voice(npc,Q[nx.q].slice(0,3),60);ev.ep.push(E(14,v,4,.4))} /* the chord of the next bar pushed in early */
 }
 // band variations 1-5 (or Auto): the same style, played as verse, chorus, groove or breakdown
 if(S.lmode!=='licks')ev.harp=LSTY[S.lmode]?leadStyle(S.lmode,bar,{pc,th,ints}):leadMelody(bar); /* the lead's playing style: Melody, Blues licks, or a guitarist's style below */
 {const lp=S.l2part||'same';ev.harp2=[];if(S.lead2&&S.lead2!=='none'&&lp!=='same'){
  if(lp==='answer'){if(((bar%4)+4)%4>=2){ev.harp2=ev.harp;ev.harp=[]}} // call and response: Lead 1 plays two bars, Lead 2 answers
  else if(lp==='counter'){const home=lowIn(S.key,55),ct=n=>{const cs=Q[c.q].map(x=>(pc+x)%12);let b=null;for(let m=home-6;m<=home+8;m++)if(cs.includes(m%12)&&(b===null||Math.abs(m-n)<Math.abs(b-n)))b=m;return b};
   ev.harp2=[E(0,[ct(home+(bar%2?4:0))],7.4,.5),E(8,[ct(home+(bar%2?2:5))],7.4,.45)]}}} // a slow counter-line of chord tones under the melody
 if(S.vmode&&S.vmode!=='chords'&&S.vmode!=='solo'&&!/^p-/.test(S.vmode)){const parts=S.vmode==='mel3'?[0,-2,-4]:S.vmode==='mel2'?[0,-2]:[0]; /* 'solo': one singer, the melody */ // the choir sings the melody, in two or three parts below it
  ev.vox=leadMelody(bar).map(e=>({...e,n:parts.map(k=>diatC(e.n[0]-12,k,bar)),d:Math.max(e.d,1.5),v:e.v*.8}))}
 const lvv=LVV!=null?LVV:LV()?.bv(undefined,bar),sq=S.song&&S.useArr&&S.arr?.length?SEQ():null,bv=thVar(bar),vr=lvv&&lvv!=='def'?+lvv:sq?(+sq[bar%sq.length].bv||1):bv==='auto'?[1,2,3,2,4,3,5,3][Math.floor(bar/4)%8]:+bv||1;
 const trad=/^(March|Waltz|Tango)$/.test(st);if(trad&&(vr===3||vr===4))for(const id of ['bass','gtr','ep'])ev[id]=ev[id].map(e=>({...e,v:Math.min(1,e.v*1.12)})); /* march, waltz and tango keep their own rhythm: chorus and groove just play out more */
 if(trad&&(vr===3||vr===4)){}else if(vr===2){ // verse: sparser, room to breathe
  ev.bass=ev.bass.filter(e=>e.s%8===0||e.s===14).map(e=>({...e,d:Math.max(e.d,e.s%8===0?5:e.d)}));
  ev.gtr=ev.gtr.filter((e,i)=>e.s%4===0||e.s%4===2&&i%2===0).map(e=>({...e,v:e.v*.85}));
  ev.ep=ev.ep.map(e=>({...e,v:e.v*.8}));ev.harp=ev.harp.filter(()=>Math.random()<.4);
 }else if(vr===3){ // chorus: driving eighths, full chords, more lead
  ev.bass=[0,2,4,6,8,10,12,14].map((s2,i)=>E(s2,br+(i===3||i===7?12:0),1.7,s2%8===0?.95:.82));
  const v3=voice(pc,ints.slice(0,3).concat([12]),52);ev.gtr=[0,2,4,6,8,10,12,14].map((s2,i)=>E(s2,v3,1.6,s2%4===0?.7:.55,{up:i%2===1}));
  ev.ep=[E(0,voice(pc,ints.slice(0,3),60),7.5,.42),E(8,voice(pc,ints.slice(0,3),60),7.5,.4)];if(!ev.harp.length)harpSparse(.6);
 }else if(vr===4){ // groove: syncopated, pushed sixteenths
  ev.bass=[[0,0,2],[3,0,1],[6,7,1.5],[10,0,1],[11,12,1],[14,th,1.5]].map(a=>E(a[0],br+a[1],a[2],.88));
  const v4=voice(pc,[th,sev,14],60);ev.gtr=[2,5,7,10,13,15].map(s2=>E(s2,v4,.6,.55));
  ev.ep=[E(3,voice(pc,[0,th,sev],56),1,.5),E(11,voice(pc,[0,th,sev],56),1,.45)];
 }else if(vr===5){ // breakdown: long notes, pad and voices, guitar and lead rest
  ev.bass=[E(0,br,15,.75)];ev.gtr=bar%2?[]:[E(0,voice(pc,[0,7,12,th+12],64),15,.35)];ev.harp=[];
  ev.ep=[E(0,voice(pc,ints.slice(0,3).concat([14]),55),15.5,.38)];if(!ev.vox.length)ev.vox.push(E(0,voice(pc,[0,th,7],55),15.5,.4));
 }
 if(S.bmode&&S.bmode!=='style'&&!BPLAYS.has(S.bmode)){const mi=th===3,t3=mi?3:4,b7=10,six=mi?8:9,nx=chordAt(bar+1),tg=lowIn((S.key+nx.r)%12,33); /* bass line picked by hand */
  const L={walk:[[0,0],[4,t3],[8,7],[12,tg>br?-1:1,'ap']],boogie:[[0,0],[2,t3],[4,7],[6,six],[8,b7],[10,six],[12,7],[14,t3]],rootfifth:[[0,0],[8,7]],slow:[[0,0],[4,t3],[8,7],[12,six]],octave:[[0,0],[2,12],[4,0],[6,12],[8,0],[10,12],[12,0],[14,12]]}[S.bmode];
  if(L){const len=S.bmode==='boogie'||S.bmode==='octave'?1.8:S.bmode==='rootfifth'?7.5:3.6;ev.bass=vmod(L.map(([x,iv,ap])=>E(x,ap?tg+iv:br+iv,len,x===0?.95:.8)),vr,bar)}}
 if(S.pmode&&S.pmode!=='style'&&!CPLAYS.has(S.pmode)){const col=S.pcol==='seventh'?[0,th,7,sev]:S.pcol==='add9'?[0,th,7,14]:[0,th,7],v=voice(pc,col,55); // the piano plays the chord the way you pick
  ev.ep=vmod(S.pmode==='sustain'?[E(0,v,15.5,.42)]:S.pmode==='comp'?[0,2,4,6,8,10,12,14].map(x=>E(x,v,1.2,x%4===0?.5:.38)):S.pmode==='stabs'?[E(0,v,.8,.55),E(6,v,.8,.48),E(10,v,.8,.5)]:
   S.pmode==='arp'?[0,2,4,6,8,10,12,14].map((x,i)=>E(x,[[...v,v[0]+12][[0,1,2,3,2,1,0,1][i]%4]],2.5,.45)):[E(0,[v[0]-12],15,.45),E(4,v.slice(1),3.5,.38),E(8,[v[0]],7,.4),E(12,v.slice(1),3.5,.36)],vr,bar)}
 if(S.gmode&&S.gmode!=='style')ev.gtr=chordPlays('gtr',S.gmode,bar,pc,th,vr); /* every part's own "Plays" choice comes after verse / chorus / groove / breakdown, so those can no longer replace it (Dary, 19 Dec: "One string at a time" did nothing) */
 if(CPLAYS.has(S.pmode))ev.ep=chordPlays('ep',S.pmode,bar,pc,th,vr);
 if(BPLAYS.has(S.bmode))ev.bass=bassPlays(S.bmode,bar,pc,th,br,vr);
 if(/^p-/.test(S.lmode||''))ev.harp=chordPlays('harp',S.lmode.slice(2),bar,pc,th,vr);
 if(/^p-/.test(S.vmode||''))ev.vox=chordPlays('vox',S.vmode.slice(2),bar,pc,th,vr);
 if(window.__ideaBand)try{window.__ideaBand(bar,ev,{c,pc,ints,th,sev,br,gr,st,bl:BL()})}catch(x){console.warn(x)} /* playing styles and riffs from Ideas (src/ideas.js) */
 if(S.blive!==false){ /* a living band: 8-bar phrases that start softer and sparser, build up, lift in register the second time round and breathe at the end */
  const ph=((bar%8)+8)%8,half=Math.floor(bar/8)%2,R=rng((bar*40503+7)>>>0),arc=dynArc(bar);
  if(ph===0||ph===1)for(const id of ['gtr','ep'])ev[id]=ev[id].filter(e=>e.s%4===0||R()<.55);
  if(half&&ph>=4)ev.ep=ev.ep.map(e=>Math.max(...e.n)<70?{...e,n:e.n.map(m=>m+12)}:e);
  if(ph===7&&bar%16!==15)for(const id of ['gtr','ep'])ev[id]=ev[id].filter(e=>e.s<12).map(e=>({...e,d:Math.min(e.d,12-e.s)}));
  if(bar%16===15&&!/Blues/.test(st)){for(const id of ['bass','gtr','ep']){const f=ev[id].filter(e=>e.s===0);ev[id]=f.map(e=>({...e,d:Math.min(e.d,3),v:Math.min(1,e.v*1.15)}))}} /* a stop: the band hits the one and lets the drums fill */
  for(const id of ['bass','gtr','ep','vox','harp'])ev[id]=ev[id].map(e=>({...e,v:Math.min(1,e.v*(RL(id)==='harp'?(1+arc)/2:arc)*(.92+.16*R()))}))}
 if(own('vox')&&(!S.vmode||S.vmode==='chords'||S.vmode==='solo'))ev.vox=[E(0,voice(pc,[0,th,7],55),16,.5)]; /* your own voice sings every chord, the whole chord long */
 const ownP=id=>{const m=/^p-(.+)/.exec((S.p2||{})[id]||'')?.[1],b=RL(id)==='bass';return !m||!(b?BPLAYS:CHPLAYS).has(m)?null:b?bassPlays(m,bar,pc,th,br,vr):chordPlays(RL(id),m,bar,pc,th,vr)}; /* a way of its own for a second or extra instrument (Dary, 26 Dec) */
 for(const id of ['gtrb','harpb'])if(S.bon[id])ev[id]=ownP(id)||(id==='gtrb'&&['answer','boogie'].includes((S.p2||{}).gtrb)?chordPlays('gtr',S.p2.gtrb==='answer'?'answer':'blues',bar,pc,th,vr):part2(id,ev[RL(id)]||[]));for(const id of XIDS)if(S.xr[id])ev[id]=ownP(id)||part2(id,ev[RL(id)]||[]); /* the second rhythm guitar and second lead play the first one's part their own way */
 for(const id of ['gtr','bass','ep','gtrb']){const r=S.rate?.[id];if(r&&r!=='style'&&ev[id]?.length)ev[id]=retime(ev[id],r,id)} /* each instrument's own hit rate, whatever the main tempo */
 tfeelEv(ev);
 if(S.gtech&&S.gtech!=='normal'&&ev.gtr?.length)ev.gtr=ev.gtr.map(e=>S.gtech==='palm'?{...e,mute:true}:S.gtech==='chuck'&&(Math.abs(e.s-4)<.01||Math.abs(e.s-12)<.01)?{...e,chuck:true}:e);
 noteLen(ev);
 if(BL()<16)for(const id of Object.keys(ev))ev[id]=ev[id].filter(e=>e.s<BL()-.01).map(e=>e.s+e.d>BL()?{...e,d:BL()-e.s}:e); /* 3/4: nothing plays past the third beat */
 return {bar,ev};
}
const RATES={'1':[16],'2':[8],'4':[4],'8':[2],'16':[1],'4t':[16/3],'8t':[8/3],'16t':[4/3]};
/* Tempo per instrument (Dary 20 Dec, mixer): one song tempo, but each part can play in half time (its bar's first half stretched over the whole bar) or double time (the bar played twice as fast, twice). The chords stay where they are. S.tfeel[id] = 0.5 | 2 (missing = normal). Drums: the kit's steps at that speed (see schedule) */
const TFEEL=[['1','Normal'],['0.5','Half time'],['2','Double time']],tfeelOf=id=>{const v=+(S.tfeel||{})[id];return v===.5||v===2?v:1};
/* An own tempo (Dary, Dec 26: "låt mig ändra individuella instruments tempo"): any other S.tfeel[id], 0.5 to 2 = its speed against the song. S.tmv[id] = moved later (+) or earlier (-), in beats ("flytta instrument också").
   Such a part has a step clock of its own, counted from the song's first bar: its step k is heard at song step k/f + d. A channel of a song from Play a song keeps its values under 'song:@id' or 'song:name', so the band's own are never touched */
const timeOf=id=>{let f=+(S.tfeel||{})[id]||1;if(f===.5||f===2)f=1;const d=(+(S.tmv||{})[id]||0)*4;return f===1&&!d?null:{f,d}};
let FIRST=false; /* the first step after Play: what a part moved earlier should have played before it is played too */
function ownSteps(T,step,bar,t,fn){const L=BL(),A=bar*L+step,sd=stepDur(),hi=(A+1-T.d)*T.f-1e-6;for(let k=Math.ceil((FIRST&&T.d<0?A:A-T.d)*T.f-1e-6);k<hi;k++){if(k<0)continue;const tt=t+(k/T.f+T.d-A)*sd;if(tt>ac.currentTime-.005)fn(k%L,Math.floor(k/L),tt)}}
const ownLead=()=>{let m=0;for(const id in S.tmv||{})if((id==='drums'||S.bon[id])&&S.tmv[id]<0)m=Math.max(m,-S.tmv[id]);return m*4*stepDur()}; /* how much earlier than the others the earliest part starts, in seconds */
function tfeelEv(ev){if(!S.tfeel)return;const L=BL();for(const id of Object.keys(ev)){const f=tfeelOf(id);if(f===1||!ev[id]?.length)continue;
 ev[id]=f<1?ev[id].filter(e=>e.s<L/2-.01).map(e=>({...e,s:e.s*2,d:e.d*2})):[0,L/2].flatMap(o=>ev[id].map(e=>({...e,s:e.s/2+o,d:Math.max(.25,e.d/2)})))}}
function retime(evs,r,id){const step=RATES[r]?.[0];if(!step)return evs;const src=[...evs].sort((a,b)=>a.s-b.s),out=[];let k=0;
 for(let x=0,i=0;x<15.99;x+=step,i++){const at=src.filter(e=>e.s<=x+.01);const e=at.length?at[at.length-1]:src[0];
  out.push({...e,s:Math.round(x*1000)/1000,d:Math.max(.5,step*(id==='bass'?.9:.95)),v:e.v*(i%2&&step<=2?.85:1),up:RL(id)==='gtr'&&step<=2?i%2===1:e.up,chuck:false})}return out}
/* instrument variants and amp models */
const LOCALPB=Object.values(import.meta.glob('./local/pianobook.json',{eager:true,import:'default'}))[0]||[];const RJSDATA=Object.values(import.meta.glob('./local/rjslead.json',{eager:true,import:'default'}))[0]||null; /* downloaded libraries built on this computer (tools/local-instruments.mjs), see below */
const CAT={
 bass:{'Finger bass (round, soft touch)':{jb:'bassround',bfx:'round',amp:'Direct',syn:'Finger'},'Flatwound bass (dry)':{jb:'bassflat',bfx:'round',amp:'Direct',syn:'Finger'},'Flatwound bass (deep, Bass VI)':{jb:'bassflat6',bfx:'round',amp:'Direct',syn:'Finger'},'Rock bass (studio, round)':{jb:2,bfx:'studio',syn:'Picked'},'Finger bass (5-string, neck pickup)':{jb:'bassfinger',bfx:'studio',syn:'Finger',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Finger bass (warm, bass amp)':{jb:'bassfinger',bfx:'amped',amp:'Direct',syn:'Finger'},'Finger bass (driven, dUg pedal)':{jb:'bassfdrive',bfx:'studio',amp:'Direct',syn:'Finger'},'Picked bass (bridge pickup)':{jb:'basspick',bfx:'studio',syn:'Picked',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Picked bass (rock, dUg pedal)':{jb:'basspdrive',bfx:'studio',amp:'Direct',syn:'Picked'},'Picked bass (palm muted)':{jb:'basspmute',bfx:'studio',syn:'Picked',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Jazz bass':{jb:1,syn:'Finger',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Blues bass (warm, fingers)':{jb:1,bfx:'warm',syn:'Finger',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Blues bass (Chicago, tube amp)':{jb:1,bfx:'chicago',syn:'Finger'},'Jazz bass gritty':{jb:1,bfx:'grit',syn:'Picked'},'Jazz bass rock (distorted)':{jb:1,bfx:'dist',syn:'Picked'},'Jazz bass punchy':{jb:1,bfx:'punch',syn:'Finger',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Slap':{jb:1,bfx:'punch',syn:'Slap',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Fretless':{jb:1,bfx:'warm',syn:'Finger',amp:'Bass amp, tubes and 8x10 cabinet',amp0:'Direct'},'Upright':{smolken:'Pizzicato',syn:'Upright'},'Tuba':{vsco:'Tuba',syn:'Upright'},'Contrabass (bowed)':{vsco:'Contrabass (arco)',syn:'Upright'},'Contrabass (pizzicato)':{vsco:'Contrabass pizzicato (solo)',ring:1,syn:'Upright'}},
 gtr:{'Studio crunch guitar (amp capture)':{gl:'rscrunch',amp:'Direct',syn:'Clean electric'},'Studio clean guitar (amp capture)':{gl:'rsclean',amp:'Direct',syn:'Clean electric'},'Recorded solid-body clean':{gl:'rblack',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Recorded solid-body single-coil':{gl:'rblack',eq:'sc',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Recorded solid-body crunch':{gl:'rblack',eq:'hum',amp:'Marshall crunch (JCM2000)',amp0:'British crunch',syn:'Clean electric'},'Recorded solid-body distortion':{gl:'rblack',eq:'hum',amp:'Marshall lead (JVM)',amp0:'High gain',syn:'Clean electric'},'Recorded hollow-body':{gl:'rgreen',syn:'Jazz hollow'},'Clean electric':{gl:'remily',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Jazz':{gl:'rshiny',amp:'Jazz warm',syn:'Jazz hollow'},'Muted':{gl:'rmute',eq:'sc',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Twangy single-coil'},'Overdrive':{gl:'remily',eq:'hum',amp:'Marshall crunch (JCM2000)',amp0:'British crunch',syn:'Clean electric'},'Distortion':{gl:'remily',eq:'hum',amp:'Marshall lead (JVM)',amp0:'High gain',syn:'Clean electric'},'Acoustic steel':{gl:'racou',amp:'Direct',syn:'Acoustic steel'},'Nylon':{gl:'racou',amp:'Jazz warm',syn:'Nylon'},'Humbucker (LP-style)':{gl:'remily',eq:'hum',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Humbucker crunch (LP-style)':{gl:'remily',eq:'hum',amp:'Marshall crunch (JCM2000)',amp0:'British crunch',syn:'Clean electric'},'Single-coil (S-style)':{gl:'rblack',eq:'sc',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Single-coil quack (S-style)':{gl:'rblack',eq:'quack',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Clean electric'},'Mellotron guitar':{mtron:'MKII GUITAR',oct:1,syn:'Clean electric'},'Mandolin':{pk:'mandolin',amp:'Direct',syn:'Acoustic steel'},'Banjo':{pk:'banjo',amp:'Direct',syn:'Acoustic steel'},'Ukulele':{pk:'ukulele',amp:'Direct',syn:'Nylon'},'Zither':{pk:'zither',amp:'Direct',syn:'Acoustic steel'},'Bouzouki':{pk:'bouzouki',amp:'Direct',syn:'Acoustic steel'}},
 ep:{'Horns (brass section)':{vsco:'French horn',syn:'Organ'},'Big band horns (saxes, trumpets, trombones)':{bb:'full',syn:'Organ'},'Big band saxes (clarinet lead)':{bb:'sax',syn:'Organ'},'Big band brass (trumpets, trombones)':{bb:'brass',syn:'Organ'},'Timpani':{timp:1,syn:'Organ'},'Timpani (rolls on long notes)':{timp:2,syn:'Organ'},'Grand piano':{piano:1,syn:'Grand piano'},'Upright piano':{sfz:'samples/knight/knight.sfz',sfzAll:1,syn:'Grand piano'},'Wurlitzer':{sfz:'https://raw.githubusercontent.com/sfzinstruments/GregSullivan.E-Pianos/master/Wurlitzer EP200/Wurlitzer EP200.sfz',sfzAll:1,syn:'Reed e-piano'},'Rhodes-style':{sfz:'https://raw.githubusercontent.com/sfzinstruments/jlearman.jRhodes3c/master/jRhodes3c-looped-flac-sfz/_jRhodes-stereo-looped.sfz',syn:'Electric piano'},'CP80':{sfz:'https://raw.githubusercontent.com/sfzinstruments/GregSullivan.E-Pianos/master/CP80/CP80.sfz',sfzAll:1,syn:'Grand piano'},'Pianet':{sfz:'https://raw.githubusercontent.com/sfzinstruments/GregSullivan.E-Pianos/master/Pianet T/Pianet T.sfz',sfzAll:1,syn:'Reed e-piano'},'Drawbar organ':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Rock organ':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Clavinet':{sfz:'https://raw.githubusercontent.com/sfzinstruments/GregSullivan.E-Pianos/master/Pianet T/Pianet T.sfz',sfzAll:1,syn:'Clav'},'Tonewheel organ (jazz)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (gospel)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (rock)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (ballad)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (blues)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (soul, percussion)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (jazz, chorus scanner)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Tonewheel organ (full, driven)':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Mellotron organ':{mtron:'MKII ORGAN',oct:1,syn:'Organ'},'Mellotron strings':{mtron:'MIXED STRGS',oct:1,syn:'Organ'},'Mellotron violins':{mtron:'MKII VIOLINS',oct:2,syn:'Organ'},'Mellotron cello':{mtron:'TRON CELLO',oct:1,syn:'Organ'},'Mellotron choir':{mtron:'8VOICE CHOIR',oct:1,syn:'Organ'},'Mellotron vibes':{mtron:'MKII VIBES',oct:1,syn:'Organ'},'Strings section':{vsco:'Violins (section)',syn:'Organ'},'String orchestra (legato)':{vsco:'Strings legato (sections)',syn:'Organ'},'String orchestra (octaves)':{vsco:'Violins (section)',lay:[['Cellos (section)',-12,.8]],pl:1,syn:'Organ'},'String orchestra (tremolo)':{vsco:'Strings tremolo (sections)',syn:'Organ'},'String orchestra (pizzicato)':{vsco:'Strings pizzicato (sections)',ring:1,pl:1,syn:'Organ'},'String orchestra (spiccato)':{vsco:'Strings spiccato (sections)',ring:1,pl:1,syn:'Organ'},'Chamber strings (solo players)':{vsco:'Chamber strings (solo players)',syn:'Organ'},'Violas (section)':{vsco:'Violas (section)',syn:'Organ'},'Cellos (section)':{vsco:'Cellos (section)',syn:'Organ'},'Hammond M100 (jazz, percussion)':{pk:'hjazz',rot:'jazz',syn:'Organ'},'Hammond M100 (gospel)':{pk:'hgospel',rot:'gospel',syn:'Organ'},'Hammond M100 (blues)':{pk:'hblues',rot:'blues',syn:'Organ'},'Hammond M100 (soul, percussion)':{pk:'hsoul',rot:'soul',syn:'Organ'},'Hammond M100 (ballad)':{pk:'hballad',rot:'ballad',syn:'Organ'},'Hammond M100 (rock, all drawbars)':{pk:'hrock',rot:'rock',syn:'Organ'},'Harpsichord':{vcsl:"Chordophones/Zithers/Harpsichord, Flemish - 8'",syn:'Organ'},'Pipe organ':{vcsl:'Aerophones/Edge-blown Aerophones/Pipe Organ - Quiet',syn:'Organ'},'Church organ (loud)':{vcsl:'Aerophones/Edge-blown Aerophones/Pipe Organ - Loud',syn:'Organ'},'Concert harp':{vcsl:'Chordophones/Composite Chordophones/Concert Harp',syn:'Organ'},'Vibraphone':{vcsl:'Idiophones/Struck Idiophones/Vibraphone - Soft Mallets',syn:'Organ'},'Marimba':{vcsl:'Idiophones/Struck Idiophones/Marimba',syn:'Organ'},'Glockenspiel':{sfz:'https://raw.githubusercontent.com/smpldsnds/sgossner-vcsl/main/Idiophones/Struck Idiophones/Glockenspiel.sfz',sfzExt:'ogg',sfzAll:1,fold:[67,97],sharp:14,syn:'Organ'},'Tubular bells':{sfz:'https://raw.githubusercontent.com/smpldsnds/sgossner-vcsl/main/Idiophones/Struck Idiophones/Tubular Bells 1.sfz',sfzExt:'ogg',sfzAll:1,fold:[60,77],syn:'Organ'}},
 harp:{'Harmonica':{vcsl:'Aerophones/Free Aerophones/Harmonica-Hohner-Super64 - Normal',syn:'Harmonica'},'Tenor sax':{vcsl:'Aerophones/Reed Aerophones/Tenor Saxophone - Vibrato',syn:'Harmonica'},'Tenor sax (straight)':{vcsl:'Aerophones/Reed Aerophones/Tenor Saxophone - Non-Vibrato',syn:'Harmonica'},'Soprano sax':{vcsl:'Aerophones/Reed Aerophones/Saxello - Vibrato',syn:'Harmonica'},'Trumpet':{vsco:'Trumpet',syn:'Harmonica'},'Trumpet (Harmon mute)':{vsco:'Trumpet (Harmon mute)',syn:'Harmonica'},'Trumpet (straight mute)':{vsco:'Trumpet (straight mute)',syn:'Harmonica'},'Trombone':{vsco:'Trombone',syn:'Harmonica'},'French horn':{vsco:'French horn',syn:'Harmonica'},'Flute':{vsco:'Flute',syn:'Melodica'},'Highland bagpipe':{pipes:1,syn:'Harmonica'},'Clarinet':{vsco:'Clarinet',syn:'Melodica'},'Oboe':{vsco:'Oboe',syn:'Melodica'},'Violin':{vsco:'Violin',syn:'Melodica'},'Violins (section)':{vsco:'Violins (section)',syn:'Melodica'},'Violas (section)':{vsco:'Violas (section)',syn:'Melodica'},'Cellos (section)':{vsco:'Cellos (section)',oct:1,syn:'Melodica'},'Violins (tremolo)':{vsco:'Violins tremolo (section)',pl:1,syn:'Melodica'},'Violins (pizzicato)':{vsco:'Strings pizzicato (sections)',pl:1,ring:1,syn:'Melodica'},'Violin (pizzicato)':{vsco:'Violin pizzicato (solo)',pl:1,ring:1,syn:'Melodica'},'Recorder':{vcsl:'Aerophones/Edge-blown Aerophones/Baroque Alto Recorder - SusVib',syn:'Melodica'},'Ocarina':{vcsl:'Aerophones/Edge-blown Aerophones/Ocarina, Typical - SusVib',syn:'Melodica'},'Tubular bells':{vcsl:'Idiophones/Struck Idiophones/Tubular Bells 1',g:5,syn:'Melodica'},'Glockenspiel':{vcsl:'Idiophones/Struck Idiophones/Glockenspiel',oct:-2,g:5,syn:'Melodica'},'Slide guitar':{gl:'slide',syn:'Harmonica',amp:'Marshall clean (JCM2000)',amp0:'Direct'},'Steel guitar':{gl:'steel',syn:'Harmonica'},'Hollow-body lead guitar':{gl:'clean',syn:'Harmonica',amp:'Marshall clean (JCM2000)',amp0:'Direct'},'Clean lead guitar':{gl:'lead',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Harmonica'},'Soft lead guitar (singing)':{gl:'sing',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Harmonica'},'Humbucker lead guitar (LP-style)':{gl:'elead',amp:'Marshall crunch (JCM2000)',amp0:'British crunch',syn:'Harmonica'},'Single-coil lead guitar (S-style)':{gl:'lead',eq:'sc',amp:'Marshall clean (JCM2000)',amp0:'Clean combo',syn:'Harmonica'},'Overdriven solo guitar':{gl:'lead',eq:'sc',amp:'Marshall crunch (JCM2000)',amp0:'British crunch',syn:'Harmonica'},'Distorted lead guitar':{gl:'elead',amp:'Marshall lead (JVM)',amp0:'High gain',syn:'Harmonica'},'Fuzz lead guitar':{gl:'lead',eq:'sc',amp:'Fuzz',syn:'Harmonica'},'Vibraphone':{vcsl:'Idiophones/Struck Idiophones/Vibraphone - Soft Mallets',g:3,syn:'Melodica'},'Mellotron flute':{mtron:'TRON FLUTE',oct:2,g:2,syn:'Melodica'},'Mellotron violins':{mtron:'MKII VIOLINS',oct:2,g:2,syn:'Melodica'},'Mellotron brass':{mtron:'MKII BRASS',oct:1,g:2,syn:'Harmonica'},'Mellotron trumpet':{mtron:'CHMB TRUMPET',oct:2,g:2,syn:'Harmonica'},'Mellotron alto sax':{mtron:'CHMB ALTOSAX',oct:2,g:1.2,syn:'Harmonica'}},
 vox:{'Choir (8 voices)':{mtron:'8VOICE CHOIR',oct:1,syn:'Choir'},'Female voices':{mtron:'CHMB FEMALE',oct:2,syn:'Choir'},'Male voices':{mtron:'CHMB MALE VC',oct:1,syn:'Choir'},'Boys choir':{mtron:'BOYS CHOIR',oct:2,syn:'Choir'},'Choir aahs':{mtron:'8VOICE CHOIR',oct:1,syn:'Choir'},'Voice oohs':{mtron:'CHMB FEMALE',oct:2,syn:'Choir'}}};
{/* libraries downloaded to this computer (Pianobook / Decent Sampler, 26 Dec: Dary's Les Paul Studio, lap steel, Steinway Grand).
   They may not be passed on, so tools/local-instruments.mjs builds them on the PC into public/local-samples/pianobook and lists them in
   src/local/pianobook.json; both are ignored by git, so a computer without them simply has no such names. One round robin is kept in memory. */
 const SYN={keys:'Grand piano',organ:'Grand piano',guitar:'Clean electric',steel:'Harmonica',bass:'Finger bass',choir:'Choir',wind:'Harmonica',strings:'Organ'};
 for(const it of LOCALPB)if(it?.sfz&&it.name)for(const id of it.slots||[]){if(!CAT[id]||CAT[id][it.name])continue;
  CAT[id][it.name]={sfz:it.sfz,sfzRR:1,local:1,syn:SYN[it.kind]||'Grand piano',...(it.kind==='guitar'&&/les paul/i.test(it.name)?id==='gtr'?{amp:'Marshall clean (JCM2000)',amp0:'DR103 (Hiwatt-style)'}:{amp:'Marshall lead (JVM)',amp0:'Bassman 4x10 (Fender-style)'}:it.kind==='guitar'?{amp:id==='gtr'?'DR103 (Hiwatt-style)':'Bassman 4x10 (Fender-style)'}:{})}}} /* a DI guitar needs an amp: full, clean amps without the Clean combo's mid scoop (26 Dec, Dary: the Les Paul lead sounded thin) */
{/* lead guitar with REAL recorded legato, slides and the player's own vibrato (RJS Classic Electric, Pianobook; Dary 27 Dec: single picked notes felt
   "like keys", the clip from this pack "börjar likna nåt"; "borde finnas i varianter med mindre sustain"). Built on this computer only by tools/rjs-lead.mjs,
   played by src/rjslead.js; the dry DI goes into the part's amp. A computer without the pack has no such names */
 if(RJSDATA?.normal?.length)for(const [n,k] of [['long','rjs'],['medium','rjs-mid'],['short','rjs-short']])CAT.harp[`Lead guitar, real legato, ${n} sustain (Pianobook)`]={gl:k,amp:'Marshall lead (JVM)',amp0:'British crunch',syn:'Clean electric',local:1}}
{/* every band member can play any recorded instrument (Dary 19 Dec: "category måste gå att byta till andra kategorier även för bas"): each slot also gets the other slots' sounds,
   with the same recording and engine. Left out: the Jazz bass family (its player only runs in the bass slot) and anything the generic player would refuse (pipes, soundfonts): never silent by surprise, never a synth */
 const ok=c=>!!c&&!c.jb&&!c.sf&&!c.pipes&&!!(c.gl||c.tw||c.sfz||c.piano||c.vcsl||c.mtron||c.vsco||c.ep||c.smolken||c.pk||c.bb||c.timp);
 const own0={};for(const id of ['bass','gtr','ep','harp','vox'])own0[id]=Object.keys(CAT[id]);
 for(const id of ['bass','gtr','ep','harp','vox'])for(const o of ['bass','gtr','ep','harp','vox'])if(o!==id)for(const n of own0[o]){const c=CAT[o][n];if(ok(c)&&!(n in CAT[id]))CAT[id][n]={...c,from:o}}}
{const MAP={'Finger':'Jazz bass','Picked':'Jazz bass','Picked grit':'Jazz bass gritty','Distorted rock bass':'Jazz bass rock (distorted)','Punchy compressed':'Jazz bass punchy','Synth':'Jazz bass','Jazz bass warm (flatwound)':'Blues bass (warm, fingers)'};if(MAP[S.snd?.bass])S.snd.bass=MAP[S.snd.bass]} // the soundfont basses were replaced by a recorded Jazz bass
{const W={};for(const it of LOCALPB)for(const w of it?.was||[])W[w]=it.name;for(const id of Object.keys(S.snd||{}))if(W[S.snd[id]]&&CAT[id]?.[W[S.snd[id]]])S.snd[id]=W[S.snd[id]]} /* a downloaded instrument that was renamed (Les Paul -> Gibson Les Paul, Dary 26 Dec) keeps being picked */
for(const id of Object.keys(S.snd||{}))if(CAT[id]&&S.snd[id]!=='Your sample'&&!/^Mine: /.test(S.snd[id]||'')&&!CAT[id][S.snd[id]])S.snd[id]=Object.keys(CAT[id])[0]; // a sound that was removed falls back to the first one
if(!(S.gv>=1)){const was=new Set(['Clean electric','Jazz','Muted','Overdrive','Distortion','Acoustic steel','Humbucker (LP-style)','Humbucker crunch (LP-style)','Single-coil (S-style)','Single-coil quack (S-style)']),n=S.snd?.gtr,ce=CAT.gtr[n];if(ce&&was.has(n)&&S.amp&&(!S.amp.gtr||S.amp.gtr==='Direct')&&ce.amp)S.amp.gtr=ce.amp;S.gv=1} /* once: these guitars were General MIDI soundfont samples with the drive baked in; now they are real recorded guitars (Karoryfer, CC0), so they get the amp that gives them that sound */
if(!S.mshl){S.mshl=1;for(const id of Object.keys(S.snd||{})){const c=CAT[id.replace(/b$/,'')]?.[S.snd[id]];if(c?.amp0&&S.amp&&(S.amp[id]||'Direct')===c.amp0||c?.amp0&&/^harp/.test(id)&&(S.amp?.[id]||'Direct')==='Direct')S.amp[id]=c.amp}} /* once (Dary, 27 Dec: "det borde vara en standard marshall"): an electric guitar still on its old standard amp gets the new one, measured from a real Marshall. An amp you picked yourself stays */
if(!S.lpAmp){S.lpAmp=1;for(const id of ['gtr','harp']){const c=CAT[id]?.[S.snd?.[id]];if(c?.local&&c.amp&&S.amp&&['Direct','Clean combo'].includes(S.amp[id]||'Direct'))S.amp[id]=c.amp}} /* once (26 Dec): a Les Paul picked before it had its fuller amp gets it */
const own=id=>S.snd[id]==='Your sample'||/^Mine: /.test(S.snd[id]||''); /* your own sample or saved instrument */
/* Recorded or synth per part (Dary, Dec 21): S.bsyn[id] = the hand-picked synth sound (src/bandsynth.js), S.snd[id] keeps the recorded one underneath.
   Only bsynPick (the Sound picker and its switch) sets it; genres, styles, sound presets and ready-made songs always go back to recorded (bsynOff). */
let BSY=null,BSX=null;const SB=id=>{const v=S.bsyn?.[id];return v&&id!==BSX&&BSY?.has(v)?v:''};
const asRec=(id,f)=>{const k=BSX;BSX=id;try{return f()}finally{BSX=k}}; /* play this one note with a recorded sound, whatever the part's switch says */
function bsynOff(ids){for(const id of ids||Object.keys(S.bsyn||{})){if(!S.bsyn?.[id])continue;delete S.bsyn[id];const a=S.bsynAmp?.[id];if(a&&AMPS[a])S.amp[id]=a;if(S.bsynAmp)delete S.bsynAmp[id];if(ac)applyAmp(id)}}
function bsynPick(id,v){if(!v){bsynOff([id]);return}if(!BSY?.has(v))return;
 if(!S.bsyn?.[id]){S.bsynAmp={...S.bsynAmp,[id]:S.amp[id]};S.amp[id]='Direct'} /* a synth plays without the guitar amp; pick an amp afterwards if you want one. Back to Recorded brings the old amp back */
 S.bsyn={...S.bsyn,[id]:v};S.bsynLast={...S.bsynLast,[id]:v};initAudio();applyAmp(id);BSY.load(id,v)}
CAT.gtrb=CAT.gtr;CAT.harpb=CAT.harp;const BAND_IDS=['bass','gtr','ep','harp','vox','gtrb','harpb',...XIDS],SOUNDS={};
/* an extra player's sounds: everything its type offers, minus the Jazz bass family and pipes (their players only run in their own slot) */
const XCAT={};function xCat(id){const r=S.xr[id]||'gtr';if(!XCAT[r]){XCAT[r]={};for(const [n,c] of Object.entries(CAT[r]))if(!c.jb&&!c.pipes&&!c.sf)XCAT[r][n]=c}CAT[id]=XCAT[r];SOUNDS[id]=[...Object.keys(CAT[id]),...(SOUNDS.bass||[]).filter(n=>/^Mine: /.test(n)),'Your sample'];if(S.snd&&!CAT[id][S.snd[id]]&&S.snd[id]!=='Your sample'&&!/^Mine: /.test(S.snd[id]||''))S.snd[id]=Object.keys(CAT[id])[0]}
XIDS.forEach(xCat);BAND_IDS.forEach(id=>SOUNDS[id]=[...Object.keys(CAT[id]),'Your sample']);
/* ---------- instruments removed in Tools > All instruments (src/names.js, src/removed.js; Dary, Dec 27), brought back with Undo (Dary, Dec 28) ----------
   A song, genre or preset that used one gets the nearest recorded instrument of the same kind and says so. Never a synth, never silence by surprise. */
const goneRec=(id,n)=>!!n&&anyGone()&&isGone(goneKey(id,n)),goneKit=n=>!!n&&isGone('kit|'+n);
function goneKey(id,n){return `rec|${CAT[id]?.[n]?.from||RL(id)}|${n}`}
const WORDS=n=>new Set(n.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2));
const alike=(n,L,sc)=>{const w=WORDS(n);let best=null,b=-1;L.forEach(m=>{let k=sc(m);for(const x of WORDS(m))if(w.has(x))k+=3;if(k>b){b=k;best=m}});return best};
const DRIVE=n=>/fuzz|distort|high gain/i.test(n)?2:/crunch|overdriv/i.test(n)?1:/clean|singing/i.test(n)?-1:0; /* a distorted guitar is not replaced by a clean one */
function standIn(id,n){const C=CAT[id],of=m=>C[m]?.from||RL(id),cat=instCat(n,of(n)),amp=C[n]?.amp||'Direct';
 return alike(n,Object.keys(C).filter(m=>m!==n&&!goneRec(id,m)),m=>(instCat(m,of(m))===cat?100:0)+(of(m)===of(n)?20:0)-8*Math.abs(DRIVE(m)-DRIVE(n))+((C[m].amp||'Direct')===amp?1:0))}
const MACH=n=>/^TR-|Linn|DMX|SP-12/.test(n);
const kitIn=n=>alike(n,KITLIST_KEYS.filter(m=>m!==n&&!goneKit(m)),m=>(MACH(m)===MACH(n)?100:0)+(m==='Studio drums II'?4:0));
const goneSay=(key,n,alt,altKey)=>goneNotice(key,nameOf(key,n),alt&&nameOf(altKey,alt));
/* the sound that plays when a song part, a key or Lead 2 asks for snd */
function still(id,snd){if(id==='choir')id='vox';if(!snd||!CAT[id]?.[snd]||!goneRec(id,snd))return snd;const a=standIn(id,snd);goneSay(goneKey(id,snd),snd,a,a&&goneKey(id,a));return a||snd}
let GFIX=0;
/* what fixGone changed in the song that is open, so Undo puts it back: [key, what, slot, was, now, amp was, amp now] */
let SWAP=[];try{const o=JSON.parse(localStorage.getItem('pulse16swaps')||'[]');if(Array.isArray(o))SWAP=o}catch(e){}
const swapKeep=()=>{try{localStorage.setItem('pulse16swaps',JSON.stringify(SWAP=SWAP.slice(-60)))}catch(e){}};
function unGone(keys){let ch=false;for(let i=SWAP.length;i--;){const [k,f,id,was,now,a0,a1]=SWAP[i];if(!keys.includes(k)||isGone(k))continue;SWAP.splice(i,1); /* only where the stand-in still plays: a sound you picked since stays */
  if(f==='snd'){if(S.snd?.[id]===now&&CAT[id]?.[was]){S.snd[id]=was;if(S.amp&&S.amp[id]===a1)S.amp[id]=a0;ch=true}}
  else if(f==='lead2'){if(S.lead2===now){S.lead2=was;ch=true}}else if(f==='kit'){if(S.kit===now){S.kit=was;ch=true}}
  else if(f==='dsrc'){if(!S.dsrc?.[id]){S.dsrc={...S.dsrc,[id]:was};ch=true}}} /* a synth sound only comes back in the lists: a part gets a synth by hand, never by itself */
 swapKeep();if(ch)goneDraw()}
const goneDraw=()=>{clearTimeout(GFIX);GFIX=setTimeout(()=>{refreshAll();renderBand();lead2Fill();if(ac)preload();save()},0)};
function fixGone(){if(!anyGone()||!S.snd)return false;let ch=false;
 for(const id of BAND_IDS){const n=S.snd[id],c=CAT[id]?.[n];if(!c||!goneRec(id,n))continue;const a=standIn(id,n);if(!a)continue;ch=true;const k=CAT[id][a],a0=S.amp?.[id];S.snd[id]=a;
  if(S.amp)S.amp[id]=k.amp||(k.gl&&RL(id)==='gtr'&&(c.amp||'Direct')==='Direct'?'Clean combo':c.amp&&!k.gl?'Direct':S.amp[id]); /* an amp-captured guitar has no amp after it, a plain one needs one */
  SWAP.push([goneKey(id,n),'snd',id,n,a,a0,S.amp?.[id]]);if(S.bon?.[id]&&!S.bsyn?.[id])goneSay(goneKey(id,n),n,a,goneKey(id,a))}
 if(S.lead2&&S.lead2!=='none'&&goneRec('harp',S.lead2)){const n=S.lead2;S.lead2=still('harp',n);if(S.lead2!==n){SWAP.push([goneKey('harp',n),'lead2','',n,S.lead2]);ch=true}}
 if(goneKit(S.kit)){const a=kitIn(S.kit);if(a){goneSay('kit|'+S.kit,S.kit,a,'kit|'+a);SWAP.push(['kit|'+S.kit,'kit','',S.kit,a]);S.kit=a;ch=true}}
 for(const [t,n] of Object.entries(S.dsrc||{}))if(goneKit(n)){S.dsrc={...S.dsrc};delete S.dsrc[t];SWAP.push(['kit|'+n,'dsrc',t,n]);ch=true;goneSay('kit|'+n,n,S.kit,'kit|'+S.kit)} /* a drum borrowed from that kit: the kit's own drum */
 for(const [id,v] of Object.entries(S.bsyn||{}))if(isGone('syn|'+v)){goneSay('syn|'+v,window.__synName?.(v)||v.split(':').slice(2).join(':'),S.snd[id],goneKey(id,S.snd[id]));bsynOff([id]);ch=true}
 if(ch){swapKeep();goneDraw()}
 return ch}
/* what uses an instrument: x as in src/soundlist.js; st a saved state, doc the song saved with it */
function usesIn(st,doc,x){if(!st)return false;const parts=(doc?.song||doc)?.parts||[],rl=id=>id==='gtrb'?'gtr':id==='harpb'?'harp':XIDS.includes(id)?st.xr?.[id]||'gtr':id,home=(id,n)=>CAT[rl(id)]?.[n]?.from||rl(id);
 if(x.k==='kit')return (!st.dmute&&st.kit===x.n)||Object.values(st.dsrc||{}).includes(x.n);
 if(x.k==='syn')return Object.entries(st.bsyn||{}).some(([id,v])=>v===x.v&&!!st.bon?.[id]);
 if(x.k==='mine'){const M='Mine: '+x.n;return Object.entries(st.snd||{}).some(([id,n])=>n===M&&!!st.bon?.[id])||Object.values(st.dmine||{}).includes(x.n)||st.dloop===x.n||parts.some(p=>p.snd===M)}
 return x.k==='rec'&&(Object.entries(st.snd||{}).some(([id,n])=>n===x.n&&!!st.bon?.[id]&&!st.bsyn?.[id]&&home(id,n)===x.role)||(st.lead2===x.n&&x.role==='harp'&&!!st.bon?.harp)||parts.some(p=>p.snd===x.n&&p.slot!=='off'))}
/* the genres and sound presets that start with it */
function usedBy(x){const has=(on,sn,kit)=>(x.k==='kit'&&kit===x.n)||(x.k==='rec'&&Object.entries(sn||{}).some(([id,n])=>n===x.n&&goneKey(id,n)===`rec|${x.role}|${n}`&&(!on||on.includes(id))));
 const genres=Object.keys(PRESETS).filter(g=>{const G=GSND[FAM[g]||'pop']||{},K=Object.values(STYLEPACK).find(k=>k.on&&k.genre===g),rig=Object.fromEntries(Object.entries(RIGS[G.rig]||{}).map(([id,v])=>[id,v[0]])),sn={...rig,...(G.harp?{harp:G.harp}:{}),...G.snd};
  if(K)return has(K.on,{...sn,...K.snd},K.kit||GKIT[g]||G.kit);if(GKIT[g])return has(['harp'],{harp:'Highland bagpipe'},GKIT[g]);return has(G.on||['bass','gtr','ep','harp'],sn,G.kit)});
 return {genres,presets:Object.keys(SPRE).filter(n=>has(SPRE[n].on,SPRE[n].snd,SPRE[n].kit))}}
const SYN=id=>CAT[id][S.snd[id]]?.syn||Object.values(CAT[id])[0].syn;
const AMPS={
 'Direct':{c:0,g:1,o:1,lp:20000,hp:20,mf:800,mg:0,lo:0},
 'Clean combo':{c:1,g:1.6,o:.75,lp:6500,hp:70,mf:500,mg:-3,lo:2},
 'British crunch':{c:2,g:3.5,o:.55,lp:5500,hp:90,mf:900,mg:3,lo:0},
 'High gain':{c:3,g:12,o:.35,lp:4800,hp:120,mf:650,mg:-4,lo:2},
 'Fuzz':{c:4,g:20,o:.32,lp:3800,hp:100,mf:1000,mg:1,lo:0},
 'Jazz warm':{c:1,g:1.2,o:.85,lp:2600,hp:60,mf:300,mg:2,lo:3},
 'Bass tube':{c:1,g:2.2,o:.7,lp:3200,hp:35,mf:700,mg:-2,lo:4},
 'Bass fuzz':{c:4,g:8,o:.4,lp:3000,hp:35,mf:900,mg:2,lo:3},
 'Bullet mic':{c:2,g:4,o:.5,lp:3000,hp:280,mf:1300,mg:7,lo:-4},
 /* classic amps ("-style": modelled on their EQ voicing and gain, not their circuits); output set so each plays about as loud as the clean or crunch amps above. mq/lq: mid and top resonance */
 'British plexi stack (Marshall-style)':{c:2,g:5,o:0.389,lp:6000,hp:90,mf:750,mg:4,lo:-1,lq:1.2},
 'British 800 lead stack (Marshall-style)':{c:3,g:9,o:0.16,lp:5200,hp:110,mf:800,mg:5,lo:0,lq:1.3},
 'Twin Reverb clean (Fender-style)':{c:1,g:1.3,o:1.135,lp:7500,hp:60,mf:450,mg:-5,lo:3,mq:0.7},
 'Tweed Deluxe (Fender-style)':{c:2,g:3,o:0.562,lp:4500,hp:80,mf:1000,mg:3,lo:1},
 'Bassman 4x10 (Fender-style)':{c:2,g:2.5,o:0.617,lp:5000,hp:60,mf:600,mg:1,lo:3},
 'Sound City stack (Sound City-style)':{c:2,g:6,o:0.347,lp:5800,hp:100,mf:1200,mg:5,lo:-1,lq:1.2},
 'AC30 chime (Vox-style)':{c:2,g:3,o:0.646,lp:7000,hp:90,mf:2200,mg:4,lo:-2,mq:0.8},
 'Rockerverb (Orange-style)':{c:3,g:7,o:0.146,lp:5000,hp:80,mf:500,mg:3,lo:3},
 'Rectifier (Mesa-style)':{c:3,g:14,o:0.155,lp:5000,hp:120,mf:750,mg:-6,lo:4,lq:1.4},
 'DR103 (Hiwatt-style)':{c:1,g:2,o:0.708,lp:7000,hp:70,mf:1000,mg:2,lo:1},
 'Jazz Chorus (Roland-style)':{c:1,g:1,o:1.496,lp:9000,hp:60,mf:500,mg:-2,lo:1},
 'Katana clean (Boss-style)':{c:1,g:1.5,o:0.966,lp:7500,hp:70,mf:700,mg:-1,lo:1},
 'Katana crunch (Boss-style)':{c:2,g:4,o:0.452,lp:6000,hp:90,mf:900,mg:2,lo:1},
 'Katana lead (Boss-style)':{c:3,g:10,o:0.158,lp:5500,hp:110,mf:850,mg:3,lo:1,lq:1.2},
 'SVT bass stack (Ampeg-style)':{c:1,g:2.5,o:0.501,lp:3500,hp:35,mf:500,mg:3,lo:4},
 'B-15 flip-top bass (Ampeg-style)':{c:1,g:1.6,o:0.724,lp:2800,hp:40,mf:300,mg:2,lo:5}};
Object.assign(AMPS,AMPS2);
const RIGS={
 // every preset leans on the best recordings (sampled pianos, the upright bass, VCSL horns, Mellotron tapes) with clean amps
 'Studio clean':{bass:['Finger bass (round, soft touch)','Direct'],gtr:['Recorded solid-body clean','Fender Twin Reverb'],ep:['Grand piano','Direct'],harp:['Harmonica','Direct'],vox:['Choir (8 voices)','Direct']},
 'Chicago blues':{bass:['Blues bass (warm, fingers)','Bass amp, tubes and 8x10 cabinet'],gtr:['Recorded hollow-body','Fender Twin Reverb'],ep:['Upright piano','Direct'],harp:['Harmonica','Direct'],vox:['Male voices','Direct']},
 'Rock band':{bass:['Finger bass (round, soft touch)','Direct'],gtr:['Recorded solid-body crunch','Marshall crunch (JCM2000)'],ep:['Grand piano','Direct'],harp:['Harmonica','Direct'],vox:['Choir aahs','Direct']},
 'Jazz trio':{bass:['Upright','Direct'],gtr:['Recorded hollow-body','Jazz warm'],ep:['Grand piano','Direct'],harp:['Tenor sax','Direct'],vox:['Voice oohs','Direct']},
 'Funk':{bass:['Slap','Bass amp, tubes and 8x10 cabinet'],gtr:['Muted','Fender Twin Reverb'],ep:['Clavinet','Direct'],harp:['Trumpet','Direct'],vox:['Female voices','Direct']},
 'Soul and lo-fi':{bass:['Blues bass (warm, fingers)','Bass amp, tubes and 8x10 cabinet'],gtr:['Recorded hollow-body','Jazz warm'],ep:['Wurlitzer','Direct'],harp:['Tenor sax','Direct'],vox:['Female voices','Direct']},
 'Acoustic':{bass:['Upright','Direct'],gtr:['Acoustic steel','Direct'],ep:['Upright piano','Direct'],harp:['Harmonica','Direct'],vox:['Choir (8 voices)','Direct']},
 'Seventies':{bass:['Fretless','Bass tube'],gtr:['Clean electric','Fender Twin Reverb'],ep:['CP80','Direct'],harp:['Mellotron flute','Direct'],vox:['Choir (8 voices)','Direct']},
 'Mellotron':{bass:['Upright','Direct'],gtr:['Mellotron guitar','Direct'],ep:['Mellotron strings','Direct'],harp:['Mellotron flute','Direct'],vox:['Choir (8 voices)','Direct']},
 'Garage':{bass:['Finger bass (round, soft touch)','Direct'],gtr:['Recorded solid-body crunch','Marshall crunch (JCM2000)'],ep:['Mellotron organ','Clean combo'],harp:['Harmonica','Direct'],vox:['Male voices','Direct']},
 'Punk':{bass:['Jazz bass gritty','Direct'],gtr:['Recorded solid-body distortion','Marshall lead (JVM)'],ep:['Rock organ','Clean combo'],harp:['Harmonica','Direct'],vox:['Male voices','Direct']},
 'Post-punk':{bass:['Jazz bass punchy','Bass amp, tubes and 8x10 cabinet'],gtr:['Recorded solid-body single-coil','Fender Twin Reverb'],ep:['Mellotron strings','Direct'],harp:['Mellotron flute','Direct'],vox:['Male voices','Direct']},
 'Heavy':{bass:['Jazz bass punchy','Bass tube'],gtr:['Recorded solid-body distortion','Marshall lead (JVM)'],ep:['Mellotron organ','Clean combo'],harp:['Harmonica','Direct'],vox:['Choir aahs','Direct']}};
const RIG_FX={bass:{drive:40,tone:50,rev:5},gtr:{drive:40,tone:50,rev:15},ep:{drive:40,tone:50,rev:18},harp:{drive:40,tone:50,rev:18},vox:{drive:40,tone:50,rev:30}};
const SHAPE=[x=>x,x=>Math.tanh(x),x=>x>0?Math.tanh(x):Math.tanh(1.5*x)/1.3,x=>Math.tanh(3*x)*.9+.1*Math.max(-1,Math.min(1,x)),x=>Math.sign(x)*(1-Math.exp(-4*Math.abs(x)))];
let bandBus=null,conv=null,GLUE=null,GLUEM=null,AIR=null;const bGain={},AC={},WIDE={};
function makeIR(){const sr=ac.sampleRate,len=Math.floor(sr*2.4),b=ac.createBuffer(2,len,sr),pre=Math.floor(sr*.018); // soft hall: darker as it decays
 for(let c=0;c<2;c++){const y=b.getChannelData(c);let lp=0;for(let i=pre;i<len;i++){const tt=(i-pre)/sr,a=Math.min(.95,.25+tt*.5);lp=lp*a+(Math.random()*2-1)*(1-a);
  y[i]=lp*Math.exp(-2.6*tt)*(tt<.03?tt/.03:1)*2.2}}return b}
function analogLead(){ // every lead goes through a gentle analog path: tube warmth (even harmonics), soft top, tape wow and flutter
 const ws=ac.createWaveShaper(),c=new Float32Array(2048),k=1.6,o=.12;for(let i=0;i<2048;i++){const x=i/1023.5-1;c[i]=(Math.tanh(k*(x+o))-Math.tanh(k*o))/(Math.tanh(k*(1+o))-Math.tanh(k*o))}ws.curve=c;ws.oversample='4x';
 const pre=ac.createGain();pre.gain.value=.62;const hp=filt('highpass',30,.7),ls=filt('lowshelf',220,.7);ls.gain.value=1.5;const hs=filt('highshelf',7000,.7);hs.gain.value=-3.5;
 const dl=ac.createDelay(.05);dl.delayTime.value=.008;[[.55,.00022],[6.5,.00004]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=d;o.connect(g);g.connect(dl.delayTime);o.start()});
 chain(ws,pre,hp,ls,hs,dl);return [ws,dl]}
const REVW=`class R extends AudioWorkletProcessor{static get parameterDescriptors(){return [{name:'len',defaultValue:.5,minValue:.05,maxValue:2}]}
constructor(){super();this.N=Math.floor(sampleRate*4.5);this.b=[new Float32Array(this.N),new Float32Array(this.N)];this.w=0;this.pos=0;this.L=0;this.st=0}
process(ins,outs,p){const i=ins[0]||[],o=outs[0],F=Math.floor(sampleRate*.012);if(!o||!o.length)return true;if(!i.length){if((this.z=(this.z||0)+128)>this.N)return true}else this.z=0; /* unplugged and flushed: rest */
for(let n=0;n<o[0].length;n++){for(let c=0;c<2;c++)this.b[c][this.w]=(i[c]||i[0]||[])[n]||0;
if(this.pos>=this.L){this.L=Math.max(512,Math.min(this.N/2-1,Math.floor(p.len[0]*sampleRate)));this.pos=0;this.st=this.w}
const r=(this.st-1-this.pos+this.N*2)%this.N,f=Math.min(1,this.pos/F,(this.L-this.pos)/F);for(let c=0;c<o.length;c++)o[c][n]=this.b[Math.min(c,1)][r]*f;
this.pos++;this.w=(this.w+1)%this.N}return true}}registerProcessor('revdel',R);`;
let REVP=null;const revReady=()=>REVP||(REVP=ac.audioWorklet?ac.audioWorklet.addModule(URL.createObjectURL(new Blob([REVW],{type:'application/javascript'}))):Promise.reject()); /* backwards: each beat you play comes back reversed one beat later */
const FXS={}; /* the effect chain per part: lead, bass, rhythm guitar, voices (and your own voice) */
const fxId=id=>id==='yv'?'vox':id.replace(/:c$/,''); /* 'gtr:c' = the guitar slot's chain for your own instruments, which play past the amp (cleanFx below) */
const fxSet=id=>{id=fxId(id);return id==='harp'?S.lfx:(S.sfx||{})[id]};
function leadFx(id='harp'){const inp=ac.createGain(),comp=ac.createDynamicsCompressor(),mk=ac.createGain(),pre=ac.createGain(),ws=ac.createWaveShaper(),post=ac.createGain(),tone=filt('lowpass',20000,.7),dry=ac.createGain(),out=ac.createGain();
 ws.oversample='4x';const body0=ac.createGain() /* parts without a body EQ (it was three filters at 0 dB) */,body=filt('lowshelf',280,.7),warm=filt('peaking',160,.9),air=filt('peaking',3200,1);body.gain.value=RL(id)==='harp'?4:0;warm.gain.value=RL(id)==='harp'?2:0;air.gain.value=RL(id)==='harp'?-1.5:0; // body: recorded solo instruments are close-miked and thin, so the lead gets low-mid weight
 const dhp=filt('highpass',20,.7),pg=ac.createGain();const lead=RL(id)==='harp';chain(inp,pg,...(lead?[body,warm,air]:[body0]));const cs=compSlot(lead?air:body0,comp,mk);chain(mk,pre,dhp,ws,post,tone,dry,out); /* dhp: tightens the lows going into a drive, like a real pedal */ /* pg: the pedalboard goes in here, between the input and the body EQ */
 const fl=ac.createDelay(.03),flW=ac.createGain(),flF=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();fl.delayTime.value=.003;lfo.frequency.value=.25;lg.gain.value=.0022;lfo.connect(lg);lg.connect(fl.delayTime);lfo.start();
 chain(fl,flW,out);fl.connect(flF);flF.connect(fl);
 const ec=ac.createDelay(3),ecF=ac.createGain(),ecW=ac.createGain(),ecLP=filt('lowpass',3500,.7),ecHP=filt('highpass',160,.7);chain(ec,ecLP,ecHP,ecW,out);ecHP.connect(ecF);ecF.connect(ec); /* each repeat a little darker and thinner, like a tape echo, so repeats never get muddy */
 const lp=ac.createDelay(8),lpF=ac.createGain(),lpW=ac.createGain();chain(lp,lpW,out);lp.connect(lpF);lpF.connect(lp);
 const cn1=ac.createDelay(8),cn2=ac.createDelay(8),cnF=ac.createGain(),cnW=ac.createGain(),cnL=filt('lowpass',4500,.7),p1=ac.createStereoPanner(),p2=ac.createStereoPanner();p1.pan.value=-.6;p2.pan.value=.6;cnF.gain.value=0;
 chain(cnL,cn1,p1,cnW);chain(cnL,cn2,p2,cnW);cnW.connect(out);cn2.connect(cnF);cnF.connect(cn1); /* canon delay: two long echoes, left and right, so a line you play comes back over itself as harmony */
 const chW=ac.createGain(),chD=[];chW.gain.value=0;[[-.7,.8,.0035,.019],[.7,1.1,.003,.024]].forEach(([pn,fq,dp,base])=>{const d=ac.createDelay(.06),o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner();d.delayTime.value=base;o.frequency.value=fq;g.gain.value=dp;o.connect(g);g.connect(d.delayTime);o.start();p.pan.value=pn;chain(d,p,chW);chD.push(d)});chW.connect(out); /* chorus: two slowly drifting copies, left and right */
 const rvIn=ac.createGain(),rvW=ac.createGain();rvW.gain.value=0;tone.connect(rvIn);rvW.connect(out);const X={pg,body:lead?body:body0,o:out,cs,dhp,comp,mk,pre,ws,post,tone,fl,flW,flF,ec,ecF,ecW,lp,lpF,lpW,cn1,cn2,cnF,cnW,rvW,chW,chD,cnL,rvIn,rv:null};
 X.mkRv=()=>{X.mkRv=null;revReady().then(()=>{try{X.rv=new AudioWorkletNode(ac,'revdel',{outputChannelCount:[2]});applyLfx()}catch(e){}}).catch(()=>{})}; /* the reverse effect is only built the first time it is used: a worklet runs all the time once it exists */
 FXS[id]=X;applyLfx();return {inp,out}}
const LFX_DEF={comp:0,od:0,dist:0,fuzz:0,flang:0,echo:0,loop:0,octd:0,octu:0,canon:0,rvs:0,chor:0};
function applyLfx(){Object.entries(FXS).forEach(([id,X])=>{applyFx(X,{...LFX_DEF,...fxSet(id)});pedApply(X,id)});cleanAll()}
/* Your own instruments and loops play past the amp, as recorded. They used to miss the effects and pedals too, so nothing on the board was heard on them.
   Their own chain is built the first time an effect or pedal is on, and unplugged again when all are off: then they sound exactly as recorded. */
function cleanFx(id){const n=AC[id];if(!n?.clean||id==='vox')return;const on=own(id)&&(pedList(id).length>0||Object.values(fxSet(id)||{}).some(v=>+v>0));if(on===!!n.cfOn)return;n.cfOn=on;
 if(on&&!n.cf)n.cf=leadFx(id+':c');const g=n.clean.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.004);clearTimeout(n.cfT);
 n.cfT=setTimeout(()=>{try{n.clean.disconnect()}catch(e){}try{n.cf?.out.disconnect(n.co)}catch(e){}if(n.cfOn){n.clean.connect(n.cf.inp);n.cf.out.connect(n.co)}else n.clean.connect(n.co);g.setTargetAtTime(.9,ac.currentTime,.006)},25)}
function cleanAll(){for(const id in AC)cleanFx(id)}
/* Pedalboard (src/pedals.js): each part's own row of MXR-style pedals sits between the part's input and its effects and amp.
 Only pedals that are on are wired in; the rest are cut out completely (true bypass), so they cost the audio thread nothing. */
function pedList(id){return ((S.ped||{})[fxId(id)]||[]).filter(p=>p.on&&PEDALS[p.k])}
function pedApply(X,id){if(!ac)return;const B=X.pb||(X.pb={nodes:{},sig:'',t:0}),L=pedList(id),sig=L.map(p=>p.u).join(',');
 for(const p of L){const n=B.nodes[p.u]||(B.nodes[p.u]=makePedal(ac,p.k)),js=JSON.stringify(p.v);if(n._v!==js){n._v=js;try{n.set({...p.v})}catch(e){}}}
 if(sig===B.sig)return;B.sig=sig;const keep=new Set(L.map(p=>p.u));clearTimeout(B.t);if(L.length)pedMatch(X,id,true);const t=ac.currentTime;X.pg.gain.cancelScheduledValues(t);X.pg.gain.setTargetAtTime(0,t,.004); /* a quick dip so re-patching never clicks */
 B.t=setTimeout(()=>{if(B.sig!==sig)return;try{X.pg.disconnect()}catch(e){}for(const [u,n] of Object.entries(B.nodes)){try{n.o.disconnect()}catch(e){}if(!keep.has(u)){try{n.i.disconnect()}catch(e){}delete B.nodes[u]}}
  try{B.co?.disconnect()}catch(e){}let a=X.pg;if(L.length){X.pg.connect(B.an);X.pg.connect(B.ci);a=B.ci}for(const p of L){a.connect(B.nodes[p.u].i);a=B.nodes[p.u].o}if(L.length){a.connect(B.co);a=B.co}a.connect(X.body);X.pg.gain.setTargetAtTime(1,ac.currentTime,.006)},25)}
/* Level matching (Dary, Dec 23: "känns inte som att pedalerna fungerar", Bass D.I.): the drive, fuzz and compressor pedals are made for a signal around -16 dB,
 but the Rock bass comes in at -7 dB and the piano at -33, so a drive did almost nothing or a compressor dropped the part by 9 dB. The board now listens to the
 part (only while a pedal is on), lifts or lowers it to the level the pedals expect and gives the same amount back after the last pedal. It follows the
 instrument, not the playing: slow, and never during pauses. Each sound's level is remembered, so the first note is right too. */
const PLREF=-16,PLSEED={bass:-8,gtr:-15,ep:-29,harp:-16,vox:-20},PLIVE=!/p16render=/.test(location.search),PLV=(()=>{try{return JSON.parse(localStorage.getItem('p16pedlvl')||'{}')||{}}catch(e){return {}}})();let PLT=0;
const pedLvKey=id=>{const b=fxId(id);return id+'|'+(SB(b)||S.snd[b]||'')};
function pedMatch(X,id,seed){const B=X.pb;if(!B.ci){B.ci=ac.createGain();B.co=ac.createGain();B.an=ac.createAnalyser();B.an.fftSize=8192;B.x=new Float32Array(8192)}
 const k=pedLvKey(id);if(seed||B.lk!==k){if(B.lk!==k)B.lv=PLV[k]??PLSEED[RL(fxId(id))]??PLREF;B.lk=k}
 else{B.an.getFloatTimeDomainData(B.x);let e=0;for(const v of B.x)e+=v*v;const l=10*Math.log10(e/B.x.length+1e-10);if(l<B.lv-16&&!(l>-60&&(B.low=(B.low||0)+1)>12))return;if(l>=B.lv-16)B.low=0;B.lv+=(l-B.lv)*(l>B.lv?.4:B.low?.4:.03);
  if(Math.abs(B.lv-(PLV[k]??99))>1){PLV[k]=Math.round(B.lv*10)/10;clearTimeout(PLT);PLT=setTimeout(()=>{try{const ks=Object.keys(PLV);ks.slice(0,Math.max(0,ks.length-300)).forEach(x=>delete PLV[x]);localStorage.setItem('p16pedlvl',JSON.stringify(PLV))}catch(e){}},1000)}}
 const g=Math.max(-15,Math.min(24,PLREF-B.lv));if(B.g!=null&&Math.abs(g-B.g)<1)return;const t=ac.currentTime,first=B.g==null;B.g=g;[[B.ci,g],[B.co,-g]].forEach(([n,d])=>{const v=10**(d/20);n.gain.cancelScheduledValues(t);if(first)n.gain.value=v;else n.gain.setTargetAtTime(v,t,.12)})}
if(PLIVE)setInterval(()=>{if(ac?.state==='running')for(const id in FXS)if(FXS[id].pb?.sig)pedMatch(FXS[id],id)},150);
/* pedal preview: while the music is stopped, the part plays its first bar over and over through its pedals, so you hear the pedal as you turn its knobs */
let PV=null;function pedPreview(id,on){if(PV){clearTimeout(PV.t);PV=null}if(!on)return false;const P={id,n:0};PV=P;
 const run=()=>{if(PV!==P)return;if(++P.n>40){PV=null;window.__pedDraw?.();return}if(!playing&&!window.__songPlaying?.())audition(id,1);P.t=setTimeout(run,Math.max(1200,60/S.bpm*4000))};run();return true}
const pedBoard=id=>FXS[AC[id]?.cfOn&&ownClean(id)?id+':c':id==='vox'&&own('vox')&&!SB('vox')?'yv':id]?.pb;
function pedSplit(id,t,v,note){const L=pedList(id),B=L.length?pedBoard(id):null;let dry=1,k=0;const cp=[];for(const p of L){B?.nodes[p.u]?.trig?.(t,v);const N=PEDALS[p.k].note;if(!N||!note)continue;const r=N(p.v);dry*=r.dry;r.cp.forEach(([d,l])=>{k++;if(l>.02)cp.push([d,l,20+k])})}return {dry,cp}} /* vo 20+: every added octave is a player of its own, so a bass or a horn (one note at a time) does not cut its own octave off */
function pedNote(id,e,t,sd){if(!pedList(id).length)return e;const {dry,cp}=pedSplit(id,t,e.v,e.n?.length);
 cp.forEach(([d,l,vo])=>playEv(id,{...e,pd:1,o8:1,l2:1,harm:1,vo,n:e.n.map(m=>m+d),v:e.v*l,v0:e.v,lv:l},t,sd));
 return {...e,pd:1,...(dry<1?{v:e.v*dry,v0:e.v,lv:dry}:{}),...(dry<=.02?{n:[]}:{})}} /* envelope filters open on every note; octave pedals add the same notes lower, played by the real instrument */
const SM=(pr,v)=>{const t=ac.currentTime;pr.cancelScheduledValues(t);pr.setTargetAtTime(v,t,.025)}; /* every change glides over ~25 ms: no clicks or zipper noise while you move a slider */
const DCURVE={};function driveCurve(kind,amt){const key=kind+Math.round(amt*100);if(DCURVE[key])return DCURVE[key];const k=kind==='od'?1.5+amt*5:kind==='dist'?4+amt*20:10+amt*40,c=new Float32Array(2048);
 for(let i=0;i<2048;i++){const x=i/1023.5-1;c[i]=kind==='fuzz'?Math.sign(x)*(1-Math.exp(-k*Math.abs(x)))/(1-Math.exp(-k)):kind==='od'?Math.tanh(k*(x+.08))/Math.tanh(k*1.08)-Math.tanh(k*.08)/Math.tanh(k*1.08):Math.tanh(k*x)/Math.tanh(k)}
 let ei=0,eo=0;for(let n=0;n<512;n++){const x=.22*Math.sin(2*Math.PI*n/512),j=Math.max(0,Math.min(2047,Math.round((x+1)*1023.5)));ei+=x*x;eo+=c[j]*c[j]}
 return DCURVE[key]={c,lev:Math.min(1,Math.sqrt(ei/eo)*1.15)}} /* level-matched: turning on a drive changes the sound, not the volume */
function applyFx(X,f){const beat=60/S.bpm;
 X.cs.set(f.comp>0);X.comp.threshold.value=f.comp?-8-f.comp*.32:0;X.comp.ratio.value=f.comp?1.5+f.comp*.08:1;X.comp.attack.value=.008;X.comp.release.value=.15;SM(X.mk.gain,f.comp?1+f.comp*.012:1);
 const kind=f.fuzz?'fuzz':f.dist?'dist':f.od?'od':null,amt=kind?f[kind]/100:0;
 if(kind){const D=driveCurve(kind,amt);X.ws.curve=D.c;X.pre.gain.value=1;SM(X.post.gain,D.lev);SM(X.tone.frequency,kind==='fuzz'?3800:kind==='dist'?4500:6000);SM(X.dhp.frequency,kind==='fuzz'?60:kind==='dist'?110:90)}
 else{X.ws.curve=null;SM(X.post.gain,1);SM(X.tone.frequency,20000);SM(X.dhp.frequency,20)}
 SM(X.flW.gain,f.flang/100*.8);SM(X.flF.gain,f.flang?.3+f.flang*.003:0);
 SM(X.ec.delayTime,beat*.75);SM(X.ecF.gain,f.echo?.25+f.echo*.004:0);SM(X.ecW.gain,f.echo/100*.7); // dotted-eighth echo in time with the tempo
 SM(X.lp.delayTime,Math.min(7.9,beat*4));SM(X.lpF.gain,f.loop?.6+f.loop*.0035:0);SM(X.lpW.gain,f.loop/100*.8);
 if(X.cn1){SM(X.cn1.delayTime,Math.min(7.9,beat*2));SM(X.cn2.delayTime,Math.min(7.9,beat*4));SM(X.cnF.gain,f.canon?.18:0);SM(X.cnW.gain,(f.canon||0)/100*.75);SM(X.rvW.gain,(f.rvs||0)/100*.85);SM(X.chW.gain,(f.chor||0)/100*.6);X.rv?.parameters.get('len').setValueAtTime(Math.min(2,beat),ac.currentTime)}
 fxPlug(X,f)}
/* Power saving: an effect that is off is unplugged from the part. Its input goes once the wet level has faded to 0 (so nothing is heard missing), its output once its delay line has run empty.
 Chrome keeps computing a feedback loop (echo, loop, canon, flanger) and everything after it forever, even when silent, so this is what lets the audio thread rest. */
function bplug(X,k,on,ins,o,flush){const B=X.B||(X.B={}),st=B[k]||(B[k]={on:null,t:0});if(on===st.on)return;const first=st.on===null;st.on=on;clearTimeout(st.t);
 if(on){plug(o[0],o[1],1);ins.forEach(([a,b])=>plug(a,b,1))}else{const cut=()=>ins.forEach(([a,b])=>plug(a,b,0));if(first){cut();plug(o[0],o[1],0)}else st.t=setTimeout(()=>{if(st.on)return;cut();st.t=setTimeout(()=>{if(!st.on)plug(o[0],o[1],0)},flush*1000)},250)}}
function fxPlug(X,f){const t=X.tone;bplug(X,'fl',f.flang>0,[[t,X.fl]],[X.flW,X.o],1);bplug(X,'ec',f.echo>0,[[t,X.ec]],[X.ecW,X.o],4);bplug(X,'lp',f.loop>0,[[t,X.lp]],[X.lpW,X.o],9);
 bplug(X,'cn',f.canon>0,[[t,X.cnL]],[X.cnW,X.o],9);bplug(X,'ch',f.chor>0,X.chD.map(d=>[t,d]),[X.chW,X.o],1);if(f.rvs>0&&X.mkRv)X.mkRv();if(X.rv)bplug(X,'rv',f.rvs>0,[[X.rvIn,X.rv]],[X.rv,X.rvW],5)}
function buildBand(){bandBus=ac.createGain();bandBus.gain.value=.5;bandBus.connect(out);
 BAND.filter(XON).forEach(buildSlot);applyImg()}
/* The amp's filters in their order. A filter at 0 dB changes nothing at all, so it is left out of the chain and costs nothing: a part on Direct ran ten of them for no reason.
   on = the names with a gain that is not 0. Only for a part that is faded out or stopped (applyAmp): wires moved under a ringing note can miss a moment and click */
const AMPCH=['pre','prem',...CAPCH,'sh','hp','mid','lo','tone','pres','lp','cb1','cb2','cb3','cb4','cb5','mcl','mch','post'],AMPFIX=new Set(['pre','sh','hp','lp','cb4','post']);
function ampWire(n,on){const want=AMPCH.filter(k=>(AMPFIX.has(k)&&!(k==='sh'&&n.cap))||on.includes(k)),sig=want.join()+(n.cap?.sig||'');if(!n.kin&&n.wired&&sig===n.wsig)return;n.wsig=sig;
 if(n.kin){n.kin.forEach(g=>g.disconnect());n.kin=null;['mid','lo','pres'].forEach(k=>n[k].disconnect());n.wired.slice(0,-1).forEach(k=>n[k]?.disconnect())}else n.wired?.slice(0,-1).forEach(k=>n[k]?.disconnect());
 for(let i=0;i<want.length-1;i++)n[want[i]].connect(n[want[i+1]]);n.wired=want}
/* the first turn of a knob whose filters are left out, maybe under a ringing note: they come in beside the last wire of the chain, faded up while the straight signal
   is cancelled by the same amount, so no wire is taken away and nothing clicks. The next amp change puts them in their usual place */
function ampKnobIn(n){const add=['mid','lo','pres'].filter(k=>!n.wired.includes(k));if(n.kin||!add.length)return;const from=n[n.wired.at(-2)],t=ac.currentTime+.03,dry=ac.createGain(),wet=ac.createGain();
 for(const [g,v] of [[dry,-1],[wet,1]]){g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01)}
 chain(from,dry,n.post);chain(from,...add.map(k=>n[k]),wet,n.post);n.kin=[dry,wet]}
/* S.acab[id] = {m: the amp it was picked for, c: cabinet, mic}. A genre, preset or song that brings another amp brings that amp's own cabinet too */
const acab=id=>{const x=(S.acab||{})[id];return x&&x.m===(S.amp[id]||'Direct')?x:{}};
const cabOf=id=>acab(id).c||AMPS[S.amp[id]]?.cabk||''; /* '' = the amp's own voicing, as it always was */
function acabSet(id,k,v){const m=S.amp[id]||'Direct',x={m,c:acab(id).c||'',mic:acab(id).mic||'',[k]:v};S.acab={...S.acab};if(x.c||x.mic)S.acab[id]=x;else delete S.acab[id];applyAmp(id)}
const acabKeep=(id,to)=>{const x=(S.acab||{})[id];if(x&&x.m===(S.amp[id]||'Direct'))S.acab={...S.acab,[id]:{...x,m:to}}}; /* you try another amp: the cabinet and mic you picked stay on */
/* what comes after the amp: the mic a metre away hears the floor and walls, and a rotary speaker turns the sound around. Only wired in while used */
function ampTail(id,n){const far=!!CMICS[acab(id).mic]?.far,rot=cabOf(id)==='rotary',sig=(far?'f':'')+(rot?'r':''),to=MX[id]?.in;if(!to)return;
 if(rot){const p=S.rot&&S.rot!=='preset'?S.rot:AMPS[S.amp[id]]?.rot||'slow',r=rotary(id+':amp',p,to);r.drv.curve=null}
 if(sig===(n.tail||''))return;if(far&&!n.far){const i=ac.createGain(),o=ac.createGain();i.connect(o);for(const [d,g,p] of [[.0031,.3,-.4],[.0074,.24,.5],[.0127,.18,-.7],[.0191,.12,.8]]){const x=ac.createDelay(.05),y=ac.createGain(),z=ac.createStereoPanner();x.delayTime.value=d;y.gain.value=g;z.pan.value=p;chain(i,x,y,z,o)}n.far={i,o}}
 n.post.disconnect();n.far?.o.disconnect();n.tail=sig;let a=n.post;if(far){a.connect(n.far.i);a=n.far.o}a.connect(rot?ROT[id+':amp'].inp:to)}
function buildSlot(b){if(AC[b.id])return;{const n={in:ac.createGain(),sh:ac.createWaveShaper(),hp:filt('highpass',20,.7),mid:filt('peaking',800,1),lo:filt('lowshelf',120),mcl:filt('lowshelf',220,.7),mch:filt('highshelf',2600,.7),tone:filt('highshelf',3000),pres:filt('highshelf',4500,.7),lp:filt('lowpass',20000,.8),post:ac.createGain(),send:ac.createGain(),pre:filt('highpass',20,.7),prem:filt('peaking',720,.9),cb1:filt('peaking',110,1),cb2:filt('peaking',420,1.1),cb3:filt('peaking',2400,1.4),cb4:filt('lowpass',20000,.6),cb5:filt('peaking',7000,2)};
  n.sh.oversample='2x';if(['harp','bass','gtr','vox','ep','gtrb','harpb'].includes(b.id)||b.x){const f=leadFx(b.id);chain(n.in,f.inp);chain(f.out,n.pre)}else chain(n.in,n.pre);ampWire(n,[]); /* pre: what a real amp's input stage does before the tubes clip (less low end into the drive, a mid push), so the distortion stays tight instead of farting out */ // lead effects: all off by default, so the lead stays clean
 /* cb: the speaker cabinet (closed-back 12" speakers: low thump, scooped boxiness, a presence bump and a steep roll-off above ~5 kHz that removes the fizz of raw clipping) */bGain[b.id]=ac.createGain();const mx=mxChain(b.id);n.post.connect(mx.in);mx.out.connect(bGain[b.id]);if(b.id==='gtr'||b.id==='ep'){bGain[b.id].disconnect();const W={dir:ac.createStereoPanner(),dl:ac.createDelay(.06),dg:ac.createGain(),hs:filt('highshelf',3500),dp:ac.createStereoPanner(),o:ac.createOscillator(),og:ac.createGain()};W.dl.delayTime.value=b.id==='gtr'?.017:.023;W.o.frequency.value=.37;W.og.gain.value=.0011;W.o.connect(W.og);W.og.connect(W.dl.delayTime);W.o.start();W.hs.gain.value=-2;
  chain(bGain[b.id],W.dir,bandBus);chain(bGain[b.id],W.dl,W.hs,W.dg,W.dp,bandBus);WIDE[b.id]=W} /* double-tracked: a second, slightly later and drifting take on the other side, like two recorded passes */
 if(b.id==='bass'){bGain.bass.disconnect();const bf=filt('lowshelf',75,.7);chain(bGain.bass,bf,bandBus);WIDE.bass={bf}} /* bass: a bit more weight at the bottom, kept in the middle */
 n.clean=ac.createGain();n.clean.gain.value=.9;n.co=ac.createGain();n.clean.connect(n.co);n.co.connect(MX[b.id].in);n.cs=ac.createGain();n.cs.gain.value=.18;n.co.connect(n.cs);n.cs.connect(OREV); /* your own instruments can bypass the amp: they sound as recorded */
 bGain[b.id].connect(bandBus);MX[b.id].out.connect(n.send);n.send.connect(OREV);AC[b.id]=n;applyAmp(b.id);if(b.x&&typeof mxApply==='function')try{mxApply()}catch(e){}}}
/* Loudness (Dary 20 Dec: "tuff och rytmisk"): Loud = 4 dB more into the limiter, Very loud = 7 dB. Normal = as before. First only the hard genres picked Loud. Since 31 Dec
   ("allmänt för lågt ljud") every genre does: the soft ones peaked at -7 to -9 dBFS, so 4 dB fits below the limiter without squeezing anything */
const IMG={natural:{w:{gtr:0,ep:0},d:0,bf:0,thr:0,ratio:1,mk:1,air:0,mud:0,pres:0},fat:{w:{gtr:.7,ep:0},d:.75,bf:2.5,thr:-16,ratio:2,mk:.78,air:2.5,mud:-3,pres:2.5},huge:{w:{gtr:.9,ep:0},d:.9,bf:4,thr:-20,ratio:3,mk:.7,air:3.5,mud:-3.5,pres:3}};
function applyImg(){if(!ac)return;const I=IMG[S.img||'fat']||IMG.fat,t=ac.currentTime,G=(p,v)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,.05)};
 ['gtr','ep'].forEach(id=>{const W=WIDE[id];if(!W)return;G(W.dir.pan,-I.w[id]);G(W.dp.pan,I.w[id]);G(W.dg.gain,I.w[id]?I.d:0)}) /* keys are never doubled: a drifting second copy of a piano is a chorus, and it sounds like a synth */;if(WIDE.bass)G(WIDE.bass.bf.gain,I.bf);
 if(AIR)G(AIR.gain,I.air||0);if(MUD){G(MUD.gain,I.mud||0);G(PRES.gain,I.pres||0)}if(PG)G(PG.gain,10**(((+S.pg||0)+(+S.loud||0))/20)); /* a sound preset's own make-up level, so every preset plays about as loud */ /* mix-bus EQ: a little less boxy low-mid, a little more presence, like a mastered record */if(GLUE){GLUE.threshold.value=I.thr;GLUE.ratio.value=I.ratio;G(GLUEM.gain,I.mk)}} /* sound image: Natural (as before), Fat (double-tracked guitars and keys, weighty bass, glued mix) or Huge */
function applyAmp(id){setTimeout(()=>window.__ampPaint?.(),0);if(!ac||!AC[id])return;const n=AC[id];if(playing&&!applyAmp._in&&n.post){const g=n.post.gain,t=ac.currentTime,D=AHEAD.extra()?Math.max(0,nextT-t-.05):0;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);if(D)g.setValueAtTime(g.value,t+D);g.linearRampToValueAtTime(0,t+D+.025);clearTimeout(n._sw);n._sw=setTimeout(()=>{applyAmp._in=1;try{applyAmp(id)}finally{applyAmp._in=0}const o=ampPost(id),t2=ac.currentTime;g.cancelScheduledValues(t2);g.setValueAtTime(0,t2);g.linearRampToValueAtTime(o,t2+.06)},40+D*1000);return} /* while the music plays, the part fades out for a moment while its amp, curve and filters change, then back in: a new instrument or amp no longer crackles (Dary, Dec 21: "så fort jag byter instrument i mixern sprakar det") */
 const a=AMPS[S.amp[id]]||AMPS.Direct,fx=S.fx[id];
 const g=a.c?a.g*2**((fx.drive-50)/16):1,sh=SHAPE[a.c],N=8193,c=new Float32Array(N);for(let i=0;i<N;i++)c[i]=sh((i/((N-1)/2)-1)*g); /* an odd number of points: silence in is exactly silence out, so the reverb after a driven amp can rest */n.sh.curve=a.c?c:null;n.sh.oversample=a.c>=2?'4x':'2x'; /* finer curve and 4x oversampling on the driven amps: no aliasing hash on top of the notes */
 if(a.cap&&!capReady()){n.cap=null;capLoad(()=>{for(const b in AC)if(AMPS[S.amp[b]]?.cap)applyAmp(b)})}capSet(ac,n,a.cap,a.g*2**((fx.drive-50)/16),!cabOf(id),a.voice||(/^rjs/.test(CAT[id]?.[S.snd[id]]?.gl||'')?'take':RL(id)==='harp'&&a.c>=2&&/les paul/i.test(S.snd[id]||'')?'lp':(a.c<2?'clean':'')+(RL(id)==='harp'?'lead':a.c<2?'':'rhythm'))); /* an amp measured from a real one: its own curves and cabinet in place of the model's */
 const cab=a.cab!=null?a.cab:a.c>=2?1:a.c===1&&!/^Bass|Jazz/.test(S.amp[id])?.5:0,pd=a.cap?0:a.c>=2?Math.min(1,(a.c-1)/2):0; /* how much cabinet and input stage this amp has: none for Direct, a little for clean amps, full for driven ones */
 n.pre.frequency.value=20+pd*(id==='bass'?40:130);n.prem.gain.value=pd*(id==='bass'?1:4);n.cb1.gain.value=cab*3;n.cb2.gain.value=-cab*4;n.cb3.gain.value=cab*2.5;n.cb4.frequency.value=cab?Math.max(a.lp,20000-cab*(20000-5600)):20000;n.cb5.gain.value=-cab*6;
 const CK=cabOf(id),CB=CABS[CK],B=CB?.b,cm=CMICS[acab(id).mic||'']||CMICS[''],BF=[110,420,2400,0,7000];[n.cb1,n.cb2,n.cb3,null,n.cb5].forEach((f,i)=>{if(!f)return;f.frequency.value=B?B[i][0]:BF[i];if(CB)f.gain.value=B?B[i][1]:0});if(CB)n.cb4.frequency.value=B?B[3]:20000;n.mcl.gain.value=cm.lo;n.mch.gain.value=cm.hi; /* a cabinet you picked replaces the amp's own; the mic comes last */
 ampTail(id,n);rotBypass(id);
 n.hp.frequency.value=a.hp;n.mid.frequency.value=a.mf;n.mid.gain.value=a.mg;n.lo.gain.value=a.lo;n.tone.gain.value=(fx.tone-50)/50*10;n.lp.frequency.value=a.lp;n.mid.Q.value=a.mq||1;n.lp.Q.value=a.lq||.8;n.post.gain.value=a.o;n.send.gain.value=fx.rev/100;
 const kn=k=>(fx[k]??50)!==50;ampWire(n,[...capNames(n),pd&&'prem',(a.mg||kn('mid'))&&'mid',(a.lo||kn('bass'))&&'lo',fx.tone!==50&&'tone',kn('pres')&&'pres',...((CB?B:cab)?['cb1','cb2','cb3','cb5']:[]),cm.lo&&'mcl',cm.hi&&'mch'].filter(Boolean));
 ampKnobs(id)}
/* the amp head's own knobs (Dary Dec 20 "inställningar för förstärkare på respektive instrument"): Bass, Mid, Presence and Master on top of the model's voicing. 50 = the model as it was (0 dB), so nothing changes until you turn one */
function ampKnobs(id){const n=AC[id],a=AMPS[S.amp[id]]||AMPS.Direct,fx=S.fx[id]||{},k=x=>((fx[x]??50)-50)/50;if(!n||!n.pres)return;if([['mid','mid'],['bass','lo'],['pres','pres']].some(([q,f])=>k(q)&&!n.wired.includes(f)))ampKnobIn(n);
 SM(n.lo.gain,a.lo+k('bass')*12);SM(n.mid.gain,a.mg+k('mid')*10);SM(n.pres.gain,k('pres')*9);SM(n.post.gain,ampPost(id))}
function ampPost(id){const a=AMPS[S.amp[id]]||AMPS.Direct;if(!AC[id]?.pres)return a.o;const m=(((S.fx[id]||{}).mast??50)-50)/50,l=acab(id).c?CABS[acab(id).c]?.l||0:0;return a.o*10**((m*12+l)/20)} /* the part's level after its amp: model output times the Master knob (also where a switch fades back to) */
let MASTER=null;
let VOUT=null;let kbLive=0,kbSlot='harp';let SONGSLOTS=new Set(),SONGVOL={},SONGSND={}; /* SONGSND: the sound a song part last played in a slot, so its level stays while other slots play */ /* a ready-made song plays every part it has, without switching band members on */
/* a part's level glides to its new value: set in one jump under a ringing note it clicked (Dary, Dec 21: "jättemycket knaster" when the rhythm went from guitar to piano).
   A new sound's own level waits until the old sound's notes, already placed, have played */
function partGain(id,v,spT){const g=bGain[id].gain,L=bGain[id]._p,sn=S.snd[id],b=spT!=null?L.b:v;if(spT==null)v*=SPG[id]??1;if(!L){g.value=v;bGain[id]._p={v,b,sn};return}if(Math.abs(L.v-v)<1e-5){L.sn=sn;L.b=b;return}
 if(spT!=null){L.v=v;const at=Math.max(ac.currentTime,spT-.04);g.cancelScheduledValues(at);g.setTargetAtTime(v,at,.09);return} /* the band takes turns: a short glide into the bar */
 const t=ac.currentTime,at=L.sn!==sn&&v>0&&playing?Math.max(t,nextT-.03):t;bGain[id]._p={v,b,sn};g.cancelScheduledValues(t);g.setTargetAtTime(v,at,.012)}
/* a sound that is not a guitar (or bass) in that player's place goes past the amp: a piano through an overdriven guitar amp only crackles. The guitar gets its amp back when a guitar is picked again */
const foreign=(id,n)=>{const r=RL(id);return (r==='gtr'||r==='bass')&&!!CAT[id]?.[n]?.from&&!CAT[id][n].gl&&!CAT[id][n].jb&&!/guitar/i.test(n)};
function foreignAmp(id){const f=foreign(id,S.snd[id]),K=S.ampKeep||(S.ampKeep={});if(f){if(S.amp[id]!=='Direct'){K[id]=S.amp[id];S.amp[id]='Direct';return true}return false}
 if(K[id]){const a=K[id];delete K[id];if(S.amp[id]==='Direct'&&AMPS[a]){S.amp[id]=a;return true}}return false}
function songSnd(id,snd){SONGSND[id]=(/^Mine: /.test(snd||'')&&MINE[snd.slice(6)])||(snd&&CAT[id]?.[snd]&&!own(id))?snd:null}
function trimOf(id,snd){const d=SNDLVL[RL(id)]?.[snd];return d?10**(d/20):1}
/* band channels a playing song does not use rest (src/park.js) */
let PARK=null;const parkWires=id=>{const n=AC[id],m=MX[id],W=WIDE[id],g=bGain[id];if(!n||!m||!g)return null;const w=[[m.pan,m.mu],[n.cs,OREV],[n.send,OREV],[m.es,echoBus().in]];
 if(id==='bass'&&W)w.push([W.bf,bandBus]);else if(W)w.push([W.dir,bandBus],[W.dp,bandBus]);w.push([g,bandBus]);return w};
const songSlotOn=id=>SONGSLOTS.has(id)||(id===kbSlot&&kbLive>Date.now());
function parkSync(){if(!ac||window.__p16isRender)return;PARK||=makePark(ac,{ids:()=>BAND.filter(b=>AC[b.id]).map(b=>b.id),on:()=>SONGSLOTS.size>0&&!playing&&!!window.__songPlaying?.(),needed:songSlotOn,wires:parkWires,tap:id=>MX[id]?.pan||null,
  slow:id=>{const f=fxSet(id)||{},x=S.mx?.[id]||{};return ['flang','echo','loop','canon','chor','rvs'].some(k=>+f[k]>0)||+x.ve>0||+x.vr>0||!!pedList(id).length}});
 for(const id of SONGSLOTS)if(AC[id])PARK.wake(id);if(SONGSLOTS.size)PARK.start();else PARK.all()}
function bandOut(id){if(!bandBus)buildBand();if(id&&!AC[id]){const b=BAND.find(x=>x.id===id);if(b)buildSlot(b)}if(id)PARK?.wake(id);
 BAND.forEach(b=>{if(bGain[b.id])partGain(b.id,S.bon[b.id]||SONGSLOTS.has(b.id)||(b.id===kbSlot&&kbLive>Date.now())?(S.bvol[b.id]/100)**1.5*(SONGSLOTS.has(b.id)?SONGVOL[b.id]??1:1)*(SONGSLOTS.has(b.id)&&SONGSND[b.id]?trimOf(b.id,SONGSND[b.id]):sndTrim(b.id)):0)});if(VBUS){voiceBus();if(!VBUS.gain.value&&VPAD){VPAD.h.off(ac.currentTime+.05);VPAD=null}} /* your own voice has its own bus: Voices off silences it at once, also a held chord */
 if(id!=='vox'&&ownClean(id)){cleanFx(id);return AC[id].clean}return AC[id].in}
function sndTrim(id){if(SB(id)||own(id))return 1;const d=SNDLVL[RL(id)]?.[S.snd[id]]; /* Rhythm guitar 2 and Second lead use the same measured levels as Guitar and Lead */return d?10**(d/20):1} /* every sound of a part plays about equally loud: measured offsets in dB */
function ownClean(id){if(SB(id)||!own(id)||!BSMP[id])return false;const c=(S.oamp||{})[id];return c?c==='clean':(BSMP[id]._kind==='inst'||sloop(id))} /* built instruments and whole loops play clean unless you choose the slot's amp */
const amp=(g,t,peak,att,dur,rel,sus=1,dec=.3)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.setTargetAtTime(peak*sus,t+att,dec);g.gain.setTargetAtTime(0,t+dur,rel)};
const osc=(type,f,t,end)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.start(t);o.stop(end);return o};
const BASSP={Finger:{a:2200,b:380,tau:.06,sus:.6,cl:0},Picked:{a:4500,b:900,tau:.05,sus:.5,cl:.08},Slap:{a:7000,b:500,tau:.03,sus:.35,cl:.22}};
const GTRP={'Clean electric':{damp:.997,sm:.5,lp:4200,body:0,sp:1},'Twangy single-coil':{damp:.998,sm:.2,lp:6500,body:0,sp:1},'Jazz hollow':{damp:.995,sm:.7,lp:1600,body:0,sp:1},'Acoustic steel':{damp:.998,sm:.3,lp:7500,body:1,sp:1.5},'Nylon':{damp:.996,sm:.75,lp:2600,body:1,sp:1.5}};
const INST={
 bass(t,m,dur,v,d){const f=mf(m),k=SYN('bass'),g=ac.createGain(),end=t+dur+.5;
  if(k==='Upright'){const o=osc('sine',f,t,end),o2=osc('triangle',f,t,end),lp=filt('lowpass',900,1);o.frequency.setValueAtTime(f*.97,t);o.frequency.linearRampToValueAtTime(f,t+.03);
   o.connect(lp);o2.connect(lp);chain(lp,g,d);amp(g,t,v*.7,.012,dur,.06,.25,.25);const ng=ac.createGain();chain(noise(t),filt('lowpass',300),ng,d);amp(ng,t,v*.25,.003,.03,.02)}
  else if(k==='Synth'){const o=osc('sawtooth',f,t,end),o2=osc('sawtooth',f,t,end),lp=filt('lowpass',3000,8);o.detune.value=-8;o2.detune.value=8;
   lp.frequency.setValueAtTime(300+3500*v,t);lp.frequency.setTargetAtTime(250,t,.12);o.connect(lp);o2.connect(lp);chain(lp,g,d);amp(g,t,v*.4,.005,dur,.05,.8,.3)}
  else{const p=BASSP[k]||BASSP.Finger,o=osc('sawtooth',f,t,end),o2=osc('sine',f,t,end),lp=filt('lowpass',2000,3);
   if(k==='Slap'){o.frequency.setValueAtTime(f*1.03,t);o.frequency.setTargetAtTime(f,t,.01)}
   lp.frequency.setValueAtTime(p.a*v+300,t);lp.frequency.setTargetAtTime(p.b,t,p.tau);o.connect(lp);o2.connect(lp);chain(lp,g,d);amp(g,t,v*.55,.004,dur,.05,p.sus,.4);
   if(p.cl){const ng=ac.createGain();chain(noise(t),filt('bandpass',k==='Slap'?2500:1800,1),ng,d);amp(ng,t,v*p.cl,.001,.02,.015)}}},
 gtr(t,m,dur,v,d,mute){const k=SYN('gtr'),p=GTRP[k]||GTRP['Clean electric'],b=ksBuf(m,mute,k,p),s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;
  g.gain.setValueAtTime(v*.55,t);g.gain.setTargetAtTime(0,t+dur,mute?.015:(p.body?.12:.05));let last=chain(s,filt('lowpass',mute?Math.min(1800,p.lp):p.lp));
  if(p.body){const b1=filt('peaking',220,1.2),b2=filt('peaking',2800,1);b1.gain.value=6;b2.gain.value=3;last=chain(last,b1,b2)}chain(last,g,d);s.start(t);s.stop(t+Math.min(b.duration,dur+.6))},
 ep(t,m,dur,v,d){const f=mf(m),k=SYN('ep'),g=ac.createGain(),end=t+dur+1.2;g.connect(d);
  if(k==='Grand piano'){const B=.0004;for(let n=1;n<=8;n++){const o=osc('sine',f*n*Math.sqrt(1+B*n*n),t,end),pg=ac.createGain();o.connect(pg);pg.connect(g);const tau=(f<200?2.4:1.6)/(1+n*.6);
    pg.gain.setValueAtTime(0,t);pg.gain.linearRampToValueAtTime(.2/n**1.1,t+.002);pg.gain.setTargetAtTime(0,t+.002,tau)}
   g.gain.setValueAtTime(v,t);g.gain.setTargetAtTime(0,t+dur,.25);const ng=ac.createGain();chain(noise(t),filt('lowpass',3000),ng,d);amp(ng,t,v*.05,.001,.015,.01)}
  else if(k==='Organ'){const lfo=osc('sine',6.3,t,end),lg=ac.createGain();lg.gain.value=7;lfo.connect(lg);
   [[.5,.6],[1,1],[2,.7],[3,.4],[4,.3]].forEach(([r,a])=>{const o=osc('sine',f*r,t,end),og=ac.createGain();og.gain.value=a;lg.connect(o.detune);o.connect(og);og.connect(g)});
   amp(g,t,v*.09,.006,dur,.04);const ng=ac.createGain();chain(noise(t),filt('highpass',2000),ng,d);amp(ng,t,v*.04,.001,.004,.005)}
  else if(k==='Clav'){const o=osc('square',f,t,end),lp=filt('lowpass',5000,4);lp.frequency.setValueAtTime(6000,t);lp.frequency.setTargetAtTime(1200,t,.08);chain(o,lp,filt('highpass',200),g);amp(g,t,v*.18,.002,dur,.03,.15,.25)}
  else{const reed=k==='Reed e-piano',c=osc(reed?'triangle':'sine',f,t,end),mo=osc('sine',f,t,end),mg=ac.createGain(),ti=osc('sine',f*14,t,end),tg=ac.createGain();
   mg.gain.setValueAtTime(f*(reed?3+3*v:1+2*v),t);mg.gain.setTargetAtTime(f*(reed?.8:.25),t,reed?.15:.35);tg.gain.setValueAtTime(reed?0:f*2.5*v,t);tg.gain.setTargetAtTime(0,t,.02);
   mo.connect(mg);mg.connect(c.frequency);ti.connect(tg);tg.connect(c.frequency);c.connect(g);amp(g,t,v*(reed?.2:.26),.004,dur,.18,reed?.2:.3,reed?.5:.8)}},
 harp(t,m,dur,v,d,bend){const f=mf(m),k=SYN('harp'),g=ac.createGain(),end=t+dur+.5,lfo=osc('sine',5.5,t,end),lg=ac.createGain();
  lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*(k==='Melodica'?.003:.008),t+Math.min(dur,.5));lfo.connect(lg);
  const tw=k==='Synth lead'?['sawtooth','sawtooth']:k==='Melodica'?['square','triangle']:['sawtooth','square'],os=tw.map((ty,i)=>{const o=osc(ty,f,t,end);if(i)o.detune.value=k==='Synth lead'?12:5;
   if(bend&&k!=='Melodica'){o.frequency.setValueAtTime(f*.944,t);o.frequency.linearRampToValueAtTime(f,t+.14)}lg.connect(o.frequency);return o}),mix=ac.createGain();mix.gain.value=.5;os.forEach(o=>o.connect(mix));
  if(k==='Synth lead'){chain(mix,filt('lowpass',3000,3),g,d);amp(g,t,v*.28,.01,dur,.08,.85,.4)}
  else if(k==='Melodica'){chain(mix,filt('bandpass',900,.7),filt('lowpass',3000),g,d);amp(g,t,v*.5,.025,dur,.06,.9,.4)}
  else{const pk=filt('peaking',2500,2);pk.gain.value=6;chain(mix,filt('bandpass',1150,.9),pk,filt('lowpass',3800),g,d);amp(g,t,v*.5,.035,dur,.07,.8,.4);
   const n=noise(t),ng=ac.createGain();chain(n,filt('bandpass',1600,1),ng,d);amp(ng,t,v*.025,.03,dur,.05)}}
};
INST.vox=(t,m,dur,v,d)=>{const f=mf(m),g=ac.createGain(),end=t+dur+.8,lp=filt('lowpass',1600,.7),fm=filt('peaking',900,2);fm.gain.value=6; // stand-in only if the choir fails to load
 [-7,0,7].forEach(dt=>{const o=osc('sawtooth',f,t,end);o.detune.value=dt;o.connect(lp)});chain(lp,fm,g,d);amp(g,t,v*.12,.25,dur,.35,.9,.5)};
const ksCache={};
function ksBuf(m,mute,k,p){const key=m+(mute?'m':'')+k;if(ksCache[key])return ksCache[key];
 const sr=ac.sampleRate,N=Math.max(2,Math.round(sr/mf(m))),len=Math.floor(sr*(mute?.35:2.6)),b=ac.createBuffer(1,len,sr),y=b.getChannelData(0);
 let q=0;for(let i=0;i<=N&&i<len;i++){q=p.sm*q+(1-p.sm)*(Math.random()*2-1);y[i]=q*(1.4-p.sm)}
 const damp=mute?.975:p.damp;for(let i=N+1;i<len;i++)y[i]=damp*.5*(y[i-N]+y[i-N-1]);
 return ksCache[key]=b}
let bandEv=null;
function smpG(b){if(b._g)return b._g;const d=b.getChannelData(0);let e=0,n=0,pk=1e-4;for(let i=0;i<d.length;i+=4){const x=Math.abs(d[i]);if(x>pk)pk=x;if(x>.003){e+=x*x;n++}}const rms=Math.sqrt(e/Math.max(1,n));let i=0;while(i<d.length&&Math.abs(d[i])<pk*.03)i++;b._off=Math.max(0,i/b.sampleRate-.01); /* skip silence at the start, also in instruments saved earlier */
 return b._g=Math.min(.35/Math.max(rms,1e-4),4/pk)} /* every own sample plays about as loud as the band's instruments, however quietly it was recorded */
function zfold(b,m){if(!b._zones)return m;{const km=b._zones[0]?.km;if(km){while(m>km.hi+.5)m-=12;while(m<km.lo-.5)m+=12;return m}} /* an instrument built from a song covers its whole range: fold only outside it */const rs=b._zones.map(z=>z.root),lo=Math.min(...rs)-6,hi=Math.max(...rs)+6;while(m>hi)m-=12;while(m<lo)m+=12;return m}
function fftMag(x){const n=x.length,re=Float32Array.from(x),im=new Float32Array(n);for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,vi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}
 const m=new Float32Array(n/2);for(let i=0;i<n/2;i++)m[i]=re[i]*re[i]+im[i]*im[i];return m}
function openness(b,off,len){ /* how "aa"-like a sung note is: energy around 650-1300 Hz (open vowel) against 250-600 Hz (closed "oo") */
 const N=4096,d=b.getChannelData(0),st=off+Math.max(0,(len-N)>>1),x=new Float32Array(N);for(let i=0;i<N;i++)x[i]=(d[st+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/N));const m=fftMag(x),hz=b.sampleRate/N,band=(a,c)=>{let e=0;for(let i=Math.round(a/hz);i<=Math.round(c/hz);i++)e+=m[i];return e};
 return Math.log10((band(650,1300)+1e-9)/(band(250,600)+1e-9))}
function vowelZones(b){const zs=b._zones;if(!zs.some(z=>z.vr==null))return;zs.forEach(z=>{if(z.vr==null)z.vr=openness(b,z.off,z.len)});const v=zs.map(z=>z.vr).sort((a,c)=>a-c),med=v[v.length>>1];zs.forEach(z=>z.vw=z.vr>=med?'a':'o')}
function pickZ(b,m,v){if(!b._zones)return b;{const km=b._zones[0]?.km;if(km){const n=km.map.length,k=v==null?n-1:Math.max(0,Math.min(n-1,Math.floor((v-.2)/.7*n))),j=Math.max(0,Math.min(km.hi-km.lo,Math.round(m)-km.lo)),c0=km.map[k]?.[j],i=Array.isArray(c0)?c0[km.rr=((km.rr||0)+1)%c0.length]:c0;if(i!=null&&b._zones[i])return zb(b,i)}} /* built from a song: each key plays the real note chosen for it (same strength, nearest pitch); filled keys are marked in km.shift */if(v!=null&&b._zones[0]?.vn>1)return pickFrom(b,m,b._zones.map((z,i)=>i),v); /* a sampled instrument with strengths: how hard you play picks soft, medium or hard */if(b===BSMP.vox&&S.vvow&&S.vvow!=='any'){vowelZones(b);const want=b._zones.filter(z=>z.vw===S.vvow);if(want.length)return pickFrom(b,m,b._zones.map((z,i)=>z.vw===S.vvow?i:-1).filter(i=>i>=0))}return pickFrom(b,m,b._zones.map((z,i)=>i))}
function pickFrom(b,m,ids,v){ /* a voice built from many sung notes: use the one nearest in pitch, and vary between equal takes */
 const zs=b._zones;let bd=99;ids.forEach(i=>bd=Math.min(bd,Math.abs(zs[i].root-m)));const c=ids.filter(i=>Math.abs(zs[i].root-m)<=bd+.75);let i=c[Math.floor(Math.random()*c.length)];
 if(v!=null){const n=zs[c[0]].vn,want=Math.max(0,Math.min(n-1,Math.floor((v-.2)/.7*n)));const nt=zs.filter((z,j)=>c.includes(j)).reduce((a,z)=>Math.abs(z.root-m)<Math.abs(a-m)?z.root:a,99);i=c.reduce((a,j)=>{const sa=Math.abs((zs[a].vi||0)-want)*10+Math.abs(zs[a].root-nt),sj=Math.abs((zs[j].vi||0)-want)*10+Math.abs(zs[j].root-nt);return sj<sa?j:a},c[0])}
 if(b===BSMP.vox&&c.length>1){let bc=-9;c.forEach(j=>{const h=holdBuf(zb(b,j));const q=h?h.clar:-1;if(q>bc){bc=q;i=j}})} /* your voice: the cleanest, steadiest take of that note (one clear voice, no second singer or bleed) */
 return zb(b,i)}
function zb(b,i){const z=b._zones[i];
 b._zb=b._zb||[];if(!b._zb[i]){const o=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:z.len,sampleRate:b.sampleRate});for(let ch=0;ch<b.numberOfChannels;ch++)o.copyToChannel(b.getChannelData(ch).subarray(z.off,z.off+z.len),ch);o._root=z.root;o._zone=true;if(z.lr!=null&&z.vn>1){o._g=smpG(o)*z.lr}if(z.gain)o._g=smpG(o)*10**(z.gain/20);if(z.le>z.ls&&z.ls>=z.off&&z.le<=z.off+z.len){const a=z.ls-z.off,e=z.le-z.off;for(let ch=0;ch<o.numberOfChannels;ch++)blendLoop(o.getChannelData(ch),a,e,z.xf||0);o._lp=[a/b.sampleRate,e/b.sampleRate]} /* Sampler tab: a note with its own level, and a seamless loop that holds as long as the key */b._zb[i]=o}return b._zb[i]} /* softer strengths keep their natural, quieter level */
function vowel(b){ /* the steadiest sung part of your recording (a held vowel), made into a seamless loop: a choir holds notes, it does not replay the whole phrase */
 if(b._loop)return b._loop;const d=b.getChannelData(0),sr=b.sampleRate,fr=Math.round(sr*.02),E=[];for(let i=0;i+fr<=d.length;i+=fr){let e=0;for(let k=0;k<fr;k+=2)e+=d[i+k]*d[i+k];E.push(Math.sqrt(e/(fr/2)))}
 const W=Math.min(E.length-8,Math.max(8,Math.round(1.1/.02)));let best=-1,bi=1;const mx=Math.max(...E,1e-6);
 for(let i=1;i+W<E.length;i++){let s=0,s2=0;for(let k=i;k<i+W;k++){s+=E[k];s2+=E[k]*E[k]}const m=s/W,cv=Math.sqrt(Math.max(0,s2/W-m*m))/(m+1e-9),sc=(m/mx)/(1+4*cv);if(sc>best){best=sc;bi=i}}
 const per=sr/(440*2**(((b._root??60)-69)/12)),X=Math.round(sr*.12),a=Math.max(X,bi*fr);let L=Math.min(W*fr,d.length-a);L=Math.max(Math.round(per),Math.round(Math.floor(L/per)*per));const nb=new AudioBuffer({numberOfChannels:b.numberOfChannels,length:L,sampleRate:sr});
 for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),o=new Float32Array(L);for(let i=0;i<L;i++){const j=i-(L-X);o[i]=j<0?s[a+i]:s[a+i]*Math.cos(j/X*Math.PI/2)+s[a-X+j]*Math.sin(j/X*Math.PI/2)}nb.copyToChannel(o,c)}
 nb._root=b._root;return b._loop=nb}
function vfilt(dst){const f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter();f1.type=f2.type='peaking';if(S.vvow==='o'){f1.frequency.value=450;f1.gain.value=3;f1.Q.value=1.2;f2.frequency.value=1300;f2.gain.value=-6;f2.Q.value=.8}else{f1.frequency.value=800;f1.gain.value=3.5;f1.Q.value=1.1;f2.frequency.value=1250;f2.gain.value=2;f2.Q.value=1.2}f1.connect(f2);f2.connect(dst);return f1} /* nudges the voice towards the chosen vowel */
let VBUS=null,VPAD=null;function voiceBus(){if(!VBUS){VBUS=ac.createGain();const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;const fx=leadFx('yv');VBUS.connect(hp);hp.connect(fx.inp);fx.out.connect(out);VBUS._send=ac.createGain();VBUS._send.gain.value=1;VBUS._send.connect(OREV)}VBUS.gain.value=(S.bon.vox||SONGSLOTS.has('vox')||(kbSlot==='vox'&&kbLive>Date.now()))?(S.bvol.vox/100)**1.5*1.4:0;return VBUS} /* your own voice skips the band's amp, tape and tone chain: it keeps its own sound */
/* sustained singing from a short sung note, without loops or grains: the note is cut into its own vocal cycles (one per period of the voice),
   every cycle is set to exactly the same pitch (no wobble, no vibrato), and the cycles are laid end to end, wandering slowly back and forth
   through the note so the sound stays alive. Cycles always line up in phase, so nothing cancels or flutters. */
function steady(b){if(b._st)return b._st;if(!b._zone){ /* one cut-out piece (maybe a whole phrase): use its steadiest 0.4 s, a held vowel, not words */
  const d=b.getChannelData(0),sr=b.sampleRate,fr=Math.round(sr*.02),E=[];for(let i=0;i+fr<=d.length;i+=fr){let e=0;for(let k=0;k<fr;k+=2)e+=d[i+k]*d[i+k];E.push(Math.sqrt(e/(fr/2)))}
  const W=Math.max(4,Math.min(E.length-1,20)),mx=Math.max(...E,1e-6);let best=-1,bi=0;for(let i=0;i+W<=E.length;i++){let a=0,a2=0;for(let k=i;k<i+W;k++){a+=E[k];a2+=E[k]*E[k]}const m=a/W,cv=Math.sqrt(Math.max(0,a2/W-m*m))/(m+1e-9),sc=(m/mx)/(1+5*cv);if(sc>best){best=sc;bi=i}}
  return b._st=[bi*.02,Math.min(b.duration,(bi+W)*.02)]}
 const off=b._off||0,len=b.duration-off;let lo=off+len*.15,hi=b.duration-len*.1;if(hi-lo<.12){lo=off+len*.08;hi=b.duration-.02}return b._st=[lo,Math.max(lo+.06,hi)]}
function holdBuf(b){if(b._hold!==undefined)return b._hold;b._hold=null;const sr=b.sampleRate,nc=b.numberOfChannels,L=b.length,d=new Float32Array(L);for(let c=0;c<nc;c++){const s=b.getChannelData(c);for(let i=0;i<L;i++)d[i]+=s[i]/nc}
 const [lo,hi]=steady(b),A=Math.floor(lo*sr),Z=Math.min(L-2,Math.floor(hi*sr));let P=sr/(440*2**(((b._root??60)-69)/12));
 const ncor=(x,y,n)=>{let c=0,e1=0,e2=0;for(let k=0;k<n;k++){c+=d[x+k]*d[y+k];e1+=d[x+k]*d[x+k];e2+=d[y+k]*d[y+k]}return c/Math.sqrt(e1*e2+1e-12)};
 { /* the period of this note, measured (the saved pitch is rounded to a semitone) */ const mid=Math.floor((A+Z)/2-P*1.5);let bl=P,bv=-1;for(let l=Math.floor(P*.8);l<=Math.ceil(P*1.25);l++){if(mid<0||mid+l+Math.round(P*2)>=L)break;const c=ncor(mid,mid+l,Math.round(P*2));if(c>bv){bv=c;bl=l}}P=bl}
 if(Z-A<P*6)return null;
 let m=A;{let mx=-1;for(let i=A;i<A+P;i++)if(d[i]>mx){mx=d[i];m=i}}const M=[m],cl=[];let p=P;
 while(true){const n=Math.round(p),g=m+n,w=Math.max(2,Math.round(p*.12));if(g+w+n>=Z)break;let bv=-2,bj=g;for(let j=g-w;j<=g+w;j++){const c=ncor(m,j,n);if(c>bv){bv=c;bj=j}}
  cl.push(bv);if(bv<.3&&M.length>4)break;p=p*.6+(bj-m)*.4;if(bj-m<P*.75||bj-m>P*1.33)break;m=bj;M.push(m)}
 if(M.length<6)return null;
 const Ps=[];for(let i=1;i<M.length;i++)Ps.push(M[i]-M[i-1]);const T=Ps.slice().sort((a,c)=>a-c)[Ps.length>>1];
 const secs=14,N=Math.floor(secs*sr/T),len=Math.ceil((N+2)*T)+2,o=new Float32Array(len),n=M.length;
 let pos=1+Math.random()*(n-3),vel=.5,dir=1;
 for(let k=1;k<=N;k++){vel=Math.min(.9,Math.max(.2,vel+(Math.random()-.5)*.06));pos+=dir*vel;if(pos>n-2){pos=n-2;dir=-1}if(pos<1){pos=1;dir=1}const j=Math.round(pos),c=M[j],pl=M[j]-M[j-1],pr=M[j+1]-M[j],oc=k*T;
  for(let u=-Math.floor(T);u<=Math.ceil(T);u++){const q=Math.round(oc)+u,uu=q-oc;if(uu<=-T||uu>=T||q<0||q>=len)continue;const sx=c+uu*(uu<0?pl:pr)/T,i0=Math.floor(sx),fx=sx-i0;const v=(d[i0]||0)*(1-fx)+(d[i0+1]||0)*fx;o[q]+=v*(.5+.5*Math.cos(Math.PI*uu/T))}}
 const ls=Math.round(Math.round(sr*.8/T)*T),le=Math.round((N-1)*T),X=Math.min(Math.round(sr*.15),ls); /* loop far apart (13 s) with a phase-aligned crossfade */
 for(let i=0;i<X;i++){const a=i/X;o[le-X+i]=o[le-X+i]*(1-a)+o[ls-X+i]*a}
 const ob=new AudioBuffer({numberOfChannels:1,length:le+1,sampleRate:sr});ob.copyToChannel(o.subarray(0,le+1),0);
 const clar=cl.reduce((a,c)=>a+c,0)/Math.max(1,cl.length);return b._hold={buf:ob,midi:69+12*Math.log2(sr/T/440),ls:ls/sr,le:le/sr,clar}}
function choirSmp(t,notes,dur,v,d){const V=[];const B=BSMP.vox,solo=VSOLO(),bus=voiceBus(),asRec=!S.vvow||S.vvow==='any';
 notes.forEach((m0,i)=>{let m=zfold(B,m0);const b=pickZ(B,m),root=b._root??60,g0=v*1.4*smpG(b)/Math.sqrt(notes.length);if(!B._zones){while(m-root>6)m-=12;while(root-m>6)m+=12} /* each voice stays near the singer's own pitch, so the voice keeps its character */
  const H=holdBuf(b),off=b._off||0,st=steady(b),rate=2**((m-(H?H.midi:root))/12);
  (solo?[[0,0,0]]:[[0,0,-.35],[-4,.022,.35],[4,.041,0]]).forEach(([ct,dl,pn],k)=>{const g=ac.createGain(),p=ac.createStereoPanner(),t1=t+dl+i*.012,end=t1+Math.max(.4,dur),lv=g0*(solo?1.1:k?.55:.75)*(asRec?1:.8);
   p.pan.value=pn*(i%2?-1:1);chain(g,p,bus);const sd=ac.createGain();sd.gain.value=solo?.08:.25;p.connect(sd);sd.connect(bus._send);
   const env=ac.createGain();env.connect(asRec?g:vfilt(g));
   env.gain.setValueAtTime(0,t1);env.gain.linearRampToValueAtTime(lv,t1+(asRec?.08:.25));env.gain.setTargetAtTime(0,end,.15);
   const x={g:env,src:[]};let hs=t1;
   if(asRec||!H){const s=ac.createBufferSource(),go=ac.createGain(),on=H?Math.min(.4,(st[0]-off)/rate+.08):dur+.3;s.buffer=b;s.playbackRate.value=rate;s.detune.value=ct;s.connect(go);go.connect(env);if(H){go.gain.setValueAtTime(1,t1+on-.08);go.gain.linearRampToValueAtTime(0,t1+on)}s.start(t1,off);s.stop(t1+on+.05);x.src.push(s);hs=t1+on-.08} /* "as recorded" keeps the sung onset, then the steady voice carries the note */
   if(H){const s=ac.createBufferSource(),gi=ac.createGain();s.buffer=H.buf;s.loop=true;s.loopStart=H.ls;s.loopEnd=H.le;s.playbackRate.value=rate;s.detune.value=ct;s.connect(gi);gi.connect(env);
    if(hs>t1){gi.gain.setValueAtTime(0,hs);gi.gain.linearRampToValueAtTime(1,hs+.08)}s.start(hs,(solo&&!k)?0:Math.random()*H.le*.8);s.stop(end+1);x.src.push(s)}
   V.push(x)})});
 const stopAll=t3=>V.forEach(x=>x.src.forEach(s=>{try{s.stop(t3)}catch(e){}}));
 return {off(t2){V.forEach(x=>{x.g.gain.cancelScheduledValues(t2);x.g.gain.setTargetAtTime(0,t2,.12)});stopAll(t2+1)},
  extend(e2){const now=ac.currentTime;V.forEach(x=>{const gg=x.g.gain;if(gg.cancelAndHoldAtTime)gg.cancelAndHoldAtTime(now+.01);else{const v=gg.value;gg.cancelScheduledValues(now);gg.setValueAtTime(v,now)}gg.setTargetAtTime(0,e2,.15)});stopAll(e2+1)}}} /* a choir is three singers per part, a little apart in time, pitch and place */
function playSmp(id,t,m,dur,v,d){const B=BSMP[id],ins=B._kind==='inst',b=pickZ(B,ins?zfold(B,m):m,v),s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=2**(((ins?zfold(B,m):m)-(b._root??(id==='bass'?36:60)))/12);
 const hold=ins?Math.max(dur,.6):Math.max(dur,.35),rel=ins?.22:.08;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*1.6*smpG(b)*(ins?({harp:1.8,gtr:.56,ep:1.8,bass:.45}[id]??1):1),t+(ins?.003:.008)); /* built instruments sit at each part's usual level in the mix */g.gain.setTargetAtTime(0,t+hold,rel);chain(s,g,d);smpLoop(s,b);s.start(t,ins?0:(b._off||0));s.stop(t+hold+rel*6)} /* a built instrument keeps its attack and rings out like the real one */
/* a recorded rhythm part can play its whole loop as recorded (its own chord changes), moved to the song's key */
const LOOPS={};const SLOOP_IDS=['gtr','bass','ep','harp','vox'];const sloop=id=>own(id)&&!SB(id)&&SLOOP_IDS.includes(id)&&(S.sloop||{})[id]==='loop'&&!!BSMP[id];
function recKey(b){if(b._key)return b._key;const sr=b.sampleRate,dec=Math.max(1,Math.round(sr/11025)),fs=sr/dec,ch=[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c)),n=Math.floor(b.length/dec),x=new Float32Array(n);
 for(let i=0;i<n;i++){let v=0;for(const d of ch)v+=d[i*dec];x[i]=v/ch.length}
 const N=4096,hop=Math.max(N,Math.floor((n-N)/150)),pc=new Float64Array(12);
 for(let f=0;f+N<=n;f+=hop){for(let m=40;m<88;m++){const w=2*Math.PI*440*2**((m-69)/12)/fs,cw=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<N;i++){const s0=x[f+i]*(.5-.5*Math.cos(2*Math.PI*i/N))+cw*s1-s2;s2=s1;s1=s0}pc[m%12]+=Math.sqrt(Math.max(0,s1*s1+s2*s2-cw*s1*s2))}}
 const MA=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MI=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
 const cor=(P,k)=>{const a=[...Array(12)].map((_,i)=>pc[(i+k)%12]),ma=a.reduce((p,q)=>p+q)/12,mp=P.reduce((p,q)=>p+q)/12;let u=0,va=0,vp=0;for(let i=0;i<12;i++){u+=(a[i]-ma)*(P[i]-mp);va+=(a[i]-ma)**2;vp+=(P[i]-mp)**2}return u/Math.sqrt(va*vp+1e-12)};
 let maj=0,min=0;for(let k=1;k<12;k++){if(cor(MA,k)>cor(MA,maj))maj=k;if(cor(MI,k)>cor(MI,min))min=k}
 return b._key={maj,min,minor:cor(MI,min)>cor(MA,maj)}} /* key of the recording from its pitch content (Krumhansl profiles) */
function loopShift(id,b){const k=(S.skey||{})[id],K=recKey(b),from=k!=null&&k!=='auto'?+k:(K.minor?K.min:K.maj);let d=(((S.key-from)%12)+12)%12;if(d>6)d-=12;return d} /* smallest move to the song's key, so the loop keeps its sound */
function wsola(b,off,end,k){const sr=b.sampleRate,a0=Math.floor(off*sr),a1=Math.min(b.length,Math.floor(end*sr)),n=a1-a0,N=2048,Hs=N/2,Ha=Hs/k,W=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),C=b.numberOfChannels;
 const out=Math.max(N,Math.round(n*k)),o=[...Array(C)].map(()=>new Float32Array(out+N)),wsum=new Float32Array(out+N),src=[...Array(C)].map((_,c)=>b.getChannelData(c).subarray(a0,a1)),m=src[0];
 let prev=0;for(let f=0,os=0;os<out;f++,os+=Hs){let pos=Math.round(f*Ha);if(f>0){const nat=prev+Hs;let best=pos,bv=-Infinity;for(let d=-384;d<=384;d+=3){const q=pos+d;if(q<0||q+N>n)continue;let v=0;for(let i=0;i<N;i+=8)v+=m[q+i]*(nat+i<n?m[nat+i]:0);if(v>bv){bv=v;best=q}}pos=best}
  if(pos+N>n)pos=Math.max(0,n-N);for(let c=0;c<C;c++){const d=src[c],y=o[c];for(let i=0;i<N;i++)y[os+i]+=(d[pos+i]||0)*W[i]}for(let i=0;i<N;i++)wsum[os+i]+=W[i];prev=pos}
 const r=new AudioBuffer({numberOfChannels:C,length:out,sampleRate:sr});for(let c=0;c<C;c++){const y=o[c];for(let i=0;i<out;i++)y[i]/=Math.max(.15,wsum[i]);r.copyToChannel(y.subarray(0,out),c)}return r} /* time-stretch that keeps the pitch (overlap-add with waveform matching) */
function loopInfo(id,sd){const b=BSMP[id]._zones?pickZ(BSMP[id],60):BSMP[id];smpG(b);const off=b._off||0,r=2**(loopShift(id,b)/12);
 if(b._tail==null){const d=b.getChannelData(0);let pk=1e-4;for(let i=0;i<d.length;i+=8)pk=Math.max(pk,Math.abs(d[i]));let e=d.length-1;while(e>0&&Math.abs(d[e])<pk*.01)e--;b._tail=(e+1)/b.sampleRate} /* silence after the last sound is not part of the loop */
 const Lr=Math.max(.1,Math.max(off+.1,b._tail)-off),bl=16*sd,c=(S.lbars||{})[id],sp=(S.lspd||{})[id]||'fit';
 let D,bars;if(sp==='fit'){bars=c&&c!=='auto'?+c:Math.max(1,Math.round(Lr/bl));D=bars*bl}else{D=Lr/(+sp/100);bars=c&&c!=='auto'?+c:Math.max(1,Math.round(D/bl))}
 const k=D*r/Lr;let pb=b,po=off;if(Math.abs(k-1)>.004){const key=Math.round(k*1000);b._st=b._st||{};if(!b._st[key])b._st[key]=wsola(b,off,off+Lr,k);pb=b._st[key];po=0} /* the loop's own tempo, without changing its key */
 return {b:pb,G:1.3*smpG(b),off:po,r,L:Lr/r,bars,bl,span:bars*bl}}
function loopStep(t,sd,bar){SLOOP_IDS.forEach(id=>{const L0=LOOPS[id];if(!S.bon[id]||!sloop(id)||LOFF(id,bar)||bar!=null&&thRest(id,bar)){if(L0&&L0.end>t){L0.g.gain.setTargetAtTime(0,t,.05);try{L0.s.stop(t+.4)}catch(e){}L0.end=0}return}
  const K=bar!=null?barKey(bar):S.key;if(L0&&t<L0.end-.03){if(L0.k==null||L0.k===K)return;L0.g.gain.setTargetAtTime(0,t,.02);try{L0.s.stop(t+.15)}catch(e){}L0.end=0} /* a new theme key: the loop starts again in that key */const k0=S.key;S.key=K;let li0;try{li0=loopInfo(id,sd)}finally{S.key=k0}let {b,off,r,span,G,bars,bl}=li0;
  /* Dary 19 Dec: a loop cut from a song (Make loop) keeps its place in the bar cycle, so the bass loop, the drum loop and the beat lock together even when it is switched on mid-way */
  if(BSMP[id]?._loop&&bar!=null&&!(L0&&L0.end>t-.05)){const k=((bar%bars)+bars)%bars;if(k){off+=k*bl*r;span=(bars-k)*bl}}
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(G,t+.005);
  const stopAt=Math.min(t+span,t+(b.duration-off)/r);g.gain.setValueAtTime(G,stopAt-.006);g.gain.linearRampToValueAtTime(0,stopAt+.02);chain(s,g,bandOut(id));{const sh=(S.lfol===id&&S.lfa?.ms||0)/1000;let o=off-sh*r,st=t;if(o<0){st=t-o/r;o=0}s.start(st,o)}s.stop(stopAt+.05);
  LOOPS[id]={s,g,end:t+span,k:K}})} /* the loop fills whole bars from a bar line and starts again on the next one, with a tiny crossfade at the seam */
/* the others follow a loop: the band and drums take the tempo, key and chords of a recorded loop (Rhythm playing part of a WAV, for example) */
function loopChord(bar){const id=S.lfol,A=S.lfa;if(!id||!A||!A.chords?.length||!S.bon[id]||!sloop(id))return null;const c=A.chords[((bar%A.chords.length)+A.chords.length)%A.chords.length]||A.chords.find(Boolean);return c||null}
/* listens to the loop once and keeps what it heard, so corrections (½ tempo, bar 1, key, chords) are instant */
const LFF={};
async function loopFeat(id){const b=BSMP[id];if(LFF[id]&&LFF[id].b===b)return LFF[id];const off0=b._lf0??(b._off||0);b._lf0=off0;b._off=off0;delete b._st;loopInfo(id,stepDur());const Lr=Math.max(.2,b._tail-off0);
 const n=Math.ceil(Lr*ANSR),oc=new OfflineAudioContext(1,n,ANSR),src=oc.createBufferSource();src.buffer=b;src.connect(oc.destination);src.start(0,off0,Lr);const x=(await oc.startRendering()).getChannelData(0);
 const r=anaSong({mix:x});let pk=1e-4;for(let i=0;i<x.length;i+=4)pk=Math.max(pk,Math.abs(x[i]));let ts=0;while(ts<x.length&&Math.abs(x[ts])<pk*.05)ts++;ts/=ANSR; /* where the sound starts */
 return LFF[id]={b,r,off0,Lr,ts,x}}
/* where the attack nearest t really starts: the first moment the sound rises to a quarter of the hit's peak */
function attackAt(x,t){if(!x)return t;const sr=ANSR,a=Math.max(0,Math.round((t-.07)*sr)),e=Math.min(x.length,Math.round((t+.07)*sr)),w=Math.round(.002*sr),env=[];for(let i=a;i<e;i+=w){let m=0;for(let k=i;k<i+w&&k<e;k++)m=Math.max(m,Math.abs(x[k]));env.push(m)}
 if(env.length<4)return t;let pi=0;for(let i=1;i<env.length;i++)if(env[i]>env[pi])pi=i;const base=Math.min(...env.slice(0,Math.max(1,pi))),th=base+(env[pi]-base)*.25;let k=pi;while(k>0&&env[k-1]>th)k--;return Math.max(0,(a+k*w)/sr-.002)}
/* bar 1, tempo and chords from what was heard; bpm and the beat shift can be corrected */
function loopGrid(F,bpm,shiftBeats){const {r,Lr,ts}=F,bd=60/bpm,bar=4*bd;const base=r.d0+shiftBeats*bd;let d=Math.max(0,base+Math.ceil((ts-.06-base)/bar)*bar);d=attackAt(F.x,d); /* the exact start of the hit on bar 1, not the middle of an analysis window */ /* the first "one" where the loop sounds */
 const L2=Math.max(.2,Lr-d),bars=Math.max(1,Math.round(L2/bar)),g=anaGrid(r.feat,bpm,d),i0=Math.round((d-g.d0)/g.barDur),ch=[];for(let k=0;k<bars;k++){const c=g.chords[i0+k];ch.push(c?{r:(c.root-g.key+12)%12,q:c.q}:null)}
 return {d,bars,key:g.key,minor:g.minor,chords:ch}}
async function followLoop(id,how={}){initAudio();const B=BSMP[id];if(!B||B._zones)return 'This slot has no recorded loop.';const F=await loopFeat(id),b=B;
 if(!S.lfsnap||S.lfol!==id)S.lfsnap={bpm:S.bpm,key:S.key,prog:S.prog,swing:S.swing,sres:S.sres,pat:S.pat.map(r=>r.slice()),preset:S.preset,genre:S.genre,style:S.style,skey:{...S.skey},lbars:{...S.lbars},lspd:{...S.lspd}}; /* what to go back to when you untick */
 const A0=S.lfol===id&&S.lfa?S.lfa:null,bpm=how.bpm??A0?.bpm??F.r.bpm,shift=how.shift??A0?.shift??0,G=loopGrid(F,bpm,shift);
 b._off=F.off0+G.d;delete b._st; /* the loop starts on bar 1 and plays as recorded: not stretched, not moved in pitch */
 const ft=feel(F.r.feat,F.r.bpm,F.r.d0)||{},half=bpm<F.r.bpm*.75,dbl=bpm>F.r.bpm*1.4,swung=!half&&!dbl&&ft.sw8>=58,sw=half?(ft.sw8>=58?ft.sw8:50):dbl?50:swung?ft.sw8:(ft.sw16>=58&&ft.busy16>.35?ft.sw16:50); /* the feel is measured at the tempo that was heard; at half tempo its 8ths are 16ths */
 S.lfol=id;S.lfa={ms:A0?.ms||0,bpm:Math.round(bpm*100)/100,shift,key:how.key??G.key,minor:how.minor??G.minor,chords:G.chords,bars:G.bars,swing:sw};
 if(how.key!=null){const dk=(G.key-how.key+12)%12;S.lfa.chords=G.chords.map(c=>c&&{r:(c.r+dk)%12,q:c.q})} /* chords stay where they were heard */
 if(A0&&how.keepChords)S.lfa.chords=A0.chords;
 S.bpm=S.lfa.bpm;S.key=S.lfa.key;if($('key'))$('key').value=S.key;if(isMinor(S.prog)!==S.lfa.minor){S.prog=S.lfa.minor?'Minor i–VI–III–VII':'Pop I–V–vi–IV';if($('prog'))$('prog').value=S.prog}
 /* the drums take the loop's feel: a straight loop gets a straight beat, a swung loop a shuffle */
 const beatSwung=S.swing>=58;if(swung!==beatSwung){const nm=swung?'Blues shuffle':'Pop',P=PRESETS[nm];if(P){S.pat=P.p.map(r=>r.slice());S.preset=S.genre=nm;S.beatv='std';S.beatSig=JSON.stringify(S.pat);if(AUTO[nm])S.style=AUTO[nm][0];if($('preset'))$('preset').value=nm;render()}}
 S.swing=sw;S.sres=swung||sw===50?8:16;S.lfa.swing=sw;
 S.skey={...S.skey,[id]:String(S.lfa.key)};S.lbars={...S.lbars,[id]:String(G.bars)};S.lspd={...S.lspd,[id]:'100'};bandEv=null;MELO.cache={};syncCtl();save();renderBand();return ''}
let LFOPEN=false;
function lfSummary(){const A=S.lfa;if(!A)return '';const g=[];A.chords.forEach(c=>{const n=c?anaChord({root:(A.key+c.r)%12,q:c.q}):'–';if(g.length&&g[g.length-1][0]===n)g[g.length-1][1]++;else g.push([n,1])});
 const t=g.slice(0,10).map(([n,k])=>k>1?n+' ×'+k:n).join(' · ');return t+(g.length>10?' …':'')+` (${A.chords.length} bars)`} /* the loop's chords in one short line: repeats counted */
function unfollowLoop(){const id=S.lfol,z=S.lfsnap;if(id&&BSMP[id]?._lf0!=null){BSMP[id]._off=BSMP[id]._lf0;delete BSMP[id]._st}
 if(z){Object.assign(S,{bpm:z.bpm,key:z.key,prog:z.prog,swing:z.swing,sres:z.sres,pat:z.pat,preset:z.preset,genre:z.genre,style:z.style,skey:z.skey,lbars:z.lbars,lspd:z.lspd});if($('key'))$('key').value=S.key;if($('prog'))$('prog').value=S.prog;if($('preset'))$('preset').value=S.preset;render()}
 S.lfol=null;S.lfsnap=null;bandEv=null;MELO.cache={};syncCtl();save();renderBand()} /* untick: everything goes back to how it was */
function fitTempo(id){const {L,bars}=loopInfo(id,stepDur());let bp=bars*240/L,n=bars;while(bp<60&&n<64){n*=2;bp=n*240/L}while(bp>180&&n>1){n/=2;bp=n*240/L}S.bpm=Math.max(60,Math.min(180,Math.round(bp*100)/100));if(n!==bars)S.lbars={...S.lbars,[id]:String(n)};syncCtl();save();renderBand()} /* the tempo that makes the loop exactly fill its bars, so it loops without a gap */
function loopsOff(t){for(const id in LOOPS){const L=LOOPS[id];try{L.g.gain.cancelScheduledValues(t);L.g.gain.setTargetAtTime(0,t,.05);L.s.stop(t+.4)}catch(e){}delete LOOPS[id]}}
const smpLoop=(s,b)=>{if(!b._lp)return false;s.loop=true;[s.loopStart,s.loopEnd]=b._lp;return true};
function smpKey(id,m,t,v){kbLive=Date.now()+4000;kbSlot=id;const d=bandOut(id),B=BSMP[id];if(!B)return null;const b=pickZ(B,m,B._smp?v:undefined);if(id==='vox'){const h=choirSmp(t,[m],30,v,d);return {off(t2){kbLive=Date.now()+4000;h.off(t2)}}} /* your own sample (e.g. a recorded voice) played from the keyboard */
 const s=ac.createBufferSource(),g=ac.createGain(),r=2**((m-(b._root??60))/12);s.buffer=b;s.playbackRate.value=r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*1.6*smpG(b),t+.008);chain(s,g,d);const lp=smpLoop(s,b);s.start(t,b._off||0);s.stop(t+(lp?60:b.duration/r+.05));
 return {off(t2){kbLive=Date.now()+4000;g.gain.cancelScheduledValues(t2);g.gain.setTargetAtTime(0,t2,.08);try{s.stop(t2+.5)}catch(e){}}}}
function useSample(target,buf,root,keep){initAudio();if(target==='solo'){buf._solo=true;target='choir';S.vmode='solo';if($('vmode'))$('vmode').value='solo'}if(!buf._zones)buf._root=root??60; /* from Record audio: a take, a stem or a cut-out piece */
 if(keep){MINE[keep]=buf;mineSave(keep,buf,target.startsWith('d:')?'drum':'band');refreshMine()}
 if(target==='dloop'){S.dloop=keep||null;if(buf._loop?.bpm&&!leadLoop()){S.bpm=Math.max(60,Math.min(180,Math.round(buf._loop.bpm)));syncCtl()}dloopFill();save();return 'the drums (Drum loop next to Kit)'} /* a drum loop plays as the drums */
 if(target.startsWith('d:')){const i=+target.slice(2);SMP[i]=buf;if(keep){S.dmine={...S.dmine,[i]:keep}}render();save();return 'Drum track '+TRACKS[i].n}
 const id=target==='choir'?'vox':target==='lead'?'harp':target;bsynOff([id]);BSMP[id]=buf;S.snd[id]=keep?'Mine: '+keep:'Your sample';S.bon[id]=true;S.band=true;loopMode(id,buf); /* switch that band member on, so you hear it at once */
 SY?.setKb?.({harp:'lead',vox:'choir',ep:'piano',gtr:'guitar'}[id]||'lead');
 renderBand();save();return {vox:buf._solo?'Voices (solo voice)':'Voices (choir over the chords)',harp:'Lead / keyboard',ep:'Keys',gtr:'Rhythm guitar',bass:'Bass'}[id]||id}
/* a loop cut from a song (Make loop in Record audio / Remix): the part plays it whole, its length in bars, in its own key */
const leadLoop=()=>SLOOP_IDS.map(id=>S.bon?.[id]&&sloop(id)&&BSMP[id]?._loop?{id,L:BSMP[id]._loop}:null).find(Boolean); /* a loop cut from a song playing in the band: the drums follow its tempo */
function loopMode(id,b){const L=b?._loop;if(!L||!SLOOP_IDS.includes(id))return;if(L.bpm){S.bpm=Math.max(60,Math.min(180,Math.round(L.bpm)));syncCtl?.()}S.sloop={...S.sloop,[id]:'loop'};S.lbars={...S.lbars,[id]:String(L.bars)};if(L.key!=null)S.skey={...S.skey,[id]:String(L.key)}}
/* your own instruments, kept in the browser (IndexedDB) so they are there after a restart */
const MINE={};let RECUI=null;const mineDb=()=>new Promise((ok,no)=>{const r=indexedDB.open('pulse16-mine',1);r.onupgradeneeded=()=>r.result.createObjectStore('inst',{keyPath:'name'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function mineSave(name,b,kind){try{const db=await mineDb();db.transaction('inst','readwrite').objectStore('inst').put({name,kind,root:b._root,zones:b._zones||null,solo:!!b._solo,smp:b._smp?1:0,loop:b._loop||null,sr:b.sampleRate,ch:[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c).slice())})}catch(e){}}
async function mineLoad(){try{const db=await mineDb(),all=await new Promise(ok=>{const q=db.transaction('inst').objectStore('inst').getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])});
  for(let i=all.length;i--;)if(all[i].goneAs)MINEGONE[all[i].goneAs]=all.splice(i,1)[0].name; /* removed in All instruments: kept for Undo, not loaded */
  all.forEach(x=>{const b=new AudioBuffer({numberOfChannels:x.ch.length,length:x.ch[0].length,sampleRate:x.sr});x.ch.forEach((d,c)=>b.copyToChannel(d,c));b._root=x.root;b._kind=x.kind;if(x.zones)b._zones=x.zones;b._solo=!!x.solo;if(x.smp){b._smp=1;b._kind='inst'}if(x.loop)b._loop=x.loop; /* a sampled instrument keeps its attack and ring-out after a restart */MINE[x.name]=b});
  BAND_IDS.forEach(id=>{if(/^Mine: /.test(S.snd[id]||'')){const b=MINE[S.snd[id].slice(6)];if(b)BSMP[id]=b;else S.snd[id]=Object.keys(CAT[id])[0]}});
  Object.entries(S.dmine||{}).forEach(([i,n])=>{if(MINE[n])SMP[i]=MINE[n]});refreshMine();render()}catch(e){}}
function escH(x){return String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
window.__p16loops=()=>Object.keys(MINE).filter(n=>MINE[n]?._loop); /* src/instcat.js puts these under My loops */
function refreshMine(){setTimeout(dloopFill,0);const names=Object.keys(MINE).sort().map(n=>'Mine: '+n);BAND_IDS.forEach(id=>SOUNDS[id]=[...Object.keys(CAT[id]),...names,'Your sample']);renderBand();RECUI?.mineUi?.();lead2Fill();SY?.relist?.();window.__synStudio?.refresh?.()} /* every other sound picker lists them too */
async function mineDelete(name){delete MINE[name];try{const db=await mineDb();db.transaction('inst','readwrite').objectStore('inst').delete(name)}catch(e){} /* gone from the lists, and every slot or drum track that used it goes back to normal */
 BAND_IDS.forEach(id=>{if(S.snd[id]==='Mine: '+name){S.snd[id]=Object.keys(CAT[id])[0];delete BSMP[id];getInst(id)}});
 Object.entries(S.dmine||{}).forEach(([i,n])=>{if(n===name){delete SMP[i];delete S.dmine[i]}});if(S.dloop===name){S.dloop=null;DLS.splice(0).forEach(x=>{try{x.stop()}catch(e){}})}save();render();refreshMine()}
/* removed in All instruments: the recording is set aside under another name until Undo, or until the set-aside files are deleted for good */
const MINEGONE={};const mineTx=async f=>{const db=await mineDb();return new Promise((ok,no)=>{const t=db.transaction('inst','readwrite');f(t.objectStore('inst'));t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('The browser storage could not be changed'))})};
async function mineAside(n){const to='removed '+Date.now()+' '+n;let had=false;await mineTx(st=>{const q=st.get(n);q.onsuccess=()=>{if(q.result){had=true;st.put({...q.result,name:to,goneAs:n})}}});if(!had)throw new Error('its recording is not saved, so it could not be undone');if(MINEGONE[n])await mineTx(st=>st.delete(MINEGONE[n]));MINEGONE[n]=to;await mineDelete(n)}
async function mineBack(n){if(MINE[n])return `"${n}" already exists: rename that one first`;const from=MINEGONE[n];if(!from)return 'It is gone';await mineTx(st=>{const q=st.get(from);q.onsuccess=()=>{if(q.result){const {goneAs,...x}=q.result;st.put({...x,name:n});st.delete(from)}}});delete MINEGONE[n];await mineLoad();return ''}
async function minePurge(){for(const n of Object.keys(MINEGONE)){await mineTx(st=>st.delete(MINEGONE[n]));delete MINEGONE[n]}}
/* Dary 19 Dec: "måste kunna ta bort instrument ur listan och döpa om dom". Rename moves the sound to the new name everywhere it is used:
   band parts, drum tracks, the drum loop, song parts, your drum kits from songs */
async function mineRename(old,nu){nu=String(nu||'').trim().replace(/\s+/g,' ').slice(0,60);if(!nu||nu===old||!MINE[old])return nu===old?'':'Type a new name';if(MINE[nu])return `"${nu}" already exists: pick another name`;
 const b=MINE[old];MINE[nu]=b;delete MINE[old];await mineSave(nu,b,b._kind||'band');try{const db=await mineDb();db.transaction('inst','readwrite').objectStore('inst').delete(old)}catch(e){}
 const A='Mine: '+old,B='Mine: '+nu,walk=o=>{if(!o||typeof o!=='object')return;for(const k of Object.keys(o)){const v=o[k];if(v===A)o[k]=B;else if(typeof v==='object')walk(v)}};walk(S);
 Object.keys(S.dmine||{}).forEach(i=>{if(S.dmine[i]===old)S.dmine[i]=nu});if(S.dloop===old)S.dloop=nu;
 try{const K=JSON.parse(localStorage.getItem('pulse16ownkits')||'{}');for(const k of Object.keys(K))for(const d of Object.keys(K[k]))if(K[k][d]===old)K[k][d]=nu;localStorage.setItem('pulse16ownkits',JSON.stringify(K))}catch(e){}
 SY?.instRen?.(old,nu);save();render();refreshMine();document.dispatchEvent(new CustomEvent('p16mine'));return ''}
window.__p16mine={rename:mineRename,del:mineDelete,aside:mineAside,list:()=>Object.keys(MINE).sort()};
/* type the new name right where the button was: Enter or OK renames, Esc cancels */
function renameInline(btn,name,tell){const w=document.createElement('span');w.className='mren';w.innerHTML=`<input type="text" maxlength="60" aria-label="New name for ${escH(name)}"><button class="btn sm" type="button">OK</button>`;
 const inp=w.querySelector('input');inp.value=name;btn.replaceWith(w);inp.focus();inp.select();let busy=0;
 const go=async()=>{if(busy)return;busy=1;const err=await mineRename(name,inp.value);if(err){busy=0;tell(err);inp.focus();return}tell(inp.value.trim()===name?'':`Renamed "${name}" to "${inp.value.trim()}".`);if(w.isConnected)w.replaceWith(btn)};
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go();if(e.key==='Escape')w.replaceWith(btn)});w.querySelector('button').addEventListener('click',go)}
window.__p16renameInline=renameInline;
const VSOLO=()=>own('vox')&&!SB('vox')&&S.vstyle?S.vstyle==='solo':(S.vmode==='solo'||(own('vox')&&!SB('vox')&&!!BSMP.vox?._solo)); /* one singer: chosen in Choir sings, or saved as a solo voice */
let soloLast=64;function soloNotes(ns,k){const top=soloNote(ns)[0];if(k<2)return [top];const pcs=[...new Set(ns.map(m=>((m%12)+12)%12))],out=[top];let cur=top; /* more parts: the next chord tones below, each its own single voice */
 for(let n=1;n<k;n++){let x=cur-1;while(x>cur-10&&(!pcs.includes(((x%12)+12)%12)||out.includes(x)))x--;if(x>cur-10){out.push(x);cur=x}}return out}
function soloNote(ns){ /* a single singer on one chord tone, moving as little as possible from the last one: a harmony line, not the melody */
 const c=[];ns.forEach(m=>{for(let o=-24;o<=24;o+=12){const x=m+o;if(x>=57&&x<=74)c.push(x)}});if(!c.length)return ns.slice(0,1);
 let best=c[0];for(const x of c)if(Math.abs(x-soloLast)<Math.abs(best-soloLast)||(Math.abs(x-soloLast)===Math.abs(best-soloLast)&&x>best))best=x;soloLast=best;return [best]}
const FEEL={bass:.004,gtr:.009,ep:.003,harp:.012,vox:.014}; /* where each player sits against the beat: bass on it, guitar and singers a hair behind, the lead laid back */
function humanEv(id,e,t){if(e.hz||e.song||!ac)return [e,t];const h=Math.min(1,((S.human??20)/100)*3.5);if(!h)return [e,t];const st=Math.round((e.s||0)*4)%16,acc=st%8===0?1.1:st%4===0?1.03:st%2===0?.95:.88; /* downbeats a little stronger, offbeats lighter, never two notes alike */
 const v=Math.max(.05,Math.min(1,(e.v??.7)*(1+(acc-1)*h)*(1+(Math.random()-.5)*.22*h)));return [{...e,v,hz:1},Math.max(ac.currentTime+.002,t+((FEEL[id]||0)+(Math.random()-.5)*.016)*h)]}
const OCLAMP=m=>{while(m>108)m-=12;while(m<12)m+=12;return m}; /* the octave slider goes 4 octaves each way: a note past the end of the keyboard folds back one octave instead of vanishing */
/* Let guitars ring (Dary 20 Dec: "gitarrerna har överlag för kort klang"): a recorded-guitar note of a sixteenth or longer keeps ringing after its written length
   until the part's next note or chord (glide.js choke), as a guitarist lets the strings ring. Not: palm mutes, dead strums, choked chords (stabs, skanks, comping:
   e.dry, or shorter than a sixteenth), a song's own written notes, or a part whose Note length is set below 100 %. */
const CT=e=>(e.ct||0)/100; /* e.ct: the song's own tuning in cents: a band that plays along with recorded vocals is tuned to them (src/song.js) */
/* how sharp each note of the recorded choir tape is, in cents (measured 26 Dec, docs/sound-audit.md): chords sounded sour, neighbouring notes were up to 40 cents apart */
function tapeCents(id,m){const c=CAT[id]?.[S.snd[id]];return c?.mtron?CHOIRTUNE[c.mtron]?.[Math.round(m)]||0:0}
function gRing(id,e){return (!e.song||e.ring)&&!e.mute&&!e.chuck&&!e.dry&&e.d>=1&&(+(S.nlen||{})[RL(id)]||100)>=100}
function playEv(id,e,t,sd){PARK?.wake(id);quickKeys(id,false);[e,t]=humanEv(id,e,t);if(!e.pd&&S.ped)e=pedNote(id,e,t,sd);if(!e.so&&id!=='harp'&&!(id==='vox'&&VSOLO()&&!e.song)&&+(S.soct||{})[id])e={...e,so:1,n:e.n.map(m=>OCLAMP(m+12*S.soct[id]))}; /* octave up or down per part (the mixer's Octave picker): songs too, so the picker is always heard */
if(id==='vox'&&VSOLO()&&!e.song)e={...e,n:soloNotes(e.n,+(S.vparts||1)).map(m=>m+12*(+(S.soct||{}).vox||0))};if(e.pd&&!e.n?.length)return; /* an octave pedal with Dry at 0: only the octaves play */
 if(id==='harp'&&!e.l2&&!e.oc&&+S.loct)e={...e,oc:1,n:e.n.map(m=>OCLAMP(m+12*(+S.loct)))}; // lead octave (the mixer's Octave picker), a song's lead too; a song still gets no second lead or harmony in the app's key
 if(!e.o8&&e.n?.length){const f=fxSet(id)||{};[['octd',-12,7],['octu',12,8]].forEach(([k,d,vo])=>{const x=+f[k]||0;if(x>0)playEv(id,{...e,o8:1,l2:1,oc:1,so:1,vo,n:e.n.map(m=>m+d),v:e.v*x/100,v0:e.v,lv:x/100},t,sd)})} /* octaver: the same notes an octave down or up, blended in, played by the real instrument: a doubled line, not a synth */
 if(id==='bass'&&!SB('bass')&&CAT.bass[S.snd.bass]?.jb){const fx=CAT.bass[S.snd.bass].bfx;e.n.forEach(m=>JB.play(t,m+CT(e),e.d*sd,e.v0??e.v,fx,e.vo,e.lv));return} // recorded Jazz bass (after the octaver, which never reached it before)
 if(!e.song&&id==='harp'&&!e.l2&&(S.l2part||'same')==='same'&&S.lead2&&S.lead2!=='none'&&(CAT.harp[S.lead2]||mineOk(S.lead2))&&S.lead2!==S.snd.harp)withSnd('harp',S.lead2,()=>playEv(id,{...e,l2:1,v:e.v*.8,n:e.n.map(m=>m+12*(+S.l2oct||0))},t+.004,sd)); // a second lead instrument doubling the first
 if(!e.song&&id==='harp'&&S.lharm&&S.lharm!=='off'&&e.n.length===1&&!e.harm&&(SB('harp')||!isWindLead(CAT.harp[S.snd.harp],S.snd.harp)))e={...e,harm:1,n:[e.n[0],...HARM[S.lharm].map(k=>thDiat(e.n[0],k))]}; // harmony parts for the lead
 {const sy=SB(id);if(sy){bandOut(id);if(BSY.play(id,sy,e,t,sd))return}} /* this part is switched to a synth (hand-picked) */
 const ce=CAT[id]?.[S.snd[id]],gl=ce?.gl;if(e.chuck&&RL(id)==='gtr'){GL.chuck(id,t,e.v,ce?.eq);return} /* a dead strum: all strings muted, just the pick's chk */
 if(gl){const bd=e.n.length===1?gBend(id,e,e.d*sd):undefined,rk=id+(e.l2?':2':'')+(e.o8?':o'+e.vo:''),rg=gRing(id,e)?rk:0;GL.choke(rk,t);const [t0,g0]=STRUM(t,e.n.length,(e.mute?.5:1)*SG(),sd);(e.up?[...e.n].reverse():e.n).forEach((m,i)=>GL.play(gl,id,t0+i*g0,m+CT(e),e.mute?Math.min(.22,e.d*sd):e.d*sd,e.v*(RL(id)==='gtr'&&e.n.length>2?.7:1),ce.eq,e.mute,bd,rg));return}
 if(ce?.bb){if(e.n?.length)BBP.play(e,t,sd,ce.bb,bandOut(id));return} /* the big band horn section voices the chord across its players (src/bigband.js) */
 if(ce?.timp){if(!e.n?.length)return;const d=bandOut(id),L=e.d*sd,ns=[...e.n].sort((a,b)=>a-b),two=[ns[0],...ns.slice(1).filter(m=>((m-ns[0])%12+12)%12===7).slice(0,1)]; /* a timpanist has two sticks: the lowest note and its fifth */
  two.forEach((m,i)=>{if(ce.timp===2&&L>.7){TPI.roll(t,m,L-.1,e.v*.5,e.v*.9,bandOut(id));TPI.hit(t+L-.08,m,e.v,d,{})}else TPI.hit(t+i*.014,m,e.v*(i?.82:1),d,{dur:L})});return}
 if(RL(id)==='harp'&&isWindLead(ce,S.snd[id])){const m=Math.max(...e.n)-12*(ce.oct||0),nm=/Tenor/.test(S.snd[id])&&m>74?m-12:m;(e.song||id!=='harp'?[0]:[0,...(HARM[S.lharm]||[])]).forEach((k,vi)=>LDF(id).play(S.snd[id],ce,VSCO,t,k?thDiat(nm,k):nm,e.d*sd,e.v*(vi?.75:1),{bend:e.bend,voice:vi+(e.vo||0)}));return} // recorded wind, brass and strings played like a player would: legato, scoops, breath // recorded slide / steel / hollow-body guitar
 const d=bandOut(id);
 const cz=CAT[id]?.[S.snd[id]],sz=cz?.sfz;if(sz){const P=SFZ;if(!P.ready(sz)){P.load(sz,SFZL(cz));return}const gs=cz.local&&RL(id)==='gtr'&&e.n.length>1?STRUM(t,e.n.length,(e.mute?.5:1)*SG(),sd):null;(gs&&e.up?[...e.n].reverse():e.n).forEach((m,i)=>P.play(sz,gs?gs[0]+i*gs[1]:t+i*.004,SFZF(cz,m),e.d*sd*(gs&&e.mute?.35:1),Math.min(1,.25+e.v*.75),{dest:bandOut(id),gain:1.6,cents:(e.ct||0)-(cz.sharp||0)}));return} /* a recorded guitar from a downloaded library strums like the other guitars */ /* recorded Rhodes (jRhodes3, CC BY 4.0) */
 const tw=CAT[id]?.[S.snd[id]]?.tw;if(tw){e.n.forEach((m,i)=>organ(id,TW[tw],t+i*.002,m,e.d*sd,e.v));return} // tonewheel organ: modelled the way the real one works, sine tonewheels per drawbar
 const si=!own(id)&&getInst(id);
 if(si==='loading')return; // wait for the recording rather than play a synth stand-in
 if(si){const notes=e.up?[...e.n].reverse():e.n,spread=RL(id)==='gtr'&&!e.mute?SG()*(e.up?.7:1):0,bend=e.bend&&RL(id)==='harp'&&S.snd[id]==='Harmonica',horn=RL(id)==='harp'&&/sax|Trumpet/.test(S.snd.harp);
  notes.forEach((m,i)=>{const vel=Math.round(30+e.v*90*(notes.length>2&&id!=='bass'?.8:1)),dur=e.mute?Math.min(.12,e.d*sd):e.d*sd;
   const nm=(horn&&/Tenor/.test(S.snd.harp)&&m>62?m-12:m)-12*(CAT[id][S.snd[id]]?.oct||0); // archived Mellotron tapes are labelled 1-2 octaves low // keep tenor sax in its natural range
   if(id==='vox'&&S.vmode!=='solo'&&!CAT.vox[S.snd.vox]?.mtron)[[-9,.018],[8,.034]].forEach(([dt,dl])=>si.start({note:nm,velocity:Math.round(vel*.7),time:t+dl,duration:dur,detune:dt})); // two more singers, slightly off in pitch and timing: a choir, not a keyboard
   const [t0,g0]=spread?STRUM(t,notes.length,spread,sd):[t,0];const hd=si.start({note:nm,velocity:horn?Math.min(127,vel+10):vel,time:t0+i*g0,duration:horn?dur*1.08+.05:CAT[id][S.snd[id]]?.ring?Math.max(dur,2.5):dur,detune:(bend?-100:0)+(e.ct||0)-tapeCents(id,m),ampRelease:horn?.18:undefined});if(bend&&hd&&hd.glideTo)try{hd.glideTo(1,.14,t)}catch(x){}});return}
 if(!own(id))return; // never fake an instrument with a synth: stay silent until the recording loads
 if(own(id)){if(id==='vox'&&BSMP.vox){if(e.song){choirSmp(t,e.n,e.d*sd,e.v,d);return}const key=e.n.join(','),hold=(Math.max(e.d,16)+.5)*sd; /* your voice holds each chord calmly, like a pad: same chord = keep singing, new chord = a soft change */
  if(VPAD&&VPAD.key===key&&t<=VPAD.end+.3){VPAD.end=Math.max(VPAD.end,t+hold);VPAD.h.extend(VPAD.end);return}VPAD?.h.off(t+.05);VPAD={key,end:t+hold,h:choirSmp(t,e.n,hold,e.v,d)};return}if(BSMP[id])e.n.forEach((m,i)=>playSmp(id,t+i*(RL(id)==='gtr'?.01:0),m,e.d*sd,e.v*(e.n.length>2?.75:1)*(id==='vox'?1.8:1),d));return}
 const notes=e.up?[...e.n].reverse():e.n,spread=RL(id)==='gtr'&&!e.mute?SG()*(e.up?.7:1):0;
 notes.forEach((m,i)=>INST[id](t+i*spread,m,e.d*sd,e.v*(RL(id)==='gtr'?.8:1)*(notes.length>2&&id!=='bass'?.7:1),d,RL(id)==='gtr'?e.mute:e.bend))}
const REC={on:false,part:'harp',q:1,draw:null,L:0,fresh:new WeakMap()}; /* L = bars for a new recording (0 = 4), fresh = when a note was recorded, so it is not played twice */
let RBLANK=-1; /* sheet music window: the loop whose lead rests because you are writing on an empty sheet (-1 = none; never saved) */
function recPos(t){const sd=stepDur();return songPos*BL()+step-(nextT-t)/sd} // where in the loop a key was pressed, in 16ths
/* the Keyboard's own instrument (e.g. an organ on the Keyboard while the band's Keys stay a piano) and chords played as triplets (Dary, 20 Dec) */
const KBSLOT={lead:'harp',piano:'ep',guitar:'gtr',bass:'bass',choir:'vox'};
const mineOk=n=>/^Mine: /.test(n||'')&&!!MINE[n.slice(6)]; /* one of your own saved instruments */
const kbInstOk=(slot,n)=>!!(n&&(CAT[slot]?.[n]||mineOk(n))&&n!=='Your sample');
/* play one thing with another sound in a slot: your own instruments bring their recording along (Dary Dec 21: own instruments in every sound picker) */
function withSnd(slot,snd,f0){snd=still(slot,snd);const f=()=>asRec(slot,f0);const k=S.snd[slot],kb=BSMP[slot],mn=mineOk(snd),kl=S.sloop;S.snd[slot]=snd;if(mn){BSMP[slot]=MINE[snd.slice(6)];if(kl?.[slot])S.sloop={...kl,[slot]:''}}try{return f()}finally{S.snd[slot]=k;if(mn){S.sloop=kl;if(kb)BSMP[slot]=kb;else delete BSMP[slot]}}}
/* Keyboard loop (Dary, 20 Dec: "4, 8, 12 och 16 takters loop av spelad ton på klaviatur"): what you play on the Keyboard is recorded in time with the band
 from the next bar and repeats every 4, 8, 12 or 16 bars. Each press is kept with its instrument, chord and triplet setting, and played again through keyPlay. Saved in S.kl */
const KL=(()=>{let st='off',a0=0,ui=()=>{};const sd=()=>stepDur(),L=()=>(S.kl?.bars||4)*BL();
 const absNow=t=>songPos*BL()+step-(nextT-t)/sd();
 const qz=p=>{const q=+(S.kl?.q||0);return q?Math.round(p/q)*q:p};
 const K=()=>(S.kl=S.kl||{bars:4,ev:[],on:false,ph:0,q:0});
 const api={state:()=>st,rec:()=>st==='rec'||st==='dub'||st==='arm',
  take(m,t,v,o,h){const k=K(),Lst=k.L||L();let p=absNow(t)-a0;if(st==='arm'){if(p<-1)return h;st='rec';ui()}if(st==='rec')p=Math.max(0,p); /* a note a hair before bar 1 still counts as bar 1 */if(st==='rec'&&p>=Lst-.5)return h;
   const ph0=(((p%Lst)+Lst)%Lst),e={p:qz(ph0)%Lst,m,v:Math.round(v*100)/100,d:1,o:{snd:o.snd,chord:o.chord,trip:o.trip,tripR:window.__kbTripR||o.tripR||'8',inst:o.inst!==undefined?o.inst:window.__kbInst?.[o.snd||'lead']||'',...(o.poly?{poly:1,vk:o.vk||0}:{})}};(k.ev=k.ev||[]).push(e);
   return {off(t2){try{h?.off?.(t2)}catch(x){}e.d=Math.max(.25,Math.min(Lst,absNow(t2)-a0-p));save()}}},
  record(dub){const k=K();if(!playing)start();const now=absNow(ac.currentTime+.05),b=BL();
   if(dub&&k.ev?.length){st='dub';a0=k.ph;ui();return}k.L=L();k.ev=[];a0=Math.max(0,Math.ceil((now-.5)/b)*b);k.ph=a0%k.L;k.on=true;st='arm';ui()},
  stopRec(){if(st==='arm'||st==='rec'||st==='dub'){st=S.kl?.ev?.length?'play':'off';save();ui()}},
  toggle(){const k=K();k.on=!k.on;if(st!=='off'&&!k.on)st='off';save();ui()},
  clear(){const k=K();k.ev=[];k.on=false;st='off';save();ui()},
  bars(n){const k=K(),old=k.L||L();k.bars=n;const nl=n*BL();if(k.ev?.length&&nl!==old){if(nl>old){const ev=[];for(let o=0;o<nl;o+=old)k.ev.forEach(e=>{if(e.p+o<nl)ev.push({...e,p:e.p+o})});k.ev=ev}else k.ev=k.ev.filter(e=>e.p<nl)}k.L=nl;k.ph=(k.ph||0)%nl;save();ui()},
  quant(q){K().q=+q||0;save()},
  onUi(f){ui=f},
  /* called for every step the band schedules */
  step(t0){const k=S.kl;if(!k)return;const Lst=k.L||L(),abs=songPos*BL()+step;
   if(st==='arm'&&abs>=a0){st='rec';ui()}if(st==='rec'&&abs-a0>=Lst){st=k.ev?.length?'play':'off';if(st==='off')k.on=false;save();ui()}
   if(!k.on||!k.ev?.length)return;
   if(st==='arm'||st==='rec'||LVV==null&&secRest('harp',songPos)||spotRests(bandEv?.sp,'harp'))return; /* a song part where the melody rests rests the loop too */const lp=((abs-(k.ph||0))%Lst+Lst)%Lst,s=sd();
   for(const e of k.ev)if(e.p>=lp&&e.p<lp+1){const te=t0+(e.p-lp)*s;const h=keyPlay(e.m,te,e.v,{...e.o,kl:1});try{h?.off?.(te+e.d*s)}catch(x){}}},
  data(){const k=S.kl||{};return {ev:k.ev||[],L:k.L||L(),ph:k.ph||0,bl:BL(),on:!!(k.on&&k.ev?.length)}}, /* for Copy keyboard loop in the step sequencer (src/synth.js) */
  info(){const k=S.kl||{};return {st,bars:k.bars||4,n:k.ev?.length||0,on:!!k.on,q:k.q||0,bar:playing?Math.floor((((songPos*BL()+step-(k.ph||0))%(k.L||L()))+(k.L||L()))%(k.L||L())/BL())+1:0}}};
 return api})();
/* several keys held at once = a chord (Dary, 25 Dec: "tillåt att spela ackord på klaviaturen"). Winds, strings, lead guitars and basses are one-note players in the band,
 so every key held at the same time gets a player of its own (vk: the lowest free number, 0 = the first key). One key at a time sounds exactly as before */
const KVK=new Set();let KV=null;
function keyPlay(m,t,v,o={}){if(o.poly&&o.vk==null&&!o.raw&&!o.tripHit&&!o.kl){let k=0;while(KVK.has(k))k++;KVK.add(k);const h=keyPlay(m,t,v,{...o,vk:k});return {off(t2){KVK.delete(k);h?.off?.(t2)}}}
 if(!o.raw&&!o.tripHit&&!o.kl&&KL.rec())return KL.take(m,t,v,o,keyPlay1(m,t,v,o)); /* the keyboard loop records what you play (src: KL below) */return keyPlay1(m,t,v,o)}
function keyPlay1(m,t,v,o={}){if(o.trip&&o.trip!=='off'&&!o.raw&&!o.tripHit&&!window.__ideaArpOn?.())return kbTrip(m,t,v,o);
 const slot=KBSLOT[o.snd]||'harp',inst=o.inst!==undefined?o.inst:window.__kbInst?.[o.snd||'lead'];
 if(kbInstOk(slot,inst)&&(inst!==S.snd[slot]||SB(slot)))return withSnd(slot,inst,()=>keyPlay0(m,t,v,o)); /* swapped only while this key starts, so the band keeps its own sound */
 return keyPlay0(m,t,v,o)}
const TRIPR={'4':8/3,'8':4/3,'16':2/3,'32':1/3}; /* triplet note value -> length in sixteenths */
function kbTrip(m,t,v,o){const R=()=>stepDur()*(TRIPR[o.kl?o.tripR:(window.__kbTripR||o.tripR)]||TRIPR['8']),mode=o.trip;let r=R(); /* speed and tempo can change while you hold the key */ /* triplet eighths: three hits per beat, following the tempo */
 const ns=mode==='tripb'?chordNotes(m,o.chord&&o.chord!=='off'?o.chord:'song'):null,live=[];let k=0,next=t,on=true,timer=0;
 const hit=(tt,i)=>{const last=mode==='trip1'&&i===2,vel=v*(i%3===0?1:.8);
  const h=mode==='tripb'?keyPlay(ns[i%ns.length],tt,vel,{...o,raw:true,notes:[ns[i%ns.length]],tripHit:1}):keyPlay(m,tt,vel,{...o,tripHit:1});if(!h)return;
  const end=last?Infinity:tt+r*.85;if(!last)try{h.off?.(end)}catch(e){}live.push({h,end})};
 const run=()=>{if(!on){clearInterval(timer);return}const ahead=ac.currentTime+.08;while(on&&next<ahead){if(mode==='trip1'&&k>2){clearInterval(timer);return}const tt=next,i=k++;r=R();next+=r;(window.__kbCap||(f=>f()))(()=>hit(tt,i))}};
 hit(t,k++);next=t+r;timer=setInterval(run,20);
 const stop=t2=>{on=false;clearInterval(timer);live.forEach(x=>{if(x.end>t2)try{x.h.off?.(t2)}catch(e){}});live.length=0};
 return {off(t2){const w=(t2-ac.currentTime-.1)*1000;if(w>0)setTimeout(()=>stop(t2),w);else stop(t2)}}} /* a looped note lets go later: the triplets keep going until then */
/* a part only the keyboard plays has no other part to keep time with inside its channel: the two 6 ms waits that stand in for compressors that are off are taken out
   while you play, and come back when the band or a song uses the part. Changed only when the channel is silent (first key after a pause, or before the band's note), so nothing clicks */
const QK={};window.__keyDelay=()=>ac?{chain:(QK[kbSlot]?33:45)/1000,buf:ac.baseLatency||0,out:Math.max(ac.outputLatency||0,ac.baseLatency||0)}:null; /* what the keyboard's Key response shows: the way through the app (measured), the buffer and the output */
function quickKeys(id,on){if(!!QK[id]===on)return;QK[id]=on;FXS[id]?.cs?.quick(on);MX[id]?.cs?.quick(on)}
function keyPlay0(m,t,v,o={}){const k0=KV;if(o.poly)KV=o.vk||0;try{return keyPlayN(m,t,v,o)}finally{KV=k0}}
function keyPlayN(m,t,v,o={}){if(!o.raw&&window.__ideaKey){const r=window.__ideaKey(m,t,v,o);if(r)return r} /* one-finger chords and the arpeggiator (src/ideas.js) */
 const notes=o.raw&&o.notes?o.notes:chordNotes(m,o.chord);let rec=null;
 {const id=KBSLOT[o.snd]||'harp';if(!AC[id])bandOut(id);if(kbLive<Date.now())quickKeys(id,!(playing&&S.bon[id])&&!SONGSLOTS.has(id));if(QK[id]&&(o.raw||o.tripHit||o.kl))t+=.012} /* triplets, arpeggios and the keyboard loop keep time with the band, so they still wait */
 if(REC.on&&playing&&!o.noRec){const p=recPos(t),q=REC.q||1,qs=Math.round(p/q)*q;S.roll=S.roll||{};const L=S.roll[S.cur]=S.roll[S.cur]||{};const N=L[REC.part]=L[REC.part]||[],bl=BL(),nb=N.length?rollLen(N):REC.L||4,s0=rollBar(Math.floor(qs/bl),nb)*16+((qs%bl)+bl)%bl,oc=RL(REC.part)==='harp'?12*(+S.loct||0):0; /* the band adds the Lead octave when it plays the note, so it is taken off here */rec={p0:p,end:nb*16,notes:notes.map(n=>{const x={s:s0,m:n-oc,d:1,v:Math.round(v*100)/100};if(nb>4)x.L=nb;N.push(x);REC.fresh.set(x,t);return x})};REC.draw?.()}const slot={piano:'ep',guitar:'gtr',choir:'vox',bass:'bass'}[o.snd],hs=o.snd==='polyd'?(PD?[PD.play(notes,t,v)]:[]):o.snd==='juno'?(JD?[JD.play(notes,t,v,m)]:[]):o.snd==='obx'?(OB?[OB.play(notes,t,v)]:[]):o.snd==='montage'?(MT?[MT.play(notes,t,v)]:[]):ICK.has(o.snd)?(IC?[IC.play(o.snd,notes,t,v)]:[]):notes.map((n,i)=>slot?slotKey(slot,n,t+i*.008,v):leadKey(n,t+i*.008,v*(i?.8:1),i));return {off(t2){hs.forEach(h=>h?.off?.(t2));if(rec){const q=REC.q||1,d=Math.max(1,Math.round((recPos(t2)-rec.p0)/Math.max(1,q))*Math.max(1,q));rec.notes.forEach(x=>x.d=Math.min(rec.end-x.s,d));save();REC.draw?.()}}}}
/* string bends on the recorded guitars: a bend drawn in the piano roll (e.bend = 1 or 2 semitones) always plays; otherwise Lead > Bends decides.
 'style' keeps the old occasional bends and adds the melody's own bend marks; undefined = the guitar's own habit, 0 = no bends */
function gBend(id,e,L){if(id!=='harp'||e.mute)return undefined;if(typeof e.bend==='number')return e.bend?{a:e.bend}:0;const mode=S.gbend||'style',R=Math.random(),deep=(melProfile()[1]?.bend||0)>=.4;
 if(mode==='off')return 0;if(mode==='style')return e.bend&&L>.18?{a:deep?2:1}:undefined;
 if(mode==='often')return (e.bend||R<.5)&&L>.22?{a:R<.5?2:1}:0;
 if(mode==='blues')return (e.bend||R<.7)&&L>.2?{a:R<.25?1:2,wide:1}:{a:0,wide:1};
 if(mode==='pre')return (e.bend||R<.4)&&L>.3?{a:deep||R<.5?2:1,pre:1}:0;return undefined}
const synKey=(slot,m,t,v)=>{const sy=SB(slot);if(!sy)return null;kbLive=Date.now()+4000;kbSlot=slot;bandOut(slot);const h=BSY.key(slot,sy,m,t,v);return h&&{off(t2){kbLive=Date.now()+4000;h.off(t2)}}}; /* the keyboard on this part's own sound: the synth too, when the part is switched to one */
/* the keyboard through the pedalboard: octave pedals add their notes and the envelope filter opens on every key, as when the band plays (they only heard the band before) */
function keyPed(id,m,t,v,play){if(!pedList(id).length)return play(m,v);bandOut(id);const {dry,cp}=pedSplit(id,t,v,1);const hs=cp.map(([d,l,vo])=>play(m+d,v*l,vo,v,l));if(dry>.02)hs.push(dry<1?play(m,v*dry,undefined,v,dry):play(m,v));return {off(t2){hs.forEach(h=>typeof h==='function'?h(t2):h?.off?.(t2))}}}
const slotKey=(slot,m,t,v)=>keyPed(slot,m,t,v,(m2,v2,vo,v0,lv)=>slotKey0(slot,m2,t,v2,vo,v0,lv)),leadKey=(m,t,v,vi0=0,vi=KV?'v'+KV+'_'+vi0:vi0)=>keyPed('harp',m,t,v,(m2,v2,vo)=>leadKey0(m2,t,v2,vo?vi+'p'+vo:vi));
function slotKey0(slot,m,t,v,vo,v0,lv){const sk=synKey(slot,m,t,v);if(sk)return sk;if(own(slot))return smpKey(slot,m,t,v);const ce=CAT[slot]?.[S.snd[slot]];if(!(slot==='bass'&&ce?.jb)&&!ce?.gl)return pianoKey(m,t,v,slot); /* the keyboard plays any band slot with its real recording: Jazz bass and recorded guitars have their own players */
 kbLive=Date.now()+4000;kbSlot=slot;bandOut(slot);const keep=()=>{kbLive=Date.now()+4000};const h=ce.jb?JB.play(t,m,8,v0??v,ce.bfx,KV?'v'+KV+'_'+(vo||0):vo,lv):GL.play(ce.gl,slot,t,m,8,v,ce.eq,undefined,undefined,undefined,KV);return h?{off(t2){keep();h.off?.(t2)}}:null}
function pianoKey(m,t,v,slot='ep'){if(own(slot))return smpKey(slot,m,t,v);kbLive=Date.now()+4000;kbSlot=slot;bandOut(slot);const ce=CAT[slot][S.snd[slot]];if(ce?.timp)return TPI.hit(t,m,v,bandOut(slot),{});if(ce?.bb){BBP.play(E(0,[m],4,v),t,.25,ce.bb,bandOut(slot));return null}if(ce?.tw){const h=organ(slot,TW[ce.tw],t,m,30,v);return {off(t2){kbLive=Date.now()+4000;h.off(t2)}}}if(ce?.sfz){const h=SFZ.play(ce.sfz,t,SFZF(ce,m),30,Math.min(1,.25+v*.75),{dest:bandOut(slot),gain:1.6,load:SFZL(ce)});return h?{off(t2){kbLive=Date.now()+4000;h.off(t2)}}:null} /* the recorded Rhodes on the keyboard (it was silent there: Dary, 20 Dec) */const si=getInst(slot);if(!si||si==='loading')return null;const stop=si.start({note:m-12*(ce?.oct||0),velocity:Math.round(40+v*80),time:t});return {off(t2){kbLive=Date.now()+4000;try{typeof stop==='function'?stop(t2):stop?.stop?.(t2)}catch(e){}}}}
function leadKey0(m,t,v,vi=0){const sk=synKey('harp',m,t,v);if(sk)return sk;kbSlot='harp'; // play the Lead instrument from the on-screen or computer keyboard, even when Lead is off in the band
 kbLive=Date.now()+4000;bandOut('harp');const name=S.snd.harp,ce=CAT.harp[name];if(own('harp'))return smpKey('harp',m,t,v);if(!ce)return null;if(ce.timp)return TPI.hit(t,m,v,bandOut('harp'),{});if(ce.bb){BBP.play(E(0,[m],4,v),t,.25,ce.bb,bandOut('harp'));return null}
 const keep=()=>{kbLive=Date.now()+4000};
 if(ce.gl){const h=GL.play(ce.gl,'harp',t,m,8,v,ce.eq,undefined,undefined,undefined,KV);return {off(t2){keep();h?.off?.(t2)}}}
 if(isWindLead(ce,name)){const h=LD.play(name,ce,VSCO,t,m-12*(ce.oct||0),8,v,{voice:'k'+vi});return {off(t2){keep();h?.off?.(t2)}}}
 const si=getInst('harp');if(!si||si==='loading')return null;const stop=si.start({note:m-12*(ce.oct||0),velocity:Math.round(40+v*80),time:t});return {off(t2){keep();try{typeof stop==='function'?stop(t2):stop?.stop?.(t2)}catch(e){}}}}
const isWindLead=(c,n)=>!!c&&!c.pl&&(c.pipes||c.vsco||/^Aerophones/.test(c.vcsl||'')); // blown and bowed leads get the player engine; struck ones (bells, vibes) ring on their own
let ORB=null;const orchOut=()=>{if(!ORB){ORB=ac.createGain();ORB.gain.value=.7; /* +6 dB (Dec 12): the orchestra peaked about 7 dB below the band */
 const hs=ac.createBiquadFilter();hs.type='highshelf';hs.frequency.value=4500;hs.gain.value=-6;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=11000;lp.Q.value=.5;const lm=ac.createBiquadFilter();lm.type='peaking';lm.frequency.value=2800;lm.Q.value=1.2;lm.gain.value=-2.5; /* soften the bright, close-miked edge of the samples: an orchestra heard from the hall, not from the bow */
 ORB.connect(lm);lm.connect(hs);hs.connect(lp);lp.connect(out);
 const L=Math.round(ac.sampleRate*2.8),ir=ac.createBuffer(2,L,ac.sampleRate),pre=Math.round(ac.sampleRate*.028);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=pre;i<L;i++){const k=(i-pre)/ac.sampleRate,a=.62+.3*Math.min(1,k/.8);y=a*y+(1-a)*(Math.random()*2-1);d[i]=y*Math.exp(-k*2.4)*(i<pre+ac.sampleRate*.08?(i-pre)/(ac.sampleRate*.08):1)}}
 const hall=ac.createConvolver();hall.buffer=ir;const sd=ac.createGain();sd.gain.value=.55;lp.connect(sd);sd.connect(hall);hall.connect(out)}return ORB}; /* the symphony orchestra: its own bus, warm and in a long concert-hall reverb */ /* the symphony orchestra: its own bus in a concert-hall reverb */
let LOCAL={};localLibraries().then(f=>{LOCAL=f;if(Object.values(f).some(Boolean))console.info('Pulse 16 local libraries',f)}); /* full sample libraries on this computer (public/local-samples) */
const SFZ=createSfzPlayer({ctx:()=>ac,dest:()=>orchOut()});const SFZL=c=>({keys:c?.fold?[c.fold[0]+5,c.fold[0]+12,c.fold[1]-5]:[36,48,60,72,84],near:1,rest:!!c?.sfzAll,ext:c?.sfzExt,rr:c?.sfzRR});const SFZF=(c,m)=>{const F=c?.fold;if(!F)return m;while(m<F[0])m+=12;while(m>F[1])m-=12;return m}; /* fold: the notes the instrument really has (bells, glockenspiel), octaves folded in */ /* a recorded keyboard from an SFZ library: five notes first, the nearest of them stands in for a note not fetched yet; sfzAll = small library, the rest follows in the background (the Greg Sullivan e-pianos, 23 Dec) */
const VPO_DIR='local-samples/VPO3/Virtual-Playing-Orchestra3/';
const VPO={'Violins (section)':['Strings/1st-violin-SEC-sustain.sfz','Strings/1st-violin-SEC-staccato.sfz'],'Violas (section)':['Strings/viola-SEC-sustain.sfz','Strings/viola-SEC-staccato.sfz'],
 'Cellos (section)':['Strings/cello-SEC-sustain.sfz','Strings/cello-SEC-staccato.sfz'],'Contrabass (arco)':['Strings/bass-SEC-sustain.sfz','Strings/bass-SEC-staccato.sfz'],
 'Violin':['Strings/1st-violin-SOLO-sustain.sfz','Strings/1st-violin-SOLO-staccato.sfz'],'French horn':['Brass/french-horn-SEC-sustain.sfz','Brass/french-horn-SEC-staccato.sfz'],
 'Trumpet':['Brass/trumpet-SOLO-sustain.sfz','Brass/trumpet-SOLO-staccato.sfz'],'Trombone':['Brass/trombone-SEC-sustain.sfz','Brass/trombone-SEC-staccato.sfz'],'Tuba':['Brass/tuba-SOLO-sustain.sfz','Brass/tuba-SOLO-staccato.sfz'],
 'Flute':['Woodwinds/flute-SOLO-sustain.sfz','Woodwinds/flute-SOLO-staccato.sfz'],'Clarinet':['Woodwinds/clarinet-SOLO-sustain.sfz','Woodwinds/clarinet-SOLO-staccato.sfz'],'Oboe':['Woodwinds/oboe-SOLO-sustain.sfz','Woodwinds/oboe-SOLO-staccato.sfz'],
 timp:['Percussion/timpani-hit.sfz']}; /* Virtual Playing Orchestra: real sections, sustain and staccato */
const vpoOn=name=>LOCAL.vpo&&VPO[name];
let PARTG={};function partOut(k){if(!k)return orchOut();let g=PARTG[k];if(!g){g=ac.createGain();g.connect(orchOut());PARTG[k]=g}return g} /* one fader per orchestra part in the song mixer */
function vpoPlay(name,m,t,d,v,out){const [sus,stc]=VPO[name].map(f=>VPO_DIR+f),short=stc&&d!=null&&d<.3,url=short?stc:sus;if(!SFZ.ready(url)){SFZ.load(url);if(SFZ.failed(url))return false;return true}
 const str=/section|Viol|Cello|Contrabass/.test(name),long=d!=null&&d>=.5; /* velocity picks the library's dynamic layer; loudness changes gently, like players do, not 12 dB per accent */
 return !!SFZ.play(url,t,m,short?null:d+(str&&!short?.06:0),v,{veltrack:30,gain:.55+.45*v,att:short||name==='timp'?undefined:str?(long?.13:.08):.06,rel:short||name==='timp'?undefined:str?(long?1.1:.6):.5,dest:out||orchOut()})}
const ORC=initLead({ctx:()=>ac,dest:()=>orchOut(),status:(n,t)=>{loadMsg['orch:'+n]=t;sstatus()},own:()=>null});
const BBP=initBigBand({ctx:()=>ac,dest:()=>out}),TPI=initTimpani({ctx:()=>ac}); /* the big band section and the timpani: recorded players only, silent until loaded */
/* Timpani in the drums (Drums > Timpani, Dary 20 Dec "saknar pukor"): hits on the one, real recorded rolls into each new 8-bar phrase, or the toms played as timpani tuned to the chord. Through the low tom's channel, so its fader and mute work */
const TMODE=()=>S.timp&&S.timp!=='off'?S.timp:null,TGAIN=1.2; /* measured: toms as timpani play within 1 dB of the kit's toms */
function timpRoot(bar,fifth){const c=chordAt(bar)||{r:0};return lowIn((barKey(bar)+c.r+(fifth?7:0))%12,41)}
function timpTom(i,t,vel){const md=TMODE();if(md!=='toms'&&md!=='all')return false;const id=TRACKS[i].id;if(id!=='lt'&&id!=='ht')return false;TPI.hit(t,timpRoot(songPos,id==='ht'),Math.min(1,vel*.95),dkOut(i),{gain:TGAIN*(S.vol[i]/100)**1.5,dur:.9});return true}
function timpStep(st,bar,t){const md=TMODE();if(!md||md==='toms'||S.dmute||!drumBus)return;if(!(S.vol[TIX.lt]>0))return;{const d=dmx('lt');if(d.m||(dSoloAny()&&!d.s))return}
 const sd=stepDur(),o=dkOut(TIX.lt),g=TGAIN*(S.vol[TIX.lt]/100)**1.5,arc=.6+.4*dynArc(bar),B=BL(),hits=md!=='rolls',rolls=md!=='hits';
 if(st===0){const p=chordAt(bar-1),c=chordAt(bar),chg=!p||!c||p.r!==c.r||barKey(bar-1)!==barKey(bar);
  if(rolls&&bar%8===0&&bar>0)TPI.hit(t,timpRoot(bar),.95*arc,o,{gain:g}); /* the roll lands on the one of the new phrase */
  else if(hits&&(bar%4===0||chg))TPI.hit(t,timpRoot(bar),(bar%4===0?.8:.6)*arc,o,{gain:g,dur:B*sd*(bar%4===0?1:.5)})}
 if(hits&&st===B/2&&bar%4===3&&!(rolls&&bar%8===7))TPI.hit(t,timpRoot(bar,1),.55*arc,o,{gain:g,dur:B/2*sd*.6}); /* the fifth before the turn */
 if(rolls&&bar%8===7&&st===B/2)TPI.roll(t,timpRoot(bar+1),B/2*sd,.3,.88,o,{gain:g,cut:1})} /* a roll swelling over the last half bar into the next phrase */
const TIMP={b:[],loading:null,KEYS:[41.5,46.8,49.5,52.4,61.3]}; /* VSCO timpani, 5 drums; their pitches measured from the recordings */
function timpLoad(){if(TIMP.loading||!ac)return;TIMP.loading=Promise.all([1,2,3,4,5].map(async i=>{for(let k=0;k<3;k++){try{const r=await fetch(`https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/Percussion/Timpani/Timpani${i}_Hit_v3_rr1_Sum.wav`);if(r.ok){TIMP.b[i-1]=await ac.decodeAudioData(await r.arrayBuffer());return}}catch(e){}await new Promise(z=>setTimeout(z,1200))}}))}
function timpHit(t,m,v){if(!ac)return;timpLoad();while(m>58)m-=12;while(m<40)m+=12;let j=-1;TIMP.KEYS.forEach((k,i)=>{if(TIMP.b[i]&&(j<0||Math.abs(k-m)<Math.abs(TIMP.KEYS[j]-m)))j=i});if(j<0)return;
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=TIMP.b[j];s.detune.value=(m-TIMP.KEYS[j])*100;g.gain.value=.25+.75*v;s.connect(g);g.connect(orchOut());s.start(t);s.stop(t+4)}
let SY=null,OUT=null,PD=null,JD=null,OB=null,MT=null,IC=null,SYAPI=null,VDR=null;const LD=initLead({ctx:()=>ac,dest:()=>bandOut('harp'),status:(n,t)=>{loadMsg['lead:'+n]=t;sstatus()}});const LD2=initLead({ctx:()=>ac,dest:()=>bandOut('harpb'),status:(n,t)=>{loadMsg['lead2:'+n]=t;sstatus()}}),LDX={},LDF=id=>id==='harpb'?LD2:XIDS.includes(id)?(LDX[id]||=pipeWrap(initLead({ctx:()=>ac,dest:()=>bandOut(id),status:(n,t)=>{loadMsg[id+':'+n]=t;sstatus()}}))):LD;const pipeCtx=()=>PRESETS[S.genre]?.g==='Pipe band'||(!!window.__p16pipeSong&&SONGSLOTS.size>0);function pipeWrap(L){const p0=L.play;L.play=(n,c,v,t,m,d,vel,o={})=>p0(n,c,v,t,m,d,vel,c?.pipes?{...o,pipe:pipeCtx(),tonic:SONGSLOTS.size>0&&window.__p16songKey!=null?window.__p16songKey:S.key}:o);return L};[LD,LD2].forEach(pipeWrap); /* bagpipe: real pipe tuning and drones in pipe band music, concert pitch without drones everywhere else */const JBX={},BASSLBL={bassround:'Finger bass (round)',bassflat:'Flatwound bass',bassflat6:'Flatwound bass, six strings',bassfinger:'Finger bass',bassfdrive:'Finger bass (driven)',basspick:'Picked bass',basspdrive:'Picked bass (driven)',basspmute:'Picked bass (palm muted)'};const jbSet=k=>({base:`${import.meta.env.BASE_URL}samples/${k}/`,roots:Object.fromEntries([...Array(28)].map((_,i)=>['m'+(28+i),28+i])),file:(lay,n,rr)=>`${n}_${lay}_rr${rr}.ogg`});const JB1=initJBass({ctx:()=>ac,dest:fx=>fx?(JBX[fx]||=bassOut('bass',fx)):bandOut('bass'),status:t=>{loadMsg.jbass=t;sstatus()},own:'jb:1'}),JB2=initJBass({ctx:()=>ac,dest:fx=>JBX[fx||'studio']||=bassOut('bass',fx||'studio'),status:t=>{loadMsg.rbass=t;sstatus()},own:'jb:2',...jbSet('rockbass'),label:'Rock bass'}),JBN={},JBP=k=>JBN[k]||=initJBass({ctx:()=>ac,dest:fx=>JBX[fx||'studio']||=bassOut('bass',fx||'studio'),status:t=>{loadMsg['bass:'+k]=t;sstatus()},own:'jb:'+k,...jbSet(k),label:BASSLBL[k]||'Bass'}), /* the recorded basses of 20 Dec (Karoryfer Black And Blue Basses, CC0; tools/bass-samples.py): one file per semitone, same layout as the Rock bass */JB={play:(...a)=>JBC().play(...a),load:()=>JBC().load(),ready:()=>JBC().ready()},JBY=j=>j===2?JB2:typeof j==='string'?JBP(j):JB1,JBC=()=>JBY(CAT.bass[S.snd.bass]?.jb); /* JB2: the Rock bass of the approved demo (20 Dec), one recording per semitone at its real pitch */const GLPK={};const GL=initGlide({ctx:()=>ac,dest:(eq,id='harp')=>eq?(GLPK[id+eq]||=pickupOut(id,eq)):bandOut(id),status:t=>{loadMsg.glide=t;sstatus()}});
/* 'rjs', 'rjs-mid', 'rjs-short': the real-legato lead (src/rjslead.js) behind the same calls as the other guitars */
const RJ=initRjsLead({ctx:()=>ac,dest:id=>bandOut(id),status:t=>{loadMsg.rjs=t;sstatus()},data:RJSDATA}),RJK=k=>k==='rjs'?'long':k==='rjs-mid'?'mid':k==='rjs-short'?'short':null;
{const P0={play:GL.play,load:GL.load,ready:GL.ready,kind:GL.kind,choke:GL.choke,damp:GL.damp,loadMuted:GL.loadMuted};
 GL.play=(k,id,t,m,d,v,eq,mute,bend,ring,kv)=>RJK(k)?RJ.play(id,t,m,d,v,bend,RJK(k)):P0.play(k,id,t,m,d,v,eq,mute,bend,ring,kv);
 GL.load=k=>RJK(k)?RJ.load():P0.load(k);GL.ready=k=>RJK(k)?RJ.ready():P0.ready(k);GL.kind=k=>RJK(k)?'rjs':P0.kind(k);
 GL.choke=(key,t)=>P0.choke(key,t);GL.damp=(...a)=>{RJ.damp();return P0.damp(...a)};GL.loadMuted=k=>RJK(k)?null:P0.loadMuted(k)}
/* ---------- tonewheel organ: nine drawbars of sine tonewheels, key click, percussion, rotary speaker ---------- */
// drawbars 16' 5 1/3' 8' 4' 2 2/3' 2' 1 3/5' 1 1/3' 1'  = harmonics 1 3 2 4 6 8 10 12 16 of the 16' wheel
const TW={jazz:{bars:'888000000',perc:3,click:.5,rot:'slow',drive:.15},gospel:{bars:'888800008',perc:0,click:.6,rot:'fast',drive:.3},rock:{bars:'888888888',perc:0,click:.7,rot:'fast',drive:.75},ballad:{bars:'008600000',perc:0,click:.25,rot:'slow',drive:0},blues:{bars:'888800000',perc:0,click:.65,rot:'fast',drive:.35},soul:{bars:'838000000',perc:3,click:.55,rot:'slow',drive:.2},jazzc:{bars:'888000000',perc:3,click:.45,rot:'stop',drive:.12,vc:1},full:{bars:'888888888',perc:0,click:.8,rot:'fast',drive:1,lv:.55}};
const TWH=[1,3,2,4,6,8,10,12,16],TWW={},ROT={};
function twWave(bars){if(TWW[bars])return TWW[bars];const n=17,re=new Float32Array(n),im=new Float32Array(n);
 [...bars].forEach((c,i)=>{const lv=+c;if(lv)im[TWH[i]]+=10**((lv-8)*3/20)}); // each drawbar step is about 3 dB
 im[1]+=.004;im[2]+=.003;im[3]+=.002; // a little tonewheel leakage, like the real generator
 return TWW[bars]=ac.createPeriodicWave(re,im,{disableNormalization:false})}
/* the recorded Hammond: speaker speed and how hard its tube amp is driven. Low on purpose: chords through a driven amp turn rough */
const HROT={jazz:{rot:'slow',drive:0},gospel:{rot:'fast',drive:.1},rock:{rot:'fast',drive:.7},ballad:{rot:'slow',drive:0},blues:{rot:'fast',drive:.2},soul:{rot:'slow',drive:0}};
/* the organ's own rotary speaker steps aside when its amp has a cabinet of its own (another rotary speaker, a rock stack): two speakers after each other is not what anyone picked */
function rotBypass(id,r=ROT[id]){if(!r)return;const off=!!cabOf(id);if(!!r.off===off)return;const t=ac.currentTime,first=!r.by;if(first){if(!off)return;r.wet=ac.createGain();r.by=ac.createGain();r.by.gain.value=0;const d=bandOut(id);r.inp.disconnect(r.drv);r.inp.connect(r.wet);r.wet.connect(r.drv);if(r.vcg){r.vcg.disconnect();r.vcg.connect(r.wet)}r.inp.connect(r.by);r.by.connect(d)}
 r.off=off;for(const [g,v] of [[r.by.gain,off?.8:0],[r.wet.gain,off?0:1]]){g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.015)}}
function rotary(id,speed,to){let r=ROT[id]; /* to: where it plays, when it is an amp's cabinet instead of the organ's own speaker */
 if(!r){const dst=to||bandOut(id),inp=ac.createGain(),lo=filt('lowpass',800),hi=filt('highpass',800),drv=ac.createWaveShaper(),dl=ac.createDelay(.02),pan=ac.createStereoPanner(),am=ac.createGain(),
   lfo=ac.createOscillator(),ld=ac.createGain(),lp=ac.createGain(),la=ac.createGain(),lfoL=ac.createOscillator(),lpL=ac.createGain(),panL=ac.createStereoPanner();
  drv.oversample='4x';lfo.frequency.value=.8;lfoL.frequency.value=.65; /* slow before they are wired: the no-synth guard cuts an oscillator that is still at its 440 Hz start value, and the speaker stood still */
  inp.connect(drv);dl.delayTime.value=.001;lfo.connect(ld);ld.gain.value=.0004; /* a horn of about 15 cm: 0.4 ms nearer and further away */ld.connect(dl.delayTime);lfo.connect(lp);lp.gain.value=.6;lp.connect(pan.pan);lfo.connect(la);la.gain.value=.25;la.connect(am.gain);am.gain.value=.8;
  chain(drv,hi,dl,am,pan,dst);lfoL.connect(lpL);lpL.gain.value=.35;lpL.connect(panL.pan);chain(drv,lo,panL,dst);lfo.start();lfoL.start(); // horn and drum spin at different speeds
  r=ROT[id]={inp,drv,lfo,lfoL,speed:null,drive:-1}}
 if(!r.vcg){const vd=ac.createDelay(.01),vo=ac.createOscillator(),vg=ac.createGain();vd.delayTime.value=.0012;vo.frequency.value=6.9;vg.gain.value=.0006;vo.connect(vg);vg.connect(vd.delayTime);vo.start();r.vcg=ac.createGain();r.vcg.gain.value=0;chain(r.inp,vd,r.vcg,r.drv)} /* chorus scanner: the organ's own pitch-wobbling chorus, mixed with the dry tone */
 if(r.speed!==speed){const fast=speed==='fast',stop=speed==='stop',t=ac.currentTime;r.lfo.frequency.setTargetAtTime(stop?.0001:fast?6.8:.8,t,fast?.7:1.4);r.lfoL.frequency.setTargetAtTime(stop?.0001:fast?5.9:.65,t,fast?1.6:2.4);r.speed=speed} /* stop: the rotors coast to a halt, a straight organ sound */ // the horn spins up faster than the heavy drum
 return r}
function rotFor(id,p){const r=rotary(id,S.rot&&S.rot!=='preset'?S.rot:p.rot);rotBypass(id,r);r.vcg&&(r.vcg.gain.value=p.vc?.55:0);
 if(r.drive!==p.drive){const k=1+p.drive*6,c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(k*x)/Math.tanh(k)}r.drv.curve=c;r.drive=p.drive}
 return r}
function organ(id,p,t,m,dur,v){const r=rotFor(id,p);
 const f=mf(m),o=ac.createOscillator(),g=ac.createGain(),end=t+dur+.03;o.setPeriodicWave(twWave(p.bars));o.frequency.value=f/2;
 const lvl=.16*(.7+.3*v)*(p.lv||1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.005);g.gain.setValueAtTime(lvl,t+dur);g.gain.linearRampToValueAtTime(0,end);
 chain(o,g,r.inp);o.start(t);o.stop(end+.02);const H={off(t2){g.gain.cancelScheduledValues(t2);g.gain.setValueAtTime(lvl,t2);g.gain.linearRampToValueAtTime(0,t2+.03);try{o.stop(t2+.06)}catch(e){}}};
 if(p.perc){const po=ac.createOscillator(),pg=ac.createGain();po.type='sine';po.frequency.value=f*(p.perc===3?3:2)/1;pg.gain.setValueAtTime(lvl*.9,t);pg.gain.exponentialRampToValueAtTime(.0001,t+.35);chain(po,pg,r.inp);po.start(t);po.stop(t+.4)} // percussion: a fast-decaying 2nd or 3rd harmonic
 if(p.click){const n=noise(t),cg=ac.createGain(),bp=filt('bandpass',2400+Math.random()*1500,.8);cg.gain.setValueAtTime(lvl*p.click*.6,t);cg.gain.exponentialRampToValueAtTime(.0001,t+.012);chain(n,bp,cg,r.inp)} // key click from the contacts
 return H}
function bandStep(step,t,bar,T0){PBAR=bar;{const o=lockOff(t);if(o)t=Math.max(ac.currentTime+.002,t+o)}if(SY&&!SPSNAP&&S.band&&BAND.some(b=>b.id!=='bass'&&S.bon[b.id])){ /* never while you listen to a sound preset: only the recorded band */ // the Oscillator never plays over a band set to bass only
const k=barKey(bar),k0=S.key;let c;S.key=k;try{c=chordAt(bar)}finally{S.key=k0}SY.step(step,t,bar,{pc:(k+c.r)%12,ints:Q[c.q]},stepDur())} /* in the theme's key, like the band */
 if(!S.band)return;
 if(!bandEv||bandEv.bar!==bar){bandEv=bandBar(bar);spotOut(bandEv.sp,t);if(bandBus&&step===0){const g=.5*SWELL*(S.blive===false?1:dynArc(bar)**1.5);bandBus.gain.setTargetAtTime(g,t,.6);if(drumBus&&!inSolo(bar))drumBus.gain.setTargetAtTime(dG()*(.4+.6*SWELL)*(S.blive===false?1:.5+.5*dynArc(bar)),t,.5)}} /* the whole band swells and falls back over each phrase */
if((inSolo(bar)&&(S.sband===false||SOLO.type==='call'&&(bar-SOLO.from)%2===0))||S.song&&S.useArr&&S.arr?.length&&SEQ()[bar%SEQ().length].name==='Drum solo')return; // the band rests while the drummer solos
 const BAR=bar,sd1=stepDur(),each=(id,fn)=>{const T=timeOf(id);if(!T)return fn(step,bar,t,sd1,bandEv.ev);
  ownSteps(T,step,bar,T0,(k,b,tt)=>{let x=swung(k,tt,sd1/T.f);if(T.f===1){const o=lockOff(x-T.d*sd1);if(o)x=Math.max(ac.currentTime+.002,x+o)}PBAR=b;try{fn(k,b,x,sd1/T.f,b===BAR?bandEv.ev:offEv(b,BAR))}finally{PBAR=BAR}})}, /* a part at a tempo or place of its own plays the step its own clock has come to */
  off=(id,bar,step)=>LOFF(id,LV()?BAR:bar+step/BL());
 each('harp',(step,bar,t,sd0,EV0)=>{if(S.bon.harp&&!sloop('harp')&&!off('harp',bar,step)&&(()=>{const z=LV()?null:TLS('harp',bar+step/BL());H2=z?{ev:offEv(z[0],BAR).harp2||[],st:z[1]}:{ev:EV0.harp2||[],st:step};return H2.ev.length})())H2.ev.forEach(e=>{if(e.s===H2.st&&(CAT.harp[S.lead2]||mineOk(S.lead2)))withSnd('harp',S.lead2,()=>playEv('harp',{...e,l2:1,oc:1,n:e.n.map(m=>m+12*(+S.l2oct||0))},t,sd0))})});
 const liAt=pos=>LV()?.loop()??(S.song&&chainIdx().length?chainIdx()[pos%chainIdx().length]:S.cur);
 if(step===0)loopStep(t,sd1,bar);
 BAND.forEach(b=>each(b.id,(step,bar,t,sd,EV0)=>{const li=liAt(bar),pos=bar;if(!S.bon[b.id]||sloop(b.id)||off(b.id,bar,step))return;const z=LV()?null:TLS(b.id,bar+step/BL()),cb=z?z[0]:bar,cs=z?z[1]:step,EV=z?offEv(cb,BAR):EV0,lic=z?(S.song&&chainIdx().length?chainIdx()[((cb%chainIdx().length)+chainIdx().length)%chainIdx().length]:S.cur):LV()?.loop(b.id)??li,posb=z?cb:pos; /* a pasted block plays the bars it was copied from */
  const sp=bandEv.sp;if(!z&&spotRests(sp,b.id))return;const rn=!z&&spotSolo(sp,b.id)?null:S.roll?.[lic]?.[b.id]; /* a solo takes the drawn part's place for its bars */if(rn&&rn.length){const tv=thRoll(b.id,rn,z?cb:bar,EV);if(tv){tv.forEach(e=>{if(Math.floor(e.s+1e-6)===cs)playEv(b.id,e,t+(e.s-cs)*sd,sd)});return}const P0=rollBar(posb,rollLen(rn))*16+cs,G=new Map();for(const n of rn)if(n.s>=P0&&n.s<P0+1&&!(ac.currentTime-REC.fresh.get(n)<.5)){if(!G.has(n.s))G.set(n.s,[]);G.get(n.s).push(n)}G.forEach((at,s)=>playEv(b.id,E(step,thRollFit(at.map(n=>n.m),posb,cs),Math.max(...at.map(n=>n.d)),Math.max(...at.map(n=>n.v??.7)),at.some(n=>n.b)?{bend:Math.max(...at.map(n=>n.b||0))}:{}),t+(s-P0)*sd,sd));return}if(b.id==='harp'&&RBLANK===lic)return; /* notes that start together are one chord: one strum, one hand on the keys */ // your own drawn part replaces the band's
  ((z?null:lvEv(b.id,bar))||EV[b.id]||[]).forEach(e=>{if(Math.floor(e.s+1e-6)===cs)playEv(b.id,e,t+(e.s-cs)*sd,sd)})}));
}
function audition(id,full){initAudio();ac.resume();
 if(!SB(id)){const nm=S.snd[id],c=CAT[id]?.[nm];const wait=!own(id)&&c&&((c.bb&&!BBP.ready(c.bb))||(c.timp&&!TPI.ready())||(c.jb&&!JB.ready())||(c.gl&&!GL.ready(c.gl))||(RL(id)==='harp'&&isWindLead(c,nm)&&!LDF(id).ready(nm)));if(wait){if(c.bb)BBP.load(c.bb);if(c.timp)TPI.load();if(c.jb)JB.load();if(c.gl)GL.load(c.gl);if(RL(id)==='harp'&&isWindLead(c,nm))LDF(id).load(nm,c,VSCO);const t0=Date.now(),poll=()=>{if(S.snd[id]!==nm||Date.now()-t0>20000)return;const ok=(c.bb?BBP.ready(c.bb):1)&&(c.timp?TPI.ready():1)&&(c.jb?JB.ready():1)&&(c.gl?GL.ready(c.gl):1)&&(RL(id)==='harp'&&isWindLead(c,nm)?LDF(id).ready(nm):1);if(ok)audition(id,full);else setTimeout(poll,200)};setTimeout(poll,200);return}} /* recorded basses, guitars and horns: the preview waits until the recording is in, so you always hear the sound you picked */
 if(!SB(id)&&!own(id)&&getInst(id)==='loading'){const x=INSTS[id+':'+S.snd[id]],want=S.snd[id];x?.inst?.ready.then(()=>{if(S.snd[id]===want)audition(id,full)}).catch(()=>{});return}
 const ev0=bandBarA(0).ev,ev=ev0[id]||(EXTRA(id)?part2(id,ev0[RL(id)]||[]):[]),t=ac.currentTime+.02,sd=60/S.bpm/4;const save=S.bon[id];S.bon[id]=true;
 const list=(ev.length?ev:[E(0,[60],4,.6)]).slice(0,full?999:4);list.forEach(e=>playEv(id,e,t+(e.s-list[0].s)*sd,sd));S.bon[id]=save;if(!save)setTimeout(()=>bandOut(id),2000)}

/* ---------- recorded samples (smplr) ---------- */
const KITLIST={'Studio drums':'virtuosity','Studio drums II':'smdrums','Rock studio kit (DRS)':'drsst','Rock kit (DRS)':'drs','Studio kit (Naked)':'naked','Big Rusty rock kit':'rusty','Vintage kit (Unruly)':'unruly','Heavy 4-piece kit':'heavy','Small acoustic kit':'acoustic','Tattoo drums':'tattoo','TR-808':'roland-tr-808','TR-909':'roland-tr-909','TR-707':'roland-tr-707','TR-606':'roland-tr-606','LinnDrum':'linn-lm-2','Oberheim DMX':'oberheim-dmx','SP-12':'emu-sp-12'};
const ACOUSTIC={kick:'kick',snare:'snare',clap:'clap',ch:'hihat-closed',oh:'hihat-open',lt:'tom-low',ht:'tom-high',cb:'cowbell',rim:'rim',sh:'shaker',ride:'ride',crash:'crash',conga:'conga'};
const DMAP={kick:['kick','bass-drum','bassdrum','bd'],snare:['snare','sd'],clap:['clap'],ch:['closed','chh','hh-c','hihat','hi-hat','hh'],oh:['open','ohh','hh-o'],lt:['low-tom','tom-low','lo-tom','tom-l','tom-1','tom','lt'],ht:['high-tom','hi-tom','tom-high','tom-h','tom-3','tom-2','ht','mt'],cb:['cowbell','bell','cb'],rim:['rim','rs','stick','clave'],sh:['shaker','maraca','cabasa','tamb'],ride:['ride','cymbal','cym'],crash:['crash','cymbal','cym'],conga:['conga','bongo','perc']};
function buildMap(groups){const g=groups.map(x=>x.toLowerCase()),m={};
 for(const id in DMAP){for(const kw of DMAP[id]){const i=g.findIndex(x=>x.includes(kw)&&!(id==='ch'&&x.includes('open'))&&!(id==='lt'&&/hi|high/.test(x))&&!(id==='ride'&&x.includes('crash'))&&!(id==='crash'&&x.includes('ride')));if(i>=0){m[id]=groups[i];break}}}
 if(m.lt&&m.lt===m.ht){const toms=groups.filter(x=>/tom/i.test(x));if(toms.length>1){m.lt=toms[0];m.ht=toms[toms.length-1]}}return m}
let DK=null;
/* How the drums are miked (src/drummics.js): S.mic {v:2, set, close, oh, room}. Kits with their own microphone recordings play those (studioHit); on a ready mix, and for a
   room nobody recorded, the drum bus gets imitated mics. Nothing picked = the ready mix straight through, as before */
let MICB=null,DRM=null;const kitSrc=()=>KITLIST[S.kit]||'';
function micSync(){if(ac&&MICB&&drumBus){const src=kitSrc(),v=micVals(S.mic,src),c=micCaps(src),g=k=>v&&!v.old&&c[k]!=='rec'?micG(v[k]):k==='close'?1:0,o={close:g('close'),oh:g('oh'),room:g('room')},tr=c.k?1:micTrim(S.mic,src);
  if(c.k&&o.room)o.room*=roomUp(v,src);for(const k in o)o[k]*=tr;MICB.set(drumBus,DRM.in,o.close===1&&!o.oh&&!o.room?null:o);DRM.set(micRoom(S.mic,src));if(v&&DK)micLoad(DK)}window.__micPaint?.()}
const micLoad=K=>{if(K.mkit&&!K.mkQ)loadMics(K,{base:import.meta.env.BASE_URL,gone:kitGone(K),get:(u,pri)=>getBuf(u,{k:'kit',later:pri,gone:kitGone(K)}),done:()=>window.__micPaint?.()})};
const kstat=t=>{const el=$('kstat');t=inText(t);if(el){el.textContent=t;el.title=t}};
function loadKit(){if(goneKit(S.kit)&&fixGone()&&$('kit'))$('kit').value=S.kit;if(!ac)return;setTimeout(micSync,0);if(drumBus)drumBus.gain.setTargetAtTime(dG(),ac.currentTime,.05); /* the new kit's matched level */const src=KITLIST[S.kit];if(!src){DK=null;kstat('');return}if(DK&&DK.name===S.kit)return;
 const c=KC[S.kit];if(c){if(!c.ready&&DK?.ready&&(playing||window.__songPlaying?.()))PREVK=DK;DK=c;kstat(c.ready?S.kit+' ready':'Loading '+S.kit+'…');pruneKC();return} /* already loaded for a drum taken from it */
 const k={name:S.kit,ready:false,map:{},buf:{}};if(DK?.ready&&(playing||window.__songPlaying?.()))PREVK=DK;DK=k;kstat('Loading '+S.kit+'…');KC[S.kit]=k;pruneKC();buildKit(k,src)}
/* Kits stay loaded only while they are the kit or lend a drum to it (S.dsrc[track] = kit name), so memory stays low */
let PREVK=null;const KC={};function pruneKC(){const keep=new Set([S.kit,...Object.values(S.dsrc||{})]);for(const n in KC)if(!keep.has(n))delete KC[n]}
function kitFor(name){if(!KITLIST[name]||!ac)return null;if(DK&&DK.name===name)return DK;let k=KC[name];if(!k){k=KC[name]={name,ready:false,map:{},buf:{}};buildKit(k,KITLIST[name])}return k}
const kitGone=k=>()=>k.pv?k.gone:KC[k.name]!==k&&DK!==k; /* you picked another kit: what is left of this one is not unpacked */
let CLAP=null;const clapKit=()=>CLAP||=(()=>{const c=DrumAbuse(ac,{storage:tagFetch({k:'kit',later:1}),destination:drumBus,source:{kind:'machine',machine:'roland-tr-909'}});c.ready.catch(()=>{CLAP=null});return c})(); /* the recorded clap comes from one shared set: every kit used to load its own copy */
function buildKit(k,src){
 if(src==='heavy'){k.only=new Set(['kick','snare','lt','ht','ch','oh','ride','crash']);k.heavy=true;loadStudio(k,'smdrums');return} // kick, snare, two toms, hi-hat, two cymbals, with a lot of low end
 if(src==='virtuosity'||src==='smdrums'){loadStudio(k,src);return}
 if(src==='drs'){k.dyn=true;loadStudio(k,'drs');return}
 if(src==='drsst'){k.dyn=true;loadStudio(k,'drsst');return} /* close mics + overheads + crushed room, EQ and compression baked in per hit */
 if(src==='unruly'){k.dyn=true;loadStudio(k,'unruly');return} /* small vintage kit, 5-8 strengths per drum */
 if(src==='rusty'){k.dyn=true;loadStudio(k,'rusty');return} /* big rock kit, 5-14 strengths per drum, cymbals with overheads */
 if(src==='naked'){k.dyn=true;loadStudio(k,'naked');return} /* studio kit: Yamaha Recording Custom, Sabian/Zildjian cymbals, 3-5 strengths, 4 takes each */ /* rock kit, 5-8 strengths per drum: soft hits sound soft, not just quieter */
 if(src==='tattoo'){k.only=new Set(['kick','snare','lt','ht','rim']);k.tattoo=true;loadStudio(k,'tattoo');return} /* pipe band / military tattoo: marching snare, tenor drums, bass drum (VSCO 2 CE, CC0) */
 if(src==='acoustic'){let n=0;const ids=Object.keys(ACOUSTIC);
  Promise.all(ids.map(id=>fetch(`${import.meta.env.BASE_URL}samples/acoustic/${ACOUSTIC[id]}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ac.__dec(b,{k:'kit',gone:kitGone(k)})).then(b=>{k.buf[id]=b;k.map[id]=id;n++;if(DK===k)kstat(`Loading ${k.name} ${n}/${ids.length}`)})))
   .then(()=>{k.ready=true;if(DK===k)kstat(k.name+' ready')}).catch(()=>{if(DK===k)kstat('Could not load '+k.name+', using synth')});return}
 k.inst=DrumAbuse(ac,{storage:tagFetch({k:'kit',gone:kitGone(k)}),destination:drumBus,source:{kind:'machine',machine:src,...(src==='emu-sp-12'?{set:'4'}:{})},onLoadProgress:({loaded,total})=>{if(DK===k&&!k.ready)kstat(`Loading ${k.name} ${loaded}/${total}`)}});
 k.inst.ready.then(()=>{k.map=buildMap(k.inst.getGroupNames());k.ready=true;if(DK===k)kstat(k.name+' ready')}).catch(()=>{if(DK===k)kstat('Could not load '+k.name+', using synth')})}
const VD_BASE='https://raw.githubusercontent.com/sfzinstruments/virtuosity_drums/master/';
function trimBuf(b,maxDur){ // cut silence before the hit so it lands on the beat; optionally shorten with a fade
 const th=.02,ch=[...Array(b.numberOfChannels)].map((_,c)=>b.getChannelData(c));let s=0;const n=b.length;
 while(s<n&&ch.every(d=>Math.abs(d[s])<th))s++;s=Math.max(0,s-Math.floor(b.sampleRate*.002));
 const len=Math.min(n-s,maxDur?Math.floor(maxDur*b.sampleRate):n);if(s===0&&len===n)return b;
 const o=ac.createBuffer(b.numberOfChannels,len,b.sampleRate);o._off=s/b.sampleRate;const f=Math.min(len,Math.floor(b.sampleRate*(maxDur>2?1.2:.03))); // long cymbal tails fade out gently
 ch.forEach((d,c)=>{const y=o.getChannelData(c);for(let i=0;i<len;i++)y[i]=d[s+i]*(maxDur&&i>len-f?(len-i)/f:1)});return o}
const MAXD={sh:.22,cb:.6,rim:.5,oh:4,ride:4,crash:4}; // cymbals ring 7-10 s in the recordings: 4 s is plenty in a groove and keeps memory down
const fetchBuf=url=>fetch(url).then(r=>{if(!r.ok)throw new Error(url);return r.arrayBuffer()});
const RAWGH=/^https:\/\/raw\.githubusercontent\.com\//;
const getBuf=(url,tag)=>((url.includes(',')||url.includes('%2C'))&&RAWGH.test(url)?fetchBuf(url.replace(RAWGH,'gh-raw/')) /* through the app's own server, which drops GitHub's header */:fetchBuf(url).catch(()=>fetchBuf(url))).catch(e=>{ // Chrome rejects raw.githubusercontent files with a comma in the name (their Content-Disposition header looks doubled: the open hi-hat folder), so fall back to the jsDelivr mirror of the same file
 const m=url.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.*)$/);if(!m)throw e;const cdn=`https://cdn.jsdelivr.net/gh/${m[1]}/${m[2]}@${m[3]}/${m[4]}`;return fetchBuf(cdn).catch(()=>new Promise(r=>setTimeout(r,1500)).then(()=>fetchBuf(cdn)))}).then(b=>ac.__dec(b,tag));
const SMD_BASE='https://raw.githubusercontent.com/sfzinstruments/SMDrums/main/';
const KIT_GAIN={virtuosity:1,smdrums:1,tattoo:1,drs:1,drsst:1,naked:1,rusty:1,unruly:1};
const VSCO_RAW='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/VSCO 1 Percussion/drums/';
const TAT=(dir,pre,lay)=>[lay.map(([d,n])=>Array.from({length:n},(_,i)=>`${dir}/${pre}_${d}_${i+1}.wav`))]; /* one mic; layers soft to loud, each with its round robins */
const TATTOO={snare:TAT('snare/drum3_marching','snare3',[['ppp',3],['pp',2],['p',4],['mp',1],['f',2],['fff',1]]),
 rim:TAT('snare/drum3_marching','snare3_rimshot',[['f',1],['ff',1]]),
 lt:TAT('tenor/tenor_lower','tenor',[['mf',3],['f',2],['ff',3],['fff',4]]),
 ht:TAT('tenor/tenor_higher','tenorH',[['mp',2],['mf',3],['f',3],['ff',6],['fff',4]]),
 kick:TAT('bass','bdrum',[['pp',2],['p',1],['mp',2],['f',2],['ff',1],['fff',2]])};
function loadStudio(k,src='virtuosity'){ // Virtuosity Drums (CC0): multi-velocity, round-robin, close + room mics. SM Drums (public domain): stereo kit mixes, one file per hit
 const jobs=[],gone=kitGone(k);let n=0;k.layers={};k.gain=KIT_GAIN[src]||1;k.src=src;k.mkit=micKit(src);
 const pieces={};for(const tid in VD)pieces[tid]=[VD[tid],VD_BASE];
 if(src==='tattoo')for(const tid in pieces)delete pieces[tid];if(src==='tattoo')for(const tid in TATTOO)pieces[tid]=[TATTOO[tid],VSCO_RAW];
 if(src==='smdrums')for(const tid in SMD)pieces[tid]=[SMD[tid],LOCAL.smdrums?'local-samples/SMDrums/':SMD_BASE];if(src==='smdrums')pieces.oh=[SMDOH,`${import.meta.env.BASE_URL}samples/smd-oh/`];
 if(src==='naked')for(const tid in NKD)pieces[tid]=[[NKD[tid]],`${import.meta.env.BASE_URL}samples/naked/`];
 if(src==='unruly')for(const tid in UNR)pieces[tid]=[[UNR[tid]],`${import.meta.env.BASE_URL}samples/unruly/`];
 if(src==='rusty')for(const tid in RST)pieces[tid]=[[RST[tid]],`${import.meta.env.BASE_URL}samples/rusty/`];
 if(src==='drs')for(const tid in DRS)pieces[tid]=[[DRS[tid]],`${import.meta.env.BASE_URL}samples/drs/`];
 if(src==='drsst')for(const tid in DRSST)pieces[tid]=[[DRSST[tid]],`${import.meta.env.BASE_URL}samples/drsst/`]; /* shaker, cowbell and conga stay from the Virtuosity set */ /* the copy on this computer when there is one */ // shaker, cowbell and conga stay from the Virtuosity set
 {const own={drs:DRS,drsst:DRSST,naked:NKD,rusty:RST,unruly:UNR}[src]||VD;k.mkT=Object.keys(own).filter(t=>!['cb','sh','conga'].includes(t))} /* the drums that have microphones of their own */
 for(const tid in pieces){if(k.only&&!k.only.has(tid))continue;const [D,base]=pieces[tid];k.layers[tid]=D.map(mic=>mic.map(layer=>layer.map(()=>null)));
  D.forEach((mic,mi)=>mic.forEach((layer,li)=>layer.forEach((path,ri)=>{const job=()=>getBuf(base+path.split('/').map(x=>/^https?:/.test(base)?encodeURIComponent(x):encodeURIComponent(x).replace(/%2C/g,',')).join('/'),{k:'kit',later:job.pri,gone}).then(b=>{k.layers[tid][mi][li][ri]=D.length===1?trimBuf(b,MAXD[tid]):b});
   job.pri=li>=mic.length-2&&ri===0?0:1;jobs.push(job)})))} // the loud layers' first take of every piece loads first, so the groove plays within seconds
 jobs.sort((a,b)=>a.pri-b.pri);
 // recorded TR-909 handclap: the acoustic library has no clap
 if(src!=='tattoo')try{k.clapInst=clapKit();
  k.clapInst.ready.then(()=>{const g=k.clapInst.getGroupNames().find(x=>/clap/i.test(x));if(g){k.clapName=g;k.map.clap='clap'}}).catch(()=>{})}catch(e){}
 const total=jobs.length;let i=0,fail=0;
 const worker=()=>i<jobs.length&&!gone()?jobs[i++]().catch(()=>{fail++}).then(()=>{n++;if(DK===k&&!k.done)kstat(`Loading ${k.name} ${n}/${total}`);
   for(const tid in k.layers)if(k.layers[tid][0].some(l=>l.some(Boolean)))k.map[tid]=tid;return worker()}):null;
 Promise.all(Array.from({length:6},worker)).then(()=>{k.ready=k.done=true;if(DK===k)kstat(fail?`${k.name} ready (${fail} files missing)`:k.name+' ready')});
 k.ready=true; // play what has loaded so far; missing pieces fall back to synth
}
let TB=null;
function tomOut(){if(!TB){const ls=filt('lowshelf',110,.7),pk=filt('peaking',4200,1),g=ac.createGain();ls.gain.value=5;pk.gain.value=3;g.gain.value=1.6;chain(ls,pk,g,drumBus);TB=ls}return TB} // toms: bigger body and a sharper stick, louder in the mix
let HB=null;
function heavyOut(tid){if(!HB){const mk=(sh,pk,g)=>{const a=filt('lowshelf',sh[0],.7),b=filt('peaking',pk[0],pk[2]||1),o=ac.createGain();a.gain.value=sh[1];b.gain.value=pk[1];o.gain.value=g;chain(a,b,o,drumBus);return a};
 HB={kick:mk([70,8],[3500,2],1.25),tom:mk([120,7],[4200,3,1],1.8),snare:mk([220,4],[5000,2],1.15)}}return tid==='kick'?HB.kick:tid==='lt'||tid==='ht'?HB.tom:tid==='snare'?HB.snare:drumBus} // big low end: kick and toms boom, snare gets body
let CB=null;const CYM=new Set(['ch','oh','ride','crash']);function cymOut(){if(!CB){const pk=filt('peaking',3300,1.2),hs=filt('highshelf',7500),g=ac.createGain();pk.gain.value=-3;hs.gain.value=-3;g.gain.value=.6;chain(pk,hs,g,drumBus);CB=pk}return CB} /* cymbals sit back in the mix: about 4 dB lower and less harsh, so they don't cut through */
let TTB=null;function tattooOut(){if(!TTB){const hp=filt('highpass',140,.7),pk=filt('peaking',5500,1),g=ac.createGain();pk.gain.value=3;g.gain.value=1.1;chain(hp,pk,g,drumBus);TTB=hp}return TTB} /* pipe band snare: tight and crisp, no boom */
const dOutBase=tid=>dkPan(tid,dOutBase0(tid)),dOutBase0=tid=>CYM.has(tid)?cymOut():DK?.tattoo&&tid==='snare'?tattooOut():DK?.heavy?heavyOut(tid):tid==='lt'||tid==='ht'?tomOut():drumBus;
let DSOLO=0,GATE=null;const SOLON={};
function gateVerb(){if(!GATE){const n=Math.floor(ac.sampleRate*.34),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){const x=i/n;d[i]=(Math.random()*2-1)*(x<.06?x/.06:1)*(x>.9?(1-x)/.1:1)*(1-.35*x)}} /* dense room that stops dead: the gated reverb of 80s records */
 const cv=ac.createConvolver();cv.normalize=true;cv.buffer=b;const hp=filt('highpass',140),cmp=ac.createDynamicsCompressor(),g=ac.createGain();cmp.threshold.value=-24;cmp.ratio.value=6;cmp.attack.value=.002;cmp.release.value=.08;g.gain.value=1.6;chain(cv,hp,cmp,g,drumBus);GATE=cv}return GATE}
const GV={};const dGate=tid=>{if(!(S.dgate>0)||tid==='ch'||tid==='oh'||tid==='ride'||tid==='crash')return dOutBase(tid);let n=GV[tid];if(!n){n=GV[tid]={i:ac.createGain(),s:ac.createGain()};n.i.connect(dOutBase(tid));n.i.connect(n.s);n.s.connect(gateVerb())}n.s.gain.value=S.dgate/100*(tid==='kick'?.35:.95);return n.i}; /* gated reverb on kick, snare and toms */
const dOut=tid=>{if(!DSOLO)return dGate(tid);const gated=SOLO.type==='gated'&&inSolo(DSOLO-1),k=tid+(gated?'g':'');let n=SOLON[k];
 if(!n){n=SOLON[k]=ac.createGain();n.connect(dOutBase(tid));if(gated&&tid!=='ch'&&tid!=='oh'&&tid!=='ride'){const sd=ac.createGain();sd.gain.value=tid==='kick'?.35:.9;n.connect(sd);sd.connect(gateVerb())}}
 n.gain.value=((S.svol??80)/100)**1.5*.45;return n}; /* manual drum solos have their own volume */
let DRING=0;const damp=(g,t)=>{if(DRING)g.gain.setTargetAtTime(0,t+.85*DRING,.3*DRING)}; /* a damped drum: the player's hand, tape or gate that keeps it as short as in the recording */
/* one hit through the kit's own microphones: the same take on every mic, started at the same sample, each at its fader. False while they are still loading: the ready mix plays */
function micHit(tid,t,v,vf,K,MV,rr){const M=K.mk?.[tid],L=K.layers[tid];if(!M)return false;const lay=L[0],n=lay.length,lv=Math.min(.999,K.dyn?Math.pow(Math.max(0,v),.9):.5+.5*v),virt=K.mkit==='virt',tr=micTrim(S.mic,K.src);let li=Math.min(n-1,Math.floor(lv*n)),ri=Math.floor(rr*lay[li].length);
 const pick=()=>{const p=[];if(virt){if(L.length>1){const oh=L[1][li];p.push([L[0][li][ri],MV.close],[oh?.[Math.floor(rr*oh.length)],MV.oh,.45])}else p.push([L[0][li][ri],MV.oh])}for(const m in M)p.push([M[m][li][ri],MV[m]]);return p};
 let P=pick();if(P.some(x=>!x[0])){ri=0;P=pick();if(P.some(x=>!x[0]))return false}
 const pre=lay[li][ri],off=pre?._off||0,mx=virt&&L.length>1?0:MAXD[tid]||0,A=(K.gain||1)*(K.dyn?.7+.35*v:.5+.6*v)*(tid==='oh'||tid==='crash'?.7:1)*vf*tr;
 for(const [b,val,k=1] of P){const G=micG(val);if(G<.003)continue;const s=ac.createBufferSource(),g=ac.createGain(),same=b===pre,o=same?0:off;s.buffer=b;s.playbackRate.value=DR;g.gain.value=A*G*k;
  let last=g;if(mx&&!same&&b.duration-o>mx+.01){const e=ac.createGain(),f=mx>2?1.2:.03;e.gain.setValueAtTime(1,t+(mx-f)/DR);e.gain.linearRampToValueAtTime(0,t+mx/DR);g.connect(e);last=e;s.stop(t+mx/DR+.02)}
  damp(g,t);s.connect(g);last.connect(K.out||dOut(tid));s.start(t,o);
  if(tid==='oh'){g._s=s;(chokeSrc=chokeSrc||[]).push(g)}if(tid==='kick')kickDamp(g,t)}
 if(tid==='ch'&&chokeSrc){chokeSrc.forEach(g=>{g.gain.setTargetAtTime(0,t,.012);try{g._s?.stop(t+.25)}catch(e){}});chokeSrc=null}
 return true}
function studioHit(tid,t,v,vf=1,K=DK){const L=K.layers?.[tid];if(!L)return false;let played=false;const rr=Math.random(),MV=K.mkit&&!K.pv?micFeed(micVals(S.mic,K.src),K.src):null;if(MV&&!MV.old){if(!K.mkQ)micLoad(K);if(micHit(tid,t,v,vf,K,MV,rr))return true} // same round robin on every mic, or the mics flam and phase
 L.forEach((mic,mi)=>{const avail=mic.map(l=>l.filter(Boolean));const lv=Math.min(.999,K.dyn?Math.pow(Math.max(0,v),.9):.5+.5*v),idx=Math.min(avail.length-1,Math.floor(lv*avail.length)); // normal hits use the full-bodied upper layers
  let li=idx;while(li>=0&&!avail[li].length)li--;if(li<0){li=avail.findIndex(l=>l.length);if(li<0)return}
  const b=avail[li][Math.floor(rr*avail[li].length)],s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=DR;
  g.gain.value=vf*(K.gain||1)*(L.length>1?(mi?.45*((S.mic?.oh??100)/100)**1.5:((S.mic?.close??100)/100)**1.5):1)*(K.dyn?.7+.35*v:.5+.6*v)*(tid==='oh'||tid==='crash'?.7:1);damp(g,t);chain(s,g,K.out||dOut(tid));s.start(t);played=true;
  if(tid==='oh'){g._s=s;(chokeSrc=chokeSrc||[]).push(g)}if(tid==='kick')kickDamp(g,t)});
 if(tid==='ch'&&chokeSrc){chokeSrc.forEach(g=>{g.gain.setTargetAtTime(0,t,.012);try{g._s?.stop(t+.25)}catch(e){}});chokeSrc=null} /* the choked open hat is stopped once it has faded far below hearing (-180 dB): it no longer costs the audio thread for the rest of its 4 s sample */
 return played}
let chokeSrc=null;
/* fast kick strokes (double kick, Dary 20 Dec "tuff och rytmisk"): the beater landing again damps the head, so the earlier stroke's low ring stops there.
   Before, sixteenth-note double kick piled up the tails into one sub-bass boom (Metal measured almost all energy below 60 Hz). Only strokes less than 0.16 s apart: a normal rock beat rings as before */
let KDAMP=[];function kickDamp(g,t){KDAMP=KDAMP.filter(x=>t-x.t<.4);KDAMP.forEach(x=>{if(x.t<t-.004&&t-x.t<.16){x.g.gain.setTargetAtTime(x.g.gain.value*.15,t,.012)}});KDAMP.push({g,t})}
function kitHit(i,t,vel,KF){const tid=TRACKS[i].id;if(PREVK&&DK?.ready)PREVK=null;const fb=!KF&&!S.dsrc?.[tid]&&PREVK&&PREVK!==DK&&PREVK.ready&&!(DK?.map[tid]&&(DK.ready||DK.layers))?PREVK:null; /* kit changed while playing: the old kit plays on, drum by drum, until the new one has that drum (Dary, 19 Dec: switch kits in real time while a song plays) */const ov=KF||fb||(S.dsrc?.[tid]&&kitFor(S.dsrc[tid])),K=ov||DK,LV=ov&&ov!==DK?10**(((KITLVL[ov.name]||0)-(KITLVL[S.kit]||0))/20):1; /* a drum taken from another kit: that kit's sample at this kit's level */if(K?.only&&!K.only.has(tid))return true; // the 4-piece kit has no such drum: stay silent
 if(!K||!K.map[tid]||!(K.ready||K.layers))return false; /* a recorded kit plays each drum as soon as its first strong hits are in */
 const vf=LV*(S.vol[i]/100)**1.5,v=Math.max(.02,Math.min(LV>1?1.5:1.2,LV*vel*(S.vol[i]/100)**1.3)),vd=Math.max(.02,Math.min(1.2,vel)); /* the track fader scales the sound itself, all the way to silence; how hard it is hit picks the layer */
 if(tid==='clap'&&K.clapName&&!K.only){K.clapInst.start({note:K.clapName,velocity:Math.max(1,Math.min(127,Math.round(v*105))),time:t,detune:(DR-1)*1700});return true}
 if(K.layers&&K.layers[tid]&&studioHit(tid,t,vd,vf,K))return true;
 if(K.buf[tid]){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=K.buf[tid];s.playbackRate.value=DR;g.gain.value=v;damp(g,t);chain(s,g,dOut(tid));s.start(t);
  if(tid==='kick')kickDamp(g,t);if(tid==='oh'){g._s=s;chokeSrc=[g]}if(tid==='ch'&&chokeSrc){chokeSrc.forEach(x=>{x.gain.setTargetAtTime(0,t,.01);try{x._s?.stop(t+.25)}catch(e){}});chokeSrc=null}return true}
 if(tid==='ch'&&K.map.oh){try{K.inst.stop({stopId:'oh',time:t})}catch(e){}}
 K.inst.start({note:K.map[tid],velocity:Math.max(1,Math.min(127,Math.round(v*110))),time:t,detune:(DR-1)*1700,stopId:tid});return true}
const INSTS={},loadMsg={};
function sstatus(){const el=$('sstat');if(!el)return;const p=Object.values(loadMsg).filter(Boolean);el.textContent=p.length?inText(p.join(' · ')):'Recorded instruments ready';el.title=el.textContent}
{ // smplr ignores sfz trigger=release, so VCSL release noises (breath, key clicks) sounded on top of every note: drop those groups
 const f0=window.fetch.bind(window);
 window.fetch=(u,o)=>{const s=String(u?.url||u);if(!(s.includes('sgossner-vcsl')&&s.endsWith('.sfz')))return f0(u,o);
  return f0(u,o).then(async r=>r.ok?new Response((await r.text()).replace(/<group>[^<]*trigger=release[\s\S]*?(?=<group>|$)/g,''),{status:200,headers:{'content-type':'text/plain'}}):r)}}
const vscoUrls0=n=>{const v=VSCO[n],o={};for(const k in v.s)o[['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][k%12]+(Math.floor(k/12)-1)]='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'+(v.dir+'/'+v.s[k]).split('/').map(encodeURIComponent).join('/');return o};
const vscoUrls=n=>{const U=vscoUrls0(n),KEY=Object.fromEntries(Object.keys(VSCO[n].s).map(k=>[['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][k%12]+(Math.floor(k/12)-1),+k]));
 return async(ctx,ab)=>{const got=[];await Promise.all(Object.entries(U).map(async([nm,u])=>{for(let k=0;k<3;k++){try{const r=await fetch(u);if(r.ok){const a=await r.arrayBuffer(),b=await (ac.__dec?ac.__dec(a,{k:'vsco:'+n}):ac.decodeAudioData(a));got.push([nm,b]);return}}catch(e){}await new Promise(z=>setTimeout(z,800))}}));
  const cor=evenOut(got.map(([nm,b])=>({key:KEY[nm],db:loud(b)})));got.forEach(([nm,b],i)=>{ab[nm]=scaleBuf(b,cor[i])})}}; /* each note level with its neighbours (23 Dec): VSCO has only a soft take of some notes, 10-20 dB down */
const vscoLayers=(id,c,opt)=>{const g=vscoGain(id),L=[[c.vsco,0,1],...c.lay].map(([n,o,k])=>{let d=g;if(k!==1){d=ac.createGain();d.gain.value=k;d.connect(g)}return {o,s:Sampler(ac,{...opt,destination:d,buffers:vscoUrls(n)})}});
 return {ready:Promise.all(L.map(l=>l.s.ready)),start:o=>{const h=L.map(l=>l.s.start({...o,note:o.note+l.o}));return t=>h.forEach(x=>{try{typeof x==='function'?x(t):x?.stop?.(t)}catch(e){}})},stop:(...a)=>L.forEach(l=>l.s.stop?.(...a)),disconnect:()=>L.forEach(l=>l.s.disconnect?.())}}; /* one sound played by two recorded sections at once (String orchestra (octaves): violins with cellos an octave under) */
const vscoGain=id=>{const g=ac.createGain();g.gain.value=4.5;g.connect(bandOut(id));return g}; // VSCO files are recorded far quieter than the other libraries
// pickup voicings on the recorded guitar: humbuckers are thick and warm with a mid hump, single-coils glassy and bright, the in-between positions hollow ("quack")
const PICKUP={hum:[['highpass',90,.7,0],['lowshelf',180,.7,2.5],['peaking',750,1,4],['lowpass',3600,.8,0]],sc:[['highpass',130,.7,0],['peaking',400,1,-2],['peaking',2600,1.1,3.5],['highshelf',5000,.7,2]],quack:[['highpass',150,.7,0],['peaking',900,1.4,-6],['peaking',3200,1.2,4.5],['highshelf',6000,.7,1.5]]};
function pickupOut(id,kind){const d=bandOut(id),fs=PICKUP[kind].map(([type,f,q,g])=>{const b=filt(type,f,q);b.gain.value=g;return b});chain(...fs,d);return fs[0]}
// tougher bass sounds: the recorded bass through its own drive and compression, low end kept clean underneath
function bassOut(id,kind){const d=bandOut(id),inp=ac.createGain(),shape=k=>{const w=ac.createWaveShaper(),c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(k*x)/Math.tanh(k)}w.curve=c;w.oversample='2x';return w};
 const comp=ac.createDynamicsCompressor();comp.threshold.value=kind==='punch'?-26:-20;comp.ratio.value=kind==='punch'?6:4;comp.attack.value=kind==='punch'?.012:.005;comp.release.value=.12;
 const pk=(f,g,q=1)=>{const b=filt('peaking',f,q);b.gain.value=g;return b},mk=ac.createGain();
 if(kind==='grit'){chain(inp,filt('highpass',40),shape(2.5),pk(800,4),pk(2200,3,1.5),filt('lowpass',5000),comp,mk,d);mk.gain.value=.85}
 else if(kind==='chicago'){const ls=filt('lowshelf',90),lp=filt('lowpass',1800,.7);ls.gain.value=4;chain(inp,ls,shape(1.6),pk(700,3,1.2),lp,comp,mk,d);mk.gain.value=.9} /* a 50s tube bass amp pushed a little: round low end with a woody growl in the mids */
 else if(kind==='round'){const ls=filt('lowshelf',60);ls.gain.value=-2.5;chain(inp,ls,pk(300,3,.8),pk(800,2,.8),mk,d);mk.gain.value=.55} /* the round basses (27 Dec) are finished in their files (tools/bass-round.py), no compressor: only what the mix's own EQ (more low end, less 300 Hz) takes from the tone Dary picked is given back */
 else if(kind==='studio'){comp.threshold.value=-16;comp.ratio.value=3;comp.attack.value=.02;comp.release.value=.14;const ls=filt('lowshelf',55);ls.gain.value=-4;chain(inp,filt('highpass',30,.7),ls,comp,mk,d);mk.gain.value=1} /* the approved Rock demo's bass (shelf: the demo's master EQ took about 4 dB off under 60 Hz): EQ baked into tools/rock-studio-samples.py, a gentle 3:1 here */
 else if(kind==='warm'||kind==='amped'){const ls=filt('lowshelf',100),lp=filt('lowpass',900,.6);ls.gain.value=5;chain(inp,ls,pk(400,-2),lp,comp,mk);mk.gain.value=1.15;if(kind==='warm')mk.connect(d);
  else{const a=AMPS['SVT bass stack (Ampeg-style)'],g=v=>{const x=ac.createGain();x.gain.value=v;return x},sh=ac.createWaveShaper(),c=new Float32Array(8193),bs=filt('lowshelf',120),cut=filt('lowpass',a.lp,.8),hp=filt('highpass',a.hp,.7);for(let i=0;i<8193;i++)c[i]=Math.tanh((i/4096-1)*a.g);sh.curve=c;sh.oversample='2x';bs.gain.value=a.lo;
   chain(mk,sh,hp,pk(a.mf,a.mg),bs,cut,pk(110,1.5),pk(420,-2,1.1),pk(2400,1.25,1.4),filt('lowpass',12800,.6),pk(7000,-3,2),g(a.o),d)}} /* amped: the same bass through the SVT stack, as applyAmp sets it (half a cabinet), so the sound brings its own amp and leaves the channel's as it is */ /* flatwound strings and the tone knob rolled back: round, deep and soft, the classic blues and soul bass */
 else if(kind==='dist'){const lo=filt('lowpass',180),hi=filt('highpass',250),lg=ac.createGain(),hg=ac.createGain();lg.gain.value=.9;hg.gain.value=.45;
  chain(inp,lo,lg,comp);chain(inp,hi,shape(9),pk(1000,5),filt('lowpass',3800),hg,comp);chain(comp,mk,d);mk.gain.value=1.2} // fuzz on top, clean sub underneath, like a rock bass rig
 else{const ls=filt('lowshelf',90);ls.gain.value=4;chain(inp,ls,pk(250,-3),pk(1800,4,1.2),comp,mk,d);mk.gain.value=.6}
 return inp}
function getInst(id){if(goneRec(id,S.snd[id]))fixGone();const name=S.snd[id],c=CAT[id][name];if(!c||!ac||c.tw||c.gl||c.jb||c.sfz||c.bb||c.timp||(RL(id)==='harp'&&isWindLead(c,name)))return null;if(c.sf||!(c.piano||c.vcsl||c.mtron||c.vsco||c.ep||c.smolken||c.pk)){console.warn('Pulse 16: refused a non-recorded instrument',id,name);return null} /* HARD RULE (Dary): a band part never plays a General MIDI soundfont or a synth. No recording = silence. tools/no-synth-check.mjs enforces it before every merge */const key=id+':'+name;let x=INSTS[key];
 if(x&&x.failed&&Date.now()-x.at>4000){delete INSTS[key];x=null} // a failed download is retried, never left as a synth for the rest of the session
 if(!x){let dst=c.eq?pickupOut(id,c.eq):c.bfx?bassOut(id,c.bfx):bandOut(id);if(c.g){const gg=ac.createGain();gg.gain.value=c.g;gg.connect(dst);dst=gg} // the distorted guitar recordings are 13 dB hotter than the clean ones
  const opt={storage:tagFetch({k:id+':'+name,gone:()=>INSTS[key]!==x}),scheduler:ac.__sched||(ac.__sched=Scheduler(ac,{lookaheadMs:1500})),destination:dst,onLoadProgress:({loaded,total})=>{if(!x.ready){loadMsg[key]=`Loading ${name} ${loaded}/${total}`;sstatus()}}};
  x=INSTS[key]={ready:false};loadMsg[key]='Loading '+name;sstatus();
  try{x.inst=c.pk?(ORGANS[c.pk]?Organ:Pluck)(ac,{...opt,destination:c.rot?rotFor(id,HROT[c.rot]).inp:dst,kind:c.pk}):c.piano?SplendidGrandPiano(ac,{...opt,decayTime:.5}):c.vcsl?Versilian(ac,{...opt,instrument:c.vcsl}):c.mtron?Mellotron(ac,{...opt,instrument:c.mtron}):c.vsco?(c.lay?vscoLayers(id,c,opt):Sampler(ac,{...opt,destination:vscoGain(id),buffers:vscoUrls(c.vsco)})):c.ep?ElectricPiano(ac,{...opt,instrument:c.ep}):Smolken(ac,{...opt,instrument:c.smolken});
   x.inst.ready.then(()=>{x.ready=true;loadMsg[key]='';sstatus()}).catch(()=>{x.failed=true;x.at=Date.now();loadMsg[key]=name+' could not load, retrying';sstatus()})}catch(e){x.failed=true;x.at=Date.now();loadMsg[key]=name+' could not load, retrying';sstatus()}}
 if(c.rot)rotFor(id,HROT[c.rot]); /* the Hammond's rotating speaker follows the Rotary speaker choice, also while it plays */
 x.used=Date.now();if(!x.pruned){x.pruned=1;setTimeout(pruneInsts,0)}return x.ready?x.inst:x.failed?null:'loading'}
function pruneInsts(){const keep=new Set(BAND.map(b=>b.id+':'+S.snd[b.id]));for(const [k,x] of Object.entries(INSTS))if(!x.ready&&!x.failed&&!keep.has(k)&&!songKey(k)&&Date.now()-(ASKED.get(k)||0)>3e4&&Date.now()-x.used>3e3){try{x.inst?.disconnect?.()}catch(e){}delete INSTS[k];delete loadMsg[k];sstatus()} /* half loaded and no longer picked: not unpacked at all */Object.entries(INSTS).filter(([k])=>!keep.has(k)).sort((a,b)=>(b[1].used||0)-(a[1].used||0)).slice(4).forEach(([k,x])=>{try{x.inst?.stop?.();x.inst?.disconnect?.()}catch(e){}delete INSTS[k];delete loadMsg[k]})} /* memory: the sounds in use plus the four you used last stay loaded; older ones are let go (they come back from the browser cache if you pick them again) */
function preload(only){fixGone();const on=id=>only?only.has(id):!!S.bon[id]; /* only = the channels of a song that play with the band's sounds: nothing else is loaded for it */ BRU.init(ac);BAND.forEach(b=>{if(on(b.id)&&SB(b.id))BSY.load(b.id,SB(b.id))});if(S.gtech&&S.gtech!=='normal'){GL.loadMuted('rblack');GL.loadMuted('rgreen')}if(S.dstick&&S.dstick!=='sticks')BRU.load('brush');if(S.snoff)BRU.load('off');if((only?only.has('bass'):wanted('bass'))&&CAT.bass[S.snd.bass]?.jb)JB.load();if(!only)setTimeout(()=>loadLead2?.(),0);loadKit();BAND.forEach(b=>{if(on(b.id)||!only&&b.id===kbChan())getInst(b.id);const c=on(b.id)&&CAT[b.id]?.[S.snd[b.id]];if(c?.bb)BBP.load(c.bb);if(c?.sfz)SFZ.load(c.sfz,SFZL(c));if(c?.timp)TPI.load()});if(!only&&TMODE()){TPI.load();if(S.timp!=='hits'&&S.timp!=='toms')TPI.loadRolls()} /* big band section and timpani: loaded at start when they play */ /* only what plays, plus the channel the keyboard is set to: less memory and a lighter start (27 Dec: a grand piano of 516 MB was unpacked in Rock, where it is off) */const kb=id=>only?only.has(id):wanted(id);if(kb('harp')&&CAT.harp[S.snd.harp]?.gl)GL.load(CAT.harp[S.snd.harp].gl);if(kb('gtr')&&CAT.gtr[S.snd.gtr]?.gl)GL.load(CAT.gtr[S.snd.gtr].gl);if(kb('harp')&&isWindLead(CAT.harp[S.snd.harp],S.snd.harp))LD.load(S.snd.harp,CAT.harp[S.snd.harp],VSCO);['gtrb','harpb',...XIDS].forEach(id=>{if(on(id)&&RL(id)!==id)loadExtra(id)})}
/* what a part needs loaded: it is on, or the keyboard is set to it */
const kbPick=()=>{let k='lead';try{k=JSON.parse(localStorage.getItem('pulse16synth')||'{}').kbSnd}catch(e){}return KBSLOT[k]?k:'lead'},kbChan=()=>KBSLOT[kbPick()],wanted=id=>!!S.bon[id]||id===kbChan();
/* memory: every sound that no part, the keyboard or the loaded song uses is let go when it has rested for a while (src/letgo.js) */
function sndUse(){const on=new Set(),off=new Set(),add=(s,id,n)=>{if(!CAT[id]?.[n])return;s.add(id+':'+n);s.add(sndKey(id,n));if(CAT[id][n].sfz)s.add(CAT[id][n].sfz)};
 for(const b of BAND)add(wanted(b.id)?on:off,b.id,S.snd[b.id]);add(on,kbChan(),window.__kbInst?.[kbPick()]);if(S.lead2&&S.lead2!=='none')add(on,'harp',S.lead2);
 for(const [id,n] of window.__songFile?.uses?.()||[])add(on,id,n||S.snd[id]);for(const [id,n] of SONGUSE?.own||[])add(on,id,n);for(const id of [...SONGUSE?.ids||[],...SONGSLOTS])add(on,id,SONGSND[id]||S.snd[id]);
 return {on,off}}
const INREST={list:()=>Object.entries(INSTS).filter(([,x])=>x.ready).map(([k,x])=>({k,used:x.used})),free(k){const x=INSTS[k],[id,n]=[k.slice(0,k.indexOf(':')),k.slice(k.indexOf(':')+1)],pk=CAT[id]?.[n]?.pk;try{x.inst?.stop?.();x.inst?.disconnect?.()}catch(e){}delete INSTS[k];delete loadMsg[k];
 if(pk&&!Object.keys(INSTS).some(q=>CAT[q.slice(0,q.indexOf(':'))]?.[q.slice(q.indexOf(':')+1)]?.pk===pk))(ORGANS[pk]?organFree:pluckFree)(ac,pk)}};
const RESTS=()=>[INREST,GL.rest,RJ.rest,JB1.rest,JB2.rest,...Object.values(JBN).map(j=>j.rest),LD.rest,LD2.rest,...Object.values(LDX).map(l=>l.rest),BBP.rest,SFZ.rest];
function restSounds(now){if(!ac)return null;const band=new Set(Object.values(CAT).flatMap(c=>Object.values(c).map(x=>x.sfz).filter(Boolean))),{on,off}=sndUse(); /* band: the orchestra's own files (VPO) are not in the instrument lists and stay */
 return letGo(RESTS(),k=>on.has(k)||/\.sfz$/.test(k)&&!band.has(k)?Infinity:off.has(k)?REST_OFF:REST_LEFT,now)}
if(!window.__p16isRender){window.__p16rest=restSounds;restSounds.loaded=()=>[...new Set(RESTS().flatMap(s=>s.list().map(x=>x.k)))];setInterval(()=>restSounds(),3000)} /* one sound at a time */
function loadExtra(id){const c=CAT[id]?.[S.snd[id]];if(!c||!ac||own(id))return;if(c.gl)GL.load(c.gl);else if(c.jb)JB.load();else if(RL(id)==='harp'&&isWindLead(c,S.snd[id]))LDF(id).load(S.snd[id],c,VSCO);else getInst(id)} /* the second rhythm guitar / lead: its recording loads when it is switched on */

/* ---------- scheduler (look-ahead) ---------- */
let playing=false,step=0,nextT=0,timer=null,METRO=null,SMPD=null;const queue=[]; /* METRO: the metronome in the Keyboard panel (metronome.js) */
let SDF=1;const stepDur=()=>60/S.bpm/4/SDF; /* SDF: the drums' own tempo, only while their step is placed */
/* Real drummer: a recorded performance for the genre, 16 bars with its own timing, dynamics and fills, played at the app's tempo through the chosen kit.
   S.rdrum: 'auto' (default: plays unless you edited the beat or play your own loop chain), 'off' (the programmed beat), or the number of a performance. Checked every step: a new choice takes over in the middle of the bar (drumStep, RDNOW). */
const rdList=()=>{const f=FD[PRESETS[DGEN()]?.fd];if(f)return [f];return BL()===16?GROOVES.filter(x=>x.g===DGEN()):[]}; /* a solo march snare beat is this genre's written-out drummer, in 3/4 too */
function rdGroove(pat=S.pat){const v=S.rdrum??'auto';if(v==='off')return null;const L=rdList();if(!L.length)return null;
 if(v==='auto'){if(S.song&&!S.glead&&!songTh()||PRV||(S.dlay?.length>1)||(S.beatSig&&JSON.stringify(pat)!==S.beatSig))return null;return L.find(x=>x.auto)||L[0]}return L[+v]||L[0]} /* auto: the performance marked as the genre's own, else the first */
/* What a performance is called on screen. The tempo in its file name is the one it was RECORDED at, while it plays at the song's tempo (Dary, Dec 31: "korrelerar inte det som står i text ex 140 bpm med vad som visas"),
   so the name leaves it out and the lists say "recorded at". Two takes by the same drummer in the same style get a take number */
const rdBase=g=>g.n.replace(/ \d+ BPM/,''),rdKey=g=>g.n.replace(/ \d+ BPM.*/,''),rdName=(g,L)=>{const T=L.filter(x=>rdKey(x)===rdKey(g));return rdBase(g)+(T.length>1?', take '+(T.indexOf(g)+1):'')};
/* The band locks to the real drummer (Dary 20 Dec: "tuff och rytmisk"; the approved Rock demo v7 had the band on the drummer's hits): the drummer's performance
   leans a few ms ahead of or behind the grid (measured: 15-30 ms spread), while bass and guitars played the exact grid, so the two disagreed on every beat.
   RDH holds this bar's kick, snare and hi-hat times; each band step moves to the drummer's hit closest to it (kick and snare first, within 35 ms). S.dlock false = exact grid */
let RDH=null;const RDP={kick:0,snare:0,ch:1,oh:1,ride:1,rim:1,clap:1};
function lockOff(t){if(!RDH||S.dlock===false)return 0;const w=Math.min(.035,stepDur()*.45);let b=null;for(const [ht,pr] of RDH){const d=ht-t;if(Math.abs(d)>w)continue;if(!b||pr<b[1]||(pr===b[1]&&Math.abs(d)<Math.abs(b[0])))b=[d,pr]}return b?b[0]:0}
/* a drummer's bar is worked out on the one, but each hit is only placed when its step comes: a drum taken in or out, or its level, is heard at once instead of at the next bar */
const RDQ=[];let RDNOW,RDTO=0;/* the performance that plays now (null = the programmed beat), and how far its hits are placed */function rdFlush(to){RDTO=to;for(let k=0;k<RDQ.length;)if(RDQ[k][0]<to)RDQ.splice(k,1)[0][1]();else k++}
const rdAt=(i,tt,f,b=0,v=1,bar=null)=>RDQ.push([tt,()=>{let k=i;if(bar!=null&&S.thi){const id=drumVary(thCellAt('drums',bar)?.a,TRACKS[i].id,b,v);if(!id)return;k=TIX[id]}if(!S.mute[k])f(Math.max(ac.currentTime,tt),k)}]); /* bar: the drummer's own choice for the theme (Themes: Each instrument) is looked up as the hit is placed */
/* in a song built from the groove the drummer starts his performance over with each part and plays his own fill (his busiest bar on toms and snare) in its last bar */
const RDFILL=new WeakMap(),rdFill=G=>{if(!RDFILL.has(G)){let b=0,m=-1;G.bars.forEach((h,i)=>{const n=h.reduce((a,[,k,v])=>a+(k===TIX.lt||k===TIX.ht?2:k===TIX.snare&&v>30?1:0),0);if(n>m){m=n;b=i}});RDFILL.set(G,b)}return RDFILL.get(G)};
/* a part of the song can have its own drums (Workflow step 5; Dary, Dec 22: "hur ställer jag in trummornas mönster i steg 5"). x.dr: none = as step 1, 'off' = the drums rest,
   'r:N' = that real drummer, 'b:half' = your beat as a variation, 'l' = the steps of the part's own loop, never the real drummer */
const partDr=bar=>LV()?LV().dr():secAt(bar)?.x.dr||null; /* Live: the drums of the row the drums play (same codes, and 'g' = the row's basic groove) */
const partRG=bar=>{const d=partDr(bar),x=LV()?(LV().loop()==null?null:{loop:LV().loop()}):secAt(bar)?.x;return !d?rdGroove(x&&LP(x.loop)||S.pat) /* the part's own beat, not the one you looked at last */:d[0]==='r'?rdList()[+d.slice(2)]||rdGroove():null};
const PSHAPE=new Map();function partPat(bar,pat){const d=partDr(bar);if(!d||d[0]!=='b'||BL()!==16)return pat;const k=d+JSON.stringify(pat);if(!PSHAPE.has(k)){if(PSHAPE.size>60)PSHAPE.clear();PSHAPE.set(k,beatShape(pat.map(r=>r.slice()),d.slice(2)))}return PSHAPE.get(k)}
function rdIx(G,bar){const n=G.bars.length,sT=secTh(bar);if(!sT)return ((bar%n)+n)%n;const q=secAt(bar),f=rdFill(G);if(q.i===q.n-1)return f;const o=n>1&&f===q.i%n?(f+n-1)%n:q.i%n;return o}
function rdBar(G,t,bar){if(G.fd){RDH=null;return fdPlay(G,t,bar)}const bd=4*stepDur(),hits=G.bars[rdIx(G,bar)];RDH=[];if(secTh(bar)?.k===0&&!hits.some(h=>h[1]===TIX.crash&&h[0]<20)&&bar>0)rdAt(TIX.crash,t,x=>trig(TIX.crash,x,.75));
 for(const [p,i,v] of hits){const tt=Math.max(ac.currentTime,t+p/100*bd);if(RDP[TRACKS[i].id]!=null)RDH.push([tt,RDP[TRACKS[i].id]]);rdAt(i,tt,(x,k)=>trig(k,x,Math.min(1.15,v/110)),p/100,v/110,bar)}
 if(thCrash(bar))rdAt(TIX.crash,t,x=>trig(TIX.crash,x,.9))}
const thCrash=bar=>!!S.thi&&thCellAt('drums',bar)?.a==='more'&&thStart(bar);
/* Solo march snare (src/fielddrum.js): the bar's taps, flams, drags and rolls. Through the Tattoo kit every stroke picks its own layer, ppp to fff, so a roll can whisper; a muffled beat (execution) goes through a dull, draped-drum filter */
let MUF=null;const mufOut=()=>{if(!MUF){const hp=filt('highpass',70,.7),lp=filt('lowpass',950,.6),pk=filt('peaking',190,1),g=ac.createGain();pk.gain.value=4;g.gain.value=1.5;chain(hp,lp,pk,g,drumBus);MUF=hp}return MUF};
function fdPlay(G,t,bar){const h=S.human/100,beat=60/S.bpm;if(S.fdx?.bd||S.fdx?.ten)for(const [b,tid,v] of fdExtra(G,bar,S.fdx)){const i=TIX[tid];rdAt(i,t+b*beat+(Math.random()-.5)*.008*h,(x,k)=>trig(k,x,v),b,v,bar)} /* pipe band bass drum and tenors, when you add them */for(const [dt,tid,v] of fdBar(G,bar,beat)){const i=TIX[tid];const tt=t+dt+(Math.random()-.5)*.008*h,vel=v*(1-h*.12*Math.random());
 if(DK?.tattoo&&DK.layers?.[tid]&&!SMP[i]&&!S.dsrc?.[tid]&&!(S.dstick&&S.dstick!=='sticks')&&!(S.snoff&&tid==='snare'))rdAt(i,tt,(x,k)=>fdTrig(k,x,vel,G.muffle),dt/beat,vel,bar);else rdAt(i,tt,(x,k)=>trig(k,x,vel),dt/beat,vel,bar)}}
function fdTrig(i,t,vel,muf){if(S.dmute)return;if(VLD()&&!dSoloAny())return;if(S.dloop&&MINE[S.dloop]&&!S.dloopBeat&&!dSoloAny())return;if(!(S.vol[i]>0))return;const tid=TRACKS[i].id;{const d=dmx(tid);if(d.m||(dSoloAny()&&!d.s))return}dHit(i,t,vel);if(VKIT){VKIT(TRACKS[i].id,t,vel*(S.vol[i]/80));return}DR=1+(Math.random()-.5)*.02;
 studioHit(tid,t,Math.max(.02,Math.min(1.1,vel)),(S.vol[i]/100)**1.5,{layers:DK.layers,dyn:1,gain:DK.gain,out:muf?mufOut():null})}
const BL=()=>PRESETS[S.genre]?.bl||(S.style==='Waltz'?12:16); /* steps in a bar: 12 for 3/4 (waltz), else 16 */
const ROLL=()=>!!PRESETS[DGEN()]?.roll; /* march and snare-roll grooves: soft snare strokes become double-stroke rolls */

/* ---------- living drums: varies which drums are used within a groove, tom-roll fills, drum solos ---------- */
const TIX=Object.fromEntries(TRACKS.map((t,i)=>[t.id,i]));
const hashR=(a,b)=>{let x=(a*73856093^b*19349663)>>>0;x=(x^(x>>>13))*1274126177>>>0;return (x>>>0)/4294967296};
const FILLS=[[[8,'snare',1],[9,'snare',1],[10,'ht',1],[11,'ht',1],[12,'lt',1],[13,'lt',1],[14,'lt',1],[15,'lt',2]],
 [[8,'ht',2],[9,'ht',1],[10,'ht',1],[11,'ht',1],[12,'lt',2],[13,'lt',1],[14,'lt',1],[15,'lt',1]],
 [[8,'snare',2],[10,'ht',2],[11,'ht',1],[12,'lt',2],[14,'lt',1],[15,'kick',2]],
 [[12,'ht',1],[13,'ht',1],[14,'lt',2],[15,'lt',2]],
 [[8,'ht',1],[9,'lt',1],[10,'ht',1],[11,'lt',1],[12,'ht',2],[13,'lt',1],[14,'ht',1],[15,'lt',2]]];
const SNROLL=[...Array(8)].map((_,k)=>[8+k,'snare',k>5?2:1]);
const SOLO={from:-1,to:-1,type:'toms'};let SOLOLBL=0;const inSolo=bar=>bar>=SOLO.from&&bar<SOLO.to;
function thDrums(hits,a,st,bar){if(!a)return hits; /* the written beat with the drums' choice for the theme */
 const out=[];for(const h of hits){const id=h[2]?TRACKS[h[0]].id:drumVary(a,TRACKS[h[0]].id,st/4,h[1]===2?1:.62);if(!id)continue;const i=TIX[id];if(S.mute[i]||out.some(x=>x[0]===i&&!h[2]))continue;out.push([i,...h.slice(1)])}
 if(st===0&&thCrash(bar)&&!S.mute[TIX.crash]&&!out.some(x=>x[0]===TIX.crash))out.push([TIX.crash,2]);return out}
function drumHits(pat,st,bar){if(inSolo(bar)&&!(SOLO.type==='call'&&(bar-SOLO.from)%2===1)){const so=soloHits(st,bar,SOLO.type).map(([i,v])=>[i,v,1]);if(S.skeep===false)return so; /* a manual solo plays over the beat, or alone */
  const ids=new Set(so.map(x=>x[0])),keep=[TIX.kick,TIX.snare,TIX.ch,TIX.oh,TIX.ride,TIX.rim,TIX.clap,TIX.sh];return grooveHits(pat,st,bar).filter(([i])=>keep.includes(i)&&!ids.has(i)&&!(so.length&&i===TIX.oh)).concat(so)}
 const gh=grooveHits(pat,st,bar);if(window.__ideaDrums)try{return window.__ideaDrums(gh,st,bar,pat)}catch(x){console.warn(x)}return gh} /* Ideas (src/ideas.js): groove variations and Euclidean layers, never written into your beat */
function grooveHits(pat,st,bar){const sec=S.song&&S.useArr&&S.arr?.length?SEQ()[bar%SEQ().length]:null;
 if(sec?.name==='Drum solo')return soloHits(st,bar);
 let hits=[];pat.forEach((row,i)=>{if(row[st]&&!S.mute[i])hits.push([i,row[st]])});
 const aiF=/^ai/.test(S.dfill||'')&&S.aifill?.length&&BL()>=16?S.aifill:null,N=S.dfill==='8'||S.dfill==='ai8'?8:S.dfill==='4'||S.dfill==='snare'||S.dfill==='ai4'?4:0,secEnd=sec&&(bar+1<SEQ().length?SEQ()[bar+1]!==sec:true);
 if((N&&bar%N===N-1)||(S.dfill&&S.dfill!=='off'&&secEnd)||LV()?.fill(bar)){ /* Live: Fill now */const F=aiF||(S.dfill==='snare'||ROLL()||BL()<16?SNROLL:FILLS[Math.floor(hashR(bar,7)*FILLS.length)]),from=F[0][0];
  if(st>=from){hits=aiF?[]:hits.filter(([i])=>i===TIX.kick&&st%4===0);F.filter(f=>f[0]===st).forEach(f=>{if(!S.mute[TIX[f[1]]])hits.push([TIX[f[1]],f[2],0,1])});return hits}} // the fill: rolls round the toms into the next bar
 if(S.dfill&&S.dfill!=='off'&&st===0&&bar>0&&(N&&bar%N===0||sec&&SEQ()[bar-1]!==sec))hits=hits.filter(([i])=>i!==TIX.oh).concat([[TIX.crash,2]]); // crash on the one after a fill
 const dv=S.dvar||'light';if(dv==='off')return hits;
 const lots=dv==='lots',r=hashR(bar,st+1);
 if(bar%8>=4&&(lots||bar%16>=12)){hits=hits.map(([i,v])=>i===TIX.ch?[TIX.ride,v]:[i,v])} // the second half of the phrase moves from hi-hat to ride
 if(bar%2===1&&st===14&&hits.some(([i])=>i===TIX.ch))hits=hits.map(([i,v])=>i===TIX.ch?[TIX.oh,v]:[i,v]); // an open hi-hat lifts the end of every other bar
 if(lots){if((st===7||st===15)&&r<.28&&!hits.some(([i])=>i===TIX.snare))hits.push([TIX.snare,1]); // ghost notes
  if(st===14&&r>.75&&!hits.some(([i])=>i===TIX.kick))hits.push([TIX.kick,1]); // kick pickup
  if(bar%4===3&&st===12&&r<.5)hits.push([TIX.lt,2])} // a tom accent before the turn
 return hits}
function soloHits(st,bar,type='mix'){const r=k=>hashR(bar*16+st,k),h=[],H=(id,v)=>h.push([TIX[id],v]);
 if(type==='gated'){const first=bar===SOLO.from,last=bar===SOLO.to-1,odd=(bar-SOLO.from)%2===1; /* 80s gated toms: big rounds down the toms through a gated room */
  if(st===0&&!first)H('crash',2);
  if(last&&st>=4){if([4,7,10,12,14].includes(st)){H('snare',2);H('lt',2);H('kick',2)}return h}
  if(!odd){if(st%4===0)H('kick',2);H(st<8?'ht':'lt',st%4===0?2:1);if(st===4||st===12)H('snare',2);return h}
  if([0,3,6].includes(st)){H('snare',2);H('lt',2);H('kick',2);return h}
  if(st>=8){H(st<10?'ht':st<14?'lt':'snare',st%2?1:2);if(st%4===0)H('kick',2)}return h}
 if(type==='toms'){if(st===0&&bar%2===0)H('crash',2);if(st%4===0)H('kick',st%8===0?2:1);H(['ht','ht','lt','lt'][Math.floor(st/4)%4]||'lt',st%4===0?2:1);return h} // rounds down the toms
 if(type==='snare'){if(st===0)H('crash',2);if(st%8===0)H('kick',2);H('snare',st%4===0?2:(r(1)<.85?1:0)||1);return h.filter(x=>x[1])} // rolls with accents
 if(type==='tribal'){const P=[1,0,0,1,0,0,1,0,1,0,1,0,0,1,0,0];if(P[st])H('lt',st%8===0?2:1);if(st%4===0)H('kick',2);if(st%8===4)H('ht',1);if(r(2)<.25)H('rim',1);return h} // floor-tom and kick patterns
 if(type==='rock'){if(st===0)H('crash',2);if(st%4===0||r(1)<.3)H('kick',st%4===0?2:1);if(st%8===4||r(2)<.35)H('snare',st%8===4?2:1);if(bar%2===1&&st>=8)H(st<12?'ht':'lt',st%2?1:2);else if(st%2===0)H('ch',1);return h}
 if(type==='funk'){const odd=(bar-SOLO.from)%2===1;if([0,3,10].includes(st))H('kick',st===0?2:1);if(st===4||st===12)H('snare',2);else if([7,9,15].includes(st)&&r(1)<.8)H('snare',.3);if(odd&&st>=10){H(st<12?'ht':st<14?'snare':'lt',st%2?1:2);return h}if(st===6)H('oh',1);else if(!(odd&&st>=10))H('ch',st%4===2?1:.5);return h} /* funk: ghost notes, 16th hats, a lick every other bar */
 if(type==='latin'){if([0,3,6,10,12].includes(st))H('rim',2);if([7,14].includes(st))H('lt',2);if(st===11)H('ht',1);if(st===3||st===8)H('kick',st===3?2:1);if(st%2===0)H('sh',st%4===0?1:.5);if(st===15&&(bar-SOLO.from)%2===1)H('ht',2);return h} /* latin: cascara on the rim, tumbao on the toms */
 if(type==='metal'){H('kick',st%4===0?2:.85);if(st===0||st===8&&(bar-SOLO.from)%2===0)H('crash',2);if((bar-SOLO.from)%2===1&&st>=8){H(['ht','ht','lt','lt'][Math.floor((st-8)/2)],2);return h}if(st===4||st===12)H('snare',2);return h} /* metal: double kick 16ths, crash accents, tom runs */
 if(type==='half'){if(st===0||st===3||st===10&&r(1)<.6)H('kick',2);if(st===8)H('snare',2);if(st%2===0)H('ride',st%4===0?1:.6);if((bar-SOLO.from)%2===1&&st>=10){H(st<12?'snare':st<14?'ht':'lt',2);if(st%2===1)H('snare',.35)}return h} /* half-time: heavy backbeat on 3, flams and tom fills */
 if(type==='build'){const n=Math.max(1,SOLO.to-SOLO.from),pr=((bar-SOLO.from)*16+st)/(n*16),every=pr<.25?4:pr<.5?2:1,vv=.3+.7*pr;if(st%4===0)H('kick',Math.max(.4,vv));if(st%every===0)H('snare',vv);if(pr>.75&&st%2===0)H(st%4===0?'lt':'ht',vv);if(bar===SOLO.to-1&&st===15){H('kick',2);H('lt',2)}return h} /* build-up: a snare roll that gets denser and louder into the next part */
 if(type==='call'){if(st===0)H('crash',2);if(st%4===0)H('kick',2);const pool=['snare','ht','lt','snare'];if(r(2)<.75)H(pool[Math.floor(r(3)*4)],st%4===0?2:1);return h} /* call and response: the drummer answers the band every other bar */
 if(type==='jazz'){if(st%4===0||st%4===3)H('ride',st%8===0?2:1);if(st%8===4)H('ch',1);if(r(1)<.28)H('snare',1);if(r(2)<.12)H('kick',1);if(st===14&&r(3)<.5)H('ht',1);return h} // ride, comping snare, feathered kick

 if(st===0&&bar%2===0)h.push([TIX.crash,2]);if(st%8===0||r(1)<.18)h.push([TIX.kick,st%8===0?2:1]);
 const pool=bar%4===3?['ht','ht','lt','lt','snare']:['snare','snare','ht','lt','snare'],den=bar%4===3?.95:.7;
 if(r(2)<den){const id=pool[Math.floor(r(3)*pool.length)];h.push([TIX[id],st%4===0?2:1])}else if(st%2===0)h.push([TIX.ch,1]);return h}
/* step extras: chance (probability), flam and roll per step, saved per drum loop in S.sx[loop]['track:step'] */
const SXget=(li,i,st)=>S.sx?.[li]?.[i+':'+st]||null;
function SXset(i,st,x){S.sx=S.sx||{};const L=S.sx[S.cur]=S.sx[S.cur]||{},k=i+':'+st;const v={p:x.p??1,f:!!x.f,r:x.r||1};if(v.p>=1&&!v.f&&v.r<=1)delete L[k];else L[k]=v}
const sxLabel=x=>!x?'':[x.p<1?Math.round(x.p*100)+'%':'',x.f?'fl':'',x.r>1?'×'+x.r:''].filter(Boolean).join(' ');
const schedule=AHEAD.place(placeNotes);
function placeNotes(){
 while(nextT<ac.currentTime+.2+AHEAD.extra(ac.__decBusy?.())){
  if(step===0)LV()?.bar(songPos,nextT); /* Live tab: clips and scenes you launched start on this bar */
  const t=swung(step,nextT),DT=timeOf('drums');let li;
  if(!DT)li=drumStep(step,songPos,nextT);
  else{ownSteps(DT,step,songPos,nextT,(k,b,tt)=>{SDF=DT.f;try{li=drumStep(k,b,tt)}finally{SDF=1}});RDH=null;li??=LASTLI} /* the drums at a tempo or place of their own: the band keeps to the grid, not to the drummer */
  LASTLI=li;
  bandStep(step,t,songPos,nextT);FIRST=false;tlFx(t,songPos,step);try{KL.step(nextT)}catch(e){console.warn('kloop',e)}METRO?.step(step,nextT);SMPD?.step(songPos,step,nextT,t,stepDur()); /* the Sampler tab's pads */
  queue.push({step,t,li,bar:songPos});
  step=step+1>=BL()?0:step+1;nextT+=stepDur();if(step===0)songPos++;
 }
}
let LASTLI=0;const swung=(step,t,sd=stepDur())=>{const LG=LV()?.groove?.(),SW=LG?LG.swing:S.swing,SR=LG?LG.sr:S.sres;if(SR===8)return step%4===2?t+4*sd*(SW/100)-2*sd:t;return step%2===1?t+2*sd*(SW/100)-sd:t}; /* where a step falls with the swing */
/* the drums' step: real drummer, drum loop, pattern, fills, brushes. Returns the drum loop that plays (for the grid on screen) */
function drumStep(step,songPos,nextT){
  const t=swung(step,nextT);
  const dOff=LOFF('drums',songPos+step/BL()); /* Timeline: the drums rest outside their blocks */
  const dSrc=LV()?null:TLS('drums',songPos+step/BL()),DB=dSrc?dSrc[0]:songPos,DS=dSrc?dSrc[1]:step; /* a pasted drum block plays the bars it was copied from */
  const DV=inSolo(songPos)?null:partDr(DB)==='off'?'off':S.thi?thCellAt('drums',DB)?.a:null,dRest=DV==='off'; /* the drums' own choice for this theme */
  if(dRest){if(DLS.length)DLS.splice(0).forEach(x=>{try{x.stop(nextT)}catch(e){}})}else if(!dOff)dloopBar(nextT,DB,DS);
  const RG=inSolo(songPos)?null:partRG(DB);let seam=false;
  if(DS!==0&&RDNOW!==undefined&&RG!==RDNOW){ /* another drummer or beat was picked in the middle of the bar: it takes over here, at the same place in the bar, and the old one's waiting hits go (Dary, Dec 31: "upplever inte att det byts trummversioner") */
   const from=RDNOW?Math.max(RDTO,ac.currentTime+.001):Math.max(nextT-.03,ac.currentTime+.001);seam=!!RDNOW&&!RG;RDQ.length=0;RDH=null; /* seam: the old drummer's hits on this step are placed already, the programmed beat starts on the next */
   if(RG&&!dOff){rdBar(RG,nextT-DS*stepDur(),DB);for(let k=RDQ.length;k--;)if(RDQ[k][0]<from)RDQ.splice(k,1);if(RDH)RDH=RDH.filter(h=>h[0]>=from)}
  }else if(RG&&DS===0&&!dOff)rdBar(RG,nextT,DB);else if(DS===0)RDH=null;RDNOW=RG;rdFlush(nextT+stepDur()+.05); /* a real drummer plays the bar (the programmed beat rests) */
  const LG=LV()?.groove?.(); /* Live: a row's basic groove brings its own drum pattern and swing */
  const h=S.human/100;
  let pat=S.pat,li=S.cur;
  if(!S.song&&S.dlay?.length>1){const L=S.dlay.map(i=>i===S.cur?S.pat:S.loops[i]).filter(Boolean);pat=TRACKS.map((_,r)=>Array.from({length:16},(_,k)=>Math.max(...L.map(P=>P[r]?.[k]||0))))} /* patterns played together (Kit view: Layer) */
  if(S.song){const ch=chainIdx();if(ch.length){li=ch[((DB%ch.length)+ch.length)%ch.length];pat=partPat(DB,LP(li))}}
  if(LG){pat=LG.p;li=-1}else{const x=LV()?.loop();if(x!=null){li=x;pat=LP(x)}if(LV())pat=partPat(DB,pat)} /* Live: the drum clip's pattern (or its row's basic groove), as a variation when the row asks for one */
  if(PRV){if(PRV.at==null&&step===0)PRV.at=songPos;if(PRV.at!=null){const b=songPos-PRV.at;if(b>=PRV.bars)PRV=null;else{const r=prvPat(PRV,b);pat=r.p;li=r.li}}} /* Kit view ▶ Hear: the chosen pattern(s) take over the drums for a few bars, then the beat comes back */
  const sb=inSolo(songPos)?songPos+1:0;
  const DF=LG?1:tfeelOf('drums'),TR=DF===1?(S.trate||{}):Object.fromEntries(TRACKS.map((_,i)=>[i,(+(S.trate||{})[i]||1)*DF])),solo0=!!sb; /* the kit's own tempo (mixer: Tempo, half or double time) on top of each drum's own speed */
  {const m=MX.drums,mode=S.mx?.drums?.swp;if(m&&(mode||m._sw)){if(sb&&mode){const k=(songPos-SOLO.from)*16+step,n=Math.max(1,SOLO.to-SOLO.from)*16,p=k/n,v=mode==='lr'?-.9+1.8*p:mode==='rl'?.9-1.8*p:.9*Math.sin(k/16*Math.PI);m.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,v)),t,.03);m._sw=1}else if(m._sw){m._sw=0;m.pan.pan.setTargetAtTime((+S.mx?.drums?.pan||0)/100,t,.15)}}} /* the drum solo travels across the stereo field (mixer: Solo moves) */
  if(S.dxt&&!solo0&&!dOff&&!PRV&&!/^(off|kh|less)$/.test(DV||''))for(const id in S.dxt){const i=TIX[id],v=DXP[id]?.[DS%16];if(v&&!S.mute[i]&&!dkInBeat(i,RG,[pat]))trig(i,Math.max(ac.currentTime,t+(Math.random()-.5)*.012*h),v*(1-h*.2*Math.random()))} /* drums chosen in from outside the beat */
  if(!solo0&&!RG&&!seam&&!dOff)TRACKS.forEach((_,i)=>{const r=+TR[i]||1;if(r===1||S.mute[i]||DV&&!drumVary(DV,TRACKS[i].id,DS/4,1))return;const a=DB*16+DS;for(let k=Math.ceil(a*r-1e-9);k<(a+1)*r-1e-9;k++){const v=pat[i][((k%16)+16)%16];if(!v)continue;const tt=t+(k/r-a)*stepDur(),vel=(v===2?1:.62)*(1-h*.3*Math.random())*(.4+.6*dynArc(songPos));trig(i,Math.max(ac.currentTime,tt+(Math.random()-.5)*.018*h),vel)}}); /* a drum with its own speed: half, three-quarter, triplet or double time over the same beat */
  if(!dOff&&!solo0&&TMODE())timpStep(DS,DB,t);
  if(!RG&&!seam&&!dOff)thDrums(drumHits(pat,DS,DB),DV,DS,DB).filter(([i,v,so])=>so||solo0||(+TR[i]||1)===1).forEach(([i,v,so,fl,dt])=>{DSOLO=so?sb:0;if(fl&&!((S.fvol??100)>0))return;
   const jit=(Math.random()-.5)*.018*h, vel=(v===2?1:v===1?.62:v)*(1-h*.3*Math.random())*(so?1:(.4+.6*dynArc(songPos)))*(fl?((S.fvol??100)/100)**1.5:1); /* fills and tom rolls have their own volume */
   const x=!so&&!fl&&!dt&&pat[i]?.[DS]?SXget(li,i,DS):null;if(x&&x.p<1&&Math.random()>=x.p)return; /* a step's own chance to play */
   if(x?.f)trig(i,Math.max(ac.currentTime,t+jit-.028),vel*.45); /* flam: a soft grace stroke just before */
   if(x?.r>1){for(let k=1;k<x.r;k++)trig(i,Math.max(ac.currentTime,t+jit+k*stepDur()/x.r),vel*(.7+.3*k/x.r))} /* roll: the step played 2, 3 or 4 times */
   trig(i,Math.max(ac.currentTime,t+jit+(dt||0)*stepDur()),vel);if(!so&&!fl&&v===1&&i===TIX.snare&&ROLL())trig(i,Math.max(ac.currentTime,t+jit+stepDur()/2),vel*.85)});DSOLO=0;
  if(S.dstick==='sweep'&&!S.dmute&&!dOff&&!/^(off|kh)$/.test(DV||'')&&DS%8===0){const si=TIX.snare;if(S.vol[si]>0){const g=ac.createGain();g.gain.value=(S.vol[si]/100)**1.5*(.4+.6*dynArc(songPos));g.connect(drumBus);BRU.init(ac);BRU.sweep(t,8*stepDur(),.8,g)}} /* brush sweeps: the brush circles the snare under the beat, half a bar at a time */
  return li}
let lastDrawn=-1,songPos=0,playLi=-1,playBar=-1;
const SEQ=()=>{const o=[];(S.arr||[]).forEach(x=>{for(let i=0;i<x.bars;i++)o.push(x)});return o};
/* Timeline window (src/timeline.js): song length in bars, and whether an instrument rests in a bar (outside its blocks) */
/* Timeline block sound (Dary Dec 20: volume and effects per piece of an instrument): each block may carry v (dB), pan, tone (-100 dark .. +100 bright),
   echo (send %), fi/fo (fade in/out in bars). A small chain is put after the channel's pan only once a track uses it: pan -> rp -> lp -> hs -> rg -> mute, rg -> re -> echo */
let TLCUR=0;const tlPos=()=>Math.max(0,(songPos*BL()+step-(nextT-ac.currentTime)/stepDur())/BL())%TLEN(),tlResume=()=>{const c=Math.round(TLCUR*BL())/BL();return c>=TLEN()-.01?0:c}; /* Timeline cursor in bars */
const TLFX=new Set();window.__p16tlfx=()=>Object.fromEntries(Object.entries(MX).filter(([,v])=>v.rf).map(([k,v])=>[k,{g:+v.rf.rg.gain.value.toFixed(3),lp:Math.round(v.rf.lp.frequency.value)}])); /* test hook */
function rfx(id){const M=MX[id];if(!M||!ac)return null;if(M.rf)return M.rf;const rp=ac.createStereoPanner(),lp=filt('lowpass',22000,.7),hs=filt('highshelf',3000,.7),rg=ac.createGain();
 try{M.pan.disconnect(M.mu)}catch(e){}chain(M.pan,rp,lp,hs,rg,M.mu);M.rf={rp,lp,hs,rg,re:null,last:{}};return M.rf}
function tlFx(t,bar,step){const T=S.tl,on=!!T?.on,n=TLEN(),b=(((bar+step/BL())%n)+n)%n;
 if(on)for(const id in T.lanes||{})if((T.lanes[id]||[]).some(r=>r.v||r.pan||r.tone||r.echo||r.fi||r.fo))TLFX.add(id);
 if(on)for(const id in T.lines||{})TLFX.add(id); /* the level line of a track (src/levelline.js) */
 TLFX.forEach(id=>{const X=rfx(id);if(!X)return;const r=on?(T.lanes?.[id]||[]).find(q=>b>=q.s&&b<q.s+q.l):null;
  let g=1,pan=0,lpf=22000,hsg=0,ec=0;if(r){const pos=b-r.s;let f=1;if(r.fi>0)f=Math.min(f,pos/r.fi);if(r.fo>0)f=Math.min(f,(r.l-pos)/r.fo);
   g=Math.pow(10,(+r.v||0)/20)*Math.max(0,Math.min(1,f));pan=(+r.pan||0)/100;const tn=+r.tone||0;lpf=tn<0?22000*Math.pow(.036,-tn/100):22000;hsg=tn>0?tn/100*9:0;ec=(+r.echo||0)/100*.7}
  if(on&&T.lines?.[id])g*=levelAt(T.lines[id],b);
  const L=X.last,set=(k,prm,v)=>{if(L[k]!==v){L[k]=v;prm.setTargetAtTime(v,Math.max(ac.currentTime,t),.02)}};
  set('g',X.rg.gain,g);set('p',X.rp.pan,pan);set('l',X.lp.frequency,lpf);set('h',X.hs.gain,hsg);
  if(ec>0&&!X.re){X.re=ac.createGain();X.re.gain.value=0;X.rg.connect(X.re);X.re.connect(echoBus().in)}if(X.re)set('e',X.re.gain,ec);
  if(!on)TLFX.delete(id)})}
/* a block can play the music of another place in the song (a pasted copy): block.o = how far it was moved, in bars */
function TLS(id,pos){const T=S.tl;if(!T?.on)return null;const L=T.lanes?.[id];if(!L)return null;const n=TLEN(),b=((pos%n)+n)%n,r=L.find(q=>b>=q.s&&b<q.s+q.l);if(!r||!r.o)return null;
 let c=pos-r.o;const n2=Math.floor(c+1e-9),st=Math.round((c-n2)*BL());return st>=BL()?[n2+1,0]:[n2,st]}
let H2=null,OFFC={bar:-1,m:new Map()};function offEv(cb,bar){if(OFFC.bar!==bar)OFFC={bar,m:new Map()};if(!OFFC.m.has(cb))OFFC.m.set(cb,bandBar(cb).ev);return OFFC.m.get(cb)}
const TLEN=()=>S.song&&S.useArr&&S.arr?.length?SEQ().length:(S.tl?.bars||16),TLO=(id,bar)=>!!S.tl?.on&&tlOff(S,id,bar,TLEN());
/* Live tab (src/live.js, Dary Dec 20): while Live is on, the clip grid decides who plays, the drum pattern, the band's variation and the chords. Off = nothing changes */
function LV(){return window.__live?.on?window.__live:null}function LOFF(id,bar){const L=LV();return L?L.off(id,bar):TLO(id,bar)}
function lvEv(id,bar){const L=LV();if(!L)return null;const v=L.bv(id,bar),g=L.bv(undefined,bar);if(v===g)return null;if(LVE.bar!==bar)LVE={bar};const k=v??'def';if(!LVE[k]){LVV=k;try{LVE[k]=bandBar(bar).ev}finally{LVV=null}}return LVE[k][id]||[]} /* a band clip launched from another row plays that row's variation */
/* hearing patterns before switching them in (Kit view ▶ Hear) */
let PRV=null,PRVS=null;const LP=i=>i===S.cur?S.pat:S.loops[i];
function prvPat(P,b){const n=P.sel.length;if(P.mode==='layer'&&n>1){const L=P.sel.map(LP).filter(Boolean);return {li:P.sel[0],p:TRACKS.map((_,r)=>Array.from({length:16},(_,k)=>Math.max(...L.map(X=>X[r]?.[k]||0))))}}const li=P.mode==='alt'?P.sel[b%n]:P.sel[0];return {li,p:LP(li)}}
function prvStop(){PRV=null;if(PRVS){clearInterval(PRVS.tm);PRVS=null}}
function prvSolo(P){initAudio();ac.resume();const S0={k:0,t:ac.currentTime+.08,P};S0.tm=setInterval(()=>{if(playing||!PRVS){prvStop();return}const n=BL(),tot=P.bars*n;while(S0.k<tot&&S0.t<ac.currentTime+.2){const st=S0.k%n,b=Math.floor(S0.k/n),{p}=prvPat(P,b);let t=S0.t;if(S.sres===8){if(st%4===2)t+=4*stepDur()*(S.swing/100)-2*stepDur()}else if(st%2===1)t+=2*stepDur()*(S.swing/100)-stepDur();
 TRACKS.forEach((_,i)=>{const v=p[i]?.[st];if(v&&!S.mute[i])trig(i,Math.max(ac.currentTime,t),v===2?1:.62,true)});S0.k++;S0.t+=stepDur()}if(S0.k>=tot&&ac.currentTime>S0.t)prvStop()},25);PRVS=S0}
const chainIdx=()=>S.useArr&&S.arr?.length?SEQ().map(x=>x.loop):S.chain.toUpperCase().replace(/[^A-H]/g,'').split('').map(c=>c.charCodeAt(0)-65);
function draw(){
 if(!playing)return;
 while(queue.length>1&&queue[1].t<=ac.currentTime)queue.shift();
 const q0=queue.length&&queue[0].t<=ac.currentTime?queue[0]:null,cur=q0?q0.step:-1;
 if(q0&&q0.bar!==playBar){playBar=q0.bar;markChord(playBar)}
 if(q0&&q0.li!==playLi){playLi=q0.li;if(S.song&&S.cur!==playLi){S.loops[S.cur]=S.pat;S.cur=playLi;S.pat=S.loops[playLi];render();lastDrawn=-1}renderLoops()}
 if(cur!==lastDrawn){markCol(lastDrawn,false);markCol(cur,true);lastDrawn=cur}
 requestAnimationFrame(draw);
}
function markCol(c,on){if(c<0)return;
 document.querySelectorAll(`.st[data-s="${c}"]`).forEach(b=>{b.classList.toggle('now',on);b.classList.toggle('hit',on&&b.classList.contains('v1')||on&&b.classList.contains('v2'))});
 const r=document.querySelectorAll('.ruler i')[c];if(r)r.classList.toggle('on',on);
 document.querySelectorAll('.ruler').forEach(rl=>rl.children[c]?.classList.toggle('on',on));
}
AHEAD.on(()=>{if(playing)schedule()});
function start(b0){window.__songStop?.();window.__p16last='band';initAudio();ac.resume();playing=true;RDNOW=null;step=0;songPos=typeof b0==='number'?Math.floor(b0):0;if(typeof b0==='number')step=Math.min(BL()-1,Math.round((b0-songPos)*BL())); /* the Timeline can start from a bar */playLi=-1;playBar=-1;bandEv=null;nextT=ac.currentTime+.15+ownLead();FIRST=true;/* placing the first notes takes a moment, more with the mixer open: at .06 s the first ones came late */queue.length=0;RDQ.length=0;AHEAD.go(.5);timer=setInterval(schedule,25);requestAnimationFrame(draw);setPlayUI()}
/* Drum loop (Dary, Dec 19 "ser inte min loop under drumkit"): a loop made from a song plays as the drums, restarted on its first bar every N bars, fitted to the tempo */
const DLS=[];
function dloopBar(t,bar,st){const b=S.dloop&&MINE[S.dloop];if(!b||!b._loop||S.dmute||!drumBus)return;if(!DLG){DLG=ac.createGain();DLG.gain.value=dSoloAny()?0:1;DLG.connect(drumBus)} /* the recorded loop is silent while one drum is soloed */const n=b._loop.bars||4,bl=BL(),k=(((bar%n)+n)%n)*bl+st,N=n*bl,len=N*stepDur();
 if(S.dlpitch){ /* Keep pitch: the loop is cut into its 16ths and each piece starts on its own step at normal speed, so a new tempo changes only the timing, at once */
  const seg=b.duration/N,d=Math.min(seg,stepDur())+.004,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.002);g.gain.setValueAtTime(1,t+d-.004);g.gain.linearRampToValueAtTime(0,t+d);
  s.connect(g);g.connect(DLG);s.start(t,k*seg,d+.01);s.stop(t+d+.02);DLS.push(s);s.onended=()=>{const i=DLS.indexOf(s);if(i>=0)DLS.splice(i,1);try{g.disconnect()}catch(e){}};return}
 const r=b.duration/len; /* tape speed: tempo and pitch move together, like a record */
 DLS.forEach(x=>{if(x._vs&&!x._end)try{x.playbackRate.setValueAtTime(r,t)}catch(e){}}); /* a tempo change is heard on the next 16th, not at the next loop */
 const live=DLS.some(x=>x._vs&&!x._end);if(k&&(live||st))return; /* mid-cycle: only a loop switched on at a bar line joins in, at its place in the cycle */
 DLS.forEach(x=>{if(x._vs&&!x._end){x._end=1;try{x.stop(t+.003)}catch(e){}}});
 const s=ac.createBufferSource();s._vs=1;s.buffer=b;s.playbackRate.value=r;s.connect(DLG);s.start(t,k?k/N*b.duration:0);DLS.push(s);s.onended=()=>{const i=DLS.indexOf(s);if(i>=0)DLS.splice(i,1)}}
function dloopFill(){const el=$('dloop');if(!el)return;const L=Object.keys(MINE).filter(n=>MINE[n]?._loop).sort();const h='<option value="">Off</option>'+L.map(n=>`<option${n===S.dloop?' selected':''}>${n.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</option>`).join('');if(el._h!==h){el.innerHTML=h;el._h=h}el.value=S.dloop&&MINE[S.dloop]?S.dloop:'';if($('dloopBeat'))$('dloopBeat').checked=!!S.dloopBeat;if($('dlpitch'))$('dlpitch').checked=!!S.dlpitch}
function stop(){spotOut(null,ac?ac.currentTime+.05:0);if(ac&&bandBus&&S.turns)bandBus.gain.setTargetAtTime(.5,ac.currentTime+.3,.05);BSY?.stop();if(ac)AHEAD.drop(ac.currentTime);DHIT.length=0;PBAR=null;window.__live?.stopped?.();SMPD?.stopped();if(ac)GL.damp(ac.currentTime);KL.stopRec();if(playing&&ac&&S.tl?.on)TLCUR=tlPos(); /* the Timeline cursor stays where you stopped */PRV=null;DLS.splice(0).forEach(x=>{try{x.stop()}catch(e){}});VPAD?.h.off(ac?ac.currentTime:0);VPAD=null;if(ac)loopsOff(ac.currentTime);playing=false;playLi=-1;playBar=-1;markChord(-1);renderLoops();clearInterval(timer);markCol(lastDrawn,false);lastDrawn=-1;setPlayUI()}
let PUI=null;function setPlayUI(){const on=anyPlaying();if(on===PUI)return;PUI=on;$('play').classList.toggle('on',on);$('play').setAttribute('aria-label',on?'Stop':'Play');$('pico').innerHTML=on?'<rect x="6" y="6" width="12" height="12" rx="1"/>':'<path d="M7 4l13 8-13 8z"/>'}

/* ---------- UI ---------- */
function renderLoops(){window.__rollDraw?.();const el=$('loops');if(!el)return;
 el.innerHTML='ABCDEFGH'.split('').map((c,i)=>`<button class="lb${i===S.cur?' cur':''}${S.loops[i].some(r=>r.some(v=>v))?' has':''}${playing&&i===playLi?' play':''}" data-l="${i}" aria-label="Loop ${c}" aria-pressed="${i===S.cur}">${c}</button>`).join('');
 {const ch=!!(S.song&&!S.useArr);$('song').classList.toggle('on',ch);$('song').setAttribute('aria-pressed',ch);$('song').textContent=ch?'Chain on':'Play chain'}}
function render(){
 {const bv=$('beatVar');if(bv&&bv.options.length>1){const ref=S.beatSig||JSON.stringify(PRESETS[S.genre]?.p||[]);bv.value=JSON.stringify(S.pat)===ref?(S.beatv||'std'):''}} /* once the beat is changed by hand (steps, Clear, New beat...), the list says so, and picking Standard brings the genre's beat back */
 const CORE=['kick','snare','ch','oh'],show=TRACKS.map((t,i)=>S.allTracks||CORE.includes(t.id)||S.pat[i].some(v=>v));
 $('more').textContent=S.allTracks?'Show used tracks':`Show all ${TRACKS.length} tracks`;$('more').setAttribute('aria-pressed',!!S.allTracks);
 const ruler=`<div class="row rh" aria-hidden="true"><span></span><div class="ruler">${Array.from({length:16},(_,i)=>`<i>${i+1}</i>`).join('')}</div></div>`;
 $('grid').innerHTML=ruler+TRACKS.map((t,i)=>show[i]?`<div class="row">
  <div class="tr"><button class="mute${S.mute[i]||dmx(t.id).m?' on':''}" data-m="${i}" aria-pressed="${!!(S.mute[i]||dmx(t.id).m)}" aria-label="Mute ${t.n}">M</button><button class="mute smp${SMP[i]?' on':''}" data-smp="${i}" aria-label="${SMP[i]?'Remove sample from':'Load your own sample for'} ${t.n}" title="${SMP[i]?'Remove your sample':'Load your own sample'}">S</button><span class="nm"><button class="name" data-a="${i}">${t.n}</button><select class="trate" data-tr="${i}" title="This drum's own speed" aria-label="${t.n} speed">${[['0.5','½×'],['0.75','¾×'],['1','1×'],['1.5','1½×'],['2','2×']].map(([v,l])=>`<option value="${v}"${String(S.trate?.[i]??1)===v?' selected':''}>${l}</option>`).join('')}</select></span>
  <input type="range" min="0" max="100" value="${S.vol[i]}" data-v="${i}" aria-label="${t.n} volume" id="vol-${t.id}"></div>
  <div class="steps">${S.pat[i].map((v,s)=>`<button class="st g${s>>2} v${v}" data-t="${i}" data-s="${s}" aria-label="${t.n} step ${s+1}"${s>=BL()?' style="opacity:.25" title="Not played: this groove has 3 beats to the bar"':''}>${(()=>{const l=sxLabel(SXget(S.cur,i,s));return l?`<span class="sxb">${l}</span>`:''})()}</button>`).join('')}</div></div>`:'').join('');
}
function syncCtl(){
 turnsUi();
 $('bpm').value=S.bpm;$('bpmv').textContent=$('bpml').textContent=S.bpm;
 $('swing').value=S.swing;$('swl').textContent=S.swing+'%';
 $('human').value=S.human;$('hul').textContent=S.human+'%';
 $('master').value=S.master;$('vol').textContent=S.master+'%';
 $('sres').value=S.sres;$('tape').value=S.tape;$('tpl').textContent=S.tape+'%';$('room').value=S.room;$('rml').textContent=S.room+'%';if($('fat')){$('fat').value=S.fat;$('ftl').textContent=S.fat+'%'}if($('dvol')){$('dvol').value=S.dvol;$('dvl').textContent=S.dvol+'%';$('dmute').classList.toggle('on',!S.dmute);$('dmute').setAttribute('aria-pressed',!S.dmute); /* lit = drums playing, like the switch at the top */if($('drumsTop')){$('drumsTop').classList.toggle('off',S.dmute);$('drumsTop').setAttribute('aria-pressed',!S.dmute);$('drumsTop').textContent=S.dmute?'Drums off':'Drums on'}$('dmute').textContent=S.dmute?'Drums off':'Drums on'}/* same switch as the one at the top, same words */$('kit').value=S.kit;$('key').value=S.key;$('preset').value=S.genre in PRESETS?S.genre:'Boom bap';$('edited').textContent=S.preset?'':'edited';
}
const DGRP=k=>{const p=PRESETS[k];if(p.fd)return 'Solo snare (one drum)';if(p.g==='Pipe band')return 'Pipe band (snare, tenors, bass drum)';if(p.g==='March, waltz, tango')return /march|snare roll/i.test(k)?'Marches (drum kit)':'Waltz, tango, polka';return p.g}; /* headings in the Genre list (Dary, 20 Dec: the march drums under their own headings); the genre's own group (p.g) still decides how it plays */
$('preset').innerHTML=[...new Set(Object.keys(PRESETS).map(DGRP))].map(g=>`<optgroup label="${g}">${Object.keys(PRESETS).filter(k=>DGRP(k)===g).map(k=>`<option>${k}</option>`).join('')}</optgroup>`).join('');
/* Genre in two steps (Dary, 20 Dec: "dropdown undermenyer under huvudrubriker"): a heading menu, then a menu with only that heading's genres. The full list (#preset) stays behind them: every other part of the app still sets and reads it */
{const ps=$('preset'),gs=document.createElement('select'),sub=document.createElement('select');gs.id='pgroup';sub.id='pgenre';gs.setAttribute('aria-label','Genre heading');sub.setAttribute('aria-label','Genre');gs.title='Main heading: what kind of music';sub.title='The genres under this heading';
 const groups=[...ps.querySelectorAll('optgroup')].map(g=>g.label);gs.innerHTML=groups.map(g=>`<option>${g}</option>`).join('');
 const fillSub=(g,keep)=>{const L=Object.keys(PRESETS).filter(k=>DGRP(k)===g);sub.innerHTML=(L.includes(keep)?'':`<option value="">Pick one (${L.length})…</option>`)+L.map(k=>`<option>${k}</option>`).join('');sub.value=L.includes(keep)?keep:''};
 let lastV=null;const sync=(force)=>{const v=ps.value;if(!PRESETS[v]||(!force&&v===lastV))return;lastV=v;const g=DGRP(v);gs.value=g;fillSub(g,v)}; /* follows the genre only when it changed: a heading you just opened stays open */
 gs.addEventListener('change',()=>{fillSub(gs.value,ps.value);if(!sub.value){try{sub.showPicker?.()}catch(e){}}});
 sub.addEventListener('change',()=>{if(!sub.value||sub.value===ps.value)return;ps.value=sub.value;ps.dispatchEvent(new Event('change'))});
 ps.addEventListener('change',()=>setTimeout(()=>sync(true),0));const w=document.createElement('span');w.className='pgwrap';w.append(gs,sub);ps.before(w);ps.classList.add('pgfull');
 const st=document.createElement('style');st.textContent='.topq .tq-genre{min-width:300px}.pgwrap{display:flex;flex-direction:column;gap:6px;width:100%}.pgwrap select{width:100%}select.pgfull{display:none!important}';document.head.append(st);
 setTimeout(()=>sync(true),0);setInterval(()=>sync(),800)}
$('grid').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.s!==undefined){const i=+b.dataset.t,s=+b.dataset.s,v=(S.pat[i][s]+1)%3;S.pat[i][s]=v;b.className=`st g${s>>2} v${v}`;
  if(v){initAudio();ac.resume();if(!playing)trig(i,ac.currentTime,v===2?1:.62)}S.preset='';syncCtl();save()}
 else if(b.dataset.m!==undefined){const i=+b.dataset.m;{const v=!(S.mute[i]||dmx(TRACKS[i].id).m);S.mute[i]=v;if(!v&&S.dmx?.[TRACKS[i].id])delete S.dmx[TRACKS[i].id].m}dkGrid();save()}
 else if(b.dataset.smp!==undefined){const i=+b.dataset.smp;if(SMP[i]){delete SMP[i];if(S.dmine)delete S.dmine[i];save();render()}else pickFile('d',i)}
 else if(b.dataset.a!==undefined){initAudio();ac.resume();trig(+b.dataset.a,ac.currentTime,1)}
});
function genExtras(){const P=S.pat,K=TIX,R=Math.random,set=(i,st,x)=>{if(!P[i][st])P[i][st]=1;SXset(i,st,{...(SXget(S.cur,i,st)||{}),...x})};
 if(S.sx)delete S.sx[S.cur];const bl=BL(),hat=P[K.ride].filter(Boolean).length>P[K.ch].filter(Boolean).length?K.ride:K.ch;
 for(const st of [3,7,11,15].filter(x=>x<bl))if(!P[K.snare][st]&&!P[K.snare][st-1]&&R()<.7)set(K.snare,st,{p:.45}); /* ghost notes that come and go */
 const acc=P[K.snare].map((v,st)=>v===2?st:-1).filter(x=>x>=0);if(acc.length)set(K.snare,acc[acc.length-1],{f:true}); /* a flam on the last backbeat */
 if(P[hat].some(Boolean)){set(hat,bl-2,{r:R()<.5?2:3});if(R()<.6)set(hat,Math.floor(bl/2)-2,{r:2,p:.6})} /* hi-hat rolls into the turn */
 if(R()<.6)set(K.snare,bl-1,{r:R()<.5?3:4,p:.5}); /* now and then a snare roll leads into the next bar */
 if(!P[K.kick][bl-2]&&R()<.7)set(K.kick,bl-2,{p:.35}); /* a kick pickup, sometimes */
 S.preset='';S.beatv='gen';S.beatSig=JSON.stringify(P);render();syncCtl();save()}
{const pop=document.createElement('div');pop.className='sxpop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Step options');document.body.append(pop);let cur=null;
 const close=()=>{pop.hidden=true;cur=null};
 const draw=()=>{const [i,st]=cur,x=SXget(S.cur,i,st)||{p:1,f:false,r:1},B=(k,v,l)=>`<button type="button" class="btn sm${(k==='p'?x.p:k==='f'?x.f:x.r)===v?' on':''}" data-k="${k}" data-v="${v}">${l}</button>`;
  pop.innerHTML=`<b>${TRACKS[i].n}, step ${st+1}</b><div><span>Chance</span>${[[1,'100%'],[.75,'75%'],[.5,'50%'],[.25,'25%']].map(([v,l])=>B('p',v,l)).join('')}</div><div><span>Flam</span>${B('f',false,'Off')}${B('f',true,'On')}</div><div><span>Roll</span>${[[1,'1'],[2,'2'],[3,'3'],[4,'4']].map(([v,l])=>B('r',v,l+'×')).join('')}</div><div><button type="button" class="btn sm" data-k="x">Clear</button><button type="button" class="btn sm" data-k="c">Done</button></div>`};
 $('grid').addEventListener('contextmenu',e=>{const b=e.target.closest('.st');if(!b)return;e.preventDefault();cur=[+b.dataset.t,+b.dataset.s];draw();pop.hidden=false;
  const r=b.getBoundingClientRect();pop.style.left=Math.min(innerWidth-260,Math.max(8,r.left))+'px';pop.style.top=(r.bottom+6+scrollY)+'px'});
 pop.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cur)return;const [i,st]=cur,k=b.dataset.k;
  if(k==='c'){close();return}
  const x={...(SXget(S.cur,i,st)||{p:1,f:false,r:1})};if(k==='x'){x.p=1;x.f=false;x.r=1}else x[k]=k==='f'?b.dataset.v==='true':+b.dataset.v;
  if(k!=='x'&&!S.pat[i][st])S.pat[i][st]=1; /* options on an empty step switch it on */
  SXset(i,st,x);S.preset='';render();save();draw();
  if(!playing&&k!=='x'){initAudio();ac.resume();const t=ac.currentTime+.03,sd=stepDur();if(x.f)trig(i,t,.3);for(let n=0;n<(x.r||1);n++)trig(i,t+.028+n*sd/(x.r||1),.75)}}); /* hear it */
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)close()});
 const st=document.createElement('style');st.textContent='.sxb{position:absolute;inset:auto 2px 1px auto;font:700 9px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 2px #000,0 0 3px #000;pointer-events:none;white-space:nowrap}.sxpop[hidden]{display:none}.sxpop{position:absolute;z-index:60;background:#1c1d22;border:1px solid #444;border-radius:8px;padding:8px 10px;box-shadow:0 8px 24px #000a;color:#ddd;font-size:12px;display:grid;gap:6px;min-width:240px}.sxpop div{display:flex;gap:4px;align-items:center}.sxpop span{width:52px;opacity:.8}';document.head.append(st)}
$('grid').addEventListener('change',e=>{const k=e.target.dataset?.tr;if(k===undefined)return;S.trate={...S.trate,[k]:+e.target.value};save()});
$('grid').addEventListener('input',e=>{if(e.target.dataset.v!==undefined){S.vol[+e.target.dataset.v]=+e.target.value;save()}});
/* The song's own tempo, for Reset beside the tempo (Dary, 26 Dec: "dragreglage för tempo och reset för tempo"). S.tp0={home,now}: home is what a genre, a song or a loop set, now is what you changed it to by hand.
   Whatever sets a tempo of its own afterwards makes "now" untrue, and then that tempo is the home, so nothing else in the app has to know about this */
const bpmHome=()=>S.tp0&&S.tp0.now===S.bpm?S.tp0.home:S.bpm,bpmHand=v=>{const h=bpmHome();S.bpm=v;if(v===h)delete S.tp0;else S.tp0={home:h,now:v}};
const bind=(id,key,f)=>$(id).addEventListener('input',e=>{if(key==='bpm')bpmHand(+e.target.value);else S[key]=+e.target.value;f&&f();syncCtl();save()});
bind('tape','tape',applyTape);bind('room','room',applyTape);bind('fat','fat',applyTape);bind('dvol','dvol',applyTape);
const dtog=()=>{S.dmute=!S.dmute;if(!S.dmute&&!(S.dvol>0))S.dvol=80;if(!S.dmute)window.__mixer?.unhide?.('drums'); /* drums switched on come back into the mixer too (removing the Drums channel with x had switched them off and hidden them) */applyTape();syncCtl();if(drumBus&&ac)drumBus.gain.setTargetAtTime(dG(),ac.currentTime,.05);save()}; /* turning the drums on with the drum volume at 0 brings the volume back (Dary, 19 Dec: drums could not be started) */$('dmute').addEventListener('click',dtog);$('drumsTop')?.addEventListener('click',dtog);bind('bpm','bpm');{const dg=$('dgate');if(dg){dg.value=S.dgate||0;$('dgl').textContent=S.dgate?S.dgate+'%':'off';dg.addEventListener('input',()=>{S.dgate=+dg.value;$('dgl').textContent=S.dgate?S.dgate+'%':'off';save()})}}
setTimeout(()=>{const sp=$('spre');if(sp){sp.innerHTML='<option value="">None (no preset, my own sound)</option>'+Object.keys(SPRE).map(n=>`<option>${n}</option>`).join('');sp.value='';$('spreTry').disabled=true;const msg=t=>$('spreMsg').textContent=t,btns=on=>{$('spreUse').disabled=$('spreBack').disabled=!on};
 const restore=()=>{if(!SPSNAP)return;const o=JSON.parse(SPSNAP);SPSNAP=null;btns(false);quietSwap(()=>{for(const k of Object.keys(S))if(!(k in o))delete S[k];Object.assign(S,o);refreshAll()})};
 $('spreTry').addEventListener('click',()=>{if(!sp.value)return;initAudio();ac.resume();if(!SPSNAP)SPSNAP=JSON.stringify(S);const pv=sp.value,mine=$('spreWith').value==='mine';quietSwap(()=>{if(sp.value!==pv||!SPSNAP)return;if(mine){const o=JSON.parse(SPSNAP);for(const k of ['pat','bpm','key','prog','style','swing','sres','genre','preset','song','roll','loops','cur','chain','arr','useArr'])if(k in o)S[k]=JSON.parse(JSON.stringify(o[k]))}
  applySpre(sp.value,mine);if(!mine){S.bon.harp=true;if(!SPRE[sp.value].snd?.harp)S.snd.harp=/punk/i.test(sp.value)&&!/post/i.test(sp.value)?'Distorted lead guitar':'Clean lead guitar'}refreshAll();if(!playing)$('play').click()});btns(true);msg(`Listening to "${sp.value}"${mine?' on your own music':' with its demo melody'}. Press Use this sound to keep it, or Back to mine.`)});
 if(/debug/.test(location.search)||localStorage.p16debug)window.__P16eng=()=>({sr:ac?.sampleRate,base:ac?.baseLatency,outL:ac?.outputLatency,osc:SY?.mode?.(),load:{...loadMsg},parts:BAND.filter(b=>S.bon[b.id]).map(b=>{const ce=CAT[b.id][S.snd[b.id]]||{};return {id:b.id,snd:S.snd[b.id],own:own(b.id),engine:Object.keys(ce).filter(k=>!['syn','oct','amp','eq','g','lv','bfx'].includes(k)).join('+')||'?',inst:(()=>{try{const x=getInst(b.id);return x==='loading'?'loading':x?'ok':'none'}catch(e){return 'err'}})()}})}); /* debug: which engine every band part really uses */
 $('spreUse').addEventListener('click',()=>{SPSNAP=null;SY?.loopOff?.(); /* a sound preset is the recorded band only: the Oscillator's play-along goes off */btns(false);save();msg(`Now using "${sp.value}".`)});
 $('spreBack').addEventListener('click',()=>{restore();msg('Back to your own settings.')});
 sp.addEventListener('change',()=>{$('spreTry').disabled=!sp.value;if(!sp.value){if(SPSNAP){restore();msg('No preset: your own sound.')}return}if(SPSNAP)$('spreTry').click()})}}); /* sound presets: try any of them safely, your own settings come back with one press */
{const si=$('simg');if(si){si.value=S.img||'fat';si.addEventListener('change',()=>{S.img=si.value;applyImg();save()})}}{const ml=$('mloud');if(ml){ml.value=String(+S.loud||0);ml.addEventListener('change',()=>{S.loud=+ml.value;applyImg();save()})}}bind('swing','swing');bind('human','human');
bind('master','master',()=>{if(out){out.gain.setTargetAtTime(S.master/100,ac.currentTime,.02);DOUT.gain.setTargetAtTime(S.master/100,ac.currentTime,.02);VOUT?.gain.setTargetAtTime(S.master/80,ac.currentTime,.02)}});
/* genre sound: picking a genre sets a typical kit, band sounds, amps, lead instrument, room, tape and playing style. Nothing is switched on by itself. */
const GSND={blues:{kit:'Studio drums II',rig:'Chicago blues',harp:'Harmonica',room:18,tape:25,fat:72,gmode:'style',pmode:'style'},
 rock:{kit:'Studio drums II',rig:'Rock band',harp:'Overdriven solo guitar',room:14,tape:20,fat:82,gmode:'strum',pmode:'comp'},
 punk:{kit:'Heavy 4-piece kit',rig:'Punk',harp:'Fuzz lead guitar',room:8,tape:35,fat:86,gmode:'power',pmode:'comp'},
 postpunk:{kit:'Studio drums II',rig:'Post-punk',harp:'Mellotron flute',room:28,tape:30,fat:72,gmode:'pick',pmode:'sustain'},
 metal:{kit:'Heavy 4-piece kit',rig:'Heavy',harp:'Distorted lead guitar',room:10,tape:10,fat:92,gmode:'power',pmode:'sustain'},
 pop:{kit:'Studio drums',rig:'Studio clean',harp:'Clean lead guitar',room:15,tape:10,fat:66,gmode:'strum',pmode:'comp'},
 funk:{kit:'Small acoustic kit',rig:'Funk',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Wurlitzer'},amp:{gtr:'Fender Twin Reverb'},harp:'Trumpet',room:10,tape:30,fat:70,gmode:'style',pmode:'stabs'},
 disco:{kit:'Studio drums',rig:'Funk',snd:{ep:'Wurlitzer',gtr:'Recorded solid-body single-coil',bass:'Finger bass (round, soft touch)'},amp:{gtr:'Fender Twin Reverb'},harp:'Violins (section)',room:18,tape:15,fat:72,gmode:'style',pmode:'comp'},
 hiphop:{kit:'Studio drums II',rig:'Soul and lo-fi',harp:'Tenor sax',room:10,tape:45,fat:84,gmode:'style',pmode:'sustain'},
 rnb:{kit:'Studio drums',rig:'Soul and lo-fi',snd:{ep:'Wurlitzer'},harp:'Soprano sax',room:20,tape:25,fat:76,gmode:'style',pmode:'sustain'},
 jazz:{kit:'Small acoustic kit',rig:'Jazz trio',harp:'Tenor sax',room:18,tape:35,fat:50,gmode:'style',pmode:'comp'},
 bossa:{kit:'Small acoustic kit',rig:'Acoustic',snd:{gtr:'Recorded hollow-body',bass:'Upright'},amp:{gtr:'Jazz warm'},harp:'Flute',room:16,tape:20,fat:45,gmode:'style',pmode:'comp'},
 dance:{kit:'Studio drums II',rig:'Studio clean',snd:{ep:'Wurlitzer'},harp:'Vibraphone',room:12,tape:10,fat:85,gmode:'style',pmode:'stabs'},
 reggae:{kit:'Small acoustic kit',rig:'Studio clean',snd:{ep:'Upright piano'},harp:'Trombone',room:25,tape:30,fat:70,gmode:'style',pmode:'stabs'},
 march:{kit:'Studio drums II',rig:'Studio clean',snd:{bass:'Tuba',ep:'Horns (brass section)',gtr:'Recorded hollow-body'},amp:{bass:'Direct',ep:'Direct',gtr:'Direct'},harp:'Trumpet',room:24,tape:10,fat:55,gmode:'style',pmode:'style',on:['bass','ep','harp']},
 waltz:{kit:'Small acoustic kit',rig:'Acoustic',snd:{bass:'Upright',ep:'Grand piano',gtr:'Recorded hollow-body'},amp:{bass:'Direct',ep:'Direct',gtr:'Jazz warm'},harp:'Violins (section)',room:28,tape:10,fat:40,gmode:'style',pmode:'style',on:['bass','ep','harp']},
 tango:{kit:'Small acoustic kit',rig:'Acoustic',snd:{bass:'Upright',ep:'Grand piano',gtr:'Recorded hollow-body'},amp:{bass:'Direct',ep:'Direct',gtr:'Jazz warm'},harp:'Violin',room:20,tape:15,fat:50,gmode:'style',pmode:'style',on:['bass','ep','harp']},
 afro:{kit:'Studio drums',rig:'Funk',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Wurlitzer'},amp:{gtr:'Fender Twin Reverb'},harp:'Trumpet',room:14,tape:20,fat:72,gmode:'style',pmode:'comp'}};
const GKIT={};Object.keys(PRESETS).forEach(n=>{if(PRESETS[n].g==='Pipe band')GKIT[n]='Tattoo drums'}); /* pipe band grooves: the real marching snare, tenors and bass drum */ /* a genre never picks a drum machine: Dary wants real drums */
const SPRE={
 'Heartland rock (Springsteen-like)':{pg:5.6,vol:{bass:37,gtr:27,ep:76,harp:41},dvol:30,rev:{bass:4,gtr:18,ep:22,harp:28},mp:'heartland',g:'Rock',bpm:124,key:4,prog:'Rock I–IV–V',style:'Pop',kit:'Studio drums II',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body crunch',ep:'Grand piano',harp:'Tenor sax'},amp:{bass:'Direct',gtr:'Marshall crunch (JCM2000)',ep:'Direct',harp:'Direct'},on:['bass','gtr','ep','harp'],room:22,tape:20,fat:44,img:'fat',dgate:15,gmode:'strum',pmode:'comp',lfx:{comp:30,echo:15}},
 '80s gated drums (Phil Collins-like)':{pg:3.7,vol:{bass:40,ep:45,harp:96},dvol:30,rev:{bass:6,ep:30,harp:35},mp:'gated80s',g:'Pop',bpm:96,key:2,prog:'Minor i–VI–III–VII',style:'Pop',kit:'Heavy 4-piece kit',snd:{bass:'Blues bass (warm, fingers)',ep:'CP80',harp:'Clean lead guitar'},amp:{bass:'Bass amp, tubes and 8x10 cabinet',ep:'Direct',harp:'Marshall clean (JCM2000)'},on:['bass','ep','harp'],room:10,tape:10,fat:47,img:'huge',dgate:75,pmode:'sustain',lfx:{chor:40,echo:30}},
 'Cold post-punk (Joy Division-like)':{pg:2.1,vol:{bass:77,gtr:53,harp:100},dvol:23,rev:{bass:10,gtr:45},mp:'postpunk',g:'Post-punk',bpm:132,key:9,prog:'Post-punk i–VI',style:'Post-punk',kit:'Studio drums II',snd:{bass:'Jazz bass punchy',gtr:'Recorded solid-body single-coil'},amp:{bass:'Bass amp, tubes and 8x10 cabinet',gtr:'Fender Twin Reverb'},on:['bass','gtr'],room:34,tape:30,fat:40,img:'fat',dgate:30,gmode:'pick',sfx:{gtr:{flang:35,echo:20},bass:{chor:30}}},
 'Psychedelic blues rock (Hendrix-like)':{pg:6.6,vol:{bass:30,gtr:24,harp:100},dvol:27,rev:{bass:5,gtr:22,harp:30},mp:'hendrix',g:'Rock',bpm:108,key:4,prog:'Minor blues',style:'Blues',kit:'Studio drums II',snd:{bass:'Jazz bass rock (distorted)',gtr:'Recorded solid-body crunch',harp:'Fuzz lead guitar'},amp:{bass:'Bass tube',gtr:'Marshall crunch (JCM2000)',harp:'Marshall crunch (JCM2000)'},on:['bass','gtr','harp'],room:20,tape:40,fat:45,img:'fat',gmode:'strum',lfx:{octu:40,chor:35,echo:15}},
 'Melancholic Finnish pop (Maustetytöt-like)':{pg:5.7,vol:{bass:38,gtr:49,ep:88,harp:77},dvol:30,rev:{bass:6,gtr:25,ep:28,harp:32},mp:'finnpop',g:'Pop',bpm:100,key:9,prog:'Minor ballad i–VI–iv–V',style:'Pop',kit:'Small acoustic kit',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Upright piano',harp:'Clean lead guitar'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Marshall clean (JCM2000)'},on:['bass','gtr','ep','harp'],room:25,tape:25,fat:33,img:'fat',gmode:'pick',pmode:'comp',lfx:{echo:25}},
 'Spacious prog rock (Pink Floyd-like)':{pg:8,vol:{bass:29,gtr:23,ep:96,harp:86},dvol:30,rev:{bass:8,gtr:40,ep:45,harp:45},mp:'floyd',g:'Rock',bpm:64,key:4,prog:'Dorian i7–IV7',style:'Soul',kit:'Studio drums II',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Grand piano',harp:'Single-coil lead guitar (S-style)'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Marshall clean (JCM2000)'},on:['bass','gtr','ep','harp'],room:40,tape:25,fat:38,img:'huge',gmode:'ring',pmode:'sustain',lfx:{echo:30}},
 'Orchestral pop rock (ELO-like)':{pg:8,vol:{bass:31,gtr:20,ep:100,harp:50},dvol:16,rev:{bass:6,gtr:20,ep:38,harp:35},mp:'elo',g:'Pop',bpm:120,key:0,prog:'Pop I–V–vi–IV',style:'Pop',kit:'Studio drums',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Strings section',harp:'Violins (section)'},amp:{bass:'Direct',gtr:'Direct',ep:'Direct',harp:'Direct'},on:['bass','gtr','ep','harp'],room:22,tape:15,fat:41,img:'huge',gmode:'strum',pmode:'sustain',lfx:{chor:25}},
 '70s Swedish pop (ABBA-like)':{pg:6.5,vol:{bass:50,gtr:31,ep:100,harp:70},dvol:24,rev:{bass:5,gtr:18,ep:22,harp:30},mp:'abba',g:'Disco',bpm:118,key:9,prog:'Pop I–V–vi–IV',style:'Pop',kit:'Studio drums',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Grand piano',harp:'Violins (section)'},amp:{bass:'Direct',gtr:'Direct',ep:'Direct',harp:'Direct'},on:['bass','gtr','ep','harp'],room:18,tape:15,fat:40,img:'fat',gmode:'strum',pmode:'stabs'},
 'Three-chord punk (Ramones-like)':{pg:0.2,vol:{bass:40,gtr:44,harp:90},dvol:30,rev:{bass:4,gtr:10},mp:'punk',g:'Punk',bpm:176,key:9,prog:'Punk I–V–vi–IV',style:'Punk',kit:'Heavy 4-piece kit',snd:{bass:'Jazz bass gritty',gtr:'Recorded solid-body distortion'},amp:{bass:'Bass tube',gtr:'Marshall lead (JVM)'},on:['bass','gtr'],room:8,tape:35,fat:47,img:'huge',gmode:'power'},
 'Classic soul (Motown-like)':{pg:5.4,vol:{bass:52,gtr:41,ep:100,harp:78},dvol:24,rev:{bass:5,gtr:15,ep:18,harp:22},mp:'motown',g:'Funk',bpm:104,key:0,prog:'50s I–vi–IV–V',style:'Soul',kit:'Small acoustic kit',snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Upright piano',harp:'Tenor sax'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Direct'},on:['bass','gtr','ep','harp'],room:24,tape:35,fat:38,img:'fat',pmode:'stabs'}};
let SPSNAP=null;
function refreshAll(){micSync();if(ac){mxApply();BAND.forEach(b=>applyAmp(b.id));applyLfx();applyImg();applyTape()}BAND.forEach(b=>{if(S.bon[b.id]&&!own(b.id))getInst(b.id)});if($('kit').value!==S.kit||!DK||DK.name!==S.kit){$('kit').value=S.kit;loadKit()}
 bandEv=null;MELO.cache={};if($('prog'))$('prog').value=S.prog;if($('style'))$('style').value=S.style;['gmode','pmode'].forEach(k=>{if($(k)&&S[k])$(k).value=S[k]});if($('dgate')){$('dgate').value=S.dgate||0;$('dgl').textContent=S.dgate?S.dgate+'%':'off'}if($('simg'))$('simg').value=S.img||'fat';
 render();syncCtl();renderBand();$('fxPart')?.dispatchEvent(new Event('change',{bubbles:true}));save()}
function applySpre(name,mine){const P=SPRE[name];if(!P)return;bsynOff();delete S.acab;delete S.mic;delete S.rback;delete S.rkeep;
 for(const k of ['ped','gbend','bmode','dstick','gtech','l2oct','l2part','lead2','lharm','lmode','loct','oamp','rot','rate','tfeel','tmv','snoff','soct','strum','sloop','lspd','lbars','fvol','pcol','blive'])delete S[k];S.fx=JSON.parse(JSON.stringify(DEF.fx));S.vol=DEF.vol.slice(); /* a preset starts from the clean sound it was made and measured with: earlier drive, octaves, techniques, Lead 2, rotary, loop modes and drum-track levels do not linger (Back restores them all) */
 if(!mine){delete S.wpin;S.genre=S.preset=P.g;S.mprof=P.mp;S.mprofG=P.g;const pp=PRESETS[P.g];if(pp){S.pat=pp.p.map(r=>r.slice());S.swing=pp.swing;S.sres=pp.sr}S.bpm=P.bpm;S.key=P.key;if(PROGS[P.prog])S.prog=P.prog;if(STYLES.includes(P.style))S.style=P.style;S.song=false}
 S.kit=P.kit;for(const [id,v] of Object.entries(P.snd||{}))if(CAT[id]?.[v])S.snd[id]=v;for(const [id,v] of Object.entries(P.amp||{}))if(AMPS[v])S.amp[id]=v;
 if(P.on)BAND.forEach(b=>{if(!EXTRA(b.id))S.bon[b.id]=P.on.includes(b.id)});S.band=true;Object.assign(S,{room:P.room,tape:P.tape,fat:P.fat,img:P.img,dgate:P.dgate||0});if(P.gmode){S.gmode=P.gmode;S.gmodePin=false}if(P.pmode){S.pmode=P.pmode;S.pmodePin=false}
 S.pg=P.pg||0;if(P.rev)for(const [id,v] of Object.entries(P.rev))if(S.fx[id])S.fx[id]={...S.fx[id],rev:v};for(const [id,v] of Object.entries(P.tone||{gtr:62,ep:62,harp:60,vox:58}))if(S.fx[id])S.fx[id]={...S.fx[id],tone:v}; /* presence: guitars, keys and lead a little brighter so they speak through the mix instead of sounding muffled */ /* each instrument's own room: drier bass, wetter keys and lead */if(P.vol)for(const [id,v] of Object.entries(P.vol))S.bvol[id]=Math.round(Math.min(100,100*(((v/100)**1.5)/sndTrim(id))**(1/1.5))); /* the preset's balance was measured before the level matching: keep it */if(P.dvol)S.dvol=Math.round(Math.min(100,80*(((P.dvol/80)**1.5)/KT())**(1/1.5))); /* the preset's drum level was measured before the kit levels were matched: keep its balance */ /* the preset's own mix: levels measured and balanced per instrument */
 S.lfx={...LFX_DEF,...(P.lfx||{})};S.sfx={};for(const [id,v] of Object.entries(P.sfx||{}))S.sfx[id]={...LFX_DEF,...v};refreshAll()} /* a sound preset: sound settings only, no melodies or recordings from anyone's records */
function cleanBand(){bsynOff();delete S.acab;delete S.mic;micSync?.();delete S.rback;delete S.rkeep; /* a genre is the whole sound (Dary 19 Dec: "Disco låter verkligen inte som disko"): leftovers from earlier work that shape the band are cleared, saved songs, loops and instruments stay */
 ['bass','gtr','ep','harp','vox'].forEach(id=>{if(S.idea?.sty?.[id])delete S.idea.sty[id]});if(S.idea?.gv)S.idea.gv.on=false;try{window.__ideasRender?.()}catch(x){} /* Ideas playing styles replaced the genre's own parts (Dary's punk guitars played 'strumOff') */

 if(S.thi)for(const e of Object.values(S.thi))if(e.c)for(const c of Object.values(e.c))delete c.p; /* a way of playing picked for one theme belonged to the old genre; how much each part changes stays, like themes B and C themselves */
 delete S.tfeel;delete S.tmv; /* a genre plays at its own tempo: half / double time per instrument starts from normal */
 S.human=20;S.blive=false;S.bvar='1';if($('blive'))$('blive').checked=false;if($('bvar'))$('bvar').value='1'; /* tight and steady, as the genre demos */
 if(S.mx)for(const id of ['drums',...BAND.map(b=>b.id)])delete S.mx[id]; /* mixer channel EQ, compressor, pan and sends back to flat (Dary's drums were panned right with full compression) */
 if(S.ped)for(const id of BAND.map(b=>b.id))if(S.ped[id]?.length)S.ped[id]=[];S.lfx={...LFX_DEF};S.sfx={};bandEv=null;MELO.cache={};setTimeout(()=>window.__mixer?.rebuild?.(),0)}
const LEGATO='Lead guitar, real legato, long sustain (Pianobook)';
function applyGenreSound(){SY?.loopOff?.();cleanBand();const [fam]=melProfile(),g=GSND[fam];if(!g)return;
 if(g.rig&&RIGS[g.rig]){$('rig').value=g.rig;$('rig').dispatchEvent(new Event('change'))}
 for(const [id,v] of Object.entries(g.snd||{}))if(CAT[id]?.[v]){S.snd[id]=v;if(wanted(id))getInst(id)}
 for(const [id,v] of Object.entries(g.amp||{})){S.amp[id]=v;applyAmp(id)}
 const gh=g.harp==='Overdriven solo guitar'&&CAT.harp[LEGATO]?LEGATO:g.harp; /* the standard lead guitar (Dary, 27 Dec) where the pack is installed */
 if(gh&&CAT.harp[gh]){S.snd.harp=gh;const ce=CAT.harp[gh];if(ce.amp){S.amp.harp=ce.amp;applyAmp('harp')}if(S.bon.harp)preload()}
 const kit=GKIT[S.genre]||g.kit;if(kit&&KITLIST_KEYS.includes(kit)&&kit!==S.kit){S.kit=kit;$('kit').value=kit;loadKit()}S.kitPin=0; /* Dary 19 Dec: "byt trumset efter genre": the drums define a genre, so a new genre always brings its kit; a kit you pick yourself lasts until the next genre change */ /* a kit you picked yourself stays when you change genre or band style (Dary, 19 Dec: Big Rusty kept turning into Studio drums II); only the pipe band swaps to its tattoo drums */
 if(g.on&&!S.tband&&PRESETS[S.genre]?.g==='March, waltz, tango'&&S.band){S.band=false;S.tbOff=true}if(PRESETS[S.genre]?.g==='Pipe band'&&S.band){S.band=false;S.tbOff=true} /* pipe band: the bagpipes are the band, so drums only */ /* march, waltz and tango: just the drums, unless you ask for the band */
 if(g.on&&S.tband&&S.genre!=='Snare roll'&&PRESETS[S.genre]?.g!=='Pipe band'){S.band=true;BAND.forEach(b=>{if(!EXTRA(b.id))S.bon[b.id]=g.on.includes(b.id)});BAND.forEach(b=>{if(S.bon[b.id]&&!own(b.id))getInst(b.id)})} /* march, waltz and tango bring their own band: tuba or upright bass, horns or piano, and a lead that plays the tune */
 S.room=g.room;S.tape=g.tape;S.fat=g.fat;if(!S.gmodePin)S.gmode=g.gmode;if(!S.pmodePin)S.pmode=g.pmode; /* a rhythm guitar / keys way of playing you picked yourself stays when the genre changes */['gmode','pmode'].forEach(k=>{const el=$(k)||PSEL?.[k];if(el)el.value=S[k]});applyTape();bandEv=null;renderBand()}
/* Pipe band and solo march snare (Dary, 20 Dec: "hör ingen virveltrumma ... vid val av march så ska bara trumma höras"): picking one of these genres makes the drum heard on its own, whatever was saved:
   drums on, the snare and rim not muted or pulled down, sticks (not brushes, wires on), the Tattoo drums kit, the written-out beat; and everything else stops: the band, a drum loop from a song (it silences the beat), a song's stems or a ready-made song playing along, "the others follow this loop". Your loops, songs and mixes stay saved. */
const MARCHX=n=>PRESETS[n]?.g==='March, waltz, tango'&&/march|snare roll/i.test(n); /* the marches of March, waltz, tango (not the waltzes, tangos or polka) */
function soloDrum(p){try{window.__p16desks?.forEach(d=>{try{if(d.playing())d.quiet()}catch(x){}});if(window.__stemSrc?.playing?.())window.__stemSrc.stop()}catch(x){}
 try{if(window.__songPlaying?.())window.__songStop?.()}catch(x){}
 if(window.__live?.on)document.getElementById('lvOn')?.click(); /* Live mode plays only launched clips, so the beat stayed silent: back to the normal player */
 if(S.dloop){if($('dloop')){$('dloop').value='';$('dloop').dispatchEvent(new Event('change'))}else S.dloop=null}if(S.lfol){S.lfol=null;S.lfsnap=null;MELO.cache={}}
 if(S.band){S.band=false;S.tbOff=true;renderBand()}S.tband=false;if($('tband'))$('tband').checked=false;
 if(S.dmute){if($('drumsTop'))$('drumsTop').click();else S.dmute=false}if(!(S.dvol>0))S.dvol=80;
 if(S.mx?.drums){S.mx.drums.mute=false;S.mx.drums.solo=false}
 if(S.mx)for(const id in S.mx)if(id!=='drums'&&S.mx[id]?.solo)S.mx[id].solo=false; /* a soloed band part would silence the drum */
 for(const id of ['snare','rim','kick','lt','ht']){const i=TIX[id];S.mute[i]=false;if(!(S.vol[i]>=40))S.vol[i]=80;if(S.dmx?.[id]){S.dmx[id].m=false}}if(S.dmx)for(const id in S.dmx)if(S.dmx[id]?.s)S.dmx[id].s=false;
 if(S.dstick&&S.dstick!=='sticks'){S.dstick='sticks';if($('dstick'))$('dstick').value='sticks'}S.snoff=false;if(S.dsrc){delete S.dsrc.snare;delete S.dsrc.rim}
 if(p.fd&&S.rdrum==='off')S.rdrum='auto';
 if((p.g==='Pipe band'||p.fd)&&S.kit!=='Tattoo drums'&&KITLIST['Tattoo drums']){S.kit='Tattoo drums';if($('kit'))$('kit').value=S.kit;loadKit()}S.kitPin=0;
 if(p.fd&&S.fdx?.pipe)fdPipe(true);
 mxApply();soloUi();window.__mixer?.unhide?.('drums');syncCtl();render()}
/* Solo snare add-ons (Dary, 20 Dec): the snare alone by default; tick to add the pipe band's big bass drum, the tenor drums, or the Highland bagpipe playing a melody over it */
function fdPipe(on){if(on){bsynOff(['harp']);S.band=true;S.tbOff=false;BAND.forEach(b=>{S.bon[b.id]=b.id==='harp'});if(CAT.harp['Highland bagpipe'])S.snd.harp='Highland bagpipe';S.lmode='melody';if($('lmode'))$('lmode').value='melody';if(!(S.bvol.harp>=40))S.bvol.harp=65;if(S.mx?.harp){delete S.mx.harp.mute}preload()}else{S.bon.harp=false;S.band=false}bandEv=null;MELO.cache={};renderBand();mxApply()}
{const ps=$('preset'),row=document.createElement('div');row.className='fdx';row.innerHTML='<small>Add to the snare:</small><label class="chk" title="The pipe band\'s big bass drum on the strong beats"><input type="checkbox" id="fdxBd"> Bass drum</label><label class="chk" title="Tenor drums: low tenor with the bass drum, high tenor between"><input type="checkbox" id="fdxTen"> Tenor drums</label><label class="chk" title="The recorded Highland bagpipe plays a melody over the drum, with its drones"><input type="checkbox" id="fdxPipe"> Bagpipe</label>';
 const st=document.createElement('style');st.textContent='.fdx{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;margin-top:6px}.fdx small{opacity:.75;width:100%}';document.head.append(st);
 (document.querySelector('.pgwrap')||ps).after(row);
 const show=()=>{row.style.display=PRESETS[S.genre]?.fd?'':'none';$('fdxBd').checked=!!S.fdx?.bd;$('fdxTen').checked=!!S.fdx?.ten;$('fdxPipe').checked=!!(S.fdx?.pipe&&S.band&&S.bon.harp)};show();setInterval(show,1000);ps.addEventListener('change',()=>setTimeout(show,0));
 const set=(k,v)=>{S.fdx={...(S.fdx||{}),[k]:v};if(k==='pipe')fdPipe(v);if(v&&(k==='bd'||k==='ten')&&!DK?.tattoo&&KITLIST['Tattoo drums']){S.kit='Tattoo drums';if($('kit'))$('kit').value=S.kit;loadKit()}save();show()};
 $('fdxBd').addEventListener('change',e=>set('bd',e.target.checked));$('fdxTen').addEventListener('change',e=>set('ten',e.target.checked));$('fdxPipe').addEventListener('change',e=>set('pipe',e.target.checked))}
$('preset').addEventListener('change',e=>{const p=PRESETS[e.target.value];if(!p)return;if(p.fd&&S.rdrum==='off')S.rdrum='auto'; /* a solo snare beat plays its written-out drumming, even if you once picked the programmed beat */if(S.idea?.st?.mg)S.idea.st.mg=''; /* Ideas starter melodies follow the new genre */S.preset=S.genre=e.target.value;S.pat=p.p.map(r=>r.slice());S.beatv='std';S.beatSig=JSON.stringify(S.pat);S.bpm=p.bpm;S.swing=p.swing;S.sres=p.sr;if(AUTO[S.genre]){[S.style,S.prog]=AUTO[S.genre];bandEv=null;renderBand()}{const gl=gProgs();if(gl.length&&!gl.includes(S.prog))S.prog=gl[0];progOpts();$('prog').value=S.prog;bandEv=null;MELO.cache={};renderBand()} /* the genre's own chords, listed first in the picker */{if(S.gsnd!==false){applyGenreSound();styleFromGenre();window.__vsGenre?.(S.genre,p.g)} /* a keyboard synth Dary picked gets a sound for the genre */if(S.genre==='Post-punk'&&S.gsnd!==false){S.fx.gtr.rev=55;S.fx.ep.rev=50;S.fx.bass.rev=14;S.room=28;BAND.forEach(b=>applyAmp(b.id));applyTape()}}if(PRESETS[S.genre]?.g==='March, waltz, tango'||PRESETS[S.genre]?.g==='Pipe band'){if((!S.tband||PRESETS[S.genre]?.g==='Pipe band')&&S.band){S.band=false;S.tbOff=true;renderBand()}}else if(S.tbOff){S.band=true;S.tbOff=false;renderBand()} /* leaving march, waltz and tango brings back the band that was on before */render();syncCtl();if(p.g==='Pipe band'||MARCHX(e.target.value))soloDrum(p);save()});
$('key').innerHTML=KEYS.map((k,i)=>`<option value="${i}">${k}</option>`).join('');
$('sres').addEventListener('change',e=>{S.sres=+e.target.value;save()});
$('kit').addEventListener('change',e=>{S.kit=e.target.value;S.kitPin=1;loadKit();applyTape();save()}); /* applyTape: kit level and the Rock studio kit's own squeeze follow the kit at once */
$('dloop')?.addEventListener('change',e=>{S.dloop=e.target.value||null;DLS.splice(0).forEach(x=>{try{x.stop(ac.currentTime+.02)}catch(er){}});const b=S.dloop&&MINE[S.dloop];
 const LL=leadLoop();if(b&&LL){$('kstat').textContent=`Drum loop "${S.dloop}" follows the ${BAND.find(x=>x.id===LL.id)?.n||LL.id} loop: ${S.bpm} BPM, in step with its bars`}else if(b?._loop?.bpm){S.bpm=Math.max(60,Math.min(180,Math.round(b._loop.bpm)));syncCtl();$('kstat').textContent=`Drum loop "${S.dloop}": ${b._loop.bars} bars, tempo set to its own ${S.bpm} BPM`}else if(!S.dloop)$('kstat').textContent='';save()}); /* the loop's own tempo, so it sounds as recorded */
$('dloopBeat')?.addEventListener('change',e=>{S.dloopBeat=e.target.checked;save()});
$('dloopRen')?.addEventListener('click',e=>{const n=S.dloop;if(!n||!MINE[n]){$('kstat').textContent='Pick a drum loop first';return}renameInline(e.currentTarget,n,t=>{$('kstat').textContent=t})});
$('dloopDel')?.addEventListener('click',e=>{const b=e.currentTarget,n=S.dloop;if(!n||!MINE[n]){$('kstat').textContent='Pick a drum loop first';return}
 if(b.dataset.sure){delete b.dataset.sure;b.textContent='🗑';b.classList.remove('on');mineDelete(n);$('kstat').textContent=`Deleted the loop "${n}".`;return}
 b.dataset.sure=1;b.textContent='Delete?';b.classList.add('on');setTimeout(()=>{if(b.dataset.sure){delete b.dataset.sure;b.textContent='🗑';b.classList.remove('on')}},4000)}); /* press twice, so nothing goes by mistake */
$('dlpitch')?.addEventListener('change',e=>{S.dlpitch=e.target.checked;if(ac)DLS.splice(0).forEach(x=>{try{x.stop(ac.currentTime+.01)}catch(er){}});save()}); /* the other way takes over from the next 16th (tape) or the next loop start */
$('dloopOrig')?.addEventListener('click',()=>{const b=S.dloop&&MINE[S.dloop];if(!b?._loop?.bpm){$('kstat').textContent='Pick a drum loop first';return}S.bpm=Math.max(60,Math.min(180,Math.round(b._loop.bpm)));syncCtl();save();$('kstat').textContent=`Tempo ${S.bpm} BPM: "${S.dloop}" plays as recorded`});
/* Dary 19 Dec: "Play with brushes doesn't change the drum loop". A loop is a recording, so the kit can't change it; this reads its rhythm instead:
   onsets in three bands (low = kick, mid = snare, high = hi-hat) on every 16th, folded over the loop's bars, written into an empty pattern */
function loopRhythm(b){const sr=b.sampleRate,n=b.length,x=new Float32Array(n);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/b.numberOfChannels}
 const op=f=>Math.exp(-2*Math.PI*f/sr),a1=op(150),a2=op(2000),a3=op(5000),H=128,F=Math.floor(n/H),E=[new Float32Array(F),new Float32Array(F),new Float32Array(F)];let l1=0,m1=0,l2=0,m2=0,l3=0,m3=0,h1=0,hp=0,k1=0,kp=0,b1=0,b2=0,a4=op(1500),a5=op(5000);
 for(let i=0;i<F*H;i++){const v=x[i];l1=v+(l1-v)*a1;m1=l1+(m1-l1)*a1;l2=v+(l2-v)*a5;m2=l2+(m2-l2)*a5;b1=v+(b1-v)*a4;b2=b1+(b2-b1)*a4;l3=v+(l3-v)*a3;m3=l3+(m3-l3)*a3;const f=(i/H)|0,lo=m1,mi=m2-b2,hi=v-m3; /* two-pole bands: under 150 Hz (kick), 1.5-5 kHz (snare wires), over 5 kHz (hi-hat) */E[0][f]+=lo*lo;E[1][f]+=mi*mi;E[2][f]+=hi*hi}
 const O=E.map(e=>{const o=new Float32Array(F),L=e.map(Math.sqrt);for(let f=2;f<F;f++)o[f]=Math.max(0,L[f]-Math.max(L[f-1],L[f-2]));return o}); /* onset = rise in level: a loud snare rises far more in its band than a hi-hat leaking into it */
 const bars=b._loop?.bars||4,steps=bars*16,sd=n/steps/H,G=[0,1,2].map(()=>new Float32Array(16)),cnt=new Float32Array(16);
 for(let s=0;s<steps;s++){const c=s*sd,w=Math.max(1,sd*.3);for(let k=0;k<3;k++){let m=0;for(let f=Math.max(1,Math.floor(c-w));f<=Math.min(F-1,Math.ceil(c+w));f++)m=Math.max(m,O[k][f]);G[k][s%16]+=m}cnt[s%16]++}
 G.forEach(g=>g.forEach((v,i)=>g[i]=v/cnt[i]));
 const row=(g,lo,acc)=>{const mx=Math.max(...g),md=[...g].sort((p,q)=>p-q)[3]+mx*.05;return Array.from(g,v=>mx<=0?0:v>=acc*mx&&v>md*2?2:v>=lo*mx&&v>md*1.6?1:0)};
 const k=row(G[0],.45,.8),sn=row(G[1],.5,.85),h=row(G[2],.35,.9);sn.forEach((v,i)=>{if(v&&k[i]&&G[1][i]<G[0][i]*.6)sn[i]=0});k.forEach((v,i)=>{if(v&&sn[i]&&G[0][i]<G[1][i]*.6)k[i]=0}); /* a kick also lights the mid band: keep the snare only where it is clearly its own hit */
 {const busy=i=>k[i]||sn[i],free=[...Array(16).keys()].filter(i=>!busy(i)),fm=Math.max(0,...free.map(i=>G[2][i]));h.fill(0);
  if(fm>0)free.forEach(i=>{if(G[2][i]>=.35*fm)h[i]=G[2][i]>=.85*fm?2:1}); /* a kick or snare also fills the top band, so the hi-hat is judged on the steps without them */
  const g=[1,2,4].find(g=>{const f=free.filter(i=>i%g===0);return f.length>=2&&f.every(i=>h[i])&&free.filter(i=>i%g).every(i=>!h[i])});if(g)for(let i=0;i<16;i+=g)h[i]=h[i]||1} /* a steady hi-hat goes on under the kick and snare too */
 const P=TRACKS.map(()=>Array(16).fill(0));P[TIX.kick]=k;P[TIX.snare]=sn;P[TIX.ch]=h;return P}
$('dloopKit')?.addEventListener('click',()=>{const b=S.dloop&&MINE[S.dloop],st=$('kstat');if(!b){st.textContent='Pick a drum loop first, then press this to play its rhythm on the kit';return}
 const P=loopRhythm(b);if(!P.some(r=>r.some(v=>v))){st.textContent='Could not hear clear drum hits in this loop';return}
 S.loops[S.cur]=S.pat;const has=i=>(S.loops[i]||[]).some(r=>r.some(v=>v));let i=[0,1,2,3,4,5,6,7].find(q=>!has(q));const repl=i==null;if(repl)i=S.cur; /* an empty pattern first, so nothing you made is overwritten */
 if(S.sx)delete S.sx[i];S.loops[i]=P;S.cur=i;S.pat=P;S.dlay=null;const nm=S.dloop;S.dloop=null;DLS.splice(0).forEach(x=>{try{x.stop(ac.currentTime+.02)}catch(er){}});dloopFill();render();renderLoops();save();
 st.textContent=`The rhythm of "${nm}" is now drum pattern ${'ABCDEFGH'[i]}${repl?' (all patterns were in use, so it replaced this one: Ctrl+Z undoes)':''}. The kit and Play with (sticks or brushes) now change the sound. Pick the loop again to hear the recording.`});
['dstick','kit'].forEach(id=>$(id)?.addEventListener('change',()=>{if(S.dloop&&MINE[S.dloop]&&!S.dloopBeat)$('kstat').textContent=`The drum loop "${S.dloop}" is a recording: Kit and Play with don't change it. Press "Play its rhythm on the kit" to play it with this kit and ${S.dstick==='sticks'||!S.dstick?'sticks':S.dstick}.`}));
/* the drum kit can also be picked inside the Drums module, with a short preview beat per kit (the Kit list at the top stays and follows) */
function kitDemo(){if(playing)stop(); /* the preview plays on its own: a running beat stops first */
 initAudio();ac.resume();loadKit();const want=S.kit,t0=Date.now(),msg=t=>{const m=$('dkitMsg');if(m)m.textContent=t},go=()=>{if(S.kit!==want||playing){msg('');return}
 if(DK&&!DK.ready&&Date.now()-t0<20000){msg('Loading '+want+'…');setTimeout(go,200);return}
 if(DK&&!DK.ready){msg('Could not load '+want);return}
 const sd=60/104/4,t=ac.currentTime+.08,H=[[0,'kick',1],[0,'crash',1],[2,'ch',.6],[4,'snare',1],[4,'ch',.6],[6,'ch',.6],[8,'kick',1],[8,'ch',.6],[10,'kick',.7],[10,'oh',.6],[12,'snare',1],[12,'ch',.6],[14,'ch',.6],
  [16,'kick',1],[16,'ride',.7],[18,'ride',.6],[20,'snare',1],[20,'ride',.7],[22,'ride',.6],[24,'snare',.7],[25,'snare',.5],[26,'ht',.9],[27,'ht',.7],[28,'lt',.9],[29,'lt',.7],[30,'lt',1],[32,'kick',1],[32,'crash',1]];
 if(drumBus){drumBus.gain.setTargetAtTime(.75*KT()*(((S.dvol??80)/80)**1.5||1),ac.currentTime,.02);setTimeout(()=>{if(!playing&&drumBus)drumBus.gain.setTargetAtTime(dG(),ac.currentTime,.05)},33*sd*1000+1200)} /* the preview is heard even with Drums off, at the drum volume */
 msg('▶ '+want);H.forEach(([x,id,v])=>{const i=TIX[id];if(i!=null&&!S.mute[i])trig(i,t+x*sd,v,true)});setTimeout(()=>{if($('dkitMsg')?.textContent==='▶ '+want)msg('')},33*sd*1000+1500)};go()}
{const host=document.querySelector('[data-mod=drums] .mb .bar');if(host&&$('kit')){const g=document.createElement('div');g.className='grp';
 g.innerHTML=`<span class="glbl">Drum kit</span><select id="dkit" aria-label="Drum kit" title="Pick the drum kit. You hear a short beat on it right away">${$('kit').innerHTML}</select><span id="micHost"></span><button class="btn sm" id="dkitTry" type="button" title="Play a short beat on this kit: kick, snare, hi-hat, ride, toms and cymbals (stops the music first)">▶ Hear this kit</button><span id="dkitMsg" class="edited" role="status"></span>`;host.prepend(g);
 /* Dary, 13 Dec: synthesized drums must never play, so the picker offers recorded kits only (the drum synth code stays, unused) */
 $('dkit').innerHTML=$('kit').innerHTML;
 const dk=$('dkit');dk.value=S.kit;
 {const sp=document.createElement('span');sp.className='kitg';sp.title='A loop you made from a song (Record audio, Make loop) plays as the drums, in time, at its own tempo';sp.innerHTML='<label for="ddloop">Drum loop</label><select id="ddloop" aria-label="Drum loop"></select><label class="chk"><input type="checkbox" id="ddloopBeat"> with the beat</label><label class="chk"><input type="checkbox" id="ddlpitch"> keep pitch</label><button class="btn sm" type="button" id="ddloopOrig">Original tempo</button><button class="btn sm" type="button" id="ddloopKit">Play its rhythm on the kit</button>';dk.after(sp);$('ddloopKit').title=$('dloopKit')?.title||'';$('ddloopKit').addEventListener('click',()=>{$('dloopKit')?.click();const m=$('dkitMsg');if(m)m.textContent=$('kstat').textContent});
  const dl=$('ddloop'),db=$('ddloopBeat'),cp=()=>{const m=$('dloop');if(!m)return;if(dl._h!==m._h){dl.innerHTML=m.innerHTML;dl._h=m._h}if(document.activeElement!==dl)dl.value=m.value;db.checked=!!S.dloopBeat;$('ddlpitch').checked=!!S.dlpitch};cp();setInterval(cp,500); /* Drum loop also sits in the Drums module, next to Drum kit (Dary 19 Dec: "inget loop här"); it mirrors the one at the top */
  dl.addEventListener('change',()=>{const m=$('dloop');m.value=dl.value;m.dispatchEvent(new Event('change'))});db.addEventListener('change',()=>{const m=$('dloopBeat');m.checked=db.checked;m.dispatchEvent(new Event('change'))});$('ddlpitch').addEventListener('change',()=>{const m=$('dlpitch');m.checked=$('ddlpitch').checked;m.dispatchEvent(new Event('change'))});$('ddloopOrig').addEventListener('click',()=>{$('dloopOrig')?.click();const m=$('dkitMsg');if(m)m.textContent=$('kstat').textContent})}
 {const ds=document.createElement('span');ds.id='dsyn';ds.title='No samples: every hit is synthesized. Pick two sounds and slide between them, also while the beat plays';ds.style.gap='8px';ds.style.alignItems='center';
  const opts=Object.keys(DSP).map(k=>`<option>${k}</option>`).join('');ds.innerHTML=`<span>A</span><select id="dsA" aria-label="Sound A">${opts}</select><span>Morph</span><input type="range" id="dsM" min="0" max="100" value="0" aria-label="Morph from sound A to sound B" style="width:120px"><span>B</span><select id="dsB" aria-label="Sound B">${opts}</select>`;
  g.insertBefore(ds,$('dkitTry'));$('dsA').value=S.dsA||'808';$('dsB').value=S.dsB||'Tight click';$('dsM').value=S.dsM??0;
  const sh=()=>{ds.style.display=S.kit==='Drum synth (morph)'?'inline-flex':'none'};sh();setInterval(sh,700);
  $('dsA').addEventListener('change',e=>{S.dsA=e.target.value;save();if(!playing)kitDemo()});$('dsB').addEventListener('change',e=>{S.dsB=e.target.value;save();if(!playing)kitDemo()});
  $('dsM').addEventListener('input',e=>{S.dsM=+e.target.value;if(drumBus&&ac&&!S.dmute)drumBus.gain.setTargetAtTime(dG(),ac.currentTime,.05);save()});$('dsM').addEventListener('change',()=>{if(!playing)kitDemo()})}
 setTimeout(()=>{$('micHost').innerHTML=micPanel(1)},0); /* how the drums are miked (src/ampdesk.js): the same panel as in the mixer, Drums, Edit, Mics */
 dk.addEventListener('change',()=>{const k=$('kit');k.value=dk.value;k.dispatchEvent(new Event('change'));kitDemo()});
 $('kit').addEventListener('change',()=>{dk.value=$('kit').value});$('dkitTry').addEventListener('click',kitDemo);
 setInterval(()=>{if(document.activeElement!==dk&&dk.value!==S.kit)dk.value=S.kit},500)}} /* a genre or sound preset that changes the kit shows here too */
{const gs=$('gsnd')?.closest('label'),tb=document.createElement('label');tb.className='chk';tb.id='tbandL';tb.title='March, waltz and tango play only drums. Tick to add a band that fits: tuba and horns for marches, bass, piano and violins for waltz and tango, with a melody';
 tb.innerHTML='<input type="checkbox" id="tband"> Add a band to this march, waltz or tango';(gs||$('preset')).after(tb);$('tband').checked=!!S.tband;
 const show=()=>{tb.style.display=PRESETS[S.genre]?.g==='March, waltz, tango'?'':'none'};show();$('preset').addEventListener('change',show);setInterval(show,1000); /* only shown when such a genre is picked */
 $('tband').addEventListener('change',e=>{S.tband=e.target.checked;if(PRESETS[S.genre]?.g==='March, waltz, tango'){if(S.gsnd!==false)applyGenreSound();else{S.band=S.tband;renderBand()}bandEv=null}save()})}
$('dstick').addEventListener('change',e=>{S.dstick=e.target.value;initAudio();BRU.init(ac);if(S.dstick!=='sticks')BRU.load('brush');save()});$('snoff').addEventListener('change',e=>{S.snoff=e.target.checked;initAudio();BRU.init(ac);if(S.snoff)BRU.load('off');save()});$('dstick').value=S.dstick||'sticks';$('snoff').checked=!!S.snoff;
$('key').addEventListener('change',e=>{S.key=+e.target.value;bandEv=null;renderBand();save()});
$('clear').addEventListener('click',()=>{S.pat=TRACKS.map(()=>Array(16).fill(0));if(S.sx)delete S.sx[S.cur];S.preset='';render();syncCtl();save()});
const DENS=[.06,.05,.03,.12,.04,.04,.04,.03,.04,.1,.05,0,.05,.06];
$('rand').addEventListener('click',()=>{S.mseed=(S.mseed||0)+1;bandEv=null; // a new beat brings a new melody too
 // genre-aware variation: keep accents, thin some notes, add ghost notes, maybe a fill
 const pick=$('beatStyle')?.value;if(pick&&pick!==S.genre&&PRESETS[pick]){$('preset').value=pick;$('preset').dispatchEvent(new Event('change'))} // a chosen beat style also sets the genre, so the band follows
 const r=Math.random,base=PRESETS[S.genre]||PRESETS['Boom bap'];
 if(S.genre==='Empty'){S.pat=TRACKS.map(()=>Array(16).fill(0));render();syncCtl();save();return}
 const pat=base.p.map((row,i)=>row.map(v=>v===2?2:v===1?(r()<.85?1:0):(r()<DENS[i]?1:0)));
 pat[0][0]=Math.max(pat[0][0],base.p[0][0]);
 if(r()<.45){const f=r()<.5?[1,1,5,6]:[5,5,6,6];for(let s=12;s<16;s++){if(r()<.75){pat[f[s-12]][s]=s===15?2:1}}}
 S.pat=pat;S.bpm=Math.max(60,Math.min(220,base.bpm+Math.round((r()-.5)*8)));S.swing=base.swing;S.sres=base.sr;S.preset='';render();syncCtl();save();
});
/* New beat as a menu: the genre's own beat and a few musical variations of it, built by rule, not by chance */
const BVAR=[['std','Standard'],['half','Half-time'],['ghost','Ghost notes on snare'],['ride','Swap hi-hat and ride'],['hats8','Straight 8ths on hi-hat or ride'],['sparse','Sparse and open'],['busy','Busier kick'],['floor','Four on the floor'],['toms','Floor tom keeps the time'],['fill','With a tom fill at the end'],['gen','Generated: rolls, flams and chance'],['rand','Random variation']];
/* a variation written into the pattern P: for the whole beat (beatVar) or one part of the song (partPat) */
function beatShape(P,v){const K=TIX,Z=()=>Array(16).fill(0),q=[0,4,8,12],e8=s=>s%2===0;
 const cnt=r=>P[r].filter(x=>x).length,hatRow=cnt(K.ride)>cnt(K.ch)?K.ride:K.ch; /* the drum that keeps time: hi-hat or ride */
 if(v==='half'){P[K.snare]=Z();P[K.snare][8]=2;P[K.clap]=Z();P[K.kick]=P[K.kick].map((x,s)=>s===0?2:s>=8&&s<12?0:x)}
 if(v==='ghost'){for(const s of [3,7,10,15])if(!P[K.snare][s]&&!P[K.snare][s-1]&&!P[K.snare][(s+1)%16])P[K.snare][s]=1}
 if(v==='ride'){if(hatRow===K.ride){P[K.ch]=P[K.ride].map((x,s)=>x?(s%4===0?2:1):0);P[K.ride]=Z();P[K.oh]=Z()}else{const h=P[K.ch].map((x,s)=>x||P[K.oh][s]);P[K.ride]=h.map((x,s)=>x?(s%4===0?2:1):P[K.ride][s]);P[K.ch]=Z();P[K.oh]=Z();P[K.ch][4]=P[K.ch][12]=1}} /* swap hi-hat and ride */
 if(v==='hats8'){const r=hatRow;P[r]=P[r].map((x,s)=>e8(s)?(s%4===0?2:1):0);P[K.oh]=Z()}
 if(v==='sparse'){P.forEach((row,i)=>{if(![K.kick,K.snare,hatRow,K.crash].includes(i))P[i]=Z()});P[K.kick]=Z();P[K.kick][0]=2;P[K.kick][10]=1;P[K.snare]=Z();P[K.snare][4]=P[K.snare][12]=2;P[hatRow]=P[hatRow].map((x,s)=>q.includes(s)?1:0)}
 if(v==='busy'){for(const s of [6,10,14])if(!P[K.snare][s])P[K.kick][s]=P[K.kick][s]||1;P[K.kick][0]=2}
 if(v==='floor'){P[K.kick]=P[K.kick].map((x,s)=>q.includes(s)?2:0)}
 if(v==='toms'){P[K.lt]=P[hatRow].map((x,s)=>x?(s%4===0?2:1):0);P[hatRow]=Z();P[K.oh]=Z()}
 if(v==='fill'){const F=[[12,K.ht,1],[13,K.ht,1],[14,K.lt,1],[15,K.lt,2]];P.forEach((row,i)=>{if(i!==K.kick)for(let s=12;s<16;s++)row[s]=0});F.forEach(([s,i,x])=>P[i][s]=x);P[K.kick][12]=P[K.kick][12]||1}
 return P}
function beatVar(v){const pick=$('beatStyle')?.value;if(pick&&pick!==S.genre&&PRESETS[pick]){$('preset').value=pick;$('preset').dispatchEvent(new Event('change'))}
 if(v==='rand'){$('rand').click();return}
 if(v==='gen'){genExtras();return}
 const base=PRESETS[S.genre]||PRESETS['Boom bap'],P=base.p.map(r=>r.slice());
 beatShape(P,v);
 S.mseed=(S.mseed||0)+1;S.pat=P;S.bpm=base.bpm;S.swing=base.swing;S.sres=base.sr;S.preset='';S.beatv=v;S.beatSig=JSON.stringify(P);bandEv=null;render();syncCtl();save()}
{const sel=$('beatVar');sel.innerHTML='<option value="" disabled hidden>Your own beat (pick one to go back)</option>'+BVAR.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');if(/^[1-5]$|^auto$/.test(S.bvar)===false&&BVAR.some(([v])=>v===S.bvar)){S.beatv=S.bvar;S.bvar='1'} /* older saves: a beat variation stored where the band variation lives */
 sel.value=S.beatv||'std';
 sel.addEventListener('change',()=>beatVar(sel.value));
 const step=d=>{const n=BVAR.length,j=BVAR.findIndex(([v])=>v===sel.value),i=j<0?(d>0?0:n-1):(j+d+n)%n;sel.value=BVAR[i][0];beatVar(sel.value)};$('beatBack').addEventListener('click',()=>step(-1));$('beatFwd').addEventListener('click',()=>step(1))}
{const BS=[['','This genre'],['R&B','R&B'],['Boom bap','Hip hop'],['Trap','Trap'],['Blues shuffle','Blues shuffle'],['Chicago shuffle','Chicago shuffle'],['Slow blues','Slow blues'],['Minor blues','Minor blues'],['Rock','Rock'],['Punk','Punk'],['Post-punk','Post-punk'],['Double kick','Double kick'],['Double kick gallop','Double kick gallop'],['Metal','Metal'],['Funk','Funk'],['Disco','Disco'],['House','House'],['Drum & bass','Drum & bass'],['Reggae','Reggae'],['Bossa nova','Bossa nova'],['Afrobeats','Afrobeats']];
 $('beatStyle').innerHTML=BS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
 $('beatStyle').addEventListener('change',()=>beatVar($('beatVar').value||'std'))} /* picking a beat style plays it right away */
/* One transport that follows the song you work with (Dary Dec 20: "gör så att den låten du jobbar med äger alla funktioner för play och stop och det som spelas").
   Play/Space stops everything that plays. When nothing plays it starts what the picker beside Play says: the active window, or one chosen thing (src/playwhat.js). */
const pOn=f=>{try{return !!f()}catch(e){return false}};
const PSRC=()=>{const L=[];if(window.__songPlaying)L.push({k:'song',on:()=>window.__songPlaying(),stop:()=>window.__songStop()});
 window.__p16desks?.forEach(d=>L.push({k:'desk',on:()=>d.playing(),stop:()=>d.stop()}));const P=window.__stemSrc;if(P)L.push({k:'src',on:()=>P.playing(),stop:()=>P.stop()});if(PWH)L.push(...PWH.extra());return L};
let PWH=null;const pOwner=()=>PWH?.owner()||{k:'band',name:'band and drums',play:()=>bandGo()},bandGo=()=>start(S.tl?.on?tlResume():undefined); /* with the Timeline on, Play goes on from where you stopped. What Play starts: src/playwhat.js */
const anyPlaying=()=>playing||PSRC().some(x=>pOn(x.on));
const stopAll=()=>{PSRC().filter(x=>pOn(x.on)).forEach(x=>{try{x.stop()}catch(e){}});if(playing)stop()};
const playToggle=()=>{if(anyPlaying())stopAll();else pOwner().play();setPlayUI()};
try{PWH=initPlayWhat({S:()=>S,start:()=>bandGo(),timeline:()=>start(tlResume()),playing:()=>anyPlaying(),stopAll})}catch(e){console.warn('play picker',e)}
setInterval(()=>setPlayUI(),400); /* the button shows Stop also while a song, the sampler or a remix plays */
window.__p16transport={toggle:playToggle,playing:anyPlaying,owner:()=>pOwner().name,what:PWH,band:()=>{if(playing){stop();return}PSRC().forEach(x=>{if(pOn(x.on))x.stop()});start(S.tl?.on?tlResume():undefined)},bandOn:()=>playing};
$('play').addEventListener('click',playToggle);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!window.__typing?.(e.target)){e.preventDefault();playToggle()}});
$('loops').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;S.dlay=null;S.loops[S.cur]=S.pat;S.cur=+b.dataset.l;S.pat=S.loops[S.cur];render();save()});
$('dup').addEventListener('click',()=>{S.loops[S.cur]=S.pat;const n=(S.cur+1)%8;if(S.sx?.[S.cur])S.sx[n]=JSON.parse(JSON.stringify(S.sx[S.cur]));else if(S.sx)delete S.sx[n];S.loops[n]=S.pat.map(r=>r.slice());S.cur=n;S.pat=S.loops[n];render();save()});
$('chain').value=S.chain;
$('chain').addEventListener('input',e=>{S.chain=e.target.value.toUpperCase().replace(/[^A-H ]/g,'');e.target.value=S.chain;save()});
$('song').addEventListener('click',()=>{S.dlay=null;const on=!(S.song&&!S.useArr);S.song=on;S.useArr=false;songPos=0;bandEv=null;save();render();window.__arrRender?.();if(on&&!playing)start()}); /* chain on: plays the chain (not the Song sections) and starts playback */
if(!S.fav){['gtr','gtrb','bass'].forEach(id=>{if(foreign(id,S.snd?.[id])&&AMPS[S.amp?.[id]]?.c>=2)foreignAmp(id)});S.fav=1} /* once: a piano or other instrument already saved in the guitar's place comes out of the overdriven amp */
S.bon={gtrb:false,harpb:false,...S.bon};S.bvol={gtrb:55,harpb:50,...S.bvol};XIDS.forEach(id=>{if(S.bon[id]==null)S.bon[id]=false;if(S.bvol[id]==null)S.bvol[id]=60;if(S.amp&&!S.amp[id])S.amp[id]='Direct'});S.snd={gtrb:'Recorded solid-body clean',harpb:'Harmonica',...S.snd}; /* settings saved before the second rhythm/lead existed */
BAND.forEach(b=>{if(!SOUNDS[b.id].includes(S.snd?.[b.id])&&!/^Mine: /.test(S.snd?.[b.id]||''))S.snd={...S.snd,[b.id]:SOUNDS[b.id][0]};if(!AMPS[S.amp?.[b.id]])S.amp={...S.amp,[b.id]:'Direct'};S.fx={...S.fx,[b.id]:{drive:50,tone:50,rev:20,...S.fx?.[b.id]}}});
/* under Rhythm guitar > Plays: says plainly when something else stops the picked way of playing from being heard */
function gmodeNote(){const el=$('gmodeNote')||PSEL?.gmodeNote;if(!el)return;const m=S.gmode&&S.gmode!=='style',why=[];
 if(m){if(!S.band||!S.bon.gtr)why.push('The rhythm guitar is switched off: switch it on to hear this.');
  if(S.idea?.sty?.gtr)why.push('A playing style from Ideas plays instead.');
  if(S.roll?.[S.cur]?.gtr?.length)why.push('Your own drawn guitar part (piano roll) plays instead.');
  if(sloop('gtr'))why.push('Your recorded guitar loop plays instead.');
  const r=S.rate?.gtr;if(r&&r!=='style')why.push('Hits is set, so the guitar hits on that grid instead of this rhythm (set Hits to "As the style").');}
 el.textContent=why.join(' ');el.hidden=!why.length}
/* the Plays lists follow the sound (src/plays.js): what suits a piano comes first when a piano plays the part */
const famSnd=id=>famOf(S.snd[id]||'',CAT[id]?.[S.snd[id]]?.from||RL(id),SB(id)),PLIST={};
function P2ALL(id){const own=P2X(id);if(RL(id)==='bass')return [{l:'Along with the first bass',o:own},{l:'Its own bass line',o:BPL.map(([v,l])=>['p-'+v,l])}];
 return [{l:'Along with the first one',o:own},...playGroups(CPL.map(([v,l])=>['p-'+v,l]),famSnd(id),'p-',k=>CHPLAYS.has(k))]}
function playsSync(){for(const [id,k] of Object.entries(TPK)){const el=PSEL[k],fam=famSnd(id)||'';if(!el||id==='bass'||!PLIST[k]||el.dataset.fam===fam)continue;
  const v=S[k]||el.value;el.innerHTML=groupHTML(playGroups(PLIST[k],fam,id==='harp'||id==='vox'?'p-':'',x=>CHPLAYS.has(x)||x==='sustain'),v);el.value=v;el.dataset.fam=fam}
 for(const b of BANDX()){if(!EXTRA(b.id))continue;const el=$('p2-'+b.id),fam=famSnd(b.id)||'';if(!el||el.dataset.fam===fam)continue;const v=(S.p2||{})[b.id]||'same';el.innerHTML=groupHTML(P2ALL(b.id),v);el.dataset.fam=fam}}
const ampKind=id=>kindOf(RL(id),S.snd[id]);
function renderBand(){setTimeout(gmodeNote,0);setTimeout(playsSync,0);
 {const T=THM();let j=0;let ko=0;const cell=c=>{const i=j++;return `<span class="cd" data-i="${i}">${playedChord(CPG+i)||CHN[((S.key+ko+c.r)%12+12)%12]+SUF[c.q]}</span>`};
  $('chords').innerHTML=T.length<2?T[0].p.map(cell).join(''):T.map(x=>{ko=thKey(x.t);const j0=j,cells=x.p.map(cell).join(''),f=!!THGF()[x.t];return `<div class="thg${f?' fold':''}" data-th="${x.t}"><span class="thl" role="button" tabindex="0" aria-expanded="${!f}" title="${x.t} theme: ${escH(x.name||'')}${ko?` (${ko>0?'+':''}${ko} semitones)`:''}. Click to ${f?'show':'hide'} its chords">${x.t}</span><span class="thsum" data-ths="${x.t}">${escH(thSum(j0,x.p.length))}</span>${cells}</div>`}).join('');$('chords').classList.toggle('thm',T.length>1);themesSync()}
 const opt=(arr,sel)=>arr.map(x=>`<option${x===sel?' selected':''}>${x}</option>`).join('');
 $('players').innerHTML=BANDX().map(b=>`<div class="pl${S.bon[b.id]?'':' off'}${b.x?' xpl':''}" data-pl="${b.id}">
  <div class="ph"><button class="pon${S.bon[b.id]?' on':''}" data-bo="${b.id}" aria-pressed="${S.bon[b.id]}" aria-label="${b.n} on or off"></button><button class="name" data-ba="${b.id}">${b.n}</button><button type="button" class="psolo${S.mx?.[b.id]?.solo?' on':''}" data-psolo="${b.id}" aria-pressed="${!!S.mx?.[b.id]?.solo}" title="Solo: hear only ${b.n} (click again to hear everything). Same as S in the mixer">Solo</button><button type="button" class="prst" data-reset="${b.id}" data-name="${escH(b.n)}" title="Reset ${escH(b.n)}: the instrument's standard sound, without amp settings, effects, pedals, EQ or other changes. What it plays stays. Ctrl+Z undoes it">Reset</button></div>
  <span class="sndrow"><label class="sel">Sound<select data-snd="${b.id}" id="snd-${b.id}">${opt(SOUNDS[b.id],SB(b.id)?null:S.snd[b.id])}${(BSY?.options()||[]).map(([v,n])=>`<option value="${escH(v)}"${v===SB(b.id)?' selected':''}>${escH(n)}</option>`).join('')}</select></label><span class="rsw" role="group" aria-label="${b.n}: recorded or synth">${[['','Recorded','Real recorded instruments'],['1','Synth','One of the synths plays this part. Your recorded sound is kept: switch back any time']].map(([v,l,tt])=>`<button type="button" data-rsyn="${b.id}" data-v="${v}" aria-pressed="${!!SB(b.id)===!!v}" title="${tt}">${l}</button>`).join('')}</span>${b.x?`<label class="sel" title="Which part this extra instrument plays along with">Part<select data-xr="${b.id}" id="xr-${b.id}">${Object.entries(XROLE).map(([v,l])=>`<option value="${v}"${S.xr[b.id]===v?' selected':''}>${l} line</option>`).join('')}</select></label><button type="button" class="btn sm xdel" data-xdel="${b.id}" title="Remove this extra instrument" aria-label="Remove ${b.n}">Remove instrument</button>`:''}${EXTRA(b.id)?`<label class="sel" title="What this player plays: along with the ${RL(b.id)==='gtr'?'Rhythm guitar':XROLE[RL(b.id)]||'Lead'}, or a way of playing of its own that suits its sound">Plays<select data-p2="${b.id}" id="p2-${b.id}">${groupHTML(P2ALL(b.id),(S.p2||{})[b.id]||'same')}</select></label>`:''}${!SB(b.id)&&/^Mine: /.test(S.snd[b.id]||'')?`<button class="btn sm mdel" type="button" data-mdel="${b.id}" title="Delete this instrument of yours" aria-label="Delete ${S.snd[b.id]}">🗑</button><button class="btn sm mdel" type="button" data-mren="${b.id}" title="Rename this instrument of yours" aria-label="Rename ${S.snd[b.id]}">✎</button>`:''}</span>${own(b.id)&&!SB(b.id)&&SLOOP_IDS.includes(b.id)?`<span class="sndrow"><label class="sel">Recording plays<select data-sloop="${b.id}"><option value="notes"${(S.sloop||{})[b.id]!=='loop'?' selected':''}>Notes on each chord</option><option value="loop"${(S.sloop||{})[b.id]==='loop'?' selected':''}>Whole loop, in the song's key</option></select></label>${b.id!=='vox'?`<label class="sel">Sound through<select data-oamp="${b.id}"><option value="clean"${ownClean(b.id)?' selected':''}>Clean, as recorded</option><option value="amp"${ownClean(b.id)?'':' selected'}>This slot's amp</option></select></label>`:''}${(S.sloop||{})[b.id]==='loop'?`<label class="sel">Loop tempo<select data-lspd="${b.id}">${['fit','50','67','75','80','90','100','110','125','133','150','200'].map(v=>`<option value="${v}"${String((S.lspd||{})[b.id]||'fit')===v?' selected':''}>${v==='fit'?'Follows the song tempo':v==='100'?'100% (as recorded)':v+'%'}</option>`).join('')}</select></label><label class="sel">Loop length<select data-lbars="${b.id}">${['auto','1','2','4','8','16'].map(v=>`<option value="${v}"${String((S.lbars||{})[b.id]||'auto')===v?' selected':''}>${v==='auto'?'As recorded (nearest bars)':v+(v==='1'?' bar':' bars')}</option>`).join('')}</select></label><button class="btn sm" type="button" data-fitt="${b.id}" title="Sets the tempo so the loop fills its bars exactly and repeats without a gap">Fit tempo to loop</button><label class="sel">Recording's key<select data-skey="${b.id}"><option value="auto">Find it by ear${BSMP[b.id]&&!BSMP[b.id]._zones?' ('+(k=>KEYS[k.minor?k.min:k.maj]+(k.minor?' minor':' major'))(recKey(BSMP[b.id]))+')':''}</option>${KEYS.map((k,i)=>`<option value="${i}"${String((S.skey||{})[b.id])===String(i)?' selected':''}>${k}</option>`).join('')}</select></label><label class="chk" title="The drums, bass, keys, lead and voices take this loop's tempo, key and chords"><input type="checkbox" data-lfol="${b.id}"${S.lfol===b.id?' checked':''}> The others follow this loop</label>${S.lfol===b.id&&S.lfa?`<span class="lfinfo" data-lfrow="${b.id}" style="display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;width:100%"><b>${S.lfa.bpm} BPM</b><button class="btn sm" type="button" data-lff="half" title="The tempo was heard twice too fast">½ tempo</button><button class="btn sm" type="button" data-lff="dbl" title="The tempo was heard twice too slow">2× tempo</button><button class="btn sm" type="button" data-lff="prev" title="Bar 1 one beat earlier">◀ one</button><button class="btn sm" type="button" data-lff="next" title="Bar 1 one beat later">one ▶</button><label class="sel" title="If the band sounds a little late or early against the loop: move the loop in milliseconds (negative = the loop plays earlier). Heard from the next time the loop starts">Timing <input type="range" min="-120" max="120" step="2" value="${S.lfa.ms||0}" data-lfms style="width:110px"><b data-lfmsv>${S.lfa.ms||0} ms</b></label><select data-lfk aria-label="Key of the loop">${[...Array(24)].map((_,i)=>{const k=i%12,m=i>=12;return `<option value="${k}:${m?1:0}"${k===S.lfa.key&&m===!!S.lfa.minor?' selected':''}>${KEYS[k]} ${m?'minor':'major'}</option>`}).join('')}</select>${S.lfa.swing>50?`<small>swing ${S.lfa.swing}%</small>`:'<small>straight</small>'}<details class="lfchd" data-lfchd${LFOPEN?' open':''} style="width:100%"><summary style="cursor:pointer">Chords: ${lfSummary()} <small>(click to correct)</small></summary><span class="lfch" style="display:flex;flex-wrap:wrap;gap:3px;margin-top:4px">${S.lfa.chords.map((c,i)=>`<button type="button" class="btn sm" data-lfcb="${i}" title="Bar ${i+1}: click to change" style="width:auto;min-width:0;padding:2px 6px;font-size:12px"><small style="opacity:.6">${i+1}</small> ${c?anaChord({root:(S.lfa.key+c.r)%12,q:c.q}):'–'}</button>`).join('')}</span></details></span>`:''}`:''}</span>`:''}${(Object.keys(MINE).length||S.snd[b.id]==='Your sample')?`<details class="mlist"><summary>🗑 Recorded sounds</summary>${Object.keys(MINE).sort().map(n=>`<span class="mi">${escH(n)}<button class="btn sm" type="button" data-mdeln="${escH(n)}">Delete</button></span>`).join('')}${S.snd[b.id]==='Your sample'?`<span class="mi">Your sample (not saved)<button class="btn sm" type="button" data-mdeln="" data-ys="${b.id}">Delete</button></span>`:''}</details>`:''}
  ${b.id==='vox'&&own('vox')&&!SB('vox')?`<div class="yv"><b>Your voice</b><label class="sel">Sings as<select data-yv="vstyle"><option value="solo"${VSOLO()?' selected':''}>Solo voice</option><option value="choir"${VSOLO()?'':' selected'}>Choir</option></select></label><label class="sel">Parts<select data-yv="vparts">${[1,2,3].map(n=>`<option value="${n}"${+(S.vparts||1)===n?' selected':''}>${n}</option>`).join('')}</select></label><label class="sel">Vowel<select data-yv="vvow">${[['a','Aaa'],['o','Ooo'],['any','As recorded']].map(([v,l])=>`<option value="${v}"${(S.vvow||'a')===v?' selected':''}>${l}</option>`).join('')}</select></label></div>`:''}
  <label class="sel">Amp<select data-amp="${b.id}" id="amp-${b.id}">${ampOpts(Object.keys(AMPS),ampKind(b.id),S.amp[b.id])}</select></label>
  <div class="kn">${[['drive','Drive'],['tone','Tone'],['rev','Reverb']].map(([k,l])=>`<label>${l}<input type="range" min="0" max="100" value="${S.fx[b.id][k]}" data-fx="${k}" data-id="${b.id}" id="${k}-${b.id}"></label>`).join('')}</div>
  <label class="sel vol">Volume<input type="range" min="0" max="200" title="Volume: 100 = unity, up to 200 = +9 dB more" value="${S.bvol[b.id]}" data-bv="${b.id}" id="bvol-${b.id}"></label></div>`).join('');
 $('rig').value=S.rig in RIGS?S.rig:'';
 $('bandOn').classList.toggle('on',S.band);$('bandOn').textContent=S.band?'Band on':'Band off';$('bandOn').setAttribute('aria-pressed',S.band);
 progOpts();$('prog').value=S.prog;$('style').value=S.style;
}
/* the grid shows the bars around the one playing, each named by the chord really played there; lit = the playing bar */
/* theme rows in the chord grid fold one by one (Dary Dec 20 "gör hopfällbart"): click the A/B/C badge; folded = one line of its chords */
const THGF=()=>{try{return JSON.parse(localStorage.getItem('pulse16thgfold')||'{}')}catch(e){return {}}};
function thSum(i0,n){const g=[];for(let i=0;i<n;i++){const t=playedChord(CPG+i0+i);if(g.length&&g[g.length-1][0]===t)g[g.length-1][1]++;else g.push([t,1])}return g.map(([t,k])=>k>1?t+' ×'+k:t).join(' · ')}
function thgToggle(t){const f=THGF();f[t]=!f[t];localStorage.setItem('pulse16thgfold',JSON.stringify(f));const r=$('chords').querySelector(`.thg[data-th="${t}"]`);if(!r)return;r.classList.toggle('fold',!!f[t]);const l=r.querySelector('.thl');l.setAttribute('aria-expanded',!f[t]);l.title=l.title.replace(/Click to (show|hide)/,'Click to '+(f[t]?'show':'hide'))}
$('chords').addEventListener('click',e=>{const l=e.target.closest('.thg .thl');if(l)thgToggle(l.parentElement.dataset.th)});
$('chords').addEventListener('keydown',e=>{const l=e.target.closest?.('.thg .thl');if(l&&(e.key==='Enter'||e.key===' ')){e.preventDefault();thgToggle(l.parentElement.dataset.th)}});
function markChord(bar){const n=prog().length||1,pg=bar>=0?Math.floor(bar/n)*n:0;CPG=pg;$('chords')?.querySelectorAll('.cd').forEach((c,i)=>{const t=playedChord(pg+i);if(t&&c.textContent!==t)c.textContent=t;c.classList.toggle('on',bar>=0&&i===bar-pg)});$('chords')?.querySelectorAll('.thg').forEach(r=>{const cs=[...$('chords').querySelectorAll('.cd')],own=r.querySelectorAll('.cd'),i0=cs.indexOf(own[0]),sm=r.querySelector('.thsum');if(sm&&i0>=0){const t=thSum(i0,own.length);if(sm.textContent!==t)sm.textContent=t}})}
function progOpts(){const my=(S.myprogs||[]).map(p=>'My chords: '+p.n),gl=typeof gProgs==='function'?gProgs():[];$('prog').innerHTML=(gl.length?`<optgroup label="${escH(S.genre)} chords">${gl.map(k=>`<option>${k}</option>`).join('')}</optgroup>`:'')+[['Major',false],['Minor',true]].map(([g,m])=>`<optgroup label="${g}">${Object.keys(PROGS).filter(k=>isMinor(k)===m&&!gl.includes(k)).map(k=>`<option>${k}</option>`).join('')}</optgroup>`).join('')+(my.length?`<optgroup label="My chords">${my.map(k=>`<option>${escH(k)}</option>`).join('')}</optgroup>`:'');if(S.prog)$('prog').value=S.prog}progOpts();
let THVUI=null; /* Themes: Each instrument (src/thvary.js) */
/* Themes card: rows A, B, C with chords + variation each, and the form buttons. A's two lists mirror "Chords" and "Variation" (same setting). */
function themesSync(){const w=$('themes');if(!w)return;setTimeout(()=>window.__p16fsum?.(),0);setTimeout(()=>{try{window.__timeline?.render?.()}catch(e){}},0);const f=FORMS.includes(S.form)?S.form:'A';
 w.querySelectorAll('[data-form]').forEach(b=>{const on=b.dataset.form===f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const po=$('prog').innerHTML;['thA','thB','thC'].forEach(id=>{const e=$(id);if(e.dataset.po!==po){e.innerHTML=po;e.dataset.po=po}});
 $('thA').value=S.prog;$('thB').value=S.thB||'';$('thC').value=S.thC||'';
 const bo=$('bvar').innerHTML;$('thvA').innerHTML=bo;$('thvA').value=S.bvar;['B','C'].forEach(t=>{const e=$('thv'+t);e.innerHTML='<option value="">Same as A</option>'+bo;e.value=S.thv?.[t]||''});
 w.querySelectorAll('[data-row]').forEach(r=>r.classList.toggle('thoff',!f.includes(r.dataset.row)&&!(songTh()&&S.arr.some(x=>x.th===r.dataset.row))));THVUI?.render();
 ['A','B','C'].forEach(t=>{const nm=t==='A'?S.prog:S['th'+t],mi=progStr(nm)?isMinor(nm):null;w.querySelectorAll(`[data-mm^="${t}:"]`).forEach(b=>{const on=mi!=null&&(b.dataset.mm.endsWith(':1'))===mi;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  const ks=$('thk'+t),cur=thKey(t),kn=o=>CHN[((S.key+o)%12+12)%12];ks.innerHTML=[-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7].map(o=>`<option value="${o}"${o===cur?' selected':''}>${o?`${o>0?'+':''}${o} (${kn(o)})`:`Song key (${kn(0)})`}</option>`).join('')})}
const thPick=(t,cur)=>{/* a sensible starting progression for B or C: another one from this genre or the same mode, not A and not the other theme */
 const gl=typeof gProgs==='function'?gProgs():[],mi=isMinor(S.prog),pool=[...gl,...Object.keys(PROGS).filter(k=>isMinor(k)===mi)];return pool.find(k=>k!==S.prog&&k!==cur&&PROGS[k])||S.prog};
{const w=document.createElement('div');w.className='themes';w.id='themes';
 w.innerHTML=`<div class="thhead"><span class="thtt" title="A song in parts: A is the main theme, B and C are two more chord progressions. The band plays the themes one after the other and starts over">Themes</span><div class="thform" role="group" aria-label="Which themes the song plays">${FORMS.map(f=>`<button type="button" class="btn sm" data-form="${f}" title="Play ${f.replace(/\+/g,' then ')}, then start over">${f}</button>`).join('')}</div></div>`+
  ['A','B','C'].map(t=>`<div class="throw" data-row="${t}"><button type="button" class="thrh" data-thf="${t}" aria-expanded="true" title="Click to fold this theme in or out"><b class="thl">${t}</b><span class="thsum"></span></button><label class="ctl"><span>Chords</span><select id="th${t}" aria-label="${t} theme chords"></select></label><label class="ctl"><span>Variation</span><select id="thv${t}" aria-label="${t} theme variation"></select></label><div class="thmk"><span class="thmm" role="group" aria-label="${t} theme major or minor"><button type="button" class="btn sm" data-mm="${t}:0">Major</button><button type="button" class="btn sm" data-mm="${t}:1">Minor</button></span><label class="ctl"><span>Key</span><select id="thk${t}" aria-label="${t} theme key"${t==='A'?' disabled title="A is in the song key (Key at the top)"':''}></select></label></div></div>`).join('');
 $('chords').after(w);
 THVUI=initThVary(w,{S:()=>S,on:t=>(FORMS.includes(S.form)?S.form:'A').includes(t),cell:thCell,parts:()=>[{id:'drums',n:'Drums'},...BANDX().filter(b=>S.bon[b.id]).map(b=>({id:b.id,n:b.n}))],
  plays:id=>id==='drums'?[]:TPK[id]?[...($(TPK[id])||PSEL?.[TPK[id]])?.options||[]].map(o=>[o.value,o.textContent]):P2ALL(id).flatMap(g=>g.o),
  changed:()=>{bandEv=null;LVE={};OFFC={bar:-1,m:new Map()};save()}});
 /* folding (Dary, Dec 20 "in och utfällbara delar"): each theme row, and the parts of the Chords card (chords and style, chord grid, themes, variation), fold by clicking their title. Remembered in localStorage pulse16thfold; everything starts unfolded */
 let F={};try{F=JSON.parse(localStorage.getItem('pulse16thfold')||'{}')}catch(e){}const fsave=()=>{try{localStorage.setItem('pulse16thfold',JSON.stringify(F))}catch(e){}};
 const txt=e=>e?(e.selectedOptions?.[0]?.textContent||'').trim():'';
 const rowSum=t=>[txt($('th'+t)),txt($('thv'+t)),(t==='A'?MINOR0():isMinor(S['th'+t]||''))?'Minor':'Major',t==='A'?'':txt($('thk'+t))].filter(Boolean).join(' · ');const MINOR0=()=>isMinor(S.prog);
 const rowSet=(t,f)=>{const r=w.querySelector(`[data-row="${t}"]`),h=r.querySelector('.thrh');r.classList.toggle('fold',f);h.setAttribute('aria-expanded',!f);h.querySelector('.thsum').textContent=f?rowSum(t):''};
 ['A','B','C'].forEach(t=>rowSet(t,!!F['row'+t]));
 w.addEventListener('click',e=>{const h=e.target.closest('[data-thf]');if(!h)return;const t=h.dataset.thf,f=!h.closest('.throw').classList.contains('fold');if(f)F['row'+t]=1;else delete F['row'+t];fsave();rowSet(t,f)},true);
 const SUMS=[()=>['A','B','C'].forEach(t=>{if(w.querySelector(`[data-row="${t}"]`).classList.contains('fold'))rowSet(t,true)})];
 window.__p16fsum=()=>SUMS.forEach(f=>{try{f()}catch(e){}});
 setTimeout(()=>{const card=$('chords').closest('.zc');if(!card)return;const lb=el=>el?.closest('label.ctl,label.chk')||el;
  [['ch','Chords and style',[lb($('prog')),lb($('style')),$('styleApply')],()=>[txt($('prog')),txt($('style'))].join(' · ')],
   ['grid','Chord grid',[$('chords')],()=>prog().length+' bars'],
   ['th','Themes',[w],()=>'Form '+(S.form||'A')],
   ['var','Variation',[lb($('bvar')),lb($('blive')),lb($('turns'))],()=>txt($('bvar'))+($('blive')?.checked?' · Living band':'')+(S.turns?' · Takes turns':'')]].forEach(([k,t,els,sum])=>{els=els.filter(e=>e&&card.contains(e));if(!els.length)return;
   const h=document.createElement('button');h.type='button';h.className='fsh';h.title='Click to fold in or out';h.innerHTML=`<span class="fst">${t}</span><span class="fsum"></span>`;els[0].before(h);
   const set=f=>{h.classList.toggle('fold',f);h.setAttribute('aria-expanded',!f);els.forEach(e=>e.classList.toggle('fhid',f));h.querySelector('.fsum').textContent=f?sum():''};
   h.addEventListener('click',()=>{const f=!h.classList.contains('fold');if(f)F[k]=1;else delete F[k];fsave();set(f)});set(!!F[k]);SUMS.push(()=>{if(h.classList.contains('fold'))set(true)})});
  card.addEventListener('change',()=>setTimeout(window.__p16fsum,0))},0);
 w.addEventListener('click',e=>{const m=e.target.closest('[data-mm]');if(m){const [t,v]=m.dataset.mm.split(':'),mi=v==='1';
   if(t==='A'){$(mi?'mmMin':'mmMaj').click();themesSync();return}
   const k='th'+t,cur=S[k];if(!progStr(cur)||isMinor(cur)===mi)return;const MM=window.__p16mm||{M2m:{},m2M:{}},np=mi?(MM.M2m[cur]||'Minor i–VI–III–VII'):(MM.m2M[cur]||'Pop I–V–vi–IV');if(!PROGS[np])return;S[k]=np;bandEv=null;MELO.cache={};renderBand();save();return}
  const b=e.target.closest('[data-form]');if(!b)return;const f=b.dataset.form;S.form=f;
  if(f.includes('B')&&!progStr(S.thB))S.thB=thPick('B',S.thC);if(f.includes('C')&&!progStr(S.thC))S.thC=thPick('C',S.thB);
  bandEv=null;MELO.cache={};renderBand();save()});
 w.addEventListener('change',e=>{const id=e.target.id,v=e.target.value;
  if(id==='thA'){$('prog').value=v;$('prog').dispatchEvent(new Event('change'));return}
  if(id==='thvA'){$('bvar').value=v;$('bvar').dispatchEvent(new Event('change'));themesSync();return}
  if(id==='thB'||id==='thC')S[id]=v;
  if(id==='thkB'||id==='thkC')S.thk={...(S.thk||{}),[id.slice(3)]:+v||0};
  if(id==='thvB'||id==='thvC'){S.thv={...(S.thv||{}),[id.slice(3)]:v}}
  bandEv=null;MELO.cache={};renderBand();save()})}
$('style').innerHTML=STYLES.map(k=>`<option>${k}</option>`).join('');
{const L=[['comp','Compressor'],['od','Overdrive'],['dist','Distortion'],['fuzz','Fuzz'],['flang','Flanger'],['chor','Chorus','Two slowly drifting copies, left and right: a wider, shimmering sound'],['echo','Echo'],['loop','Loop (repeat)'],['octd','Octave down','Blends in the same notes an octave lower'],['octu','Octave up','Blends in the same notes an octave higher'],['canon','Canon delay','Two long echoes, left and right: what you play comes back over itself as harmony'],['rvs','Backwards','Each beat you play comes back reversed one beat later']];S.lfx={...LFX_DEF,...S.lfx};S.sfx=S.sfx||{};S.soct=S.soct||{};let part='harp';
 const cur=()=>part==='harp'?S.lfx:(S.sfx[part]={...LFX_DEF,...S.sfx[part]});
 const draw=()=>{const f=cur();$('lfx').innerHTML=`<label class="ctl"><span>Effects for</span><select id="fxPart">${[['harp','Lead'],['bass','Bass'],['gtr','Rhythm guitar'],['ep','Keys (piano, electric piano, organ)'],['vox','Choir / Voices'],['gtrb','Rhythm guitar 2'],['harpb','Second lead'],...BANDX().filter(b=>b.x).map(b=>[b.id,b.n])].map(([v,l])=>`<option value="${v}"${v===part?' selected':''}>${l}</option>`).join('')}</select></label>`+
  (part==='ep'?`<label class="ctl" title="The organ's rotating speaker: slow, fast, or stopped. As the sound: each organ sound's own setting"><span>Rotary speaker</span><select id="fxRot">${[['preset','As the sound'],['slow','Slow'],['fast','Fast'],['stop','Stop']].map(([v,l])=>`<option value="${v}"${(S.rot||'preset')===v?' selected':''}>${l}</option>`).join('')}</select></label>`:'')+(part==='harp'?'':`<label class="ctl"><span>Octave</span><select id="fxOct">${[-4,-3,-2,-1,0,1,2,3,4].map(o=>`<option value="${o}"${+(S.soct[part]||0)===o?' selected':''}>${o>0?'+'+o:o}${o?'':' (normal)'}</option>`).join('')}</select></label>`)+
  L.map(([k,n,tip])=>`<label class="ctl"${tip?` title="${tip}"`:''}><span>${n} <b id="lfx-${k}-v">${f[k]?f[k]+'%':'off'}</b></span><input type="range" min="0" max="100" value="${f[k]}" data-lfx="${k}" aria-label="${n}"></label>`).join('');PBD?.draw()};
 const PNAME={harp:'the lead',bass:'the bass',gtr:'the rhythm guitar',ep:'the keys',vox:'the choir and your voice'};
 const PBD=$('pedb')?initBoard($('pedb'),()=>{S.ped=S.ped||{};return S.ped[part]||(S.ped[part]=[])},rw=>{if(ac)applyLfx();if(rw)save();else{clearTimeout(PBD._s);PBD._s=setTimeout(save,400)}},()=>PNAME[part]||part,{on:()=>!!PV&&PV.id===part,set:on=>pedPreview(part,on)}):null;for(const L of Object.values(S.ped||{}))for(let i=L.length-1;i>=0;i--)if(L[i].trial)L.splice(i,1); /* a pedal still on trial when the app closed was never kept */draw();window.__pedDraw=()=>PBD?.draw();
 $('lfx').addEventListener('change',e=>{if(e.target.id==='fxPart'){if(part!==e.target.value)pedPreview(part,false);part=e.target.value;draw()}else if(e.target.id==='fxOct'){S.soct[part]=+e.target.value;bandEv=null;save()}else if(e.target.id==='fxRot'){window.__p16.ampSet('ep','rot',e.target.value)}});
 $('lfx').addEventListener('input',e=>{const k=e.target.dataset.lfx;if(!k)return;const f=cur();let v=+e.target.value;if(/od|dist|fuzz/.test(k)&&v)['od','dist','fuzz'].forEach(o=>{if(o!==k&&f[o]){f[o]=0;const el=document.querySelector(`[data-lfx="${o}"]`);el.value=0;$('lfx-'+o+'-v').textContent='off'}});
  f[k]=v;$('lfx-'+k+'-v').textContent=v?v+'%':'off';applyLfx();save()})}
let LEAD2EL;function lead2Fill(){const sel=LEAD2EL||(LEAD2EL=$('lead2'));if(!sel)return;/* kept: the band cards take it out of the page while they re-draw */sel.innerHTML='<option value="none">None</option>'+[...Object.keys(CAT.harp),...Object.keys(MINE).filter(n=>!MINE[n]._loop).sort().map(n=>'Mine: '+n)].map(n=>`<option>${escH(n)}</option>`).join('');sel._cg=null;sel.value=S.lead2||'none';if(!sel.value)sel.value='none'}lead2Fill();
const loadLead2=()=>{const n=S.lead2;if(!ac||!n||n==='none'||!CAT.harp[n])return;const c=CAT.harp[n];if(c.gl)GL.load(c.gl);else if(isWindLead(c,n))LD.load(n,c,VSCO);else{const keep=S.snd.harp;S.snd.harp=n;try{getInst('harp')}finally{S.snd.harp=keep}}};
{const gt=$('gtech');gt.value=S.gtech||'normal';gt.addEventListener('change',e=>{S.gtech=e.target.value;bandEv=null;if(S.gtech!=='normal'&&ac){GL.loadMuted('rblack');GL.loadMuted('rgreen')}save()});
 document.querySelectorAll('[data-rate]').forEach(el=>{const id=el.dataset.rate;el.value=S.rate?.[id]||'style';el.addEventListener('change',()=>{S.rate={...S.rate,[id]:el.value};bandEv=null;gmodeNote();save()})});
 const sr=$('strum'),sl=()=>{$('strl').textContent=(S.strum??12)+' ms'};sr.value=S.strum??12;sl();sr.addEventListener('input',()=>{S.strum=+sr.value;sl();save()})} /* guitar technique, each instrument's own hit rate, and how fast a strum crosses the strings */
{ /* "Plays": the same ways of playing for every part (see chordPlays / bassPlays), and a Note length slider under each part */
 const add=(sel,list,pre='',grp='')=>{const el=$(sel);if(!el)return;const have=new Set([...el.options].map(o=>o.value));let host=el;if(grp){host=document.createElement('optgroup');host.label=grp;el.append(host)}
  for(const [v,l] of list)if(!have.has(pre+v)){const o=document.createElement('option');o.value=pre+v;o.textContent=l;host.append(o)}};
 add('gmode',CPL);add('pmode',CPL.filter(([v])=>v!=='ring'));add('bmode',BPL);add('lmode',CPL,'p-','Play the chords');add('vmode',CPL,'p-','Play the chords');
 for(const k of ['gmode','pmode','lmode','vmode'])PLIST[k]=[...PSEL[k].options].map(o=>[o.value,o.textContent]);
 for(const [sel,id] of [['bmode','bass'],['gmode','gtr'],['pmode','ep'],['lmode','harp'],['vmode','vox']]){const bgc=$(sel)?.closest('.bgc');if(!bgc||$('nlen-'+id))continue;
  const lb=document.createElement('label');lb.className='ctl';lb.title='How long each note sounds: left = short and detached (quick chords), right = held down longer. 100% = as the style plays it';
  lb.innerHTML=`<span>Note length <b id="nlenL-${id}"></b></span><input type="range" id="nlen-${id}" min="25" max="400" step="5" aria-label="Note length">`;bgc.append(lb);
  const r=lb.querySelector('input'),show=()=>{const v=+r.value;$('nlenL-'+id).textContent=v===100?'as played':v<100?`short ${v}%`:`held ${v}%`};r.value=(S.nlen||{})[id]||100;show();
  r.addEventListener('input',()=>{S.nlen={...(S.nlen||{}),[id]:+r.value};show();bandEv=null;save()});r.addEventListener('dblclick',()=>{r.value=100;r.dispatchEvent(new Event('input'))})}}
const clrIdea=id=>{if(S.idea?.sty?.[id]){delete S.idea.sty[id];window.__ideasRender?.()}}; /* picking a part's own Plays replaces an Ideas playing style for that part */
for(const [k,d] of [['gbend','style'],['l2part','same'],['gmode','style'],['bmode','style'],['loct','0'],['lead2','none'],['l2oct','0'],['lharm','off'],['vmode','chords'],['vvow','a'],['pmode','style'],['pcol','triad']]){$(k).value=S[k]||d;$(k).addEventListener('change',e=>{S[k]=e.target.value;bandEv=null;if(k==='gmode'){S.gmodePin=S.gmode!=='style';if(S.gmode!=='style')clrIdea('gtr');gmodeNote()}if(k==='pmode'){S.pmodePin=S.pmode!=='style';if(S.pmode!=='style')clrIdea('ep')}if(k==='bmode'&&S.bmode!=='style')clrIdea('bass');if(k==='vmode'&&/^p-/.test(S.vmode))clrIdea('vox');save();if(k==='lead2'){initAudio();loadLead2()}})}
if(S.svol==null)S.svol=80;$('soloVol').value=S.svol;$('svolL').textContent=S.svol;$('soloKeep').checked=S.skeep!==false;$('soloKeep').addEventListener('change',e=>{S.skeep=e.target.checked;save()});if($('soloBand')){$('soloBand').checked=S.sband!==false;$('soloBand').addEventListener('change',e=>{S.sband=e.target.checked;save()})} /* the band keeps playing during a manual drum solo unless you untick it */$('soloVol').addEventListener('input',e=>{S.svol=+e.target.value;$('svolL').textContent=S.svol;Object.values(SOLON).forEach(n=>n.gain.value=(S.svol/100)**1.5*.45);save()});
$('gsnd').checked=S.gsnd!==false;$('gsnd').addEventListener('change',e=>{S.gsnd=e.target.checked;save()});
{const M2m={'12-bar blues':'Minor blues','Quick-change blues':'Minor blues, quick change','Pop I–V–vi–IV':'Minor i–VI–III–VII','50s I–vi–IV–V':'Minor ballad i–VI–iv–V','Rock I–IV–V':'Minor i–iv–v','Jazz ii–V–I':'Minor jazz i7–iv7–V7','Funk vamp':'Dorian i7–IV7','Reggae I–IV':'Reggae minor i–iv'},m2M={...Object.fromEntries(Object.entries(M2m).map(([a,b])=>[b,a])),'Minor i–iv–v':'Rock I–IV–V–I'};M2m['Rock I–IV–V–I']='Minor i–iv–v';window.__p16mm={M2m,m2M}; /* major or minor, right next to the key */
 const show=()=>{const mi=isMinor(S.prog);$('mmMaj').classList.toggle('on',!mi);$('mmMin').classList.toggle('on',mi);$('mmMaj').setAttribute('aria-pressed',!mi);$('mmMin').setAttribute('aria-pressed',mi)};
 const set=minor=>{if(isMinor(S.prog)===minor)return;const np=minor?(M2m[S.prog]||'Minor i–VI–III–VII'):(m2M[S.prog]||'Pop I–V–vi–IV');if(PROGS[np]){$('prog').value=np;$('prog').dispatchEvent(new Event('change'));MELO.cache={};try{window.__ideasRender?.()}catch(x){}}show()}; /* through the chord picker, so the chord buttons, the band and Ideas all change at once (Dary 19 Dec: Major still showed Am Dm Em Am) */
 $('mmMaj').addEventListener('click',()=>set(false));$('mmMin').addEventListener('click',()=>set(true));$('prog').addEventListener('change',()=>setTimeout(show,0));$('preset').addEventListener('change',()=>setTimeout(show,0));$('style').addEventListener('change',()=>setTimeout(show,0));show()}
{const st=$('soloType'),sb=$('soloBars');if(S.stype&&[...st.options].some(o=>o.value===S.stype))st.value=S.stype;if(S.sbars&&[...sb.options].some(o=>o.value===S.sbars))sb.value=S.sbars;st.addEventListener('change',()=>{S.stype=st.value;save()});sb.addEventListener('change',()=>{S.sbars=sb.value;save()})} /* the solo type and length you picked stay picked */
$('soloGo').addEventListener('click',()=>{const bars=+$('soloBars').value;SOLO.type=$('soloType').value;if(!playing){SOLO.from=0;SOLO.to=bars;start()}else{SOLO.from=songPos+1;SOLO.to=SOLO.from+bars}clearTimeout(SOLOLBL);$('soloGo').textContent=`Solo: ${bars} bars`;SOLOLBL=setTimeout(()=>{$('soloGo').textContent='Drum solo now'},bars*4*60/S.bpm*1000+2000)});
{const f=$('fvol');f.value=S.fvol??100;$('fvl').textContent=f.value+'%';f.addEventListener('input',()=>{S.fvol=+f.value;$('fvl').textContent=f.value+'%';save()})}
{const dl=$('dlock');if(dl){dl.checked=S.dlock!==false;dl.addEventListener('change',()=>{S.dlock=dl.checked;save()})}}
{const sel=$('rdrum');let lastG=null;const fill=()=>{const L=rdList();lastG=DGEN()+'|'+BL();const W=L[0]?.fd;sel.innerHTML=(L.length?`<option value="auto">${W?'Solo snare: '+L[0].n:'Real drummer (auto): '+rdName(L.find(x=>x.auto)||L[0],L)}</option>`:'')+`<option value="off">${L.length?'Programmed beat':'Programmed beat (no recording for this genre)'}</option>`+(W?'':L.map((x,i)=>`<option value="${i}" data-n="Real: ${rdName(x,L)}" data-rec="${x.bpm}">Real: ${rdName(x,L)} (recorded at ${x.bpm} BPM)</option>`).join(''));const v=S.rdrum??'auto';sel.value=[...sel.options].some(o=>o.value===v)?v:(L.length?'auto':'off')};
 if(sel){fill();setInterval(()=>{if(DGEN()+'|'+BL()!==lastG)fill()},700);sel.addEventListener('change',()=>{S.rdrum=sel.value;save()})}}
for(const [k,d] of [['dvar','light'],['dfill','off']]){$(k).value=S[k]||d;$(k).addEventListener('change',e=>{S[k]=e.target.value;save()})}
if($('timp')){$('timp').value=S.timp||'off';$('timp').addEventListener('change',e=>{S.timp=e.target.value;if(TMODE()&&ac){TPI.load();if(S.timp!=='hits'&&S.timp!=='toms')TPI.loadRolls()}save()})} /* Drums > Timpani: takes effect on the next beat */
$('lmode').value=S.lmode||'melody';$('lmode').addEventListener('change',e=>{S.lmode=e.target.value;if(/^p-/.test(S.lmode))clrIdea('harp');bandEv=null;save()});$('newmel').addEventListener('click',()=>{S.mseed=(S.mseed||0)+1;bandEv=null;save()});
/* Band takes turns: one choice, shown in several places (Chords card, Workflow step 5, Mixer, Play a song): every select.bturn is the same setting. Heard from the next note on */
window.__p16turns={nodes:()=>bGain,get:()=>LEVEL[S.turns]?S.turns:'',opts:TURNS,at:bar=>spotAt(bar),out:()=>({...SPG,swell:SWELL}),level:()=>LEVEL[S.turns]||null,
 set:v=>{if(LEVEL[v])S.turns=v;else delete S.turns;bandEv=null;OFFC={bar:-1,m:new Map()};save();turnsUi();window.__p16fsum?.();window.dispatchEvent(new Event('p16turns'))},
 now:()=>{if(!playing||playBar<0||!S.band)return null;const q=spotAt(playBar);return q&&{id:q.front,how:q.how,n:q.front?(BAND.find(b=>b.id===q.front)?.n||q.front):''}}};
function turnsUi(){const v=window.__p16turns.get();document.querySelectorAll('select.bturn').forEach(e=>{if(e.value!==v)e.value=v})}
document.addEventListener('change',e=>{if(e.target.classList?.contains('bturn'))window.__p16turns.set(e.target.value)});
{let was='';setInterval(()=>{const q=window.__p16turns.get()?window.__p16turns.now():null,k=q?.id?q.how+q.id:'';if(!k&&!was)return;was=k; /* who is in front now: the mixer card lights up, and a line of text says it */
 document.querySelectorAll('#mixer [data-br]').forEach(e=>e.classList.toggle('front',!!q?.id&&e.dataset.br===q.id));
 const tx=!q?.id?'':q.how==='solo'?`${q.n} plays a solo`:q.how==='theme'?`${q.n} has the melody`:`${q.n} is in front`;document.querySelectorAll('[data-turnnow]').forEach(e=>{if(e.textContent!==tx)e.textContent=tx})},250)}
turnsUi();$('blive').checked=S.blive!==false;$('blive').addEventListener('change',e=>{S.blive=e.target.checked;bandEv=null;save()});$('bvar').value=S.bvar;$('bvar').addEventListener('change',e=>{S.bvar=e.target.value;bandEv=null;save();themesSync()});themesSync();
$('prog').addEventListener('change',e=>{S.prog=e.target.value;bandEv=null;renderBand();save()});
/* Band style = the whole character (Dary, 19 Dec: "händer inte så mycket om jag byter stil ... Måste använda ackordsföljd men verkligen ändra karaktär, instrumentval och tempo"):
   the chord progression stays; the drum groove, tempo, swing, instruments, amps, kit and how every part plays follow the style. Live while playing.
   A beat you edited yourself is kept (only tempo and sounds change), and so is a kit you picked by hand. "Genre sets the sound" off = only the band's patterns change. */
/* Each style is a whole band recipe, from how the genre's classic records are made (Dary, 19 Dec: "ingen i hela världen skulle gissa på punk ... gäller för alla genrer"):
   beat (genre preset), tempo, which players are on, their recorded sounds and amps, how each plays, levels (in the sound-preset scale, before level matching),
   each part's reverb, room / tape / punch / stereo image, and the lead's way of playing. */
const STYLEPACK={
 Punk:{genre:'Punk',bpm:176,kit:'Rock studio kit (DRS)',beat:{kick:'X...X.x.X...X.x.',snare:'....X.......X...',oh:'x.x.x.x.x.x.x.x.',crash:'X...............'},dl:{kick:88,snare:100,oh:74,crash:60},on:['bass','gtr','gtrb'],g:'punk',b:'punk',p:'punk',p2:'same', /* Ramones / Sex Pistols: two down-stroked distorted guitars (left + right), bass doubling the root in eighths, dry and loud, no keys, no lead */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Studio crunch guitar (amp capture)',gtrb:'Studio crunch guitar (amp capture)'},amp:{bass:'Direct',gtr:'Direct',gtrb:'Direct'}, /* Dary 27 Dec: the round finger bass ("bas 3") in every genre, so these two too. Before that, Dary 22 Dec picked the new basses: Punk = picked bass through the dUg, Rock = finger bass through the dUg (the Rock bass stays in the picker). Dary 20 Dec: the approved Rock sound fits punk too: same kit, bass and amp-captured crunch guitar, punk playing kept */ /* punk guitars are a cranked Marshall with the mids left in (Johnny Ramone, Steve Jones), not a scooped metal amp; the two sides differ a little, like two real takes */
  vol:{bass:75,gtr:64,gtrb:58},dvol:220,rev:{bass:3,gtr:8,gtrb:8},tone:{gtr:66,gtrb:66},room:8,tape:35,fat:0,img:'huge'}, /* dvol/fat 20 Dec: the studio kit is already squeezed; drums level with the bass, as in the approved demo */
 'Post-punk':{genre:'Post-punk',bpm:138,kit:'Studio drums II',dl:{kick:66,snare:100,ch:90,lt:58,ht:55},on:['bass','gtr'],g:'pick',b:'style',p:'sustain', /* Joy Division / The Cure: the bass carries the tune up high, a thin chorused clean guitar picks the chord far back in a big reverb, gated dry drums */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil'},amp:{bass:'Direct',gtr:'Fender Twin Reverb'},vol:{bass:65,gtr:60},dvol:75,tone:{gtr:88},rev:{bass:10,gtr:45},room:34,tape:30,fat:30,img:'fat',dgate:12,sfx:{gtr:{flang:35,echo:20}}},
 Blues:{genre:'Blues shuffle',bpm:108,kit:'Rock studio kit (DRS)',beat:{kick:'X.......X.......',snare:'....X.......X...',ride:'X.x.X.x.X.x.X.x.',ch:'....x.......x...',crash:'X...............'},dl:{kick:76,snare:92,ride:78,ch:66,oh:60,crash:55},on:['bass','gtr','gtrb'],g:'bcomp',b:'walk',p:'style',p2:'boogie',l:'licks', /* Dary 21 Dec: a straight shuffle by the drummer of the approved Rock on the same studio kit, a recorded stand-up bass that walks, a clean guitar on 2 and 4, a low boogie guitar under it. No lead: the solo is yours (switch Lead on for harmonica licks) */
  snd:{bass:'Upright',gtr:'Studio clean guitar (amp capture)',gtrb:'Studio crunch guitar (amp capture)',ep:'Upright piano',harp:'Harmonica'},amp:{bass:'Direct',gtr:'Direct',gtrb:'Direct',ep:'Direct',harp:'Direct'},
  vol:{bass:55,gtr:80,gtrb:46,ep:40,harp:86},dvol:350,tone:{gtr:68,gtrb:58,harp:30,ep:70},rev:{bass:4,gtr:26,gtrb:14,ep:18,harp:24},room:12,tape:8,fat:0,img:'huge',loud:4},
 Pop:{genre:'Pop',bpm:104,kit:'Studio drums II',beat:{kick:'X......xX.x.....',snare:'....X.......X...',ch:'x.x.x.x.x.x.x.x.',sh:'xxxxxxxxxxxxxxxx',oh:'..............x.'},dl:{kick:84,snare:100,ch:84,sh:62,oh:62},on:['bass','gtr','ep','harp'],g:'strum',b:'style',p:'comp',l:'melody', /* pop: strummed acoustic, piano on the eighths, round bass, a clean guitar melody, polished */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Acoustic steel',ep:'Grand piano',harp:'Clean lead guitar'},amp:{bass:'Direct',gtr:'Direct',ep:'Direct'},
  vol:{bass:78,gtr:42,ep:62,harp:92},dvol:28,tone:{gtr:70,ep:80,harp:66},rev:{bass:5,gtr:18,ep:22,harp:28},room:15,tape:10,fat:66,img:'huge'},
 Funk:{genre:'Funk',bpm:102,kit:'Small acoustic kit',dl:{kick:88,snare:100,ch:72,oh:62,conga:60},on:['bass','gtr','ep','harp'],g:'style',b:'style',p:'stabs',l:'p-stabs', /* James Brown / P-Funk: scratchy single-coil chops, punchy bass, clavinet stabs, horn hits, tight dry drums */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Clavinet',harp:'Trumpet'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Direct'},
  vol:{bass:80,gtr:48,ep:60,harp:58},dvol:30,tone:{gtr:72,ep:92,harp:64},rev:{bass:3,gtr:8,ep:10,harp:16},room:10,tape:30,fat:72,img:'fat'},
 Reggae:{genre:'Reggae',bpm:76,kit:'Small acoustic kit',dl:{kick:92,rim:100,snare:80,ch:62,oh:58},on:['bass','gtr','ep'],g:'reggae',b:'reggae',p:'comp', /* roots reggae: one drop, a deep loud bass, the guitar skank on 2 and 4, an organ bubble, spring-reverb space */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Rock organ'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct'},
  vol:{bass:100,gtr:58,ep:42},dvol:36,tone:{gtr:74,ep:60},rev:{bass:3,gtr:28,ep:20},room:25,tape:30,fat:70,img:'fat',nlen:{ep:40}},
 Soul:{genre:'Pop',bpm:104,kit:'Small acoustic kit',beat:{kick:'X.....x.X.....x.',snare:'x...X...x...X...',ch:'x.x.x.x.x.x.x.x.',sh:'x.x.x.x.x.x.x.x.'},dl:{kick:84,snare:96,ch:62,sh:70}, /* Motown: snare on every beat, the back beat louder, tambourine-like shaker on the eighths */on:['bass','gtr','ep','harp'],g:'two',b:'style',p:'comp',l:'melody', /* Motown: piano on every beat, guitar double stops, busy melodic bass, tenor sax melody, warm tape */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Upright piano',harp:'Tenor sax'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Direct'},
  vol:{bass:88,gtr:48,ep:90,harp:64},dvol:24,tone:{ep:72},rev:{bass:5,gtr:15,ep:18,harp:22},room:16,tape:40,fat:60,img:'fat'},
 Disco:{genre:'Disco',gonly:1,bpm:120,kit:'Studio drums II',beat:{kick:'X...X...X...X...',snare:'....X.......X...',clap:'....x.......x...',ch:'xx.xxx.xxx.xxx.x',oh:'..X...X...X...X.'},dl:{kick:96,snare:94,clap:62,ch:68,oh:86},on:['bass','gtr','ep','harp'],g:'style',b:'octave',p:'comp',l:'p-ring', /* Chic / Bee Gees / Donna Summer: four on the floor with the open hat on every off-beat, octave-jumping bass, a clean single-coil scratching sixteenths, piano comping, held string section; only through the Disco genre (not in the Style list) */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Grand piano',harp:'Violins (section)'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct',harp:'Direct'},
  vol:{bass:72,gtr:60,ep:46,harp:56},dvol:38,tone:{gtr:72,ep:70,harp:45},rev:{bass:2,gtr:12,ep:20,harp:32},room:14,tape:10,fat:80,img:'huge'},
 Dance:{genre:'House',bpm:124,kit:'Studio drums II',dl:{kick:100,clap:90,oh:74,ch:60,sh:45},on:['bass','gtr','ep'],g:'style',b:'octave',p:'stabs', /* piano house: four on the floor, octave bass, piano stabs, a muted guitar on the off-beats */
  snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Grand piano'},amp:{bass:'Direct',gtr:'Fender Twin Reverb',ep:'Direct'},
  vol:{bass:100,gtr:50,ep:62},dvol:32,tone:{gtr:72,ep:78},rev:{bass:2,gtr:12,ep:22},room:12,tape:10,fat:85,img:'huge'},
 March:{g:'style',b:'style',p:'style'},Waltz:{g:'style',b:'style',p:'style'},Tango:{genre:'Tango',g:'style',b:'style',p:'style'}};
/* Every genre is a whole band (Dary 19 Dec: "GÖR EN ORDENTLIG OCH NOGRANN GENOMGÅNG ... RÄTT TEMPO, RÄTT INSTRUMENTERING, RÄTT MELODISTIL" and
   "SKIT I MINA INSTÄLLNINGAR"): picking a genre sets who plays, with which recorded sound and amp, how each part plays, the kit and the mix,
   whatever was set before. Modelled on the genre's best-known records; the reference per genre is in docs/sound-audit.md ("Genre audit, 19 Dec").
   Beat and tempo come from the genre's own preset unless given here. vol is in the sound-preset scale (converted with sndTrim). */
const GREC=(genre,o)=>({genre,gonly:1,on:[],g:'style',p:'style',b:'style',l:'melody',v:'chords',dvol:30,room:12,tape:8,fat:60,img:'huge',...o});
Object.assign(STYLEPACK,{
 'g:Boom bap':GREC('Boom bap',{kit:'SP-12',on:['bass','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',ep:'Rhodes-style',harp:'Vibraphone'},vol:{bass:85,ep:60,harp:40},p:'sustain',dvol:36,tape:30,room:10,b:'kick'}), /* Pete Rock, DJ Premier, A Tribe Called Quest: dusty SP-12 drums, a looped Rhodes chord, round bass, a vibes line */
 'g:R&B':GREC('R&B',{kit:'Studio drums',on:['bass','gtr','ep','vox'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Rhodes-style',vox:'Female voices'},amp:{gtr:'Fender Twin Reverb'},vol:{bass:85,gtr:40,ep:60,vox:35},p:'sustain',dvol:32,room:14}), /* D'Angelo, Erykah Badu, Boyz II Men: Rhodes, clean guitar fills, soft backing voices */
 'g:Lo-fi':GREC('Lo-fi',{kit:'Vintage kit (Unruly)',on:['bass','gtr','ep'],snd:{bass:'Upright',gtr:'Recorded hollow-body',ep:'Rhodes-style'},amp:{gtr:'Jazz warm'},vol:{bass:52,gtr:38,ep:62},p:'sustain',dvol:30,tape:30,room:20,fat:70}), /* lo-fi hip hop (Nujabes, J Dilla): jazzy Rhodes, upright, a soft hollow-body, tape */
 'g:Trap':GREC('Trap',{kit:'TR-808',on:['bass','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',ep:'Grand piano',harp:'Glockenspiel'},vol:{bass:100,ep:45,harp:40},b:'kick',p:'sustain',dvol:40,room:8}), /* Metro Boomin, Future: 808 drums with rolling hats, long low bass notes, dark piano, a bell melody */
 'g:Drill':GREC('Drill',{kit:'TR-808',on:['bass','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',ep:'Grand piano',harp:'Violins (section)'},vol:{bass:100,ep:45,harp:38},b:'kick',p:'arp',dvol:40,room:8}), /* UK drill (Headie One): sliding low bass, a minor piano figure, dark strings */
 'g:Deep house':GREC('Deep house',{bpm:122,kit:'TR-909',on:['bass','ep','vox'],snd:{bass:'Finger bass (round, soft touch)',ep:'Rhodes-style',vox:'Female voices'},vol:{bass:90,ep:55,vox:30},b:'bstab',p:'stabs',dvol:36,room:16}), /* Larry Heard, Kerri Chandler: 909, Rhodes chord stabs, short warm bass, a vocal pad */
 'g:Techno':GREC('Techno',{kit:'TR-909',on:['bass','ep'],snd:{bass:'Finger bass (round, soft touch)',ep:'Pianet'},amp:{bass:'Direct'},vol:{bass:90,ep:40},b:'octave',p:'stabs',dvol:42,room:14}), /* Jeff Mills, Underground Resistance: driving 909, rolling bass, sparse stabs */
 'g:Electro':GREC('Electro',{kit:'TR-808',on:['bass','ep'],snd:{bass:'Finger bass (round, soft touch)',ep:'Clavinet'},vol:{bass:78,ep:45},b:'barp',p:'stabs',dvol:40,room:8}), /* Kraftwerk, Afrika Bambaataa: 808, arpeggiated bass, clipped stabs */
 'g:Drum & bass':GREC('Drum & bass',{kit:'Studio drums',on:['bass','ep'],snd:{bass:'Finger bass (round, soft touch)',ep:'Rhodes-style'},vol:{bass:100,ep:50},b:'ring',p:'sustain',dvol:38,room:12}), /* liquid DnB (LTJ Bukem, High Contrast): fast breakbeat, long sub notes, Rhodes pads */
 'g:Breakbeat':GREC('Breakbeat',{kit:'Studio drums',on:['bass','gtr','ep'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Clavinet'},amp:{gtr:'Fender Twin Reverb'},vol:{bass:78,gtr:45,ep:50},p:'stabs',dvol:38}), /* The Chemical Brothers, Fatboy Slim: funky break, slap-tight bass, guitar chops, clav */
 'g:Dubstep':GREC('Dubstep',{kit:'TR-909',on:['bass','ep'],snd:{bass:'Finger bass (round, soft touch)',ep:'Mellotron strings'},amp:{bass:'Direct'},vol:{bass:84,ep:40},b:'bstab',p:'sustain',dvol:42,room:10}), /* Skream, Benga: half-time drums, growling bass hits, a dark pad */
 'g:Rock':GREC('Rock',{bpm:120,kit:'Rock studio kit (DRS)',on:['bass','gtr','gtrb'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Studio crunch guitar (amp capture)',gtrb:'Studio clean guitar (amp capture)'},amp:{bass:'Direct',gtr:'Direct',gtrb:'Direct'},vol:{bass:86,gtr:51,gtrb:44},g:'studio',b:'studio',p2:'answer',dvol:250,tone:{gtr:62,gtrb:62},rev:{bass:3,gtr:28,gtrb:28},room:10,fat:0}), /* Dary's approved Rock demo (20 Dec, v7): real drummer on the studio-mixed DRS kit, round bass with its own line, a crunch and a clean guitar through real amp captures, each bar played differently, room reverb on the guitars. Before: AC/DC-like two crunch guitars + driving eighths */ /* AC/DC, The Rolling Stones, Foo Fighters: two crunchy guitars (left and right), driving bass eighths, kick-snare backbeat */
 'g:Double kick':GREC('Double kick',{kit:'Heavy 4-piece kit',on:['bass','gtr','gtrb'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body distortion',gtrb:'Recorded solid-body distortion'},amp:{bass:'Direct',gtr:'Rectifier (Mesa-style)',gtrb:'Rectifier (Mesa-style)'},vol:{bass:70,gtr:82,gtrb:78},g:'power',b:'rock',p2:'same',dvol:36,tone:{gtr:60,gtrb:60},rev:{gtr:6,gtrb:6},fat:25}), /* Metallica, Slayer: double kick, palm-muted high-gain guitars doubled, bass with the guitars */
 'g:Double kick gallop':GREC('Double kick gallop',{kit:'Heavy 4-piece kit',on:['bass','gtr','gtrb'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body distortion',gtrb:'Recorded solid-body distortion'},amp:{bass:'Direct',gtr:'Rectifier (Mesa-style)',gtrb:'Rectifier (Mesa-style)'},vol:{bass:70,gtr:82,gtrb:78},g:'power',b:'rock',p2:'same',dvol:36,tone:{gtr:60,gtrb:60},rev:{gtr:6,gtrb:6},fat:25}), /* Iron Maiden: the gallop */
 'g:Metal':GREC('Metal',{kit:'Heavy 4-piece kit',on:['bass','gtr','gtrb'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body distortion',gtrb:'Recorded solid-body distortion'},amp:{bass:'Direct',gtr:'Rectifier (Mesa-style)',gtrb:'British 800 lead stack (Marshall-style)'},vol:{bass:70,gtr:82,gtrb:78},g:'power',b:'rock',p2:'same',dvol:36,tone:{gtr:60,gtrb:60},rev:{gtr:6,gtrb:6},fat:25}), /* Metallica, Pantera, Black Sabbath: tight high-gain riffing on two guitars */
 'g:Shuffle':GREC('Shuffle',{kit:'Vintage kit (Unruly)',on:['bass','gtr','ep'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body crunch',ep:'Tonewheel organ (blues)'},amp:{gtr:'Tweed Deluxe (Fender-style)'},vol:{bass:63,gtr:50,ep:45},g:'blues',b:'blues',p:'sustain',dvol:76}), /* dvol of Shuffle, Chicago, Slow and Minor blues and Post-punk raised 10-14 dB on Dec 31: the drums lay 15-20 dB under the band (Rock: 6), so no other beat could be heard (Dary: "istället för trummor") */ /* rock shuffle (ZZ Top, Status Quo): boogie guitar, walking boogie bass, organ bed */
 'g:Slow blues':GREC('Slow blues',{kit:'Vintage kit (Unruly)',on:['bass','gtr','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Tonewheel organ (blues)',harp:'Hollow-body lead guitar'},amp:{gtr:'Fender Twin Reverb',harp:'Tweed Deluxe (Fender-style)'},vol:{bass:70,gtr:40,ep:45,harp:70},l:'licks',dvol:76,room:18}), /* B.B. King, Albert King: 12/8 slow blues, organ bed, a singing lead guitar answering */
 'g:Minor blues':GREC('Minor blues',{kit:'Vintage kit (Unruly)',on:['bass','gtr','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Tonewheel organ (blues)',harp:'Humbucker lead guitar (LP-style)'},amp:{gtr:'Fender Twin Reverb',harp:'Tweed Deluxe (Fender-style)'},vol:{bass:70,gtr:40,ep:45,harp:70},l:'licks',dvol:76,room:18}), /* Peter Green, Gary Moore: minor blues with a humbucker lead */
 'g:Chicago shuffle':GREC('Chicago shuffle',{kit:'Vintage kit (Unruly)',on:['bass','gtr','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body crunch',ep:'Upright piano',harp:'Harmonica'},amp:{gtr:'Tweed Deluxe (Fender-style)',harp:'Bullet mic'},vol:{bass:63,gtr:45,ep:50,harp:80},g:'blues',b:'blues',l:'licks',dvol:62,tone:{harp:30}}), /* Muddy Waters, Little Walter: shuffle boogie guitar, barrelhouse piano, amplified harmonica */
 'g:Texas shuffle':GREC('Texas shuffle',{kit:'Studio drums II',on:['bass','gtr','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Single-coil (S-style)',ep:'Tonewheel organ (blues)',harp:'Single-coil lead guitar (S-style)'},amp:{gtr:'Bassman 4x10 (Fender-style)',harp:'Bassman 4x10 (Fender-style)'},vol:{bass:63,gtr:48,ep:40,harp:72},g:'blues',b:'blues',p:'sustain',l:'licks',dvol:30}), /* Stevie Ray Vaughan, Freddie King: single-coil shuffle and lead through a Bassman */
 'g:Boogie':GREC('Boogie',{kit:'Studio drums II',on:['bass','gtr','ep'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body crunch',ep:'Upright piano'},amp:{gtr:'Tweed Deluxe (Fender-style)'},vol:{bass:63,gtr:48,ep:60},g:'blues',b:'blues',dvol:30}), /* boogie-woogie and Canned Heat / John Lee Hooker boogie */
 'g:Reggaeton':GREC('Reggaeton',{kit:'TR-808',on:['bass','ep'],snd:{bass:'Finger bass (round, soft touch)',ep:'Pianet'},vol:{bass:95,ep:45},b:'kick',p:'stabs',dvol:40,room:8}), /* Daddy Yankee, Bad Bunny: dembow on 808, bass on the kick, short keys */
 'g:Afrobeats':GREC('Afrobeats',{kit:'Studio drums',on:['bass','gtr','ep','harp'],snd:{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Marimba',harp:'Vibraphone'},amp:{gtr:'Fender Twin Reverb'},vol:{bass:85,gtr:42,ep:48,harp:40},g:'pick',p:'stabs',dvol:34}), /* Burna Boy, Wizkid: percussive groove, picked highlife guitar, marimba stabs, a vibraphone line */
 'g:Bossa nova':GREC('Bossa nova',{bpm:128,kit:'Small acoustic kit',on:['bass','gtr','ep','harp'],snd:{bass:'Upright',gtr:'Nylon',ep:'Rhodes-style',harp:'Flute'},vol:{bass:46,gtr:55,ep:35,harp:50},g:'bossa',p:'sustain',dvol:24,room:18,tape:5}), /* João Gilberto, Jobim: nylon guitar, upright, soft Rhodes, a flute line, brushes-quiet drums */
 'g:Slow march':GREC('Slow march',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Trumpet'},vol:{bass:80,ep:60,harp:65},dvol:34,room:24}),
 'g:March':GREC('March',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Trumpet'},vol:{bass:80,ep:60,harp:65},dvol:34,room:24}), /* Sousa: tuba oom-pah, horn after-beats, a trumpet tune */
 'g:Parade march':GREC('Parade march',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Trumpet'},vol:{bass:80,ep:60,harp:65},dvol:34,room:24}),
 'g:Quick march (2/4)':GREC('Quick march (2/4)',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Trumpet'},vol:{bass:80,ep:60,harp:65},dvol:34,room:24}),
 'g:Roll march':GREC('Roll march',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Trumpet'},vol:{bass:80,ep:60,harp:65},dvol:34,room:24}),
 'g:Snare roll':GREC('Snare roll',{on:[],dvol:34}), /* the drum alone */
 'g:Polka':GREC('Polka',{on:['bass','ep','harp'],snd:{bass:'Tuba',ep:'Horns (brass section)',harp:'Clarinet'},vol:{bass:80,ep:60,harp:65},dvol:32,room:18}), /* polka band: tuba, brass after-beats, a clarinet tune */
 'g:Slow waltz':GREC('Slow waltz',{on:['bass','ep','harp'],snd:{bass:'Upright',ep:'Grand piano',harp:'Violins (section)'},vol:{bass:45,ep:55,harp:60},dvol:22,room:26}),
 'g:Viennese waltz':GREC('Viennese waltz',{on:['bass','ep','harp'],snd:{bass:'Upright',ep:'Grand piano',harp:'Violins (section)'},vol:{bass:45,ep:55,harp:60},dvol:22,room:26}), /* Strauss: bass on one, piano on two and three, violins sing */
 'g:Tango':GREC('Tango',{on:['bass','ep','harp'],snd:{bass:'Upright',ep:'Grand piano',harp:'Violin'},vol:{bass:44,ep:62,harp:66},dvol:18,room:18}), /* Piazzolla, Gardel: marcato upright and piano, a dramatic violin */
 'g:Habanera tango':GREC('Habanera tango',{on:['bass','ep','harp'],snd:{bass:'Upright',ep:'Grand piano',harp:'Violin'},vol:{bass:44,ep:62,harp:66},dvol:18,room:18}),
 'g:Big band swing':GREC('Big band swing',{bpm:150,kit:'Vintage kit (Unruly)',on:['bass','gtr','ep'],snd:{bass:'Upright',gtr:'Recorded hollow-body',ep:'Big band horns (saxes, trumpets, trombones)'},amp:{bass:'Direct',gtr:'Jazz warm',ep:'Direct'},vol:{bass:28,gtr:73,ep:100},g:'four',p:'bbarr',b:'walk',dvol:42,room:22,tape:10,fat:48}), /* Miller style (Dary 22 Dec "mer Glenn Miller In the Mood"): clarinet lead, unison sax riffs, muted brass answers, faster */ 'g:Big band swing (Miller style)':GREC('Big band swing (Miller style)',{bpm:172,kit:'Vintage kit (Unruly)',on:['bass','gtr','ep'],snd:{bass:'Upright',gtr:'Recorded hollow-body',ep:'Big band horns (saxes, trumpets, trombones)'},amp:{bass:'Direct',gtr:'Jazz warm',ep:'Direct'},vol:{bass:28,gtr:73,ep:100},g:'four',p:'bbmiller',b:'walk',dvol:42,room:22,tape:10,fat:48}), /* a swing big band (Dary 20 Dec: "blås komp typ Glenn Miller"): sax pads with a clarinet lead, brass punches, riffs and shout choruses (src/bigband.js), walking upright, four-to-the-bar guitar, ride cymbal swing */
});
/* picking the genre itself (Beat > genre, e.g. Punk) brings the same whole band recipe as picking its Style (Dary, 19 Dec: Punk still did not sound like punk: the genre picker only swapped some sounds, organ and fuzz lead stayed on) */
function styleFromGenre(){let K=STYLEPACK[S.style];if(!(K?.on&&K.genre===S.genre)){const G=Object.values(STYLEPACK).find(k=>k.gonly&&k.genre===S.genre);if(G)K=G} /* a genre with its own recipe (Disco) */if(!K?.on||K.genre!==S.genre){const A=S.packAuto;if(A){if(S.bmode===A.bmode){S.bmode='style';if(PSEL.bmode)PSEL.bmode.value='style'}if(A.lmode&&S.lmode===A.lmode){S.lmode='melody';if(PSEL.lmode)PSEL.lmode.value='melody'}S.packAuto=null;bandEv=null}return} /* leaving a style's recipe: its bass line and lead way go back to the genre's own */S.gmodePin=S.pmodePin=false;if(K.on.length&&PRESETS[S.genre]?.g==='March, waltz, tango'){S.tband=true;S.tbOff=false;if($('tband'))$('tband').checked=true} /* a tango, waltz or march with only drums is not a tango: the genre's recipe brings its band (Dary 19 Dec: 'DUUUU SKA GÖRA SÅ ATT DET LÅTER RÄTT'); untick 'Add a band' for drums only */applyStyleMix(K);
 if(K.beat){S.pat=TRACKS.map(t=>(K.beat[t.id]||'................').split('').map(c=>c==='X'?2:c==='x'?1:0));S.beatSig=JSON.stringify(S.pat)}S.vol=TRACKS.map(t=>K.dl?.[t.id]??80);if(K.bpm)S.bpm=K.bpm;S.gmode=K.g||'style';S.pmode=K.p||'style';S.bmode=K.b||'style';dkAllIn();if(S.dmute)$('drumsTop')?.click();S.vmode=K.v||'chords';if($('vmode'))$('vmode').value=S.vmode;S.lead2='none';if($('lead2'))$('lead2').value='none';for(const k of ['gmode','pmode','bmode'])if(PSEL[k])PSEL[k].value=S[k];bandEv=null;renderBand()}
function applyStyleMix(K){if(!K.on)return;bsynOff();window.__p16desks?.forEach(d=>{try{if(d.playing())d.quiet()}catch(x){}});try{if(window.__stemSrc?.playing?.())window.__stemSrc.stop()}catch(x){} /* a band style is only that band: a song's stems playing along (Dary's Maustetytöt remix gave piano and voices over Punk, 19 Dec) stop; the band keeps playing and the remix stays saved */if(S.dloop&&$('dloop')){$('dloop').value='';$('dloop').dispatchEvent(new Event('change'))}if(S.lfol){S.lfol=null;S.lfsnap=null;MELO.cache={}} /* a style is the whole band: a drum loop from a song (which also set its own tempo) and "the others follow this loop" step aside; the loops stay saved (Dary's Punk stayed at 102 BPM with a Maustetytöt loop) */S.packAuto={bmode:K.b,lmode:K.l||null};['bass','gtr','ep','harp','vox'].forEach(id=>clrIdea(id)); /* an Ideas playing style ran after the style's own Plays and replaced it: Dary's punk guitars played Ideas 'strumOff' instead of punk down-strokes (19 Dec) */
 S.band=true;BAND.forEach(b=>{S.bon[b.id]=K.on.includes(b.id)});
 for(const [id,v] of Object.entries(K.snd||{}))if(CAT[id]?.[v]){S.snd[id]=v;S.amp[id]=K.amp?.[id]||CAT[id][v].amp||'Direct'}
 if(K.kit&&KITLIST_KEYS.includes(K.kit)){S.kit=K.kit;S.kitPin=0}
 S.fx=S.fx||{};for(const [id,v] of Object.entries(K.rev||{}))S.fx[id]={...(S.fx[id]||{}),rev:v};for(const [id,v] of Object.entries({gtr:62,ep:62,harp:60,vox:58,...(K.tone||{})}))S.fx[id]={...(S.fx[id]||{}),tone:v}; /* presence, as the sound presets */
 if(K.vol)for(const [id,v] of Object.entries(K.vol))S.bvol[id]=Math.round(Math.min(100,100*(((v/100)**1.5)/sndTrim(id))**(1/1.5)));
 if(K.dvol)S.dvol=Math.round(Math.min(100,80*(((K.dvol/80)**1.5)/KT())**(1/1.5)));
 Object.assign(S,{room:K.room??S.room,tape:K.tape??S.tape,fat:K.fat??S.fat,img:K.img||S.img,dgate:K.dgate||0,loud:K.loud??4});if($('mloud'))$('mloud').value=String(S.loud);
 S.p2={...(S.p2||{}),gtrb:K.p2||'same'};S.lmode=K.l||'melody';if(K.sfx)for(const [id,v] of Object.entries(K.sfx))S.sfx={...(S.sfx||{}),[id]:{...LFX_DEF,...v}};
 S.nlen={...(S.nlen||{}),bass:100,gtr:100,ep:100,harp:100,vox:100,...(K.nlen||{})};for(const id of ['bass','gtr','ep','harp','vox']){const r=$('nlen-'+id);if(r){r.value=S.nlen[id];r.dispatchEvent(new Event('input'))}}
 if($('lmode'))$('lmode').value=S.lmode||'melody';
 refreshAll();BAND.forEach(b=>{if(S.bon[b.id]){if(EXTRA(b.id))loadExtra(b.id);else{const c=CAT[b.id]?.[S.snd[b.id]];if(c?.gl&&ac)GL.load(c.gl);if(c?.jb&&ac)JB.load()}}})}
let STFULL=false; /* the next style change sets the whole drum side too: the recipe's kit (even a picked one), beat, drum levels, and no muted drums */
if(!S.tpv){S.tpv=1;const K=STYLEPACK[S.style],g=K?.on&&K.genre===S.genre?K:Object.values(STYLEPACK).find(k=>k.gonly&&k.genre===S.genre),b=g?.bpm||PRESETS[S.genre]?.bpm;if(!FRESH&&b&&b!==S.bpm&&!S.lfol&&!S.dloop&&!S.song)S.tp0={home:b,now:S.bpm}} /* once: a tempo changed before this existed goes back to its genre's */
if(FRESH){S.pv=5;setTimeout(()=>{$('preset').value=START_GENRE;$('preset').dispatchEvent(new Event('change',{bubbles:true}));save();UNDO.past.length=0;try{localStorage.setItem('pulse16start','1')}catch(e){}},300)} /* the good start, see START_GENRE */
setTimeout(()=>{if(S.pv>=5)return;S.pv=5;if(S.gsnd!==false){cleanBand();refreshAll();save()} /* leftovers go also when the saved genre has no style recipe (Dary's Tango kept Ideas 'stabFunk' keys) */const K=STYLEPACK[S.style];if(S.gsnd!==false&&K?.on&&(S.genre===K.genre||PRESETS[S.genre]?.g==null||AUTO[S.genre]?.[0]===S.style)){STFULL=true;$('style').value=S.style;$('style').dispatchEvent(new Event('change'))}else save()},800); /* once, after the style recipes arrived (Dary, 19 Dec): a style that was already picked before gets its whole band now, without having to pick it again */
{const st=$('style'),b=document.createElement('button');b.type='button';b.className='btn sm';b.id='styleApply';b.title='Apply this style\'s whole band again: groove, tempo, players, sounds and mix (also when it is already picked). Your chords stay.';
 const lab=()=>{const G=Object.values(STYLEPACK).find(k=>k.gonly&&k.genre===S.genre);b.textContent='↻ Apply '+(G&&STYLEPACK[S.style]?.genre!==S.genre?S.genre:(S.style||'style'))+' sound'};lab();st.addEventListener('change',lab);$('preset').addEventListener('change',()=>setTimeout(lab,0));b.addEventListener('click',()=>{const G=Object.values(STYLEPACK).find(k=>k.gonly&&k.genre===S.genre);if(G&&STYLEPACK[S.style]?.genre!==S.genre){dkAllIn();if(S.dmute)$('drumsTop')?.click();cleanBand();styleFromGenre();refreshAll();render();syncCtl();save();return} /* a genre with its own recipe (Disco) */STFULL=true;st.dispatchEvent(new Event('change'));lab()});st.closest('label')?st.closest('label').after(b):st.after(b)} /* re-picking the style already shown did nothing (Dary, 19 Dec: Punk was already selected, so its recipe never ran) */
$('style').addEventListener('change',e=>{const v=e.target.value,prog=S.prog;S.style=v;bandEv=null;const K=STYLEPACK[v];
 const full=STFULL;STFULL=false;
 if(S.gsnd!==false&&K){const P=K.genre&&PRESETS[K.genre];
  if(full&&K.on){if(K.kit&&KITLIST_KEYS.includes(K.kit))S.kitPin=0;dkAllIn();if(S.dmute){if($('drumsTop'))$('drumsTop').click();else S.dmute=false}if(!S.dvol)S.dvol=80;if(S.mx?.drums){S.mx.drums.mute=false;S.mx.drums.solo=false}} /* Apply button (and once on start): the drums sound like the style's demo (Dary, 19 Dec: "varför låter trummorna inte som i din demofil": a picked Studio drums II, an edited beat and a muted kick kept the old drums) */
  if(P){const own=!full&&S.beatSig&&JSON.stringify(S.pat)!==S.beatSig; /* your own edited beat stays */
   S.preset=S.genre=K.genre;if(!own){S.pat=K.beat?TRACKS.map(t=>(K.beat[t.id]||'................').split('').map(c=>c==='X'?2:c==='x'?1:0)):P.p.map(r=>r.slice());S.beatv='std';S.beatSig=JSON.stringify(S.pat);if(K.dl)S.vol=TRACKS.map(t=>K.dl[t.id]??80)} /* the style's own groove and drum balance: drums and bass are what tell genres apart (Dary) */S.bpm=K.bpm||P.bpm;S.swing=P.swing;S.sres=P.sr;if($('preset'))$('preset').value=K.genre}
  S.gmodePin=S.pmodePin=false;applyGenreSound();applyStyleMix(K);
  S.gmode=K.g;S.pmode=K.p;S.bmode=K.b;for(const k of ['gmode','pmode','bmode'])if(PSEL[k])PSEL[k].value=S[k];
  S.style=v;S.prog=prog;if($('prog'))$('prog').value=prog;$('style').value=v;MELO.cache={};bandEv=null;render();syncCtl();renderBand();gmodeNote()}
 save()});
$('bandOn').addEventListener('click',()=>{S.band=!S.band;renderBand();save()});
$('players').addEventListener('change',e=>{const d=e.target.dataset||{};if(d.p2){e.stopPropagation();S.p2={...S.p2,[d.p2]:e.target.value};bandEv=null;save();return}if(d.sloop){e.stopPropagation();S.sloop={...S.sloop,[d.sloop]:e.target.value};save();renderBand();return}if(d.lfol){e.stopPropagation();if(e.target.checked){e.target.disabled=true;followLoop(d.lfol).catch(()=>{}).finally(()=>renderBand())}else unfollowLoop();return}
 if(d.lfms!=null&&S.lfa){e.stopPropagation();S.lfa.ms=+e.target.value;save();return}
 if(d.lfk!=null&&S.lfol){e.stopPropagation();const [k,m]=e.target.value.split(':');followLoop(S.lfol,{key:+k,minor:m==='1',keepChords:false});return}
 if(d.lfc!=null&&S.lfol&&S.lfa){e.stopPropagation();const v=e.target.value,i=+d.lfc;S.lfa.chords[i]=v?{r:(+v.split(':')[0]-S.lfa.key+12)%12,q:v.split(':')[1]}:null;bandEv=null;MELO.cache={};save();setTimeout(renderBand,0);return} /* this listener runs in the capture phase, so it redraws here */if(d.skey){e.stopPropagation();S.skey={...S.skey,[d.skey]:e.target.value};save();return}if(d.lbars){e.stopPropagation();S.lbars={...S.lbars,[d.lbars]:e.target.value};save();return}if(d.oamp){e.stopPropagation();S.oamp={...S.oamp,[d.oamp]:e.target.value};save();return}if(d.lspd){e.stopPropagation();S.lspd={...S.lspd,[d.lspd]:e.target.value};save();return}},true);
$('players').addEventListener('toggle',e=>{if(e.target.matches?.('[data-lfchd]'))LFOPEN=e.target.open},true);
$('players').addEventListener('click',e=>{const cb=e.target.closest('[data-lfcb]');if(cb&&S.lfa){e.stopPropagation();const i=+cb.dataset.lfcb,c=S.lfa.chords[i],sel=document.createElement('select');sel.dataset.lfc=i;sel.style.cssText='width:auto;min-width:0;font-size:12px';
  sel.innerHTML='<option value="">–</option>'+KEYS.map((n,r)=>['maj','min','7'].map(q=>{const ab=(S.lfa.key+(c?c.r:0))%12,on=c&&ab===r&&c.q===q;return `<option value="${r}:${q}"${on?' selected':''}>${anaChord({root:r,q})}</option>`}).join('')).join('');
  cb.replaceWith(sel);sel.focus();sel.addEventListener('blur',()=>setTimeout(()=>{if(sel.isConnected)renderBand()},150));return}
 const f=e.target.closest('[data-lff]');if(f&&S.lfol&&S.lfa){e.stopPropagation();const A=S.lfa,k=f.dataset.lff;f.disabled=true;
  followLoop(S.lfol,k==='half'?{bpm:A.bpm/2,shift:0}:k==='dbl'?{bpm:A.bpm*2,shift:0}:{shift:(A.shift||0)+(k==='prev'?-1:1),key:A.key,minor:A.minor}).catch(()=>{});return}
 const b=e.target.closest('[data-fitt]');if(!b)return;e.stopPropagation();initAudio();fitTempo(b.dataset.fitt)});
$('players').addEventListener('change',e=>{const k=e.target.dataset?.yv;if(!k)return;e.stopPropagation();S[k]=e.target.value;if(k==='vvow'&&$('vvow'))$('vvow').value=S.vvow;if(k==='vvow'&&$('edVow'))$('edVow').value=S.vvow;bandEv=null;save()},true); /* your own voice: solo or choir, parts, vowel */
$('players').addEventListener('click',e=>{const b=e.target.closest('[data-mdeln]');if(!b)return;e.stopPropagation();const n=b.dataset.mdeln,ys=b.dataset.ys;
 if(b.dataset.sure){if(ys){delete BSMP[ys];S.snd[ys]=Object.keys(CAT[ys])[0];getInst(ys);save();renderBand();$('msg').textContent='Removed your sample.'}else{mineDelete(n);$('msg').textContent='Deleted "'+n+'".'}return}
 b.dataset.sure=1;b.textContent='Sure? Delete';b.classList.add('on');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Delete';b.classList.remove('on')}},4000)},true); /* every recorded sound can be deleted from any band member: Lead, Rhythm, Bass, Voices */
$('players').addEventListener('click',e=>{const b=e.target.closest('[data-mdel]');if(!b)return;e.stopPropagation();const n=(S.snd[b.dataset.mdel]||'').slice(6);if(!n)return;
 if(b.dataset.sure){mineDelete(n);$('msg').textContent='Deleted "'+n+'".';return}b.dataset.sure=1;b.textContent='Delete?';b.classList.add('on');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='🗑';b.classList.remove('on')}},4000)},true); /* press twice to delete */
$('players').addEventListener('click',e=>{const b=e.target.closest('[data-mren]');if(!b)return;e.stopPropagation();const n=(S.snd[b.dataset.mren]||'').slice(6);if(n)renameInline(b,n,t=>{$('msg').textContent=t})},true);
/* extra instruments: add one with a type, change its type, remove it. Live: it starts playing on the next note */
function xAdd(role,snd){const id=XIDS.find(x=>!S.xr[x]);if(!id||!XROLE[role])return null;S.xr={...S.xr,[id]:role};if(S.xn)delete S.xn[id];if(/^p-/.test(S.p2?.[id]||''))S.p2={...S.p2,[id]:'same'};xCat(id);if(snd&&CAT[id][snd])S.snd[id]=snd;else if(!CAT[id][S.snd[id]])S.snd[id]=S.snd[role]&&CAT[id][S.snd[role]]?S.snd[role]:Object.keys(CAT[id])[0];
 S.fx={...S.fx,[id]:{drive:50,tone:50,rev:20,...S.fx?.[id]}};if(!S.amp[id])S.amp[id]='Direct';S.bon[id]=true;S.band=true;bandEv=null;if(ac){bandOut(id);applyAmp(id);loadExtra(id)}renderBand();save();return id}
function xRole(id,role){if(!XIDS.includes(id)||!XROLE[role])return;S.xr={...S.xr,[id]:role};xCat(id);bandEv=null;if(ac){bandOut(id);loadExtra(id)}renderBand();save()}
function xDel(id){if(!S.xr[id])return;const r={...S.xr};delete r[id];S.xr=r;S.bon[id]=false;bsynOff([id]);if(S.mx?.[id]?.solo)S.mx[id].solo=false;bandEv=null;if(ac){bandOut(id);mxApply()}renderBand();save()}
/* Change an instrument's role (Dary 22 Dec, mixer: "låt mig byta kategori i mixern ex från rythm till lead"): the instrument keeps its sound, amp, effects, level, EQ, pan and
   sends, and from the next note plays another part's line. An extra instrument just changes its type. A band member moves to a channel of the new role that is off, or to a new
   extra channel when those are in use. What that channel had is kept in S.rback and comes back when the instrument leaves it. Returns {id, sub: another sound had to be used} or {err} */
const roleSlots=r=>BAND.filter(b=>!b.x&&(b.id===r||b.of===r)).map(b=>b.id),ROLEKEYS=['snd','bvol','amp','fx','mx','ped','tfeel','tmv','sloop','skey','lspd','lbars','oamp','bsyn','bsynAmp','bsynLast','ampKeep','rkeep'],RBUF={};
const cloneV=v=>v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v,setK=(o,x,v)=>{const n={...o};if(v===undefined)delete n[x];else n[x]=cloneV(v);return n};
function chanGet(id){const o={};for(const k of ROLEKEYS)if(S[k]?.[id]!==undefined)o[k]=cloneV(S[k][id]);const f=id==='harp'?S.lfx:S.sfx?.[id];if(f)o.fxs=cloneV(f);o.oct=+(id==='harp'?S.loct:S.soct?.[id])||0; /* the lead's effects and octave have their own place in the settings */
 if(S.tl?.lanes?.[id])o.lane=cloneV(S.tl.lanes[id]);if(S.tl?.lines?.[id])o.line=cloneV(S.tl.lines[id]);if(S.thi?.[id])o.thi=cloneV(S.thi[id]);return o}
function chanPut(id,o){for(const k of ROLEKEYS)if(S[k]||o[k]!==undefined)S[k]=setK(S[k],id,o[k]);
 if(id==='harp'){S.lfx={...LFX_DEF,...cloneV(o.fxs)};S.loct=String(o.oct||0);if($('loct'))$('loct').value=S.loct}else{S.sfx=setK(S.sfx,id,o.fxs);S.soct=setK(S.soct,id,o.oct||undefined)}
 if(S.tl)S.tl={...S.tl,lanes:setK(S.tl.lanes,id,o.lane),lines:setK(S.tl.lines,id,o.line)};if(S.thi||o.thi)S.thi=setK(S.thi,id,o.thi); /* where it plays on the Timeline and its variation in themes A, B, C go with it */
 /* the Jazz bass family and the bagpipe only play in their own channel: elsewhere a recorded stand-in plays, and the real one is remembered (S.rkeep) for when the instrument goes back */
 const k=S.rkeep?.[id],real=k?.alt===o.snd?k.snd:o.snd,C=CAT[id];if(S.rkeep)S.rkeep=setK(S.rkeep,id);if(real==='Your sample'||/^Mine: /.test(real)||C[real]){S.snd[id]=real;return ''}
 const alt=CAT.bass[real]?.jb&&C.Upright?'Upright':Object.keys(C).find(m=>C[m].gl)||Object.keys(C)[0];S.snd[id]=alt;S.rkeep=setK(S.rkeep,id,{snd:real,alt});return alt}
function roleTo(id,role){if(!XROLE[role]||!BANDX().some(b=>b.id===id)||RL(id)===role)return {id};
 if(XIDS.includes(id)){xRole(id,role);if(ac)loadSnd(id);roleDone();return {id}}
 if(SONGSLOTS.has(id))return {err:"This channel plays a part of the song now. Stop the song first, or choose the part's instrument under Play a song."};
 let to=roleSlots(role).find(x=>!S.bon[x]&&!SONGSLOTS.has(x));
 if(sloop(id)&&!SLOOP_IDS.includes(to))return {err:`A whole recorded loop needs the first ${XROLE[role]} channel, and that one is in use. Switch it off first.`};
 const A=chanGet(id),buf=BSMP[id],loop=S.lfol===id;
 if(A.thi?.c)for(const x of Object.values(A.thi.c))delete x.p; /* a way of playing belongs to the old role */
 if(to){S.rback=setK(S.rback,to,chanGet(to));RBUF[to]=BSMP[to]}else{to=xAdd(role);if(!to)return {err:`Every ${XROLE[role]} channel and all 6 extra channels are in use. Remove one with × first.`}}
 const sub=chanPut(to,A);if(buf)BSMP[to]=buf;if(loop)S.lfol=to;
 if(S.rback?.[id]){chanPut(id,S.rback[id]);S.rback=setK(S.rback,id);if(RBUF[id])BSMP[id]=RBUF[id];delete RBUF[id]}
 if(S.mx?.[id]?.solo)S.mx=setK(S.mx,id,{...S.mx[id],solo:false}); /* a channel that is off must not keep the others silent */
 S.bon={...S.bon,[id]:false,[to]:true};S.band=true;
 if(ac){bandOut(to);applyAmp(to);applyAmp(id);applyLfx();mxApply();if(SB(to))BSY.load(to,SB(to));loadSnd(to)}
 roleDone();return {id:to,sub}}
function loadSnd(id){const c=CAT[id]?.[S.snd[id]];loadExtra(id);if(c?.bb)BBP.load(c.bb);if(c?.timp)TPI.load()}
function roleDone(){bandEv=null;MELO.cache={};renderBand();$('fxPart')?.dispatchEvent(new Event('change',{bubbles:true}));window.__timeline?.render?.();save()}
$('players').addEventListener('change',e=>{const d=e.target.dataset||{};if(d.xr){e.stopPropagation();xRole(d.xr,e.target.value)}},true);
$('players').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.xdel){xDel(b.dataset.xdel);return}
 if(b.dataset.rsyn){const id=b.dataset.rsyn,on=!!b.dataset.v;if(on===!!SB(id))return;const sel=$('snd-'+id),l=S.bsynLast?.[id];if(!sel)return;sel.value=on?(BSY?.has(l)?l:BSY?.first(RL(id))):S.snd[id];sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));$('players').querySelector(`[data-rsyn="${id}"][data-v="${b.dataset.v}"]`)?.focus();return} /* Recorded | Synth: the same as picking it in the Sound list */
 if(b.dataset.bo){S.bon[b.dataset.bo]=!S.bon[b.dataset.bo];if(ac){bandOut(b.dataset.bo);if(S.bon[b.dataset.bo])loadSnd(b.dataset.bo)}renderBand();save()}
 else if(b.dataset.ba)audition(b.dataset.ba)});
$('players').addEventListener('input',e=>{const el=e.target,ds=el.dataset;if(ds.lfms!=null&&S.lfa){S.lfa.ms=+el.value;const v=el.parentElement.querySelector('[data-lfmsv]');if(v)v.textContent=el.value+' ms';return}
 if(ds.bv){S.bvol[ds.bv]=+el.value;if(ac)bandOut(ds.bv)}
 else if(ds.fx){S.fx[ds.id][ds.fx]=+el.value;applyAmp(ds.id);S.rig=''}
 else if(ds.snd&&el.value.startsWith('__syn:')){bsynPick(ds.snd,el.value);S.rig='';bandEv=null;save();renderBand();if(!playing&&!window.__songPlaying?.())audition(ds.snd)}
 else if(ds.snd){setTimeout(playsSync,0);const wasSyn=!!SB(ds.snd);bsynOff([ds.snd]);if(wasSyn)setTimeout(renderBand,0);S.snd[ds.snd]=el.value;window.__songPick?.(ds.snd,el.value);S.rig='';
  if((RL(ds.snd)==='harp'||ds.snd==='ep'||ds.snd==='vox')&&!/guitar/i.test(el.value)&&S.amp[ds.snd]!=='Direct'){S.amp[ds.snd]='Direct';applyAmp(ds.snd);renderBand()} // horns and keys sound real only without amp distortion
  if(foreignAmp(ds.snd)){applyAmp(ds.snd);renderBand()}
  {const ce=CAT[ds.snd][el.value];if(ce?.amp){S.amp[ds.snd]=ce.amp;applyAmp(ds.snd);renderBand()}} // a lead guitar comes with its amp
  getInst(ds.snd);if(CAT[ds.snd][el.value]?.jb)JB.load();if(CAT[ds.snd][el.value]?.gl)GL.load(CAT[ds.snd][el.value].gl);if(RL(ds.snd)==='harp'&&isWindLead(CAT.harp[el.value],el.value))LDF(ds.snd).load(el.value,CAT.harp[el.value],VSCO);if(/^Mine: /.test(el.value)){const b=MINE[el.value.slice(6)];if(b){BSMP[ds.snd]=b;if(b._loop){loopMode(ds.snd,b);bandEv=null;save();setTimeout(renderBand,0)}}audition(ds.snd)}else if(el.value==='Your sample'&&!BSMP[ds.snd])pickFile('b',ds.snd);else if(!playing&&!window.__songPlaying?.())audition(ds.snd)} /* while the music plays you hear the new sound in it at once: a preview phrase on top would be a second player (Dary, Dec 20: several saxes at once) */
 else if(ds.amp){acabKeep(ds.amp,el.value);S.amp[ds.amp]=el.value;applyAmp(ds.amp);S.rig='';audition(ds.amp)}
 else return;$('rig').value=S.rig;save()});
$('rig').innerHTML='<option value="">Custom</option>'+Object.keys(RIGS).map(k=>`<option>${k}</option>`).join('');
$('rig').addEventListener('change',e=>{const r=RIGS[e.target.value];if(!r)return;S.rig=e.target.value;BAND.forEach(b=>{if(!r[b.id])return;bsynOff([b.id]);S.snd[b.id]=r[b.id][0];S.amp[b.id]=r[b.id][1];S.fx[b.id]={...RIG_FX[b.id]};applyAmp(b.id);if(wanted(b.id))getInst(b.id)});renderBand();save()});
let pending=null;
function pickFile(kind,id){initAudio();ac.resume();pending={kind,id};$('file').value='';$('file').click()}
$('file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f||!pending)return;const p=pending;pending=null;
 try{const buf=await ac.decodeAudioData(await f.arrayBuffer());if(p.kind==='d'){SMP[p.id]=buf;render();trig(p.id,ac.currentTime+.01,1)}else{BSMP[p.id]=buf;renderBand();audition(p.id)}}
 catch(err){$('msg').textContent='That file could not be read as audio. Try a WAV or MP3.'}});
$('more').addEventListener('click',()=>{S.allTracks=!S.allTracks;render();save()});
OUT=initOutput({ctx:()=>ac,init:initAudio});if(!window.__p16isRender)initCast({ctx:()=>{initAudio();ac.resume();return ac},master:()=>MASTER});
RECUI=initRecorder({vowel:v=>{if(v){S.vvow=v;if($('vvow'))$('vvow').value=v;save();renderBand()}return S.vvow||'a'},ctx:()=>ac,out:()=>out,init:initAudio,useSample,mineRename,mine:()=>Object.entries(MINE).map(([n,b])=>({name:n,dur:b.duration,kind:b._kind})),mineDelete,mineBuf:n=>MINE[n],tracks:()=>TRACKS.map(t=>t.n)});
try{if(!/[?&]p16render=/.test(location.search))SMPD=initSamplerDesk({S:()=>S,save:()=>save(),ctx:()=>ac,init:()=>{initAudio();ac.resume();return ac},out:()=>out,bl:()=>BL(),bpm:()=>S.bpm||120,sd:()=>stepDur(),playing:()=>playing,tracks:()=>TRACKS.map(t=>t.n),
 useSample,mine:()=>MINE,mineSave:(n,b)=>mineSave(n,b,b._kind||'inst'),setBpm:v=>{S.bpm=Math.max(60,Math.min(180,Math.round(v)));syncCtl();save()},
 key:(b,m,v)=>{const o=pickZ(b,zfold(b,m),v),s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime+.005,r=2**((zfold(b,m)-(o._root??60))/12);s.buffer=o;s.playbackRate.value=r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.8*smpG(o),t+.003);chain(s,g,out);const lp=smpLoop(s,o);s.start(t);s.stop(t+(lp?30:o.duration/r+.05));return {zone:b._zb.indexOf(o),t,r,off(){const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(0,n,.08);try{s.stop(n+.6)}catch(e){}}}}})}catch(e){console.warn('sampler desk',e)}
try{METRO=initMetronome({ctx:()=>ac,init:initAudio,bpm:()=>S.bpm||120,bl:()=>BL(),playing:()=>playing,master:()=>S.master});window.__metro=METRO}catch(e){console.warn('metronome',e)}
SY=initSynth(SYAPI={kl:KL,metro:METRO,bpm:()=>S.bpm||120,grid:()=>({playing,t:nextT,pos:songPos*BL()+step,sd:stepDur()}),ctx:()=>ac,out:()=>playPan('osc'),verb:()=>OREV,init:initAudio,keyPlay,chordNotes,kbSounds:kind=>{const slot=KBSLOT[kind];return slot?{band:S.snd[slot],list:[...Object.keys(CAT[slot]).filter(n=>kbInstOk(slot,n)&&!goneRec(slot,n)),...Object.keys(MINE).sort().map(n=>'Mine: '+n)]}:null},prepKb:(kind,snd)=>{const slot=KBSLOT[kind];if(slot)snd=still(slot,snd||S.snd[slot]);if(!ac||!slot||!CAT[slot][snd])return;askSnd(slot,snd);const k=S.snd[slot];S.snd[slot]=snd;try{const c=CAT[slot][snd];if(c.gl)GL.load(c.gl);else if(c.jb)JB.load();else if(c.sfz)SFZ.load(c.sfz,SFZL(c));else if(RL(slot)==='harp'&&isWindLead(c,snd))LDF(slot).load(snd,c,VSCO);else getInst(slot)}finally{S.snd[slot]=k}},keyInfo:()=>({key:S.key,minor:isMinor(S.prog)}),setKey:k=>{$('key').value=k;$('key').dispatchEvent(new Event('change'))},setMinor:mi=>$(mi?'mmMin':'mmMaj').click(),startPlay:()=>{if(!playing)start()}});
{const vapi={ctx:()=>ac,out:()=>playPan('kb'),verb:()=>OREV,bpm:()=>S.bpm||120,grid:()=>({playing,t:nextT,pos:songPos*BL()+step,sd:stepDur()}),kbSounds:kind=>{const slot=KBSLOT[kind];return slot?{list:Object.keys(CAT[slot]).filter(n=>kbInstOk(slot,n)&&!goneRec(slot,n))}:null},
 prepKb:(kind,snd)=>SYAPI?.prepKb?.(kind,snd),rec:(kind,inst,notes,t,v)=>keyPlay1(notes[0],t,v,{raw:true,notes,snd:kind,inst,noRec:1})};
 try{PD=initPolyD(vapi)}catch(e){console.warn('Poly D-style',e)}try{JD=initJuno(vapi)}catch(e){console.warn('Juno-D6-style',e)}try{OB=initObx(vapi)}catch(e){console.warn('OB-X8-style',e)}try{MT=initMontage(vapi)}catch(e){console.warn('Montage M8x-style',e)}try{IC=initIconic(vapi)}catch(e){console.warn('Braams/CS-80/Supersaw/FM/Sync',e)}window.__vsynth={pd:PD,jd:JD,ob:OB,mt:MT,ic:IC};try{BSY=initBandSynth({ctx:()=>ac,out:()=>out,verb:()=>OREV,bpm:()=>S.bpm||120,dest:id=>{bandOut(id);return AC[id].in},pick:id=>SB(id),role:id=>RL(id)});window.__bandsyn=BSY;renderBand();document.addEventListener('p16mysounds',()=>renderBand())}catch(e){console.warn('Band synths',e)}import('./synthstudio.js').then(m=>m.initStudio({ctx:()=>ac,init:initAudio,out:()=>out})).catch(e=>console.warn('Synth studio',e))} /* one window for programming the synths (Dary Dec 20) */
{try{VDR=initVDrum({ctx:()=>ac,init:initAudio,out:()=>out,kitName:()=>S.kit,kitGate:fn=>{VKIT=typeof fn==='function'?fn:null},drumIn:()=>{initAudio();return drumBus},kitGain:()=>KT(),bpm:()=>S.bpm||120,grid:()=>({playing,t:nextT,pos:songPos*BL()+step,sd:stepDur()}),swing:()=>{const LG=LV()?.groove?.();return {sw:LG?LG.swing:S.swing,res:LG?LG.sr:S.sres}},gridPat:()=>({ids:TRACKS.map(t=>t.id),pat:S.pat,len:BL()}),mxSolo:(id,v)=>{mxSet(id,'solo',!!v);soloUi()},mxSoloOn:id=>!!S.mx?.[id]?.solo,lead:()=>!!S.vdlead,setLead:v=>{S.vdlead=v?1:0;save()}})}catch(e){console.warn('Volca Drum-style',e)}window.__vdrum=VDR} /* the synth drum machine: its own mixer channels (group Drum machine), one per part + the resonator */
{try{window.__strk=initSynthTracks({ctx:()=>ac,init:initAudio,out:()=>out,verb:()=>OREV,bpm:()=>S.bpm||120,bar:()=>BL(),grid:()=>({playing,t:nextT,pos:songPos*BL()+step,sd:stepDur()}),swing:()=>{const LG=LV()?.groove?.();return {sw:LG?LG.swing:S.swing,res:LG?LG.sr:S.sres}},keyInfo:()=>({key:S.key,minor:isMinor(S.prog)})})}catch(e){console.warn('Synth tracks',e)}} /* four sequencer tracks with a synth each, each on its own mixer channel */
/* Remix (remix.js): stems of a song play in time with the drums and band; the band can follow the song's tempo, key and chords */
let AMPSV=0; /* amp knob drags save once they settle */
window.__p16={notes:{len:rollLen,bar:rollBar,blank:v=>{if(v!==undefined&&v!==RBLANK){RBLANK=v;bandEv=null}return RBLANK},rec:L=>{if(L!==undefined)REC.L=L;return REC.on},minor:()=>MINOR(),scale:()=>SCL(),chords:n=>Array.from({length:n},(_,i)=>{const b=i+(LV()?.base()||0),c=chordAt(b);return {r:(c.r+barKeyOff(b))%12,ints:Q[c.q]}}),cycle:()=>LV()?.cycle()||(thOn()?thPos(0).n:prog().length)},drummer:bar=>bar==null?rdGroove():partRG(bar),drumsFrom:bar=>LV()?'live':partDr(bar)?'part':'',partPat:bar=>{const x=secAt(bar)?.x;return partDr(bar)==='off'?null:partPat(bar,x?LP(x.loop):S.pat)},
 /* Workflow step 5: what a song part's drums can be, and a loop of its own to draw in */
 partDrums:i=>{const x=typeof i==='object'?i:S.arr?.[i],has=l=>LP(l)?.some(r=>r.some(v=>v)),L=rdList();return {led:VLD(),real:L.filter(g=>!g.fd).map((g,n)=>({v:'r:'+n,l:rdName(g,L)})),beats:BL()===16?BVAR.filter(([v])=>!/^(gen|rand)$/.test(v)).map(([v,l])=>({v:'b:'+v,l})):[],loops:[0,1,2,3,4,5,6,7].filter(l=>has(l)||x?.dr==='l'&&x.loop===l)}},
 partDraw:i=>{const x=S.arr[i];if(!x)return -1;S.loops[S.cur]=S.pat;let n=x.dr==='l'?x.loop:-1;if(n<0){n=[0,1,2,3,4,5,6,7].find(l=>!S.loops[l].some(r=>r.some(v=>v))&&!S.arr.some(y=>y.loop===l))??-1;if(n<0)return -1;const P=S.loops[x.loop].map(r=>r.slice());S.loops[n]=x.dr?.[0]==='b'?beatShape(P,x.dr.slice(2)):P;if(S.sx)delete S.sx[n];x.l0=x.loop;x.loop=n;x.dr='l'}
  S.song=false;S.useArr=false;S.dlay=null;S.cur=n;S.pat=S.loops[n];songPos=0;bandEv=null;render();renderLoops();window.__arrRender?.();save();return n},themesSync:()=>themesSync(),dhit:()=>TRACKS.map((_,i)=>dHitNow(i)),thRoll:(id,rn,bar)=>thRoll(id,rn,bar,bandBar(bar).ev),ahead:AHEAD,rest:()=>REST,rollFit:(ms,bar,s)=>thRollFit(ms,bar,s),played:bar=>playedChord(bar),dls:()=>DLS.map(x=>({vs:!!x._vs,r:+x.playbackRate.value.toFixed(3)})),bandBar:n=>bandBar(n),bandPlain:n=>bandBarA(n), /* without "Band takes turns": what the lead sheet and the piano roll start from */lead:()=>({LD,CAT,VSCO,pipeCtx}),gl:()=>GL.stats(),ctx:()=>ac,init:initAudio,out:()=>out,master:()=>MASTER,verb:()=>OREV,playing:()=>playing,
 /* transport display (src/polish.js): where playback is right now, the chord of a bar, setting the tempo the same way the Tempo slider does */
 ampGet:id=>S.fx[id]?{model:S.amp[id]||'Direct',models:Object.keys(AMPS),kind:ampKind(id),cab:acab(id).c||'',cabk:cabOf(id),mic:acab(id).mic||'',rot:S.rot||'preset',rec:SB(id)||own(id)?'':inRec(S.snd[id]||'',CAT[id]?.[S.snd[id]]),past:ownClean(id),fx:{drive:50,tone:50,rev:20,bass:50,mid:50,pres:50,mast:50,...S.fx[id]}}:null,
 micGet:()=>{const src=kitSrc(),c=micCaps(src),o=S.mic&&(S.mic.v===2||c.k==='virt')?S.mic:{},d=o.set?setupVals(o.set,src):c.def,z={set:o.set||'',caps:c};for(const k of ['close','oh','room'])z[k]=Math.round(o[k]??(k==='room'&&roomy(o,src)?100:d[k]));if(roomy(o,src))z.caps={...c,room:'std'};const ld=DK?.mkit&&DK.mkQ&&!DK.mkFirst&&micVals(S.mic,src);
  z.note=roomy(o,src)&&!micVals(S.mic,src)?'The kit in a real room. Room sets how much of it you hear.':ld?'Loading this kit\'s microphones…':c.k==='virt'?'This kit has its own microphones. Kick and snare have close mics; the hi-hat, toms and cymbals were only recorded from above, so they follow Overheads.':c.k&&c.room==='rec'?'This kit was recorded with all three kinds of microphones, so you hear the real ones.':c.k?'Close and overhead mics are this kit\'s own recordings. It has no room mics, so Room is imitated.':'This kit only exists as a finished mix. Overheads and Room are imitated from it, so they change the sound less truly than on a kit with its own mics (Studio drums, the DRS kits, Naked, Big Rusty, Unruly).';return z},
 micSet:(k,v)=>{const src=kitSrc(),c=micCaps(src);let o=S.mic?.v===2?{...S.mic}:c.k==='virt'&&S.mic?{...S.mic,v:2}:{v:2};if(k==='set')o={v:2,...(SETUPS.some(x=>x[0]===v)&&v?{set:v}:{})};else if(v==null)delete o[k];else o[k]=Math.max(0,Math.min(200,+v));
  if(!o.set&&!['close','oh','room'].some(x=>o[x]!=null&&o[x]!==(x==='room'&&roomy(o,src)?100:c.def[x])))delete S.mic;else S.mic=o;initAudio();micSync();clearTimeout(AMPSV);AMPSV=setTimeout(save,250);if(k==='set'&&!playing&&!window.__songPlaying?.())kitDemo()},
 micState:()=>({kit:DK?.name,done:!!DK?.mkFirst,all:!!DK?.mkDone,q:!!DK?.mkQ,bus:!!MICB?.on(),room:!!DRM?.on()}),
 ampNode:id=>AC[id],
 ampSet:(id,k,v)=>{if(!S.fx[id])return;if(k==='cab'){if(v&&!CABS[v])return;acabSet(id,'c',v)}else if(k==='mic'){if(!CMICS[v])return;acabSet(id,'mic',v)}else if(k==='rot'){S.rot=v;for(const b of BANDX())if(AC[b.id])ampTail(b.id,AC[b.id]);const f=$('fxRot');if(f)f.value=v}else if(k==='model'){if(!AMPS[v])return;acabKeep(id,v);S.amp[id]=v;applyAmp(id);const el=document.getElementById('amp-'+id);if(el)el.value=v}else{S.fx[id][k]=Math.max(0,Math.min(100,+v));if(['bass','mid','pres','mast'].includes(k)){if(ac)ampKnobs(id)}else applyAmp(id);const el=document.getElementById(k+'-'+id);if(el)el.value=S.fx[id][k]}S.rig='';window.__ampPaint?.();clearTimeout(AMPSV);AMPSV=setTimeout(save,250)},
 pos:()=>{if(!playing||!ac)return null;let q=null;for(const x of queue){if(x.t<=ac.currentTime)q=x;else break}return q?{bar:q.bar,step:q.step,bl:BL()}:{bar:songPos,step:-1,bl:BL()}},chordOf:bar=>playedChord(bar),bpm:()=>S.bpm,tempo:v=>{bpmHand(Math.max(60,Math.min(220,Math.round(v))));bandEv=null;syncCtl();save()},
 start:b0=>{if(playing)stop();start(typeof b0==='number'?b0:undefined);return queue[0]?.t??ac.currentTime},stop:()=>{if(playing)stop()},
 get:()=>({bpm:S.bpm,key:S.key,prog:S.prog,bon:{...S.bon},band:S.band}),key:()=>S.key,
 set:o=>{if(o.bpm)S.bpm=o.bpm;if(o.band!=null)S.band=!!o.band;if(o.key!=null){S.key=o.key;if($('key'))$('key').value=o.key}if(o.prog&&PROGS[o.prog]){S.prog=o.prog;if($('prog'))$('prog').value=o.prog}else if(o.minor!=null&&isMinor(S.prog)!==o.minor){S.prog=o.minor?'Minor i–VI–III–VII':'Pop I–V–vi–IV';if($('prog'))$('prog').value=S.prog}if(o.bon)Object.assign(S.bon,o.bon);bandEv=null;MELO.cache={};syncCtl();renderBand();save()},
 refresh:()=>{bandEv=null;MELO.cache={}},bon:id=>!!S.bon[id],band:()=>BANDX(),xAdd,xDel,xRole,xFree:()=>XIDS.filter(x=>!S.xr[x]).length,xRoleOf:id=>S.xr[id]||null,barDur:()=>BL()*stepDur(),
 /* the Remix plays a band rendered ahead (src/bounce.js): what the band sounds like, whether every recording is in, where each part enters its mixer channel */
 sig:()=>{const o={...S};['mx','master','bpm','tp0','tpv','key','prog','ui','bvol','room'].forEach(k=>delete o[k]);return JSON.stringify(o)},
 bandReady:()=>{if(!ac)return false;if(!capReady()&&BAND.some(b=>S.bon[b.id]&&AMPS[S.amp[b.id]]?.cap))return capLoad();if(ac.__decBusy?.())return false;if(!S.dmute&&KITLIST[S.kit]&&!(DK&&DK.ready))return false;if(!S.dmute&&DK?.mkit&&micVals(S.mic,DK.src)&&!micVals(S.mic,DK.src).old&&!DK.mkFirst){micLoad(DK);return false}for(const b of BAND){if(!S.bon[b.id]||own(b.id))continue;const nm=S.snd[b.id],c=CAT[b.id]?.[nm];if(c&&((c.jb&&!JB.ready())||(c.gl&&!GL.ready(c.gl))||(RL(b.id)==='harp'&&isWindLead(c,nm)&&!LDF(b.id).ready(nm))))return false;try{if(getInst(b.id)==='loading')return false}catch(e){}}return true},
 mxIn:id=>{PARK?.wake(id);return MX[id]?.in||null},parked:()=>PARK?.resting()||[],parts:()=>['drums',...BAND.map(b=>b.id)].filter(id=>id==='drums'?!S.dmute:S.bon[id]),
 deaf:()=>{initAudio();for(const n of [MASTER,VOUT])try{n.disconnect(ac.destination)}catch(e){}},
 renderTaps:ids=>{initAudio();const m=ac.createChannelMerger(ids.length*2);ids.forEach((id,k)=>{const x=MX[id];if(!x)return;const up=ac.createGain();up.channelCount=2;up.channelCountMode='explicit';up.channelInterpretation='speakers';const sp=ac.createChannelSplitter(2);x.in.connect(up);up.connect(sp);sp.connect(m,0,2*k);sp.connect(m,1,2*k+1)});try{MASTER.disconnect(ac.destination)}catch(e){}m.connect(ac.destination)}};
window.__p16ideasApi={minor:()=>MINOR(),fam:()=>melProfile()[0],S:()=>S,save,chordNotes,Q,SUF,CHN,PROGS,parseProg,prog,progStr,chordAt,isMinor,chordName,voice,lowIn,E,rng,stepDur,BL,TRACKS,TIX,BAND,
 ctx:()=>{initAudio();ac.resume();return ac},playing:()=>playing,start:()=>{if(!playing)start()},stop:()=>{if(playing)stop()},grid:()=>({playing,nextT,step,bar:songPos,sd:stepDur()}),
 playEv:(id,e,t)=>playEv(id,e,t,stepDur()),keyPlay,trig:(i,t,v)=>trig(i,t,v),
 setProg:k=>{S.prog=k;progOpts();$('prog').value=k;bandEv=null;MELO.cache={};renderBand();save()},progOpts:()=>{progOpts();window.__arrRender?.()},
 refresh:()=>{bandEv=null;MELO.cache={}},drawDrums:()=>render(),rollDraw:()=>window.__rollDraw?.(),setKey:k=>{$('key').value=k;$('key').dispatchEvent(new Event('change'))},setMinor:mi=>$(mi?'mmMin':'mmMaj')?.click()}; /* for Ideas (src/ideas.js) */
initIdeas(window.__p16ideasApi);
/* sound map: every drum sound placed by how it sounds, swap live (src/soundmap.js) */
initSoundMap({tracks:TRACKS,decode:ab=>{initAudio();return ac.decodeAudioData(ab)},
 audition:b=>{initAudio();ac.resume();const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.8;chain(s,g,drumBus);s.start()},
 assign:(i,b)=>{if(b)SMP[i]=b;else delete SMP[i];if(S.dmine)delete S.dmine[i];render();save()},
 keep:(i,b,name)=>{useSample('d:'+i,b,60,name)},
 sources:()=>{const out=[],nm={kick:'kick',snare:'snare',rim:'rim',ch:'closed hat',oh:'open hat',lt:'low tom',ht:'high tom',ride:'ride',crash:'crash',cb:'cowbell',sh:'shaker',conga:'conga',clap:'clap'},enc=p=>p.split('/').map(encodeURIComponent).join('/');
  for(const [kit,D,base] of [['Studio',VD,VD_BASE],['Studio II',SMD,LOCAL.smdrums?'local-samples/SMDrums/':SMD_BASE]])for(const tid in D){if(kit==='Studio II'&&goneKit('Studio drums II'))continue;const OH=kit==='Studio II'&&tid==='oh',L=(OH?SMDOH:D[tid])[0],bs=OH?`${import.meta.env.BASE_URL}samples/smd-oh/`:base;[L.length-1,Math.floor(L.length/2)].filter((v,i,a)=>a.indexOf(v)===i).forEach(li=>{const path=L[li]?.[0];if(path)out.push({name:`${kit} ${nm[tid]||tid} ${li+1}`,cat:tid,load:()=>getBuf(bs+enc(path))})})}
  if(!goneKit('Small acoustic kit'))for(const tid in ACOUSTIC)out.push({name:`Small acoustic ${nm[tid]||tid}`,cat:tid,load:()=>fetch(`${import.meta.env.BASE_URL}samples/acoustic/${ACOUSTIC[tid]}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b))});
  for(const [n,b] of Object.entries(MINE))if(b._kind==='drum')out.push({name:'Mine '+n,cat:'own',buf:b});
  Object.entries(SMP).forEach(([i,b])=>{if(b)out.push({name:'Your '+TRACKS[i].n.toLowerCase(),cat:'own',buf:b})});
  initAudio();return out}});
initMixer({dloop:()=>S.dloop&&MINE[S.dloop]?S.dloop:'',dloopBeat:()=>!!S.dloopBeat,drumTracks:()=>{const TN=DK?.tattoo?{kick:'Bass drum',snare:'Pipe snare',lt:'Tenor low',ht:'Tenor high',rim:'Rim'}:{};const G=rdGroove();return TRACKS.map((t,i)=>{const inb=dkInBeat(i,G),x=!inb&&!!S.dxt?.[t.id];return {id:t.id,n:TN[t.id]||t.n,i,has:!DK?.only||DK.only.has(t.id),used:inb||x,extra:x,on:(inb||x)&&dkIsOn(i),vol:S.vol[i]}})},kitName:()=>S.kit,pats:()=>{const has=S.loops.map((L,i)=>(i===S.cur?S.pat:L).some(r=>r.some(v=>v)));const chain=S.song&&!S.useArr,sel=chain?[...new Set(chainIdx())]:S.dlay?.length>1?S.dlay.slice():[S.cur];return {has,cur:S.cur,sel,mode:chain&&sel.length>1?'alt':S.dlay?.length>1?'layer':(S.dpm||'one'),chain:S.chain}},
 patMode:m=>{S.dpm=m;save()},
 patSel:(sel,mode)=>{sel=[...new Set(sel)].filter(i=>i>=0&&i<8).sort((a,b)=>a-b);if(!sel.length)return;S.loops[S.cur]=S.pat;S.dpm=mode;
  if(sel.length===1||mode==='one'){S.dlay=null;if(S.song&&!S.useArr){S.song=false}S.cur=sel[0];S.pat=S.loops[S.cur]}
  else if(mode==='layer'){S.song=false;S.dlay=sel;S.cur=sel[0];S.pat=S.loops[S.cur]}
  else{S.dlay=null;S.chain=sel.map(i=>'ABCDEFGH'[i]).join('');S.song=true;S.useArr=false;songPos=0}
  bandEv=null;render();renderLoops();save()},
 patVars:()=>BVAR.filter(([v])=>v!=='rand'),
 patAdd:(v,from)=>{S.loops[S.cur]=S.pat;const has=i=>(S.loops[i]||[]).some(r=>r.some(x=>x));let i=[0,1,2,3,4,5,6,7].find(k=>!has(k));if(i==null)return -1;const src=from??S.cur,copy=S.loops[src].map(r=>r.slice());
  if(S.sx?.[src])(S.sx[i]=JSON.parse(JSON.stringify(S.sx[src])));S.cur=i;S.pat=copy;S.loops[i]=copy;if(v==='copy'){render();save()}else if(v==='gen'){genExtras()}else beatVar(v);S.loops[S.cur]=S.pat;S.dlay=null;if(S.song&&!S.useArr)S.song=false;renderLoops();save();return i},
 patGet:i=>({rows:(LP(i)||[]).map(r=>r.slice()),len:BL()}),
 patStep:(i,r,st,v)=>{const P=LP(i);if(!P?.[r])return;P[r][st]=v;if(i===S.cur)render();save()},
 patClear:i=>{const P=LP(i);if(!P)return null;const snap={rows:P.map(r=>r.slice()),sx:S.sx?.[i]?JSON.parse(JSON.stringify(S.sx[i])):null};P.forEach(r=>r.fill(0));if(S.sx)delete S.sx[i];render();save();return snap},
 patRestore:(i,snap)=>{const P=LP(i);if(!P||!snap)return;snap.rows.forEach((r,k)=>{if(P[k])r.forEach((v,j)=>{P[k][j]=v})});if(snap.sx){S.sx=S.sx||{};S.sx[i]=snap.sx}render();save()},
 patPrev:(sel,mode)=>{if(PRV||PRVS){prvStop();return false}sel=[...new Set(sel)].filter(i=>i>=0&&i<8);if(!sel.length)return false;const P={sel,mode:sel.length>1?mode:'one',bars:mode==='alt'&&sel.length>1?sel.length*2:2};if(playing)PRV={...P,at:null};else prvSolo(P);return true},
 prv:()=>!!(PRV||PRVS),
 drumOn:dkSet,drumSolo:dkSolo,drumsAll:()=>{dkAllIn();save()},dprev:i=>{initAudio();ac.resume();DPRV=true;try{trig(i,ac.currentTime+.03,.9,true)}finally{DPRV=false}},
 kits:()=>KITLIST_KEYS.filter(n=>KITLIST[n]),kitHas:n=>({heavy:['kick','snare','lt','ht','ch','oh','ride','crash'],tattoo:['kick','snare','lt','ht','rim']})[KITLIST[n]]||null,dsrc:()=>S.dsrc||{},
 dsrcSet:(tid,name)=>{initAudio();S.dsrc=S.dsrc||{};if(name&&name!==S.kit){S.dsrc[tid]=name;kitFor(name)}else delete S.dsrc[tid];pruneKC();save()},
 dprevFrom:(i,name)=>{initAudio();ac.resume();const K=kitFor(name)||DK;let n=0;const go=()=>{if(K&&!K.ready&&n++<150){setTimeout(go,100);return}if(!K||!kitHit(i,ac.currentTime+.03,.9,K))trig(i,ac.currentTime+.03,.9,true)};go();return K?.ready},dmx:()=>S.dmx||{},dmxSet:(id,k,v)=>{S.dmx=S.dmx||{};const d=S.dmx[id]=S.dmx[id]||{};if(v)d[k]=v;else delete d[k];if(!Object.keys(d).length)delete S.dmx[id];save()},
 dvol:(i,v)=>{S.vol[i]=v;const el=document.querySelector(`[data-v="${i}"]`);if(el)el.value=v;save()},dhit:dHitNow,ctx:()=>ac,band:()=>BANDX(),bon:id=>S.bon[id],xAdd,xFree:()=>XIDS.filter(x=>!S.xr[x]).length,xDel,xRoleOf:id=>S.xr[id]||null,roleOf:id=>BAND.some(b=>b.id===id)?RL(id):null,roleTo,bpmHome,plays:id=>PSEL[{gtr:'gmode',ep:'pmode',bass:'bmode',harp:'lmode',vox:'vmode'}[id]]||$('p2-'+id),tfeels:()=>TFEEL,tfeel:id=>String(+(S.tfeel||{})[id]||1),tfeelSet:(id,v)=>{v=+v;S.tfeel={...S.tfeel};if(v>=.5&&v<=2&&v!==1)S.tfeel[id]=v;else delete S.tfeel[id];bandEv=null;save()},move:id=>+(S.tmv||{})[id]||0,moveSet:(id,b)=>{b=Math.max(-8,Math.min(8,Math.round(+b*1e4)/1e4||0));S.tmv={...S.tmv};if(b)S.tmv[id]=b;else delete S.tmv[id];window.__songVox?.field?.();save()},oct:id=>id==='harp'?+(S.loct||0):+((S.soct||{})[id]||0),octSet:(id,v,hear=true)=>{v=Math.max(-4,Math.min(4,Math.round(+v||0)));if(id==='harp'){S.loct=String(v);if($('loct'))$('loct').value=String(v)}else{S.soct=S.soct||{};if(v)S.soct[id]=v;else delete S.soct[id];const f=$('fxOct');if(f&&$('fxPart')?.value===id)f.value=String(v)}bandEv=null;save();if(hear&&!playing&&S.bon[id])audition(id)},mx:()=>S.mx||{},mxSet,vlink:()=>S.vlink||[],vlinkSet:L=>{if(L.length)S.vlink=L;else delete S.vlink;save()},vxPreset,gr:id=>S.mx?.[id]?.fxoff?0:MX[id]?.cp?.reduction||0,glr:id=>(id==='master'?MSLOT:MX[id]?.ps)?.reduction()||0,mfxGr:()=>MFX?.reduction()||0,compP:id=>compP((S.mx||{})[id]||{}),mxChain:id=>{initAudio();return mxChain(id)},out:()=>out,master:()=>MASTER||out,tapGain:id=>{const h=HRN?.gain.value??1;if(id==='drums')return (fat?.dry?.gain.value??1)*h;if(bGain[id])return (bandBus?.gain.value??1)*h;return h}, /* how much of a channel's metered level reaches the master: the meters read what each channel adds to the mix */taps:()=>({drums:MX.drums?.out||drumBus,...Object.fromEntries(BAND.map(b=>[b.id,bGain[b.id]])),osc:SY?.an?.(),master:out}),oscOn:()=>(SY?.mode?.()||'off')!=='off',oscOff:()=>SY?.loopOff?.()}); /* the mixer pop-up: see and switch every sound source */
function hissOn(){return playing||!!window.__songPlaying?.()&&!window.__songClean?.()}setInterval(()=>{if(ac&&tape?.hiss){const on=hissOn()&&tape.hissK>0;tape.hiss.gain.setTargetAtTime(on?tape.hissK:0,ac.currentTime,.15);if(on){clearTimeout(tape.hT);tape.hT=0;plug(tape.hs,tape.hhp,1)}else if(!tape.hT)tape.hT=setTimeout(()=>{tape.hT=0;plug(tape.hs,tape.hhp,0)},1500)}},250); /* and the noise itself is unplugged once faded out, so the master chain can rest */ /* tape hiss only while music plays: silence is silent, and the meters rest at zero */
setInterval(()=>{if(EB&&ac)EB.dl.delayTime.setTargetAtTime(Math.min(1.9,60/(S.bpm||100)*.75),ac.currentTime,.05)},1000); /* the mixer echo follows tempo changes */
{const warm=()=>{document.removeEventListener('pointerdown',warm,true);document.removeEventListener('keydown',warm,true);initAudio();ac.resume();preload()};document.addEventListener('pointerdown',warm,true);document.addEventListener('keydown',warm,true);setTimeout(()=>{try{initAudio();preload()}catch(e){}},400);mineLoad()} /* the first click or key press anywhere loads the instruments, so the keyboard sounds without pressing Play */
/* The band records a song's chords (src/bandsong.js): what every player would play, bar by bar, as notes. Nothing sounds and nothing you have set is changed: it is worked out on a copy of the
   settings, without fills, a real drummer's take, solos or drawn parts. o = {chords:[{root,q}|null], keys:[0-11], minor, cuts:[bars where a part starts], hold:bar=>bool, on:[parts], pat, lick} */
function bandTake(o){const keep=S,pc=window.__p16chord,ps=window.__p16chordSig,N=o.chords.length,ch=i=>{i=Math.max(0,Math.min(N-1,i));let c=o.chords[i];for(let k=i;!c&&k>0;)c=o.chords[--k];for(let k=i;!c&&k<N-1;)c=o.chords[++k];return c};
 const gm={kick:36,snare:38,clap:39,ch:42,oh:46,lt:45,ht:50,cb:56,rim:37,sh:70,ride:51,crash:49,conga:63},out=[];let from=0;
 try{S=JSON.parse(JSON.stringify(S));Object.assign(S,{blive:false,turns:'',song:false,useArr:false,form:'A',rdrum:'off',dvar:'off',dfill:'off',roll:{},rate:S.rate||{}});delete S.thi;delete S.tl;delete S.dlay;if(o.lick!=null)S.lickAt=o.lick;S.gbase=41; /* no E chord an octave below its neighbours */
  if(isMinor(S.prog)!==!!o.minor)S.prog=o.minor?'Minor i–VI–III–VII':'Pop I–V–vi–IV';
  const m0={pmode:S.pmode,bmode:S.bmode,rate:S.rate},SWG=x=>{const st=Math.floor(x+1e-6),w=S.swing/100;return S.sres===8?(st%4===2?x+4*w-2:st%4===3?x+2*w-1:x):st%2===1?x+2*w-1:x};
  const rows=o.pat?TRACKS.map(t=>[...(o.pat[t.id]||'.'.repeat(16))].map(c=>c==='X'?2:c==='x'?1:0)):S.pat;
  window.__p16chord=b=>{const c=ch(b+from);return c?{r:(c.root-S.key+12)%12,q:c.q||'maj'}:null};window.__p16chordSig='take'+Date.now();
  for(let b=0;b<=N;b++){const c=Math.max(0,...o.cuts.filter(x=>x<=b&&x<N)),h=b<N&&o.hold?.(b);from=c;S.key=o.keys[Math.min(b,N-1)];MELO.cache={};
   if(h)Object.assign(S,{pmode:'sustain',bmode:'style',rate:{...m0.rate,bass:'1',ep:'1'}});else Object.assign(S,m0);
   const ev=bandBar(b-c).ev,e={};for(const id of o.on)e[id]=(ev[id]||[]).map(x=>({s:SWG(x.s),n:x.n,d:h&&(id==='bass'||id==='ep')?16:x.d,v:x.v,...(x.up?{up:true}:{})}));
   if(h)for(const id of ['bass','ep'])if(e[id]?.length>1)e[id]=[e[id][0]];
   const dr=[];rows.forEach((r,i)=>{const m=gm[TRACKS[i].id];if(m&&!S.mute[i])r.forEach((v,st)=>{if(v)dr.push([SWG(st),m,v===2?.988:.612])})});
   out.push({ev:e,dr})}
  out.end=out[N];return out}
 finally{S=keep;if(pc)window.__p16chord=pc;else delete window.__p16chord;if(ps)window.__p16chordSig=ps;else delete window.__p16chordSig;bandEv=null;MELO.cache={}}}
/* a song part's pitch bend (src/song.js bendOf): B, a signal in cents on the audio clock, is added to the pitch of everything f starts, whatever instrument plays it */
function bent(B,f){if(!B)return f();const own=Object.getOwnPropertyDescriptor(ac,'createBufferSource'),mk=ac.createBufferSource;
 ac.createBufferSource=()=>{const n=mk.call(ac);B.connect(n.detune);n.addEventListener('ended',()=>{try{B.disconnect(n.detune)}catch(e){}});return n};
 try{return f()}finally{if(own)Object.defineProperty(ac,'createBufferSource',own);else delete ac.createBufferSource}}
initSong({bandTake,genreSet:()=>JSON.parse(JSON.stringify({on:BAND.map(b=>b.id).filter(id=>S.bon[id]),snd:S.snd,genre:S.genre,fd:!!PRESETS[S.preset]?.fd})),ahead:AHEAD,tempoOf:id=>(S.tfeel||{})[id],moveOf:id=>(S.tmv||{})[id],timesClear:()=>{for(const k of ['tfeel','tmv'])if(S[k])S[k]=Object.fromEntries(Object.entries(S[k]).filter(([id])=>!id.startsWith('song:')))}, /* another song starts at its own tempo and place in every channel; the band keeps its own */ctx:()=>ac,out:()=>out,verb:()=>OREV,init:initAudio,preload,mineAdd:async(name,b)=>{MINE[name]=b;await mineSave(name,b,b._kind||'inst');refreshMine();return 'Mine: '+name}, /* song.js: the sound sampled from a song's own separated track (Dary Dec 20) */stopMain:()=>{if(playing)stop()}, // song import (src/song.js)
 bent,note:(id,m,t,d,v,snd,pv,ct,B)=>bent(B,()=>{snd=still(id,snd);songSnd(id,snd);const e={n:[m],d,v,song:1,...(ct?{ct}:{}),...(pv!=null?{vo:'p'+pv}:{})}; /* pv: the song part, so two sax parts each get their own player */
  {const mn=/^Mine: /.test(snd||'')?MINE[snd.slice(6)]:null; /* a part that plays its own sampled sound (e.g. the original synth, cut from the song's separated track): only for this note */
   if(mn){const k=S.snd[id],kb=BSMP[id];S.snd[id]=snd;BSMP[id]=mn;try{asRec(id,()=>playEv(id,e,t,1))}finally{S.snd[id]=k;if(kb)BSMP[id]=kb;else delete BSMP[id]}return}}
  if(snd&&snd!==S.snd[id]&&CAT[id]?.[snd]&&!own(id)){const k=S.snd[id];S.snd[id]=snd;try{asRec(id,()=>playEv(id,e,t,1))}finally{S.snd[id]=k}}else if(snd)asRec(id,()=>playEv(id,e,t,1));else playEv(id,e,t,1)}), /* a song part with its own recorded instrument (from its General MIDI program) */
 /* a part that is played the way the band plays it (src/song.js, p.band): whole chords strummed, guitars left ringing. d: seconds, ct: the song's tuning in cents */
 still,sndGone:(id,n)=>goneRec(id==='choir'?'vox':id,n),band:(id,n,t,d,v,snd,o={})=>{snd=still(id,snd);songSnd(id,snd);const sd=o.sd||stepDur(),k=S.snd[id],e={n,d:d/sd,v,song:1,ring:1,...o};if(snd&&CAT[id]?.[snd]&&!own(id))S.snd[id]=snd;try{asRec(id,()=>playEv(id,e,t,sd))}finally{S.snd[id]=k}},
 cleanOut:()=>{initAudio();return VOUT},filmMx:()=>{const m=Object.fromEntries(Object.entries(S.mx||{}).filter(([id])=>!id.startsWith('song:')));if(Object.keys(m).length!==Object.keys(S.mx||{}).length){S.mx=m;mxApply();save()}}, /* a newly written film cue starts with its own balance */vxClear,vxSoloOff,vxPitch:id=>pitchOf(S.mx?.[id]),vxTail:id=>MX[id]?.vf?.tail(S.mx?.[id])||0,
 /* the settings a song's sound hangs on, for the MIDI file (src/song.js songMidi): the kit and drum levels, the room and tape, and each played channel's sound, level, amp and effects */
 songMix:ids=>{const o={};for(const k of ['kit','vol','dvol','dsrc','fat','dgate','master','tape','room','img','loud','pg','human'])if(S[k]!==undefined)o[k]=S[k];const L=[...new Set(ids)].filter(id=>BAND_IDS.includes(id)&&!XIDS.includes(id));for(const k of ['snd','bvol','amp','fx','sfx','soct','mx']){const q={};for(const id of [...L,...(k==='mx'?['drums']:[])])if(S[k]?.[id]!==undefined)q[id]=S[k][id];o[k]=q}for(const k of ['tfeel','tmv']){const q=Object.entries(S[k]||{}).filter(([id])=>id.startsWith('song:'));if(q.length)o[k]=Object.fromEntries(q)}return JSON.parse(JSON.stringify(o))},
 songMixSet:o=>{const n=JSON.parse(JSON.stringify(S));for(const k of Object.keys(o||{})){if(k in {snd:1,bvol:1,amp:1,fx:1,sfx:1,soct:1,mx:1,tfeel:1,tmv:1})n[k]={...n[k],...o[k]};else if(['kit','vol','dvol','dsrc','fat','dgate','master','tape','room','img','loud','pg','human'].includes(k))n[k]=o[k]}n.dmute=false;window.__p16.openState(n)},
 /* channels for song parts that need one of their own next to the band member with the same role (an organ and a glockenspiel are both Keys): L = [{role,snd,name,vol}], the answer is their channel ids. They are free extra instruments, silent in the band, and are handed back by the next call */
 songCh:L=>{const mine=(S.xsong||[]).filter(id=>S.xr[id]&&!S.bon[id]);if(!L.length&&!mine.length)return [];if(L.length===mine.length&&L.every((x,i)=>S.xr[mine[i]]===x.role&&S.xn?.[mine[i]]===x.name&&(!x.snd||S.snd[mine[i]]===x.snd)))return mine;
  mine.forEach(id=>{const r={...S.xr};delete r[id];S.xr=r;if(S.xn)delete S.xn[id]});S.xsong=[];
  const o=L.map(x=>{x={...x,snd:still(x.role,x.snd)};const id=XIDS.find(q=>!S.xr[q]);if(!id||!XROLE[x.role])return null;S.xr={...S.xr,[id]:x.role};S.xn={...S.xn,[id]:x.name};S.bon[id]=false;xCat(id);S.snd[id]=CAT[id][x.snd]?x.snd:CAT[id][S.snd[x.role]]?S.snd[x.role]:Object.keys(CAT[id])[0];if(x.vol!=null)S.bvol[id]=x.vol;S.xsong.push(id);if(ac){bandOut(id);loadExtra(id)}return id});bandEv=null;renderBand();save();return o},
 prepSnd:(id,snd)=>{if(id==='choir')id='vox';snd=still(id,snd);if(CAT[id]?.[snd]&&SONGUSE){SONGUSE.keys.add(sndKey(id,snd));SONGUSE.own=[...SONGUSE.own.filter(x=>x[0]!==id),[id,snd]]} /* a song's choir part with a choir of its own */songSnd(id,snd);if(!ac||!CAT[id]?.[snd])return;askSnd(id,snd);if(RL(id)==='gtr'&&CAT.gtr[snd].amp&&S.amp?.[id]!==CAT.gtr[snd].amp){S.amp[id]=CAT.gtr[snd].amp;applyAmp(id)}
  else if(RL(id)==='bass'||RL(id)==='harp'){const c=CAT[id][snd],cur=S.amp?.[id]||'Direct',to=c.amp0&&(cur==='Direct'||cur===c.amp0)?c.amp:!c.amp0&&AMPS[cur]?.cap?c.amp||'Direct':cur;if(to!==cur){S.amp[id]=to;applyAmp(id)}} /* a song's bass and lead guitar get their amp too (Dary, 27 Dec: "ljudet i basen är för klent, spelat utan förstärkare"); a trumpet after them does not. An amp you picked stays */ /* a distorted guitar part needs its amp (the amp is shared by the guitar slot) */const k=S.snd[id];S.snd[id]=snd;try{const c=CAT[id][snd];if(c.gl)GL.load(c.gl);else if(c.jb)JB.load();else if(c.bb)BBP.load(c.bb);else if(c.timp)TPI.load();else if(c.sfz)SFZ.load(c.sfz,SFZL(c));else if(RL(id)==='harp'&&isWindLead(c,snd))LDF(id).load(snd,c,VSCO);else getInst(id)}finally{S.snd[id]=k}},
 drum:(tid,t,v,ring)=>{const i=TRACKS.findIndex(x=>x.id===tid);if(i>=0){DRING=ring||0;try{trig(i,t,v,1)}finally{DRING=0}}}, /* ring: how long the drum rings in the recording a WAV song was read from (s to -20 dB) */
 orch:(name,m,t,d,v,vk,pk,B)=>bent(B,()=>{const out=pk?partOut(pk):null;if(vpoOn(name)&&vpoPlay(name,m,t,d,v,out))return true;const ce={vsco:name};return ORC.play(name,ce,VSCO,t,m,d,v,{voice:vk,dest:out||undefined})}),orchLoad:name=>{initAudio();if(vpoOn(name))VPO[name].forEach(f=>SFZ.load(VPO_DIR+f));else ORC.load(name,{vsco:name},VSCO)},timp:(t,m,v,pk)=>{if(vpoOn('timp'))vpoPlay('timp',m,t,null,v,pk?partOut(pk):null)} /* timpani only from the full library, where every drum is tuned; the streamed ones could not be tuned */,timpLoad:()=>{initAudio();if(vpoOn('timp'))SFZ.load(VPO_DIR+VPO.timp[0]);else timpLoad()},localLibs:()=>LOCAL,
 partVol:(k,x)=>{initAudio();partOut(k).gain.setTargetAtTime(x,ac.currentTime,.03)},partNode:k=>{initAudio();return partOut(k)},orchBus:()=>{initAudio();return orchOut()},orchList:()=>Object.keys(VPO).filter(n=>n!=='timp'),slotVol:(id,x)=>{SONGVOL[id]=x;if(!ac)return;if(id==='drums'){if(drumBus&&SONGSLOTS.has('drums'))drumBus.gain.setTargetAtTime(dG(),ac.currentTime,.03)}else if(bGain?.[id])bandOut(id)},
 synthCtl:(pv,p,t)=>{const go=()=>window.__vsPart?.(partOut('p'+pv),p),w=ac?(t-ac.currentTime)*1000:0;if(w>4)setTimeout(go,w);else go()}, /* a song synth part's pitch bend / mod wheel / expression from its MIDI file */
 synthNote:(k,m,t,d,v,pv,mid,nv,pa)=>{const h=(window.__vsRoute||((x,f)=>f()))(pv!=null?partOut('p'+pv):null,()=>k==='polyd'?PD?.syn.play([m],t,v):k==='juno'?JD?.tone([m],t,v):k==='obx'?OB?.syn.play([m],t,v):k==='montage'?MT?.tone([m],t,v):ICK.has(k)?IC?.tone(k,[m],t,v):k==='osc'?SY?.voice(m,t,v):null,mid&&MX[mid]?MX[mid].out:null,nv,pa);h?.off?.(t+d)}, /* a song part Dary set to a keyboard synth (src/song.js SYNP) */
 /* where a song part's own tone goes in and where the part is heard (src/songtone.js). trim: dB between there and the mix bus */
 toneApi:{ctx:()=>ac,kit:()=>S.kit,fader:id=>id==='drums'?dG():bGain[id]?._p?.v??bGain[id]?.gain.value,slotTap:id=>{if(id==='drums')return drumBus&&fat?{from:drumBus,to:DRM.in,taps:[fat.dry,fat.par],trim:0}:null;if(!bGain[id])return null;return {from:AC[id].post,to:MX[id].in,taps:[bGain[id],...(id==='bass'?[WIDE.bass?.bf]:[WIDE[id]?.dir,WIDE[id]?.dp])].filter(Boolean),trim:-6}}, /* every wire from the part to the band bus, which is at half level */
  single:(id,on)=>{const W=WIDE[id];if(!W?.dg||!ac)return;if(on){const t=ac.currentTime;for(const [q,v] of [[W.dg.gain,0],[W.dir.pan,0]]){q.cancelScheduledValues(t);q.setTargetAtTime(v,t,.01)}}else applyImg()}, /* one guitar instead of the doubled one: its late copy blurs the beat */
  masterCurve:f=>{const x=Float32Array.from(f),m=new Float32Array(f.length),h=new Float32Array(f.length),o=f.map(()=>0);for(const n of [MUD,PRES,AIR])if(n){n.getFrequencyResponse(x,m,h);m.forEach((v,i)=>o[i]+=20*Math.log10(v))}return o}},hush:on=>{if(!DUCK)return;const g=DUCK.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(on?0:1,t,.03)},
 chanIn:id=>{initAudio();return MX[id]?.in||null},
 songUse:l=>{const ch=id=>id==='choir'?'vox':id,L=l.filter(x=>CAT[ch(x.id)]).map(x=>({id:ch(x.id),snd:still(ch(x.id),x.snd)}));SONGUSE={drums:l.some(x=>x.id==='drums'),own:L.filter(x=>CAT[x.id][x.snd]).map(x=>[x.id,x.snd]),keys:new Set(L.filter(x=>CAT[x.id][x.snd]).map(x=>sndKey(x.id,x.snd))),ids:L.filter(x=>!CAT[x.id][x.snd]).map(x=>x.id)};initAudio();preload(new Set(SONGUSE.ids))},songLoads,
 useSlots:l=>{SONGSLOTS=new Set(l);parkSync();if(!l.length){SONGVOL={};SONGSND={};SONGUSE=null;setTimeout(()=>{pruneInsts();ac?.__decWake?.()},0)}if(ac){bandOut('bass');if(bandBus){bandBus.gain.cancelScheduledValues(0);bandBus.gain.value=.5}if(drumBus){drumBus.gain.cancelScheduledValues(0);drumBus.gain.value=dG()}}}, /* songs play at full band level, not where the living-band swell left it */
 setSounds:m=>{for(const [id,v] of Object.entries(m)){const ce=CAT[id]?.[v];if(!ce)continue;bsynOff([id]);S.snd[id]=v;S.amp[id]=ce.amp||(RL(id)==='gtr'&&ce.gl?'Clean combo':'Direct');if(ac)applyAmp(id);if(!wanted(id))continue;if(ac)getInst(id);if(ce.gl&&ac)GL.load(ce.gl);if(RL(id)==='harp'&&ac&&isWindLead(ce,v))LD.load(v,ce,VSCO)}if(ac)preload();renderBand();save()}});
try{initTimeline({S:()=>S,save:()=>save(),undo:()=>window.__p16undo?.(),canUndo:()=>UNDO.past.length>0,step:()=>{UNDO.t=0},drumsOn:()=>!S.dmute,lanes:()=>BANDX().map(b=>({id:b.id,n:b.n,on:!!S.band&&!!S.bon[b.id]})),
 sections:()=>S.song&&S.useArr&&S.arr?.length?S.arr.map(x=>({name:x.name,bars:x.bars})):null,len:()=>TLEN(),playing:()=>playing,stop:()=>{if(playing)stop()},
 startAt:b=>{if(playing)stop();TLCUR=b;start(b)},cursor:()=>TLCUR,ctx:()=>{initAudio();return ac},barDur:()=>BL()*stepDur(),xAdd:r=>xAdd(r),setOn:(id,on)=>{if(id==='drums'){if(!!S.dmute===on)$('drumsTop')?.click();return}if(on&&!S.band)$('bandOn')?.click();if(!!S.bon[id]!==on)document.querySelector(`[data-bo="${id}"]`)?.click()},setCursor:b=>{TLCUR=Math.max(0,b);if(playing){stop();TLCUR=Math.max(0,b);start(b)}},tap:id=>MX[id]?.in||null,pos:()=>playing&&ac?Math.max(0,(songPos*BL()+step-(nextT-ac.currentTime)/stepDur())/BL()):null})}catch(e){console.warn('timeline',e)} /* Timeline window: a track per instrument, blocks choose where each one plays */
try{if(!/[?&]p16render=/.test(location.search))initFilm()}catch(e){console.warn('Film music',e)}
try{initLive({S:()=>S,save:()=>save(),playing:()=>playing,start:()=>{if(!playing)start()},stop:()=>{if(playing)stop()},ctx:()=>ac,init:initAudio,out:()=>out,
 barDur:()=>BL()*stepDur(),beats:()=>BL()/4,bpm:()=>S.bpm,drumsOn:()=>!S.dmute,band:()=>BANDX().map(b=>({id:b.id,n:b.n,on:!!S.band&&!!S.bon[b.id]})),
 loops:()=>S.loops.map((L,i)=>(i===S.cur?S.pat:L).some(r=>r.some(v=>v))),cur:()=>S.cur,chords:k=>{const x=progStr(k);return x?parseProg(x):null},
 progOpts:()=>$('prog')?.innerHTML||'',preset:n=>{const p=PRESETS[n];return p&&p.p[0]?.length===16?{p:p.p,swing:p.swing,sr:p.sr,bpm:p.bpm}:null},pos:()=>playing&&ac?Math.max(0,songPos+(step-(nextT-ac.currentTime)/stepDur())/BL()):null,
 master:()=>+S.master,setMaster:v=>{const e=$('master');if(e){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}},
 soloed:()=>[...Object.keys(S.mx||{}).filter(k=>S.mx[k]?.solo&&(MX[k]||k==='drums'||S.bon[k])),...(dSoloAny()?['one drum']:[])],soloHeard:id=>dSoloAny()?id==='drums':!!S.mx?.[id]?.solo, /* a solo made in the mixer or on a band card also silences Live */
 /* Live's own editor (✎ Edit on a row): the drum choices, a drum loop that belongs to one row, and which loop the steps and the sheet music show */
 drums:row=>window.__p16.partDrums(row),curSet:n=>{S.loops[S.cur]=S.pat;S.cur=n;S.pat=S.loops[n];bandEv=null;render();renderLoops()},songMode:v=>{const w=[!!S.song,!!S.useArr];if(v){[S.song,S.useArr]=v;window.__arrRender?.()}return w},
 loopPat:n=>LP(n),tracks:()=>TRACKS.map(t=>({id:t.id,n:t.n})),loopChanged:()=>{bandEv=null;render();renderLoops();save()},
 loopFree:used=>[0,1,2,3,4,5,6,7].find(l=>l!==S.cur&&!used.includes(l)&&!(S.arr||[]).some(y=>y.loop===l)&&!S.dlay?.includes(l)&&!S.loops[l].some(r=>r.some(v=>v))&&!Object.values(S.roll?.[l]||{}).some(n=>n?.length))??-1,
 loopCopy:(from,to,dr,gp)=>{const src=gp||LP(from),P=src.map(r=>r.slice());S.loops[to]=dr?.[0]==='b'?beatShape(P,dr.slice(2)):P;const c=o=>JSON.parse(JSON.stringify(o));if(S.sx){delete S.sx[to];if(S.sx[from]&&!gp)S.sx[to]=c(S.sx[from])}S.roll=S.roll||{};if(S.roll[from])S.roll[to]=c(S.roll[from]);else delete S.roll[to]},
 chordLabel:c=>KEYS[((S.key+c.r)%12+12)%12]+(SUF[c.q]??''),
 soloOff:()=>{for(const k in S.mx||{})if(S.mx[k]?.solo)mxSet(k,'solo',false);for(const k in S.dmx||{})if(S.dmx[k]?.s)S.dmx[k].s=0;mxApply();soloUi();bandEv=null;save()},
 refresh:()=>{bandEv=null;LVE={}},theme:t=>{const nm=t==='A'?S.prog:t==='B'?S.thB:t==='C'?S.thC:'';return {name:nm||'',ok:!!(nm&&progStr(nm)),v:t==='A'?S.bvar:(S.thv?.[t]||S.bvar)}},setBpm:v=>{bpmHand(v);syncCtl();save()},roll:(t,dur)=>{if(S.dmute)return;const n=Math.max(8,Math.round(dur/(stepDur()/2)));for(let k=0;k<n;k++){const f=k/n,tt=t+k*dur/n+(Math.random()-.5)*.004;trig(TIX.snare,Math.max(ac.currentTime,tt),.22+.7*f*f,true)}trig(TIX.crash,Math.max(ac.currentTime,t+dur),1,true);trig(TIX.kick,Math.max(ac.currentTime,t+dur),1,true)}, /* true: plays even when a drum loop or a real drummer has the beat (it rests for the roll) */ /* Live: drum roll, 32nds getting louder, crash on the one after */hit:t=>{if(S.dmute)return;trig(TIX.crash,Math.max(ac.currentTime,t),1,true);trig(TIX.kick,Math.max(ac.currentTime,t),1,true)}})}catch(e){console.warn('live',e)} /* Live tab: clip grid, scenes and looper for playing live */
render();syncCtl();renderLoops();renderBand();UNDO.last=JSON.stringify(S);
/* Ask AI (src/ai.js): what the app can do, and a safe way to try AI settings (Listen / Use / Back like the sound presets) */
window.__p16ai={
 info:()=>({tracks:TRACKS.map(t=>t.id+' = '+t.n),genres:Object.entries(PRESETS).map(([k,v])=>k+' ('+v.g+')'),progs:PROGS,styles:STYLES,kits:KITLIST_KEYS,parts:BAND.map(b=>b.id+' = '+b.n),
  sounds:Object.fromEntries(BAND.filter(b=>CAT[b.id]).map(b=>[b.id,Object.keys(CAT[b.id])]))}),
 has:{genre:k=>!!PRESETS[k],prog:k=>!!PROGS[k],style:k=>STYLES.includes(k),kit:k=>KITLIST_KEYS.includes(k)||!!KITS[k],sound:(id,v)=>!!CAT[id]?.[v],track:id=>id in TIX,part:id=>BAND.some(b=>b.id===id)},
 tracks:TRACKS.map(t=>t.id),parts:BAND.map(b=>({id:b.id,n:b.n})),
 get S(){return S},
 snap:()=>JSON.stringify(S),
 change:fn=>{initAudio();ac.resume();quietSwap(()=>{fn(S);refreshAll();aiUiSync()})},
 back:js=>{const o=JSON.parse(js);quietSwap(()=>{for(const k of Object.keys(S))if(!(k in o))delete S[k];Object.assign(S,o);S.pat=S.loops?.[S.cur]||S.pat;refreshAll();aiUiSync()})},
 setPat:rows=>{S.pat=rows;if(S.loops)S.loops[S.cur]=rows},
 playing:()=>playing,play:()=>{if(!playing)start()},
 dfill:v=>{S.dfill=v;if($('dfill'))$('dfill').value=v;save()}
};
function aiUiSync(){if($('dfill'))$('dfill').value=S.dfill||'off';if($('preset')&&PRESETS[S.genre])$('preset').value=S.genre;if($('key'))$('key').value=S.key}
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const f={F2:()=>{if(e.shiftKey){const M=window.__mixer;if(!M)return;M.open();M.full(!document.getElementById('mixer')?.classList.contains('full'))}else $('mixBtn')?.click()},F3:()=>window.__tab?.('studio'),F4:()=>window.__tab?.('song'),F7:()=>window.__tab?.('rec'),F8:()=>$('drumsTop')?.click(),F9:()=>$('bandOn')?.click(),F6:()=>window.__timeline?.toggle()}[e.key];if(f){e.preventDefault();f()}}); /* function keys for the most used switches (F5 stays the browser's reload) */
/* sliders (all volumes and the other knobs): arrow up/down raises and lowers the one you clicked or point at, Enter confirms; a volume change is heard at once */
{let HOV=null;const isR=el=>el?.tagName==='INPUT'&&el.type==='range';
 document.addEventListener('pointerover',e=>{if(isR(e.target))HOV=e.target},true);document.addEventListener('pointerout',e=>{if(e.target===HOV)HOV=null},true);
 const name=el=>{const l=el.closest('label,.ctl'),tx=l?[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim():'',id=el.dataset.bv||el.dataset.id,card=id?(BAND.find(x=>x.id===id)?.n||''):'';
  let t=(el.getAttribute('aria-label')||tx||l?.querySelector('span')?.childNodes[0]?.textContent||el.title||'Setting').trim().replace(/\s+/g,' ');if(card&&!t.includes(card))t=card+' '+t.toLowerCase();return t.slice(0,40)};
 const say=t=>{let el=$('kbToast');if(!el){el=document.createElement('div');el.id='kbToast';el.className='toast';document.body.append(el)}el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1400)};
 document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const f=document.activeElement,el=isR(f)?f:(!window.__typing?.(f)&&isR(HOV)?HOV:null);if(!el)return;
  if(e.key==='Enter'){e.preventDefault();el.blur();HOV=null;say(`${name(el)}: ${el.value} ✓`);return}
  const d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();
  const mn=+el.min||0,mx=el.max===''?100:+el.max,st=+el.step||1,k=Math.max(st,Math.round((mx-mn)/50/st)*st)*(e.shiftKey?5:1),v=Math.min(mx,Math.max(mn,+el.value+d*k));if(v===+el.value)return;
  el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));say(`${name(el)}: ${el.value}`)},true);
 let ht=0;document.addEventListener('input',e=>{const el=e.target;if(!isR(el)||playing||window.__songPlaying?.())return;const ds=el.dataset;
  clearTimeout(ht);ht=setTimeout(()=>{try{initAudio();ac.resume();
   if(ds.bv){if(S.bon[ds.bv]||own(ds.bv)||CAT[ds.bv]?.[S.snd[ds.bv]])audition(ds.bv)}
   else if(ds.v!==undefined){trig(+ds.v,ac.currentTime+.01,1)}
   else if(/^(master|dvol|fvol|soloVol)$/.test(el.id)){trig(0,ac.currentTime+.01,1);trig(1,ac.currentTime+.26,1)}
   else if(el.id==='syKbVol'){const P=JSON.parse(localStorage.getItem('pulse16synth')||'{}');if(P.kbSnd==='osc')return;const h=keyPlay(60,ac.currentTime+.01,.85*(+el.value/100),{snd:P.kbSnd||'lead'});setTimeout(()=>h?.off?.(ac.currentTime),450)}}catch(x){}},220)}); /* let me hear volume changes: the instrument plays a short phrase, a drum track its hit */
}
{let kt=0;const kr=()=>{clearTimeout(kt);kt=setTimeout(()=>SY?.relabel?.(),30)};['change','click'].forEach(t=>document.addEventListener(t,e=>{if(!e.target.closest?.('#syKb'))kr()}))} /* keep the keyboard's key and chord names in step with the song's key, major/minor, chords and genre */
/* ---------- standard Windows shortcuts ---------- */
{const toast=t=>{let el=$('kbToast');if(!el){el=document.createElement('div');el.id='kbToast';el.className='toast';document.body.append(el)}el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),1400)};
 function restore(js){UNDO.busy=true;try{S=JSON.parse(js);if(SWAP.length){SWAP=[];swapKeep()}fixGone();setTimeout(()=>window.__timeline?.render(),0);if(ac)Object.entries(FXS).forEach(([id,X])=>pedApply(X,id));window.__pedDraw?.();S.pat=S.loops[S.cur];render();syncCtl();renderLoops();renderBand();micSync();if(ac){mxApply();BAND.forEach(b=>applyAmp(b.id));applyTape?.()}if($('preset'))$('preset').value=S.preset;if($('key'))$('key').value=S.key;for(const [k,d] of [['gmode','style'],['bmode','style'],['pmode','style'],['vmode','chords'],['lmode','melody']]){const e=PSEL[k];if(e)e.value=S[k]||d}/* Plays shows what plays */RSET?.sync();bandEv=null;UNDO.last=js;UNDO.t=0;localStorage.setItem('pulse16',js)}finally{UNDO.busy=false}}
 const RIGU=new Map(); /* opening a song also swaps the synth machines: what they had before, so Ctrl+Z brings it back */
 const undo=()=>{const cur=JSON.stringify(S);if(!UNDO.past.length)return toast('Nothing to undo');UNDO.future.push(cur);{const js=UNDO.past.pop(),r=RIGU.get(js);if(r)RIGU.set(cur,RIGP.get(true));restore(js);if(r)RIGP.set(r)}toast('Undone')};window.__p16undo=undo;
 const redo=()=>{if(!UNDO.future.length)return toast('Nothing to redo');UNDO.past.push(JSON.stringify(S));{const js=UNDO.future.pop(),r=RIGU.get(js);restore(js);if(r)RIGP.set(r)}toast('Redone')};
 /* Reset per instrument (src/reset.js). stdVol: the level the genre's or style's recipe gives the part (as applyStyleMix), else the app's own default */
 const recipe=()=>{const K=STYLEPACK[S.style];return K?.on&&K.genre===S.genre?K:Object.values(STYLEPACK).find(k=>k.gonly&&k.genre===S.genre)||{}},lvl=(v,k,g)=>Math.round(Math.min(100,k*(((v/k)**1.5)/g)**(1/1.5)));
 RSET=initReset({S:()=>S,save,toast,soloUi,step:()=>{UNDO.t=0},role:RL,has:id=>!!S.fx?.[id]&&BAND.some(b=>b.id===id),tracks:()=>TRACKS,drumSolo:dkSolo,pedOff:id=>{if(PV?.id===id)pedPreview(id,false)},
  resetAmp:id=>{const a=CAT[id]?.[S.snd[id]]?.amp,std=AMPS[a]?a:'Direct';if(SB(id)){S.amp[id]='Direct';S.bsynAmp={...S.bsynAmp,[id]:std}}else S.amp[id]=std}, /* the amp the sound comes with; on Synth: no amp, and the recorded sound underneath gets its own back */
  stdVol:id=>{const K=recipe();if(id==='drums')return K.dvol?lvl(K.dvol,80,KT()):80;return K.vol?.[id]?lvl(K.vol[id],100,sndTrim(id)):DEF.bvol[id]??60},
  stdDrums:()=>{const K=recipe();return TRACKS.map(t=>K.dl?.[t.id]??80)},
  applyPart:id=>{S.lfx={...LFX_DEF,...S.lfx};bandEv=null;if(ac){mxApply();applyAmp(id);if(S.bon[id])bandOut(id)}renderBand()},
  applyDrums:()=>{micSync();if(ac){mxApply();applyTape()}render();syncCtl()},hear:id=>{if(!playing&&!window.__songPlaying?.()&&S.bon[id])audition(id)}});window.__reset=RSET;
 window.__p16.undo=undo;window.__p16.redo=redo; /* the Edit menu (src/menubar.js) */
 /* Save as / Open song (src/saveas.js): the whole state for the song file, and opening one (Ctrl+Z goes back to before) */
 window.__p16.state=()=>{save();const {sn,...o}=JSON.parse(JSON.stringify(S));return {...o,machines:RIGP.get()}}; /* machines = the synth machines' own patterns and settings (src/rig.js), kept outside S so they never mix with the band's undo */
 /* the song's own name lives in the state (S.sn = {n: name, own: 1 when it is a file in the songs folder}), so undo, Open song and New song can never leave one song's name on another song's settings */
 window.__p16.songName=v=>{if(v===undefined)return S.sn||null;if(v)S.sn=v;else delete S.sn;const js=JSON.stringify(S);UNDO.last=js;try{localStorage.setItem('pulse16',js)}catch(e){}return S.sn||null};
 window.__p16.peek=()=>{const {sn,...o}=S;return JSON.stringify([o,RIGP.get()])}; /* the state as text, to see whether anything changed since it was saved */
 /* a new song: everything from the start, except what belongs to you and not to the song (own chords, favourites). Undoable, like opening a song */
 /* what a genre leaves alone and that still plays from the song before (Dary, Dec 22: "den envisas med samma melodi till nya trummor"): written notes, the keyboard loop, song parts with their own chords, a loaded song,
    a loop from a song, Live, and the machines with their own patterns. [{n: name, off()}]; off() stops it. Nothing is deleted except the written notes, and Ctrl+Z brings those back */
 window.__p16.leftovers=()=>{const o=[],on=id=>$(id)?.getAttribute('aria-pressed')==='true',add=(n,off)=>o.push({n,off}),LS=S.song&&S.useArr&&S.arr?.length?[...new Set(S.arr.map(x=>x.loop))]:S.song?[0,1,2,3,4,5,6,7]:[S.cur],
   parts=[...new Set(LS.flatMap(l=>Object.keys(S.roll?.[l]||{}).filter(id=>S.roll[l][id]?.length)))];
  if(S.band&&parts.some(id=>S.bon[id]))add(parts.every(id=>/^harpb?$/.test(id))?'written melody':'written notes',()=>{S.roll={}});
  if(S.kl?.on&&S.kl.ev?.length)add('keyboard loop',()=>KL.toggle());
  if(S.song&&S.useArr&&S.arr?.some(x=>!x.th))add('song parts',()=>{S.song=false;S.useArr=false});
  if(window.__songPlaying?.())add('loaded song',()=>window.__songStop?.());if(window.__songBand?.on())add('chords from the loaded song',()=>{const e=$('songBand');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}))});
  if(S.dloop)add('drum loop',()=>{const e=$('dloop');if(e){e.value='';e.dispatchEvent(new Event('change'))}else S.dloop=null});
  if(S.lfol)add('song loop that the band follows',()=>{S.lfol=null;S.lfsnap=null;MELO.cache={}});
  if(window.__live?.on)add('Live grid',()=>$('lvOn')?.click());
  if(on('sqRun'))add('step sequencer',()=>$('sqRun').click());if(on('stkOn'))add('synth tracks',()=>$('stkOn').click());
  if(on('vdOn')&&$('kit')?.value!==S.kit)add('drum machine as the kit',()=>{const e=$('kit'); /* the kit picker shows the machine while S.kit keeps the real kit */e.value=S.kit;e.dispatchEvent(new Event('change',{bubbles:true}))});else if(on('vdOn'))add('drum machine',()=>$('vdOn').click());
  return o};
 window.__p16.dropLeft=()=>{for(const x of window.__p16.leftovers())try{x.off()}catch(e){console.warn('Old song: '+x.n,e)}bandEv=null;MELO.cache={};refreshAll();save()};
 window.__p16.newState=()=>{const c=x=>JSON.parse(JSON.stringify(x)),n={};for(const [k,v] of Object.entries(DEF))n[k]=v&&typeof v==='object'&&!Array.isArray(v)?{...c(S[k]||{}),...c(v)}:c(v); /* parts and slots added later keep a place in every table */
  for(const k in n.bon)n.bon[k]=false;for(const k of ['fav','myprogs','nsv','pv','v','p2','gv','xr','master','live','dvol','svol','loud','nlen','vvow','lmode','vmode'])if(S[k]!==undefined)n[k]=c(S[k]);
  n.idea={...c(S.idea||{}),sty:{}};if(n.idea.key)n.idea.key.mode='off';for(const k in n.nlen)n.nlen[k]=100;
  Object.assign(n,{loops:Array.from({length:8},EMPTY),pat:EMPTY(),cur:0,arr:[],roll:{},ped:{},sfx:{},soct:{},lfx:{...LFX_DEF},dxt:{},fat:0,dgate:0,dmute:false,kitPin:0,blive:false,lead2:'none',pmode:'style',song:false,band:true});window.__p16.dropLeft();window.__p16.openState(n);KL.clear()};
 window.__p16.openState=st=>{const {machines,...st0}=JSON.parse(JSON.stringify(st)),s=fit(st0);if(!s)throw new Error('no state');if(playing)stop();const cur=JSON.stringify(S);RIGU.set(cur,RIGP.get(true));if(RIGU.size>20)RIGU.delete(RIGU.keys().next().value);UNDO.past.push(cur);UNDO.future=[];
  const n={...DEF,...s};n.loops=Array.from({length:8},(_,i)=>n.loops?.[i]?padPat(n.loops[i]):i===0?n.pat:EMPTY());n.cur=Math.min(7,Math.max(0,n.cur|0));const np=UNDO.past.length;restore(JSON.stringify(n));try{refreshAll?.()}catch(e){}RIGP.set(machines);UNDO.past.length=Math.min(UNDO.past.length,np);UNDO.last=JSON.stringify(S)}; /* one Ctrl+Z goes back past it */
 /* Workflow view (src/workflow.js): put back a step, or a whole state, while playing. undo=false right after another change, so Ctrl+Z goes back past both */
 window.__p16.put=(st,undo=true)=>{const js=JSON.stringify(S);if(undo){UNDO.past.push(js);UNDO.future=[]}restore(JSON.stringify(st));if(S.kit&&DK?.name!==S.kit)loadKit();refreshAll();if(ac)preload();UNDO.last=JSON.stringify(S)};
 window.__p16.mx=(id,k,v)=>mxSet(id,k,v);window.__p16.mxOut=id=>MX[id]?.out;window.__p16.playPan=playPan;window.__p16.key=(m,snd)=>{initAudio();ac.resume();return snd==='osc'?SY.voice(m,ac.currentTime+.01,.8):keyPlay(m,ac.currentTime+.01,.8,{snd})}; /* the last three: tools/mixer-pan-check.cjs */
 /* the settings from before the good start: a swap, so nothing is lost whichever way you go */
 window.__p16.startGenre=START_GENRE;window.__p16.themeProgs=()=>[...new Set([...gProgs(),'Rock I–IV–V',...Object.keys(PROGS)])].filter(k=>PROGS[k]&&isMinor(k)===isMinor(S.prog)); /* chords that suit the genre and the song's major or minor, for a song's B and C parts */

 window.__p16.earlier=()=>{try{return JSON.parse(localStorage.getItem('pulse16before')||'null')?.t||0}catch(e){return 0}};
 window.__p16.swapEarlier=()=>{const b=JSON.parse(localStorage.getItem('pulse16before')||'null');if(!b?.s)return false;const now={t:Date.now(),s:window.__p16.state()};localStorage.setItem('pulse16before',JSON.stringify(now));try{window.__p16.openState(b.s)}catch(e){localStorage.setItem('pulse16before',JSON.stringify(b));throw e}return true};
 window.__p16.arr=on=>{const o={song:S.song,useArr:S.useArr};if(on===true&&S.arr?.length){S.useArr=true;S.song=true}else if(on&&typeof on==='object'){S.song=on.song;S.useArr=on.useArr}return o};
 window.__p16.songBars=()=>S.arr?.length?S.arr.reduce((a,x)=>a+x.bars,0):0;
 let clip=null;
 const HELP=[['Space','Play / stop'],['Ctrl+K','Search: find any setting, panel or tab by name'],['Ctrl+Z','Undo'],['Ctrl+Y or Ctrl+Shift+Z','Redo'],['Ctrl+S','Save the song under its name (what you have on screen is also kept by itself)'],['Ctrl+Shift+S','Save as a new name, with a sound file to listen to'],['Ctrl+C','Copy the current drum loop'],['Ctrl+X','Cut the current drum loop'],['Ctrl+V','Paste into the current loop'],['Delete','Clear the current drum loop'],['Ctrl+D','Duplicate the loop to the next slot'],['Ctrl+O','Open an audio file (Record audio)'],['1 – 8','Pick loop A – H'],['F','Full screen'],['Esc','Stop everything / close'],['Z S X D C V …','Play the keyboard'],['Q / A (hold)','Pitch wheel up / down: the longer you hold, the further it bends'],['Page Up / Page Down','Pitch wheel up / down too'],['F1 or ?','This list'],['F2','Mixer (open / close)'],['Shift+F2','Mixer full screen (on / off)'],['F3','Tab: Band and drums'],['F4','Tab: Song'],['F6','Timeline (open / close)'],['← / → in the Timeline','Move one bar back / forward (Shift: a beat, Ctrl: wind fast)'],['F7','Tab: Record audio'],['F8','Drums on / off'],['F9','Band on / off'],['Arrow up / down','Raise / lower the slider you clicked or point at (Shift: bigger steps), Enter confirms']];
 function help(){let el=$('kbHelp');if(el){el.remove();return}el=document.createElement('div');el.id='kbHelp';el.className='kbhelp';el.innerHTML='<div><b>Keyboard shortcuts</b><table>'+HELP.map(([k,v])=>`<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`).join('')+'</table><button class="btn sm" type="button">Close</button></div>';el.onclick=e=>{if(e.target===el||e.target.tagName==='BUTTON')el.remove()};document.body.append(el)}
 document.addEventListener('keydown',e=>{if(window.__typing?.(e.target)&&!(e.ctrlKey&&/^[sz]$/i.test(e.key)))return;
  const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(c&&k==='z'&&!e.shiftKey){e.preventDefault();undo()}
  else if(c&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();redo()}
  else if(c&&k==='s'&&e.shiftKey){e.preventDefault();window.__saveAs?.open()}
  else if(c&&k==='s'){e.preventDefault();save();if(window.__saveAs?.quick)window.__saveAs.quick();else toast('Saved')}
  else if(c&&(k==='c'||k==='x')&&!getSelection().toString()){clip=S.pat.map(r=>r.slice());if(k==='x'){S.pat=S.pat.map(r=>r.map(()=>0));render();save()}toast(k==='x'?'Loop cut':'Loop copied');e.preventDefault()}
  else if(c&&k==='v'&&clip){e.preventDefault();S.pat=clip.map(r=>r.slice());render();save();toast('Loop pasted into '+'ABCDEFGH'[S.cur])}
  else if(c&&k==='d'){e.preventDefault();$('dup').click();toast('Loop duplicated')}
  else if(c&&k==='o'){e.preventDefault();$('recFile')?.click()}
  else if(!c&&!e.altKey&&e.key==='Delete'){S.pat=S.pat.map(r=>r.map(()=>0));render();save();toast('Loop cleared (Ctrl+Z brings it back)')}
  else if(!c&&!e.altKey&&/^[1-8]$/.test(e.key)){$('loops').querySelector(`[data-l="${+e.key-1}"]`)?.click()}
  else if(e.key==='F1'||(e.key==='?'&&!c)){e.preventDefault();help()}
  else if(e.key==='Escape'){$('kbHelp')?.remove();if(playing)stop();window.__songStop?.()}});
 $('kbHelpBtn')?.addEventListener('click',help)}
/* ---------- piano roll: draw your own lead, bass or piano part, 4 bars per loop ---------- */
{const cv=$('roll'),wrap=$('rollWrap');let part='harp',len=2,low=60,drag=null;
 let COLS=64;const ROWS=25,LOWS={harp:60,bass:28,ep:48};
 const notes=()=>{S.roll=S.roll||{};const L=S.roll[S.cur]=S.roll[S.cur]||{};return L[part]=L[part]||[]};
 const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],KEYW=46;
 function size(){const w=Math.max(wrap.clientWidth,KEYW+COLS*14),h=ROWS*16,W=Math.floor(w*devicePixelRatio),H=Math.floor(h*devicePixelRatio);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;cv.style.width=w+'px';cv.style.height=h+'px'}else cv.getContext('2d').clearRect(0,0,W,H);return {w,h}} /* the canvas is only resized when its size changes (resizing every frame reallocated it on each step) */
 let cw=14,rh=16;
 function draw(ph=-1){COLS=16*rollLen(notes());const {w,h}=size(),x=cv.getContext('2d'),dp=devicePixelRatio;x.setTransform(dp,0,0,dp,0,0);cw=(w-KEYW)/COLS;rh=h/ROWS;
  const sc=SCL(),css=getComputedStyle(document.body),acc=css.getPropertyValue('--acc').trim()||'#b9f06a';
  for(let r=0;r<ROWS;r++){const m=low+ROWS-1-r,pc=((m-S.key)%12+12)%12,inK=sc.includes(pc),blk=[1,3,6,8,10].includes(m%12);
   x.fillStyle=inK?'#1c1d22':'#141417';x.fillRect(KEYW,r*rh,w-KEYW,rh);x.fillStyle=blk?'#2a2b31':'#3a3b42';x.fillRect(0,r*rh,KEYW-2,rh-1);
   x.fillStyle=pc===0?acc:'#9a9aa3';x.font='10px Inter,sans-serif';x.fillText(NN[m%12]+(Math.floor(m/12)-1),4,r*rh+rh*.72)}
  for(let c=0;c<=COLS;c++){x.fillStyle=c%16===0?'#55565e':c%4===0?'#33343a':'#24252a';x.fillRect(KEYW+c*cw,0,1,h)}
  if(ph>=0){x.fillStyle='rgba(255,255,255,.08)';x.fillRect(KEYW+ph*cw,0,cw,h)}
  notes().forEach(n=>{const r=low+ROWS-1-n.m;if(r<0||r>=ROWS){x.fillStyle='rgba(185,240,106,.25)';x.fillRect(KEYW+n.s*cw,r<0?0:h-3,n.d*cw,3);return}
   x.fillStyle=acc;x.globalAlpha=.55+.45*n.v;x.fillRect(KEYW+n.s*cw+1,r*rh+2,Math.max(3,n.d*cw-2),rh-4);x.globalAlpha=1;if(n.b){x.strokeStyle='#111';x.lineWidth=1.5;const x0=KEYW+n.s*cw+3,y0=r*rh+rh-4;x.beginPath();x.moveTo(x0,y0);x.quadraticCurveTo(x0+cw*.9,y0,x0+cw*1.1,r*rh+4);x.stroke();x.fillStyle='#111';x.font='bold 9px Inter,sans-serif';x.fillText(n.b===2?'1':'½',x0+cw*1.2,r*rh+rh*.75)}});
  $('rollInfo').textContent=`Loop ${String.fromCharCode(65+S.cur)} · ${notes().length} notes${notes().length?' (replaces the band\'s part)':' (empty: the band plays its own part)'}`}
 function at(e){const b=cv.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top;return {c:Math.floor((px-KEYW)/cw),m:low+ROWS-1-Math.floor(py/rh),px}}
 cv.addEventListener('pointerdown',e=>{const p=at(e);if(p.px<KEYW||p.c<0||p.c>=COLS)return;e.preventDefault();const N=notes(),hit=N.findIndex(n=>n.m===p.m&&p.c>=n.s&&p.c<n.s+n.d);
  if(hit<0&&e.button===2)return;  if(hit>=0){if(e.altKey||e.shiftKey||e.button===2){const n=N[hit];n.b=((n.b||0)+1)%3;if(!n.b)delete n.b;save();draw();initAudio();ac.resume();playEv(part,E(0,[n.m],Math.min(n.d,4),.6,{bend:n.b||0}),ac.currentTime+.02,stepDur());return}N.splice(hit,1);save();draw();return}
  const n={s:p.c,m:p.m,d:Math.min(len,COLS-p.c),v:.7};if(COLS>64)n.L=COLS/16;N.push(n);drag={n,c0:p.c};cv.setPointerCapture(e.pointerId);
  initAudio();ac.resume();playEv(part,E(0,[n.m],Math.min(n.d,4),.6),ac.currentTime+.02,stepDur());draw()});
 cv.addEventListener('contextmenu',e=>e.preventDefault()); /* right-click on a note bends it, instead of the browser menu */
 cv.addEventListener('pointermove',e=>{if(!drag)return;const p=at(e);drag.n.d=Math.max(1,Math.min(COLS-drag.n.s,p.c-drag.n.s+1));draw()});
 const end=()=>{if(drag){drag=null;save();draw()}};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 $('rollPart').addEventListener('change',e=>{part=e.target.value;low=LOWS[part];draw()});
 $('rollLen').addEventListener('change',e=>{len=+e.target.value});
 $('rollUp').addEventListener('click',()=>{low=Math.min(96,low+12);draw()});$('rollDown').addEventListener('click',()=>{low=Math.max(12,low-12);draw()});
 $('rollClear').addEventListener('click',()=>{notes().length=0;save();draw()});
 $('rollCopy').addEventListener('click',()=>{const N=notes();N.length=0;for(let b=0;b<4;b++)bandBarA(b).ev[part].forEach(e=>e.n.forEach(m=>N.push({s:b*16+e.s,m,d:Math.max(1,Math.round(e.d)),v:e.v})));
  const ms=N.map(n=>n.m);if(ms.length){const mid=(Math.min(...ms)+Math.max(...ms))/2;low=Math.round(mid-12)}save();draw()});
 window.addEventListener('resize',()=>draw());
 let lastPh=-2,vis=true;try{new IntersectionObserver(es=>{vis=es[es.length-1].isIntersecting;if(vis&&!document.querySelector('[data-mod=roll]')?.classList.contains('closed'))draw(lastPh)}).observe(cv)}catch(e){} /* scrolled out of sight: the playhead is not drawn */
 (function tick(){let ph=-1;if(playing&&queue.length&&queue[0].t<=ac.currentTime){const q=queue[0];ph=rollBar(q.bar,COLS/16)*16+q.step}if(ph!==lastPh){lastPh=ph;if(vis&&!document.querySelector('[data-mod=roll]')?.classList.contains('closed'))draw(ph)}requestAnimationFrame(tick)})();
 $('rollRec').addEventListener('click',()=>{REC.on=!REC.on;REC.part=part;$('rollRec').classList.toggle('on',REC.on);$('rollRec').textContent=REC.on?'● Recording':'● Record';if(REC.on&&!playing)start()});
 $('rollQ').addEventListener('change',e=>{REC.q=+e.target.value});REC.draw=()=>draw();
 const syncPart=()=>{REC.part=part};$('rollPart').addEventListener('change',syncPart);
 // MIDI keyboard: notes play the instrument chosen under "Keys play", and are recorded when Record is on
 if(navigator.requestMIDIAccess)navigator.requestMIDIAccess().then(acc=>{const held={};const hook=inp=>inp.onmidimessage=ev=>{const [st,n,vel]=ev.data,cmd=st&0xf0;
   if(cmd===0x90&&vel>0){initAudio();ac.resume();const P=JSON.parse(localStorage.getItem('pulse16synth')||'{}');held[n]?.off(ac.currentTime);if(window.__keysTo?.(n,vel/127)){delete held[n];return}window.__sqRec?.(n);if(P.kbSnd==='osc'&&SY?.voice){held[n]=SY.voice(n,ac.currentTime+.005,vel/127)||{off(){}};return} /* a MIDI keyboard plays the Oscillator too when the keyboard is set to it */held[n]=(window.__kbCap||(f=>f()))(()=>keyPlay(n,ac.currentTime+.005,vel/127,{snd:P.kbSnd==='osc'?'lead':(P.kbSnd||'lead'),chord:P.kbChord,trip:P.kbTrip,tripR:P.kbTripR||'8',poly:P.kbMulti!=='glide'}))}
   else if(cmd===0xE0){window.__kbBend?.((((vel<<7)|n)-8192)/8192)} /* MIDI pitch wheel */
   else if(cmd===0xB0&&n===1){window.__vsModw?.(vel/127)} /* MIDI mod wheel: the keyboard synths' vibrato */
   else if(cmd===0x80||cmd===0x90){held[n]?.off(ac.currentTime+.005);delete held[n]}};
  acc.inputs.forEach(hook);acc.onstatechange=e=>{if(e.port.type==='input'&&e.port.state==='connected')hook(e.port)};$('rollMidi').textContent=acc.inputs.size?'MIDI keyboard connected':'Plug in a MIDI keyboard to play and record'}).catch(()=>{});
 window.__rollDraw=()=>draw();draw()}

/* ---------- song mode: sections (intro, verse, chorus, bridge...) built from loops ---------- */
{const box=$('arr'),SECS=['Intro','Verse','Pre-chorus','Chorus','Bridge','Solo','Drum solo','Breakdown','Outro'],BV=[['1','Original'],['2','Sparse'],['3','Driving'],['4','Groove'],['5','Breakdown']];
 const opt=(list,v)=>list.map(o=>{const [val,lab]=Array.isArray(o)?o:[o,o];return `<option value="${val}"${String(val)===String(v)?' selected':''}>${lab}</option>`}).join('');
 function render(){S.arr=S.arr||[];box.innerHTML=S.arr.map((x,i)=>`<div class="arow" data-i="${i}"><select data-k="name" aria-label="Section">${opt(SECS,x.name)}</select><select data-k="loop" aria-label="Drum loop">${opt('ABCDEFGH'.split('').map((c,j)=>[j,'Loop '+c]),x.loop)}</select><select data-k="bars" aria-label="Bars">${opt([1,2,4,8,12,16].map(b=>[b,b+' bars']),x.bars)}</select><select data-k="bv" aria-label="Band">${opt(BV.map(([v,l])=>[v,'Band: '+l]),x.bv)}</select><select data-k="prog" aria-label="Chords in this section" title="The chords this section plays. Build your own in Ideas → Chord assistant">${opt([['','Chords: as the song'],...(S.myprogs||[]).map(p=>['My chords: '+p.n,'Chords: '+escH(p.n)]),...Object.keys(PROGS).map(k=>[k,'Chords: '+k])],x.prog||'')}</select><button class="btn sm" data-del="${i}" aria-label="Remove section">✕</button></div>`).join('')||'<p class="hint">No sections yet. Add some, or start from a template.</p>';
  const tot=S.arr.reduce((a,x)=>a+x.bars,0);$('arrInfo').textContent=tot?`${S.arr.length} sections · ${tot} bars · about ${Math.round(tot*4*60/S.bpm)} s`:'';$('arrPlay').classList.toggle('on',!!(S.song&&S.useArr));$('arrPlay').textContent=S.song&&S.useArr?'Song mode on':'Play as song'}
 box.addEventListener('change',e=>{const k=e.target.dataset.k,i=+e.target.closest('.arow')?.dataset.i;if(!k)return;S.arr[i][k]=k==='name'||k==='prog'?e.target.value:+e.target.value;if(k==='prog'&&!e.target.value)delete S.arr[i].prog;bandEv=null;save();render()});
 box.addEventListener('click',e=>{const d=e.target.dataset.del;if(d==null)return;S.arr.splice(+d,1);save();render()});
 $('arrAdd').addEventListener('click',()=>{const last=S.arr?.[S.arr.length-1];(S.arr=S.arr||[]).push({name:'Verse',loop:last?last.loop:S.cur,bars:4,bv:'2'});save();render()});
 $('arrTpl').addEventListener('change',e=>{const T={vc:[['Intro',0,4,'5'],['Verse',0,8,'2'],['Chorus',1,8,'3'],['Verse',0,8,'2'],['Chorus',1,8,'3'],['Bridge',2,4,'4'],['Chorus',1,8,'3'],['Outro',0,4,'5']],
   blues:[['Intro',0,4,'2'],['Verse',0,12,'1'],['Verse',0,12,'1'],['Solo',1,12,'3'],['Verse',0,12,'1'],['Outro',0,4,'5']],
   punk:[['Intro',0,4,'3'],['Verse',0,8,'3'],['Chorus',1,8,'3'],['Verse',0,8,'3'],['Chorus',1,8,'3'],['Breakdown',2,4,'5'],['Chorus',1,8,'3']]}[e.target.value];
  if(T){S.arr=T.map(([name,loop,bars,bv])=>({name,loop,bars,bv}));save();render()}e.target.value=''});
 $('arrPlay').addEventListener('click',()=>{if(!S.arr?.length)return;const on=!(S.song&&S.useArr);S.useArr=on;S.song=on;songPos=0;bandEv=null;save();render();renderLoops();if(on&&!playing)start()});
 window.__arrRender=render;render()}

/* ---------- export: WAV (recorded from the master output while the song plays) and MIDI ---------- */
{const msg=t=>{$('expMsg').textContent=t};
 const songBars=()=>S.arr?.length?S.arr.reduce((a,x)=>a+x.bars,0):Math.max(8,rollLen(S.roll?.[S.cur]?.harp)); /* a 12 or 16 bar melody is exported whole */
 const dl=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};
 function wav(buf){const ch=buf.numberOfChannels,n=buf.length,sr=buf.sampleRate,o=new DataView(new ArrayBuffer(44+n*ch*2));let p=0;const w=s=>{for(const c of s)o.setUint8(p++,c.charCodeAt(0))},u32=v=>{o.setUint32(p,v,true);p+=4},u16=v=>{o.setUint16(p,v,true);p+=2};
  w('RIFF');u32(36+n*ch*2);w('WAVE');w('fmt ');u32(16);u16(1);u16(ch);u32(sr);u32(sr*ch*2);u16(ch*2);u16(16);w('data');u32(n*ch*2);const d=[...Array(ch)].map((_,i)=>buf.getChannelData(i));
  for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const v=Math.max(-1,Math.min(1,d[c][i]));o.setInt16(p,v<0?v*32768:v*32767,true);p+=2}return new Blob([o],{type:'audio/wav'})}
 let rec=null;
 $('expWav').addEventListener('click',async()=>{if(rec){rec.stop();return}initAudio();await ac.resume();if(playing)stop();
  const bars=window.__songBand?.on?.()&&window.__songBand.chords().length||songBars(),secs=bars*BL()*stepDur()+2.5, /* the band on an imported song's chords: all of the song's bars, not 8 */dest=ac.createMediaStreamDestination();MASTER.connect(dest);
  const mr=new MediaRecorder(dest.stream,MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:320000}:{});const ch=[];mr.ondataavailable=e=>ch.push(e.data);rec=mr;
  if(S.arr?.length){S.useArr=true;S.song=true}songPos=0;$('expWav').textContent='■ Stop and save';
  mr.onstop=async()=>{rec=null;try{MASTER.disconnect(dest)}catch(e){}if(playing)stop();$('expWav').textContent='Export WAV';msg('Making the WAV file…');
   try{const b=await new Blob(ch).arrayBuffer(),buf=await ac.decodeAudioData(b);dl(wav(buf),`pulse16-${S.preset.replace(/\W+/g,'-').toLowerCase()}.wav`);msg(`Saved: ${Math.round(buf.duration)} s WAV`)}
   catch(e){dl(new Blob(ch,{type:mr.mimeType}),'pulse16.webm');msg('Saved as WebM (this browser could not convert to WAV)')}};
  mr.start(500);start();msg(`Recording ${bars} bars (${Math.round(secs)} s)… it plays while it records`);setTimeout(()=>{if(rec===mr)mr.stop()},secs*1000)});
 $('expMidi').addEventListener('click',()=>{const midi=new Midi();midi.header.setTempo(S.bpm);const RX=window.__p16midi,sec=60/S.bpm/4,bars=RX?.bars||songBars(),seq=S.arr?.length&&!RX?SEQ():null;bandEv=null;MELO.cache={}; /* the Remix desk asks for its own length and name (__p16midi) */
  const DR={kick:36,snare:38,clap:39,ch:42,oh:46,lt:45,ht:50,cb:56,rim:37,sh:70,ride:51,crash:49,conga:63};
  const dt=midi.addTrack();dt.name='Drums';dt.channel=9;const tr={};BAND.forEach((b,i)=>{tr[b.id]=midi.addTrack();tr[b.id].name=b.n;tr[b.id].channel=i<9?i:i+1});
  for(let bar=0;bar<bars;bar++){const li=seq?seq[bar].loop:S.cur,pat=partPat(bar,LP(li)||S.pat),t0=bar*16*sec,DVM=partDr(bar)==='off'?'off':thCellAt('drums',bar)?.a;
   pat.forEach((row,i)=>{const id=TRACKS[i].id;if(!DR[id]||S.mute[i]||dmx(id).m)return;row.forEach((v,st)=>{const di=v&&drumVary(DVM,id,st/4,v===2?1:.62);if(di&&DR[di])dt.addNote({midi:DR[di],time:t0+st*sec,duration:sec,velocity:v===2?1:.65})})});
   if(S.band){const BB=bandBar(bar),ev=BB.ev,SPB=BB.sp;BAND.forEach(b=>{if(!S.bon[b.id]||spotRests(SPB,b.id))return;const rn=spotSolo(SPB,b.id)?null:S.roll?.[li]?.[b.id];const list=rn&&rn.length?thRoll(b.id,rn,bar,ev)||rn.filter(n=>Math.floor(n.s/16)===rollBar(bar,rollLen(rn))).map(n=>E(n.s%16,thRollFit([n.m],bar,n.s%16),n.d,n.v)):ev[b.id];
    list.forEach(e=>e.n.forEach(m=>tr[b.id].addNote({midi:Math.max(0,Math.min(127,m+(RL(b.id)==='harp'?12*(+S.loct||0):0))),time:t0+e.s*sec,duration:Math.max(.05,e.d*sec),velocity:Math.min(1,e.v)})))})}}
  dl(new Blob([midi.toArray()],{type:'audio/midi'}),RX?.name?RX.name.replace(/[–—]/g,'-')+'.mid':`pulse16-${S.preset.replace(/\W+/g,'-').toLowerCase()}.mid`);msg(`Saved MIDI: ${bars} bars, drums and ${BAND.filter(b=>S.bon[b.id]).length} band parts`)});
}

/* All instruments (src/soundlist.js, Dary Dec 25): a click plays any sound of the app. It has channels of its own (pv, and pvh for leads, which get the lead's body EQ) that go straight
   to the output, players of its own, and drum buses of its own. So it is heard whatever is muted, soloed or turned down, and nothing in S is changed: S.snd, S.amp and S.fx carry the
   sound only inside with() while a note is being started. One sound is loaded at a time: the last one is let go when you click the next. The synths there are a hand pick, like the Sound picker. */
const HEAR=(()=>{
 const LV0={bass:.62,gtr:.62,ep:.62,harp:.62,vox:.62,syn:.62,kit:.6};let BUSP=null,cur=null,seq=0;
 const bus=()=>{if(!BUSP){BUSP=ac.createGain();BUSP.gain.value=0;BUSP.connect(out)}return BUSP};
 const with_=(role,snd,f)=>{const id=role==='harp'?'pvh':'pv',k=[S.snd,S.amp,S.fx,S.oamp,BSMP[id],applyAmp._in],mine=mineOk(snd)?MINE[snd.slice(6)]:null;PVR=role;CAT[id]=CAT[role];
  S.snd={...k[0],[id]:snd||''};S.amp={...k[1],[id]:CAT[role]?.[snd]?.amp||'Direct'};S.fx={...k[2],[id]:{drive:50,tone:50,rev:14}};S.oamp={...(k[3]||{}),[id]:'clean'};if(mine)BSMP[id]=mine;applyAmp._in=1;
  try{return f(id)}finally{[S.snd,S.amp,S.fx,S.oamp]=k;if(k[4])BSMP[id]=k[4];else delete BSMP[id];applyAmp._in=k[5]}};
 const channel=id=>{if(AC[id])return;if(!bandBus)buildBand();buildSlot({id,x:1});const n=AC[id],m=MX[id],g=bGain[id]; /* past the mixer: no strip, no mute, no solo */
  m.in.disconnect();m.mu.disconnect();m.out.disconnect();delete MX[id];mxApply();n.post.disconnect();n.co.disconnect();g.disconnect();n.post.connect(g);n.co.connect(g);n.co.connect(n.cs);g.connect(n.send);g.connect(bus())};
 /* a sound's own player: how to load it, when it is ready, and one note */
 function player(role,snd){const c=CAT[role][snd],D={},st={ctx:()=>ac,status:()=>{}};
  const own=(id,fx,mk)=>D[fx||'']||=fx?mk(id,fx):bandOut(id);
  if(c.jb){const J=initJBass({...st,own:jbKey(c.jb),dest:fx=>own('pv',fx||(c.jb===1?'':'studio'),bassOut),...(c.jb===1?{}:jbSet(c.jb===2?'rockbass':c.jb)),label:snd});return {load:()=>J.load(),ready:()=>J.ready(),note:(id,t,m,d,v)=>J.play(t,m,d,v,c.bfx)}}
  if(c.gl&&RJK(c.gl))return {load:()=>RJ.load(),ready:()=>RJ.ready(),note:(id,t,m,d,v)=>RJ.play(id,t,m,d,v,0,RJK(c.gl))};
  if(c.gl){const G=initGlide({...st,dest:(eq,id)=>own(id,eq,pickupOut)});return {load:()=>G.load(c.gl),ready:()=>G.ready(c.gl),note:(id,t,m,d,v)=>G.play(c.gl,id,t,m,d,v,c.eq)}}
  if(c.bb){const B=initBigBand({ctx:()=>ac,dest:()=>bandOut('pv')});return {load:()=>B.load(c.bb),ready:()=>B.ready(c.bb),chord:(id,t,ns,d,v)=>{B.play(E(0,ns,1,v),t,d,c.bb,bandOut(id))}}}
  if(c.timp)return {load:()=>{TPI.load();if(c.timp===2)TPI.loadRolls()},ready:()=>TPI.ready(),note:(id,t,m,d,v)=>c.timp===2&&d>.7?TPI.roll(t,m,d,v*.5,v*.9,bandOut(id)):TPI.hit(t,m,v,bandOut(id),{dur:d})};
  if(c.sfz){const P=SFZ;return {load:()=>P.load(c.sfz,SFZL(c)),ready:()=>P.ready(c.sfz)&&P.has(c.sfz),failed:()=>P.failed(c.sfz),note:(id,t,m,d,v)=>P.play(c.sfz,t,SFZF(c,m),d,Math.min(1,.25+v*.75),{dest:bandOut(id),gain:1.6})}} /* the band's own SFZ player: samples heard here are not loaded a second time (each listen used to keep a full copy) */
  if(role==='harp'&&isWindLead(c,snd)){const L=pipeWrap(initLead({...st,dest:()=>bandOut('pvh')}));return {load:()=>L.load(snd,c,VSCO),ready:()=>L.ready(snd),note:(id,t,m,d,v)=>L.play(snd,c,VSCO,t,m-12*(c.oct||0),d,v,{voice:0})}}
  return {load:()=>getInst(role==='harp'?'pvh':'pv'),ready:()=>{const x=getInst(role==='harp'?'pvh':'pv');return !!x&&x!=='loading'},note:(id,t,m,d,v)=>{const x=getInst(id);if(!x||x==='loading')return null;const f=x.start({note:m-12*(c.oct||0),velocity:Math.round(40+v*80),time:t,duration:c.ring?Math.max(d,2.5):d});return {off:t2=>{typeof f==='function'?f(t2):f?.stop?.(t2)}}}}}
 /* a kit on drum buses of its own: the app's bus variables point there only while the kit is built or a drum is hit */
 function kit(name){const o={bus:ac.createGain(),v:[null,null,null,null,null,null,[]]},k={name,pv:1,gone:false,ready:false,map:{},buf:{}};o.bus.gain.value=LV0.kit*10**((KITLVL[name]||0)/20);o.bus.connect(bus());
  const own=f=>{const b=[drumBus,TB,HB,CB,TTB,CLAP,chokeSrc,KDAMP,DK,DR];[TB,HB,CB,TTB,CLAP,chokeSrc,KDAMP]=o.v;drumBus=o.bus;DK=k;DR=1;try{return f()}finally{o.v=[TB,HB,CB,TTB,CLAP,chokeSrc,KDAMP];[drumBus,TB,HB,CB,TTB,CLAP,chokeSrc,KDAMP,DK,DR]=b}};
  own(()=>buildKit(k,KITLIST[name]));const need=['kick','snare','lt','ht',...(k.tattoo?[]:['ch','crash'])];
  return {tattoo:!!k.tattoo,ready:()=>k.done||(k.layers?need.every(id=>k.map[id]):k.ready),free(){k.gone=true;try{k.inst?.disconnect?.()}catch(e){}setTimeout(()=>o.bus.disconnect(),300)},
   hit:(id,t,v)=>own(()=>{if(k.only&&!k.only.has(id)||!k.map[id])return;k.out=dOutBase0(id);if(k.layers?.[id]&&studioHit(id,t,v,1,k))return;
    if(k.buf[id]){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=k.buf[id];g.gain.value=v;chain(s,g,k.out);s.start(t);return}
    if(k.inst&&!k.layers)k.inst.start({note:k.map[id],velocity:Math.max(1,Math.min(127,Math.round(v*110))),time:t,stopId:id})})}}
 const fade=(v,at)=>{const g=bus().gain,t=ac.currentTime;g.cancelScheduledValues(t);if(v){g.setValueAtTime(0,Math.max(t,at));g.linearRampToValueAtTime(v,Math.max(t,at)+.008)}else{g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.03)}};
 let QT=0; /* when the old sound has died away */
 function quiet(){seq++;if(!ac||!cur)return;const t=ac.currentTime,c=cur;cur=null;fade(0);QT=t+.22;c.hs.forEach(h=>{try{h?.off?.(t+.03)}catch(e){}});c.free?.()}
 const wait=async(p,live)=>{const t0=Date.now();while(!p.ready()){if(!live()||p.failed?.()||Date.now()-t0>60000)return false;await new Promise(z=>setTimeout(z,120))}return live()};
 async function open(x,live){initAudio();ac.resume();const me=seq,ok=()=>live()&&me===seq,on=()=>fade(10**((SLLV[x.k==='kit'?'kit:'+x.n:x.k==='syn'?x.v:x.role+':'+x.n]??(x.k==='syn'&&!/bass/i.test(x.cat)?7:0))/20),QT); /* every sound about equally loud here: measured, tools/soundlist-levels.cjs */
  if(x.k==='volca'){const s=$('vdTry');if(!s)return null;s.value=x.n;s.dispatchEvent(new Event('change',{bubbles:true}));cur={hs:[],free(){s.value='';s.dispatchEvent(new Event('change',{bubbles:true}))}};return {len:32*60/(S.bpm||120)/4}} /* its own Listen, in its own panel */
  if(x.k==='kit'){const k=kit(x.n);cur={hs:[],free:k.free};if(!await wait(k,ok))return null;on();let sh=null;return {tattoo:k.tattoo,play:([,id,v],t)=>{if(sh==null)sh=Math.max(0,QT-t);k.hit(id,t+sh,v)}}}
  if(x.k==='mine'){const b=MINE[x.n];if(!b)return null;const hs=[];cur={hs};with_('ep','Mine: '+x.n,id=>{channel(id);applyAmp(id)});bGain.pv.gain.value=LV0.ep;on();const at=Math.max(QT,ac.currentTime+.05);
   if(x.one){const s=ac.createBufferSource(),g=ac.createGain(),len=Math.min(8,b.duration);s.buffer=b;g.gain.value=smpG(b)*1.2;g.gain.setValueAtTime(g.gain.value,at+len-.05);g.gain.linearRampToValueAtTime(0,at+len);chain(s,g,bGain.pv);s.start(at);s.stop(at+len+.01);hs.push({off:t=>s.stop(t)});return {len:len+.2}}
   let sh=null;return {play:([,ns,d,v],t)=>{if(sh==null)sh=Math.max(0,QT-t);t+=sh;with_('ep','Mine: '+x.n,id=>ns.forEach(m=>playSmp(id,t,m,d,v*(ns.length>2?.75:1),bandOut(id))))}}}
  if(x.k==='syn'){if(!BSY)return null;const role=/bass/i.test(x.cat)?'bass':'ep',hs=[];cur={hs};with_(role,'',id=>{channel(id);applyAmp(id)});bGain.pv.gain.value=LV0.syn;await with_(role,'',()=>BSY.hear(x.v,null));if(!ok())return null;on();
   let sh=null;return {play:([,ns,d,v],t)=>{if(sh==null)sh=Math.max(0,QT-t);t+=sh;hs.push(with_(role,'',()=>BSY.hear(x.v,ns,t,d,v)))}}}
  const {role,n}=x;if(!CAT[role]?.[n])return null;const hs=[];let ask=0;cur={hs};
  const P=with_(role,n,id=>{channel(id);applyAmp(id);bGain[id].gain.value=LV0[role]*10**((SNDLVL[role]?.[n]||0)/20);const p=player(role,n);askSnd(id,n);p.load();return p});
  if(!await wait({ready:()=>with_(role,n,id=>{if(++ask%80===0)askSnd(id,n);return P.ready()}),failed:P.failed},ok))return null;on();
  /* the listen phrase starts after the previous sound has faded (QT), and the WHOLE phrase moves with its first note: clamping only the early
     notes to QT squeezed the first two notes together (Dary 27 Dec, the real-legato lead in All instruments: "onödigt tajt", "samma fel") */
  let sh=null;return {play:([,ns,d,v],t)=>with_(role,n,id=>{if(sh==null)sh=Math.max(0,QT-t);t+=sh;if(P.chord){P.chord(id,t,ns,d,v);return}ns.forEach((m,i)=>hs.push(P.note(id,t+i*(role==='gtr'&&ns.length>2?.018:0),m,d,v*(ns.length>2?.75:1))))})}}
 return {open,quiet,close(){quiet();const b=BUSP;if(b)setTimeout(()=>{if(!cur&&BUSP===b){b.disconnect();BUSP._off=1}},600)},now:()=>ac?ac.currentTime:0,playing:()=>playing||!!window.__songPlaying?.(),wake(){if(BUSP?._off){BUSP.connect(out);BUSP._off=0}},tap:()=>BUSP,
  uses:x=>({now:usesIn(S,window.__songFile?.get?.(),x),...usedBy(x)}),usesIn,
  /* removing: only the row that was clicked. A downloaded instrument can stand under several parts (a Les Paul as rhythm and as lead guitar): the other rows stay */
  keys:x=>[keyOf(x)],twins:x=>x.k==='rec'&&CAT[x.role][x.n]?.local?['gtr','bass','ep','harp','vox'].filter(r=>r!==x.role&&CAT[r][x.n]&&!CAT[r][x.n].from&&!goneRec(r,x.n)):[],
  removed:()=>[...goneKeys().map(key=>{const [k,a,...r]=key.split('|'),n=r.join('|');return k==='rec'?CAT[a]?.[n]&&{key,k,role:a,n,file:!!CAT[a][n].local}:k==='kit'?KITLIST[a]&&{key,k,n:a}:k==='volca'?{key,k,n:a}:k==='syn'?{key,k,v:key.slice(4),n:window.__synName?.(key.slice(4))||key.split(':').slice(2).join(':')}:null}).filter(Boolean),...Object.keys(MINEGONE).map(n=>({key:'mine|'+n,k:'mine',n}))],
  unGone,mineBack,minePurge,
  alt:x=>x.k==='kit'?kitIn(x.n):x.k==='rec'?standIn(x.role,x.n):null,
  list:()=>({rec:['gtr','bass','ep','harp','vox'].flatMap(r=>Object.keys(CAT[r]).filter(n=>!CAT[r][n].from&&!goneRec(r,n)).map(n=>[r,n])),kits:KITLIST_KEYS.filter(n=>KITLIST[n]&&!goneKit(n)),volca:[...($('vdTry')?.options||[])].map(o=>o.value).filter(v=>v&&!isGone('volca|'+v)),syn:(BSY?.options()||[]).filter(([v])=>!isGone('syn|'+v)),
   mine:Object.entries(MINE).map(([n,b])=>({n,loop:!!b._loop,one:b._kind!=='inst'||!!b._loop}))})}})();
window.__p16rl=RL;window.__p16home=(id,n)=>CAT[id]?.[n]?.from||id; /* src/names.js: which part an extra instrument plays, and which part a sound belongs to when others can play it too */
fixGone();syncGone(); /* instruments removed for good on this computer: also when the browser's data was cleared */
document.addEventListener('p16names',()=>{fixGone();window.__songFile?.gone?.();SY?.relist?.();sstatus();window.__mixer?.rebuild?.()}); /* a new name in All instruments: the few places that write it outside a picker */
window.__p16hear={...HEAR,open:(x,l)=>{HEAR.wake();return HEAR.open(x,l)}};
}

if(import.meta.env.PROD&&'serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{}); // installable on a phone's home screen; samples cached after first load
// Close Pulse 16 (Dary, Dec 19): same as the "Stoppa Pulse 16" shortcut. Only shown when the app runs on this computer.
{const q=document.getElementById('quitApp');
 if(q&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)){q.hidden=false;
  q.addEventListener('click',async()=>{
   if(!confirm('Stäng Pulse 16?\n\nAppen och dess hjälpprogram stängs, precis som med genvägen Stoppa Pulse 16. Starta igen med Pulse 16 på skrivbordet.'))return;
   let ok=false;try{const r=await fetch('/p16-quit',{method:'POST',headers:{'x-pulse16':'1'}});ok=r.ok}catch{}
   if(!ok){alert('Pulse 16 kunde inte stängas härifrån. Använd genvägen Stoppa Pulse 16 på skrivbordet.');return}
   document.body.style.opacity='.4';setTimeout(()=>{try{window.close()}catch{}},800);
  })}}
try{initSaveAs()}catch(e){console.warn('Save as',e)} /* Save as… / Open song… (src/saveas.js) */
try{initSetlist()}catch(e){console.warn('Song list',e)} /* Song list: songs for a gig, each with its settings, saved to one file (src/setlist.js) */
try{initNotes(window.__p16ideasApi)}catch(e){console.warn('Sheet music',e)} /* the lead melody as sheet music (src/notes.js) */
try{initTuner({playing:()=>!!window.__p16?.playing?.()})}catch(e){console.warn('Tuner',e)} /* Tuner: guitar tuner in a small window (src/tuner.js) */
try{initSoundList(window.__p16hear)}catch(e){console.warn('All instruments',e)} /* Tools > All instruments: listen to every sound */

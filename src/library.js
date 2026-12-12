// Ready-made songs with a full arrangement per genre.
// Melodies are public domain (traditional carols, classical works from before 1900, traditional jazz)
// or composed for Pulse 16. Notes are "Name+octave:beats", R = rest. Chords: one entry per bar,
// two chords in a bar are separated by a space. Slash chords set the bass note.
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const noteM=s=>{const m=s.match(/^([A-G])(#|b)?(-?\d)$/);if(!m)throw new Error('bad note '+s);return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
const QUAL={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],m6:[0,3,7,9],'6':[0,4,7,9],'9':[0,4,7,10,14],dim:[0,3,6],sus4:[0,5,7],add9:[0,4,7,14],m9:[0,3,7,10,14],m7b5:[0,3,6,10]};
function chord(tok){const [c,slash]=tok.split('/'),m=c.match(/^([A-G])(#|b)?(.*)$/);const r=(PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12;
 const ints=QUAL[m[3]];if(!ints)throw new Error('bad chord '+tok);let bass=r;if(slash){const b=slash.match(/^([A-G])(#|b)?$/);bass=(PC[b[1]]+(b[2]==='#'?1:b[2]==='b'?-1:0)+12)%12}
 return {r,ints,bass,minor:ints[1]===3}}
const near=(pc,lo)=>lo+(((pc-lo)%12)+12)%12;
const voiceAt=(c,lo,n=4)=>{const pcs=c.ints.slice(0,n).map(i=>(c.r+i)%12);return pcs.map(pc=>near(pc,lo)).sort((a,b)=>a-b)};

export const SONGS=[
 // ---------- Christmas ----------
 {name:'Jingle Bells',genre:'Christmas',bpm:120,meter:4,rep:2,
  mel:'B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2 | B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | D5:1 D5:1 C5:1 A4:1 | G4:4',
  ch:'G|G|G|G|C|G|D|D7|G|G|G|G|C|G|D7|G',
  snd:{harp:'Glockenspiel',ep:'Grand piano',bass:'Upright',gtr:'Recorded hollow-body'},bass:'rootfifth',comp:[['ep','offbeat'],['gtr','strum']],drums:'sleigh'},
 {name:'Silent Night',genre:'Christmas',bpm:66,meter:3,rep:1,
  mel:'G4:1.5 A4:.5 G4:1 | E4:3 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | F5:1.5 D5:.5 B4:1 | C5:3 | E5:3 | C5:1.5 G4:.5 E4:1 | G4:1.5 F4:.5 D4:1 | C4:3 | R:3',
  ch:'C|C|C|C|G|G|C|C|F|F|C|C|F|F|C|C|G|G7|C|C|C|G7|C|C',
  snd:{harp:'Flute',ep:'Concert harp',bass:'Upright'},bass:'waltz1',comp:[['ep','arp']],drums:'none'},
 {name:'We Wish You a Merry Christmas',genre:'Christmas',bpm:150,meter:3,rep:3,
  mel:'R:2 D4:1 | G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 | E4:1 C4:1 E4:1 | A4:1 A4:.5 B4:.5 A4:.5 G4:.5 | F#4:1 D4:1 F#4:1 | B4:1 B4:.5 C5:.5 B4:.5 A4:.5 | G4:1 E4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2 R:1',
  ch:'G|G|C|A7|D|B7|Em|C D|G',
  snd:{harp:'Trumpet',ep:'Grand piano',bass:'Upright'},bass:'waltz',comp:[['ep','waltz']],drums:'waltz'},
 {name:'Carol of the Bells',genre:'Christmas',bpm:160,meter:3,rep:2,
  mel:'Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | D5:1 C5:.5 D5:.5 Bb4:1 | D5:1 C5:.5 D5:.5 Bb4:1 | D5:1 C5:.5 D5:.5 Bb4:1 | D5:1 C5:.5 D5:.5 Bb4:1 | G5:1 G5:.5 G5:.5 F5:.5 Eb5:.5 | D5:1 D5:.5 D5:.5 C5:.5 Bb4:.5 | C5:1 C5:.5 C5:.5 D5:.5 C5:.5 | G4:1 G4:1 G4:1 | D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5 | C5:.5 D5:.5 C5:1 Bb4:1 | D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5 | C5:.5 D5:.5 C5:1 Bb4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | Bb4:1 A4:.5 Bb4:.5 G4:1 | G4:3',
  ch:'Gm|D/F#|Gm/F|C/E|Gm|D/F#|Gm/F|C/E|Gm|D/F#|Gm/F|C/E|Eb|Bb|Cm|Gm|D|Gm|D|Gm|Gm|D/F#|Gm/F|Gm',
  orch:{mel:['Violins (section)','Violins (section)'],dbl:[null,'Flute'],inner:'Violas (section)',horn:[null,'French horn'],timp:[0,1],style:'waltz'}},
 // ---------- Blues ----------
 {name:'Midnight Minor Blues',genre:'Blues',bpm:66,meter:4,rep:2,
  mel:'A4:1 C5:.67 D5:.33 Eb5:.67 D5:.33 C5:1 | A4:3 R:1 | A4:1 C5:.67 D5:.33 E5:2 | R:2 G5:.67 E5:.33 D5:1 | D5:1 F5:.67 G5:.33 Ab5:.67 G5:.33 F5:1 | D5:3 R:1 | C5:1 A4:.67 G4:.33 A4:2 | R:4 | B4:1 D5:.67 E5:.33 G#5:2 | F5:1 E5:.67 D5:.33 C5:1 A4:1 | A4:2 R:1 E5:.67 D5:.33 | C5:1 B4:1 G#4:2',
  ch:'Am7|Am7|Am7|Am7|Dm7|Dm7|Am7|Am7|E7|Dm7|Am7|E7',
  snd:{harp:'Harmonica',gtr:'Recorded hollow-body',ep:'Upright piano',bass:'Blues bass (warm, fingers)'},bass:'walkslow',comp:[['gtr','two4'],['ep','held']],drums:'slowblues'},
 {name:'Shuffle in E',genre:'Blues',bpm:104,meter:4,rep:2,
  mel:'G4:.67 G#4:.33 B4:1 E5:1 D5:.67 B4:.33 | C#5:1 A4:1 G4:1 E4:1 | G4:.67 G#4:.33 B4:1 D5:.67 B4:.33 E5:1 | E5:3 R:1 | A4:.67 C5:.33 C#5:1 E5:1 G5:.67 E5:.33 | F#5:1 E5:1 C#5:2 | G4:.67 G#4:.33 B4:1 E5:1 D5:.67 B4:.33 | E4:3 R:1 | F#5:1 D#5:1 B4:1 A4:1 | G5:1 E5:1 C#5:1 A4:1 | B4:1 G#4:1 E4:2 | F#4:1 A4:1 B4:2',
  ch:'E7|A7|E7|E7|A7|A7|E7|E7|B7|A7|E7|B7',
  snd:{harp:'Humbucker lead guitar (LP-style)',gtr:'Recorded solid-body crunch',ep:'Upright piano',bass:'Jazz bass'},bass:'boogie',comp:[['gtr','boogie'],['ep','two4']],drums:'shuffle'},
 // ---------- Jazz ----------
 {name:'When the Saints Go Marching In',genre:'Jazz',bpm:116,meter:4,rep:2,
  mel:'R:1 F4:1 A4:1 Bb4:1 | C5:4 | R:1 F4:1 A4:1 Bb4:1 | C5:4 | R:1 F4:1 A4:1 Bb4:1 | C5:2 A4:2 | F4:2 A4:2 | G4:4 | R:1 A4:1 A4:1 G4:1 | F4:3 F4:1 | A4:2 C5:1 C5:1 | Bb4:4 | R:1 A4:1 Bb4:1 C5:1 | A4:2 F4:2 | G4:4 | F4:4',
  ch:'F|F|F|F|F|F|F|C7|C7|F|F7|Bb|F|F D7|G7 C7|F',
  snd:{harp:'Trumpet',ep:'Upright piano',bass:'Upright',gtr:'Recorded hollow-body'},bass:'twobeat',comp:[['ep','stride'],['gtr','four']],drums:'dixie'},
 {name:'Blue Cellar',genre:'Jazz',bpm:140,meter:4,rep:2,swing:1,
  mel:'A4:.5 D5:.5 F5:1 E5:.5 D5:.5 A4:1 | D5:3 R:1 | Bb4:.5 D5:.5 G5:1 F5:.5 D5:.5 Bb4:1 | D5:3 R:1 | A4:.5 D5:.5 F5:1 A5:1 G5:.5 F5:.5 | E5:1 C#5:1 A4:2 | F5:1 E5:.5 D5:.5 A4:1 F4:1 | D4:3 R:1 | G4:.5 Bb4:.5 D5:1 G5:1 F5:.5 D5:.5 | E5:1 D5:1 Bb4:2 | A4:.5 D5:.5 F5:1 A5:1 F5:1 | D5:3 R:1 | E5:1 G#4:1 B4:1 D5:1 | C#5:1 E5:1 G5:1 A5:.5 G5:.5 | F5:1 D5:1 A4:2 | D5:4',
  ch:'Dm6|Dm6|Gm6|Gm6|Dm6|A7|Dm6|Dm6|Gm6|Gm6|Dm6|Dm6|E7|A7|Dm6|Dm6',
  snd:{harp:'Tenor sax',ep:'Grand piano',bass:'Upright',gtr:'Recorded hollow-body'},bass:'walk',comp:[['ep','charleston'],['gtr','four']],drums:'swing'},
 // ---------- Classical ----------
 {name:'Ode to Joy (Beethoven)',genre:'Classical',bpm:104,meter:4,rep:2,
  mel:'F#4:1 F#4:1 G4:1 A4:1 | A4:1 G4:1 F#4:1 E4:1 | D4:1 D4:1 E4:1 F#4:1 | F#4:1.5 E4:.5 E4:2 | F#4:1 F#4:1 G4:1 A4:1 | A4:1 G4:1 F#4:1 E4:1 | D4:1 D4:1 E4:1 F#4:1 | E4:1.5 D4:.5 D4:2 | E4:1 E4:1 F#4:1 D4:1 | E4:1 F#4:.5 G4:.5 F#4:1 D4:1 | E4:1 F#4:.5 G4:.5 F#4:1 E4:1 | D4:1 E4:1 A3:2 | F#4:1 F#4:1 G4:1 A4:1 | A4:1 G4:1 F#4:1 E4:1 | D4:1 D4:1 E4:1 F#4:1 | E4:1.5 D4:.5 D4:2',
  ch:'D|A7 D|D|D A|D|A7 D|D|A D|A D|A D|A D|D A|D|A7 D|D|A D',oct:12,
  orch:{mel:['Violins (section)','Violins (section)'],dbl:[null,'Flute'],inner:'Violas (section)',horn:[null,'French horn'],timp:[0,1],style:'held'}},
 {name:'Greensleeves',genre:'Classical',bpm:84,meter:3,rep:1,
  mel:'R:2 A4:1 | C5:2 D5:1 | E5:1.5 F5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1 | C5:2 A4:1 | A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 | E4:2 A4:1 | C5:2 D5:1 | E5:1.5 F5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 | G#4:1.5 F#4:.5 G#4:1 | A4:3 | A4:3 | G5:3 | G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1 | C5:2 A4:1 | A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 | E4:3 | G5:3 | G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:1 | G#4:1.5 F#4:.5 G#4:1 | A4:3 | A4:3',
  ch:'Am|Am|C|G|Em|Am|Am|E|E|Am|C|G|Em|Am|E|Am|Am|C|C|G|Em|Am|Am|E|E|C|C|G|Em|Am|E|Am|Am',
  orch:{mel:['Flute'],inner:'Violas (section)',horn:[null],timp:[0],style:'waltz'}},
 {name:'Canon in D (Pachelbel)',genre:'Classical',bpm:64,meter:4,rep:1,
  mel:'F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2 | F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2 | D5:2 C#5:2 | B4:2 A4:2 | G4:2 F#4:2 | G4:2 E4:2 | D5:2 C#5:2 | B4:2 A4:2 | G4:2 F#4:2 | G4:2 E4:2 | D5:1 F#5:1 A5:1 G5:1 | F#5:1 D5:1 F#5:1 E5:1 | D5:1 B4:1 D5:1 A4:1 | G4:1 B4:1 A4:1 G4:1 | D5:1 F#5:1 A5:1 G5:1 | F#5:1 D5:1 F#5:1 E5:1 | D5:1 B4:1 D5:1 A4:1 | G4:1 B4:1 A4:1 G4:1 | D5:4',
  ch:'D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A|D',
  orch:{mel:['Violin'],inner:'Violas (section)',horn:[null],timp:[0],style:'held'}},
 {name:'In the Hall of the Mountain King (Grieg)',genre:'Classical',bpm:108,meter:4,rep:6,accel:1.08,
  mel:'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:1 | F4:.5 C#4:.5 F4:1 E4:.5 C4:.5 E4:1 | B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:.5 B4:.5 | A4:.5 F#4:.5 D4:.5 F#4:.5 A4:2',
  ch:'Bm|C#7 C|Bm|D',
  orch:{mel:['Cellos (section)','Clarinet','Violas (section)','Violins (section)','Violins (section)','Violins (section)'],dbl:[null,null,null,null,'Flute','Trumpet'],melOct:[0,0,0,12,12,12],inner:'Violins (section)',horn:[null,null,'French horn','French horn','Trombone','Trombone'],timp:[0,0,1,1,1,1],style:'stacc'}},
 // ---------- Ambient ----------
 {name:'Cold Shore',genre:'Ambient',bpm:70,meter:4,rep:2,
  mel:'B4:4 | G4:2 E4:2 | D5:4 | F#4:4 | B4:2 A4:2 | G4:4 | B4:2 D5:2 | A4:4 | E5:4 | C5:2 B4:2 | G4:4 | F#4:2 A4:2 | B4:4 | E4:2 G4:2 | D5:4 | R:4',
  ch:'Em|Cmaj7|G|D|Em|Cmaj7|G|D|Em|Cmaj7|G|D|Em|Cmaj7|G|D',
  snd:{harp:'Mellotron flute',ep:'Mellotron strings',bass:'Blues bass (warm, fingers)',gtr:'Recorded hollow-body'},bass:'long',comp:[['ep','held'],['gtr','slowarp']],drums:'none'},
 {name:'Northern Lights',genre:'Ambient',bpm:76,meter:4,rep:2,
  mel:'E5:2 A4:2 | C5:3 R:1 | G5:2 E5:2 | D5:4 | E5:1 G5:1 A5:2 | F5:2 C5:2 | E5:3 G4:1 | B4:4 | A4:2 C5:2 | E5:3 R:1 | D5:2 C5:2 | G4:4 | C5:1 D5:1 E5:2 | F5:2 A5:2 | G5:2 B4:2 | A4:4',
  ch:'Am|F|C|G|Am|F|C|G|Am|F|C|G|Am|F|C/G|Am',
  snd:{harp:'Vibraphone',ep:'Concert harp',bass:'Upright'},bass:'long',comp:[['ep','arp']],drums:'soft'},
 // ---------- Pipe band: traditional tunes in the Highland pipe scale (low G to high A), a semitone up (oct:1) so the melody sits at a modern pipe chanter's pitch, played by the recorded Highland bagpipe (with drones and G gracenotes).
 //            Drums = pipe band full corps (snares with rolls, tenors, bass drum); no band, so the pipes are the band. Mute the melody in the song mixer to play it yourself ----------
 {name:'Scotland the Brave',genre:'Pipe band',bpm:112,meter:4,rep:2,oct:1,
  mel:'A4:1 A4:0.75 B4:0.25 C#5:0.5 A4:0.5 C#5:0.5 E5:0.5 | A5:1 A5:0.75 G5:0.25 A5:0.5 E5:0.5 C#5:0.5 A4:0.5 | D5:1 F#5:0.75 D5:0.25 C#5:0.5 E5:0.5 C#5:0.5 A4:0.5 | B4:1 E5:0.75 F#5:0.25 E5:0.5 D5:0.5 C#5:0.5 B4:0.5 | A4:1 A4:0.75 B4:0.25 C#5:0.5 A4:0.5 C#5:0.5 E5:0.5 | A5:1 A5:0.75 G5:0.25 A5:0.5 E5:0.5 C#5:0.5 A4:0.5 | D5:1 F#5:0.75 D5:0.25 C#5:0.5 E5:0.5 C#5:0.5 A4:0.5 | B4:1 A4:0.75 B4:0.25 A4:2 | G5:1 G5:0.75 A5:0.25 G5:0.5 G5:0.5 E5:1 | A5:1 A5:0.75 G5:0.25 A5:0.5 E5:0.5 C#5:0.5 E5:0.5 | A5:1 A5:0.5 A5:0.5 G5:1 A5:0.5 G5:0.5 | F#5:0.5 A5:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C#5:0.5 B4:0.5 | A4:1 A4:0.75 B4:0.25 C#5:0.5 A4:0.5 C#5:0.5 E5:0.5 | A5:1 A5:0.75 G5:0.25 A5:0.5 E5:0.5 C#5:0.5 A4:0.5 | D5:1 F#5:0.75 D5:0.25 C#5:0.5 E5:0.5 A5:0.5 A5:0.5 | G5:1 E5:0.5 F#5:0.25 G5:0.25 A5:2',
  ch:'A|A|D|E|A|A|D|E A|A|A|A|D E|A|A|D|E A',
  snd:{harp:'Highland bagpipe'},bass:'none',drums:'pipe',pipe:'march'},
 {name:'Amazing Grace',genre:'Pipe band',bpm:66,meter:3,rep:1,oct:1,
  mel:'R:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 F#5:0.5 E5:0.5 | D5:2 B4:1 | A4:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 E5:0.5 F#5:0.5 | A5:3 | A5:2 F#5:0.5 A5:0.5 | A5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 F#5:0.5 E5:0.5 | D5:2 B4:1 | A4:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 E5:1 | D5:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 F#5:0.5 E5:0.5 | D5:2 B4:1 | A4:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 E5:0.5 F#5:0.5 | A5:3 | A5:2 F#5:0.5 A5:0.5 | A5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 F#5:0.5 E5:0.5 | D5:2 B4:1 | A4:2 A4:0.5 D5:0.5 | D5:2 F#5:0.5 E5:0.25 D5:0.25 | F#5:2 E5:1 | D5:3',
  ch:'D|D|D|G|D|D|D|A|A|D|D|G|D|D|A|D|D|D|G|D|D|D|A|A|D|D|G|D|D|A|D',
  snd:{harp:'Highland bagpipe'},bass:'none',drums:'pipe',pipe:'air3'},
 {name:'Loch Lomond',genre:'Pipe band',bpm:76,meter:4,rep:3,oct:1,
  mel:'R:3 E5:1 | A4:1 A4:0.5 B4:0.5 C#5:1 B4:0.5 A4:0.5 | B4:1 B4:0.5 A4:0.5 F#5:1 E5:0.5 F#5:0.5 | A4:1 A4:0.5 A4:0.5 A4:1 C#5:0.5 E5:0.5 | F#5:2 E5:1 E5:1 | F#5:0.25 F#5:0.75 F#5:0.5 E5:0.5 C#5:1.5 E5:0.5 | D5:0.5 C#5:0.5 B4:0.5 A4:0.5 F#5:1 E5:0.5 F#5:0.5 | A4:0.25 A4:0.75 C#5:0.25 E5:0.75 F#5:1 E5:0.5 C#5:0.5 | B4:2 A4:2',
  ch:'A|A|D E|A|D A|D A|D|A D|E A',
  snd:{harp:'Highland bagpipe'},bass:'none',drums:'pipe',pipe:'air4'}
];

// ---------- the arranger: turns a song into timed parts for the player ----------
function parseMel(str){const bars=str.split('|').map(b=>b.trim().split(/\s+/).filter(Boolean).map(tk=>{const [n,d]=tk.split(':');return {n,d:+d}}));return bars}
export function checkSong(s){const bars=parseMel(s.mel),ch=s.ch.split('|');const bad=[];bars.forEach((b,i)=>{const sum=b.reduce((a,x)=>a+x.d,0);if(Math.abs(sum-s.meter)>.02)bad.push(`bar ${i+1}: ${sum}`)});if(bars.length!==ch.length)bad.push(`melody ${bars.length} bars, chords ${ch.length}`);return bad}

function buildOrch(s){ /* a symphony orchestra: melody, violas on the inner voices, cellos and double basses on the bass, horns and timpani when it grows */
 const M=s.meter,O=s.orch,bars=parseMel(s.mel),chs=s.ch.split('|').map(b=>b.trim().split(/\s+/).map(chord)),beat0=60/s.bpm,P={};
 const add=(name,inst,t,d,m,v,vk=0)=>{(P[name]||(P[name]={name,slot:inst==='timp'?'timp':'orch',inst,notes:[]})).notes.push({t,d,m,v,vk})};
 let t=0;const R=s.rep||1;
 for(let r=0;r<R;r++){const sc=s.accel?1/Math.pow(s.accel,r):1,grow=R>1?r/(R-1):0;
  const mi=O.mel[r%O.mel.length],db=O.dbl?.[r%O.dbl.length],hn=O.horn?.[r%O.horn.length],tp=O.timp?.[r%O.timp.length],mo=O.melOct?.[r%O.melOct.length]||0;
  for(let i=0;i<bars.length;i++){const tb=t,at=x=>tb+x*beat0*sc,dd=d=>d*beat0*sc,last=r===R-1&&i===bars.length-1,pa=[.88,.96,1.04,.92][i%4]*(i>=bars.length-2&&r===R-1?1.06:1),dyn=Math.min(.95,(.66+.14*grow)*pa); /* gentle phrase arcs, a little fuller the second time */ /* crescendo and diminuendo over every 4-bar phrase, louder each time round */
   let x=0;bars[i].forEach(n=>{if(n.n!=='R'){const m=noteM(n.n)+(s.oct||0)+mo,v=Math.min(1,dyn+(x===0?.04:0));add('Melody',mi,at(x),dd(n.d*(O.style==='stacc'?.45:.98)),m,v);if(db)add('Doubling',db,at(x),dd(n.d),m+(db==='Flute'?12:0),v*.8)}x+=n.d});
   const cs=chs[i],seg=M/cs.length;
   cs.forEach((c,ci)=>{const c0=ci*seg,root=c.bass,cel=near(root,40),cb=near(root,28)<30?near(root,28)+12:near(root,28),inner=voiceAt(c,55,3).slice(1);
    if(O.style==='stacc'){for(let k=0;k<seg;k++){add('Cellos','Cellos (section)',at(c0+k),dd(.4),k%2?cel+7:cel,dyn);add('Basses','Contrabass (arco)',at(c0+k),dd(.4),cb,dyn*.9);add('Violas','Violas (section)',at(c0+k+.5),dd(.3),inner[k%inner.length]-12+12,dyn*.7)}}
    else{const L=O.style==='waltz'?seg:Math.min(seg,2);
     for(let k=0;k<seg;k+=L){add('Cellos','Cellos (section)',at(c0+k),dd(L*1.02),k%4===2?cel+7:cel,dyn*.85);inner.forEach((m,j)=>add('Violas','Violas (section)',at(c0+k),dd(L*1.02),m,dyn*.65,j))}
     add('Basses','Contrabass (arco)',at(c0),dd(seg*1.02),cb,dyn*.8);
     if(O.style==='waltz'){/* plucked-like lift on beats 2 and 3 */}}
    if(hn){const hv=voiceAt(c,50,3);[hv[1],hv[2]].forEach((m,j)=>add('Horns',hn,at(c0),dd(seg*1.02),m,dyn*.45,j))}
    if(tp){add('Timpani','timp',at(c0),.1,near(root,41),dyn*.8);if(seg>=4)add('Timpani','timp',at(c0+2),.1,near((root+7)%12,41),dyn*.65)}
   });
   if(last){const c=chs[i][chs[i].length-1],e=at(M);if(tp)for(let k=0;k<12;k++)add('Timpani','timp',at(M-1+k/12),.1,near(c.bass,41),.35+k*.035);
    add('Basses','Contrabass (arco)',e,dd(4),near(c.bass,28)<30?near(c.bass,28)+12:near(c.bass,28),.85);add('Cellos','Cellos (section)',e,dd(4),near(c.bass,40),.85);voiceAt(c,55,3).forEach((m,j)=>add('Violas','Violas (section)',e,dd(4),m,.75,j));add('Melody',mi,e,dd(4),near(c.r,60)+12,.85);if(tp)add('Timpani','timp',e,.1,near(c.bass,41),1)}
   t+=M*beat0*sc}}
 const parts=Object.values(P).map(p=>({...p,notes:p.notes.sort((a,b)=>a.t-b.t)}));return {name:s.name,bpm:s.bpm,parts,snd:{}};
}
export function buildSong(s){if(s.orch)return buildOrch(s);
 const M=s.meter,bars=parseMel(s.mel),chs=s.ch.split('|').map(b=>b.trim().split(/\s+/).map(chord));
 const parts={mel:[],bass:[],drums:[]};const comp={};(s.comp||[]).forEach(([slot])=>comp[slot]=[]);
 let t=0;const beat0=60/s.bpm;const swing=s.swing?(x=>{const f=x-Math.floor(x);return Math.abs(f-.5)<.01?Math.floor(x)+.667:x}):(x=>x);
 const N=(arr,b,d,m,v)=>arr.push({b,d,m,v});
 for(let r=0;r<(s.rep||1);r++){const sc=s.accel?1/Math.pow(s.accel,r):1;
  for(let i=0;i<bars.length;i++){const B=r*bars.length+i,tb=t;
   const at=x=>tb+swing(x)*beat0*sc;const dd=d=>d*beat0*sc;
   // melody
   let x=0;bars[i].forEach(n=>{if(n.n!=='R')N(parts.mel,at(x),dd(n.d*.95),noteM(n.n)+(s.oct||0),(x===0?.8:x%1===0?.72:.62));x+=n.d});
   // chords of this bar
   const cs=chs[i],seg=M/cs.length;
   cs.forEach((c,ci)=>{const c0=ci*seg,root=near(c.bass,s.bass==='long'||s.bass==='halves'?36:31),r5=root+7;
    const bp=s.bass;
    if(bp==='rootfifth'){N(parts.bass,at(c0),dd(seg/2*.9),root,.85);N(parts.bass,at(c0+seg/2),dd(seg/2*.9),seg>=4?r5:root,.75)}
    else if(bp==='waltz'){N(parts.bass,at(c0),dd(.9),root,.85)}
    else if(bp==='waltz1'){N(parts.bass,at(c0),dd(seg*.95),root,.7)}
    else if(bp==='long'){N(parts.bass,at(c0),dd(seg*.98),root,.7)}
    else if(bp==='halves'){for(let k=0;k<seg;k+=2)N(parts.bass,at(c0+k),dd(Math.min(2,seg-k)*.92),k%4===2?r5-12:root,.75)}
    else if(bp==='twobeat'){for(let k=0;k<seg;k+=2)N(parts.bass,at(c0+k),dd(1.6),k%4===0?root:r5-12,.85)}
    else if(bp==='stacc'){for(let k=0;k<seg;k++)N(parts.bass,at(c0+k),dd(.35),k%2?r5-12:root,.8)}
    else if(bp==='boogie'){const iv=c.minor?[0,3,5,7,10,7,5,3]:[0,4,7,9,10,9,7,4];for(let k=0;k<seg*2;k++)N(parts.bass,at(c0+k*.5+(k%2?.17:0)),dd(.42),root+iv[k%8],k%2?.7:.9)}
    else if(bp==='walk'||bp==='walkslow'){const nx=chs[(i+1)%chs.length][0],tgt=near(nx.bass,31),tones=[0,c.ints[1],7,c.ints[1]===3?10:9];
     for(let k=0;k<seg;k++){let m=k===0?root:k===seg-1?(tgt>root?tgt-1:tgt+1):root+tones[k%4];if(bp==='walkslow'&&k===seg-1&&B%2)m=root+7;N(parts.bass,at(c0+k),dd(.9),m,k===0?.88:.74)}}
    // comping
    for(const [slot,mode] of s.comp||[]){const P=comp[slot],v3=voiceAt(c,slot==='gtr'?52:55,3),v4=voiceAt(c,slot==='gtr'?52:55,4),hi=voiceAt(c,60,3);
     if(mode==='pad')N(P,at(c0),dd(seg),voiceAt(c,52,3),.4);
     else if(mode==='held')N(P,at(c0),dd(seg*.98),v4,.38);
     else if(mode==='offbeat'){for(let k=0;k<seg;k++)N(P,at(c0+k+.5),dd(.35),hi,.42)}
     else if(mode==='strum'){for(let k=0;k<seg;k++)N(P,at(c0+k),dd(.9),v4,k%2?.35:.45)}
     else if(mode==='four'){for(let k=0;k<seg;k++)N(P,at(c0+k),dd(.5),v3,.32)}
     else if(mode==='two4'){for(let k=1;k<seg;k+=2)N(P,at(c0+k),dd(.6),voiceAt({...c,ints:[c.ints[1],c.ints[3]??10,14],r:c.r},56,3),.4)}
     else if(mode==='stride'){for(let k=0;k<seg;k++)N(P,at(c0+k),dd(.45),k%2?hi:[near(c.bass,43)],k%2?.45:.5)}
     else if(mode==='charleston'){N(P,at(c0),dd(.6),v4,.45);if(seg>=4)N(P,at(c0+1.5),dd(.45),v4,.38)}
     else if(mode==='waltz'){for(let k=1;k<seg;k++)N(P,at(c0+k),dd(.6),hi,.4)}
     else if(mode==='pulse3'){for(let k=0;k<seg;k++)N(P,at(c0+k),dd(.8),v3,k?.3:.42)}
     else if(mode==='stabs'){for(let k=0;k<seg;k+=1)N(P,at(c0+k),dd(.25),v3,k%2?.3:.45)}
     else if(mode==='boogie'){const g=near(c.r,40);for(let k=0;k<seg*2;k++)N(P,at(c0+k*.5+(k%2?.17:0)),dd(.3),[g,g+(k%4<2?7:9)],k%2?.45:.6)}
     else if(mode==='arp'||mode==='slowarp'){const step=mode==='slowarp'?1:.5,a=voiceAt(c,48,3),seq=[a[0],a[1],a[2],a[0]+12,a[2],a[1]];for(let k=0;k*step<seg;k++)N(P,at(c0+k*step),dd(step*1.8),seq[k%seq.length],k%3?.33:.42)}}
   });
   // drums (General MIDI notes)
   const D=s.drums,dr=(x,m,v)=>N(parts.drums,at(x),.1,m,v),last=i===bars.length-1,sect=i%8===7;
   if(D==='sleigh'){for(let k=0;k<M;k++){dr(k,k%2?38:36,.7);dr(k+.5,54,.5);dr(k,54,.6)}if(i%8===0)dr(0,49,.6)}
   else if(D==='waltz'){dr(0,36,.65);for(let k=1;k<M;k++)dr(k,42,.4);dr(0,42,.45)}
   else if(D==='timpani'){if(r>0||s.name.startsWith('Carol')&&i>=8){dr(0,41,.85);if(M===4)dr(2,41,.7);if(sect||last)for(let k=M-1;k<M;k+=.25)dr(k,k<M-.5?45:41,.6)}if(last&&r===(s.rep||1)-1)dr(M-1,49,.9)}
   else if(D==='slowblues'){for(let k=0;k<M;k++){dr(k,42,.45);dr(k+.67,42,.3);if(k%2)dr(k,38,.75);else dr(k,36,.8)}if(i%12===11)[M-1,M-.67,M-.33].forEach((x,j)=>dr(x,j<2?45:38,.6))}
   else if(D==='shuffle'){for(let k=0;k<M;k++){dr(k,42,.5);dr(k+.67,42,.35);dr(k,k%2?38:36,.8)}if(i%12===11)dr(M-.33,38,.7)}
   else if(D==='dixie'){for(let k=0;k<M;k++){dr(k,k%2?38:36,k%2?.7:.75);dr(k,51,.4);dr(k+.67,51,.25)}if(sect)[M-1,M-.67,M-.33].forEach(x=>dr(x,38,.6))}
   else if(D==='swing'){for(let k=0;k<M;k++){dr(k,51,k%2?.5:.42);if(k%2){dr(k,44,.4);dr(k+.67,51,.32)}dr(k,36,.22)}if(Math.random()<.3)dr(2.67,38,.35);if(sect)dr(M-.33,38,.55)}
   else if(D==='soft'){dr(0,36,.4);dr(2,37,.3);for(let k=0;k<M;k++)dr(k+.5,42,.2)}
   else if(D==='pipe'){ /* pipe band full corps, the same beats as the Pipe band grooves: snare (x = a soft roll of two 32nds), bass drum, tenors high and low; the very last bar ends on one accent */
    const PB={march:{38:'X.xxX.x.X.xxXxX.',36:'X...x...X...x...',41:'X.......X.......',47:'....x.......x...'},air3:{38:'X.......xxxx',36:'X...x...x...',41:'X...........',47:'........x...'},air4:{38:'X.......X...xxxx',36:'X...x...X...x...',41:'X.......X.......',47:'....x.......x...'}}[s.pipe||'march'];
    if(last&&r===(s.rep||1)-1){[38,36,41].forEach(m=>dr(0,m,.9))}
    else for(const [m,pat] of Object.entries(PB))[...pat].forEach((c,k)=>{if(c==='.')return;const x=k/4;if(+m===38&&c==='x'){dr(x,38,.42);dr(x+.125,38,.38)}else dr(x,+m,c==='X'?(+m===38?.9:.8):(+m===38?.5:.55))})}
   t+=M*beat0*sc}}
 const toNotes=a=>a.flatMap(n=>(Array.isArray(n.m)?n.m:[n.m]).map((m,j)=>({t:n.b,d:n.d,m,v:n.v*(j?.92:1)}))).sort((x,y)=>x.t-y.t);
 const SL={gtr:'Guitar',ep:'Keys',choir:'Choir',oohs:'Voices',bass:'Bass'};
 const out=[{name:'Melody',slot:s.mslot||'harp',notes:toNotes(parts.mel)},{name:'Bass',slot:'bass',notes:toNotes(parts.bass)}];
 for(const [slot,arr] of Object.entries(comp))out.push({name:SL[slot]||slot,slot,notes:toNotes(arr),noHarm:true});
 if(parts.drums.length)out.push({name:'Drums',slot:'drums',drum:true,notes:toNotes(parts.drums)});
 return {name:s.name,bpm:s.bpm,parts:out.filter(p=>p.notes.length),snd:s.snd};
}

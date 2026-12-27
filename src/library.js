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
  snd:{harp:'Harmonica',gtr:'Recorded hollow-body',ep:'Upright piano',bass:'Finger bass (round, soft touch)'},bass:'walkslow',comp:[['gtr','two4'],['ep','held']],drums:'slowblues'},
 {name:'Shuffle in E',genre:'Blues',bpm:104,meter:4,rep:2,
  mel:'G4:.67 G#4:.33 B4:1 E5:1 D5:.67 B4:.33 | C#5:1 A4:1 G4:1 E4:1 | G4:.67 G#4:.33 B4:1 D5:.67 B4:.33 E5:1 | E5:3 R:1 | A4:.67 C5:.33 C#5:1 E5:1 G5:.67 E5:.33 | F#5:1 E5:1 C#5:2 | G4:.67 G#4:.33 B4:1 E5:1 D5:.67 B4:.33 | E4:3 R:1 | F#5:1 D#5:1 B4:1 A4:1 | G5:1 E5:1 C#5:1 A4:1 | B4:1 G#4:1 E4:2 | F#4:1 A4:1 B4:2',
  ch:'E7|A7|E7|E7|A7|A7|E7|E7|B7|A7|E7|B7',
  snd:{harp:'Humbucker lead guitar (LP-style)',gtr:'Recorded solid-body crunch',ep:'Upright piano',bass:'Finger bass (round, soft touch)'},bass:'boogie',comp:[['gtr','boogie'],['ep','two4']],drums:'shuffle'},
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
  snd:{harp:'Mellotron flute',ep:'Mellotron strings',bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body'},bass:'long',comp:[['ep','held'],['gtr','slowarp']],drums:'none'},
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
  snd:{harp:'Highland bagpipe'},bass:'none',drums:'pipe',pipe:'air4'},
 // ---------- Christmas (more) ----------
 {name:'Deck the Halls',genre:'Christmas',bpm:126,meter:4,rep:2,
  mel:'C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 F4:2 | C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 F4:2 | G4:1.5 A4:.5 Bb4:1 G4:1 | A4:1.5 Bb4:.5 C5:1 G4:1 | A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 | E5:1 D5:1 C5:2 | C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 | A4:1 G4:1 F4:2',
  ch:'F|F|C7 F|C7 F|F|F|C7 F|C7 F|C|F C|F|G C|F|F|Bb F|C7 F',
  snd:{harp:'Glockenspiel',ep:'Grand piano',bass:'Upright',gtr:'Acoustic steel'},bass:'rootfifth',comp:[['ep','offbeat'],['gtr','strum']],drums:'sleigh'},
 {name:'O Come, All Ye Faithful',genre:'Christmas',bpm:92,meter:4,rep:1,
  mel:'R:3 G4:1 | G4:2 D4:1 G4:1 | A4:2 D4:2 | B4:1 A4:1 B4:1 C5:1 | B4:2 A4:1 G4:1 | G4:2 F#4:1 E4:1 | F#4:1 G4:1 A4:1 B4:1 | F#4:2 E4:1.5 D4:.5 | D4:4 | D5:2 C5:1 B4:1 | C5:2 B4:2 | A4:1 B4:1 G4:1 A4:1 | F#4:1.5 E4:.5 D4:1 G4:1 | G4:1 F#4:1 G4:1 A4:1 | G4:2 D4:1 B4:1 | B4:1 A4:1 B4:1 C5:1 | B4:2 A4:1 B4:1 | C5:1 B4:1 A4:1 G4:1 | F#4:2 G4:1 C5:1 | B4:2 A4:1.5 G4:.5 | G4:4',
  ch:'G|G|D|G|G D|Em|D|D A7|D|G|C G|D G|D|G|G|G|G D|Am|D C|G D|G',
  snd:{harp:'Trumpet',ep:'Church organ (loud)',bass:'Upright'},bass:'long',comp:[['ep','held']],drums:'none'},
 // ---------- Children's songs (traditional) ----------
 {name:'Twinkle, Twinkle, Little Star',genre:"Children's songs",bpm:96,meter:4,rep:1,
  mel:'C5:1 C5:1 G5:1 G5:1 | A5:1 A5:1 G5:2 | F5:1 F5:1 E5:1 E5:1 | D5:1 D5:1 C5:2 | G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2 | G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2 | C5:1 C5:1 G5:1 G5:1 | A5:1 A5:1 G5:2 | F5:1 F5:1 E5:1 E5:1 | D5:1 D5:1 C5:2',
  ch:'C|F C|F C|G C|C F|C G|C F|C G|C|F C|F C|G C',oct:-12,
  snd:{harp:'Glockenspiel',ep:'Grand piano',bass:'Upright'},bass:'halves',comp:[['ep','arp']],drums:'soft'},
 {name:'Frère Jacques',genre:"Children's songs",bpm:104,meter:4,rep:2,
  mel:'F4:1 G4:1 A4:1 F4:1 | F4:1 G4:1 A4:1 F4:1 | A4:1 Bb4:1 C5:2 | A4:1 Bb4:1 C5:2 | C5:.5 D5:.5 C5:.5 Bb4:.5 A4:1 F4:1 | C5:.5 D5:.5 C5:.5 Bb4:.5 A4:1 F4:1 | F4:1 C4:1 F4:2 | F4:1 C4:1 F4:2',
  ch:'F|F|F|F|F|F|F C|F C F',
  snd:{harp:'Recorder',ep:'Marimba',bass:'Upright'},bass:'rootfifth',comp:[['ep','four']],drums:'soft'},
 {name:'Old MacDonald Had a Farm',genre:"Children's songs",bpm:120,meter:4,rep:2,
  mel:'G4:1 G4:1 G4:1 D4:1 | E4:1 E4:1 D4:2 | B4:1 B4:1 A4:1 A4:1 | G4:3 D4:1 | G4:1 G4:1 G4:1 D4:1 | E4:1 E4:1 D4:2 | B4:1 B4:1 A4:1 A4:1 | G4:4',
  ch:'G|C G|G D|G|G|C G|G D|G',
  snd:{harp:'Clarinet',gtr:'Acoustic steel',ep:'Upright piano',bass:'Upright'},bass:'rootfifth',comp:[['gtr','strum'],['ep','offbeat']],drums:'country'},
 {name:'Mary Had a Little Lamb',genre:"Children's songs",bpm:108,meter:4,rep:2,oct:12,
  mel:'E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 D4:2 | E4:1 G4:1 G4:2 | E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:1 E4:1 | D4:1 D4:1 E4:1 D4:1 | C4:4',
  ch:'C|C|G|C|C|C|G|C',
  snd:{harp:'Vibraphone',ep:'Upright piano',bass:'Upright'},bass:'rootfifth',comp:[['ep','offbeat']],drums:'soft'},
 // ---------- Folk (traditional and 1800s) ----------
 {name:'Oh! Susanna (Foster)',genre:'Folk',bpm:116,meter:4,rep:2,oct:12,
  mel:'R:3 C4:.5 D4:.5 | E4:1 G4:1 G4:1.5 A4:.5 | G4:1 E4:1 C4:1.5 D4:.5 | E4:1 E4:1 D4:1 C4:1 | D4:3 C4:.5 D4:.5 | E4:1 G4:1 G4:1.5 A4:.5 | G4:1 E4:1 C4:1.5 D4:.5 | E4:1 E4:1 D4:1 D4:1 | C4:4 | F4:2 F4:2 | A4:1 A4:2 A4:1 | G4:1 G4:1 E4:1 C4:1 | D4:3 C4:.5 D4:.5 | E4:1 G4:1 G4:1.5 A4:.5 | G4:1 E4:1 C4:1.5 D4:.5 | E4:1 E4:1 D4:1 D4:1 | C4:4',
  ch:'C|C|C|C|G|C|C|C G|C|F|F|C|G|C|C|C G7|C',
  snd:{harp:'Harmonica',gtr:'Acoustic steel',ep:'Upright piano',bass:'Upright'},bass:'rootfifth',comp:[['gtr','strum'],['ep','offbeat']],drums:'country'},
 {name:'Scarborough Fair',genre:'Folk',bpm:100,meter:3,rep:2,
  mel:'D4:2 D4:1 | A4:2 A4:1 | E4:1.5 F4:.5 E4:1 | D4:3 | R:1 A4:1 C5:1 | D5:2 C5:1 | A4:1 B4:1 G4:1 | A4:3 | R:2 D5:1 | D5:2 D5:1 | C5:2 A4:1 | A4:1 G4:1 F4:1 | E4:1 C4:2 | D4:2 A4:1 | G4:2 F4:1 | E4:1.5 D4:.5 C4:1 | D4:3',
  ch:'Dm|Dm|C|Dm|F|Dm|G|Dm|Dm|Dm|F|C|C|Dm|C|Am|Dm',
  snd:{harp:'Recorder',gtr:'Nylon',bass:'Upright'},bass:'waltz1',comp:[['gtr','arp']],drums:'none'},
 // ---------- Celtic & shanties (traditional) ----------
 {name:'Drunken Sailor',genre:'Celtic & shanties',bpm:116,meter:4,rep:2,
  mel:'A4:1 A4:.5 A4:.5 A4:1 A4:.5 A4:.5 | A4:1 D4:1 F4:1 A4:1 | G4:1 G4:.5 G4:.5 G4:1 G4:.5 G4:.5 | G4:1 C4:1 E4:1 G4:1 | A4:1 A4:.5 A4:.5 A4:1 A4:.5 A4:.5 | A4:1 B4:1 C5:1 D5:1 | C5:1 A4:1 G4:1 E4:1 | D4:2 D4:2 | A4:2 A4:1.5 A4:.5 | A4:1 D4:1 F4:1 A4:1 | G4:2 G4:1.5 G4:.5 | G4:1 C4:1 E4:1 G4:1 | A4:2 A4:1.5 A4:.5 | A4:1 B4:1 C5:1 D5:1 | C5:1 A4:1 G4:1 E4:1 | D4:2 D4:2',
  ch:'Dm|Dm|C|C|Dm|Dm|C|Dm|Dm|Dm|C|C|Dm|Dm|C|Dm',
  snd:{harp:'Violin',gtr:'Acoustic steel',bass:'Upright'},bass:'rootfifth',comp:[['gtr','strum']],drums:'folk'},
 {name:'Auld Lang Syne',genre:'Celtic & shanties',bpm:76,meter:4,rep:1,
  mel:'R:3 C4:1 | F4:1.5 F4:.5 F4:1 A4:1 | G4:1.5 F4:.5 G4:1 A4:.5 G4:.5 | F4:1.5 F4:.5 A4:1 C5:1 | D5:3 D5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 A4:.5 G4:.5 | F4:1.5 D4:.5 D4:1 C4:1 | F4:3 D5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 D5:1 | C5:1.5 A4:.5 A4:1 C5:1 | D5:3 F5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 A4:.5 G4:.5 | F4:1.5 D4:.5 D4:1 C4:1 | F4:4',
  ch:'F|F|C7|F|Bb|F|C7|Bb C7|F|F|C7|F|Bb|F|C7|Bb C7|F',
  snd:{harp:'Flute',ep:'Concert harp',bass:'Upright'},bass:'halves',comp:[['ep','arp']],drums:'none'},
 // ---------- Jazz (more) ----------
 {name:'The Entertainer (Joplin)',genre:'Jazz',bpm:160,meter:4,rep:2,mslot:'ep',
  mel:'R:3 D4:.5 D#4:.5 | E4:.5 C5:1 E4:.5 C5:1 E4:.5 C5:.5 | C5:2.5 C5:.5 D5:.5 D#5:.5 | E5:.5 C5:.5 D5:.5 E5:1 B4:.5 D5:1 | C5:3 D4:.5 D#4:.5 | E4:.5 C5:1 E4:.5 C5:1 E4:.5 C5:.5 | C5:3 A4:.5 G4:.5 | F#4:.5 A4:.5 C5:.5 E5:1 D5:.5 C5:.5 A4:.5 | D5:3 D4:.5 D#4:.5 | E4:.5 C5:1 E4:.5 C5:1 E4:.5 C5:.5 | C5:2.5 C5:.5 D5:.5 D#5:.5 | E5:.5 C5:.5 D5:.5 E5:1 B4:.5 D5:1 | C5:2 R:2',
  ch:'C|C|C|G7|C|C|C|D7|G7|C|C|G7|C',
  snd:{ep:'Upright piano'},bass:'none',comp:[['ep','stride']],drums:'none'},
 // ---------- Classical (more) ----------
 {name:'Lullaby (Brahms)',genre:'Classical',bpm:72,meter:3,rep:2,
  mel:'R:2 E4:.5 E4:.5 | G4:2 E4:.5 E4:.5 | G4:2 E4:.5 G4:.5 | C5:1 B4:1.5 A4:.5 | A4:1 G4:1 D4:.5 E4:.5 | F4:1 D4:1 D4:.5 E4:.5 | F4:2 D4:.5 F4:.5 | B4:.5 A4:.5 G4:1 B4:1 | C5:2 C4:.5 C4:.5 | C5:2 A4:.5 F4:.5 | G4:2 E4:.5 C4:.5 | F4:1 G4:1 A4:1 | G4:2 C4:.5 C4:.5 | C5:2 A4:.5 F4:.5 | G4:2 E4:.5 C4:.5 | F4:1 E4:1 D4:1 | C4:3',
  ch:'C|C|C|C|G7|G7|G7|G7|C|F|C|G7|C|F|C|G7|C',
  orch:{mel:['Clarinet','Violins (section)'],inner:'Violas (section)',horn:[null,'French horn'],timp:[0,0],style:'waltz'}},
 {name:'Eine kleine Nachtmusik (Mozart)',genre:'Classical',bpm:132,meter:4,rep:2,
  mel:'G4:1 R:.5 D4:.5 G4:1 R:.5 D4:.5 | G4:.5 D4:.5 G4:.5 B4:.5 D5:2 | C5:1 R:.5 A4:.5 C5:1 R:.5 A4:.5 | C5:.5 A4:.5 F#4:.5 A4:.5 D4:2 | G4:4',
  ch:'G|G|D7|D7|G',
  orch:{mel:['Violins (section)'],inner:'Violas (section)',horn:[null],timp:[0],style:'held'}},
 {name:'Spring (Vivaldi)',genre:'Classical',bpm:100,meter:4,rep:2,
  mel:'R:3 E5:1 | G#5:1 G#5:1 G#5:1 F#5:.5 E5:.5 | B5:3 B5:.5 A5:.5 | G#5:1 G#5:1 G#5:1 F#5:.5 E5:.5 | B5:3 B5:.5 A5:.5 | G#5:1 A5:.5 B5:.5 A5:1 G#5:1 | F#5:3 R:1 | E5:4',
  ch:'E|E|E|E|E|E B|B|E',
  orch:{mel:['Violins (section)','Violin'],inner:'Violas (section)',horn:[null,null],timp:[0,0],style:'held'}},
 {name:'Can-can (Offenbach)',genre:'Classical',bpm:152,meter:4,rep:2,oct:12,
  mel:'C4:2 D4:.5 F4:.5 E4:.5 D4:.5 | G4:1 G4:1 G4:.5 A4:.5 E4:.5 F4:.5 | D4:1 D4:1 D4:.5 F4:.5 E4:.5 D4:.5 | C4:.5 C5:.5 B4:.5 A4:.5 G4:.5 F4:.5 E4:.5 D4:.5 | C4:2 D4:.5 F4:.5 E4:.5 D4:.5 | G4:1 G4:1 G4:.5 A4:.5 E4:.5 F4:.5 | D4:1 D4:1 D4:.5 F4:.5 E4:.5 D4:.5 | C4:.5 G4:.5 D4:.5 E4:.5 C4:2',
  ch:'C|C|G7|C G7|C|C|G7|G7 C',
  orch:{mel:['Violins (section)','Trumpet'],dbl:[null,'Flute'],inner:'Violas (section)',horn:['French horn','Trombone'],timp:[1,1],style:'stacc'}},
 {name:'Largo, New World (Dvořák)',genre:'Classical',bpm:54,meter:4,rep:2,
  mel:'E4:1.5 G4:.5 G4:2 | E4:1.5 D4:.5 C4:2 | D4:1 E4:1 G4:1 E4:1 | D4:4 | E4:1.5 G4:.5 G4:2 | E4:1.5 D4:.5 C4:2 | D4:1 E4:1 D4:1.5 C4:.5 | C4:4',
  ch:'C|C|C|G|C|C|G7|C',
  orch:{mel:['Oboe','Violins (section)'],inner:'Violas (section)',horn:[null,'French horn'],timp:[0,0],style:'held'}},
 {name:'The Blue Danube (Strauss)',genre:'Classical',bpm:168,meter:3,rep:1,
  mel:'R:2 D4:1 | D4:1 F#4:1 A4:1 | A4:3 | R:1 A5:1 A5:1 | R:1 F#5:1 F#5:1 | R:2 D4:1 | D4:1 F#4:1 A4:1 | A4:3 | R:1 A5:1 A5:1 | R:1 G5:1 G5:1 | R:2 C#4:1 | C#4:1 E4:1 B4:1 | B4:3 | R:1 B5:1 B5:1 | R:1 G5:1 G5:1 | R:2 C#4:1 | C#4:1 E4:1 B4:1 | B4:3 | R:1 B5:1 B5:1 | R:1 F#5:1 F#5:1 | R:2 D4:1 | D4:1 F#4:1 A4:1 | D5:3 | D5:3',
  ch:'D|D|D|D|D|D|D|D|D|A7|A7|A7|A7|A7|A7|A7|A7|A7|A7|D|D|D|D|D',
  orch:{mel:['Violins (section)'],inner:'Violas (section)',horn:['French horn'],timp:[1],style:'waltz'}},
 {name:'Für Elise (Beethoven)',genre:'Classical',bpm:132,meter:3,rep:2,mslot:'ep',
  mel:'R:2 E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1 R:.5 C4:.5 E4:.5 A4:.5 | B4:1 R:.5 E4:.5 G#4:.5 B4:.5 | C5:1 R:.5 E4:.5 E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1 R:.5 C4:.5 E4:.5 A4:.5 | B4:1 R:.5 E4:.5 C5:.5 B4:.5 | A4:3',
  ch:'Am|Am|Am|E|Am|Am|Am|E|Am',
  snd:{ep:'Grand piano'},bass:'none',comp:[['ep','arp']],drums:'none'},
 // ---------- Own songs, composed for Pulse 16 ----------
 {name:'Highway Static',genre:'Rock',bpm:120,meter:4,rep:2,
  mel:'E4:1 G4:1 A4:1.5 B4:.5 | B4:2 A4:1 G4:1 | D5:1 B4:1 A4:1 G4:1 | A4:4 | E4:1 G4:1 A4:1.5 B4:.5 | B4:2 D5:1 E5:1 | D5:1 B4:1 A4:1 G4:.5 A4:.5 | B4:4 | C5:2 B4:1 A4:1 | G4:2 A4:1 B4:1 | D5:2 C5:1 B4:1 | A4:4 | C5:2 B4:1 A4:1 | G4:1 A4:1 B4:1 D5:1 | E5:2 D5:1 B4:1 | E5:4',
  ch:'Em|C|G|D|Em|C|G|D|C|G|D|Am|C|G|D|Em',
  snd:{harp:'Overdriven solo guitar',gtr:'Recorded solid-body crunch',ep:'Rock organ',bass:'Finger bass (round, soft touch)'},bass:'eighths',comp:[['gtr','power'],['ep','held']],drums:'rock'},
 {name:'Three Chord Riot',genre:'Punk & post-punk',bpm:176,meter:4,rep:2,
  mel:'A4:1 A4:1 C#5:1 E5:1 | D5:2 C#5:2 | B4:1 B4:1 A4:1 B4:1 | C#5:4 | A4:1 A4:1 C#5:1 E5:1 | D5:2 E5:2 | B4:1 C#5:1 B4:1 A4:1 | A4:4 | D5:1 D5:1 D5:1 C#5:1 | B4:2 A4:2 | E5:1 E5:1 E5:1 D5:1 | C#5:4 | D5:1 D5:1 F#5:1 E5:1 | D5:2 C#5:2 | B4:2 E5:2 | A4:4',
  ch:'A|D|E|A|A|D|E|A|D|D|E|A|D|D|E|A',
  snd:{harp:'Distorted lead guitar',gtr:'Recorded solid-body distortion',bass:'Finger bass (round, soft touch)'},bass:'eighths',comp:[['gtr','power']],drums:'punk'},
 {name:'Grey Concrete',genre:'Punk & post-punk',bpm:138,meter:4,rep:2,oct:12,
  mel:'F#3:2 R:1 B3:1 | A3:1 F#3:1 E3:2 | D3:2 R:1 E3:1 | F#3:4 | F#3:2 R:1 B3:1 | D4:1 C#4:1 B3:1 A3:1 | G3:2 F#3:1 E3:1 | F#3:4 | B3:1 B3:1 B3:1 A3:1 | G3:2 G3:2 | A3:1 A3:1 A3:1 G3:1 | F#3:4 | B3:1 D4:1 C#4:1 B3:1 | A3:2 G3:1 F#3:1 | E3:2 C#3:2 | B2:4',
  ch:'Bm|D|G|D|Bm|D|Em|F#m|G|G|A|D|Bm|D|Em A|Bm',
  snd:{harp:'Clean lead guitar',gtr:'Recorded solid-body single-coil',ep:'Mellotron strings',bass:'Finger bass (round, soft touch)'},bass:'eighths',comp:[['gtr','arp'],['ep','pad']],drums:'postpunk'},
 {name:'Island Morning',genre:'Reggae',bpm:76,meter:4,rep:3,
  mel:'B4:1 D5:1 B4:1 A4:1 | G4:3 R:1 | A4:1 C5:1 A4:1 G4:1 | E4:3 R:1 | B4:1 D5:1 E5:1 D5:1 | B4:2 A4:1 G4:1 | A4:1 G4:1 E4:1 D4:1 | G4:3 R:1',
  ch:'G|G|C|C|G|Em|C D|G',
  snd:{harp:'Trombone',gtr:'Recorded solid-body clean',ep:'Tonewheel organ (ballad)',bass:'Finger bass (round, soft touch)'},bass:'reggae',comp:[['gtr','skank'],['ep','offbeat']],drums:'reggae'},
 {name:'Dusty Rail',genre:'Country',bpm:112,meter:4,rep:2,
  mel:'D4:1 G4:1 G4:1 A4:1 | B4:2 A4:1 G4:1 | C5:1 C5:1 B4:1 A4:1 | B4:4 | D5:1 D5:1 B4:1 G4:1 | A4:2 B4:1 A4:1 | G4:1 E4:1 D4:1 E4:1 | D4:4 | D4:1 G4:1 G4:1 A4:1 | B4:2 A4:1 G4:1 | C5:1 C5:1 E5:1 C5:1 | B4:4 | A4:1 B4:1 C5:1 A4:1 | G4:2 B4:1 A4:1 | D4:1 E4:1 F#4:1 A4:1 | G4:4',
  ch:'G|G|C|G|G|D|C|D|G|G|C|G|D|G|D|G',
  snd:{harp:'Steel guitar',gtr:'Acoustic steel',ep:'Upright piano',bass:'Upright'},bass:'rootfifth',comp:[['gtr','strum'],['ep','offbeat']],drums:'country'},
 {name:'Brass Tacks',genre:'Funk & soul',bpm:100,meter:4,rep:2,
  mel:'E4:.5 G4:.5 R:.5 A4:.5 B4:.5 R:.5 D5:.5 B4:.5 | E5:1 R:1 D5:.5 B4:.5 A4:1 | E4:.5 G4:.5 R:.5 A4:.5 B4:.5 R:.5 D5:.5 E5:.5 | R:2 G5:.5 E5:.5 D5:.5 B4:.5 | A4:.5 C#5:.5 R:.5 D5:.5 E5:.5 R:.5 G5:.5 E5:.5 | A5:1 R:1 G5:.5 E5:.5 D5:1 | B4:.5 D#5:.5 R:.5 F#5:.5 A5:.5 R:.5 F#5:.5 D#5:.5 | E5:1 R:1 E4:1 R:1',
  ch:'E7|E7|E7|E7|A7|A7|B7|E7',
  snd:{harp:'Tenor sax (straight)',gtr:'Muted',ep:'Clavinet',bass:'Slap'},bass:'funk',comp:[['gtr','funk'],['ep','stabs']],drums:'funk'},
 {name:'Sunday Light',genre:'Funk & soul',bpm:72,meter:4,rep:2,
  mel:'E4:1 G4:1 A4:1 G4:1 | C5:3 R:1 | A4:1 G4:1 E4:1 D4:1 | E4:3 R:1 | F4:1 A4:1 C5:1 A4:1 | G4:2 E4:1 C4:1 | D4:1 E4:1 G4:1 E4:1 | D4:3 R:1 | E4:1 G4:1 A4:1 G4:1 | C5:2 D5:1 E5:1 | D5:1 C5:1 A4:1 C5:1 | D5:3 R:1 | E5:1 D5:1 C5:1 A4:1 | G4:2 A4:1 C5:1 | D5:2 B4:2 | C5:4',
  ch:'C|Am|F|C|F|C|G|G|C|Am|F|G|Am|F|G7|C',
  snd:{harp:'Tenor sax',gtr:'Recorded solid-body clean',ep:'Tonewheel organ (gospel)',bass:'Finger bass (round, soft touch)'},bass:'rootfifth',comp:[['ep','held'],['gtr','two4']],drums:'soul'},
 {name:'Tango de la Noche',genre:'Latin',bpm:116,meter:4,rep:2,
  mel:'A4:1.5 A4:.5 A4:1 Bb4:.5 A4:.5 | G4:1 F4:1 E4:2 | G4:1.5 G4:.5 G4:1 A4:.5 G4:.5 | F4:1 E4:1 D4:2 | D5:1.5 D5:.5 C5:.5 Bb4:.5 A4:.5 G4:.5 | F4:1 E4:1 A4:2 | Bb4:.5 A4:.5 G4:.5 F4:.5 E4:.5 D4:.5 C#4:.5 E4:.5 | D4:2 R:2',
  ch:'Dm|A7|A7|Dm|Gm|Dm A7|Gm A7|Dm',
  snd:{harp:'Violin',ep:'Grand piano',bass:'Upright'},bass:'tango',comp:[['ep','tango']],drums:'tango'},
 {name:'Rio Rain',genre:'Latin',bpm:132,meter:4,rep:2,
  mel:'E5:1.5 D5:.5 C5:1 B4:1 | A4:2 R:1 E4:1 | F4:1.5 G4:.5 A4:1 C5:1 | B4:3 R:1 | D5:1.5 C5:.5 B4:1 A4:1 | G#4:2 R:1 E4:1 | A4:1 B4:1 C5:1 E5:1 | A4:3 R:1',
  ch:'Am7|Am7|Dm7|G7|Bm7b5|E7|Am7|Am7',
  snd:{harp:'Flute',gtr:'Nylon',bass:'Upright'},bass:'bossa',comp:[['gtr','bossa']],drums:'bossa'},
 {name:'Summer Window',genre:'Pop',bpm:116,meter:4,rep:2,
  mel:'E5:1 E5:1 D5:1 C5:1 | D5:2 G4:2 | A4:1 C5:1 E5:1 D5:1 | C5:4 | E5:1 E5:1 D5:1 C5:1 | D5:2 E5:1 F5:1 | E5:1 D5:1 C5:1 A4:1 | G4:4 | A4:1 A4:1 C5:1 A4:1 | G4:2 E4:2 | F4:1 A4:1 C5:1 F5:1 | E5:4 | D5:1 E5:1 F5:1 E5:1 | D5:2 C5:1 A4:1 | C5:2 D5:2 | C5:4',
  ch:'C|G|Am|F|C|G|Am|G|F|C|F|C|Dm|F|F G|C',
  snd:{harp:'Single-coil lead guitar (S-style)',gtr:'Acoustic steel',ep:'Grand piano',bass:'Finger bass (round, soft touch)'},bass:'eighths',comp:[['ep','held'],['gtr','strum']],drums:'pop'},
 {name:'Boom Bap Avenue',genre:'Hip hop',bpm:90,meter:4,rep:4,swing:1,
  mel:'D5:1 R:.5 F5:.5 E5:1 C5:1 | A4:2 R:1 G4:.5 A4:.5 | Bb4:1 R:.5 D5:.5 C5:1 A4:1 | G4:3 R:1',
  ch:'Dm7|Dm7|Bbmaj7|A7',
  snd:{harp:'Vibraphone',ep:'Rhodes-style',bass:'Finger bass (round, soft touch)'},bass:'hiphop',comp:[['ep','held']],drums:'hiphop'},
 // ---------- Heavy blues, composed for Pulse 16 ----------
 {name:'Black Water Crawl',genre:'Blues',bpm:58,meter:4,rep:2,
  mel:'G4:1 Bb4:.67 C5:.33 Eb5:1 C5:1 | F5:2 Eb5:.67 C5:.33 Ab4:1 | G4:1 Eb4:.67 F4:.33 G4:2 | R:2 C5:.67 Bb4:.33 G4:1 | F4:1 Ab4:.67 C5:.33 Eb5:1 C5:1 | Ab4:3 R:1 | G4:1 Bb4:.67 C5:.33 Eb5:.67 C5:.33 Bb4:1 | C5:3 R:1 | D5:1 F5:.67 D5:.33 B4:2 | C5:1 Ab4:.67 F4:.33 Ab4:1 C5:1 | G4:1 Eb4:.67 C4:.33 C4:2 | R:1 B3:1 D4:1 G4:1',
  ch:'Cm7|Fm7|Cm7|Cm7|Fm7|Fm7|Cm7|Cm7|G7|Fm7|Cm7|G7',
  snd:{harp:'Humbucker lead guitar (LP-style)',gtr:'Recorded solid-body crunch',ep:'Tonewheel organ (blues)',bass:'Finger bass (round, soft touch)'},bass:'walkslow',comp:[['gtr','two4'],['ep','held']],drums:'slowblues'},
 {name:'Chicago Midnight',genre:'Blues',bpm:118,meter:4,rep:2,
  mel:'G4:.67 Bb4:.33 B4:1 D5:1 G4:1 | E5:.67 Eb5:.33 C5:1 Bb4:1 G4:1 | D5:1 D5:.67 B4:.33 G4:2 | R:2 F5:.67 D5:.33 Bb4:1 | C5:.67 E5:.33 G5:1 E5:1 C5:1 | Bb4:1 G4:1 E4:2 | G4:.67 Bb4:.33 B4:1 D5:1 F5:1 | E5:1 D5:.67 B4:.33 G#4:2 | A4:1 C#5:.67 E5:.33 G5:2 | F#5:1 D5:.67 C5:.33 A4:2 | B4:1 G4:1 E5:.67 C5:.33 Bb4:1 | G4:2 F#4:1 A4:1',
  ch:'G7|C7|G7|G7|C7|C7|G7|E7|A7|D7|G7 C7|G7 D7',
  snd:{harp:'Harmonica',gtr:'Recorded solid-body crunch',ep:'Upright piano',bass:'Finger bass (round, soft touch)'},bass:'boogie',comp:[['gtr','boogie'],['ep','two4']],drums:'shuffle'},
 {name:'Iron Mule',genre:'Blues',bpm:88,meter:4,rep:2,swing:1,
  mel:'E4:.5 G4:.5 A4:.5 Bb4:.5 B4:1 D5:.5 E5:.5 | D5:.5 B4:.5 A4:.5 G4:.5 E4:2 | A4:.5 C5:.5 D5:.5 Eb5:.5 E5:1 G5:.5 A5:.5 | G5:.5 E5:.5 D5:.5 B4:.5 E4:2 | A4:.5 C5:.5 D5:.5 E5:.5 G5:1 E5:1 | D5:.5 C5:.5 A4:.5 G4:.5 A4:2 | E4:.5 G4:.5 A4:.5 Bb4:.5 B4:1 D5:.5 E5:.5 | E5:3 R:1 | F#5:1 D#5:.5 B4:.5 A5:1 F#5:1 | G5:.5 E5:.5 C5:.5 A4:.5 E5:2 | D5:.5 B4:.5 G4:.5 E4:.5 G4:.5 A4:.5 B4:1 | B4:2 D#5:1 F#5:1',
  ch:'Em7|Em7|Am7|Em7|Am7|Am7|Em7|Em7|B7|Am7|Em7|B7',
  snd:{harp:'Fuzz lead guitar',gtr:'Recorded solid-body distortion',ep:'Tonewheel organ (full, driven)',bass:'Finger bass (round, soft touch)'},bass:'boogie',comp:[['gtr','power'],['ep','held']],drums:'bluesrock'},
 {name:'Rust and Bone',genre:'Blues',bpm:52,meter:4,rep:2,
  mel:'E5:1 C5:.67 A4:.33 C5:.67 D5:.33 Eb5:.67 E5:.33 | F5:2 D5:.67 C5:.33 A4:1 | C5:1 A4:.67 G4:.33 A4:2 | R:1 A5:1 G5:.67 E5:.33 D5:1 | F5:1 D5:.67 C5:.33 D5:2 | Ab4:.67 A4:.33 C5:1 D5:2 | E5:1 G5:.67 E5:.33 D5:.67 C5:.33 A4:1 | A4:3 R:1 | B4:1 D5:.67 E5:.33 G#5:2 | A5:1 F5:.67 D5:.33 C5:1 A4:1 | C5:1 B4:.67 A4:.33 A4:2 | R:1 G#4:1 B4:1 D5:1',
  ch:'Am7|Dm7|Am7|Am7|Dm7|Dm7|Am7|Am7|E7|Dm7|Am7|E7',
  snd:{harp:'Distorted lead guitar',gtr:'Recorded solid-body distortion',ep:'Tonewheel organ (blues)',bass:'Finger bass (round, soft touch)'},bass:'walkslow',comp:[['gtr','two4'],['ep','held']],drums:'slowblues'},
 {name:'Gravel Train',genre:'Blues',bpm:108,meter:4,rep:2,oct:-12,
  mel:'A4:.67 C5:.33 D5:.67 Eb5:.33 E5:1 R:1 | G5:.67 E5:.33 D5:.67 C5:.33 A4:2 | A4:.67 C5:.33 D5:.67 Eb5:.33 E5:1 R:1 | G5:.67 A5:.33 G5:.67 E5:.33 D5:1 C5:1 | D5:.67 F5:.33 G5:.67 Ab5:.33 A5:1 R:1 | C6:.67 A5:.33 G5:.67 F5:.33 D5:2 | A4:.67 C5:.33 D5:.67 Eb5:.33 E5:1 R:1 | G5:.67 E5:.33 D5:.67 C5:.33 A4:2 | E5:1 G#5:.67 B5:.33 D6:1 B5:1 | C6:.67 A5:.33 F5:.67 D5:.33 A4:2 | C5:.67 A4:.33 G4:.67 E4:.33 A4:2 | R:1 B4:1 D5:.67 E5:.33 G#5:1',
  ch:'Am7|Am7|Am7|Am7|Dm7|Dm7|Am7|Am7|E7|Dm7|Am7|E7',
  snd:{harp:'Overdriven solo guitar',gtr:'Recorded solid-body distortion',ep:'Tonewheel organ (full, driven)',bass:'Finger bass (round, soft touch)'},bass:'boogie',comp:[['gtr','boogie'],['ep','held']],drums:'heavyshuffle'},
 {name:'Coal Furnace Boogie',genre:'Blues',bpm:132,meter:4,rep:2,
  mel:'E4:.67 G4:.33 G#4:.67 B4:.33 E5:1 D5:1 | C#5:.67 E5:.33 G5:1 E5:1 C#5:1 | B4:1 G4:.67 G#4:.33 E4:2 | R:2 B4:.67 D5:.33 E5:1 | A4:.67 C#5:.33 E5:1 G5:1 E5:1 | F#5:1 E5:.67 C#5:.33 A4:2 | E4:.67 G4:.33 G#4:.67 B4:.33 D5:1 B4:1 | E5:3 R:1 | F#5:1 D#5:.67 B4:.33 A5:2 | G5:1 E5:.67 C#5:.33 A4:2 | B4:.67 G#4:.33 E4:1 G4:.67 G#4:.33 B4:1 | B4:2 R:1 B3:1',
  ch:'E7|A7|E7|E7|A7|A7|E7|E7|B7|A7|E7|B7',
  snd:{harp:'Humbucker lead guitar (LP-style)',gtr:'Recorded solid-body crunch',ep:'Upright piano',bass:'Finger bass (round, soft touch)'},bass:'boogie',comp:[['ep','boogie'],['gtr','two4']],drums:'heavyshuffle'}
];

// ---------- the arranger: turns a song into timed parts for the player ----------
// bass patterns per chord: [beat, note (0 = root, '5' = fifth below, '8' = octave, '7' = seventh), length in beats, velocity]
const PAT={
 reggae:[[0,0,1.3,.85],[1.5,0,.4,.6],[2.5,'5',.9,.75],[3.5,0,.4,.6]],
 funk:[[0,0,.4,.9],[.75,0,.2,.6],[1.5,'8',.25,.7],[2,0,.3,.8],[2.5,'7',.25,.6],[3.25,'5',.25,.65],[3.5,'8',.3,.7]],
 tango:[[0,0,.6,.9],[1,'5',.4,.6],[2,0,.6,.8],[3,'5',.4,.6],[3.5,0,.3,.55]],
 bossa:[[0,0,1.4,.8],[1.5,'5',.4,.6],[2,'5',1.4,.75],[3.5,0,.4,.6]],
 hiphop:[[0,0,1.4,.9],[1.5,0,.4,.6],[2.5,0,.9,.8],[3.5,'5',.4,.6]]};
// drum patterns for one 4/4 bar, 16 steps: GM note -> steps (X accent, x normal, g ghost)
const DPAT={
 rock:{36:'X.....x.X.x.....',38:'....X.......X...',42:'x.x.x.x.x.x.x.x.'},
 punk:{36:'X.......X.x.....',38:'....X.......X...',42:'X.x.X.x.X.x.X.x.'},
 postpunk:{36:'X.......X.......',38:'....X.......X...',41:'x.x.x.x.x.x.x.x.',42:'x...x...x...x...'},
 reggae:{36:'........X.......',37:'........X.......',42:'x.x.x.x.x.x.x.x.',46:'..............x.'},
 country:{36:'X.......X.......',38:'ggggXgggggggXggg'},
 funk:{36:'X..x......x.....',38:'....X..g.g..X..g',42:'xxxxxxxxxxxxxx.x',46:'..............x.'},
 soul:{36:'X.......X.x.....',38:'....X.......X...',42:'x.x.x.x.x.x.x.x.',54:'....x.......x...'},
 tango:{36:'X.......X.......',37:'x...x...x...x...',38:'..............x.'},
 bossa:{36:'X.....xX......x.',37:'X..x..x...x..x..',54:'x.x.x.x.x.x.x.x.'},
 pop:{36:'X.....x.X.x.....',38:'....X.......X...',39:'....x.......x...',42:'x.x.x.x.x.x.x.x.'},
 hiphop:{36:'X.....x...x.....',38:'....X.......X...',42:'x.x.x.x.x.x.x.x.',46:'..............x.'},
 folk:{36:'X.......x.......',54:'x.x.X.x.x.x.X.x.'},
 bluesrock:{36:'X.....X.X.......',38:'....X.......X...',42:'x.x.x.x.x.x.x.x.'}};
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
    else if(bp==='eighths'){for(let k=0;k<seg*2;k++)N(parts.bass,at(c0+k*.5),dd(.42),root,k%2?.68:.82)}
    else if(PAT[bp]){const sev=c.ints[3]??10;for(const [x,o,d,v] of PAT[bp])if(x<seg)N(parts.bass,at(c0+x),dd(d),root+(o==='5'?7-12:o==='8'?12:o==='7'?sev:o),v)}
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
     else if(mode==='power'){const g=near(c.r,40);for(let k=0;k<seg*2;k++)N(P,at(c0+k*.5),dd(.38),[g,g+7,g+12],k%2?.36:.46)}
     else if(mode==='skank'){for(let k=1;k<seg;k+=2)N(P,at(c0+k),dd(.22),hi,.44)}
     else if(mode==='funk'){for(const x of [0,.75,1.25,2,2.75,3.25,3.5])if(x<seg)N(P,at(c0+x),dd(.12),hi,x%1===0?.42:.32)}
     else if(mode==='tango'){for(let k=0;k<seg;k++)N(P,at(c0+k),dd(.3),v4,k%2?.32:.48)}
     else if(mode==='bossa'){for(const x of [0,1.5,2.5,3.5])if(x<seg)N(P,at(c0+x),dd(.45),v4,x?.32:.4)}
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
   else if(D==='heavyshuffle'){ /* fat shuffle: ride on the triplet swing, kick 1 and 3 with a push, heavy snare 2 and 4, crash every 4 bars, tom turnaround at the end of each 12 */
    for(let k=0;k<M;k++){dr(k,51,.55);dr(k+.67,51,.38);dr(k,k%2?38:36,.95)}dr(2.67,36,.6);if(i%4===0)dr(0,49,.75);if(i%12===11)[M-1,M-.67,M-.33].forEach((x,j)=>dr(x,[38,47,45][j],.8))}
   else if(DPAT[D]){const fill=sect&&D!=='reggae'&&D!=='bossa'&&D!=='tango';
    for(const [m,pat] of Object.entries(DPAT[D]))[...pat].forEach((c,k)=>{const x=k/4;if(c==='.'||x>=M||fill&&x>=3&&+m!==36)return;dr(x,+m,c==='X'?.85:c==='g'?.22:+m===42||+m===54?.42:.62)});
    if(fill)[3,3.25,3.5,3.75].forEach((x,j)=>dr(x,[38,47,45,41][j],.7));
    if(i%8===0&&(D==='rock'||D==='punk'||D==='pop'||D==='postpunk'||D==='bluesrock'))dr(0,49,.7)}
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

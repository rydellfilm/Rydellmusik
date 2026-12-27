// Starter melodies for the Ideas panel: short original melody + chord ideas, grouped by genre, to build songs from.
// All written for this app (no existing songs). Written with C as the tonic (C major or C minor); the app moves them
// to the song's key. One chord per bar, 4 bars of 16 steps (sixteenths). Melody tokens: "step:note:length".
// Rule kept by tools/starter-check.mjs: every note held a quarter or longer is a tone of its chord.
// [genre, name, minor, suggested bpm, feel, chords, bar 1, bar 2, bar 3, bar 4]
export const STARTERS=[
 ['Ballad','First light',0,70,'Warm, opening up','0:maj 7:maj 9:min 5:maj',
  '0:E5:6 6:D5:2 8:C5:4 12:G4:4','0:B4:6 6:C5:2 8:D5:8','0:C5:6 6:B4:2 8:A4:4 12:E5:4','0:F5:4 4:E5:2 6:D5:2 8:C5:8'],
 ['Ballad','Open window',1,66,'Bittersweet, minor','0:min 8:maj 3:maj 10:maj',
  '0:G4:4 4:C5:4 8:Eb5:6 14:D5:2','0:C5:8 8:Eb5:4 12:Ab4:4','0:Bb4:4 4:G4:4 8:Eb5:6 14:F5:2','0:D5:8 8:F5:4 12:Bb4:4'],
 ['Ballad','Long road home',0,74,'Tender, rising line','0:maj 9:min 5:maj 7:maj',
  '0:G4:2 2:C5:2 4:E5:8 12:D5:2 14:C5:2','0:C5:6 6:A4:2 8:E5:8','0:A4:2 2:C5:2 4:F5:8 12:E5:2 14:D5:2','0:D5:8 8:B4:4 12:G4:4'],

 ['Tango','Midnight milonga',1,116,'Dramatic, clipped','0:min 5:min 7:7 0:min',
  '0:G4:3 3:G4:3 6:Ab4:2 8:G4:8','0:C5:3 3:C5:3 6:Db5:2 8:C5:4 12:Ab4:4','0:B4:2 2:C5:2 4:D5:2 6:F5:2 8:Eb5:2 10:D5:2 12:B4:4','0:C5:3 3:G4:3 6:Eb5:2 8:C5:8'],
 ['Tango','Port lights',1,100,'Habanera, sultry','0:min 7:7 7:7 0:min',
  '0:Eb5:6 6:D5:2 8:C5:4 12:G4:4','0:D5:3 3:B4:3 6:G4:2 8:F5:8','0:F5:2 2:Eb5:2 4:D5:2 6:C5:2 8:B4:4 12:D5:4','0:C5:3 3:Eb5:3 6:D5:2 8:C5:8'],
 ['Tango','Red bandoneon',1,120,'Marcato, staccato','0:min 5:min 8:maj 7:7',
  '0:C5:2 2:C5:2 4:C5:2 6:D5:2 8:Eb5:4 12:G5:4','0:F5:2 2:Eb5:2 4:F5:2 6:G5:2 8:Ab5:4 12:F5:4','0:Eb5:3 3:C5:3 6:Ab4:2 8:C5:8','0:B4:2 2:C5:2 4:D5:2 6:Eb5:2 8:D5:4 12:G4:4'],

 ['Waltz','Ballroom lights',0,90,'Graceful, three to a bar','0:maj 7:7 7:7 0:maj',
  '0:E5:4 4:G5:4 8:E5:4','0:D5:8 8:F5:4','0:B4:4 4:D5:4 8:G5:4','0:C5:8 8:G4:4'],
 ['Waltz','Autumn waltz',1,84,'Wistful','0:min 5:min 7:7 0:min',
  '0:G4:4 4:C5:4 8:Eb5:4','0:F5:6 6:Eb5:2 8:C5:4','0:D5:4 4:B4:4 8:G4:4','0:C5:12'],
 ['Waltz','Carousel',0,160,'Fast, Viennese swirl','0:maj 5:maj 7:7 0:maj',
  '0:C5:4 4:E5:2 6:G5:2 8:E5:4','0:F5:4 4:A5:4 8:C6:4','0:B5:4 4:G5:2 6:F5:2 8:D5:4','0:C5:8 8:E5:4'],

 ['March','Town square',0,116,'Proud, dotted','0:maj 5:maj 7:maj 0:maj',
  '0:G4:3 3:G4:1 4:C5:4 8:E5:4 12:G5:4','0:A5:3 3:G5:1 4:F5:4 8:C5:8','0:B4:3 3:C5:1 4:D5:4 8:G5:4 12:D5:4','0:E5:4 4:C5:4 8:C5:8'],
 ['March','Brass at dawn',0,124,'Bugle-like','0:maj 0:maj 7:maj 0:maj',
  '0:C5:2 2:E5:2 4:G5:4 8:E5:4 12:C5:4','0:G5:6 6:E5:2 8:C5:8','0:D5:2 2:G5:2 4:B5:4 8:G5:4 12:D5:4','0:E5:3 3:D5:1 4:C5:12'],
 ['March','Old regiment',1,112,'Stern minor march','0:min 5:min 7:maj 0:min',
  '0:C5:3 3:C5:1 4:Eb5:4 8:G5:8','0:Ab5:3 3:G5:1 4:F5:4 8:C5:8','0:D5:3 3:Eb5:1 4:D5:4 8:B4:8','0:C5:4 4:G4:4 8:C5:8'],

 ['Disco','Saturday strings',1,120,'Strings and octaves','0:min 5:min 10:maj 0:min',
  '0:G5:2 2:G5:2 4:Eb5:2 6:G5:2 8:C6:4 12:G5:4','0:Ab5:2 2:Ab5:2 4:F5:2 6:Ab5:2 8:C6:4 12:Ab5:4','0:F5:2 2:F5:2 4:D5:2 6:F5:2 8:Bb5:8','0:G5:4 4:Eb5:4 8:C5:8'],
 ['Disco','Velvet floor',0,118,'Bright, four on the floor','0:maj 9:min 2:min 7:maj',
  '0:E5:2 2:G5:2 4:E5:2 6:C5:2 8:E5:4 12:G5:4','0:A5:2 2:G5:2 4:E5:2 6:C5:2 8:E5:8','0:F5:2 2:A5:2 4:F5:2 6:D5:2 8:F5:4 12:A5:4','0:G5:4 4:D5:4 8:B4:8'],
 ['Disco','Neon heart',1,122,'Falsetto hook','0:min7 5:min7 0:min7 5:min7',
  '0:Bb5:2 2:G5:2 4:Bb5:2 6:G5:2 8:Eb5:8','0:C6:2 2:Ab5:2 4:C6:2 6:Ab5:2 8:F5:8','0:G5:4 4:Bb5:4 8:C6:8','0:Ab5:4 4:F5:4 8:Eb5:8'],

 ['Bossa nova','Seaside afternoon',0,128,'Soft, syncopated','0:maj7 2:min7 7:7 0:maj7',
  '0:E5:3 3:G5:3 6:B5:2 8:A5:2 10:G5:6','0:F5:3 3:A5:3 6:C6:2 8:A5:8','0:B5:3 3:A5:3 6:G5:2 8:F5:8','0:E5:6 6:D5:2 8:E5:8'],
 ['Bossa nova','Quiet rain',1,120,'Minor bossa, gentle','0:min7 5:min7 7:7 0:min7',
  '0:G5:6 6:F5:2 8:Eb5:8','0:Ab5:3 3:G5:3 6:F5:2 8:C5:8','0:B4:3 3:D5:3 6:F5:2 8:G5:8','0:Eb5:6 6:D5:2 8:C5:8'],
 ['Bossa nova','Sand and sun',0,132,'Light, bright','0:maj7 9:min7 2:min7 7:7',
  '0:G5:2 2:E5:4 6:C5:2 8:B4:8','0:C5:2 2:E5:4 6:G5:2 8:A5:8','0:A5:2 2:F5:4 6:D5:2 8:C5:8','0:B4:2 2:D5:4 6:F5:2 8:G5:8'],

 ['Blues','Back porch',0,80,'Shuffle, blue notes','0:7 5:7 0:7 7:7',
  '0:G4:2 2:Bb4:2 4:C5:4 8:Eb5:1 9:E5:3 12:C5:4','0:Eb5:4 4:C5:4 8:A4:6 14:G4:2','0:E5:4 4:G5:2 6:E5:2 8:C5:6 14:Bb4:2','0:B4:4 4:D5:4 8:F5:4 12:G4:4'],
 ['Blues','Cold water',1,70,'Slow minor blues','0:min7 5:min7 0:min7 7:7',
  '0:C5:2 2:Eb5:2 4:F5:1 5:F#5:1 6:G5:6 12:Eb5:4','0:F5:6 6:Eb5:2 8:C5:4 12:Ab4:4','0:G5:4 4:Bb5:2 6:G5:2 8:Eb5:4 12:C5:4','0:B4:4 4:D5:4 8:F5:4 12:G5:4'],
 ['Blues','Rail yard',0,96,'Driving, call and answer','0:7 0:7 5:7 0:7',
  '0:C5:2 2:Eb5:1 3:E5:3 6:G5:2 8:Bb5:4 12:G5:4','0:E5:4 4:C5:2 6:Bb4:2 8:C5:8','0:A5:4 4:F5:2 6:Eb5:2 8:C5:4 12:A4:4','0:Bb4:2 2:G4:2 4:C5:12'],

 ['Country','Dust and gravel',0,110,'Two-step, bright','0:maj 5:maj 7:maj 0:maj',
  '0:E5:2 2:G5:2 4:E5:2 6:D5:2 8:C5:4 12:G4:4','0:A4:4 4:C5:2 6:A4:2 8:F5:6 14:E5:2','0:D5:4 4:B4:2 6:D5:2 8:G5:4 12:F5:2 14:D5:2','0:E5:8 8:C5:8'],
 ['Country','Porch swing',0,96,'Easy, a little old-time','0:maj 9:min 2:min 7:7',
  '0:G4:2 2:A4:2 4:C5:4 8:E5:4 12:D5:2 14:C5:2','0:E5:6 6:D5:2 8:C5:4 12:A4:4','0:F5:4 4:E5:2 6:D5:2 8:A4:4 12:F5:4','0:D5:4 4:B4:4 8:G4:8'],
 ['Country','Two-lane highway',0,118,'Open road, starts on IV','5:maj 0:maj 7:maj 0:maj',
  '0:C5:2 2:F5:2 4:A5:6 10:G5:2 12:F5:4','0:E5:4 4:G5:4 8:C5:6 14:D5:2','0:D5:2 2:B4:2 4:G4:4 8:B4:2 10:D5:2 12:G5:4','0:E5:4 4:D5:2 6:E5:2 8:C5:8'],

 ['Dance','Night drive',1,124,'Minor, pumping eighths','0:min 8:maj 10:maj 0:min',
  '0:C5:2 2:C5:2 4:Eb5:2 6:G5:4 10:Eb5:2 12:D5:2 14:Eb5:2','0:C5:4 4:Eb5:2 6:C5:2 8:Ab4:6 14:Bb4:2','0:D5:2 2:D5:2 4:F5:2 6:Bb5:4 10:F5:2 12:Eb5:2 14:D5:2','0:C5:6 6:D5:2 8:Eb5:4 12:G4:4'],
 ['Dance','Glass floor',0,122,'Euphoric, repeated hook','9:min 5:maj 0:maj 7:maj',
  '0:E5:3 3:E5:3 6:C5:2 8:A4:4 12:C5:2 14:D5:2','0:F5:3 3:F5:3 6:C5:2 8:A4:4 12:C5:2 14:E5:2','0:G5:3 3:G5:3 6:E5:2 8:C5:4 12:E5:2 14:F5:2','0:G5:4 4:D5:2 6:B4:2 8:D5:8'],
 ['Dance','Pulse',1,128,'Dark synth hook','0:min 7:min 8:maj 10:maj',
  '0:G5:2 2:G5:2 4:Eb5:2 6:G5:2 8:C6:4 12:Bb5:2 14:G5:2','0:G5:4 4:D5:2 6:Bb4:2 8:D5:4 12:Bb4:4','0:Ab5:2 2:Ab5:2 4:Eb5:2 6:Ab5:2 8:C6:4 12:Bb5:2 14:Ab5:2','0:F5:4 4:D5:4 8:Bb4:8'],

 ['Folk','Morning fields',0,96,'Simple, singable','0:maj 5:maj 0:maj 7:maj',
  '0:C5:4 4:D5:2 6:E5:2 8:G5:6 14:E5:2','0:F5:4 4:E5:2 6:D5:2 8:C5:4 12:A4:4','0:G4:4 4:C5:2 6:E5:2 8:E5:4 12:D5:2 14:C5:2','0:D5:8 8:B4:4 12:G4:4'],
 ['Folk','Old stone bridge',1,92,'Minor, ballad of old','0:min 10:maj 0:min 7:min',
  '0:C5:2 2:D5:2 4:Eb5:4 8:G5:4 12:F5:2 14:Eb5:2','0:D5:4 4:F5:2 6:D5:2 8:Bb4:8','0:Eb5:2 2:F5:2 4:G5:4 8:C6:4 12:Bb5:2 14:G5:2','0:Bb5:4 4:G5:2 6:F5:2 8:D5:4 12:G5:4'],
 ['Folk','Harbor song',0,100,'Sea song, steady steps','0:maj 4:min 5:maj 7:maj',
  '0:E5:2 2:F5:2 4:G5:4 8:E5:4 12:C5:4','0:B4:4 4:C5:2 6:D5:2 8:E5:4 12:G5:4','0:A5:4 4:G5:2 6:F5:2 8:C5:4 12:F5:4','0:G5:4 4:F5:2 6:E5:2 8:D5:8'],

 ['Funk','Rubber band',1,100,'Dorian, syncopated','0:min7 0:min7 5:7 5:7',
  '0:C5:1 2:C5:1 3:Eb5:2 6:G5:1 7:Bb5:2 10:G5:2 12:F5:1 13:Eb5:3','0:G5:4 6:Eb5:1 7:F5:1 8:G5:2 10:Bb5:2 12:C6:4','0:A5:1 2:A5:1 3:C6:2 6:A5:1 7:F5:2 10:Eb5:2 12:C5:1 13:Eb5:3','0:F5:4 6:G5:1 7:A5:1 8:C6:2 10:A5:2 12:F5:4'],
 ['Funk','Slick',0,104,'Ninth chords, tight','0:9 0:9 5:9 5:9',
  '0:E5:1 1:G5:1 3:Bb5:2 6:G5:1 8:C6:2 11:Bb5:1 12:G5:4','0:D5:2 3:E5:1 4:G5:2 7:E5:1 8:C5:4 12:D5:2 14:E5:2','0:A5:1 1:C6:1 3:Eb6:2 6:C6:1 8:F5:2 11:Eb5:1 12:C5:4','0:G5:2 3:A5:1 4:C6:2 7:A5:1 8:F5:4 12:G5:2 14:A5:2'],
 ['Funk','Sweat',1,96,'Gritty minor groove','0:min7 3:maj 5:7 0:min7',
  '0:G4:2 3:Bb4:1 4:C5:2 6:Eb5:2 8:G5:2 11:F5:1 12:Eb5:4','0:Bb4:2 3:Eb5:1 4:G5:4 8:F5:1 9:Eb5:1 10:Bb4:2 12:G4:4','0:A4:2 3:C5:1 4:Eb5:2 6:F5:2 8:A5:2 11:G5:1 12:F5:4','0:Eb5:2 2:C5:2 4:Bb4:2 6:G4:2 8:C5:8'],

 ['Hip hop','Late bus',1,88,'Mellow, jazzy sevenths','0:min7 8:maj7 3:maj7 7:min7',
  '0:G5:6 6:Eb5:2 8:C5:4 14:Bb4:2','0:C5:6 6:Eb5:2 8:G5:4 14:Ab5:2','0:G5:6 6:Bb5:2 8:D5:4 14:Eb5:2','0:D5:6 6:F5:2 8:Bb4:4 12:G4:4'],
 ['Hip hop','Rooftop',1,84,'Dark, sparse','0:min 0:min 8:maj 7:maj',
  '0:C5:3 3:Eb5:3 6:G5:6 12:F5:2 14:Eb5:2','0:D5:2 2:Eb5:2 4:C5:12','0:Ab5:3 3:G5:3 6:Eb5:6 12:F5:2 14:Eb5:2','0:D5:4 4:B4:4 8:G4:8'],
 ['Hip hop','Vinyl dust',0,90,'Soul sample feel','2:min7 7:7 0:maj7 9:min7',
  '0:A4:2 2:C5:2 4:F5:6 10:E5:2 12:D5:4','0:D5:4 4:B4:2 6:G4:2 8:F5:6 14:E5:2','0:E5:6 6:D5:2 8:B4:4 12:G4:4','0:A4:2 2:C5:2 4:E5:4 8:G5:6 14:E5:2'],

 ['Jazz','Blue corner',0,120,'ii–V–I, swing it','2:min7 7:7 0:maj7 9:7',
  '0:F5:2 2:A5:2 4:C6:4 8:A5:2 10:F5:2 12:D5:4','0:B4:2 2:D5:2 4:F5:4 8:E5:2 10:D5:2 12:B4:4','0:C5:4 4:E5:2 6:G5:2 8:B5:6 14:A5:2','0:G5:4 4:E5:2 6:C#5:2 8:A4:4 12:Bb4:2 14:C#5:2'],
 ['Jazz','Smoke',1,104,'Minor ii–V, late night','2:m7b5 7:7 0:min7 0:min7',
  '0:Ab5:4 4:F5:2 6:D5:2 8:C5:4 12:D5:2 14:F5:2','0:B4:4 4:D5:2 6:F5:2 8:G5:4 12:F5:2 14:D5:2','0:Eb5:6 6:D5:2 8:C5:4 12:Bb4:2 14:C5:2','0:G4:4 4:Bb4:2 6:C5:2 8:Eb5:4 12:G5:4'],
 ['Jazz','Sidewalk',0,132,'Bright turnaround','0:maj7 9:min7 2:min7 7:7',
  '0:E5:2 2:G5:2 4:B5:6 10:A5:2 12:G5:4','0:E5:2 2:G5:2 4:C6:6 10:B5:2 12:A5:4','0:F5:2 2:A5:2 4:C6:6 10:B5:2 12:A5:4','0:G5:4 4:F5:2 6:D5:2 8:B4:8'],

 ['Metal','Iron gate',1,140,'Phrygian, heavy','0:min 1:maj 0:min 10:maj',
  '0:C5:2 2:C5:2 4:Eb5:2 6:D5:2 8:C5:2 10:G4:2 12:C5:4','0:Db5:2 2:Db5:2 4:F5:2 6:Eb5:2 8:Db5:2 10:Ab4:2 12:Db5:4','0:G5:4 4:Eb5:2 6:F5:2 8:G5:4 12:C6:4','0:Bb5:4 4:F5:4 8:D5:8'],
 ['Metal','Black water',1,132,'Harmonic minor, epic','0:min 8:maj 7:maj 0:min',
  '0:Eb5:4 4:D5:2 6:C5:2 8:G5:6 14:Ab5:2','0:Ab5:4 4:G5:2 6:F5:2 8:Eb5:6 14:C5:2','0:D5:4 4:B4:4 8:G5:4 12:F5:2 14:D5:2','0:C5:8 8:G4:4 12:C5:4'],
 ['Metal','Storm',1,150,'Galloping','0:min 10:maj 8:maj 7:maj',
  '0:G5:2 2:G5:1 3:G5:1 4:Eb5:2 6:C5:2 8:G5:4 12:F5:2 14:Eb5:2','0:F5:2 2:F5:1 3:F5:1 4:D5:2 6:Bb4:2 8:F5:4 12:Eb5:2 14:D5:2','0:Eb5:2 2:Eb5:1 3:Eb5:1 4:C5:2 6:Ab4:2 8:Eb5:4 12:D5:2 14:C5:2','0:D5:4 4:B4:4 8:G4:8'],

 ['Pop','Paper planes',0,112,'Catchy, bouncing','0:maj 5:maj 9:min 7:maj',
  '0:G5:2 2:E5:2 4:G5:2 6:E5:2 8:C5:4 12:D5:2 14:E5:2','0:F5:2 2:A5:2 4:F5:2 6:C5:2 8:A4:4 12:C5:2 14:F5:2','0:E5:2 2:C5:2 4:E5:2 6:A5:2 8:A5:4 12:G5:2 14:E5:2','0:D5:4 4:G5:4 8:B4:8'],
 ['Pop','Summer wire',0,104,'Light, long notes','0:maj 4:min 9:min 5:maj',
  '0:C5:2 2:E5:2 4:G5:6 10:A5:2 12:G5:4','0:G5:2 2:E5:2 4:B4:6 10:C5:2 12:E5:4','0:A5:2 2:G5:2 4:E5:6 10:D5:2 12:C5:4','0:F5:6 6:E5:2 8:A5:8'],
 ['Pop','Heartbeat',1,116,'Minor pop chorus','0:min 3:maj 10:maj 8:maj',
  '0:Eb5:2 2:Eb5:2 4:D5:2 6:C5:2 8:G5:6 14:F5:2','0:G5:2 2:G5:2 4:F5:2 6:Eb5:2 8:Bb5:6 14:G5:2','0:F5:2 2:F5:2 4:Eb5:2 6:D5:2 8:Bb4:6 14:C5:2','0:C5:6 6:Bb4:2 8:Ab4:8'],

 ['Post-punk','Concrete',1,140,'Cold, late 70s','0:min 8:maj 0:min 3:maj',
  '0:G5:4 4:G5:4 8:Eb5:4 12:D5:2 14:C5:2','0:C5:4 4:C5:4 8:Eb5:6 14:Ab5:2','0:G5:4 4:G5:4 8:C6:4 12:Bb5:2 14:G5:2','0:Bb5:8 8:G5:8'],
 ['Post-punk','Grey hours',1,132,'Bass-led, falling','0:min 10:maj 8:maj 10:maj',
  '0:C5:2 2:D5:2 4:Eb5:4 8:G5:8','0:F5:4 4:D5:4 8:Bb4:8','0:C5:2 2:D5:2 4:Eb5:4 8:Ab5:8','0:F5:4 4:D5:4 8:F5:8'],
 ['Post-punk','Static town',1,146,'Chiming guitar line','0:min 5:min 0:min 7:min',
  '0:Eb5:2 2:G5:2 4:C6:4 8:G5:4 12:Eb5:4','0:F5:2 2:Ab5:2 4:C6:4 8:Ab5:4 12:F5:4','0:Eb5:2 2:G5:2 4:C6:4 8:Bb5:2 10:G5:2 12:Eb5:4','0:D5:4 4:F5:2 6:G5:2 8:Bb5:4 12:G5:4'],

 ['Punk','Three chords',0,180,'Fast, shout along','0:maj 5:maj 7:maj 5:maj',
  '0:C5:2 2:C5:2 4:E5:2 6:G5:2 8:G5:4 12:E5:4','0:F5:2 2:F5:2 4:A5:2 6:C6:2 8:C6:4 12:A5:4','0:G5:2 2:G5:2 4:B5:2 6:D6:2 8:D6:4 12:B5:4','0:A5:4 4:F5:4 8:C5:8'],
 ['Punk','No future here',1,170,'Minor, angry','0:min 3:maj 8:maj 10:maj',
  '0:G5:4 4:Eb5:4 8:C5:6 14:D5:2','0:Eb5:4 4:G5:4 8:Bb5:6 14:G5:2','0:Ab5:4 4:Eb5:4 8:C5:6 14:Eb5:2','0:D5:4 4:F5:4 8:Bb5:8'],
 ['Punk','Garage',0,176,'Rough, flat seven','0:maj 10:maj 5:maj 0:maj',
  '0:E5:2 2:G5:2 4:E5:2 6:C5:2 8:G5:8','0:F5:2 2:D5:2 4:F5:2 6:Bb5:2 8:F5:8','0:A5:2 2:F5:2 4:A5:2 6:C6:2 8:A5:8','0:G5:4 4:E5:4 8:C5:8'],

 ['Reggae','Island slow',1,76,'One drop, starts after 1','0:min 5:min 10:maj 0:min',
  '2:G5:2 4:Eb5:2 6:G5:2 8:C6:6 14:Bb5:2','2:Ab5:2 4:F5:2 6:Ab5:2 8:C6:6 14:Ab5:2','2:F5:2 4:D5:2 6:F5:2 8:Bb5:6 14:Ab5:2','0:G5:4 4:Eb5:4 8:C5:8'],
 ['Reggae','Sunday yard',0,80,'Sunny, laid back','5:maj 7:maj 0:maj 0:maj',
  '2:C5:2 4:F5:2 6:A5:4 10:G5:2 12:F5:4','2:D5:2 4:G5:2 6:B5:4 10:A5:2 12:G5:4','2:E5:2 4:G5:2 6:C6:6 12:G5:4','0:E5:4 4:D5:2 6:C5:2 8:C5:8'],
 ['Reggae','Roots',1,72,'Deep, minor roots','0:min 8:maj 10:maj 0:min',
  '0:C5:2 4:Eb5:2 6:F5:2 8:G5:8','0:Ab5:2 4:G5:2 6:F5:2 8:Eb5:8','0:D5:2 4:F5:2 6:G5:2 8:F5:8','0:Eb5:4 4:D5:2 6:C5:2 8:C5:8'],

 ['Rock','Highway lights',0,120,'Classic rock, flat seven','0:maj 7:maj 10:maj 5:maj',
  '0:G5:4 4:E5:2 6:D5:2 8:C5:4 12:E5:4','0:D5:4 4:B4:2 6:C5:2 8:D5:4 12:G5:4','0:F5:4 4:D5:2 6:C5:2 8:Bb4:4 12:D5:4','0:C5:4 4:A4:4 8:F5:8'],
 ['Rock','Stone heart',1,112,'Minor with a bright IV','0:min 3:maj 5:maj 0:min',
  '0:C5:2 2:Eb5:2 4:G5:4 8:F5:2 10:Eb5:2 12:G5:4','0:Bb5:4 4:G5:2 6:F5:2 8:Eb5:4 12:G5:4','0:A5:4 4:F5:2 6:G5:2 8:A5:4 12:C6:4','0:G5:4 4:Eb5:4 8:C5:8'],
 ['Rock','Big sky',0,126,'Anthem, climbing','0:maj 2:min 5:maj 0:maj',
  '0:C5:2 2:D5:2 4:E5:6 10:G5:2 12:E5:4','0:F5:2 2:E5:2 4:D5:6 10:F5:2 12:A5:4','0:A5:2 2:G5:2 4:F5:6 10:A5:2 12:C6:4','0:G5:6 6:E5:2 8:C5:8'],

 ['Soul','Sweet talk',0,92,'Smooth, falling sevenths','5:maj7 4:min7 2:min7 0:maj7',
  '0:C5:2 2:E5:2 4:A5:6 10:G5:2 12:E5:4','0:B4:2 2:D5:2 4:G5:6 10:F5:2 12:D5:4','0:A4:2 2:C5:2 4:F5:6 10:E5:2 12:C5:4','0:B4:4 4:C5:2 6:D5:2 8:E5:8'],
 ['Soul','Velvet night',1,84,'Minor ninths, slow jam','0:min9 5:9 3:maj7 7:7',
  '0:G5:2 2:Bb5:2 4:D6:4 8:C6:2 10:Bb5:2 12:G5:4','0:A5:4 4:G5:2 6:F5:2 8:Eb5:4 12:C5:4','0:D5:2 2:Eb5:2 4:G5:4 8:Bb5:4 12:G5:4','0:F5:4 4:D5:2 6:B4:2 8:G4:8'],
 ['Soul','Church steps',0,88,'Gospel, call to the band','0:maj 5:maj 0:maj 7:7',
  '0:E5:4 4:G5:2 6:A5:2 8:G5:4 12:E5:2 14:C5:2','0:C5:4 4:F5:2 6:G5:2 8:A5:4 12:F5:4','0:G5:2 2:A5:2 4:G5:2 6:E5:2 8:C5:4 12:E5:4','0:F5:4 4:D5:4 8:B4:4 12:G4:4'],

 ['Synth-pop','Neon rain',1,118,'80s, arpeggiated','0:min 8:maj 3:maj 10:maj',
  '0:C6:2 2:G5:2 4:Eb5:2 6:G5:2 8:C6:2 10:G5:2 12:Eb5:2 14:G5:2','0:C6:2 2:Ab5:2 4:Eb5:2 6:Ab5:2 8:C6:4 12:Eb6:4','0:Bb5:2 2:G5:2 4:Eb5:2 6:G5:2 8:Bb5:4 12:G5:4','0:D6:4 4:Bb5:4 8:F5:8'],
 ['Synth-pop','Cold signal',1,112,'Cool and distant','0:min 7:min 5:min 7:min',
  '0:Eb5:4 4:G5:4 8:C6:6 14:Bb5:2','0:Bb5:4 4:G5:4 8:D5:8','0:C6:4 4:Ab5:4 8:F5:6 14:G5:2','0:G5:8 8:D5:4 12:Bb4:4'],
 ['Synth-pop','Mirrorball',0,120,'Octave jumps, dancing','9:min 7:maj 5:maj 7:maj',
  '0:A4:2 2:E5:2 4:A5:4 8:C6:4 12:A5:4','0:G4:2 2:D5:2 4:G5:4 8:B5:4 12:G5:4','0:F4:2 2:C5:2 4:F5:4 8:A5:4 12:F5:4','0:G4:2 2:D5:2 4:G5:4 8:B5:4 12:D6:4'],
];

const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
/* "Eb5" -> 75 (C4 = 60) */
export function noteNum(s){const m=/^([A-G])(#|b)?(-?\d)$/.exec(s);if(!m)throw new Error('bad note '+s);return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
/* one idea as data: {g,n,minor,bpm,feel,ch:[{r,q}],mel:[{s,m,d}]} with s in steps from the start (16 per bar), m relative to C */
export function starter(row){const [g,n,mi,bpm,feel,ch,...bars]=row;const mel=[];
 bars.forEach((b,i)=>b.trim().split(/\s+/).forEach(t=>{const [s,nm,d]=t.split(':');mel.push({s:i*16+(+s),m:noteNum(nm),d:+d})}));
 return {g,n,minor:!!mi,bpm,feel,prog:ch,ch:ch.split(' ').map(x=>{const [a,b]=x.split(':');return {r:+a,q:b}}),mel}}
export const GENRES=[...new Set(STARTERS.map(r=>r[0]))].sort((a,b)=>a.localeCompare(b));

/* Song starters: two of the ideas above made into a ~30 second song (verse + chorus), on a genre's drums and band.
   [name, genre (label), drum genre in the app, bpm, verse idea name, chorus idea name] */
export const SONGS=[
 ['Coming home','Ballad','Pop',72,'Long road home','First light'],
 ['Open window','Ballad','Lo-fi',68,'Open window','Heartbeat'],
 ['Back porch','Blues','Blues shuffle',92,'Back porch','Rail yard'],
 ['Cold water','Blues','Minor blues',66,'Cold water','Smoke'],
 ['Gravel road','Country','Pop',112,'Dust and gravel','Two-lane highway'],
 ['Porch swing','Country','Shuffle',96,'Porch swing','Church steps'],
 ['Night drive','Dance','House',124,'Night drive','Pulse'],
 ['Glass floor','Dance','Disco',122,'Glass floor','Mirrorball'],
 ['Harbor','Folk','Pop',96,'Morning fields','Harbor song'],
 ['Rubber band','Funk','Funk',100,'Rubber band','Sweat'],
 ['Late bus','Hip hop','Boom bap',88,'Late bus','Rooftop'],
 ['Vinyl dust','Hip hop','Lo-fi',84,'Vinyl dust','Sweet talk'],
 ['Blue corner','Jazz','Bossa nova',116,'Blue corner','Sidewalk'],
 ['Iron gate','Metal','Double kick gallop',140,'Iron gate','Storm'],
 ['Paper planes','Pop','Pop',108,'Summer wire','Paper planes'],
 ['Concrete','Post-punk','Post-punk',140,'Grey hours','Concrete'],
 ['Static town','Post-punk','Post-punk',146,'Static town','Cold signal'],
 ['Three chords','Punk','Punk',176,'Garage','Three chords'],
 ['No future here','Punk','Punk',170,'No future here','Heartbeat'],
 ['Island slow','Reggae','Reggae',76,'Island slow','Roots'],
 ['Big sky','Rock','Rock',120,'Highway lights','Big sky'],
 ['Stone heart','Rock','Rock',112,'Stone heart','Black water'],
 ['Velvet night','Soul','R&B',84,'Velvet night','Late bus'],
 ['Neon rain','Synth-pop','Electro',116,'Cold signal','Neon rain'],
];
export const idea=n=>{const r=STARTERS.find(x=>x[1]===n);if(!r)throw new Error('no idea '+n);return starter(r)};
/* bars per section so the whole song is about 30 seconds: 4, 8 or 12 */
export const secBars=bpm=>Math.max(4,Math.min(12,Math.round(30*bpm/240/2/4)*4));
/* each starter's own band (Dary 20 Dec: starters kept the instruments of the last song instead of their own). bass, rhythm guitar, keys, lead.
   Rock, punk, metal and post-punk starters keep their genre's approved sound, so they are not listed. Recorded instruments only. */
export const SINST={
 'Coming home':{bass:'Finger bass (round, soft touch)',gtr:'Acoustic steel',ep:'Grand piano',harp:'Strings section'},
 'Open window':{bass:'Fretless',gtr:'Nylon',ep:'Rhodes-style',harp:'Flute'},
 'Back porch':{bass:'Finger bass (round, soft touch)',gtr:'Recorded hollow-body',ep:'Upright piano',harp:'Harmonica'},
 'Cold water':{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body crunch',ep:'Tonewheel organ (blues)',harp:'Humbucker lead guitar (LP-style)'},
 'Gravel road':{bass:'Finger bass (round, soft touch)',gtr:'Acoustic steel',ep:'Upright piano',harp:'Steel guitar'},
 'Porch swing':{bass:'Upright',gtr:'Recorded hollow-body',ep:'Upright piano',harp:'Slide guitar'},
 'Night drive':{bass:'Finger bass (round, soft touch)',gtr:'Single-coil quack (S-style)',ep:'Rhodes-style',harp:'Vibraphone'},
 'Glass floor':{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body single-coil',ep:'Wurlitzer',harp:'Violins (section)'},
 'Harbor':{bass:'Upright',gtr:'Acoustic steel',ep:'Concert harp',harp:'Violin'},
 'Rubber band':{bass:'Slap',gtr:'Single-coil quack (S-style)',ep:'Clavinet',harp:'Trumpet'},
 'Late bus':{bass:'Finger bass (round, soft touch)',gtr:'Clean electric',ep:'Rhodes-style',harp:'Tenor sax'},
 'Vinyl dust':{bass:'Upright',gtr:'Nylon',ep:'Wurlitzer',harp:'Trumpet (Harmon mute)'},
 'Blue corner':{bass:'Upright',gtr:'Nylon',ep:'Rhodes-style',harp:'Flute'},
 'Paper planes':{bass:'Finger bass (round, soft touch)',gtr:'Acoustic steel',ep:'CP80',harp:'Single-coil lead guitar (S-style)'},
 'Island slow':{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Drawbar organ',harp:'Trombone'},
 'Velvet night':{bass:'Finger bass (round, soft touch)',gtr:'Recorded solid-body clean',ep:'Rhodes-style',harp:'Soprano sax'},
 'Neon rain':{bass:'Finger bass (round, soft touch)',gtr:'Single-coil (S-style)',ep:'Mellotron strings',harp:'Mellotron flute'}};

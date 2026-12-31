# Pulse 16 sound audit

This is the permanent record of every sound check. **Read it before any sound work** so nothing is redone, and add a dated entry at the top of the log whenever a sound changes or Dary gives feedback.


## Rules that apply to every sound

- Recorded instruments only. No synth, oscillator or General MIDI fallback, ever: a sound that cannot load stays silent and says so (Dary, 13 Dec 2026). `node tools/no-synth-check.mjs` (part of `npm run check`) must pass before every merge.
- Never remove or change existing features, settings or saved work unless Dary asks. `node tools/ui-guard.cjs` must pass.
- Free libraries only (CC0, CC BY, public domain). Any NC licence is flagged here.
- Brand names only where the recording really is that instrument; otherwise "-style".

## How a sound is checked

1. The app runs in headless Chromium (muted) with only that part on, A minor, 92 BPM, Blues shuffle, and the part's own amp from its catalogue entry.
2. The master output is recorded for 10 s with a MediaRecorder tap on the master node (scripts were in /tmp/t: `audit.cjs`, `an.py`, `lv.py`; rebuild them from this description if needed).
3. Measured per sound: gated rms (frames above -55 dBFS), peak, spectral centroid, energy below 120 Hz, 2-5 kHz, above 6 and 10 kHz, sample jumps above 0.25 (clicks or clipping), load failures, refused instruments, page errors. Spectrograms are checked by eye for pitch glides, aliasing and clicks.
4. Levels: every sound is brought to its part's median level with `SNDLVL` in `src/main.js` (dB). Within 3 dB of the median it keeps its old value. A renamed sound that now plays the same recording as another copies that sound's value.

Limits: the cloud cannot reach huggingface.co, so the Highland bagpipe can only be judged on Dary's PC. Measurements come from random melodies, so expect about ±2 dB.

## Log

### 27 Dec 2026: the guitar picks one string at a time (Dary on clip 98: "det spelas med arpeggio istället för en sträng i taget")

- **What was wrong in Maustetytöt.** The guitar in the original picks one string per eighth: A3 C4 A3 C4 through bars 1 and 2, G3 B3 G3 B3 through 3 and 4. The chord rings on under it, so the reading of what sounds found the whole chord at every eighth, and we struck two to six strings each time, some thousandths of a second apart.
- **What was done.** `picked` in src/strum.js: at every stroke it measures which strings get louder at that very moment, and only those are played (two at most). The figure that comes back after a beat, two beats or a bar decides where a stroke is hard to hear. A string as strong an octave below is the string, the upper one its overtone. Stretches where four strings or more are struck together are still strummed as before, and synths read in eighths are not touched.
- **Checked.** Bars 1 to 4 and 7 to 9 of the acoustic guitar are the same strings as measured in the original, stroke by stroke. Acoustic guitar 1136 notes became 351, the guitar with the flanger 541 became 151. The flanger guitar is hard to separate, so some of its strokes are still a guess. tools/strum-check.mjs has a made-up picked guitar (right string, one at a time) and a made-up strummed one (stays a chord).

### 27 Dec 2026: the tune, note by note (Dary: "97 med synth men var noga att spela melodin rätt nu missar den lite")

- **What was wrong in Maustetytöt.** 56 notes checked against the separated synth, eighth by eighth. Right pitch in 82 % of the moments; short notes missing (C5 before the B4 in bar 2, every D5 on the fourth beat from bar 40), notes that started an eighth late or early, one overtone taken for a note (B6), and 3 s of singing that leaked in and was played as tune in bars 21 to 25.
- **Why.** Every pitch was read on its own. Now (`src/tuneline.js`) one line is followed through the whole track: a note counts by its own tone and its overtones together, what has just been struck counts more than what still rings, a short weaker return to the tone before is its echo, and notes with silence round them are not the tune. Where the split lets a note in late, it starts on the eighth it belongs to, if the player keeps to the eighths.
- **Result.** 51 notes, right pitch in 90 % of the moments, no leaked notes. Most of what is left is octave overtones at the start of a note and echoes. The figure is measured on the separated track, so it says nothing about what the split itself has lost.
- **Loudness.** The oscillators and the clear start already add about 6 dB, so the synth melody is no longer raised by another 6. Same loudness as in clip 97.
- **.mid files** now carry the rebuilt sounds and the band's tone too, so a saved .mid sounds the same when it is opened in Pulse 16.

### 27 Dec 2026: Onelissin kaansa, the known faults in the reading (Dary: "enkelt för dig är att bara härma det som spelas")

- **The bass one bar early at 0:43.** The rhythm is voted for a whole part, and the bass comes in with its eighths one bar later than the rest. Bars at the ends of a part where nothing is struck now hold their note as long as it sounds. The same fault at 2:28 is gone too.
- **The fast synth line, and "other".** Read note by note they were a blur of long notes. Where a synth goes in eighths for six bars or more, every stroke is now read with the pitches it has itself (`pulsed` in `src/strum.js`). Likeness to the track (semitone picture without its average colour, 1 = the same): synth .38 to .42 and .53 to .67, other .28 to .44 and .24 to .46, "other" in Maustetytöt .21 to .36.
- **Thirds.** Of the three strongest pitches in every bar of the keyboards, 95 % are played.
- **Still weak:** the likeness figures are far from 1. The busiest bars are followed in rhythm and harmony, not in every inner voice.

### 27 Dec 2026: The melody on an instrument of its own, distinct synth notes, and the song synth (Dary on clips 92 to 96: "för mycket echo", "tonerna glider in för mycket i varandra", "96 ok so far, bygg synth", "melodin ska spelas högre och av en orgel eller synth")

- **The melody.** The split had put Maustetytöt's instrumental melody in "synth", which takes turns with "piano" and "plucked". It was joined with them as one guitar and strummed along. Now a track that holds a tune (one note at a time, moving, most of what is heard above middle C) is kept apart and read as a line. It is played 6 dB louder than in the recording, by a synth, by the recorded Hammond organ or by its own sound: a choice in step 4 of the guide.
- **"Echo" in the synth** was no effect: notes hung on at full strength where the recording falls 4 to 5 dB a second. The fall is now measured over the whole note (`timbre.fall`).
- **Notes running together.** They began soft and ended late. With oscillators under it, a note now opens bright and settles in a fifth of a second (`snap`), rings out in 40 ms, and ends where its overtones fall silent in the track (`trimEnds`).
- **Movement.** In the recording the brightness swings most at 0.57 times a second, by 4.2 dB; the rebuilt sound swung 2.5 dB. A slow filter and a few cents of pitch give 3.9 dB (`timbre.mod`).
- **The song synth (src/songsynth.js).** Picked by hand under Instrument, Song synths, on any part of any song, with Fatness, Drive, Movement and Note length on the card, heard from the next note. "Save as a synth" keeps a sound on this computer. No genre, preset or band member uses it. The one that comes with the app is made of plain saws, not from any recording.

### 27 Dec 2026: Fuller sound and the right balance for WAV songs (Dary on clips 84, 89, 90 and 91: "lite tunn synth, skulle behövas lite oscilator", "musikstämman för svag", "mer och lite råare sound, ett uns dist")

- **Why the synth was thin.** The recording's synths are wider than they are deep: from 320 Hz the difference between left and right is as strong as or stronger than what they share (side against middle -1 to +6 dB). The rebuilt sound was nearly mono (-7 to -18 dB). The width was measured without its sign, so sides turned against each other counted as alike. Now it is measured with its sign in three regions of pitch (`timbre.side`): side against middle is within 1 to 3 dB of the recording.
- **Oscillators (`timbre.osc`).** Under a synth's rebuilt sound: six saws out of tune with each other (up to 14 cents), in the track's own colour, a soft octave below, and an overdrive on each note. On by itself for what is called a synth or sounds like several oscillators, never for strummed or struck sounds. Oscillators and Drive are sliders per track in the guide, step 4.
- **Why the music was weak.** The singing was 1.4 dB too loud against the rest, and the guitar lacked up to 7 dB above 3 kHz. Singing split from the recording is now set to exactly the recording's own balance. `src/settle.js` plays the rebuilt sound, lays it beside the track, and corrects level and colour per half octave.
- **Measured, the whole guitar in Maustetytöt, new against original:** -1.2 -0.8 0 +0.8 +0.8 +0.2 dB from 80 Hz to 8 kHz (was -1.6 to -6.9). Strength of each stroke follows the original (correlation .84, spread 4.0 against 4.3 dB). The ringing between strokes is within 1 dB.

### 27 Dec 2026: Strummed guitars in WAV songs are read stroke by stroke (Dary on clip 88, Maustetytöt: "gitarren spelar lösa ackord den skall spelas strumming i takt")

- **Cause.** The guitar strums steady eighths, down and up. The reader follows each note for as long as it sounds, so eight strokes on one chord became one or two long chords: the rhythm was gone. The split had also put the attacks in "acoustic guitar" and "strings" and the ringing part in "piano", "plucked" and "synth".
- **Fix, for every song (src/strum.js).** Where a track goes in eighths in most of its bars, on chords that stay, the strokes are read first: when, how hard, down or up. Then the chord the hand holds, and every stroke plays it: down from the low string, up from the high one, 8 to 16 ms across the strings, in time with the song's beat (at most 18 ms from it). A track that pulses with the same hand on the same chords follows the same strokes. An eighth hidden by a drum is filled in when the chord sounds on; a silent one stays a rest. Bars without strumming keep the notes as they were read.
- **Sound.** The strokes' own dying away in three regions of pitch, and the scrape of the pick, are measured from the track and made part of the rebuilt sound.
- **Measured, 32 bars, how much the sound rises at each eighth, original against new:** 72 57 46 59 39 65 43 61 against 77 50 37 58 41 60 37 55. Between the eighths about the same as the original (27 against 24). Known: 3 to 8 kHz is still 7 dB weaker than in the original.
- **Not touched:** Onelissin kaansa has no strummed track (synths, organ), its notes come out exactly as before. Tests: `tools/strum-check.mjs` (held chords and a tune are not taken for strumming).

### 27 Dec 2026: The guitar with a flanger that went missing (Dary on clip 86, Maustetytöt: "86 är ganska ok men saknar en gittar med flanger som finns i början")
- Where it went: the split broke one guitar in pieces. Its chords were on "piano" for the first 7 s, then on "plucked" to 0:14, and its single notes and overtones on "synth". Each piece got a weak, still sound of its own, so no guitar was heard although nearly all its notes were there.
- Now `src/playtrack.js` joins tracks that take turns: one stops or starts where the other starts or stops, clearly more often than by chance (piano and plucked 0.26, piano and synth 0.23 above chance; limit 0.2). In Onelissin kaansa the highest pair, 0.21, was joined already because it plays the same notes; the rest are at most 0.15. The margin is small: three songs only.
- A clearly struck sound now loses its bright part first, as a string does (`fade` in `src/ownsound.js`: three regions of pitch, five moments). Only where it is clearly struck: the sounds of Onelissin kaansa are unchanged.
- Flanger: a tick for each track in guide step 4. The speed and width are matched to how much and how fast the overtones wander (`src/sweep.js`). **This is a match, not a reading**: anything from 0.4 to 1.1 sweeps a second fits this guitar almost equally well, so there is a slider for the speed, and the same matching also "improves" tracks that have no flanger (35 to 70 %), so the app cannot tell by itself whether there is one. Two other methods (following the comb, common pitch wander) gave no safe answer either: do not repeat them on separated tracks.
- The guide now says when a track is not played at all, when a track is a piece of another, and from where to where something clearly heard is missing.
- Checks: `tools/tracksplit-check.mjs`, `tools/alltracks-check.cjs` (37).

### 27 Dec 2026: A WAV song as notes, only the singing stays a recording (Dary: "målet är att bara sången är kvar från wav och alla övriga instrument spelas som midi")
- Reading (`src/playtrack.js`, `trackread.js`, `tonefit.js`): the first reading gives the tone of the track, then every moment is put together from that tone at every pitch (non-negative fit). A held chord stays one note instead of many short ones, and overtones are not taken for notes. Tracks that play the same notes are joined: in Onelissin kaansa "electric guitar" and "strings" are one synth (likeness 0.74, all other pairs under 0.33).
- Sound (`src/ownsound.js`): the song's own sound is rebuilt, not replaced: 40 overtones per pitch, left and right, how wide a line is (chorus), start, fade, ring-out, and the bell-like lines between the overtones (ring modulation, FM) where most notes have them in evenly spaced rows. 4 to 24 KB a part, saved in the song. Nothing of the recording is played. A track that holds two sounds one after the other becomes two parts, found by itself (intro 0:00 to 0:15, the bright lead from 0:16).
- Onelissin kaansa, how much of a track's sound its notes account for: lead 89 %, synth 92 %, organ 96 %, "other" 71 %. The guide says "read well" from 80 %, else "read in part". Spectrum per semitone against the original, whole song: 0.76. The bell-like lines took the intro from 0.76 to 0.81.
- Recorded in the app against the original, 126 s in pieces of 8 s, levels matched, eight frequency bands: mostly within 2 dB from 0:16; weakest 1 to 8 kHz at 2:54 to 3:18, 3 to 5 dB under. Intro 0:00 to 0:08: 2 to 8 kHz 6 to 8 dB under.
- Known faults: the band's bass starts its eighth notes one bar early at 0:43; the intro's high tones do not fade as softly as in the original; "other" misses about a third.
- MuScriptor (medium, its licence allows private use only) run once on Dary's computer on the whole song: 989 s for 40 of 42 pieces, all synths, organ and guitar as one "distorted electric guitar", nothing above G5. Its 1865 notes account for 36 % of the sound of those tracks, ours (1832) for 49 %; notes with a clear base tone 91 % and 95 %. Not used. It took half the processor while Dary was playing: never run such things there without asking.
- Disk: a full split is kept as FLAC (about 0.1 GB a song instead of 0.6), and "Remove the split tracks" in the guide's last step takes it away when the song is recorded. The user's own file is never touched.
- Found on the way: changing one track in the guide made the drums and bass lose the tone they had taken from a short recording. Fixed.
- Clips 84 and 85. Not judged by Dary yet. No genre, preset or band part uses the rebuilt sounds.

### 27 Dec 2026: Which instrument is on a separated track (Dary: "du får lära dig hur riktiga instrument låter")
- The split names its tracks, and is often wrong: the intro of Dary's "Onelissin kaansa" is a synth, the split says electric guitar. `tools/stems/instrument_id.py` now listens to every track too. YAMNet's fingerprints and one linear layer over 13 instruments, taught with about 15 000 pieces of real music (OpenMIC-2018), phrases made of notes from about 880 instruments and synths (NSynth), 8 400 parts taken out of made-up songs with an imperfect mask, and 9 pieces of 100 s that the app's own model really separated.
- Measured only on songs and instruments that were not in the teaching: single instruments right 64 to 66 %, 83 % where it is over 0.7 sure; 98 separated tracks: where the split and the listening agree (0.75) 30 of 30 were right, 68 were left as "Not sure". The limit was chosen on the same 98 tracks, so expect somewhat less.
- A name is never changed by the listening alone: where it disagreed with the split it was wrong as often as right (1 of 2). The guide says "Not sure" and lets the user pick; a synth is always one of the choices.
- What the user picks or types is kept on the computer (`taught.json` in the split cache) and a very similar track in the next song gets that name. The two halves of one track are 0.85 or more alike in most cases, tracks of other songs mostly under 0.75.
- Dary's three songs: one track sure ("organ" in Onelissin kaansa), 14 "Not sure", the intro track among them.
- Pitfall: the fingerprints must be on the scale of the 8-bit YAMNet (-128 to 127). In plain numbers everything was called "synth", with full certainty.
- The scripts for the teaching are in the project files: `pulse-16/instrument-id/`.

### 26 Dec 2026: Rock guitars in tune, and their licks stay in a minor key
- Dary on a whole song with the Rock band: "den distade gitarren spelar falskt efter tonartshöjningen". The song goes from C minor to C# minor.
- Tuning: the amp-captured studio guitars (`gtrcrunch`, `gtrclean`, 296 files) were rendered from the black and green recordings before those were measured, and `play()` had no table for them. Same method as 25 Dec: crunch up to 28 cents sharp (F#2 +28, F2 +19, G#3 +15), clean -8 to +17. Both are now in `src/guitartune.json`. Chord tones in the song: median 10 cents sharp, middle 80 % 1..18, now 0 and -4..5.
- Licks ("Rock studio"): the pentatonic lick of every 4th bar is built on the chord's root, so on the sixth chord of a minor song it had a flat seventh outside the key (G over A in C# minor). In a minor song each lick note now moves to the nearest note of the key. Major songs keep the bluesy notes as approved.
- Not changed in the app: on E and F the chord is played as a close triad on the lowest strings (E2 G#2 B2), an octave below the Eb chord, and sounds muddy with drive. In Dary's song the guitar was recorded with E an octave up.

### 25 Dec 2026: All instruments, every sound of the app from one list (Dary: "jag vill kunna lyssna på alla instrument i en lista")
- Tools > All instruments plays a short phrase on every sound: 140 recorded instruments, 17 kits and drum machines, 15 Volca Drum-style kits, the synths and your own sounds. It has channels and players of its own (main.js HEAR), past the mixer, and changes nothing in the song.
- `ALL=1 node tools/soundlist-check.cjs` clicks through all of them and measures each. 25 Dec: 246 of 247 heard. The Highland bagpipe could not be tested, the cloud cannot reach huggingface.co.
- Levels in that window only: mean level went from -5 to -38 dB apart to about -20 dB each (`src/soundlist-levels.json`, made by `tools/soundlist-levels.cjs`); sharp sounds stop at a peak of 0.9. `SNDLVL`, the levels in the band, is untouched.

### 23 Dec 2026 (4): Tubular bells and Glockenspiel play every note
- Through smplr's Versilian player both faded to silence after notes outside their recorded range (bells C4-F5, glockenspiel G5-C8 in the library's keys): in the sweep Tubular bells A3-E4 were silent and Glockenspiel went quiet above D4, and going down the scale each bell came softer.
- Keys now play them with the app's SFZ player from the same files (smpldsnds' VCSL mirror, `sfzExt:'ogg'`), every note folded by octaves into the range the instrument has (`fold`), and the player now reads velocity crossfades (`xfin_*`/`xfout_*`, used by the glockenspiel). Lead keeps its own bells and glockenspiel (lead engine).
- After: Tubular bells sd 1.2 dB, Glockenspiel 2.3, no gaps. SNDLVL Keys: Tubular bells 8.0 -> -3.5, Glockenspiel 8.5 -> 6.0 (median kept within 1.6 dB of before).
- Clip: pulse-16/instruments-dec23/9 (Tubular bells, every note).

### 23 Dec 2026 (3): Upright piano = Knight upright (VCSL, CC0)
- The old Upright piano (VCSL "Upright Piano, Yamaha" via smplr) is only sampled on C and G, so most notes were stretched up to 4 semitones; sweep: steps of -11 dB (E5) and +13 dB (A#5), two files missing on the mirror (G6).
- Now VCSL "Upright Piano, Knight" (sampled by Simon Dalzell of Ivy Audio, CC0): every whole tone A0-C8, two strengths, release noises. File tags are an octave low (A-1 = MIDI 21, measured). `tools/knight-piano.py` cuts each note where it has died 54 dB down (max 10 s low, 8 s middle, 5 s top), Opus 96 kb/s stereo, 9.3 MB in public/samples/knight, and writes knight.sfz with a per-note volume from the same evening-out rule as src/levels.js. Played by src/sfz.js (sfzAll).
- Sweep after: level sd 5.7 -> 2.0 dB, no jumps, median -34.4 (was -34.0, SNDLVL kept), soft to hard about 15 dB. Blues shuffle (the start genre) uses it through the Chicago blues rig.
- Clips: pulse-16/instruments-dec23/7 (Blues shuffle, piano and drums), 8 (every note).

### 23 Dec 2026 (2): every note as loud as its neighbours
- VSCO 2 CE has only a soft take of some notes, and some notes are simply recorded louder: in the sweep the string tremolo had B1 28 dB and F#3 22 dB under their neighbours (heard as holes at A#2-C#3 and F4-G4), Horns (brass section) stepped -13/+11 dB, pizzicato violins up to 16 dB, oboe, harmonica and clarinet 7-10 dB.
- New `src/levels.js`: loud() = rms of a recording's first 0.8 s (frames within 20 dB of its loudest), evenOut() = gain per recording that removes its step from the instrument's own line (line fitted again without the notes that step out by more than 6 dB; slope at most 0.15 dB per key, so the register balance stays; at most 24 dB). Used for every VSCO sampler in main.js (Keys, Voices and every slot that plays VSCO) and in the lead engine (`src/lead.js`: sustained notes and each strength of the short notes), which also serves song orchestra parts.
- After: String orchestra (tremolo) sd 6.9 -> 2.2 dB and no gaps, Violins (tremolo) 5.9 -> 2.3, Violin (pizzicato) 7.1 -> 2.4, Violins (pizzicato) 4.4 -> 2.6, Horns (brass section) 8.4 -> 5.4 (range slope left), Chamber strings 5.0 -> 3.0, Oboe 2.7 -> 1.0, Harmonica 3.1 -> 1.4. Median levels moved by at most 2.8 dB (Horns), so SNDLVL is unchanged. Clarinet E5-G5 and the high legato violins only differ in their first 300 ms (slower attack in the recording); the held level is even.
- Clips: pulse-16/instruments-dec23/5 (string tremolo, every note), 6 (Horns, every note).
- Next: Tubular bells and Glockenspiel fade out after notes outside their recorded range (smplr Versilian), Upright piano (VCSL Yamaha is only sampled on C and G).

### 23 Dec 2026: every note of every recorded instrument (Dary: "optimalt ljud på alla instrument")
New check: each recorded sound plays every semitone of its part's range (bass E1-C4, guitar E2-G5, keys A1-C7, lead C3-E6, voices A2-G5) at one strength, then seven strengths on one note, alone and muted in headless Chromium. Per note: level of the first 300 ms, pitch (harmonic-sum estimate, cents), silent notes and level jumps of 4.5 dB or more between neighbouring keys. Scripts (rebuild from this): /tmp/t/sweep.cjs (uses `__p16.openState` to switch every other part off after the genre loads, and `__p16ideasApi.playEv`), /tmp/scr/sweep.py.
Found and fixed (PR for this entry):
- **Every Growlybass sound played an octave too low** since it was added (Jazz bass, Jazz bass gritty/rock/punchy, Blues bass warm/Chicago, Slap, Fretless; 18+15+7 genre, preset and starter uses). Karoryfer names these files an octave above their pitch (`a2` = 55 Hz). The bass's low E sounded at 20 Hz, under what speakers play, so these basses were mostly rumble. `src/jbass.js` ROOTS now 12 lower. Blues shuffle: energy 20-40 Hz -7 dB, the notes now sit where the Black And Blue basses and the upright are.
- **Wurlitzer, CP80, Pianet and Clavinet came from a broken copy** (smpldsnds' Opus conversion of Greg Sullivan's E-Pianos): Pianet/Clavinet C5 strong layer starts 4 s in and is 34 dB down, so B4-D5 were silent at normal strength; CP80 B1, D3, C5, A#5 and Pianet F3 lost the first second; one Wurlitzer file is cut. smplr also plays the release-noise regions as notes. They now play the original FLAC library (sfzinstruments/GregSullivan.E-Pianos, CC BY 3.0) through the app's own SFZ player (`sfzAll`: five notes first, the rest in the background). The player now reads `set_hdcc` knobs and `amp_veltrack_oncc`, so these pianos answer to how hard you play (about 16 dB from soft to hard; before they were flat). Levels at strength 0.8 within 1 dB of before, so SNDLVL is unchanged.
- **Rhodes-style notes were silent the first time** they played (only five notes are fetched up front, others on first use). The SFZ player now plays the nearest loaded note, retuned (at most 7 keys away), until the real one arrives (`near`, melodic libraries only).
- Measured fine: Black And Blue basses, Rock bass, tonewheel and Hammond organs, Mellotron guitar, Banjo, Mandolin, Zither (folds into its range on purpose), guitars within ±16 cents.
- Still to do in this pass: Upright piano (two files missing on the mirror, +-11 dB steps at E5/A#5), Horns (brass section) (A2 -13 dB, G#4 +11 dB), contrabass bowed/pizzicato (up to 12 dB steps), Grand piano (7 dB at C#2), the lead and voices sweep.
- Clips: /mnt/project-files/pulse-16/instruments-dec23/ (1 Blues shuffle with Blues bass, 2 Pianet every note, 3 Rhodes every note, 4 Funk with Wurlitzer and Jazz bass punchy; a = before, b = after).

### 23 Dec 2026: a WAV song as clean MIDI with good instruments
- Dary: "att kunna spela upp en låt från en wav fil och få den i midi med bra instrumentering".
- `src/wellplayed.js` (pure, no browser parts): beat grid that follows tempo drift (dynamic programming), straight or triplet, evidence per grid step, bars that repeat vote together, chords read twice from the notes (readChords) and used as a hint, bar 1 moved to where the chords fit, overtones removed, own drum reader (kick, snare, hats, crash). Picks a recorded instrument per track (pickSounds, a rule of thumb) and carries over most of the recording's balance. The worker hands over raw posteriors (`raw`).
- Measured on 4 of our own library songs rendered with FluidR3 and split with BS-RoFormer SW, 36 s each, F1 at 50 ms, before -> after: bass 77-86 -> 85-100 %, guitar 66-87 -> 75-85 %, kick 62-100 -> 99-100 %, snare 0-1 -> 96-100 % (brushed 16ths on the snare: 23 %), cymbals 54-91 -> 90-99 %; the chord of every bar right in the bars compared. Test songs are General MIDI renders, so real recordings score lower. The organ's sub-octaves count as wrong notes.
- Quick split (htdemucs) could not be run in the cloud; it was imitated by adding guitar + piano + other from the 6-track split.
- Limits: 4/4 only, one steady kind of beat per song (straight or triplet), toms are not told apart, soft brush or ghost notes are missed.
- The guide's old ways (backing, note by note) are unchanged; Load audio in Play a song uses the new reading when the song can be split.

### 25 Dec 2026: WAV guide, one click starts and the next stops
- Dary: a click only marked the Listen button and Space started the sound ("klick på knappen ska starta och stoppa lyssningen"). The click had played the silent last second (fixed just before), and Space started the app's own song. Now every listening button in the guide starts on the first click, says Stop while it sounds, and stops on the next; Space does the same. A part's notes are sent a little ahead at a time, so they stop at once. tools/listen-check.cjs covers it with real mouse clicks.

### 25 Dec 2026: WAV guide, Listen was silent
- Dary: "inget ljud från listen", "drums och base tysta" (step 2). With no notes read yet, every Listen started one second before the end of the song. Now a split track starts where it really plays, and a part at its own first note. tools/listen-check.cjs: 0 of 4 tracks heard before, 4 of 4 now.

### 25 Dec 2026: WAV song, the intro melody sings
- Dary on clips 15 and 16: "alldeles för plonkig gitarr". Measured on nine held notes: in the recording a note stays within about 5 dB for a second, up to the next one. Ours had 20 dB between struck and quiet moments, stopped 0.1-0.3 s before the next note, was picked hard on the strong notes, and 1-4 kHz was 5-10 dB too strong.
- New lead sound "Soft lead guitar (singing)" (glide.js kind `sing`): the softest picking of the black guitar (Karoryfer, CC0), 35 ms rise, lowpass 2.4 kHz, a gain that follows the recording's own decay upwards (at most 14 dB, like a sustain pedal) and one quiet echo after 0.36 s. Held notes now stay within 3 dB for a second; 1-4 kHz within 3 dB of the recording.
- `melody` holds every note until the next one (at most a bar), and its strength varies less. Volume 78.
- The picked guitar is unchanged since clip 13. In the intro it is still about 4 dB brighter at 2-4 kHz than the recording's track. Clips 17 and 18.

### 25 Dec 2026: WAV song, the melody in the intro
- Clip 13 approved by Dary ("13 är bra"), PR 297 merged. Missing after it: a second instrument in the "other" track, which carries the melody in bars 1-7, before the singing (F5 E5 .. B4, F5 E5 B4, A4 D5, G4 E4). In the verse it is only faint.
- `melody` (src/wellplayed.js): over picked chords, notes that ring clearly above the hand's strings and are at least twice as strong as that string's own overtone usually is; kept only as a phrase, and only in bars where nobody sings. It becomes its own part, "Second instrument (melody)", on Second lead with the recorded Clean lead guitar.
- The part has no track of its own, so songtone.js does not match it; its strength is read from the notes.  A few short notes in fast runs are missed (bar 1: C5 on 3&).
- The guitar's silence in bar 27 is in the recording too (its track falls to -50 dB). Clips 15 and 16.

### 25 Dec 2026: WAV song, a picked guitar is picked
- Dary on clip 12: "byter ackorden på fel ställe och det låter som att det ibland är två ackord samtidigt", and on clip 11: "det ska inte vara strumming utan en sträng i taget".
- The guitar in the recording alternates two strings in the verse (A3 C4 A3 C4, G3 B3 G3 B3) and picks patterns in the chorus (C3 . E4 C4 G3 E3 G3 E4). The round before struck every sounding chord tone together, which made it strummed. A second instrument in the same split track (D3 and A3 in bars 20-22) was mixed into those chords: E minor became G, F got a D.
- `isPicked` (src/wellplayed.js) tells the two apart: the strongest string changes from start to start (.90 of the time here, .47-.65 in strummed bench parts) and is clearly the surest (second string at .70 of it, against .77-.98). `picked` then plays one string per start, chosen from what is heard there and at the same place in the bars most like it. A string rings on inside its own chord only. A change an eighth before the bar line is followed when it is heard (bars 29 and 33).
- Bass: a string with its fifth ringing was read as the fifth (D for G in the A minor bars). The root is taken when it is at least half as strong in the recording.
- Strummed parts keep `strokes`. Bench: guitar 87 / 84 / 71 %, bass 85 / 89 / 100 / 100 %, unchanged. Clips 13 and 14.
- Still missing: the other instrument's line in the verse, and the guitar in bars 26-27.

### 25 Dec 2026: WAV song, chords in tune and the song's own drum pattern
- Dary on clips 9 and 10: "lite odistinkt i ackorden, låter på gränsen till falskt, sen är trummorna väldigt stereotypiska".
- Tuning: every black and green guitar recording (376 files) measured against equal temperament, harmonics 1-6, 30-900 ms after the pick. Hard-picked notes were up to 22 cents sharp (Ab3 +19, A3 +17, G3 +12) while A2 was 4-8 flat, so a chord could be 20 cents apart. The stronger beat 1 of the round before used more of those. `src/guitartune.json` holds the cents per file and `play()` in glide.js takes them off: this also tunes these guitars in the rest of the app. In the song: mean +9 to +1 cents, chord notes from -0/+18 to about +-5. The finger bass is within about 8 cents above E1 for most notes and is not changed.
- Chords: single notes that alternated are now struck together when both sound in the recording, a tone a step beside the chord goes unless it is clearly the played one, and no tone hangs over into a chord it does not belong to (`strokes`).
- Drums: we played a kick on 2 and 4 and stray snares on kicks. The snare in this song is deep (80-130 Hz) and read as a kick too. Energy at 50-65 Hz tells them apart (24 against 2): the pattern is now kick on 1, 1&, 2& and snare on 2 and 4, as recorded.
- Length: kick -20 dB after 75 ms, snare 116 ms, hats 40-120 ms in the recording. Each drum note carries that as `r` and the kit's drum is damped to it while a WAV song plays with its own tone.
- Still different: the recording's snare has its body at 80-130 Hz, the DRS snare at 130-220 Hz.
- Bench: guitar 87 / 84 / 71 % (was 85 / 77 / 73), kick 99-100 %, snare 100 % on the songs with a plain snare. Clips 11 and 12.

### 25 Dec 2026: WAV song, no shrill cymbals, a clear guitar on the one
- Dary on clips 7 and 8: "gittaren nästan bra men trumljudet innehåller ett illjudande ljud med hög pitch" and the guitar "är lite odistinkt på ettorna i takten".
- Drums: the tone matching had raised the kit above 5 kHz (+2 to +4 dB) and hollowed it at 700 Hz (-12 dB), which left the hats' own ringing tones (5.4, 8.0 and 8.8 kHz, 9-18 dB above their surroundings) standing out. Now drums are never raised above 5 kHz, cut at most 6 dB between 500 Hz and 2 kHz, and the DRS kits get three narrow -10 dB cuts on those tones while a WAV song plays (`LIMITS`, `RING` in src/songtone.js). Hats and open hats 4-8 dB softer above 8 kHz. That these tones are what Dary heard is a reading of the measurements, not confirmed by ear.
- Guitar on beat 1 in the verse was one or two notes, softer than the rest and cut after an eighth (`strokes` in src/wellplayed.js): now the strings of a stroke ring together, beat 1 gets the chord tones that also sound in the recording (up to three), is never the weak beat, and leaves the lowest octave to the bass. Bars 17-32: 2.7 -> 3.4 notes, strength 0.68 -> 0.80. The matching dulls the pick at most 9 dB above 2 kHz.
- Bench songs: guitar 85 / 77 / 73 % (was 85 / 75 / 75), the rest unchanged. Clips 9 and 10.

### 25 Dec 2026: the guitar in a WAV song keeps time
- Dary on clip 5: "håller inte gittaren takten". Measured: the notes of one stroke started up to 20 ms early or 15 ms late, one by one (510 notes had 424 different starts); 28 of them sat on a wrong sixteenth in a part that plays eighths; strokes were missing in the middle of a steady run; the doubled guitar (17 ms late copy) blurred every attack; the guitar spoke about 8 ms after the drums.
- Now (`steady` in `src/wellplayed.js`): all strings of a stroke start together, within 7 ms of the beat grid (302 starts); a part that plays eighths has no stray sixteenths (a part with more than 15 % of them is left alone); a missed stroke is played where the player keeps going on both sides and the recording has an attack there. Drums lean at most 7 ms per step. While such a song plays the guitar is single, not doubled (the band's own setting comes back after), and it is sent 8 ms early.
- After: guitar attacks 1-2 ms from the drums at the app's output, spread 5-8 ms (three runs). Tone and level unchanged; the mix is narrower (side -20 dB, original -17). The four bench songs score the same as before (guitar 75-85 %, piano 95-100 %).
- Clips: project files pulse-16/wav-till-midi/ 7 and 8.

### 24 Dec 2026: a WAV song's parts take the tone and level of the recording
- Dary on the first version (clip 4, his song with the original singing): "4 är ok men med förfärligt sound". The notes were fine, the sound was not.
- Measured, 30 s, share per octave against the original: our mix had -12 dB below 60 Hz (original -33), -10 dB at 2-4 kHz (original -18). Alone: the Studio clean guitar had most of its energy at 2-4 kHz (-2 dB; the song's guitar track -14), the loud takes most of all; the kit's sub-bass -8 dB (its track -28); the bass sat at 500-1000 Hz (its track at 60-250). The guitar was about 6 dB too loud, so the singing drowned.
- Now (`src/songtone.js`): while a part plays, its sound is compared with its own split track at the same moments, in nine octave bands, and an equalizer and a level on that part take up 85 % of the difference (at most +9 / -18 dB per band). The guide does it unheard before step 4 (about 10 s); it settles over the first 40 s of playing and is then kept in the song (`part.tone`), so mixer changes stay. A part's volume at 100 % = as loud as in the recording. The sound image's own EQ (Fat, Huge) is counted in, also for the original singing. Only plugged in while such a song plays; the band is untouched.
- Clean guitar parts now use "Recorded solid-body clean" (closest of six to the song's track before any EQ, with hollow-body); Studio clean guitar stays in the picker. A few stray notes far above the chords are dropped.
- After: whole mix within about 1 dB of the original from 60 to 1000 Hz and about 1-3 dB above that; third-octave picture over time, correlation with the original 0.55 -> 0.75. Remaining: about 12 dB more below 60 Hz than the original's nearly empty sub.
- Step 4 has "Same tone and balance as the recording" (on; untick = the instruments as they are). Also fixed: with the 6-track split and both piano and other instruments, the latter had no player and were silent; now Rhythm guitar 2's player.
- Limits: one tone per part for the whole song, an equalizer cannot turn a guitar into another instrument, measured on one real song. Clips: project files pulse-16/wav-till-midi/ 5 and 6.

### 22 Dec 2026: Miller style big band (genre "Big band swing (Miller style)")
- Dary: "big band är kul så behåll den men gör en version som är mer glen miller in the mood", "klarinett är det mycket i glen millers arr". Big band swing is unchanged; a second genre sits next to it.
- New Plays in src/bigband.js: bbmiller (arranger over 12-bar choruses: clarinet lead over the saxes, sax riff with muted trumpet doo-wahs, the same riff soft, riff with open brass, shout), bbmpad, bbmriff, bbmloud. Riff = three-note cells (6-5-3 or 5-b7-8 of the chord) over the swing eighths, so the accent walks across the beat; original cells written from chord tones, no song copied.
- New sections: clar (clarinet an octave above the lead tenor, tenors close under), uni (tenors in unison and octave, clarinet an octave up), mute (VSCO 2 CE Trumpet straight mute, CC0, with soft trombones). No new sample source besides the straight-mute trumpet already used by the Lead.
- Genre: 172 BPM, swing 66, snare light on 2 and 4, otherwise the Big band swing recipe and levels. Full mix measured -20 dB rms (Big band swing -19), no page errors, 0 blocked oscillators. Demo pulse-16/bigband/5_Miller_style_big_band.mp3.

### 20 Dec 2026: big band horn section and timpani
Dary: "saknar blås komp typ glen miller, saknar pukor".
- Recordings (all CC0): VSCO 2 CE trumpet (sustain with vibrato + 3-strength staccato), tenor trombone (vibrato sustain + staccato), clarinet (sustain + staccato); VCSL tenor saxophone (vibrato + staccato); VCSL "Timpani 2" hits (nine drums, soft/medium/loud) and "Timpani 1" rolls (five drums, soft and loud, the same recordings as VSCO 2 CE's rolls). No synth, no GM: `src/bigband.js` and `src/timpani.js` only play these; no-synth-check now also fails if either file makes an oscillator.
- Horn section (`src/bigband.js`): one player per part through the lead engine (each mono, own scoops and releases): clarinet lead over four tenor saxes (the lead doubled an octave down), four trumpets, three trombones (+ bass trombone on plain chords). Swing colours: major 6, minor 7, dominant 7, ninths without root. Four-way close voicings with smooth lead movement. Trumpet falls via a downward pitch glide on the recorded note (lead.js `o.fall`).
- New sounds: Keys "Big band horns (saxes, trumpets, trombones)", "Big band saxes (clarinet lead)", "Big band brass (trumpets, trombones)", "Timpani", "Timpani (rolls on long notes)"; every other part (Bass, Lead, guitars, Voices) gets them through the shared catalogue. A melody (Lead) on a big band sound is harmonized as a sax soli.
- New Plays (any part): Big band arranger (8-bar blocks: pads, punches, riffs, shout; verse = pads, chorus = shout), sustained pads, swing comping (brass punches over a soft sax pad), riff (saxes call, brass answer), shout chorus (tutti hits, falls, pushes into the next chord). Patterns are written for Pulse 16, not copied from any song. Plus "Swing four to the bar" for rhythm guitar.
- New genre "Big band swing" (group "Swing and big band"): 150 BPM swing 64, ride pattern, Vintage kit (Unruly), walking upright, hollow-body four-to-the-bar, horns on the arranger, 12-bar blues.
- Drums > Timpani: Off / Hits on the one / Rolls into each new phrase / Hits and rolls / Toms are timpani (fills too) / Everything. Tuned to the chord (root, fifth before the turn) in each theme's key; through the low tom's channel (its fader, mute and solo work).
- Timpani pitch: measured per recording (principal mode, FFT peak with 1.5x and 2x partials). The VCSL "Timpani 2" hits sound about a semitone BELOW the keys in their sfz (e.g. 1C = 39.98, sfz 41), so measured pitches are used: 1B 38.64, 1C 39.98, 7B 42.78, 7A 43.75, 3A 46.15, 3B 48.06, 3C 50.03, 4A 53.31, 5B 57.02; rolls 41.72, 47.65, 49.13, 52.07, 54.99. Buffers trimmed (hits 3.6 s, rolls 9 s) to keep memory low; medium layer loads first.
- Levels (A minor, Blues shuffle, one part, 10-22 s): Keys Grand piano -42.5, Horns (brass section) -35.9, Big band horns -30.7 -> trim -11, saxes -33.6 -> -8.5, brass -30.7 -> -11, Timpani -44.6 -> +2.5. Lead: Tenor sax -32.2, Clarinet -31.1; Big band horns -25.4 -> -6, saxes -26.5 -> -5, Timpani -36.6 -> +5. Bass: Upright -29.3, Timpani -41.5 -> +8. Toms as timpani: within 1 dB of the kit's toms (TGAIN 1.2).
- Genre mix (each part alone, recipe levels): horns -27.3, bass -30.0, guitar -32.8, drums -32.7, all -24.1 dBFS rms. No clicks (no sample jumps > 0.25), no page errors, no blocked oscillators.
- Demos: /mnt/project-files/pulse-16/bigband/ (1 genre 32 bars: pads, punches, riffs, shout; 2 March with timpani hits and rolls; 3 Rock fills with toms as timpani; 4 timpani as the bass line).

### 20 Dec 2026, 17:30: synths learn from a recording (Dary: "hur kunde vi lära syntharna med wavefiles orginalet")
- `src/synthfit.js` fitPatch(kind, audioBuffer, D, {start}) refines analyzeSound's guess (PR 203) by listening: it plays variations of the patch through the real engine (PROC, exported from vsynth.js) in a Web Worker, compares 32-band log spectra every 16 ms (level-free, so tone colour, filter sweep and envelope count together) with the loudest note of the recording, and keeps the closest. Poly D and OB-X8: switches first (waves, oscillators, ranges, filter type), then shrinking knob steps and random jumps. Juno-D6: best synth tone, then Cutoff/Resonance/Attack/Release. Montage: best synth/FM tone for part 1. Returns the panel's own knob names plus dist/start (average dB difference) and ms.
- Check: `node --import ./tools/synth-audit/css-hook.mjs tools/synth-audit/fit-check.mjs` (known patches from the default sound: Acid squelch 10.1 -> 2.5 dB, Brass section 7.5 -> 3.1, OB brass 3.9 -> 1.6, Vintage keys 11.1 -> 2.0; Juno picks Acid bass). About 3-4 s per fit, off the audio thread and the main thread.
- 20 Dec 17:20 (Poly D thread: a square lead cut from a mix was matched with noise 0.8 and band-pass): quiet cells now floor at -45 dB, so random between-harmonic bins don't count, and the difference in noisiness (spectral flatness, 100 Hz-5 kHz) of the loud frames is added. Same lead over a bass now fits with noise 0 and low-pass at 3.6 dB. Render-to-render noise of the score is 0.4-1.9 dB.

### 20 Dec 2026, 17:00: keyboard synths against the originals (Dary: "har du verkligen jobbat med att få till syntharna så att de gör samma som orginalet", "gör jätte noggrann genomgång")

These are Dary's opt-in exception to the no-synth rule (keyboard and hand-picked song parts only). Method: the real worklet code runs offline in node (`tools/synth-audit/engine.mjs`); `node tools/synth-audit/measure.mjs [old vsynth.js]` measures filter response from white noise (-3 dB point, slope, resonance peak, bass loss), self-oscillation (level and pitch), envelope times, drift, glide and oscillator harmonics. `render-clips.mjs` makes the before/after clips (same notes, same gain) in /mnt/project-files/pulse-16/synthar/. Originals' facts: Behringer Poly D spec page and Wikipedia, UA Minimoog manual (Model D behaviour), Sound On Sound OB-X8 review, Roland Juno-D6 spec page, Pittsburgh Voltage Lab 2 manual v1.1, Juno-60 chorus service values.

Found and fixed (engine `src/vsynth.js`, all synths):
- Ladder resonance sat 5-20 % flat of the cutoff (2518 Hz set -> 2039 Hz whistle). Tuning correction LT(): now within 1 % to 2.5 kHz, 3 % at 5 kHz. Self-oscillation used to start only at emphasis ~0.93; now ~0.84-0.89 like a Minimoog, and a tiny circuit-noise floor lets a whistling filter start with no oscillators (play the filter from the keys).
- 2-pole filter (OB-X8) was a Chamberlin SVF that went unstable when open: knob 2.5 kHz gave -3 dB at 5.6 kHz and only -6 to -10 dB/oct. Now a trapezoidal SVF: true 12 dB/oct, stable at all cutoffs, never self-oscillates (as SOS says of the OB-X8), with LP / BP / HP / notch like the SEM modes.
- Drift was a fast random warble (3 cents change every 50 ms at full drift). Now a slow wander (~1.6 s) plus fixed per-voice differences in tuning, cutoff and envelope speed (OB-X8 Vintage knob). Poly voices are taken in turn like the OB and Roland polys. CPU is also lower (8-voice pad 72 -> 59 ms per s ladder, 81 -> 49 ms SVF).
- Measured and already right: saw/square/triangle harmonics within 0.5 dB of ideal, aliasing -44 dB at 2 kHz, attack 1 ms-8 s, glide exponential (RC-style) like the Model D.

Per synth:
- Poly D: LO range on all four oscillators, oscillator 4 reverse saw (spec: osc 4 has reverse saw, 1-3 tri-saw), Minimoog modulation mix (osc 3 or filter EG, noise or LFO; Osc mod / Filter mod switches; mod wheel = amount, up to 2 semitones / 3 octaves), Osc 3 keyboard control off, decay 4 ms-35 s, LFO 0.05-200 Hz (spec), distortion now Boss DS-1-style (spec says the Poly D's is modelled on the DS-1: low cut, hard diode clip, DS-1 tone blend), BBD chorus.
- OB-X8: hard sync, filter envelope to VCO 2 (sync sweeps), 2-pole LP/BP/HP/notch, Vintage spreads voices, voice panning (stereo), sine LFO and rate to ~50 Hz. New preset "Sync sweep lead". Not done: cross-mod, OB-Xa 12 dB mode, OB-X/OB-8 envelope characters, Page 2.
- Juno-D6: synth tones get Juno-60 BBD chorus timing (I 0.51 Hz, II 0.86 Hz, 1.7-5.4 ms, darker BBD wet path) instead of the older 4.6-11 ms chorus, and almost no drift (the D6 is digital ZEN-Core). Its 3,800 PCM/ZEN-Core tones can't be copied; acoustic tones stay the app's recordings.
- Montage M8x: FM index per operator pair with its own envelope amount and velocity. FM E.Piano rebuilt on the DX7 E.PIANO 1 layout (soft 1:1 body that holds, 14:1 tine that dies in ~0.1 s and gets brighter when played harder); before, the body pair had the big index and buzzed. Level matched (-12.8 -> -12.2 dBFS). Not done: 8-operator FM-X, AN-X, AWM2 samples.
- Oscillator (Voltage Lab 2-style): the VL2 has low pass gates, not a ladder. New Filter-box choice "Dynamics": Filter (classic, default, as before), Low pass gate (filter closes with the loudness), Pluck gate, VCA only. Presets "Voltage Lab folded pluck" and "Voltage Lab gate bongo". Older presets keep the classic filter.

Levels (render-clips, same gain before/after): every existing preset within ±1.6 dB except OB-X8 Unison lead (-2.1 dB, slower drift changes the unison beating).

### 19 Dec 2026: instruments and drum kits made from a separated track (Remix tab, step 7)
Dary: "se till att separationen inte läcker och extrahera alla toner du behöver för heltäckning av ett instrument", and the new instrument must be light to play.
- Separation: new "6 tracks, cleanest" = BS-RoFormer SW via audio-separator in its own venv (%USERPROFILE%\pulse16-stems-hq). Test song made from the app's own free samples (Growlybass, DRS kit, Black guitar): bass SDR 21-23 dB, other instruments in the bass track about -40 dB. CPU time about 5x the song's length.
- Classic Wiener re-masking of all stems against the mix made these stems WORSE (bass 21 -> 16 dB, drums 11 -> 2 dB), so it is not used. Instead per note: leak gate (points where the track is a small share) + comb mask between harmonics after the attack.
- Notes: YIN pitch, onsets, harmonic share >= 0.85, band not louder on the note's harmonics, earlier note at least 3 dB down. Best note per pitch and strength (1-3 strengths). Full range per kind (bass E1-G4, guitar E2-E6, piano A0-C8); missing keys play the nearest real note, marked in zones[0].km (map + shift).
- Light format: mono when the side signal is 20 dB below the middle, notes 2-4 s max, at most 45 s of audio per instrument (Dary's song: 18 notes, 1 MB).
- Drums: MDX23C DrumSep (kick, snare, toms, hh, ride, crash) when installed, otherwise the drum track cut in low/mid/high bands. Hits must look like the drum's typical hit (spectrum vs median). A hit that sounds alone is cut from the whole drum track.
- Dary's song "Maustetytöt 1" (local test only): 13 real bass notes F1-E3 in 2 strengths; mostly short eighths, so samples ~0.25 s.
- Ring-out: notes cut short by the next note or a mute ring on up to 1.6 s (bass), looped from their own steady part, phase-matched, at their own decay rate (Dary: "lite efterklang").
- Dary 10:37: the ring "sounds like a metallic echo". Cause: an 80 ms loop repeats like a flutter echo (plus the demo's noise-IR room). Now: Hann grains of the note's own steady part, each a random whole number of periods back (phase-aligned, no repeating loop), level-matched, and high overtones fade faster (+12 dB/s per kHz) like a real string. Comb cleanup only when the note needs it (harmonic share < 0.95) and gentler (8 dB). Demo v3 dry (no room).

### 19 Dec 2026, 14:40: real drummers' grooves per genre (Dary chose "Riktiga trummisars grooves")

- Magenta Groove MIDI Dataset (Google, CC BY 4.0): 13 h of real drummers on an electronic kit with timing and velocity kept. `tools/gmd-grooves.py` picks up to 3 performances per app genre (different drummers first), 16 bars each with the drummer's own fills, scored so a band can play over them (hi-hat or ride keeps time, clear backbeat, few crashes and tom grooves). 53 grooves for 21 genres in `src/grooves.json` (135 KB).
- Player: Feel > Drummer. Auto (default) = the real drummer plays unless you edited the beat yourself or play your own loop chain; Programmed beat = the grid as before; or a chosen take. Played at the app's tempo through the chosen kit, checked every bar (switches at the next bar). Mutes, track volumes and Drums on/off still apply.
- No recordings for tango, waltz, march, pipe band, metal/double kick, trap/drill, house/techno or bossa nova (none fit): those keep the programmed beat.
- Demos with band, Big Rusty: /mnt/project-files/pulse-16/drummers/ (Rock and Blues shuffle also as programmed beat for comparison).

### 19 Dec 2026, 14:20: "byt trumset i realtid när låt spelas"

- Changing the kit while the beat or a song plays: the old kit now keeps playing, drum by drum, until the new kit has that drum loaded (no silent gap while a streamed kit loads). Recorded kits play each drum as soon as its first strong hits are in, not only when every file is loaded.
- Also: local sample libraries (public/local-samples) are now fetched with plain commas in the path. On Dary's PC the local SM Drums copy was asked for with %2C, and the dev server answered with the app page instead (the real cause of the 24 missing files; the open hi-hat is bundled anyway since PR 123).

### 19 Dec 2026, 14:10: "Studio drums II ready (24 files missing)" on Dary's PC

- The 24 missing files are exactly the SM Drums open hi-hat (folder "03 Hat, Open": commas in the GitHub names). Chrome refuses them straight from raw.githubusercontent, and the app's /gh-raw proxy that worked around it did not deliver them on the PC. All other Studio drums II files load.
- Fix: the 24 open hi-hat files (public domain) are now in the app as Opus (`public/samples/smd-oh`, 4.9 MB, table `src/smdoh.json`), so they never go through GitHub or the proxy. Cloud test: 24/24 load, 0 proxy requests.

### 19 Dec 2026, 11:40: "får inte igång trumkomp med big rusty i band and drums"

- Kit was loaded ("Big Rusty rock kit ready"). Dary's saved state had the drums switched off and the drum volume at 0, so pressing "Drums off" to turn them on still gave silence. Now turning the drums on with the volume at 0 sets it back to 80 %. Tested with Dary's saved state: Drums on + Play gives a peak of -15 dB on Big Rusty.

### 19 Dec 2026, 11:45: "band and drums spelar inte big rusty"

- Not a sample problem: on the PC all Big Rusty files are there and a silent test showed the kit was never even loaded. Cause: with "Genre sets the sound" on, changing band style or genre ran applyGenreSound(), which put the genre's kit back (Rock -> Studio drums II) over the kit Dary had picked.
- Fix: picking a kit by hand sets S.kitPin; genre and style changes then keep it (only a Pipe band groove still swaps to Tattoo drums). Saved states with Big Rusty or Vintage kit (Unruly) get the pin on load, since no genre uses those kits.

### 19 Dec 2026, 11:10: Big Rusty "en crash symbal tar över hela ljudbilden"

- Crash peak was only 3.4 dB under the kick (DRS 16.6 dB under) and rang 4 s with the overheads (whole kit wash) at .85. Now overheads .6, 2.8 s, TRIM -3 (was +2): peak 11.5 dB under the kick. Ride TRIM -4 (was -1) for the same reason (peak was 3 dB under the kick). Rock groove: >10 kHz -36 -> -39 dB (DRS -37), total level unchanged (-19.9 dB rms).
- Demo: /mnt/project-files/pulse-16/kits/din-lat/8_EFTER_crash_fix_Big_Rusty_Rock.mp3

### 19 Dec 2026, 11:30: new kit "Vintage kit (Unruly)" (Dary: "kör på")

- Karoryfer Unruly Drums (CC0): 20" kick, 14" snare, 13" and 22" snares played as toms with the wires off, 14" hi-hat, 20" ride, 16" crash. Sticks articulations, 5-8 strengths, 3 takes each, close mics + overheads premixed per hit (`tools/unruly-premix.py`, `public/samples/unruly`, 7.5 MB, `src/unrulykit.json`).
- Measured raw against DRS/Naked first (same method as Big Rusty): kick 10-20 dB too much 250 Hz-5 kHz, snare 4 dB hot at 1.5-3 kHz, open hat with low wash, crash dull above 9 kHz. EQ + TRIM tables in the script fix that; balance to the kick matched to DRS.
- Level: Blues shuffle -20.9 dB rms vs DRS -20.5; Rock -21.6 vs Big Rusty -19.8, so KITLVL 14.1 (+1 dB). Shaker, cowbell, conga and clap still come from the shared sets.
- Brushes in the app already come from Big Rusty (brush.js); the Unruly brush and extra hi-hat articulations (half, loose, quarter, foot splash) are not used yet.
- Demos: /mnt/project-files/pulse-16/kits/Vintage_kit_Unruly_Rock.mp3, Vintage_kit_Unruly_Blues.mp3 (DRS: Rock_kit_DRS_Blues.mp3).

### 19 Dec 2026, 11:00: Big Rusty "låter fortfarande skit. spela låten som ligger i appen så hör du"

- Dary's saved app state read (read-only) from Chrome on the PC: Rock, 110 BPM, A minor, loop chain AB, groove variation with ghost notes, drum faders kick 39 (muted), snare 45, ch 15, ride 13, crash muted, drum bus comp 100, image fat 82, tape 20. Drums group was muted (dvol 0) when read. The "song in the app" is most likely the Remix of "Maustetytöt 1" (vocal stem solo, band follows the vocals); the stems are not in the cloud, so the band part was rendered from the saved state.
- Measured each drum's loudest layers against Rock kit (DRS) and Studio kit (Naked), band by band (first 250 ms / 1 s):
  - Balance: snare ~7 dB under the kick (DRS -2.7, Naked +0.9), hi-hat and ride ~4 dB hot, toms 4 dB apart.
  - Kick: 8 dB short below 100 Hz, cymbal/snare bleed 15-25 dB above DRS in 600 Hz-9 kHz (boxy, clangy).
  - Snare: little 100-250 Hz body (-10 vs -2), 1.5-5 kHz 6 dB hotter than DRS (thin, honky).
  - Hi-hat: 5 dB too much 250-1500 Hz, 5 dB short above 9 kHz (dull and clangy).
  - Toms: cymbal bleed above 600 Hz 10-20 dB over DRS.
- Fix in `tools/rusty-premix.py`: per-drum EQ (EQ table) and per-drum balance (TRIM table), all samples rebuilt. Spectra now within ~2-3 dB of DRS per band; in Dary's groove the mix centroid went 689 -> 433 Hz (DRS 477), 2-5 kHz -10 -> -14 dB (DRS -13). Rock groove: Big Rusty -20.1 dB rms vs DRS -20.6. KITLVL unchanged (13.1).
- Demos: /mnt/project-files/pulse-16/kits/din-lat/ (before/after in Dary's groove, with and without kick/band, and DRS for comparison).

### 19 Dec 2026, 10:30: Big Rusty "låter skit när man använder det i egen låt. alla ljud huller om buller"

- The overhead mics were mixed strongly into every drum (kick .55, snare .7, toms .65) plus the snare mic on the kick, so every hit carried the whole kit's ringing. Now the close mics carry the drums: kick close + oh .2, snare top + bottom .25 + oh .3, toms close + oh .25, sidestick oh .3. Shorter tails (kick 1.2 s, snare 1.3 s, toms 1.8/2.2 s).
- The 14" hi-hat rings at a fixed 3.58 kHz on every hit (17-24 dB above its own noise in all closed articulations), which turned into a constant whistle when played as 8ths. Notched in the premix (-15 dB at 3.58 kHz, -6 dB at 7.16 kHz): the ring is now about 10 dB above the noise.
- KITLVL 13.1. A Punk groove measures -21.6 dB rms vs -20.4 for Rock kit (DRS).
- Not checked: Dary's own song (not available in the cloud). If it still sounds wrong, ask which drum.

### 19 Dec 2026: "det blir inte roligt att jobba med den här appen eftersom den låter skit"

Dary chose not to buy anything yet (options were pro libraries over MIDI, open WAV/SFZ packs, or more free recordings first). Paid research: Toontrack/Kontakt/Komplete libraries are locked and cannot load in a web app (only via MIDI to a program on the PC); VSCO 2 Pro is Kontakt-only now; open-format options are Drumdrops WAV kits and Karoryfer SFZ libraries.
- New kit **Big Rusty rock kit**: Karoryfer Big Rusty Drums (CC0), 24" kick (14 strengths), 14" snare (10), toms 14"/18", hi-hat, ride, crash, sidestick; close mics + stereo overheads premixed per hit (`tools/rusty-premix.py`, `public/samples/rusty`, 8.6 MB, 3 takes each). Level within 0.6 dB of the other acoustic kits (KITLVL 11.7). Not made a genre default yet.
- Found but not used yet: Karoryfer Unruly Drums (CC0, sticks and brushes, many hi-hat articulations).

### 13 Dec 2026, 10:40: "synt ljuden är tillbaka. fixa för all framtid"

Where synth could still come from, and what was done:
- **Organs.** All Tonewheel organs, Drawbar organ and Rock organ were modelled with oscillators (sine tonewheels). They now play the recorded Mellotron MKII organ tape (same as Mellotron organ). Their old level trims were removed. The rotary speaker control no longer affects them. A recorded Hammond is still wanted.
- **Old synth drum voices** (kick/snare/hats made from oscillators and noise) are no longer played at all, not even when a recorded kit is loading.
- **Runtime guard in the audio engine** (top of `src/main.js`): every oscillator is checked when it is wired up. It may only move a parameter (vibrato, chorus, tape wow) or run below 30 Hz. An oscillator at an audible pitch is cut off, even if it is sped up later, and a warning is logged (`window.__p16blocked` counts). This also silences the Oscillator module and anything a future change might add. Tested: a 440 Hz oscillator renders silence, a 5 Hz LFO still works, a full band with organ plays with 0 blocked.
- **Dary's PC ran old code.** The start script reopened an already running app without updating it, and `git pull --ff-only` fails silently if the PC copy has local changes. Now the start script (and the .bat) always fetches and resets to origin/main, restarts the server if the code changed, refuses to start if `no-synth-check` fails (message box), and warns if it could not update.
- **Gates:** `npm run dev` and `npm run build` run `no-synth-check` first (`predev`/`prebuild`), as do `npm run check` and CI. The check now also fails if the runtime guard is missing or weakened, if a catalogue sound uses the tonewheel model, if the synth drum voices can be played, or if anything uses the VCSL synthesizers (TX81Z).

### 13 Dec 2026: full pass (PR 86 and the PR that adds this file)

Dary: "humbucker lead låter förfärlig. inte ett skit gitarrlik", "låter som nåt trasigt kinesiskt leksaksinstrument", "gå igenom alla instrument så att dom låter optimalt", "gå igenom allt".

Found and fixed:
- **Lead guitars (the toy sound).** Almost every phrase started with a slow exponential glide from 1-2 semitones below, from the bend logic (blues melodies mark 45 % of long notes for a bend, harmonica licks add more) plus a 22 % random scoop. Now: no random scoops, at most one bend every 1.6 s, a whole step only on notes longer than 0.45 s, and the bend is an even push of about 0.15-0.2 s that stops at pitch. Finger vibrato only on notes over 0.6 s, late and narrow. One string at a time (a new note stops the ringing one). PR 86.
- **Humbucker lead (LP-style) and Distorted lead** moved from the black Black And Green guitar with an EQ to Karoryfer Emilyguitar (real Epiphone humbuckers). PR 86.
- **Amp models.** They had no speaker cabinet: one waveshaper (2048 points, 2x oversampling) and a gentle low-pass, which leaves fizz. Now driven amps have an input stage (less low end into the drive, mid push), a cabinet EQ (thump at 110 Hz, scoop at 420 Hz, presence at 2.4 kHz, steep roll-off from about 5.6 kHz, notch at 7 kHz), an 8192-point curve and 4x oversampling. Clean amps get half the cabinet; Direct, Bass and Jazz amps are unchanged. PR 86.
- **Levels.** Old values from the General MIDI days were still applied to sounds that now play recordings. Slap and Fretless were 10-11 dB too loud and Slap clipped; Rhodes-style, Clavinet, Drawbar and Rock organ were 11-19 dB too loud; Tuba was 18 dB too quiet; electric lead guitars were 6-11 dB too loud. 37 values re-measured (table below).
- **Drum kit picker.** Rock kit (DRS) and Studio kit (Naked) were added in PR 84 but missing from the kit menu, so they could not be picked. Added. The three synthesized kits (Synth 808, Synth 909, Synth acoustic) and "Drum synth (morph)" are no longer offered (Dary's rule); their code stays.
- **Drum grid 808 bass.** It was a synthesized line that played whenever the band was off. It now stays silent with recorded kits; your own sample on that track still plays.
- **Mixer Effects button** in full-screen mixer left the panel behind the mixer. Fixed in PR 86 (PR 85 also scrolls the panel into view from any tab).
- README: removed the claim that sounds fall back to synth, added the guitar, bass, Rhodes and kit credits.

Still open (not fixable with free recordings yet):
- Tonewheel organs now play the Mellotron organ tape (13 Dec); a recorded Hammond is on the wish list.
- No free recordings found for clavinet, slap bass, fretless bass or nylon guitar; they play the closest real recording (see notes).
- Drum machines (TR-808/909/707/606, LinnDrum, DMX, SP-12) are recordings of the real machines, so they sound electronic by nature. Saved songs were moved off them once (`S.nsv`); they can still be picked by hand.
- Tattoo drums measured about 5 dB louder than the other kits on a Blues shuffle groove (it is calibrated for pipe band grooves). Left as is.
- The bagpipe is CC BY-NC 4.0 (non-commercial).

## Band instruments (13 Dec 2026)

Level = gated rms in dBFS before this pass's change (guitars and leads measured with their amp). Trim = the `SNDLVL` value now in the code.

| Part | Sound | Recording (licence) | Status | Level | Trim dB | Notes |
|---|---|---|---|---|---|---|
| Bass | Jazz bass | Karoryfer Growlybass (CC0) | OK | -29.7 | +5.0 |  |
| Bass | Blues bass (warm, fingers) | Karoryfer Growlybass (CC0) | OK | -25.6 | +0.0 |  |
| Bass | Blues bass (Chicago, tube amp) | Karoryfer Growlybass (CC0) | OK | -24.6 | +0.0 |  |
| Bass | Jazz bass gritty | Karoryfer Growlybass (CC0) | OK | -25.9 | +0.0 |  |
| Bass | Jazz bass rock (distorted) | Karoryfer Growlybass (CC0) | OK | -24.7 | +0.0 |  |
| Bass | Jazz bass punchy | Karoryfer Growlybass (CC0) | OK | -24.8 | +4.0 |  |
| Bass | Slap | Karoryfer Growlybass (CC0) | OK | -12.0 | +4.0 | Plays Growlybass punchy (no free slap recording); was 10 dB too loud and clipped |
| Bass | Fretless | Karoryfer Growlybass (CC0) | OK | -14.3 | +0.0 | Plays Growlybass warm (no free fretless recording); was 11 dB too loud |
| Bass | Upright | Smolken's double bass (CC0) | OK | -23.7 | +0.0 |  |
| Bass | Tuba | VSCO 2 Community Edition (CC0) | OK | -42.6 | +18.0 | Was 18 dB too quiet |
| Guitar (rhythm) | Recorded solid-body clean | Karoryfer Black And Green, black (CC0) | OK | -28.7 | +4.0 |  |
| Guitar (rhythm) | Recorded solid-body single-coil | Karoryfer Black And Green, black (CC0) | OK | -31.5 | +3.5 |  |
| Guitar (rhythm) | Recorded solid-body crunch | Karoryfer Black And Green, black (CC0) | OK | -31.0 | +0.0 |  |
| Guitar (rhythm) | Recorded solid-body distortion | Karoryfer Black And Green, black (CC0) | OK | -29.4 | +0.0 |  |
| Guitar (rhythm) | Recorded hollow-body | Karoryfer Black And Green, green (CC0) | OK | -35.7 | +4.5 |  |
| Guitar (rhythm) | Clean electric | Karoryfer Emilyguitar (CC0) | OK | -27.7 | -0.5 |  |
| Guitar (rhythm) | Jazz | Karoryfer Shinyguitar, pickup (CC0) | OK | -29.2 | +0.0 |  |
| Guitar (rhythm) | Muted | Karoryfer Black And Green, palm-muted (CC0) | OK | -37.8 | +7.0 |  |
| Guitar (rhythm) | Overdrive | Karoryfer Emilyguitar (CC0) | OK | -27.9 | -3.0 |  |
| Guitar (rhythm) | Distortion | Karoryfer Emilyguitar (CC0) | OK | -22.6 | -3.5 |  |
| Guitar (rhythm) | Acoustic steel | Karoryfer Shinyguitar, mic (CC0) | OK | -33.4 | -3.0 |  |
| Guitar (rhythm) | Nylon | Karoryfer Shinyguitar, mic (CC0) | OK | -30.1 | +0.0 | Plays the Shinyguitar acoustic mic (no free nylon recording) |
| Guitar (rhythm) | Humbucker (LP-style) | Karoryfer Emilyguitar (CC0) | OK | -31.5 | +0.0 |  |
| Guitar (rhythm) | Humbucker crunch (LP-style) | Karoryfer Emilyguitar (CC0) | OK | -27.7 | -3.5 |  |
| Guitar (rhythm) | Single-coil (S-style) | Karoryfer Black And Green, black (CC0) | OK | -34.8 | +4.0 |  |
| Guitar (rhythm) | Single-coil quack (S-style) | Karoryfer Black And Green, black (CC0) | OK | -38.5 | +7.5 |  |
| Guitar (rhythm) | Mellotron guitar | Mellotron tapes (via smplr) | OK | -38.4 | +7.5 |  |
| Keys | Horns (brass section) | VSCO 2 Community Edition (CC0) | OK | -44.8 | +5.0 |  |
| Keys | Grand piano | Splendid Grand Piano (via smplr) | OK | -42.7 | +0.0 |  |
| Keys | Upright piano | VCSL Knight upright, every whole tone (CC0; Yamaha C/G-only until 23 Dec) | OK | -41.4 | +0.0 |  |
| Keys | Wurlitzer | Greg Sullivan E-Pianos, original FLAC (CC BY 3.0; was a broken smplr copy until 23 Dec) | OK | -38.6 | -10.0 |  |
| Keys | Rhodes-style | jRhodes3c (CC BY 4.0, credit jRhodes3d) | OK | -25.9 | -8.5 | Was 14 dB too loud (old GM level kept) |
| Keys | CP80 | Greg Sullivan E-Pianos, original FLAC (CC BY 3.0; was a broken smplr copy until 23 Dec) | OK | -40.9 | -11.0 |  |
| Keys | Pianet | Greg Sullivan E-Pianos, original FLAC (CC BY 3.0; was a broken smplr copy until 23 Dec) | OK | -38.2 | -12.0 |  |
| Keys | Drawbar organ | Mellotron MKII organ tape (was a modelled tonewheel organ (no samples: sine tonewheels like the real organ) | OK | -24.8 | -5.5 | Same as Tonewheel organ (ballad); level now equals it; Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Rock organ | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -28.6 | -11.5 | Same as Tonewheel organ (rock); level now equals it; Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Clavinet | Greg Sullivan E-Pianos, original FLAC (CC BY 3.0; was a broken smplr copy until 23 Dec) | OK | -20.5 | -12.0 | Plays the Pianet recording (no free clavinet recording found); level now equals Pianet |
| Keys | Tonewheel organ (jazz) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -40.6 | -8.5 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (gospel) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -40.0 | -8.0 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (rock) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -39.0 | -11.5 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (ballad) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -38.7 | -5.5 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (blues) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -39.5 | -9.5 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (soul, percussion) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -39.5 | -9.0 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (jazz, chorus scanner) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -38.9 | -8.0 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Tonewheel organ (full, driven) | Mellotron MKII organ tape since 13 Dec (was a modelled tonewheel organ) | OK | -39.9 | -10.0 | Recorded since 13 Dec; a recorded Hammond is still wanted |
| Keys | Mellotron organ | Mellotron tapes (via smplr) | OK | -41.5 | +0.0 |  |
| Keys | Mellotron strings | Mellotron tapes (via smplr) | OK | -40.1 | +4.5 |  |
| Keys | Mellotron violins | Mellotron tapes (via smplr) | OK | -40.9 | +7.5 |  |
| Keys | Mellotron cello | Mellotron tapes (via smplr) | OK | -43.1 | +3.0 |  |
| Keys | Mellotron choir | Mellotron tapes (via smplr) | OK | -43.6 | +3.5 |  |
| Keys | Mellotron vibes | Mellotron tapes (via smplr) | OK | -38.6 | +0.0 |  |
| Keys | Strings section | VSCO 2 Community Edition (CC0) | OK | -42.1 | +13.5 |  |
| Keys | Harpsichord | Versilian VCSL (CC0) | OK | -42.3 | +0.0 |  |
| Keys | Pipe organ | Versilian VCSL (CC0) | OK | -39.9 | -5.5 |  |
| Keys | Church organ (loud) | Versilian VCSL (CC0) | OK | -41.4 | -4.0 |  |
| Keys | Concert harp | Versilian VCSL (CC0) | OK | -39.2 | +8.0 |  |
| Keys | Vibraphone | Versilian VCSL (CC0) | OK | -36.4 | +9.0 |  |
| Keys | Marimba | Versilian VCSL (CC0) | OK | -40.2 | +7.5 |  |
| Keys | Glockenspiel | Versilian VCSL (CC0) | OK | -48.7 | +8.5 |  |
| Keys | Tubular bells | Versilian VCSL (CC0) | OK | -40.8 | +8.0 |  |
| Lead and Lead 2 | Harmonica | Versilian VCSL (CC0) | OK | -36.7 | +0.0 |  |
| Lead and Lead 2 | Tenor sax | Versilian VCSL (CC0) | OK | -40.3 | -0.5 |  |
| Lead and Lead 2 | Tenor sax (straight) | Versilian VCSL (CC0) | OK | -39.3 | -3.5 |  |
| Lead and Lead 2 | Soprano sax | Versilian VCSL (CC0) | OK | -38.6 | -3.5 |  |
| Lead and Lead 2 | Trumpet | VSCO 2 Community Edition (CC0) | OK | -34.4 | +0.0 |  |
| Lead and Lead 2 | Trombone | VSCO 2 Community Edition (CC0) | OK | -36.6 | +0.0 |  |
| Lead and Lead 2 | French horn | VSCO 2 Community Edition (CC0) | OK | -38.2 | -6.0 |  |
| Lead and Lead 2 | Flute | VSCO 2 Community Edition (CC0) | OK | -34.4 | +0.0 |  |
| Lead and Lead 2 | Highland bagpipe | Harmonic Frontier Audio bagpipes (CC BY-NC 4.0, non-commercial) | not measurable here | - | +0.0 | Cannot be measured in the cloud (huggingface blocked); judged on the PC. Non-commercial licence |
| Lead and Lead 2 | Clarinet | VSCO 2 Community Edition (CC0) | OK | -33.9 | -3.0 |  |
| Lead and Lead 2 | Oboe | VSCO 2 Community Edition (CC0) | OK | -34.2 | +0.0 |  |
| Lead and Lead 2 | Violin | VSCO 2 Community Edition (CC0) | OK | -41.7 | +0.5 |  |
| Lead and Lead 2 | Violins (section) | VSCO 2 Community Edition (CC0) | OK | -38.2 | +0.0 |  |
| Lead and Lead 2 | Recorder | Versilian VCSL (CC0) | OK | -36.4 | +0.0 |  |
| Lead and Lead 2 | Ocarina | Versilian VCSL (CC0) | OK | -36.3 | -3.5 |  |
| Lead and Lead 2 | Tubular bells | Versilian VCSL (CC0) | OK | -39.4 | +0.0 |  |
| Lead and Lead 2 | Glockenspiel | Versilian VCSL (CC0) | OK | -40.4 | +3.5 |  |
| Lead and Lead 2 | Slide guitar | Karoryfer Black And Green, green (CC0) | OK | -45.1 | +3.5 |  |
| Lead and Lead 2 | Steel guitar | Karoryfer Black And Green, green (CC0) | OK | -42.3 | +5.0 |  |
| Lead and Lead 2 | Hollow-body lead guitar | Karoryfer Black And Green, green (CC0) | OK | -41.7 | +4.5 |  |
| Lead and Lead 2 | Clean lead guitar | Karoryfer Black And Green, black (CC0) | OK | -44.4 | +7.5 |  |
| Lead and Lead 2 | Humbucker lead guitar (LP-style) | Karoryfer Emilyguitar (CC0) | OK | -31.0 | +3.5 | Dary 13 Dec: "trasigt leksaksinstrument". Moved to Emilyguitar; the slow glide into almost every phrase was removed (bends rare and quick); amp got cabinet + input stage (PR 86) |
| Lead and Lead 2 | Single-coil lead guitar (S-style) | Karoryfer Black And Green, black (CC0) | OK | -31.3 | +11.0 |  |
| Lead and Lead 2 | Overdriven solo guitar | Karoryfer Black And Green, black (CC0) | OK | -29.2 | +3.5 |  |
| Lead and Lead 2 | Distorted lead guitar | Karoryfer Emilyguitar (CC0) | OK | -29.2 | +2.5 | Moved to Emilyguitar + High gain, same bend fix (PR 86) |
| Lead and Lead 2 | Fuzz lead guitar | Karoryfer Black And Green, black (CC0) | OK | -26.5 | -0.5 |  |
| Lead and Lead 2 | Vibraphone | Versilian VCSL (CC0) | OK | -38.2 | +0.0 |  |
| Lead and Lead 2 | Mellotron flute | Mellotron tapes (via smplr) | OK | -33.6 | -0.5 |  |
| Lead and Lead 2 | Mellotron violins | Mellotron tapes (via smplr) | OK | -36.3 | +6.0 |  |
| Lead and Lead 2 | Mellotron brass | Mellotron tapes (via smplr) | OK | -39.5 | +0.0 |  |
| Lead and Lead 2 | Mellotron trumpet | Mellotron tapes (via smplr) | OK | -37.1 | +0.0 |  |
| Lead and Lead 2 | Mellotron alto sax | Mellotron tapes (via smplr) | OK | -39.3 | +0.0 |  |
| Voices | Choir (8 voices) | Mellotron tapes (via smplr) | OK | -51.2 | +0.0 |  |
| Voices | Female voices | Mellotron tapes (via smplr) | OK | -51.0 | +0.0 |  |
| Voices | Male voices | Mellotron tapes (via smplr) | OK | -48.9 | +0.0 |  |
| Voices | Boys choir | Mellotron tapes (via smplr) | OK | -50.5 | +0.0 |  |
| Voices | Choir aahs | Mellotron tapes (via smplr) | OK | -47.1 | +0.0 | Same tape as Choir (8 voices); old +5 dB from the GM days removed |
| Voices | Voice oohs | Mellotron tapes (via smplr) | OK | -51.1 | +0.0 | Same tape as Female voices |

The second band slots added in PR 89 (Rhythm guitar 2, Second lead) use the same catalogue and the same trims as Guitar and Lead.

Song parts: imported MIDI maps every General MIDI program to one of the sounds above (`GMMAP` in `src/song.js`, checked by no-synth-check) or to an orchestral VSCO/VPO instrument. Presets, starters and library songs only name catalogue sounds (also checked by no-synth-check).

## Drum kits (13 Dec 2026)

| Kit | Recording (licence) | Level | Notes |
|---|---|---|---|
| Studio drums | Virtuosity Drums (CC0) | -20.0 | OK |
| Studio drums II | SM Drums (public domain) | -20.3 | OK, default for saved synth kits |
| Rock kit (DRS) | DrumGizmo DRSKit (CC BY 4.0), stereo premix | -20.6 | Was missing from the kit menu, added |
| Studio kit (Naked) | Wilkinson Naked Drums (CC BY 4.0), stereo premix | -20.9 | Was missing from the kit menu, added |
| Big Rusty rock kit | Karoryfer Big Rusty Drums (CC0), stereo premix, per-drum EQ + balance | -20.1 (Rock) | Added 19 Dec, EQ/balance rebuilt 19 Dec 11:00 |
| Vintage kit (Unruly) | Karoryfer Unruly Drums (CC0), stereo premix, per-drum EQ + balance | -20.9 (Blues) | Added 19 Dec |
| Heavy 4-piece kit | via smplr | -20.1 | OK |
| Small acoustic kit | GeneralUser GS (permissive licence, see public/samples/acoustic) | -19.4 | OK |
| Tattoo drums | VSCO 2 CE marching drums (CC0) | -15.1 | About 5 dB loud on non-pipe grooves |
| TR-808 | Drum machine recording (smplr) | -21.4 | Electronic by nature; bright hats |
| TR-909 | Drum machine recording (smplr) | -21.0 | Electronic by nature |
| TR-707 | Drum machine recording (smplr) | -22.3 | Electronic by nature |
| TR-606 | Drum machine recording (smplr) | -22.6 | Electronic by nature; bright hats |
| LinnDrum | Drum machine recording (smplr) | -22.2 | Electronic by nature |
| Oberheim DMX | Drum machine recording (smplr) | -24.4 | Electronic by nature |
| SP-12 | Drum machine recording (smplr) | -21.8 | Electronic by nature |

## Band styles pass (19 Dec, PR 117)

Dary: "nu skulle ingen i hela världen gissa på punk ... gäller för alla genrer", "trummor och bass kategoriserar en musikstil", punk = three chords played fast by a rhythm guitar.
Style (Chords panel) now applies a whole recipe (STYLEPACK in src/main.js): groove + per-drum levels, tempo, which players are on, sounds, amps, Plays per part, levels, reverb, room/tape/punch/image. Chords stay.

Method: headless Chromium, Rock I-IV-V in C, style picked from #style, each part solo (drums / bass / rest) and all together, 4-8 bars, MediaRecorder tap; rms and band energy share (sub <120 Hz, low 120-400, mid 400-1.5k, hi 1.5-5k, air >5k, dB of total). Target: drums and bass within ~3 dB of the loudest melodic part (bass leads in reggae / post-punk / funk / soul), no band >8 dB above the 120 Hz-5 kHz bands for band styles.

| Style | Model | Found before | Fix | After (all parts: sub/low/mid/hi) |
|---|---|---|---|---|
| Punk | Ramones, Sex Pistols | organ + fuzz lead on, drums all kick (mid/hi 20 dB under), bass 9 dB under guitars | bass+2 guitars L/R only, Rock kit (DRS), own groove (driving kick, open hats), snare 100, bass 60 | -6.6/-4.4/-7.3/-6.5 |
| Post-punk | Joy Division, The Cure | toms + kick bury snare, gate 30 | gate 12, toms/kick down, hats up, bass 95 | -5.1/-5.0/-7.2/-7.7 (drums alone still dark) |
| Blues | Chicago shuffle | harmonica very bright (air -4 dB), tape hiss | harp tone 30, tape 18 | -3.1/-5.0/-8.6/-13.2 |
| Pop | 70s-80s band pop | bass 10 dB under drums, dull hats | bass 78, Studio drums II, hats/shaker up | -2.9/-5.1/-8.5/-14.3 |
| Funk | James Brown | bass 16 dB under drums | bass 100, clav + trumpet stabs | -2.7/-6.2/-10.0/-9.4 |
| Reggae | roots one drop | bass not leading, whole mix quiet | bass 100, drums 36, organ bubble short | -3.0/-4.7/-10.7/-12.0 |
| Soul | Motown | bass 11 dB under drums | snare on every beat, shaker eighths, bass 88 | -3.4/-4.1/-9.5/-14.6 |
| Dance | piano house | bass 10 dB under drums | bass 100, octave bass, piano stabs | -2.1/-7.3/-9.8/-10.6 |

Demos: project files pulse-16/stilar/. Not yet compared against real reference recordings (offered: Dary loads references in Remix on the PC and the app measures them).

## Muted trumpet / sordin (20 Dec)

Dary: "brass trumpet behöver ha möjlighet till sordin". Two new Lead sounds from VSCO 2 CE (CC0, same player as the open trumpet):
- **Trumpet (Harmon mute)**: Brass/Trumpet/harmonM-sus, loud layer (v3) only, 8 notes A#2-A4 (C3 = 60 in VSCO naming). The soft layer (v1) is about 20 dB under the loud one, so it is not used (the lead's own soft-is-darker filter does that job). GAIN 1.8, smaller scoop (20 cents).
- **Trumpet (straight mute)**: Brass/Trumpet/straightM-sus, v3 + soft v1 (8 dB under, like the open trumpet's layers), GAIN 1.55.
- Level: peak-normalised rms of the raw files was open -12.3, Harmon -15.4, straight -13 dB; after GAIN the same phrase played in the app measured open -25.1, Harmon -26.1, straight -25.9 dB rms (within 1 dB).
- No muted staccato recordings exist in VSCO 2 CE, so short muted notes play the sustained muted sample (never the open staccato).
- General MIDI program 60 "Muted Trumpet" in imported MIDI now plays Trumpet (straight mute) in the Lead slot (it was the open trumpet).
- Demo: project files pulse-16/sordin/Trumpet_oppen_Harmon_rak_sordin.mp3 (open, Harmon, straight; same phrase).

## String orchestra variants (20 Dec)

Dary: "saknar varianter av stråkorkester". All new sounds are real recordings from VSCO 2 CE (CC0, the same library as the existing strings); nothing synthesized. Existing sounds (Strings section, Violin, Violins (section), Mellotron strings) are unchanged.
- File lists in `src/vsco.json` (entries with `dir: "Strings"`), built with the loudest common layer, round robin 1. Note names: VSCO section and bass packs name C3 = MIDI 60, the solo violin (LLVln) C4 = MIDI 60; checked by pitch analysis of the pizz, trem and spic files.
- Keys (and every slot, via the shared pickers):
  - **String orchestra (legato)**: cellos below D3 (MIDI 50), violas up to C#4 (61), violins above: each chord note is played by the section that owns that range.
  - **String orchestra (octaves)**: violin section at pitch plus cello section an octave under (cellos -2 dB). Two recorded sections at once (`vscoLayers` in main.js).
  - **String orchestra (tremolo)**, **(pizzicato)**, **(spiccato)**: same cello/viola/violin split, each with its own recorded articulation. Pizzicato and spiccato ring out their recorded decay (`ring`, at least 2.5 s) instead of being cut at the note length.
  - **Chamber strings (solo players)**: solo violin (vibrato, f) above G3, solo contrabass below.
  - **Violas (section)**, **Cellos (section)**: one section alone.
- Lead: **Violas (section)**, **Cellos (section)** (an octave under the melody) use the lead player (legato, spiccato only for violins); **Violins (tremolo)**, **Violins (pizzicato)**, **Violin (pizzicato)** play as a sampler (`pl`: every note rings on its own, no legato).
- Bass: **Contrabass (bowed)** (VSCO solo contrabass, sustain vibrato) and **Contrabass (pizzicato)** (solo contrabass pizz).
- Imported MIDI: General MIDI 44 Tremolo Strings now plays String orchestra (tremolo) and 45 Pizzicato Strings plays String orchestra (pizzicato) (both were sustained violins).
- Levels (headless app, master tap, gated rms, 4 bars A minor): held keys sounds matched to Strings section (-23.2 dB), short ones (pizzicato, spiccato) to Grand piano with the same eighth-note chords (-30.3), lead sounds to Violin / Violins (section) (-30.5), bass to Upright (-25.3). After SNDLVL: keys -22.9 to -23.9 (held), -30.6/-30.7 (short); lead -29.8 to -31.1; bass -24.0 (bowed), -25.4 (pizz).
- Switching to any of them while the band plays takes effect at once (checked headless: no page errors, bandReady after load).
- Demos: project files pulse-16/strakar/ (one mp3 per sound; 00 is the old Strings section for comparison).

## Mandolin, banjo, ukulele, zither, bouzouki (22 Dec)

Dary: "under strings så saknar jag mandolin, banjo, ukulele, cittra och bouzoki". All real recordings, played by `src/pluck.js`, listed under Strings in every sound picker (every band part, extra instruments, the keyboard). Nothing existing changed, except that a MIDI file's banjo (General MIDI 105) now plays the banjo instead of the acoustic guitar.
- **Mandolin**: Philharmonia Orchestra samples, 34 notes G3 to A6 (one strength). C#5, G#5, C6, C#6 and D6 are left out: they come from another, much shorter and duller take, so the neighbouring note plays them. **Banjo**: Philharmonia, C3 to E6, soft and loud. Licence: free to use in any music, but not to be passed on as samples, so the files are fetched from the public GitHub backup (skratchdot/philharmonia-samples) and are NOT copied into this repo.
- **Ukulele**: FreePats ukulele1 (tenor, CC0), 13 notes C4 to C6. **Zither**: sfzinstruments/hungarian_zither (CC0), the melody strings, 30 notes G4 to C7, two takes each. **Bouzouki**: JustMog's Bouzouki pack (freesound.org pack 31055, CC0), courses G D A E open and at the octave, pick, four strengths. All three bundled in `public/samples/pluck`, built by `tools/pluck-samples.py`.
- Every note's pitch was measured against its file name; the deviation (up to 40 cents flat on the zither) is in `src/pluck.json` and tuned away. The Philharmonia files have about 200 ms of silence and strong rumble under 60 Hz first: trimmed and high-passed under the note itself as they load. Pick to sound measured 1.4 to 4.3 ms.
- Notes outside the instrument's range move by octaves into it; two chord notes that land on the same string become one pluck.
- Levels (headless app, gated rms, 9 s, A minor 92 BPM): guitar slot -23.5 to -25.2 dB (Acoustic steel -25.5); lead -29.3 to -31.7 (reference -30.5); keys -29.5 to -30.0 (reference -30.3).
- The first take of a newly picked instrument is decoded before anything else in line (it could wait 10+ s behind the 181-file upright bass): sounds within about 3 s from a cold start.
- Downloads that fail: a missing note is played by its neighbour; a full outage recovers by itself (both tested).
- Demos: project files pulse-16/folkinstrument/ (strummed chords, then melody, then both).

## Hammond M100 (23 Dec)

Dary: "jag saknar några orglar ex hammond", and no logins or new accounts. Six new sounds (jazz, gospel, blues, soul, ballad, rock) under Organs in every sound picker, played by `src/organ.js`. Nothing existing changed: the Tonewheel, Drawbar and Rock organs still play the Mellotron tape.
- **Source**: Chris Beckstrom, "Hammond M100 organ drones", archive.org, CC BY 4.0 (credit required). It holds chords, not single notes. In a Hammond every pitch is one spinning tonewheel, so each wheel stands alone at its own frequency: 58 found, 5 left out as unsteady. `tools/hammond-wheels.py` cuts out each wheel, loops it and adds one wheel per drawbar for every key C2 to C7. All partials are recorded sound. Made by the tool, not recorded: the few ms between the key contacts and the fade of the percussion. Missing wheels are the nearest recorded wheel played faster or slower. The level per wheel is evened out.
- **Version 1, Dary: "lovande men", "störande artefakter inget rent ljud"**. Causes: the demo recorder lost up to 3 s of sound because other tests ran at the same time (always compare a clip's length with bars x tempo); Ogg noise in the files; hum and vibrato within 2.2 % of each wheel; every second key stretched while playing; hard 0.4 ms key contacts; full chords pushed into the speaker's amp curve.
- **Version 2**: FLAC at 16 kHz (the highest wheel is 5.9 kHz), one file per key, band of 1.2-2.2 Hz round each wheel, 2 ms contacts, amp input at 0.3 with its own drive table (HROT). Sound outside the partials, five keys C3 to C5: jazz -29..-33 -> -37..-63 dB, blues -25..-31 -> -35..-64, ballad -24..-37 -> -28..-65, rock -21..-25 -> -30..-39.
- **Rotating speaker**: rotary() in main.js, follows Effects > Keys > Rotary speaker. It had stood still since 13 Dec: its LFOs were wired while still at 440 Hz, so the no-synth guard cut them. Speed is now set first. Doppler depth 1.2 -> 0.4 ms. Only the Hammond uses it.
- Levels as Keys (Slow blues, part alone): -32 to -34 LUFS (Pipe organ -32).
- Levels as Lead (4 bars, part alone): were -30 to -35 LUFS after version 2 lowered the amp input, now -22.6 to -23.2 (Recorded hollow-body -22.6).
- Dary 23 Dec 01:49 about version 2: "den funkar nu".
- Tried and dropped: harmonium (donyaquick, CC0) and Renaissance organ (VCSL, CC0). Dary: "låter hemskt".
- Searched and not used: Pianobook Hammond L102 and freesound hammondman (login), Real Rotor Organ (no stated licence), FreePats organs (recorded from a software synth), vesper-b2 (generated samples), Farfisa and Vox (nothing free and recorded found).
- Demo: project files pulse-16/orglar/Hammond_version_2.mp3.

## Dary's feedback, newest first

- 22 Dec 01:02: "under strings så saknar jag mandolin, banjo, ukulele, cittra och bouzoki".
- 20 Dec 13:10: "saknar varianter av stråkorkester" (string orchestra variants added, see above).
- 19 Dec 12:43-13:03: styles not recognisable ("det låter bara skiiiiit"), drums + bass define a genre, punk = three chords fast on a rhythm guitar, model on the biggest bands per genre.

- 13 Dec 02:17: "humbucker lead. gå igenom alla instrument så att dom låter optimalt" / 02:19 "gå igenom allt!!!"
- 13 Dec 02:18: every pass must be saved and documented ("jävligt tråkigt att göra om och om igen"): this file.
- 13 Dec ~02:10: Humbucker lead "låter som nåt trasigt kinesiskt leksaksinstrument"; Effects button did not open the effects.
- 13 Dec 01:25: "låter som den töntigaste 80-tals synten i ett tv-spel", "Säkra upp att det INTE KAN HÄNDA": no-synth rule and check.
- 12 Dec: presets sounded "cheapest synth", unmixed, muffled (fixed in the presets pass, see project memory).
- Mostly unhappy with guitars and drums, "symbaler ska vi inte prata om". Likes real/analog sounds, blues, minor keys, late-70s post-punk, fat drums.

## Genre audit, 19 Dec (Dary: "ORDENTLIG OCH NOGRANN GENOMGÅNG ... RÄTT TEMPO, RÄTT INSTRUMENTERING, RÄTT MELODISTIL", "SKIT I MINA INSTÄLLNINGAR")

Rule from now on: picking a genre gives the whole band by itself (who plays, recorded sound, amp, how each part plays, kit, drum levels, mix),
whatever was set before. Recipes: `STYLEPACK` (style recipes) and the `GREC(...)` genre recipes right after it in src/main.js.
Beat and tempo come from the genre preset unless the recipe sets them.

What the audit found before the fix (all genres dumped from a real saved state, then picked one by one):
- Hip hop and electronic genres played the Soul/Dance band with a jazz hollow-body guitar, Wurlitzer and tenor sax (Trap with a tenor sax).
- Rock had a piano and one strummed guitar; Metal used the Pop band style; Trap, House, Techno had acoustic kits.
- Parts, Plays, lead way, voices way, mutes, drum levels and mixer settings leaked from the genre before.
- Blues: the shuffle bass and guitar were swung twice (late, "syncopated"); Chicago shuffle had four-on-the-floor kick ("march").

Reference per genre (models: the best-known records of each genre):

| Genre | BPM | Kit | Band (sound > how it plays) | Model |
|---|---|---|---|---|
| Boom bap | 90 | SP-12 | bass Jazz bass > with the kick; Rhodes > held; vibes melody | Pete Rock, DJ Premier, Tribe |
| R&B | 88 | Studio drums | Jazz bass; clean guitar fills; Rhodes held; soft female voices | D'Angelo, Erykah Badu |
| Lo-fi | 78 | Vintage (Unruly) | upright; hollow-body; Rhodes held; heavy tape | Nujabes, J Dilla |
| Trap | 140 | TR-808 | bass with the kick (808 style); dark piano; bell melody | Metro Boomin, Future |
| Drill | 142 | TR-808 | bass with the kick; dark strings; minor piano line | Headie One |
| House | 124 | Studio drums II | octave bass; piano stabs; muted guitar | piano house |
| Deep house | 122 | TR-909 | short warm bass; Rhodes stabs; vocal pad | Larry Heard, Kerri Chandler |
| Techno | 132 | TR-909 | rolling octave bass; sparse stabs | Jeff Mills, UR |
| Electro | 118 | TR-808 | arpeggio bass; clav stabs | Kraftwerk, Bambaataa |
| Drum & bass | 174 | Studio drums | long low bass; Rhodes pads | LTJ Bukem, High Contrast |
| Breakbeat | 130 | Studio drums | punchy bass; guitar chops; clav stabs | Chemical Brothers |
| Dubstep | 140 | TR-909 | distorted bass hits; dark pad | Skream, Benga |
| Rock | 120 | Rock kit (DRS) | bass rock eighths (SVT); 2 crunch guitars L/R (Plexi + Orange) > rock | AC/DC, Stones, Foo Fighters |
| Punk | 176 | Rock kit (DRS) | picked bass eighths; 2 distorted guitars > all down-strokes | Ramones, Sex Pistols |
| Post-punk | 138 | Studio drums II | melodic bass; single-coil picking | Joy Division, The Cure |
| Metal / Double kick / Gallop | 140-160 | Heavy 4-piece | distorted bass; 2 high-gain guitars (Rectifier) > palm-muted power chords | Metallica, Maiden, Pantera |
| Pop | 104 | Studio drums II | bass; acoustic strum; piano; clean lead | (style recipe) |
| Funk | 102 | Small acoustic | punchy bass; single-coil chops; clavinet; trumpet stabs | James Brown, P-Funk |
| Disco | 120 | Studio drums II | octave bass; scratch guitar; piano comp; strings held | Chic, Bee Gees |
| Shuffle | 110 | Vintage (Unruly) | boogie bass; boogie guitar (Tweed); organ | ZZ Top, Status Quo |
| Blues shuffle | 96 | Studio drums II | Chicago bass boogie; crunch guitar boogie; piano; harmonica licks | (style recipe) |
| Slow blues / Minor blues | 62-66 | Vintage (Unruly) | walking bass; hollow-body; organ; lead guitar licks | B.B. King, Peter Green |
| Chicago shuffle | 120 | Vintage (Unruly) | boogie bass + guitar; barrelhouse piano; amped harmonica | Muddy Waters, Little Walter |
| Texas shuffle | 132 | Studio drums II | single-coil shuffle through a Bassman; organ; S-style lead | Stevie Ray Vaughan |
| Boogie | 150 | Studio drums II | boogie bass + guitar; boogie piano | Canned Heat, Hooker |
| Reggae | 76 | Small acoustic | one-drop bass; skank guitar; organ bubble | (style recipe) |
| Reggaeton | 95 | TR-808 | dembow; bass with the kick; short keys | Daddy Yankee, Bad Bunny |
| Afrobeats | 104 | Studio drums | bass; picked highlife guitar; soft keys; marimba | Burna Boy, Wizkid |
| Bossa nova | 128 | Small acoustic | upright; nylon > bossa (thumb bass + off-beat 7th chords); Rhodes; flute | João Gilberto, Jobim |
| Marches, Polka | 72-136 | Studio drums II | tuba oom-pah; horn after-beats; trumpet (polka: clarinet) | Sousa |
| Waltzes | 90 / 172 | Small acoustic | upright on 1; piano on 2-3; violins | Strauss |
| Tango, Habanera | 100-120 | Small acoustic | marcato upright + piano; violin | Piazzolla, Gardel |

New ways to play added for this: bass "With the kick drum (808 style)", guitar/keys "Bossa nova (thumb bass and off-beat chords)".

### Genre audit follow-up (19 Dec, late)
- Found: March, waltz, tango and polka played ONLY drums: the old "march/waltz/tango = drums only unless 'Add a band'" rule switched the recipe's band off after it was applied. Now a genre recipe with a band ticks "Add a band" (S.tband) so Tango = upright bass + grand piano + violin, waltz = upright + piano + violins, marches = tuba + horns + trumpet, polka = tuba + horns + clarinet. Untick it for drums only. Snare roll stays drums only.
- Tango/Habanera: drums down (dvol 18, tango has no kit tradition), upright 44, piano 62, violin 66. Measured (rms / sub / mid): Tango -20.3 / -1.7 / -10.6, Slow waltz -22.8 / -1.9 / -8.5, March -22.8 / -7.9 / -7.2.
- Drill: piano figure in the keys slot (Plays arp) + quiet violins; Afrobeats: marimba stabs + vibraphone line (no-synth-check only accepts a slot's own recorded names).

### Rock studio sound in the app (20 Dec, Dary: "bygg, in med rock")
Dary approved the offline Rock demo v7 (`tools/rock-demo/`, mp3s in the project's rock-garageband folder) and asked for it in the app, for Rock and Punk only ("passar naturligtvis inte på disco, reggae och waltz").
- Kit **Rock studio kit (DRS)** (`tools/drs-studio-premix.py`, `public/samples/drsst`, `src/drsstudio.json`): every DRSKit hit premixed from all 13 mics with the demo's chains (close EQ/comp, crushed room, bus glue, 2x HPF 42 Hz). KITLVL 24.0 = same rms as Rock kit (DRS) in the app. The app's parallel "fat" squeeze (through a 2.2 kHz low-pass) is off for this kit: it made the cymbals dull (measured 8-16 kHz band -42 dB instead of -21).
- Bass **Rock bass (studio, round)**: Growlybass at true pitch (`tools/rock-studio-samples.py`, `public/samples/rockbass`, notches 501/825 Hz, LPF 1.1k), own player JB2 in jbass.js, bass amp kind 'studio' (HPF 30, shelf -4 dB at 55 Hz, 3:1). Bass Plays "Rock studio" = the demo's own line.
- Guitars **Studio crunch guitar (amp capture)** (green DI -> NAM Bug333 crunch cab) and **Studio clean guitar (amp capture)** (black DI -> NAM JVM clean cab), pre-rendered per note (mf/f, 2 takes). Guitar Plays "Rock studio" (changes every bar), second guitar "Its own part".
- Real drummer: the demo's take (GMD drummer1/session3/18_rock_128 bars 37-52) is now the first Rock groove.
- Recipes: Rock = kit, bass, both guitars, Plays studio/answer, dvol 250 (preset scale), gtr 51 / gtrb 44, fat 0. Punk = same kit, bass and crunch guitar on both sides, punk Plays kept, dvol 220, fat 0. Other genres unchanged.
- Measured in the app (headless, `tools/rock-demo/app-render.cjs`, SOLO per part): Rock drums -23.9 / bass -22.7 / guitars -30.6 dB rms (demo: drums 0.8 under bass, guitars 7.5 under; app 1.2 and 7.9). Octave bands of the app's drums within ~2 dB of the demo's drum stem. Whole mix: app Rock -18.2 LUFS (demo -14.1, the app's master is quieter by design), Punk -16.8 LUFS.

### Solo march snare (20 Dec, Dary: "single march trumma typ till säckpipa ... slow march, revelj, quick march, tapto, arkebusering")
One field drum alone, to play along with bagpipes. Genre group **Pipe band**, six grooves named "Solo snare: ...": slow march 4/4 (72), slow march 3/4 (66), reveille/revelj (2/4, 108), quick march (2/4, 112), tattoo/tapto (2/4, 100), execution beat/arkebusering (60, muffled).
- Sound: the Tattoo drums kit (VSCO 2 CE marching snare drum3_marching, CC0), recorded only. Every stroke picks its own layer ppp..fff (dyn), so rolls and grace notes are really soft; rimshots use the kit's rim recording. Execution beat = draped drum, snares slack: same snare through HPF 70 / LPF 950 / +4 dB at 190 Hz (spectral centroid 1.0 kHz vs 3.0 kHz open).
- Beats: original rudiment patterns in Scottish pipe band / military field drum style, 8-9 bars each, written in `src/fielddrum.js` (taps, flams, drags, rimshots, closed rolls at 24 strokes/s with crescendo/diminuendo). Played bar by bar like the Real drummer grooves (Feel > Drummer shows "Solo snare: ..."; "Programmed beat" plays a plain outline in the step grid). Tempo, volume, mute and kit changes are heard at once/next bar.
- Levels (headless, drums only, active rms): slow 4/4 -27.7, slow 3/4 -27.8, reveille -28.1, quick -28.8, tattoo -27.8, Pipe march snare reference -26.3; execution trimmed to about -26. Demos: project folder pulse-16/solo-snare/.
- 20 Dec follow-up (Dary: "hör ingen virveltrumma", "spelar inga rolls", "bara trumma ska höras", headings with own menus, add bass drum/tenor/bagpipe). Cause of the silent snare on Dary's PC: the kick was soloed in the drum mixer (S.dmx.kick.s), which mutes every other drum. Now picking a march, Pipe band or Solo snare genre (soloDrum in main.js) clears drum solos/mutes, turns drums on, stops the band, song drum loops, stems, songs and Live; Pipe band and solo snare also load the Tattoo kit. "Snare roll" plays a real closed roll (fd 'sroll', 24 strokes/s, soft layers); "Programmed beat" brings back the old one. Genre is picked in two steps (#pgroup heading, #pgenre genre; #preset stays behind). Solo snare add-ons: Bass drum, Tenor drums (fdExtra), Bagpipe (lead = Highland bagpipe). Measured: slow march + bass drum: 42 % of energy under 150 Hz vs 3 % snare alone. Demos 7_ and 8_ in pulse-16/solo-snare/.

### Guitars ring longer (20 Dec, Dary: "gitarerna har överlag för kort klang")
Why notes were short (measured, headless):
- Most strum patterns wrote each chord shorter than the gap to the next one (strum 1.4-1.8 of 2 steps, Rock 'studio' pushes, Punk 1.7, slow-blues comping, lead melodies), and the note was faded out (tau 90 ms) at its written end. At 90-120 BPM every stroke died ~0.1-0.3 s before the next.
- glide.js cut every recording at 3.6 s with a linear fade from 3.0 s. Raw mean lengths (mf, rr1, onset trimmed): green hollow-body 4.6 s (low notes 5.7 s, still -15 dB at 3.6 s), Shiny archtop 6.2 s (-28 dB at 3.6 s), Emily 4.2 s (-22 dB at 3.6 s), black 2.7 s (never reached the cut). Studio crunch/clean were rendered 3.8 s long (unchanged).
- No gates on guitar paths; the mono lead already cut a note at the next note (kept).
Fix (glide.js + main.js gRing):
- Let it ring: a recorded-guitar note of a sixteenth or longer keeps sounding after its written length, through the recording's natural decay, until the part plays its next note or chord (GL.choke per part key; Lead 2 and octaver doublings have their own key). A note is never made shorter than written. Not ringing: palm mutes, Muted guitar, dead strums (chuck), notes under a sixteenth (stabs, reggae skank, funk), comping (e.dry), imported songs' written notes, a part whose Note length is under 100 %. Stop ends ringing notes where they were written (as before). Notes scheduled out of order still stop each other.
- Per-library cut: black/Emily 4.4 s (= whole files), green and Shiny 5.0 s, studio 4.0 s; the last 0.8 s fade is squared (sounds like a decay, not a cut). Memory when a guitar is fully loaded: green +28 % (~83 -> ~106 MB), Shiny +35 % (~39 -> ~53 MB), Emily +17 %, black and studio +0. Voices are stopped at the next stroke, so the number of playing nodes is about the same.
Before/after (8 bars, guitar solo, levels in dB, p10 = quietest 10 % of the playing time relative to the loud parts, i.e. how deep the gaps between strokes are):
| render | rms before / after | p10 before / after |
|---|---|---|
| Rock genre (studio guitars) | -27.3 / -26.7 | -17.3 / -11.6 |
| Punk genre | -22.8 / -22.6 | -3.6 / -3.6 (already continuous) |
| Hollow-body, Strum, 90 | -26.1 / -25.5 | -7.8 / -5.0 |
| Clean electric (Emily), Strum, 90 | -26.4 / -25.7 | -7.8 / -4.8 |
| Jazz (Shiny), Ring, 70 | -27.7 / -27.2 | -7.3 / -6.4 |
| Acoustic steel, Ballad, 70 | -28.7 / -28.7 | -8.9 / -8.7 |
| Solid-body clean, Note by note, 90 | -28.7 / -28.7 | -5.2 / -5.4 (already rang, unchanged) |
| Clean lead guitar (Lead), 90 | -29.3 / -29.7 | -18.8 / -14.2 |
Rock/Punk approved sound: same level and attacks, only the space between strokes is filled. Not done: re-rendering the studio crunch/clean notes longer than 3.8 s (needs the NAM render tool).


## Tough, rhythmic music audit, 20 Dec

Dary: "jag vill kunna spela tuff och rytmisk musik". Measured Rock, Punk, Metal, Post-punk, Funk, Double kick gallop from `?reset` in headless Chromium.
Timing: every AudioBufferSourceNode.start logged (time, buffer, caller), onset = time to 10 % of the buffer's peak, compared with the nearest drum hit.
Sound: 8 bars through the app's own output, LUFS (pyloudnorm), peak, 10 ms envelope crest per band, band energies. Reference: approved Rock demo v7.

| Found (before) | Fix | After |
|---|---|---|
| Real drummer plays 15-30 ms off the grid, band played the exact grid: bass 10.6 ms, guitar 11-14 ms mean off the drummer | Band locks to the drummer (Feel > "Band locks to the drummer", on): each band step moves to the drummer's nearest kick/snare/hat hit within 35 ms | bass 0.4-0.7 ms, guitar 1.5-9 ms |
| Strums started on the beat, 12 ms a string (a 6-string chord ended 60 ms late) | Strum centred on the beat (starts 40 % of its length early), at most a third of a sixteenth across the strings | in the numbers above |
| Karoryfer palm-muted and ordinary takes reach a tenth of their peak 4-23 ms after the file starts | glide.js starts each note that much earlier (ON(b), cached on the buffer) | Metal guitar 27.5 -> about 15 ms (rest is the strum) |
| Metal / double kick: kick tails piled up, sub < 60 Hz only 3 dB under the whole mix, kick crest 7.9 dB; guitars 7 dB under the bass | Kick strokes < 0.16 s apart damp the previous stroke; Metal/Double kick/gallop recipes fat 60 -> 25, guitars 58/55 -> 82/78 | sub -8 dB, kick crest 11.3 dB |
| Hard genres -17 to -21 LUFS, peaks -6 to -8 dBFS (demo -14 LUFS) | Master > Loudness: Normal (as before) / Loud (+4 dB into the limiter) / Very loud (+7 dB); Rock, Punk, Post-punk, Metal, Double kick, gallop, Funk, Breakbeat pick Loud | Rock -14.4, Punk -13.1, Metal -14.5, Post-punk -16.6, Funk -16.9; peaks -3.5 to -4.4 |

Clips: /mnt/project-files/pulse-16/tuff-rytmisk/FORE_sedan_EFTER_<genre>.mp3 (before, then after).

## Volca Drum-style drum machine, 20 Dec (Dary: "kan du lägga till en fet trummaskin Korg Volca Drum")

Hand-picked exception to the no-synth rule (like the keyboard synths): src/vdrum.js, its own panel "Drum machine (Volca Drum-style)" under Drums.
Starts Off every time; never in the kit picker; genres, presets, kits, songs and the band can't reach it (no-synth-check part 7).
Plays through the Drums channel (mixer, Drums volume, Drums on/off, Solo), divided by the kit's KITLVL so its own level stays the same whatever kit is picked.

| What | Measured (headless Chromium, app output, DRS kit vs machine, same beat copied from the drum grid, band off) |
|---|---|
| Level, Fat analog kit, Volume 80 | 60 Hz high-pass + presence weighting: kit -35.4, machine -35.1 dB (LEVEL .24). Crest 15 dB (saturation keeps the attacks) |
| Spectrum | machine has more sub (20-100 Hz -1.7 vs -4.1 dB share) and less 300 Hz-4 kHz (snare body is synthetic): the fat 808-like character |
| Timing in sync with the band | machine kick vs nearest kit hit: -1..+1 ms (same grid and swing, Live groove swing too) |
| Unplugged when silent | worklet disconnects 1.2 s after the last sound (checked: not plugged 2.5 s after stop) |

Demo: /mnt/project-files/pulse-16/volca-drum/Volca_Drum_style_7_kit.mp3 (7 kits x 2 bars, the last bars with live knob turns, a step lock and a pattern change).

## Five famous synth sounds (20 Dec, Dary: "implementera Braams, Yamaha CS-80, Supersaw, FM-bas, Sync-leads")

Hand-picked only, like the other keyboard synths: "Keyboard plays" (Braams, CS-80-style, Supersaw, FM growl bass, Sync lead) or a song part's Instrument menu (Synths group). Genres, presets and the band never pick them (tools/no-synth-check.mjs part 6). Own worklet `p16-iconic` in src/iconic.js, hosted by makeSynth's `proc` option (so mixer twins, unplug-when-silent and reverb routing work the same). Settings: localStorage `pulse16iconic`.

| Sound | How it is built | Variations |
|---|---|---|
| Braams | 5-7 detuned saws + saw an octave down + pulse + sub sine, 4-pole ladder opening over ~250 ms, brass "rasp" (31 Hz filter flutter), pitch blat into the note, tanh saturation, own 6 s hall (8-line FDN) | Inception braam, Dark brass swell, Distorted braam hit |
| CS-80-style | two detuned channels (saw + PWM pulse), 12 dB high-pass then 12 dB low-pass, filter contour with initial level, slow brass swell, delayed vibrato, analog drift, 3-tap ensemble, 7-8.5 s hall; mod wheel = vibrato + brilliance (ribbon/touch) | Blade Runner brass, Blade Runner pad, Vangelis lead |
| Supersaw | 7 saws with the JP-8000 detune offsets and mix curves (Szabo), high-pass at the note's pitch, free-running phases, 24 dB filter, chorus + width | JP-8000 supersaw, Trance chords, Hoover-wide lead |
| FM growl bass | 3-operator FM stack with feedback, index moved by a tempo-synced wobble and the envelope, wavefolder, formant ("talk") filter, sub, distortion | Growl bass, Yoi bass (talking), Metallic FM reese |
| Sync lead | osc A hard-synced to osc B with band-limited resets, filter contour sweeps A (Prophet-5 Poly-Mod), 4-pole filter, distortion | Prophet sync lead, Screaming sync, Sync brass (poly) |

Levels (headless app, master tap, ~1.2 s after a held key/chord): Poly D -24.4, OB-X8 chord -21.0, Braams chord -22.6, CS-80 chord -25.2 (still swelling), Supersaw chord -26.7, FM bass -25.3, Sync lead -25.5 dB. Offline: every variation within about 3 dB of its sound's first one; Supersaw peaks kept under -1.5 dBFS.
Demos: /mnt/project-files/pulse-16/iconic-synths/ (one mp3 per sound: first variation full phrase, then the other two).

### Drum machine gets its own mixer channels (20 Dec, Dary: "syns inte mixern")
- The machine now has seven mixer channels in the group "Drum machine": one per part (Kick, Snare, Closed hat, Open hat, Clap, Tom) and the Resonator, each with fader, On/M/S, pan, EQ, dynamics and sends. The worklet has 7 stereo outputs.
- It no longer goes through the Drums channel, so soloing a part works and the Drums on/off button doesn't touch it (its own On button does). Straight to the output, like the stems.
- Level re-measured (same method): weighted kit -35.4, machine -35.0 dB (LEVEL .125); hats lowered (part level .55/.5) because they no longer pass the drums chain. Timing vs kit -1..+1 ms.
- Button "Drum machine ↓" in the Drums header opens and scrolls to the module.

## Synth matching on real synth recordings (Dec 20 2026, Synth studio thread)

Test set: NSynth test split (Magenta, CC BY 4.0, `storage.googleapis.com/download.magenta.tensorflow.org/datasets/nsynth/nsynth-test.jsonwav.tar.gz`),
single 4 s notes of synthetic / electronic instruments at velocity 100-127. Each synth's matcher (src/synthfit.js fitCore, budget 360)
renders candidates with the real engine; distance = average dB difference per band and frame (same as the app shows).

| note | Poly D before → after | OB-X8 before → after | Juno |
|---|---|---|---|
| bass_synthetic_134-052 | 2.49 → 1.68 | 3.82 → 1.58 | 2.89 |
| bass_synthetic_009-039 | 4.56 → 5.10 | 5.49 → 3.61 | 7.34 |
| keyboard_synthetic_000-047 | 13.2 → 12.9 | 15.0 → **1.93** | 6.97 |
| flute_synthetic_000-049 | 3.3-4.0 → 5.16 | 4.1-5.0 → 5.16 | 4.6-5.2 |
| keyboard_electronic_003-065 | 1.73 → 1.75 | 1.81 → 0.89 | 1.72 |

"After" = the search also starts from every preset of that synth (fitPatch `starts`, now the default for Poly D and OB-X8 in every caller:
Synth studio, Match a sound, whole-song synth version). Best synth per note: median ~2 dB before, ~1.7 dB after; the worst miss (13-15 dB)
became 1.9 dB. Runs differ by about ±1 dB (random steps in the search). Clean single notes are close; full mixes (~8 dB) remain the weak spot,
use stems or a clean solo passage. A/B clips: project files `pulse-16/synth-studio/` (original, then Poly D, OB-X8, Juno).

### Drum machine plays a song's drums (20 Dec, Dary: "vill kunna spela volca som trumkomp till en sång")
- Hand pick only: "Plays the song's drums" in the drum machine panel, or the tick box "Drum machine plays the drums" in the Song tab (both switch it on). The song's own drum part is then silent; untick and it plays again.
- song.js exposes window.__songGrid (song tempo x Speed, bar 1 at the pickup, no swing); the machine follows it while the song plays. Checked: kick events land on song steps 0, 4, 8, 12... exactly.
- no-synth-check part 7: only vdrum.js may set window.__songDrumsTaken.

### Drum machine in the kit pickers (20 Dec, Dary: "ser inte volca", looking under Drums > Category "Drum machines")
- "Volca Drum-style drum machine" is offered in the kit pickers (Drums, mixer card Category "Drum machines"). vdrum.js adds it at runtime and catches the pick before the app (capture listener + stopImmediatePropagation), so the app's saved kit never becomes it; genres/presets can't pick it.
- Picking it: machine on, recorded kit off (Drums button). Picking a real kit: machine off, kit on again. On app start it is off and a kit it had taken is given back.
- no-synth-check part 7: the pick must be caught as above; main.js and index.html may not name the choice.

### Drum machine: one mixer channel unless each drum is picked (20 Dec, Dary: "visa inte separata trummor i mixern för volca utan bara om trummor väljs som eget instrument")
- Default: one mixer channel "Drum machine" (all parts summed). The panel button "Mixer: one channel / each drum" switches to a channel per part + Resonator and back (saved). Level unchanged (sum of the same gains).

### Volca as the drum kit plays the app's beats (20 Dec, Dary: "nu visas ändå en kick separat vid val av volca", "behöver drumbeats som fungerar till volca nu tar den inte de val som finns")
- Picked as the kit, every drum hit of the app (genre beats, real drummer, fills, solos, songs) plays on Volca's parts instead of the recorded kit: kick, snare, closed hat (also shaker, ride), open hat (also crash, longer), clap (also rim, cowbell, higher), tom (low/high/conga at different pitch). Track mutes, solos and volumes of the drum grid apply. Its own pattern sequencer rests meanwhile.
- It goes through the Drums channel (Drums card fader, M, S, EQ, sends); no separate Drum machine/Kick card in the mixer then.
- Level (DRS Rock kit vs Volca as kit, same beat, band off): rms -35.2 vs -35.7 dB (KITX 1.9 / kit level). Peaks 10 dB lower (the drums' parallel compression holds the synth kick's sub).

### Volca fuller, louder, more beats (20 Dec, Dary: "lite få trummor i volca det låter tunt", "volca har aldeles för lågt ut ljud", "ge volca några fler genrer som blues och jazz och mer komplexa spelmönster", "väljaren av beat visar inte vilket beat som spelar")
- Before: as the kit, Rock with the real drummer measured -31.9 LUFS vs the DRS kit -25.1 (Post-punk -37.5 vs -31.9); only kick, snare and closed hat sounded, and ride/crash/rim/toms all shared a part and cut each other. Standalone (Play alone) -35 to -36 LUFS vs -25 for the recorded kit. Earlier matching was by weighted rms on a programmed beat; now matched by integrated loudness (ffmpeg ebur128) on real-drummer beats.
- As the kit every app drum has its own voice: kick + sub (41 Hz sweep), snare + wires (HP noise + 236 Hz body), closed hat, shaker, open hat, ride (metallic saw FM + BP noise), crash, clap, rim, cowbell (two square-ish saws 560/845 Hz), low/high tom and conga. Extras take the drive/bit of the part they sit with, so kits keep their colour; they sound on the six part channels. Velocity curve v^0.6 (soft real-drummer notes were far too quiet).
- Levels after (LUFS, band off): as kit Rock -25.0 (DRS -25.1), Funk -20.4 (DRS -22.3). Play alone Four on the floor -24.8, Blues shuffle -25.5, Jazz swing -28.3. LEVEL .125 -> .42, KITX 1.9 -> 1.13.
- New beats: Blues shuffle, Slow blues 12/8, Jazz swing (12-step triplet patterns: each step = a third of a beat, the band's swing is not added on top), Funk (ghost notes), Hip hop, Reggae one drop, Bossa nova, Disco, Punk, Rock with fill. Steps cycle off/on/accent/ghost. "Fill every 4th bar" button: snare/tom fill on the last beat, crash (open hat) on the next downbeat.
- Beat picker shows the beat of the current pattern ("(edited)" after step changes, "Own beat" otherwise), and "App plays: <genre>" while Volca is the kit.
- A/B clip: /mnt/project-files/pulse-16/volca-drum/Volca_AB_fullare_starkare.mp3 (before as kit, after as kit, then Blues shuffle, Jazz swing, Funk standalone).

### Volca: the whole drum set in its own sequencer (21 Dec, Dary: "fortfarande fattigt trumset")
- The sequencer had six lanes. Now 13: the six sound parts plus Ride, Crash, Rim, Cowbell, Shaker, Low tom, High tom (the same extra voices it uses as the kit; their sound follows the kit). Kick always plays with its sub, snare with its wires, also when Volca plays alone. Old saved patterns get empty extra lanes.
- Every beat got parts for the new lanes (crash on bar 1, shaker, rim clave in Bossa nova, ride in Jazz swing / Breakbeat / Slow blues, cowbell in Electro, toms); new beats Latin (cowbell) and Big rock (ride). The fill now runs high tom -> mid tom -> low tom, crash on the next downbeat.
- Level, Play alone (LUFS): Four on the floor -22.5 (was -24.8), Big rock -22.4, Latin -21.6, Jazz -26.6, Blues shuffle -23.0; recorded DRS kit in Rock -25.1. Left about 2 dB above the kit since Dary found it too quiet.
- A/B: /mnt/project-files/pulse-16/volca-drum/Volca_AB_hela_trumsetet.mp3 (Four on the floor before, after; then Big rock, Latin, Jazz, Blues shuffle).

## Poly D vs a real Minimoog (21 Dec 2026)

Reference: Legowelt's free Minimoog pack (223 WAV, 1970s Model D #5529). Specs: Moog Model D manual (cutoff 10 Hz-20 kHz, "10 Hz-32 kHz" in Modifiers; contour 0-4 octaves; attack 1 ms-10 s; decay 4 ms-35 s), Huovilainen DAFx 2004 ladder.
- Automatic matching (fitCore, 63 samples) could not tell old and a full "Model D mode" apart (6.7 vs 6.8 dB); the fitter's run-to-run noise is ~1 dB and it picks odd patches. Hand analysis worked better.
- SimpleWave2 (one saw): harmonics 1-40 match within 0.5 dB once set by hand at the exact pitch (the first A/B was 23 cents off). Real difference 1: above ~8 kHz we were 3-18 dB darker (polyBLEP roll-off + filter max 21.6 kHz). Fix (worklet `top` flag, Poly D only): oscillator top-octave make-up (one-pole shelf at 10 kHz, +6 dB top) and the open filter may reach 0.95 x sample rate.
- Real difference 2 (Dary: "special attack"): the sound starts dark and the filter opens over ~0.25 s (4-8 kHz band +35 dB), loudness attack ~20-25 ms. That is the patch, not the engine: new preset "Model D saw swell".
- `mg` flag (not used by any panel): mixer drives the ladder, no resonance bass make-up, contour 4 octaves, cutoff 10 Hz-32 kHz, contour bleed thump. Kept for further study; changes preset levels a lot (Plucked bass -11 dB).
- Clips: project files pulse-16/polyd-vs-minimoog/ (v4 = final). Dary: "good enough för nu".

## Juno vs a real Juno-106 (21 Dec 2026)

Reference: Legowelt's free Juno-106 pack (250 WAV, recorded mono). Method learned on the Poly D: exact pitch, hand-set patch, compare half-octave band levels over time (harmonic-by-harmonic Goertzel misses the top when the pitch is a hair off).
- Clean saw: real = open filter with the HPF at 0 (bass boost); worklet `lsh` low shelf (lsh 2 at 100 Hz) + the `top` fix gives every band within 1 dB to 6 kHz. Juno base patch now has `top:1`.
- Bass: the "anslag" is the filter snapping open and closing over ~0.5 s (cut .3, cont .75, fd .75). Dary: "bra".
- "String Simple Chorus" was a poor reference (thin pulse); Dary picked "String Stringmachine": C+G chord, three voices ~1 Hz apart, 6.6 Hz shimmer (LFO pitch +-48 cents) plus chorus I, HPF ~350 Hz (`lsh:-1, lsf:350`), flat 200 Hz-3 kHz then steep, long fade. Dary chose the three-voice version.
- New presets (old ones unchanged): Synth Lead "Juno-106 clean saw", Synth Pad "Juno-106 string machine", Synth Bass "Juno-106 bass". Levels matched to neighbours (-15..-18 dB offline).
- Clips: project files pulse-16/juno-vs-real/.

## Recorded | Synth per band part (21 Dec 2026, Dary: "alla musikgrupper ... analog eller synth på samma sätt som basen")

- Every band part has a Recorded | Synth switch and synth categories in its Sound list (also Category in the mixer). Engine: src/bandsynth.js,
  one engine per part, so the keyboard panels are not touched. Default is always recorded; genre, style, sound preset and ready-made songs go back to recorded.
- Levels: tools/bandsynth-levels.mjs renders all 56 sounds offline and evens them to -24 LUFS (plucks capped at -6 dBFS peak) -> src/bandsynth-levels.json.
  Per-part offset (PART in bandsynth.js) measured at the part's channel in the app, RMS recorded / synth: Punk gtr -21.1 / -22.8, Funk bass -19.2 / -19.9,
  Funk keys -25.2 / -25.5 (keys lowered 2 dB after that, their peaks were high), Funk lead -30.0 / -27.5.
- Load (offline, per part): 1.1 to 4.1 % of one core. Not judged by ear yet.

### Dec 21, 2026: piano in the guitar's place went through the overdriven amp
Dary: "bytte rythm från gitarr till piano och det skapade jättemycket knaster". Picking Pianos on the Guitar card kept the guitar's British crunch amp. Measured at the part's channel with Clavinet: rms -9.9 / peak -0.5 dBFS through the amp (flattened), -11.7 / +1.5 on Direct. A sound that is not a guitar or bass in those places now plays on Direct, and the amp returns with the next guitar. Part levels now glide (12 ms) instead of jumping when the sound changes.

## Blues shuffle in the way of the approved Rock (21 Dec 2026, Dary: "ljuden som spelas låter bara trötta och tråkiga")

- Before: -24.0 LUFS against Rock -14.2; Studio drums II, Chicago bass, crunch guitar, piano, harmonica.
- Version 1 rejected: drums "synkoperat och med dålig tajming och ljudbild" (the drummer 5 take, about 25 hits a bar, played at 96 instead of 72), and the electric bass; Dary wants a stand-up bass.
- Version 2 approved: drummer 1 (the approved Rock's drummer), rock-shuffle 125, bars 17-24, kick on every beat and snare on 2 and 4, half of his time offsets (tools/blues-groove.py);
  Rock studio kit (DRS), the recorded Upright walking (Plays "Walking blues"), Studio clean guitar on 2 and 4 ("Blues comp"), Studio crunch guitar boogie low under it, 108 BPM, no lead. -15.5 LUFS, peak -3.4.
- The app starts with this. Chicago, Texas, slow and minor blues and Boogie are unchanged and still use the older sounds and the drummer 5 take.
- Clips: project files pulse-16/blues/.

## Synth tracks (21 Dec 2026)
Four sequencer tracks with a synth each (src/synthtracks.js), hand-picked and off at start, with the same evened-out sound list as the band parts' Synth switch. Loudest moment of the built-in example at the tracks' own channels: -16, -21, -20, -18 dB. Notes are made ahead in a worker (src/synthbake.js); against the same notes played live the levels were within 0.7 dB. Sounds with glide play live. Audio load in the cloud (median, varies about 5 points between runs): band 31-35 %, with the tracks 40-41 % (all live: 43-51 %).

### Volca: hear it on its own (22 Dec, Dary: "om jag vill testa eller skapa nya drumbeats på volca måste jag kunna lyssna på dom separat i volca", "och volca presets som industrial m fl")
- "Solo: only drum machine" in its panel = the mixer's solo on its channel(s) (Drums while it plays as the kit): band, kit, synths and songs silent; click again and everything is back. Not kept: cleared at app start and when the machine is switched off. Test: with solo on and all Volca lanes muted the master measured -69 dB (band alone -22).
- S button per drum lane (not saved): only the soloed drums play.
- "Listen: Try a kit…": two bars of the kit with a beat that suits it (Industrial with Industrial, etc.), everything else silent, then the own sound and pattern as before. No level change.
- 22 Dec, Dary "try knappen visar inte vilket kit som spela": the Try picker keeps showing the kit being heard, with ▶ (again) and "Use this kit" (loads it under Kit). No sound change.

### Volca: genre kits, Beat sets the kit, tempo in the panel (22 Dec, Dary: "ganska liten skillnad på när man väljer kit och genrer i volca, skulle vilja ha mer kit och mer varierade trumval beroende på genre. saknar möjlighet att ändra tempo")
- Measured first (Play alone, each kit with its beat, energy share per band): the sub under the kick carried ~90 % of the energy below 150 Hz in every kit, so kits sounded alike. Now the sub level is per kit (SUBK: 808 .7, Boom .55, Fat .45 ... Blues .22, Punk .18, Latin .08, Jazz 0); old saved states keep .62.
- 8 new kits: 808 boom (hip hop), 909 house, Jazz brushes, Blues room, Punk garage, Reggae rimshot, Latin percussion, Disco. After: share <150 Hz ranges 26 % (Jazz) to 96 % (808); >5 kHz 2 % to 45 %. Loudness -13.7 (Punk) to -21.6 LUFS (Latin); Jazz brushes -29.9 (soft by nature, mostly ghost notes).
- "Beat sets the kit" (on by default, untick to keep own sound): loading a beat picks its kit (Hip hop -> 808, Jazz swing -> brushes, Blues -> Blues room, Punk/Post-punk -> Punk garage, ...).
- Tempo box in the panel = the app's tempo (#bpm), so band and machine stay together; works while playing.
- Clip: /mnt/project-files/pulse-16/volca-drum/Volca_genre_kit.mp3 (Fat analog, then 808, 909, Jazz, Blues, Punk, Reggae, Latin, Disco).
- "Leads the band" (Dary: "om jag vill utgå från att volca styr så vill jag kunna välja det för resten av bandet", "som ett aktivt val"): on/off button, off by default, S.vdlead (saved with songs). Counts only while the machine is on and not used as the kit: the app's drums rest (trig/fdTrig), band shares tempo and swing, a bass on "With the kick drum" follows its kick. Test: band (bass) + drums -20.7 dB; lead on with Volca lanes muted -36.7 (drums silent); lead off restores. Hook for the Workflow tab: window.__p16vd {lead(on), leading(), kick(), patterns(), pattern(name), kits(), kit(name)}. No level change.

### Volca: snare and Character analog <-> digital (22 Dec, Dary: "tycker inte volcas trumljud är optimala. borde kunna variera mer mellan synth och analogt sound", snare bothers most)
- Snare measured alone (Fat analog, Rock): energy 150-400 Hz 20 %, 400-1500 Hz only 2 % (a hole: honky, thin), noise in a narrow 3.4 kHz band. Now: body sine 190 Hz + a second body tone 330 Hz (as in two-oscillator analog snares), noise low-passed at 6.5 kHz and 4.8 kHz instead of band/high-pass. After: 150-400 Hz 17 %, 400-1500 Hz 12 %, 1.5-5 kHz 39 %, >5 kHz 32 %. -19.8 vs -19.0 LUFS. Kits that override the snare keep their own; a saved sound changes when its kit is picked again (the wires part changes at once).
- "Character" knob for the whole kit (default middle = unchanged). Analog: +drive (level compensated), a little longer, three round-robin variants with small pitch/level drift (so made hits are still reused), high-pass noise -> band-pass. Digital: bit reduction .42, folding .22, metallic ring on noise, shorter. Rock beat: analog -16.2, middle -18.3, digital -17.5 LUFS; >1 kHz share 15 % (analog) / 10 % (middle) / 27 % (digital).
- Clip: /mnt/project-files/pulse-16/volca-drum/Volca_virvel_och_character.mp3 (snare alone before, after; then the Rock beat analog, middle, digital).


### Recorded basses (20 Dec, Dary: "du måste hitta bättre basar alla utom stand up suger ... jag vill kunna spela tuff och rytmisk musik")
Cause: every electric bass in the picker (Jazz bass, punchy, gritty, rock, Blues, Slap, Fretless) is the same Karoryfer Growlybass recording (one Squier Jazz bass, fingers) with different effects; the Rock bass is the same recording again.
Searched free real recordings: Karoryfer Meatbass and Sneakybass are double basses (not electric), Big Little Bass is a bass played high up the neck, Fashionbass (KB-Simmony, fingers, neck pickup, sparse notes) kept as a reserve. Picked **Black And Blue Basses** (CC0, 2023): two real 5-string basses, every semitone recorded.
New sounds (old ones kept, nothing removed):

| Sound | Recording | Layers in the app | Trim dB | Solo Rock 4 bars, gated rms before trim |
|---|---|---|---|---|
| Finger bass (5-string, neck pickup) | darkblack (Washburn AB-95, fingers) | mp / f / real staccato, 2 takes | -2.3 | -19.6 |
| Finger bass (driven, dUg pedal) | same + Tech21 dUg capture, parallel blend | same | -3.9 | -18.0 |
| Picked bass (bridge pickup) | babyblue (Thunderbird-style, pick) | f / ff, short = ff damped after 0.12 s | -1.4 | -20.5 |
| Picked bass (rock, dUg pedal) | same + dUg | same | -3.7 | -18.2 |
| Picked bass (palm muted) | babyblue ff, damped by the hand (decay 90 ms after 60 ms, top end down from 12 ms) | | 0 | -22.2 |

Reference: Rock bass (studio, round) -21.9 (approved 20 Dec). After trims all within 0.5 dB of it; in the full Rock band all renders -19.8 to -21.1.
- Samples start ~25 ms after the file start (finger noise): cut to the attack, so the bass plays on the beat.
- Karoryfer names are one octave above sounding pitch (darkblack_e2 = 41.2 Hz = E1), checked by autocorrelation.
- Raw DI was ~8 dB darker at 1.5-5 kHz than the approved Rock bass: EQ +6 dB at 2.5-2.8 kHz baked in.
- Each sound opens with amp 'Direct' (the drive is in the recording); the bass amp picker still works on top.
- Method: tools/rock-demo/app-render.cjs (new SND='bass=…' picks a sound), Rock genre, SOLO=bass; /tmp meas script = gated 50 ms rms over 10 % of max.
- Demos: /mnt/project-files/pulse-16/basar/ (0 = bass alone all six in a row, 1-9 = Rock and Punk with the band).
- Not done yet: genres and song import (GM 33/34) still default to the old Jazz bass family until Dary picks which new bass goes where. No free slap or fretless recording found.
- 22 Dec, Dary "ja tack" to the defaults: Punk now starts with **Picked bass (rock, dUg pedal)**, Rock with **Finger bass (driven, dUg pedal)** (STYLEPACK Punk, GREC 'g:Rock'). Saved songs keep their bass; Rock bass (studio, round) stays in the picker. App renders 8 bars full band: Rock -14.1, Punk -15.4 gated (demos basar/10, 11).

## Unison and the free open-source synths (22 Dec 2026)
- Read (not copied) the source of Surge XT, OB-Xd, Odin 2 and Dexed. Our oscillators (polyBLEP), ladder (2x oversampled) and RC envelopes are on par. Missing: unison per oscillator (Surge up to 16), per-voice "slop" on filter and envelope (OB-Xd), more filter flavours (OB 4-pole, diode, K35, SEM in Odin), DX7-exact FM (Dexed).
- Built unison first: worklet `uni` (1-7 copies) and `ud` (spread in cents) for saw, reverse saw and pulse, mixed before the filter. Juno panel Effects > Unison (Patch/Off/3/5/7).
- A/B clips in pulse-16/unison-ab/. Dary picked B for Warm pad (uni 5, 14 cents), Fat saw lead (5, 12) and Analog bass (3, 7, with a snappier filter contour). Brass: neither rebuilt version sounded like brass; next step is a real Juno-106 brass recording as reference.
- CPU: about +40 % for a poly pad chord with 5 copies, about nothing on the mono bass. Levels within 0.7 dB of before.

## Lighter engine, same sound (23 Dec 2026, engine review stage 2)
- Filters at 0 dB are left out of each part's chain (amp: input push, mid, bass, tone, presence, cabinet; effects on parts that are not the lead: body, warm, air). They changed nothing and cost up to ten filters per part. No sound setting was changed.
- Amp, tape and ceiling curves have an odd number of points, so silence in is exactly silence out and the room reverb can rest when the band is stopped.
- Checked: the same noise and tones through all 25 amps on guitar, bass, piano and lead, knobs at 50 and turned (400 cases): old and new differ by at most -78 dB relative to the signal (median -93 dB). Whole Rock and Blues shuffle mixes: old against new differs as much as old against old (-68 dBFS, the band's own small chance).
- The first turn of an amp knob brings its filters in beside the chain with a 10 ms fade; moving wires under a ringing note clicked now and then in the test.

## Decent Sampler / Pianobook libraries (25 Dec 2026, Dary chose "Decent Sampler-läsare")
- Dary pasted a list of free plugins. Checked: Spitfire LABS was shut down 31 Oct 2026 (moved to Splice INSTRUMENT); Komplete Start (Kontakt Player 7.6+), BBC SO Discover, Ample Lite, SSD Free and Creative Toolbox are closed plugins that a web app cannot run. Only Decent Sampler's open .dspreset format (XML + WAV/FLAC) can be read by Pulse 16.
- Pianobook packs are free for making music but may not be passed on, and need a free login to download. So they never go in the repo: Dary downloads them and opens them in Sampler > "Open zip / .dslibrary…" (or "Open SFZ / Decent Sampler folder…"). The import saves the instrument under My instruments (like the SFZ import): close microphone group kept (first group of each note and strength), up to 3 strengths, start/end points, groups set enabled="false" skipped, release samples not used.
- Suggested first pianos: Steinway Grand, Mason & Hamlin Model A, The King's Upright. Test: tools/dspreset-check.cjs.

## Dec 25 2026: Sampler tab (src/samplerdesk.js, src/smpkit.js)

- Level: the kit's own beat recorded, cut to pads and played back at default volume: -23.9 dB RMS against the kit's -24.2 dB, peak 0.81 against 0.87.
- Audio thread: song alone 29 % (median), with 32 loop pieces playing along 29 %. Each pad's sound is worked out when a control moves, not while it plays.
- Only recordings: no oscillators. Tested with synthetic test signals and the app's own guitar recordings; not judged by ear yet.

### Volca: Play alone and ▶ say what they play (25 Dec, Dary: "play alone och playknappen spelar inte samma sak")
- Not a sound change. ▶ next to Listen plays the kit in that list for two bars with its demo beat; Play alone plays the kit under Kit with your own pattern. The ▶ button now reads e.g. "▶ Boom (long kick) + Rock beat", and next to Play alone it says "plays Fat analog + your Four on the floor pattern".

## Dec 26: + Add part, and glockenspiel silent in songs

- An instrument that a song loaded first (`prepSnd` in `src/main.js`) was fetched with the wrong options, so the glockenspiel asked for .wav files that do not exist and stayed silent for the whole session. Songs now use the same options as the band (`SFZL`). The same line for a hand-picked sound is corrected too.
- A song's choir part can have a choir of its own; before, it always sang with the band's Voices sound.
- Level of a new part alone, in Ode to Joy (whole song: about -15 dB RMS): orchestra solo instruments -19 to -21, guitars -24, keys and mallets -30 to -38, choir tapes -42 to -45. The start volumes in `src/addpartwin.js` (`startVol`) even this out.
## Downloaded libraries in the lists (26 Dec 2026, Dary: "importera, bygg och lägg till i instrumentlistan")
- Dary asked where steel and slide guitar are and wanted a fatter clean Les Paul. 'Slide guitar' and 'Steel guitar' were only in the Lead list and are glide.js effects on the Karoryfer green guitar, not slide recordings; 'LP-style' is Emilyguitar (an Epiphone "Emily the Strange" with flatwounds), not a Les Paul.
- Downloaded from Pianobook to Dary's PC: Nick's LP Studio (2001 Gibson Les Paul Studio, neck pickup, DI through a tube preamp, 4 strengths), Lap-Steel Articulations (Jack Brough: open, slide up, slide down; single strength) and Steinway Grand (Jon Meyer: 4 strengths, 2 round robins, release samples).
- Not redistributable, so tools/local-instruments.mjs builds them on the PC: unpacks the zips into public/local-samples/pianobook, turns each .dspreset into an .sfz, sets each to the Upright piano's loudness (-27 dB, hard notes around the middle) and lists them in src/local/pianobook.json (both git-ignored). main.js adds the list to CAT (guitars in Rhythm guitar + Lead with the Clean combo amp, steel in Lead + Rhythm guitar, pianos in Keys + Lead), one round robin in memory, strummed like the other guitars. Names end in "(Pianobook)".
- Steinway preset slip: F6 Dyn1 RR2 has rootNote 37; the tool uses the root the other round robin gives the same zone.

## 26 Dec 2026: A song built from a recording plays the same from its files (Dary: "implementera den", "midifilen ska gå att spela")

- Found: a song opened on a computer that already had another drum kit kept playing the old kit, at the new kit's level (`openState` changed the setting but not the loaded kit). `refreshAll` in `src/main.js` now loads the kit the song asks for.
- Mellotron '8VOICE CHOIR' is up to 40 cents apart from note to note. Measured per note in `src/choirtune.json` and corrected when a note plays, so the choir now sounds more in tune everywhere in the app.
- Glockenspiel (VSCO) sounds 12 to 16 cents sharp: corrected by 14.
- A song part's level no longer depends on which sound the band itself uses. A part with its own sound jumped by up to 8.5 dB before.
- A MIDI file from Song > Save as MIDI now carries tempo changes, tuning (pitch bend), swells (CC11) and, in a text event starting with `Pulse 16`, the app's own sounds and mix. Other programs ignore that text. A new tempo is written only where a beat moves by more than a millisecond; the worst note error over 4.5 minutes was 0.3 ms.
- Your own vocals file can be added to a song (Song > Vocals) and is saved inside the .pulse16 file. It passes no effects and no limiter, and is delayed 35.7 ms, which is what the band's chain takes (measured with an impulse).
- Checked with a whole song of 141 bars against the version Dary chose: level per bar within 1 dB from the .pulse16 file; from the .mid file all bars but the last (1.1 dB). The vocals kept their place to within 0.02 ms from start to end.

## Dec 26: + Add part next to parts on the same band player

- A second choir was always played on the Voices channel, while its volume slider ruled the channel of its own. Now it is played on its own channel (`sing()` in src/song.js).
- An added part takes over another part's volume only when it really shares its mixer channel (no extra channel free). Band takes turns lifts parts by channel, not by band member.
- Save as MIDI writes every time signature change, not only the first one.
- Measured, not changed: at volume 0 a band part still leaves about -25 dB of room reverb, because the reverb send is taken before the volume (`buildSlot` in src/main.js). Changing it would move the reverb balance of every mix.
- Test: `tools/addpart-tempo-check.cjs` (a file that goes 120, 90, 132 BPM and from 4/4 to 3/4).

## 26 Dec 2026: The vocals stay when instruments are changed (Dary: "behåll sångstämma även om jag ändrar instrument från orginalmixern")

- Changing instruments in the mixer never stopped the vocals of a playing song (15 kinds of change tried). They were lost afterwards: outside the Song tab the main Play started the band alone. A song with your own vocals is now what Play plays on every tab but Live, until the band is started on its own. The mixer has "Band without the song" for that.
- A song part with a sound of its own ignored the instrument picked in the mixer. The pick is now the song part's sound too (`__songPick` in `src/song.js`), and it is saved with the song.
- The Song list now keeps the vocals. Test: `tools/song-vocals-check.cjs`.

## Downloaded libraries, round 2: dobro, orchestra, choir (26 Dec 2026, PRs 318-326)

Built on Dary's PC by `tools/local-instruments.mjs` (Pianobook packs stay local, never in the repo).
- PR 318: "Pianobook" in a name matched /piano/, so the guitars sat under Pianos in every picker. The site name is now ignored by instCat, Add part and the solo level.
- PR 319: `tools/lists-check.mjs` (npm run check, prebuild): every guitar, piano, organ and string sound must be in Lead, Rhythm and Keys, and Bass must hold strings incl. double bass and cello (Dary: "alltid").
- PR 321: Gretsch "Dobro Slide" split into slide up / finger style / harmonics (they all sounded at once); chord groups left out; an end point past the file's end (typo in the pack) dropped.
- PR 322/325: Soft nylon guitar (first real nylon), King's Upright piano (soft), Micah's choir, Tenor saxophone, NFO chamber strings (longs, low drone, lower drone), C&P Cello / Viola / Violin / Clarinet / Horn / Recorder. C&P is AIFF, which Chrome can't decode: WAV copies are made.
- PR 326: preset knob defaults done once: sax keeps the close mic only (662 -> 130 MB decoded) and drops the plunger effects; choir p/mp/mf/f become velocity zones instead of four layers; King's Upright pedal noises on the lowest keys dropped.
- Levels (first 0.8 s, hard notes, matched to -27 dB): choir -9.6 -> -17.4 dB trim, King's -24.4 -> -2.6, sax -12.6 -> -14.4, NFO -33.3 -> +6.3, nylon -27.9 -> +0.9. Not yet heard by Dary.

## 26 Dec 2026: The vocals follow the song's tempo and keep their pitch (Dary: "om tempot sänks eller höjs på låten ska tempot på songen också ändras men inte pitchen")

- Before: at another Speed the vocals were played faster or slower like a tape, so their pitch moved away from the band.
- Now Signalsmith Stretch (MIT, `src/vendor/signalsmith-stretch.mjs`) does it live, with 80 ms blocks. Against the standard 120 ms the spectrum of a real voice at 90 % came closer to the original (spectral convergence 0.10 against 0.16). About 3 % of one processor core. At 100 % the file still plays untouched, past the stretcher.
- Tempo changes no longer stop and restart the song: notes already on their way are played and the rest goes on at the new tempo (`setRate` in `src/song.js`).
- Measured in a whole mix with a real voice, 125.53 to 113 to 138 BPM while playing: vocals 46, 47 and 48 ms after the clock, snare 45, 44 and 44 ms, so they keep their place to within 2 ms. Pitch within 1 cent.
- For a song with your own vocals, Tempo in the top panel, Speed and the mixer's Song tempo are the same setting.
- Changing a part while the song played moved the band 80 ms after the vocals (`seek` with `keepVoc` set a new clock). It now keeps the clock.
- Known limits of the vendored file: it needs one input even when it plays from memory, and all sound in one `addBuffers` call. Test: `tools/song-tempo-check.cjs`.

## 26 Dec 2026: Long reverb on the vocals at a fraction of the work, same sound (Dream crackled)

- With the Dream vocal setting the sound thread went from about 25 to 43 % in the cloud (Osa song, mixer open). The hall is most of that: the browser's convolver costs more the longer the room is (0.3 s 1.1 %, 1.5 s 2.7 %, 5.5 s 9.6 %).
- `src/longconv.js`: the browser's convolver plays the first 0.34 s, an AudioWorklet works out the rest of the same room and reuses its analysis for the whole tail. One 5.5 s hall 9.6 -> 3.7 %. The whole song with Dream: 43 -> 30 %, dry 22-25 %.
- Same sound: the difference against the browser's convolver is 84 to 102 dB below the reverb itself (test limit 80). Used for every vocal reverb longer than 0.7 s; shorter rooms, files rendered offline and browsers without worklets use the browser's convolver as before.
- The echo only listens for the voice when "step back while you sing" is on.
- Not changed: the band's room, the vintage reverb, the orchestra hall and the reverb pedal still use the browser's convolver. Test: `tools/longconv-check.cjs`.

## 26 Dec 2026: WAV guide, the real singing and the app's own band (Dary: "bygg så att sången är kvar men automatisera att appens band spelar in låtens ackord")

- `src/songread.js` reads a whole song from its split tracks: tempo, which beat is "one", the key (also a change on the way) and a chord per bar. `src/bandsong.js` + `bandTake` in `src/main.js` let the app's band record those chords with a steady beat and no fills. The singing stays on top, untouched: the split vocals, or a vocals file of your own, which is laid where the same singing is in the song.
- Where the singer slows down and the song has hardly any drums, the drums rest and the band follows the singer. Guitars play in the big parts only (can be switched off).
- Measured on 41 library songs with known answers: tempo 35 of 41, bar start 31 of 41, chords 88.6 % of the bars, key change 10 of 15. The guide therefore has buttons for half and double tempo, bars one beat earlier or later, and the chord of every bar.
- Against the backing Dary approved by ear for a song of their own: 96 % of the drum notes the same, 2 ms apart in the middle, tone within 0.6 dB in every band and most bars within 0.5 dB.
- Fault found on the way: the song kept the split vocals although a file of your own was picked, 3 dB louder and duller. Only your own file is saved now.
- Fault in "Band plays this song's chords" too: `window.__p16.key` is a function of the keyboard, not the key, so chords were given wrong roots. It now reads the key from the state.
- Not done: other genres than Rock with Hammond are checked as notes, not by ear. Tests: `tools/songread-check.mjs`, `tools/guideband-check.cjs`.

## 27 Dec 2026: WAV guide, every instrument on its own track, and the recording's own synths kept (Dary: "rimligt vore minst sex spår men upp till alla möjliga", "missar massor me synthljud från början")

- Cause of the few tracks: the guide used the quick split (vocals, drums, bass, the rest). Synth, organ, strings and guitars were one lump, and the band then played a genre's pattern over it.
- `tools/stems/mega_sep.py`: BS-RoFormer "MVSep Mega 53 stems" (ZFTurbo, MIT, 1.4 GB, fetched once and checked by its sha256). The shared part of the model runs once per piece of the song, then one small part per instrument, so it needs about 3 GB of memory. The model's answers overlap; they are made into tracks that add up to the song (error -90 dB). An instrument weaker than 28 dB under the song has no track of its own.
- Checked on one real song against two other models: lead and backing vocals agree with a karaoke model (0.99 and 0.93), bass, drums and guitar levels with BS-RoFormer SW within 0.3 dB. "Toms" all through a song were the kick and the snare (a drum splitter heard no toms at all): they go back there. Names can be wrong (a synth intro came out as electric guitar), so a track can be renamed in the guide.
- `src/bed.js`: tracks from the recording play in the song next to the band, each with its own volume, mixer channel and place in the song file (FLAC). In the guide's step 4 every track is "From the recording" or "The band"; drums and bass start with the band, the rest with the recording. Songs whose drums can hardly be heard keep the backing approved on 26 Dec.
- `src/songfeel.js`: the band's drums and bass follow the recording's own strokes, accents and rests instead of a genre's pattern. Drums and bass also take the tone and level of the tracks they replace (`src/songtone.js`). A kit part with hardly any hi-hat may get up to 5 dB of treble back; with hi-hats the treble is never lifted, as before.
- Measured in the app on that song, every 6 seconds: level within 1.7 dB of the original from the first second to the last, bands from 40 Hz to 5 kHz mostly within 2 dB (before the tone matching the low end was up to 6 dB too strong).
- One normal level (`src/level.js`, -16 dB while it sounds): takes, songs in the guide, split tracks and vocals from a file. Files are not changed, and songs saved before keep their balance.
- Load with the mixer open, cloud: sound thread 30 % against 30 % for a guide song before, main thread 23 % both. Eleven tracks with the page 4x slower: no long tasks. Memory for kept tracks is capped at 400 MB.
- Not done: how instruments are recognised is the model's own guess. Tests: `tools/alltracks-check.cjs`, `tools/songfeel-check.mjs`.

## 27 Dec 2026: Play a song loads only that song's sounds (Dary: "spelar appen inte upp ett skit från mixern, men nu kom den igång men hackar")

- Play a song also loaded the band's own sounds, used or not. After the WAV guide that was the whole grand piano (226 files, 516 MB unpacked), a second guitar and a choir, two files at a time while the song played and in turns with the song's own sounds.
- Now Play loads only what the song's parts use. Those go first in the unpacking line, one file at a time while the song plays; a library instrument the song does not use waits until it stops, and one that is half loaded and no longer picked is dropped (`SONGUSE`, `sndRank`, `pruneInsts` in `src/main.js`, rank 3 in `src/decodeline.js`).
- The mixer's Play song button says "Loading…" until the song's sounds are there.
- Guide song of 2:15 in the cloud: 1361 -> 777 MB unpacked, nothing unpacked while it plays. The sound itself is not changed.
- Seen on Dary's PC the same evening: battery 12 %, charger out, processor at about 1.7 GHz. That alone can make it stutter.

## 27 Dec: lead guitar picking strength (Dary: lead "alldeles för plonkigt", lead, overdrive, fuzz "för komprimerade", "lead är värst")
- Measured (headless, harp alone, note E4 at strengths .2-1, Direct amp): Overdriven solo guitar peak -30.5/-25.2/-26.3/-23.4 dB for .4/.6/.8/1, so hard picking was barely louder than medium (and .8 quieter than .6).
- Cause in our own chain, not in the recordings: src/glide.js shape() scaled every black/Emily sample to a fixed level per strength (PEAK p .36 to f .58 = 4 dB), although the recordings span ~27 dB (black median peak p .025, mf .125, f .545; Emily p .086, mp .25, mf .50, f .81). Every note came out the same, which sounds compressed.
- Fix: REF per guitar (mf median), each sample keeps half its recorded dB difference to it (NAT .5): soft about 7 dB under mf, hard about 6 dB over. Now .2 -38.6, .4 -30.5, .6 -25.2, 1 -23.4 dB (15 dB range). Mean level of a lick unchanged (within 0.3 dB); peaks 4-5 dB higher.
- Plonk: lead/elead notes now ring through their own decay up to 1.5 s past the written end; the next note still stops them (one string). The recordings themselves are DI and decay fast (black f -10 dB at 0.3-1 s, Emily f -10 dB at 0.3 s); no compressor added (Dary adds compression with a compressor when needed).
- Clips: /mnt/project-files/pulse-16/lead-dec27/ (före/efter for Overdriven, Fuzz, Clean lead).

## 27 Dec 2026: Play waits for the song's sounds (Dary: "mycket sagg och knaster när man startar en låt i mixern")

- On Dary's PC the page took 142 % of a core in the second second after Play, then about 40 %. Play redrew the mixer (0.25-0.3 s on a slow computer) while the first notes had been placed only 0.08 s ahead, and the first bars played while sounds were still being unpacked.
- Now the clock stands still at the start place until the song's sounds are in and the mixer is redrawn; the button says "Loading…". Then the first second is placed at once. With every sound in place that is about 0.3 s. After 15 s it starts with what there is. Stop and moving the song work while it waits (`HOLD`, `held` in `src/song.js`, `sndIn` in `src/main.js`).
- Sounds that are not needed for the first notes are unpacked with a rest between them while something plays: about 10 a second instead of 35-45 (`calm` in `src/decodeline.js`).
- Nothing is changed in how it sounds. Test: `tools/song-start-check.cjs`. The same morning a transcription job took half the PC's processor (clock 2.3 instead of 3.5 GHz), which alone can cause crackle.

## 27 Dec 2026: pedal, volume curves and pitch bend from MIDI files on the recorded instruments (Dary's checklist for sound and timing; Dary on the piano and string clips: "lysande")

- Checked first: notes in songs, band and Live are placed on the audio clock ahead of time. Page 3x slower and the mixer rebuilt twice a second: no late notes, grid error under 0.001 ms. But the pedal (CC64), pitch bend and volume (CC7, CC11) of a MIDI file only reached the keyboard synths; piano, guitar, bass, strings and winds ignored them.
- Pedal: a note rings until the pedal comes up, or until the same key is struck again. Bass, leads, winds and bowed instruments hold a note to their next one. At most 10 s, because some files never lift the pedal.
- Volume: the curve moves the part's own channel (half the value = 12 dB down, the MIDI standard), counted from the part's loudest place, so a steady volume changes nothing and the app's balance stays. Two parts in one channel: each note gets the strength of its moment instead.
- Pitch bend: one control signal per part on the audio clock, added to the detune of every sound its notes start (`bent` in `src/main.js`), so the guitar engine and the others keep their own slides. The range is 2 semitones unless the file sets another.
- Parts played the band's way (`p.band`), keyboard synths and rebuilt sounds are as before. A file without these controls starts exactly the same sounds as before (60 sounds compared: time, length, recording, pitch). A song saved earlier changes only if its file had these controls.
- Play now also waits for the samples of an SFZ instrument (Upright piano), not only for its list of files: the first notes could be missing the first time.
- Bass: clip 3's bass was the old Jazz bass without an amp, an octave too high ("helt oanvändbar", "för klent, spelat utan förstärkare"). Finger bass through the SVT stack: better, "för metallisk". Measured: the hard-played takes hold the clank (500 Hz-2 kHz 18-28 dB over the soft takes), not the amp. Dary picked "Varm" of two: the hard takes with the tone rolled off (900 Hz), through the SVT stack. New sound **Finger bass (warm, bass amp)**, which brings its own amp and leaves the channel's alone. New files with GM 33, 34, 38 and 39 get it; saved songs and the band keep theirs.
- Not done: Save as MIDI still writes volume only; mod wheel only on the synths; the pedal of a connected keyboard. Test: `tools/midi-gestures-check.cjs`. Clips: /mnt/project-files/pulse-16/midi-uttryck/.

## 27 Dec: lead guitar with real recorded legato (RJS Classic Electric, local only)
- Dary on single-note leads, even through NAM Marshall captures: "ingen förbättring ... utan resonansbotten", then "knäppljud mellan tonerna ... spelat med tangenter". Causes found: the black DI is a bridge twang (energy at 2-4 kHz, 15-20 dB short at 120-500 Hz vs real leads), each note amped on its own, and no real legato/vibrato.
- Pianobook RJS Classic Electric (Risto Sipola, dry DI, Strat-like, no model named; free for music, not to be passed on): recorded 1-2 semitone legato transitions with start points, slides, the player's vibrato. Offline clips (tools/rock-demo/rjs-lead.py, NAM JVM OD2): Dary picked clip 1's tone (pre-amp LP 4.5 kHz + 300 Hz +3 dB; post HP 80, +3@140, +6@380, -2@1.5k, -10@3k, LP 5k), clip 3 with guitarist phrasing "börjar likna nåt", wanted less-sustain variants.
- App: src/rjslead.js plays it live (one string per part, recorded legato on 1-2 semitone steps, occasional slides and bends, 4-22 ms laid back, short notes sometimes let go early, recorded levels kept). tools/rjs-lead.mjs builds public/local-samples/rjslead + src/local/rjslead.json on the PC. Lead list: "Lead guitar, real legato, long/medium/short sustain (Pianobook)", amp British crunch until the amp stage's Marshall lands.

## 27 Dec: real amps, bass amp, cabinets and drum mics (Dary: "låter som om man spelar helt utan förstärkare", "det borde vara en standard marshall", bass "för klent, spelat utan förstärkare")
- Cause: the app's own amps drove a guitar 1.6-3.5 times, a real Marshall channel far more; four sound presets sent the lead guitar to Direct; every clean bass stood on Direct.
- `src/realamps.js`: amps fitted to NAM captures (filter, tube curve, filter, tube curve, cabinet). Difference to the capture on notes not used in the fit (error energy): JCM2000 crunch 0.8 %, JCM2000 clean 2 %, Twin 1.3 %, JVM OD2 5 %, JVM crunch 8 %. Cabinet: real 4x12 = JVM clean with cab divided by the same without. 2-3 % of a core per amp in the cloud, about 1-2 ms more delay than the old models (4x oversampling on the first curve only; on all of them it was 5-8 ms).
- No free capture of a Sound City or of a bass amp was found: 'Sound City 120 (modelled)' and 'Bass amp, tubes and 8x10 cabinet' use the measured JCM2000 tubes with their own EQ, the bass one with a modelled cabinet.
- Voicing per part (`VOICE`): the lead EQ comes from the comparison with four CC0 leads (freesound 434105, 505954, 145221, 157459). Lead at 2-4 kHz: old crunch -4 dB of the total, new -17 (JCM2000) and -10 (JVM), the references -9 to -13; 250-500 Hz: old -9, new -2 to -3, references -3 to -6.
- Bass, Jazz bass: 60-120 Hz -7.6 dB direct, -4.3 through the amp; 4-8 kHz -13 to -23.
- Defaults: CAT amp (amp0 = the old one). Once per computer (`S.mshl`) an electric guitar still on its old standard amp moves to the new. Amps picked by hand and saved songs keep theirs. `prepSnd` gives a song's bass and lead their amp.
- Drum mics (`src/drummics.js`): real close/overhead(/room) recordings for six kits, overheads and room imitated on ready-mixed kits and room on Big Rusty and Unruly; the panel says which. The sum of the mics is within 0.4 dB of the ready mix. Setups are within about 2-3 dB of the ready mix. Nothing picked = the ready mix, unchanged.
- Known before this change too (old main fails the same way in the cloud): pedals-check 4 "ep, bdi" and drum-choice "shaker out again".

- 27 Dec PR fix (Dary: "gör nåt konstigt när filen startas, nån dubbelton"): notes starting together on one part (chords, Lead harmony, octave layer) were played as a legato transition from one to the other; now they ring together as picked notes. Notes already >150 ms late (song start) are skipped; a note never starts before the previous one.
- 27 Dec (Dary: "onödigt tajt mellan de första två tonerna"): picked notes started at sample 0, i.e. late by the recording's silence/pick lead-in, while legato steps started at the preset's point. Picked notes now start 2 ms before the pick (time to a tenth of the peak).

## 27 Dec: Film music tab and the film orchestra
- Dary: "jag vill kunna få ut nyskriven musik som jag kan använda till mina filmprojekt. gör tonsättningarna i midi ... val av genre ... en färdig instrumentering ... låten ska gå att anpassa i längd och sen exporteras till wav".
- `src/filmscore.js` writes the notes (13 genres, own chords, motif and instrumentation per genre; the same number gives the same piece, so the length can change and the theme stays). The last chord and the big moment land on their second by fitting the number of bars and the tempo.
- `src/filmorch.js` plays slot `film` (`inst` = an id in FILM): 1441 recordings, 49 MB, VSCO 2 CE and VCSL (both CC0), made by `tools/film-samples.py` (trimmed, tuned from measured pitch, equal loudness, loops). No synth sounds. Own hall, straight to the last stage, so the band's tape, glue and loudness settings do not colour it.
- Balance measured part by part on 45 s cues: spiccato and tremolo lowered (they were as loud as the melody), solo woodwinds, horn, harmonica and hand chimes raised 3-8 dB. LEVEL in filmscore.js evens out the genres on Play. About 20 dB from the softest to the loudest dynamic.
- Export WAV: the app plays the cue in a hidden frame faster than real time (`src/filmout.js`), exactly the chosen length, 24-bit 48 kHz, -14, -18 or -23 LUFS, peaks at most -1 dB.
- Tests: `tools/filmscore-check.mjs` (494 cues: length, range, one player one note, sour beats, big moment), `tools/film-check.cjs` (the tab in the app).

- 27 Dec, same complaint: measured on the PC, picked RJS notes speak 0-6 ms into the file (median 2.3), so the onset fix changed little. Real cause taken to be the per-note random lay-back (4-22 ms, could squeeze a gap by ~18 ms) and own slides/bends on the first note. Now one slowly drifting lay-back per part (8-16 ms) and the first note after a rest is plain.
- 27 Dec, Dary: the first two notes of the All instruments listen tune (G A, 0.28 s apart) still "inte sitter". Measured on the PC (YIN): the recorded legato's new note arrives at the preset start point (median -2..+6 ms), so timing was right; the problem was slurring every 1-2 semitone step. Now legato only for quick steps (within 0.22 s; always within 0.14 s), slower steps are picked. Grace notes 25-60 ms before a note 1-2 semitones away are hammer-ons, not a chord.
- 27 Dec ROOT CAUSE of "onödigt tajt mellan de första två tonerna" in All instruments (reproduced headless): clicking a sound while another plays sets QT = now+0.22 s (fade of the old sound); the listen phrase starts at now+0.06 and only notes before QT were clamped to it, so the first note moved 0.16 s later and the gap to the second shrank from 280 to 121 ms. Every sound in that window had it. Now the whole phrase moves with its first note (gaps 280/281/279 ms).
- 27 Dec after PR 358: changes made for the wrong theory taken back toward clip 3 (liked): the first note may slide/bend again; legato for 1-2 semitone steps within 0.35 s (always within 0.2 s, else 75 %). Kept: steady lay-back, onset start, chord/grace handling.
- Arthouse and Youth (Dary, 27 Dec: "lägg till i filmmusik arthouse", "lägg till genre youth"). Arthouse: piano in front, solo cello or violin, a small still figure, every fourth bar without melody, ends unresolved; no drums, the big moment is one deep open chord. Youth: picked and strummed guitars, crunch guitar, bass, drum kit (Big Rusty, uncompressed), piano. The guitars, bass and kit are copies of recordings the app has (`tools/film-band.py`), so removing an instrument from the lists never empties a cue; Western's guitar uses the same copy.

## 27 Dec: lead, bass and drums again (Dary: "bra 2, 4. resten förbättras", then "trummorna för torra, basen för metallisk och leaden saknar resonans")
- Dary liked the guitar and organ clips: rhythm and clean voicings, organ amps untouched. New clips first (forstarkare-och-mikar/v2 and v3), then "lead och trummor funkar men basen har fortfarande ett metaliskt och lite odistinkt ljud", then bass "nr 3".
- Lead: 500-2000 Hz was 10 dB short of the reference leads (only the ground tone was heard). `VOICE.take/lead/lp`: more 700-2000 Hz BEFORE the amp, cabinet thump 115 Hz and body 300-750 Hz after it, then the open strings ringing along (-20 dB) and a small room (-12 dB) in one stereo convolver (`ringIR`). Approved clip and app within 1 dB per octave. Rock's lead is the real-legato guitar where the pack is installed; the Les Paul goes through the JVM with a voicing of its own (`lp`).
- Pitfall: an impulse of a few ringing partials answers those tones 13 times stronger than its energy says. SG in realamps.js is .008 for -20 dB.
- Drums: the kits' own room mics sat 18-26 dB under the mix, so even "Live kit" was dry. Standard is now the kit in a real room (`makeRoom`, room.ogg from the DRS room mics, tools/drum-room.py), level-matched to the mix within 0.4 LU. Choices: Bigger room, As the kit was mixed. Drum machines and the Tattoo kit stay dry. No compression added.
- Bass: the finger bass had +6 dB at 2.5 kHz baked in, and above 700 Hz it rang only 16 dB under the note. 'Finger bass (round, soft touch)' = the same instrument, softer takes, no lift (22 dB under), notes 10 % shorter. Also real flatwounds: 'Flatwound bass (dry)' and 'Flatwound bass (deep, Bass VI)' (27 and 33 dB under). tools/bass-round.py. No compressor.
- Standard bass is now the round one wherever the plain Jazz bass was, in most uses of Jazz bass punchy, in imported songs (GM 33, 34, 38, 39), the WAV guide and the WAV band. Kept: Rock, Punk (Dary's picks of 22 Dec), funk, post-punk, metal, blues, slap, fretless, upright. Saved songs keep theirs.
- Arthouse rewritten and "Youth, city jungle" added (Dary, 27 Dec: "arthouse 6 och 7 är för ödesmättade, 8 bra variant men skulle också behöva en tuffare storstadsdjungel variant"). Arthouse is now lydian, 76 to 92 bpm, in one of three manners: curious (plucked strings and a woodwind), dreaming (vibraphone, kalimba or chimes under a high piano), playful (piano left hand, plucks, glockenspiel); no double basses, no low bowed strings, high thin strings only later in the piece. City jungle: one minor-pentatonic riff on a dirty picked bass (`dbass`, copied from basspdrive) and two crunch guitars left and right (`egtr`, `egtr2`: the same recordings, another take), hard kit with sixteenth hats, tom break, short nervous violas, brass stabs. Youth, coming of age is unchanged. Raw level before the export's own levelling: arthouse about -21, city about -21 LUFS. Dary approved clips 9 to 13 (27 Dec: "gillar alla varianterna 9-13"): the three manners are a choice of their own (Mood), and the approved cues are locked note for note in `tools/filmscore-approved.json`.
- World genres and three more film genres (Dary, 27 Dec: "lägg till etnogenrer i filmmusik", "history", "ocean", "maffia"): `src/filmworld.js`, each with moods that have their own metre, tempo, scale and chords. Notes may carry `c` (cents, real quarter tones: Bayati step 2 and Rast steps 3 and 7 at -50, measured in the rendered sound to within 5 cents; pitch bend in the MIDI file) and `g` (slides). `film.hall` sets how wet the hall is.
- Recordings from ohmpacks checked note by note against their stated pitch (tools/film-world.py): koto 57 and 67 hold two strings and are left out, ney and shakuhachi cut from phrases wandered up to a step and are straightened to 30 % of that, breath instruments' keys moved to the measured mean of the loop (ney up to 0.41 step out), top string of the lyre is a, not b, three mbira tines corrected. No free recording found of: Tibetan long horn, throat singing, taiko (only CC BY-SA), tanpura, kora (two notes), jouhikko. Terkelsen's Mandolin has no licence and G-Town Church is Sampling Plus (no advertising): not used.
- Mandolin: Philharmonia (free in music, not as samples), so only measurements are in filmorch.json and the files play from the public backup. The tremolo recordings loop where the sound before both ends is most alike.
- Approved by Dary the same day: clips 14-18, 20, 21 (locked). Clip 19 (Mafia with brushes and walking bass) refused, replaced by "A debt to collect" and "Vendetta". Then clips 19b, 19c and 22-30 approved too ("19b - 29 är toppen", "30 bra") and locked. One choice "Ethno" with the countries in a list of their own (Dary: "du får göra en dropdown under etno").
- More countries and Spaghetti western (Dary, 27 Dec): Greece, Spain, Mexico, Africa, Scotland, Ireland, Sweden, Norway, Germany, Finland (rune song, tango, Agents style, Maustetytöt style). `g.beat` in a genre gives beats of unequal length (Swedish polska .93, 1.12, .95).
- Finland again (Dary, 27 Dec). 56: "lite mycket cittra", the zither is gone and the folk harp plays only a few notes under the tune. 57: "dåligt ljud på tangotakten", the beat is short violas, cellos and basses with a plucked bass and a soft snare instead of piano, Spanish guitar and brushes. 58: "gitarren låter som indisk sitar", then "gitarrljudet" and "låååångt ifrån".
  - Why 58 was wrong: `twang` dies 19 dB in a second and had deep tremolo; FreePats FSBS (bridge pickup) through an AC30 has its 2nd and 3rd overtone as loud as the ground tone. The song Dary sent as a measure (never in the repo, nothing of it is used) has long notes with the 2nd overtone 15-42 dB and the 3rd 30-46 dB under the ground tone, the same level for 1.7 s, a pick click about 9 dB under the note at 1.5-3 kHz, vibrato about 5 Hz and 15-20 cents, notes C#4-F#4, the old note about 14-20 dB down as soon as the next begins (a modest room).
  - `strat` now: Witch's Strat (CC0, no preamp) through a capture of a 1964 Vox AC30, tone far down, compressor on the ground tone, click held back (tools/film-strat.py). Measured in the app: 2nd overtone 9-18 dB, 3rd 13-41 dB under, level within about 3 dB over 1.5 s. Still a little brighter than the measure, and every note is a recording of its own: no real slides between notes.
  - The player got a spring reverb (`spring` in the instrument table), two computed springs a side.
- Sápmi (Sámi): circle song with frame drum in 5, wide plateau, herd on the move. Five-note scales, wide leaps, shifted accents. No free recording of a yoiker was found and none is imitated: clarinet and cello carry the tune.
- Dary's verdicts: Spain 34 and 35 and Mexico mariachi 36 approved (locked). Greece: "bouzoukin lite väl snabba toner", its tremolo was 72 ms a stroke, now a quarter beat or slower and only on long notes. Mexico 37: "trumpet måste göras ny". Africa: "ingen afrika känsla, mer bongotrummor", written again from the drums up.
- `congas` (tools/film-world.py): VCSL congas and bongos open, muted and with the palm, two strengths, slaps from FreePats World Percussion; three big drums are the same congas 9, 6 and 5 semitones lower on a slower tape. The other Ghanaian drums stay for bell and shaker. No djembe or dundun recording with a free licence was found.
- `kora`: SP-Kora, five usable low strings (measured 41.7, 42.6, 48.0, 48.5), so it plays keys 38 to 64 only; the folk harp takes the runs above. `whistle`: SP-whistle, two loops at C6 and E6.
- `trumpetw`: TinySOL trumpet in C, whole tones, mf and ff, archive checked against its md5. The recordings are without vibrato, so the player adds 5.3 Hz, 16 cents, from 0.28 s into a held note (`vib` in FILM). The old `trumpet` is untouched, because approved cues use it.
- No free recording found of: tin whistle, uilleann pipes, nyckelharpa, Hardanger fiddle, langeleik. The 37-string kantele on GitHub (AjatarKantele) is GPL-3.0 and is not used; lyre, zither and folk harp play that part.
- Yoik with a voice, Medieval, Renaissance, Silent film (Dary, 27 Dec: "lägg till jojk", "gör genrer medeltid, renesans", "gör genre stumfilm"):
  - `joik` is VocalSet 1.1 (CC BY 4.0), singer male6, scales in "belt", the only one of eleven men who holds every note 0.5 to 0.95 s with a strong upper voice (2nd to 8th partial 15 dB over the ground tone). Notes 49 to 63, vowels o, a, e; jo, ja, je are his i cut into the vowel wave on wave over 70 ms. A note names its syllable (`y`), short pairs in one beat are one syllable slurred. A trained singer, not a yoiker, no words, new tune. No free recording of a yoiker was found.
  - From VCSL, all file names an octave under what sounds (measured): Baroque soprano, alto, tenor and bass recorder, Renaissance organ 8', Italian harpsichord, psaltery plucked, strumstick with fingers (stands in for the lute), Knight upright piano in two strengths. Every recording within 16 cents of its key except the piano's top octave (stretched up to 44, as pianos are).
  - Not found free: lute, viol, shawm, crumhorn, hurdy-gurdy, theatre organ. Solo cello and violin stand in for viol and fiddle. No cymbals or kettledrums in Medieval and Renaissance.
- Clips 63-73 (yoik, Medieval, Renaissance, Silent film) approved by Dary ("alla bra") and locked.
- Egypt, ancient Rome, France (Dary, 27 Dec: "lägg till etno egypt och rome", "etno ska frankrike också med"): no new recordings. Musette accordion = the button accordion twice, one 13 cents up. `portative` is `flat`: it plays at one loudness whatever the notes say, so it is thinned out by leaving notes away. Stand-ins: horn, trombone and trumpet for cornu and tuba, Renaissance organ for the hydraulis, oboe and clarinet for the tibia, tambourine jingles for the sistrum. Level -19.6 to -20.3 LUFS on Play.
- Loudness: every new mood measured on a 45 s cue, about -20 LUFS on Play before levelling (-19.2 to -20.9). In each the leading instrument is louder than the strings under it.

## New arrangement (src/arrange.js, Dec 27)

- Method: every part of a style alone (`p.hush` on the others) on Onelissin kaansa at about 0:52, gated RMS with a high-pass at 60 Hz and a +4 dB shelf at 1.5 kHz, after the master. Aims: tune and bass -20, chords -24, held strings -27, lines -25, drums -21 to -25 dB. Whole band with singing about -14 LUFS.
- Film orchestra parts play 7.6 dB stronger in an arrangement than in a film cue (`song.arr.g` 2.4): in a cue they sit 8 to 20 dB under a band.
- The singing starts 4 dB lower in an arrangement (100 becomes 75). Dary on the first clip (piano and strings): best of two, but singing down, calmer piano, smaller strings. Now one held chord per bar, two solo violins and a solo cello.
- New recorded sound `solocello` (Karoryfer x bigcat cello, CC0, keys 36 to 75 in minor thirds, two strengths, tuned within 6 cents). `violin2` is the solo violin in another seat.
- Known: 'String orchestra (pizzicato)' on an extra channel x1 stayed silent in the cloud test. Cause unknown; the film orchestra's plucked violas are used instead.

## Dec 27: the round finger bass in every genre

- Dary, asked about the genres that had kept their earlier bass: "bas 3 också". 'Finger bass (round, soft touch)', amp Direct, is now the bass of Rock, Punk, Funk, Post-punk, Metal and Double kick, the blues genres, Techno, Electro, Breakbeat and Dubstep, of the electric-bass songs in the library and the starters, and of the electric-bass line-ups in New arrangement.
- Kept: double bass and tuba genres, slap and fretless where the part is written for them, the artist-like presets and rigs with a driven bass, and every bass in the list. Saved songs keep their bass.
- Bass alone, 6 bars, old against new after the volumes were changed (LUFS): Rock -12.2/-13.0, Punk -13.3/-14.3, Funk -18.1/-17.5, Post-punk -15.9/-15.0, Metal -15.1/-14.5, Breakbeat -17.2/-16.5, Chicago shuffle -20.1/-19.7, Slow blues -21.0/-20.3, Techno -17.1/-16.4, Dubstep -20.1/-23.5 (the old one was fuzz, the new one has its energy under 250 Hz, so it was not pushed all the way).

## Dec 31: drums that drowned under the band (Post-punk and blues)

- Dary could not hear the drums change between the beats in Workflow. The drums alone against the band alone (rms at the output, about 4 s): Rock -20.5/-14.7, Funk -24.1/-18.6, Boogie -27.7/-21.4, but Post-punk -32.5/-14.4, Slow blues -36 to -45/-22, Shuffle -37.9/-21.3, Chicago shuffle -31 to -38/-21.3.
- The genre recipes' dvol raised: Post-punk 30 to 75, Slow and Minor blues 26 to 76, Shuffle 30 to 76, Chicago shuffle 28 to 62. Now: Post-punk -24.3, Slow blues -29.4, Shuffle -29.2, Chicago -29.0. Takes effect when the genre is picked; saved songs keep their levels.
- Not changed: R&B (-35/-20.4) and Drum & bass (-30.1/-18) have the same gap. The real drummers and the programmed beat of a genre are within about 3-4 dB of each other.
- Not measurable in the cloud: kits from smpldsnds (Boom bap).

## The whole app louder (31 Dec 2026, Dary: "det är allmänt för lågt ljud ut ur appen")

- Measured on main at Master 80, whole band, 10 s, LUFS / highest peak in dBFS: Rock -12.5/-3.4, Post-punk -14.0/-5.5, Funk -15.2/-4.1, Blues shuffle -17.4/-3.1, Reggae -17.4/-7.0, Pop -17.4/-7.1, Disco -17.2/-6.8, Boom bap -17.5/-8.7, Chicago shuffle -18.7/-7.5, Bossa nova -19.8/-9.2, Slow blues -20.0/-7.4. Drums alone (Workflow, Hear: Drums): Post-punk -28.4, Pop -26.4, Reggae -24.5, Blues shuffle -18.6.
- Causes: 1) the band's limiter stops at -3 dBFS, so the last 3 dB were never used by anything; 2) only the hard genres picked Loudness "Loud" (+4 dB), the rest peaked at -7 to -9 dBFS with the limiter idle.
- Changed: LIFT and VLIFT, 2.5 dB of plain volume after the band's limiter and on the clean songs (VOUT), so everything keeps its balance; TOP, a peak limiter at -1 dBFS on the clean songs only. The last curve now starts at -1.4 dBFS (was -3). Every genre recipe picks Loudness Loud. Saved songs keep their own Loudness.
- After: Pop -10.9/-1.5, Reggae -11.2/-1.6, Disco -10.6/-1.4, Boom bap -11.1/-2.1, Bossa nova -13.4/-2.5, Rock -10.1/-1.4, Post-punk -11.8/-2.5, Blues shuffle -15.3/-1.0. The two limiters together hold back 1.3 dB at most in the softer genres.
- TOP's 6 ms of look-ahead sit inside the wait the clean songs have anyway: the keyboard and the film export keep their timing. The takes player and the metronome go straight to the speakers and take the 2.5 dB themselves.
- Seen, not changed here: Post-punk's recipe has no band levels of its own (after Reggae it plays 6 dB louder than in a fresh app, same drums).

## Dec 31: the keyboard came late over the band

- Dary: "lead på klaviatur hänger inte med när den spelas till komp". Measured (cloud, Banjo, Slow blues playing, page 3x slower): 40 of 40 quick presses played, the page starts the note 2 ms after the key. The delay is in the sound's way out: 51 ms through the app, then the 60 ms sound buffer (plus 0-60 ms until the next one starts), then the output.
- The tape's delay stood at 12 ms but its wow moves only 1 ms: now 1.5 ms (whole samples taken away, so the sound is the same). The vocals' own way (VOUT) follows. The lead channel's two 6 ms waits (stand-ins for compressors that are off) are out while only the keyboard plays the part. 51 -> 28 ms; 40 ms when the band's lead plays the same part.
- The buffer still starts at 60 ms (crackle on Dary's PC with 20). Key response on the Keyboard shows the same setting as Sound buffer and about how late a key is heard; new step 30 ms.

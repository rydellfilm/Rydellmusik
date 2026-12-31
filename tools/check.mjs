// One command before every merge: npm run check
// Static checks always run; the browser checks (meter, page loads without errors) run when the app answers on the URL
// (start it with npm run dev). Exit code 1 when anything fails.
import {spawnSync} from 'node:child_process';
const url=process.argv[2]||'http://localhost:5173/';
const run=(name,cmd,args)=>{const r=spawnSync(cmd,args,{stdio:'inherit',shell:process.platform==='win32'});const ok=r.status===0;console.log(`${ok?'✓':'✗'} ${name}`);return ok};
const res=[];
res.push(run('no synth sounds (tools/no-synth-check.mjs)','node',['tools/no-synth-check.mjs']));
res.push(run('guitars, pianos, organs, strings as Lead and Rhythm; strings in Bass (tools/lists-check.mjs)','node',['tools/lists-check.mjs']));
res.push(run('no control lost (tools/ui-guard.cjs)','node',['tools/ui-guard.cjs']));
res.push(run('starter melodies (tools/starter-check.mjs)','node',['tools/starter-check.mjs']));
res.push(run('solo march snare beats (tools/fielddrum-check.mjs)','node',['tools/fielddrum-check.mjs']));
res.push(run('band plays a song\'s chords (tools/songband-check.mjs)','node',['tools/songband-check.mjs']));
{const py=['python3','python','py'].find(c=>spawnSync(c,['-c','import numpy'],{stdio:'ignore',shell:process.platform==='win32'}).status===0); /* instrument from a separated track: note finder, full range, drum kit */
 if(py)res.push(run('instrument from a track (tools/stems/test_stem_inst.py)',py,['tools/stems/test_stem_inst.py']));else console.log('- instrument test skipped: no python with numpy')}
res.push(run('build (vite build)','npx',['vite','build','--logLevel','error']));
let up=false;try{const r=await fetch(url,{signal:AbortSignal.timeout(2000)});up=r.ok}catch(e){}
if(up){res.push(run('each instrument in themes A, B, C (tools/theme-vary-check.cjs)','node',['tools/theme-vary-check.cjs',url]));res.push(run('choose drums in the mixer (tools/drum-choice-check.cjs)','node',['tools/drum-choice-check.cjs',url]));res.push(run('record meter (tools/meter-check.cjs)','node',['tools/meter-check.cjs',url]));res.push(run('song list (tools/setlist-check.cjs)','node',['tools/setlist-check.cjs',url]));res.push(run('keyboard into the step sequencer (tools/seq-keys-check.cjs)','node',['tools/seq-keys-check.cjs',url]));res.push(run('workflow view (tools/workflow-check.cjs)','node',['tools/workflow-check.cjs',url]));res.push(run('menus stay inside the window (tools/menu-check.cjs)','node',['tools/menu-check.cjs',url]));res.push(run('new song, save, saved songs (tools/newsong-check.cjs)','node',['tools/newsong-check.cjs',url]));res.push(run('song from the groove (tools/song-check.cjs)','node',['tools/song-check.cjs',url]));res.push(run('the good start (tools/start-check.cjs)','node',['tools/start-check.cjs',url]))}
else console.log(`- browser checks skipped: nothing answers on ${url} (run npm run dev first)`);
res.push(run('film music: every genre, length, big moment, sour notes (tools/filmscore-check.mjs)','node',['tools/filmscore-check.mjs']));
if(up)res.push(run('film music in the app: play, change, WAV, MIDI (tools/film-check.cjs)','node',['tools/film-check.cjs',url]));
if(up)res.push(run('synth tracks (tools/synthtracks-check.cjs)','node',['tools/synthtracks-check.cjs',url])); /* one line per check from here on: no more merge conflicts */
res.push(run('guitar tuner, pitch (tools/tuner-check.mjs)','node',['tools/tuner-check.mjs']));
if(up)res.push(run('submenus in the instrument lists (tools/submenu-check.cjs)','node',['tools/submenu-check.cjs',url]));
if(up)res.push(run('Listen in the WAV guide (tools/listen-check.cjs)','node',['tools/listen-check.cjs',url]));
if(up)res.push(run('Remix uses the split made in Record audio (tools/remix-reuse-check.cjs)','node',['tools/remix-reuse-check.cjs',url]));
if(up)res.push(run('guitar tuner in the app (tools/tuner-check.cjs)','node',['tools/tuner-check.cjs',url]));
if(up)res.push(run('role in the mixer (tools/role-check.cjs)','node',['tools/role-check.cjs',url]));
if(up)res.push(run('switching drummer and beat, Hear in a new song (tools/drummer-switch-check.cjs)','node',['tools/drummer-switch-check.cjs',url]));
if(up)res.push(run('drums per song part (tools/partdrums-check.cjs)','node',['tools/partdrums-check.cjs',url]));
if(up)res.push(run('melody, loop and sequencer in Workflow (tools/melody-check.cjs)','node',['tools/melody-check.cjs',url]));
if(up)res.push(run('the song synth as an instrument (tools/songsynth-check.cjs)',"node",["tools/songsynth-check.cjs",url]));
res.push(run('sounds that play load first (tools/decodeline-check.mjs)','node',['tools/decodeline-check.mjs']));
if(up)for(const g of '1234')res.push(run(`pedals reach every part and are heard, ${g} of 4 (tools/pedals-check.cjs)`,'node',['tools/pedals-check.cjs',url,g]));
if(up)res.push(run('the keyboard answers in time (tools/keylag-check.cjs)','node',['tools/keylag-check.cjs',url]));
if(up)res.push(run('reset per instrument (tools/reset-check.cjs)','node',['tools/reset-check.cjs',url]));
res.push(run('band takes turns (tools/turns-check.mjs)','node',['tools/turns-check.mjs']));
if(up)res.push(run('band takes turns in the app (tools/turns-check.cjs)','node',['tools/turns-check.cjs',url]));
res.push(run('sampler sums: hits, cuts, pad sound, key layout, loops (tools/sampler-check.mjs)','node',['tools/sampler-check.mjs']));
if(up)res.push(run('sampler tab: pads, loop slicing, instrument editor (tools/sampler-desk-check.cjs)','node',['tools/sampler-desk-check.cjs',url]));
res.push(run('five melodies per genre (tools/melodies-check.mjs)','node',['tools/melodies-check.mjs']));
if(up)res.push(run('lead melody as sheet music (tools/notes-check.cjs)','node',['tools/notes-check.cjs',url]));
if(up)res.push(run('Live says how to start and why it is silent (tools/live-check.cjs)','node',['tools/live-check.cjs',url]));
if(up)res.push(run('change one part in Live (tools/live-edit-check.cjs)','node',['tools/live-edit-check.cjs',url]));
res.push(run('notes read from a recording, on the beat (tools/wellplayed-check.mjs)','node',['tools/wellplayed-check.mjs']));
res.push(run('a whole song\'s beats, key and chords, and the band\'s plan for it (tools/songread-check.mjs)','node',['tools/songread-check.mjs']));
if(up)res.push(run('WAV guide: the real singing and the app\'s band (tools/guideband-check.cjs)','node',['tools/guideband-check.cjs',url]));
res.push(run('a WAV song\'s parts take the tone and level of their own tracks (tools/songtone-check.mjs)','node',['tools/songtone-check.mjs']));
res.push(run('an instrument the split broke in pieces, missing parts, the flanger (tools/tracksplit-check.mjs)','node',['tools/tracksplit-check.mjs']));
res.push(run('a strummed guitar read stroke by stroke (tools/strum-check.mjs)','node',['tools/strum-check.mjs']));
if(up)res.push(run('Live from start to end (tools/live-flow-check.cjs)','node',['tools/live-flow-check.cjs',url]));
if(up)res.push(run('All instruments: every kind of sound is heard, nothing in the song changes (tools/soundlist-check.cjs)','node',['tools/soundlist-check.cjs',url]));
if(up)res.push(run('your own names for instruments (tools/names-check.cjs)','node',['tools/names-check.cjs',url]));
res.push(run('removing an instrument deletes only its own files, updates don\'t bring them back (tools/remove-check.mjs)','node',['tools/remove-check.mjs']));
if(up)res.push(run('remove an instrument for good (tools/remove-check.cjs)','node',['tools/remove-check.cjs',url]));
if(up)for(const g of '123')res.push(run(`chords on the keyboard, ${g} of 3 (tools/keychords-check.cjs)`,'node',['tools/keychords-check.cjs',url,g]));
if(up)res.push(run('song tempo and Plays per instrument in the mixer (tools/mixer-plays-check.cjs)','node',['tools/mixer-plays-check.cjs',url]));
if(up)res.push(run('pan for every instrument in the mixer (tools/mixer-pan-check.cjs)','node',['tools/mixer-pan-check.cjs',url]));
if(up)res.push(run('own tempo and place in time per channel (tools/mixer-parttempo-check.cjs)','node',['tools/mixer-parttempo-check.cjs',url]));
if(up)res.push(run('the vocals at a tempo and place of their own, same pitch (tools/mixer-vocaltempo-check.cjs)','node',['tools/mixer-vocaltempo-check.cjs',url]));
if(up)res.push(run('linked faders in the mixer (tools/mixer-link-check.cjs)','node',['tools/mixer-link-check.cjs',url]));
res.push(run('sounds nobody uses give their memory back (tools/letgo-check.mjs)','node',['tools/letgo-check.mjs']));
if(up)res.push(run('memory for sounds in the app (tools/letgo-check.cjs)','node',['tools/letgo-check.cjs',url]));
if(up)res.push(run('band channels a song does not use rest and come back (tools/park-check.cjs)','node',['tools/park-check.cjs',url]));
res.push(run('+ Add part: written notes fit the song (tools/addpart-check.mjs)','node',['tools/addpart-check.mjs']));
if(up)res.push(run('+ Add part in the app (tools/addpart-check.cjs)','node',['tools/addpart-check.cjs',url]));
if(up)res.push(run('Notes window: writing from the keyboard (tools/addpart-keys-check.cjs)','node',['tools/addpart-keys-check.cjs',url]));
if(up)res.push(run('vocal effects in the mixer (tools/vocalfx-check.cjs)','node',['tools/vocalfx-check.cjs',url]));
if(up)res.push(run('Play waits for the sounds of the song (tools/song-start-check.cjs)','node',['tools/song-start-check.cjs',url]));
if(up)res.push(run('pedal, volume curves and pitch bend from MIDI files (tools/midi-gestures-check.cjs)','node',['tools/midi-gestures-check.cjs',url]));
if(up)res.push(run('long reverb sounds the same (tools/longconv-check.cjs)','node',['tools/longconv-check.cjs',url]));
if(up)res.push(run('+ Add in the mixer with a loaded song, vocals stay (tools/mixer-add-check.cjs)','node',['tools/mixer-add-check.cjs',url]));
if(up)res.push(run('+ Add part when the tempo or meter changes, own channels (tools/addpart-tempo-check.cjs)','node',['tools/addpart-tempo-check.cjs',url]));
res.push(run('new arrangements fit the song (tools/arrange-check.mjs)','node',['tools/arrange-check.mjs']));
if(up)res.push(run('new arrangements in the app: Original, versions, singing, save (tools/arrange-check.cjs)','node',['tools/arrange-check.cjs',url]));
res.push(run('no style rule that searches the whole page (tools/style-check.mjs)','node',['tools/style-check.mjs']));
if(up)res.push(run('amps, cabinets and drum mics (tools/amps-mics-check.cjs)','node',['tools/amps-mics-check.cjs',url]));
if(up)res.push(run('what Play starts: active window or a fixed choice (tools/playwhat-check.cjs)','node',['tools/playwhat-check.cjs',url]));
if(up)res.push(run('the Light look: panels one by one, flat surfaces, other looks as before (tools/light-check.cjs)','node',['tools/light-check.cjs',url]));
res.push(run('a loaded song\'s blocks on the Timeline (tools/songblocks-check.mjs)','node',['tools/songblocks-check.mjs']));
if(up)res.push(run('any song on the Timeline (tools/timeline-song-check.cjs)','node',['tools/timeline-song-check.cjs',url]));
if(up)res.push(run('any song on the Timeline, app in Smallest (tools/timeline-song-check.cjs)','node',['tools/timeline-song-check.cjs',url,'.7']));
if(up)res.push(run('Voice: import a finished voice (tools/voice-import-check.cjs)','node',['tools/voice-import-check.cjs',url]));
if(up)res.push(run('Size: Normal, Small, Smallest for the whole app (tools/size-check.cjs)','node',['tools/size-check.cjs',url]));
if(up)res.push(run('rename a recorded take (tools/take-rename-check.cjs)','node',['tools/take-rename-check.cjs',url]));
res.push(run('singing written down as notes (tools/sungnotes-check.mjs)','node',['tools/sungnotes-check.mjs']));
if(up)res.push(run('Voice: five voices, mix, WAV and MIDI out (tools/voicemix-check.cjs)','node',['tools/voicemix-check.cjs',url]));
if(up)res.push(run('cast the sound only: steady stream, Stop gives the sound back (tools/cast-check.cjs)','node',['tools/cast-check.cjs',url]));
const bad=res.filter(x=>!x).length;console.log(bad?`check: ${bad} failed`:'check: all ok');process.exit(bad?1:0);

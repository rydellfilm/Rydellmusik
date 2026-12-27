// The picker beside Play (src/playwhat.js): follows the active window, one fixed choice, switching while it plays, Space, what is kept. node tools/playwhat-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0;const ok=(n,c,x='')=>{console.log(`${c?'ok  ':'FAIL'} ${n}${c||x===''?'':' ('+x+')'}`);if(!c)bad++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}),c=await b.newContext({viewport:{width:1770,height:1000}});await c.route(/smpldsnds/,r=>r.abort());const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const E=(f,a)=>p.evaluate(f,a),wait=ms=>p.waitForTimeout(ms),open=async()=>{await p.goto(url);await p.waitForFunction(()=>window.__sampler&&window.__film&&window.__live&&window.__timeline&&window.__mixer&&document.getElementById('playWhat'),null,{timeout:30000});await wait(1500)};
 const tab=async k=>{await E(k=>window.__tab(k),k);await wait(100)},owner=()=>E(()=>window.__p16transport.owner());
 /* what sounds now */
 const now=()=>E(()=>[window.__p16transport.bandOn()&&(window.__live.on?'live':'band'),window.__songPlaying()&&(window.__songFile.film()?'film':'song'),window.__sampler.state().own&&'sampler',document.getElementById('vdPlay')?.classList.contains('on')&&'vd'].filter(Boolean).join('+'));
 const pick=async v=>{await p.selectOption('#playWhat',v);await wait(400)},play=async()=>{await p.click('#play');await wait(400);const x=await now();return x},stop=async()=>{await p.click('#play');await wait(300);const x=await now();if(x)console.log('  still plays:',x);return !x};
 await open();
 ok('starts as Active window',await p.inputValue('#playWhat')==='auto');ok('Band tab plays the band',await play()==='band',await now());ok('and Play stops it',await stop());
 ok('what has nothing to play cannot be picked',await E(()=>['song','film','sampler','remix','rec'].every(v=>document.querySelector(`#playWhat option[value=${v}]`).disabled)));
 /* the sampler: steps in the song */
 await tab('sampler');ok('an empty Sampler: Play starts the band',await owner()==='Band and drums',await owner());
 await E(()=>{const ac=new OfflineAudioContext(1,4800,48000),x=Array.from({length:4800},(_,i)=>Math.sin(i/8)*Math.exp(-i/900)),v=new DataView(new ArrayBuffer(44+9600)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,9636,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,48000,true);v.setUint32(28,96000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,9600,true);x.forEach((s,i)=>v.setInt16(44+i*2,s*30000,true));return window.__sampler.drop([new File([v.buffer],'Hit.wav',{type:'audio/wav'})],0)});await wait(300);
 await p.click('[data-st="0:0"]');await wait(700);ok('Sampler tab with steps: Play starts the sampler',await play()==='sampler',await now());ok('the button shows Stop',await p.getAttribute('#play','aria-label')==='Stop');ok('Play stops the sampler',await stop());
 await p.click('#sdOn');await wait(200);ok('with "Play with the song" on it is the band with the pads',await play()==='band',await now());await stop();await p.click('#sdOn');
 /* song, film */
 await tab('song');await E(()=>{const e=document.getElementById('songLib');e.value='3';e.dispatchEvent(new Event('change',{bubbles:true}))});await wait(800);ok('Song tab: the song',await play()==='song',await now());ok('stops',await stop());
 await tab('studio');ok('back on Band and drums: the band',await owner()==='Band and drums',await owner());
 /* fixed choice stays, whatever tab is open; switches at once */
 await pick('song');await tab('studio');ok('Song picked: Band tab plays the song',await play()==='song',await now());await pick('band');ok('switching to the band while it plays',await now()==='band',await now());await pick('sampler');ok('switching to the sampler while it plays',await now()==='sampler',await now());ok('stops',await stop());
 await pick('live');ok('Live picked',await play()==='live',await now());await pick('band');ok('Band picked: the band, not the grid',await now()==='band',await now());await stop();
 /* Space: same as Play, also on the Live tab */
 await pick('sampler');await tab('live');await p.keyboard.press('Space');await wait(400);ok('Space on the Live tab follows the choice',await now()==='sampler',await now());await p.keyboard.press('Space');await wait(300);ok('Space stops',!await now());
 await pick('auto');await p.keyboard.press('Space');await wait(400);ok('Active window on the Live tab: Live',await now()==='live',await now());await p.keyboard.press('Space');await wait(300);ok('Space stops Live',!await now());await E(()=>window.__live.setOn(false));
 /* windows on top */
 await tab('sampler');await E(()=>window.__timeline.open());await wait(200);ok('the Timeline opened last is the active window',await owner()==='Timeline',await owner());ok('it plays',await play()==='band',await now());await stop();await E(()=>window.__timeline.close());ok('closed: the tab again',await owner()==='Sampler',await owner());
 await E(()=>window.__mixer.open());await wait(200);ok('the mixer with the band over the Sampler: the band',await owner()==='Band and drums',await owner());await E(()=>window.__mixer.open({song:true}));await wait(200);const nm=await E(()=>window.__songName());ok('the mixer with a song: that song',await owner()===nm,await owner());await E(()=>window.__mixer.close());
 await tab('studio');await E(()=>window.__mixer.open({song:true}));await pick('mixer');await p.keyboard.press('Space');await wait(400);ok('Mixer picked with a song in it: Space plays the song',await now()==='song',await now());await p.keyboard.press('Space');await wait(300);ok('and stops it',!await now());await E(()=>window.__mixer.close());
 await pick('timeline');ok('Timeline picked: it follows the timeline',await play()==='band'&&await E(()=>window.__p16ideasApi.S().tl?.on!==false),await now());await stop();
 await pick('auto');await tab('film');ok('Film music tab',await owner()==='Film music',await owner());ok('writes and plays the music',await play()==='film',await now());ok('stops',await stop());
 /* kept, except the synth machines */
 await pick('band');await open();ok('the choice is kept',await p.inputValue('#playWhat')==='band');
 await pick('vd');ok('drum machine alone',await play()==='vd',await now());ok('stops',await stop());await open();ok('a synth machine is never kept to the next start',await p.inputValue('#playWhat')==='auto');
 /* the floating transport shows the same */
 await E(()=>document.getElementById('tpFlt').click());await p.selectOption('.tpw-what','band');ok('the floating transport and the top panel follow each other',await p.inputValue('#playWhat')==='band');
 ok('no errors',!errs.length,errs.join(' | '));await b.close();console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

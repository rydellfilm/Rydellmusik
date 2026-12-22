// New song, Save and the list of saved songs (src/saveas.js): the way from a backing you like to a saved song, a new one, and back. The songs folder is the browser's private folder here.
// node tools/newsong-check.cjs [url]   (PART=save or PART=old runs one half)
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1770,height:1000}});p.setDefaultTimeout(6000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
await p.addInitScript(()=>{window.showDirectoryPicker=()=>navigator.storage.getDirectory()});await p.goto(url);await p.waitForTimeout(4500);
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++},W=t=>p.waitForTimeout(t),S=()=>p.evaluate(()=>JSON.parse(JSON.stringify(__p16.state()))),chip=()=>p.evaluate(()=>[...document.getElementById('songChip').children].map(e=>e.textContent).join('|')),L='.sav:not([hidden]) ';
const pick=async v=>{await p.evaluate(v=>{const e=document.getElementById('preset');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v);await W(900)},bpm=async v=>{await p.evaluate(v=>{const e=document.getElementById('bpm');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);await W(300)};
if(process.env.PART!=='old'){
/* a blues backing you like: Save asks for a name, no sound file has to be recorded */
await bpm(97);await W(2200);ok('not saved yet',await chip()==='No name yet|Not saved yet',await chip());
await p.$eval('#saveSongBtn',e=>e.click());ok('no sound file by default',await p.inputValue('#savFmt')==='none');await p.fill('#savName','Blues comp');await p.click('#savGo');await W(800);ok('saved',await chip()==='Blues comp|Saved',await chip()+' '+await p.textContent('#savMsg'));await p.click('#savCancel');
const blues=await S();
/* Save as still starts with a sound file */
await p.$eval('#saveAsBtn',e=>e.click());ok('save as keeps its format',await p.inputValue('#savFmt')==='wav');await p.click('#savCancel');
/* a change shows, one press saves it */
await bpm(99);await W(2200);ok('change shows',await chip()==='Blues comp|Changes not saved',await chip());await p.$eval('#saveSongBtn',e=>e.click());await W(500);ok('one press saves',await chip()==='Blues comp|Saved',await chip());
/* new song: nothing unsaved, so no question */
await p.$eval('#newSongBtn',e=>e.click());ok('no question when saved',await p.isVisible(L+'[data-x=build]'));await p.selectOption('#newGenre','Rock');await p.click(L+'[data-x=genre]');await W(1200);let s=await S();ok('new rock song',s.genre==='Rock'&&!s.arr?.length,s.genre);ok('nothing to save yet',await chip()==='No name yet|Nothing to save yet',await chip());
/* unsaved work: the question, and saving first goes on by itself */
await bpm(133);await p.$eval('#newSongBtn',e=>e.click());await W(200);ok('asks first',await p.isVisible(L+'[data-x=save]'));await p.click(L+'[data-x=save]');await p.fill('#savName','Rock idea');await p.click('#savGo');await W(900);ok('goes on after saving',await p.isVisible(L+'[data-x=same]'));
await p.click(L+'[data-x=same]');await W(1000);s=await S();ok('same band',s.genre==='Rock'&&s.bpm===133,s.bpm);ok('no name yet',(await chip()).startsWith('No name yet|'),await chip());
/* go on without saving: a copy is kept */
await bpm(141);await p.$eval('#newSongBtn',e=>e.click());await p.click(L+'[data-x=go]');await W(400);await p.click(L+'[data-x=empty]');await W(1500);s=await S();ok('empty beat',s.pat.flat().every(x=>!x));
/* step by step: drums, then bass, then comp, each silent until it is picked */
const on=()=>p.evaluate(()=>{const s=__p16.state();return s.band?Object.keys(s.bon).filter(k=>s.bon[k]).sort().join():''}),drum=()=>p.evaluate(()=>__p16.drummer()?.n||'');
await p.$eval('#newSongBtn',e=>e.click());if(await p.isVisible(L+'[data-x=go]')){await p.click(L+'[data-x=go]');await W(300)}await p.click(L+'[data-x=build]');await W(1500);
ok('only drums',await on()===''&&!!await drum(),await on());ok('in Workflow, step 1',/Step 1/.test(await p.textContent('.wf-gt'))&&/only the drums/.test(await p.textContent('.wf-gm')),await p.textContent('.wf-gm'));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png','-1.png')});
await pick('Rock');ok('other drums, still only drums',await on()===''&&(await S()).genre==='Rock',await on());const d0=await drum();
await p.click('[data-w=next]');await W(300);ok('bass is silent',await on()==='');ok('nothing marked as playing',!await p.$('.wf-bass .wf-o.on'));await p.click('.wf-bass [data-try=bass] >> nth=2');await W(600);ok('drums and bass',await on()==='bass',await on());
await p.click('[data-w=next]');await W(300);await pick('Punk');ok('other genre: drums and bass stay, comp silent',await on()==='bass'&&await drum()===d0,await on()+await drum());await p.click('.wf-comp [data-try=comp] >> nth=2');await W(600);ok('drums, bass and one comp',await on()==='bass,gtr',await on());
await p.click('[data-w=next]');await W(200);await p.click('[data-w=next]');await W(200);await p.click('[data-w=next]');await W(200);ok('ends in Save',/6 of 6: Save/.test(await p.textContent('.wf-gt')));await p.click('[data-sv=quick]');await W(300);await p.fill('#savName','Built song');await p.click('#savGo');await W(700);ok('saved with its name',await chip()==='Built song|Saved',await chip());await p.click('#savCancel');
await bpm(141);
/* the list: both songs, and what was not saved */
await p.$eval('#openSongBtn',e=>e.click());await W(600);let t=await p.textContent('.sav:not([hidden])');ok('list',/Blues comp/.test(t)&&/Rock idea/.test(t)&&/Built song/.test(t)&&/Before the last switch/.test(t),t);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
await p.click(L+'.big:has-text("Blues comp")');await W(400);ok('asks before opening',await p.isVisible(L+'[data-x=go]'));await p.click(L+'[data-x=go]');await W(1200);s=await S();ok('blues is back',s.genre==='Blues shuffle'&&s.bpm===99&&s.kit===blues.kit&&s.snd.bass===blues.snd.bass,s.genre+s.bpm);ok('named',await chip()==='Blues comp|Saved',await chip());
/* what was not saved can be fetched */
await p.$eval('#openSongBtn',e=>e.click());await W(500);await p.click(L+'[data-x=before]');await W(1000);ok('unsaved work back',(await S()).bpm===141);
/* use as a start: a copy, so Save cannot write over the song */
await p.$eval('#openSongBtn',e=>e.click());await W(500);await p.click(L+'.it:has-text("Blues comp") .cp');await W(300);if(await p.isVisible(L+'[data-x=go]'))await p.click(L+'[data-x=go]');await W(1000);s=await S();ok('copy opened',s.bpm===99);ok('copy has no name',(await chip()).startsWith('No name yet|'),await chip());
await p.$eval('#saveSongBtn',e=>e.click());ok('save asks for a name',await p.isVisible('#savName')&&await p.inputValue('#savName')==='');await p.fill('#savName','Blues comp');await p.click('#savGo');await W(400);ok('never writes over silently',/already a song/.test(await p.textContent('#savMsg')));await p.click('#savCancel');
/* undo goes back past opening, name and all */
await p.$eval('#openSongBtn',e=>e.click());await W(500);await p.click(L+'.big:has-text("Rock idea")');await W(300);if(await p.isVisible(L+'[data-x=go]'))await p.click(L+'[data-x=go]');await W(900);ok('rock open',(await chip()).startsWith('Rock idea'),await chip());await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Control+z');await W(700);ok('undo takes the name back too',(await chip()).startsWith('No name yet'),await chip());
/* after a reload the name is still there */
await p.keyboard.press('Control+y');await W(600);await p.reload();await W(4500);ok('name after reload',await chip()==='Rock idea|Saved',await chip());
}
if(process.env.PART!=='save'){
/* the old song never hangs on (Dary, Dec 22): locked by Next, groove lead on, song parts, a solo, then another genre */
const sound=()=>p.evaluate(()=>{const s=__p16.state();return [s.bpm,s.kit,s.snd.bass,s.bmode,s.gmode,s.prog,__p16.drummer()?.n].join('|')}),fresh=async g=>{await p.$eval('#newSongBtn',e=>e.click());if(await p.isVisible(L+'[data-x=go]')){await p.click(L+'[data-x=go]');await W(300)}await p.selectOption('#newGenre',g);await p.click(L+'[data-x=genre]');await W(1300)};
await fresh('Punk');const punk=await sound();await fresh('Blues shuffle');const blu=await sound();await p.evaluate(()=>window.__tab('workflow'));await W(400);
const trap=async()=>{await p.evaluate(()=>document.querySelector('[data-home=go]').click());await p.click('.wf-groove [data-open=groove]');for(let i=0;i<4;i++){await p.click('[data-w=next]');await W(120)}await p.evaluate(()=>document.querySelector('[data-w=mk]').click());await W(600);await p.evaluate(()=>__p16.mx('bass','solo',true));await pick('Punk')};
await trap();ok('locked: old song stays, as asked',(await sound())===blu);ok('and the app says so',await p.isVisible('#heldBar')&&/Punk is chosen, but your old Drums, Bass, Rhythm comp and Melody still play/.test(await p.textContent('#heldBar')),await p.textContent('#heldBar').catch(()=>''));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png','-held.png')});
ok('Plays shows the old line',await p.inputValue('#bmode')===(await S()).bmode);await p.click('#heldBar [data-h=all]');await W(1300);ok('one click lets all of it through',(await sound())===punk,await sound()+' / '+punk);s=await S();ok('no solo, no lead, no pins',!s.glead&&!s.wpin&&!Object.values(s.mx||{}).some(x=>x.solo));await pick('Rock');ok('next genre goes through too',!await p.isVisible('#heldBar')&&(await S()).kit&&(await S()).genre==='Rock'&&(await S()).bmode==='studio',(await S()).bmode);
await fresh('Blues shuffle');await p.evaluate(()=>window.__tab('workflow'));await trap();await p.click('#heldBar [data-h=new]');await W(300);if(await p.isVisible(L+'[data-x=go]')){await p.click(L+'[data-x=go]');await W(300)}await p.selectOption('#newGenre','Punk');await p.click(L+'[data-x=genre]');await W(1300);s=await S();ok('new song: nothing old left',(await sound())===punk&&!s.arr?.length&&!s.song&&!s.glead&&!Object.values(s.mx||{}).some(x=>x.solo),await sound());await pick('Blues shuffle');ok('and genres change freely',(await sound())===blu,await sound()+' / '+blu);
/* a melody that was written or played on the keyboard, and a ready-made song with its parts, also stop */
for(const [n,put,re] of [['drum machine',()=>{const b=document.getElementById('vdOn');if(b.getAttribute('aria-pressed')!=='true')b.click()},/drum machine/],['drum machine as kit',()=>{const e=document.getElementById('kit'),o=[...e.options].find(o=>/volca/i.test(o.value));e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}))},/drum machine/],['melody',()=>window.__ideasUse.melody(document.querySelector('[data-smu]').dataset.smu,'harp'),/written melody/],['example',()=>window.__ideasUse.song(5),/song parts/],['keyboard loop',()=>{const s=__p16ideasApi.S();s.kl={bars:4,L:64,ph:0,q:0,on:true,ev:[{p:0,m:60,v:.8,d:4,o:{snd:'lead'}}]}},/keyboard loop/]]){
 await fresh('Blues shuffle');await p.evaluate(put);await W(900);await pick('Trap');ok(n+' is named',await p.isVisible('#heldBar')&&re.test(await p.textContent('#heldBar')),await p.textContent('#heldBar').catch(()=>'-'));
 if(await p.isVisible('#heldBar'))await p.click('#heldBar [data-h=all]');await W(900);ok(n+' stops',!(await p.evaluate(()=>__p16.leftovers().length)));
 await fresh('Blues shuffle');await p.evaluate(put);await W(700);await fresh('Trap');s=await S();ok(n+' is not in a new song',!(await p.evaluate(()=>__p16.leftovers().length))&&!Object.values(s.roll||{}).some(l=>Object.values(l).some(x=>x.length))&&!s.arr?.length&&!s.kl?.ev?.length)}
}
console.log(`newsong-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})();

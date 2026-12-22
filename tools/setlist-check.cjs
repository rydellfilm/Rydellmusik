// Song list check (src/setlist.js): add songs with their own settings, switch (also while playing), keep changes, reorder, rename,
// remove, save the whole list to one .p16list file through the file picker, open it again (also via Open song…), and it survives a reload.
// Usage: node tools/setlist-check.cjs [url]   (start the app first: npm run dev). Exit code 1 on failure.
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1400,height:900}});const errs=[],bad=[];
 pg.on('pageerror',e=>errs.push(e.message));
 /* the save picker writes into the browser's private folder (OPFS) */
 await pg.addInitScript(()=>{window.showSaveFilePicker=async o=>(await navigator.storage.getDirectory()).getFileHandle(o.suggestedName,{create:true})});
 await pg.goto(url);await pg.waitForTimeout(3000);
 const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad.push(t)};
 const setBpm=v=>pg.evaluate(v=>{const r=document.getElementById('bpm');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))},v);
 const bpm=()=>pg.evaluate(()=>window.__p16.state().bpm),list=()=>pg.evaluate(()=>__setlist.list());
 await pg.$eval('#setlistBtn',e=>e.click());ok(await pg.isVisible('#setlist'),'Song list opens');
 for(const v of [100,140,180]){await setBpm(v);await pg.click('#stlAdd')}
 ok((await list()).songs.length===3,'three songs added');
 await pg.click('#stlList li:nth-child(1) .go');ok(await bpm()==100,'song 1 has its own tempo (adding a song never changes the one before)');
 await pg.keyboard.press('Space');await pg.waitForTimeout(1200);await pg.click('#stlNext');
 ok(await bpm()==140&&!(await pg.evaluate(()=>__p16.playing())),'Next while playing: stops cleanly, song 2 loaded');
 await setBpm(150);await pg.click('#stlPrev');await pg.click('#stlNext');ok(await bpm()==150,'changes are kept in the song when switching');
 await pg.click('#stlList li:nth-child(3) [data-a=up]');ok((await list()).songs.join()==='Song 1,Song 3,Song 2','move up');
 await pg.click('#stlList li:nth-child(1) [data-a=ren]');await pg.keyboard.press('Control+A');await pg.keyboard.type('Öppning');await pg.keyboard.press('Enter');
 await pg.click('#stlList li:nth-child(2) [data-a=del]');ok((await list()).songs.length===3,'remove asks first');
 await pg.click('#stlList li:nth-child(2) [data-a=del]');ok((await list()).songs.join()==='Öppning,Song 2','rename + remove');
 await pg.fill('#stlName','Gig');await pg.press('#stlName','Enter');await pg.click('#stlSave');await pg.waitForTimeout(500);
 const txt=await pg.evaluate(async()=>{try{return await (await (await (await navigator.storage.getDirectory()).getFileHandle('Gig.p16list')).getFile()).text()}catch(e){return ''}});
 let d=null;try{d=JSON.parse(txt)}catch(e){}
 ok(d?.type==='setlist'&&d.songs.length===2&&d.songs[1].state.bpm==150&&!(await list()).dirty,'whole list saved to one file Gig.p16list');
 await pg.click('#stlNew');await pg.click('#stlNew');ok((await list()).songs.length===0,'New list');
 await pg.evaluate(async t=>__saveAs.openFile(new File([t],'Gig.p16list')),txt);await pg.waitForTimeout(200);
 ok((await list()).songs.join()==='Öppning,Song 2','list file opens again (also through Open song…)');
 await pg.click('#stlList li:nth-child(2) .go');ok(await bpm()==150,'opened list switches songs');
 await pg.waitForTimeout(800);await pg.reload();await pg.waitForTimeout(2500);ok((await list()).songs.length===2,'list is still there after a restart');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await b.close();console.log(bad.length?`setlist-check: ${bad.length} failed`:'setlist-check: all ok');process.exit(bad.length?1:0)})();

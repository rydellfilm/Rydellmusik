// Remix uses the split made in Record audio: right away, after a restart, and when the same song is opened again. It never splits twice (Dary, Dec 28).
// node tools/remix-reuse-check.cjs [url]     SHOT=file.png saves a picture of the Remix tab
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const wav=(s,f)=>{const sr=8000,n=sr*s,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i*f/sr*6.283)*9000),44+i*2);return b};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1500,height:950},deviceScaleFactor:process.env.SHOT?2:1});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});let splits=0;const sent=[];
 await p.route('**/stems-api/health',r=>r.fulfill({json:{ok:true,all:true}}));await p.route('**/stems-api/separate**',r=>{splits++;sent.push(require('crypto').createHash('sha1').update(r.request().postDataBuffer()).digest('hex'));return r.fulfill({json:{job:'j1'}})});
 await p.route('**/stems-api/job/j1',r=>r.fulfill({json:{state:'done',stems:['vocals','drums']}}));await p.route('**/stems-api/job/j1/*.wav',r=>r.fulfill({body:wav(2,300),contentType:'audio/wav'}));
 await p.goto(url);await p.waitForTimeout(4000);const tab=async t=>{await p.waitForTimeout(700);if(await p.$eval("nav.tabs [data-tab].on",e=>e.dataset.tab)!==t)await p.click(`nav.tabs [data-tab="${t}"]`); /* a click on the open tab closes it */ await p.waitForTimeout(200);const on=await p.$eval('nav.tabs [data-tab].on',e=>e.dataset.tab);if(on!==t)throw new Error(`tab ${t} did not open, ${on} is open`)};await tab('rec');
 const T='#recList > .take',take=n=>p.locator(T).filter({has:p.locator(`> b:text-is("${n}")`)});
 const open=async(sel,n,f)=>p.setInputFiles(sel,{name:n+'.wav',mimeType:'audio/wav',buffer:wav(2,f)});
 const rec=async(n,f)=>{await open('#recFile',n,f);await take(n).waitFor()},split=async n=>{await take(n).locator('> [data-a=sep]').click();await p.waitForFunction(n=>[...document.querySelectorAll('#recList > .take')].some(l=>l._name===n&&l._sp),n)};
 const chosen=()=>p.$eval('#flSong',s=>s.selectedOptions[0]?.textContent),used=()=>p.waitForFunction(()=>document.querySelectorAll('#flWs .take.stem').length===2&&/Already split.*2 tracks/.test(document.querySelector('#flSepSt').textContent),null,{timeout:12000}).then(()=>true,()=>false);
 const choose=async n=>p.selectOption('#flSong',{label:n});
 await rec('Song A',200);await split('Song A');await rec('Song B',260);
 await tab('flow');ok('the song split in Record is chosen in Remix',await used()&&await chosen()==='Song A',await chosen());
 if(process.env.SHOT)await p.locator('#flowUi').screenshot({path:process.env.SHOT});
 await choose('Song B');await p.waitForTimeout(1500);ok('a song that is not split is not called split',await p.textContent('#flSep')==='Separate'&&await chosen()==='Song B');
 const n0=await p.locator(T).count();await open('#flFile','Song A again',200);ok('the same file opened in Remix uses the split',await used()&&await chosen()==='Song A',await chosen());ok('and no copy is added',await p.locator(T).count()===n0);
 await tab('rec');await rec('Copy of A',200);await tab('flow');await choose('Copy of A');ok('a copy of a split song uses its split',await used()&&await chosen()==='Song A',await chosen());
 await open('#flFile','New song',330);await p.waitForTimeout(2500);ok('another song opens as a new one',await chosen()==='New song'&&await p.textContent('#flSep')==='Separate');
 await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(5000);await tab('flow');await choose('Song A');ok('after a restart its tracks open by themselves',await used());
 await choose('Copy of A');ok('after a restart, from a copy too',await used()&&await chosen()==='Song A',await chosen());ok('split only once',splits===1,splits);
 /* renamed songs, and copies under a new name, are not split again in Record audio either */
 const ren=async(o,n)=>{await take(o).locator('> [data-a=ren]').click();await p.fill('.tkren',n);await p.keyboard.press('Enter');await p.waitForTimeout(400)},sep=n=>take(n).locator('> [data-a=sep]');
 await tab('rec');await ren('Song A','New name');ok('renamed: the button says it is split',await sep('New name').textContent()==='Separate again');await tab('flow');ok('renamed: Remix has its tracks',await used()&&await chosen()==='New name',await chosen());
 await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(5000);await tab('rec');ok('renamed, after a restart: the saved split is offered',await sep('New name').textContent()==='Open the saved split');
 await sep('Copy of A').click();await p.waitForFunction(()=>[...document.querySelectorAll('#recList > .take')].some(l=>l._name==='New name'&&l._sp));ok('Separate on a copy opens the split there is',/same recording as "New name"/.test(await p.textContent('#recMsg')),await p.textContent('#recMsg'));
 await p.reload();await p.waitForTimeout(5000);await sep('New name').click();await p.waitForFunction(()=>document.querySelectorAll('#recList .take.stem').length===2);ok('still split only once',splits===1,splits);
 await sep('New name').click();await p.waitForTimeout(3000);ok('Separate again still makes a new split',splits===2,splits);ok('and sends exactly the same sound as before the restart, so the helper knows the song',sent[0]===sent[1],sent.join());
 /* four newer songs are split, then the oldest take again: its split must be kept */
 await tab('rec');for(const [n,f] of [['C',400],['D',450],['E',500],['F',550]]){await rec(n,f);await split(n)}await split('Song B');await p.waitForTimeout(800);
 const kept=(await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('pulse16-stems',1);q.onsuccess=()=>{const g=q.result.transaction('s').objectStore('s').getAll();g.onsuccess=()=>r(g.result.map(o=>o.name))}}))).sort().join();ok('the 4 newest splits are kept, also of an old take',kept==='D,E,F,Song B',kept);
 console.log(`remix-reuse-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

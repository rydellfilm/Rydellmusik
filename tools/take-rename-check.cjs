// Rename a recorded take (Record audio, ✎): the new name shows everywhere and after a restart, and what was saved for the song stays with it (Dary, Dec 28).
// node tools/take-rename-check.cjs [url]     SHOT=file.png saves a picture of the list
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const wav=(s,f)=>{const sr=8000,n=sr*s,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i*f/sr*6.283)*9000),44+i*2);return b};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:process.env.SHOT?2:1});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
 /* a split that is still running until we let it finish */
 let done=false;await p.route('**/stems-api/health',r=>r.fulfill({json:{ok:true,all:true}}));await p.route('**/stems-api/separate**',r=>r.fulfill({json:{job:'j1'}}));
 await p.route('**/stems-api/job/j1',r=>r.fulfill({json:done?{state:'done',stems:['vocals','drums']}:{state:'running',progress:.4}}));await p.route('**/stems-api/job/j1/*.wav',r=>r.fulfill({body:wav(2,300),contentType:'audio/wav'}));
 await p.goto(url);await p.waitForTimeout(4000);const tab=t=>p.evaluate(t=>window.__tab(t),t);await tab('rec');
 const T='#recList > .take:has(> [data-a=ren])',open=async(n,f)=>{const k=await p.locator(T).count();await p.setInputFiles('#recFile',{name:n+'.wav',mimeType:'audio/wav',buffer:wav(2,f)});await p.waitForFunction(k=>document.querySelectorAll('#recList > .take').length>k,k)};
 await open('Other song',200);await open('Take 1 08.56.49',250);const t=p.locator(T).first(),name=()=>t.locator('> b').textContent(),ren=async(v,key='Enter')=>{await t.locator('> [data-a=ren]').click();await p.fill('.tkren',v);if(key)await p.keyboard.press(key)};
 await p.evaluate(()=>{localStorage.setItem('pulse16rmx:Take 1 08.56.49',JSON.stringify({added:['Other song']}));localStorage.setItem('pulse16kar:Take 1 08.56.49',JSON.stringify({lines:['my own words']}))});
 await ren('nope','Escape');ok('Esc keeps the old name',await name()==='Take 1 08.56.49');await ren('   ');ok('an empty name keeps the old one',await name()==='Take 1 08.56.49');
 /* while the split runs, as in Dary's picture */
 await t.locator('> [data-a=sep]').click();await p.waitForSelector('.take progress');await t.locator('> [data-a=ren]').click();await p.waitForTimeout(1300);
 await p.fill('.tkren','');await p.keyboard.type('Höst <b>& "vår"',{delay:20});ok('typing is not disturbed by the split',await p.inputValue('.tkren')==='Höst <b>& "vår"');
 if(process.env.SHOT)await p.locator('#recList').screenshot({path:process.env.SHOT.replace('.png','-edit.png')});
 await p.keyboard.press('Enter');const N='Höst <b>& "vår"';ok('renamed during a split',await name()===N,await name());ok('typing started nothing',!await p.evaluate(()=>window.__p16?.playing?.()));
 done=true;await p.waitForSelector('#recList .take.stem');ok('the tracks carry the new name',(await p.$$eval('.take.stem > b',l=>l.map(e=>e.textContent))).every(x=>x.startsWith(N+' – ')));
 await ren('Höstvisa',null);await p.click('#recMsg',{force:true}).catch(()=>{});await p.evaluate(()=>document.activeElement.blur());ok('a click elsewhere keeps the name',await name()==='Höstvisa');
 ok('and the tracks follow',(await p.$$eval('.take.stem > b',l=>l.map(e=>e.textContent))).join()==='Höstvisa – Vocals,Höstvisa – Drums');
 ok('Save WAV uses it',await t.locator('> a[download]').getAttribute('download')==='Höstvisa.wav');
 const o=p.locator(T).filter({has:p.locator('> b:text-is("Other song")')});await o.locator('> b').dblclick();await p.fill('.tkren','Kör');await p.keyboard.press('Enter');
 const lists=async tag=>{for(const [w,s] of [['rec','#recSepSong'],['flow','#flSong'],['flow','#siTrack'],['voice','#voInTake']]){await tab(w);await p.waitForTimeout(1800);const l=await p.$$eval(s+' option',l=>l.map(e=>e.textContent));ok(`${tag}: ${s}`,l.some(x=>x.startsWith('Höstvisa'))&&!l.some(x=>/^(Take 1|Other song)/.test(x)),l.join('|'))}
  ok(tag+': the Mixer source and Play a song',(await p.evaluate(()=>window.__stemSrc.list())).map(x=>x.name).join()==='Höstvisa')};
 await p.waitForTimeout(500);await lists('now');await p.reload();await p.waitForTimeout(5000);
 await tab('rec');ok('after a restart',(await p.$$eval('#recList > .take > b',l=>l.map(e=>e.textContent))).sort().join()==='Höstvisa,Kör');
 await p.click('[data-os]');await p.waitForSelector('#recList .take.stem');ok('opened tracks have the new name',(await p.$$eval('.take.stem > b',l=>l.map(e=>e.textContent)))[0]==='Höstvisa – Vocals');
 if(process.env.SHOT)await p.locator('#recList').screenshot({path:process.env.SHOT});
 await p.click('#recList .stembar [data-k]');await p.waitForSelector('.kar');ok('the karaoke words are still there, under the new name',await p.textContent('.karbar b')==='Höstvisa'&&/my own words/.test(await p.textContent('.kar')));await p.click('.kar [data-x]');
 await p.click('#recList .stembar [data-rmx]');await p.waitForFunction(()=>/Kör/.test(document.querySelector('#recList .stems')?.textContent||''),null,{timeout:20000}).then(()=>ok('the remix keeps the take added to it',true)).catch(()=>ok('the remix keeps the take added to it',false));
 await lists('after a restart');const d=await p.evaluate(async()=>{const id=(await window.__stemSrc.list())[0].id,d=await window.__stemSrc.data(id);return [d.name,d.key]});ok('notes already made are found again',d.join()==='Höstvisa,Take 1 08.56.49',d.join());
 await tab('rec');await t.locator('> [data-a=ren]').click();await t.locator('> [data-a=rm]').click();await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(5000);ok('a removed take stays removed',await p.locator(T).count()===1);
 console.log(`take-rename-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

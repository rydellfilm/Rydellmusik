// Your own names for instruments (Tools > All instruments, ✎): the new name shows in every list, nothing in the song changes, the original comes back (Dary, Dec 25).
// node tools/names-check.cjs [url]     SHOT=file.png saves a picture of the window
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1500,height:950},deviceScaleFactor:process.env.SHOT?2:1});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
 await p.goto(url);await p.waitForTimeout(4000);
 const open=async()=>{if(await p.evaluate(()=>!document.getElementById('sndWin')||document.getElementById('sndWin').hidden)){await p.click('#menubar button:text-is("Tools")');await p.click('.mbpop .mbl:text-is("All instruments…")');await p.waitForSelector('#sndWin:not([hidden])')}};
 const song=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('pulse16'));return JSON.stringify([s.snd,s.kit,s.bsyn,s.lead2,s.amp,s.fx])});
 const find=o=>p.evaluate(o=>{for(const g of window.__sndlist.tree())for(const [c,l] of g[1]){const i=l.findIndex(x=>Object.entries(o).every(([k,v])=>x[k]===v));if(i>=0)return {c,i,n:l[i].n,nm:l[i].nm}}return null},o);
 const cat=c=>p.evaluate(c=>[...document.querySelectorAll('#slCats [data-c]')].find(b=>b.dataset.c===c).click(),c);
 const ren=async(o,to,btn)=>{await open();const x=await find(o);await cat(x.c);await p.click(`#slItems [data-r="${x.i}"]`);if(btn)await p.click(`.sln [data-n="${btn}"]`);else{await p.fill('.sln input',to);await p.keyboard.press('Enter')}await p.waitForTimeout(400);return p.textContent('#slSay')};
 /* every list in the page: [picker, value, text] of the choices that play this instrument */
 const all=v=>p.evaluate(v=>[...document.querySelectorAll('select')].flatMap(s=>[...s.options].filter(o=>v.includes(o.value)).map(o=>[s.id||[...s.attributes].map(a=>a.name+'='+a.value).join(' ').slice(0,60),o.value,o.textContent])),v);
 await open();const s0=await song();
 const cur=await p.evaluate(()=>({gtr:document.getElementById('snd-gtr').value,kit:document.getElementById('kit').value}));
 const syn=await p.evaluate(()=>window.__sndlist.tree().flatMap(g=>g[1]).flatMap(c=>c[1]).find(x=>x.k==='syn'&&/^__syn:polyd:/.test(x.v)));
 const jun=await p.evaluate(()=>window.__sndlist.tree().flatMap(g=>g[1]).flatMap(c=>c[1]).find(x=>x.k==='syn'&&/^__syn:juno:/.test(x.v)));
 const ico=await p.evaluate(()=>window.__sndlist.tree().flatMap(g=>g[1]).flatMap(c=>c[1]).find(x=>x.k==='syn'&&/^__syn:cs80:/.test(x.v)));
 const G={k:'rec',role:'gtr',n:cur.gtr},K={k:'kit',n:cur.kit};
 ok('says what happened',/is now called "Zz my guitar"/.test(await ren(G,'Zz my guitar')));await ren(K,'Zz <b>kit</b> & "co"');await ren({k:'syn',v:syn.v},'Zz poly');await ren({k:'syn',v:jun.v},'Zz juno');await ren({k:'syn',v:ico.v},'Zz famous');await ren({k:'volca',n:await p.evaluate(()=>window.__sndlist.tree().flatMap(g=>g[1]).find(c=>/Volca/.test(c[0]))[1][0].n)},'Zz volca');
 {const x=await find(G);ok('the category stays',x.nm==='Zz my guitar'&&x.c===(await p.evaluate(()=>document.getElementById('snd-gtr').selectedOptions[0].parentElement.label)),JSON.stringify(x))}
 for(const t of ['my guitar',cur.gtr]){await p.fill('#slFind',t);ok('search finds it by '+t,(await p.$$eval('#slItems [data-i] span',l=>l.map(e=>e.textContent))).includes('Zz my guitar'))}await p.fill('#slFind','');
 if(process.env.SHOT){const x=await find(G);await cat(x.c);await p.click(`#slItems [data-r="${x.i}"]`);await p.screenshot({path:process.env.SHOT});await p.keyboard.press('Escape')}
 ok('a name in use is refused',/already the name/.test(await ren(G,'grand piano')));await p.keyboard.press('Escape');ok('Esc leaves the window open',await p.isVisible('#sndWin'));
 await p.keyboard.press('Escape');
 /* views that copy the lists */
 for(const v of ['workflow','mixer','live'])await p.evaluate(v=>{if(v==='mixer')window.__mixer.open()},v);await p.waitForTimeout(1500);
 const see=async tag=>{await p.evaluate(()=>window.__synStudio.open());await p.waitForTimeout(400);const g=(await all([cur.gtr])).slice(),k=await all([cur.kit]);
  ok(tag+': guitar shows the new name everywhere',g.length>=3&&g.every(x=>/Zz my guitar$/.test(x[2])),JSON.stringify(g.filter(x=>!/Zz my guitar$/.test(x[2])).slice(0,6))+g.length);
  ok(tag+': kit too',k.length>=2&&k.every(x=>/Zz <b>kit<\/b> & "co"$/.test(x[2])),JSON.stringify(k.filter(x=>!/^Zz/.test(x[2])).slice(0,6))+k.length);
  const y=await all([syn.v]);ok(tag+': synth sound on the band parts',y.length>=3&&y.every(x=>x[2]==='Zz poly'),JSON.stringify(y.slice(0,4)));
  const pn=await p.evaluate(()=>['pdPreset','jdUp','ssPreset','vdKit'].map(i=>[i,[...(document.getElementById(i)?.options||[])].some(o=>/^Zz (poly|juno|volca)$/.test(o.textContent))]));ok(tag+': the synth panels',pn.every(x=>x[1]),JSON.stringify(pn))};
 await see('now');await p.evaluate(()=>window.__mixer.close());ok('the song is unchanged',await song()===s0);
 await p.evaluate(()=>{const s=document.getElementById('snd-gtr');const o=[...s.options].find(o=>o.value!==s.value&&!o.value.startsWith('__')&&!/^(Your|Mine)/.test(o.value));window.__o=s.value;s.value=o.value;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(500);
 await p.evaluate(()=>{const s=document.getElementById('snd-gtr');s.value=window.__o;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(700);
 ok('picking it by its new name stores the app\'s own name',(await p.evaluate(()=>JSON.parse(localStorage.getItem('pulse16')).snd.gtr))===cur.gtr);
 await p.evaluate(()=>window.__mixer.open());await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(4500);await see('after a restart');await p.evaluate(()=>window.__mixer.close());
 /* a song made before the new name opens with the right sounds */
 await p.evaluate(()=>window.__p16.openState(JSON.parse(localStorage.getItem('pulse16'))));await p.waitForTimeout(900);ok('a saved song keeps its instruments',JSON.parse(await song())[0].gtr===cur.gtr&&await p.evaluate(g=>document.getElementById('snd-gtr').value===g,cur.gtr));
 {await open();const x=await find(G);await cat(x.c);await p.click(`#slItems [data-i="${x.i}"]`);await p.waitForTimeout(300);ok('a renamed instrument is still found and played',await p.evaluate(n=>window.__sndlist.state().n===n,cur.gtr)&&/Zz my guitar/.test(await p.textContent('#slSay')));await p.click('#slStop')}
 ok('Original name brings it back',(await ren(G,'','back')).includes(cur.gtr));await ren(K,'');await ren({k:'syn',v:syn.v},'','back');await ren({k:'syn',v:jun.v},'','back');await ren({k:'syn',v:ico.v},'','back');
 {const g=(await all([cur.gtr,cur.kit])).filter(x=>/Zz/.test(x[2]));ok('and everywhere',!g.length,JSON.stringify(g.slice(0,5)));const y=await all([syn.v]);ok('synth too',y.every(x=>x[2]===syn.n),JSON.stringify(y.slice(0,3)));ok('nothing left saved',await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('pulse16names'))).every(k=>/^volca/.test(k))))}
 /* your own instrument and a My sound are really renamed, and what uses them follows */
 await p.evaluate(async()=>{localStorage.setItem('pulse16mysounds',JSON.stringify({sounds:[{id:'t1',name:'My pad',kind:'polyd',state:{}}],lock:{}}));
  const c=window.__p16.ctx()||new AudioContext(),b=c.createBuffer(1,8000,c.sampleRate);for(let i=0;i<8000;i++)b.getChannelData(0)[i]=Math.sin(i/20)*.3;
  const db=await new Promise((r,j)=>{const q=indexedDB.open('pulse16-mine',1);q.onsuccess=()=>r(q.result);q.onerror=j});await new Promise(r=>{const t=db.transaction('inst','readwrite');t.objectStore('inst').put({name:'Old flute',kind:'inst',root:60,sr:c.sampleRate,ch:[b.getChannelData(0)]});t.oncomplete=r});db.close()});
 await p.reload();await p.waitForTimeout(4500);
 {const m=await find({k:'mine',n:'Old flute'});ok('own instrument in the list',!!m);if(m){await ren({k:'mine',n:'Old flute'},'New flute');ok('own instrument renamed',!!await find({k:'mine',n:'New flute'})&&!await find({k:'mine',n:'Old flute'}));ok('and in the pickers',(await all(['Mine: New flute'])).length>3&&!(await all(['Mine: Old flute'])).length,JSON.stringify([(await all(['Mine: New flute'])).length,await all(['Mine: Old flute'])]))}}
 {const v='__syn:my:t1',m=await find({k:'syn',v});ok('My sound in the list',!!m);if(m){await ren({k:'syn',v},'My choir pad');await p.waitForTimeout(500);ok('My sound renamed',(await find({k:'syn',v}))?.n==='My choir pad'&&await p.evaluate(()=>JSON.parse(localStorage.getItem('pulse16mysounds')).sounds[0].name==='My choir pad'));const y=await all([v]);ok('My sound in the pickers',y.length>2&&y.every(x=>x[2]==='My choir pad'),JSON.stringify(y.filter(x=>x[2]!=='My choir pad')))}}
 console.log(`names-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

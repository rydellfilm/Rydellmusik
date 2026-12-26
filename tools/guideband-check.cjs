// The WAV guide's "The real singing, and the app's band" from the file to the finished song (Dary, Dec 26: "bygg så att sången är kvar men
// automatisera att appens band spelar in låtens ackord"), on a made-up song with ready-made split tracks.
// node tools/guideband-check.cjs [url]
const {chromium}=require('playwright');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
(async()=>{const {make,wav,VERSE,CHOR,up}=await import('./madesong.mjs');
 const CH=[...VERSE,...CHOR,...CHOR.map(c=>up(c,1))],t0=.37,bpm=117,P=60/bpm,S=make(bpm,t0,CH).S,W={mix:wav(S.drums.map((v,i)=>.7*(v+S.bass[i]+S.other[i]+S.vocals[i])))};for(const k in S)W[k]=wav(S[k]);
 const own=wav(S.vocals.slice(Math.round(.5*11025))); /* the singer's own file starts half a second into the song */
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});p.on('dialog',d=>d.accept());
 await p.route('**/stems-api/**',r=>{const u=r.request().url(),m=/job\/j\/(\w+)\.wav/.exec(u);if(/health/.test(u))return r.fulfill({json:{ok:true,hq:false}});if(/separate/.test(u))return r.fulfill({json:{job:'j',cached:true}});return m?r.fulfill({body:W[m[1]],contentType:'audio/wav'}):r.fulfill({json:{state:'done',stems:['vocals','drums','bass','other']}})});
 await p.goto(url);await p.waitForTimeout(3000);
 await p.evaluate(()=>{localStorage.pulse16wzmode2='band';window.__wavGuide()});await p.waitForTimeout(400);
 const next=()=>p.click('#wzWin [data-w="next"]'),ready=()=>p.waitForFunction(()=>!document.querySelector('#wzWin [data-w="next"]').disabled),file=(name,buffer)=>({name,mimeType:'audio/wav',buffer});
 await (await p.$('#wzWin input[type=file]')).setInputFiles(file('made.wav',W.mix));await ready();
 await next();await next();await p.waitForFunction(()=>document.querySelectorAll('[data-w="hearStem"]').length>=4);
 await next();await next();await p.waitForSelector('.wz-res');const res=await p.evaluate(()=>document.querySelector('.wz-res').textContent);ok('the guide shows what it read',/117/.test(res),res.slice(0,200));
 await next();await next();await p.waitForSelector('[data-w="genre"]');await ready();
 const get=()=>p.evaluate(()=>{const x=window.__songFile.get(),v=window.__songFile.vox();return {song:x.song,vox:v&&{name:v.name,at:v.at,data:v.data.length}}});
 const check=(d,w)=>{const q=Object.fromEntries(d.song.parts.map(x=>[x.slot,x]));ok(w+': drums, bass and a chord instrument',q.drums?.notes.length>100&&q.bass?.notes.length>40&&(q.ep||q.gtr||q.gtrb)?.notes.length>20,Object.keys(q).join());
  const hit=CH.filter((c,i)=>{const t=t0+4*P*i,n=(q.bass?.notes||[]).find(n=>Math.abs(n.t-t)<.06);return n&&n.m%12===c.root}).length;ok(w+': the bass has the root on "one", also after the key change',hit>=CH.length-2,`${hit} of ${CH.length}`)};
 const d=await get();check(d,'Rock with Hammond');ok('the singing from the song is on top',/singing/.test(d.vox?.name)&&Math.abs(d.vox.at)<.001,JSON.stringify(d.vox));
 ok('the band in the app has the song\'s tempo and key',await p.evaluate(()=>{const s=window.__p16.state();return Math.abs(s.bpm-117)<1&&s.key===9}));
 /* a vocals file of your own */
 const I=await p.$$('#wzWin input[type=file]');await I.at(-1).setInputFiles(file('mysinging.wav',own));await p.waitForSelector('[data-w="splitVox"]');await ready();await p.waitForTimeout(500);
 const o=await get();ok('your own vocals file is used, in its place',o.vox?.name==='mysinging.wav'&&Math.abs(o.vox.at-.5)<.015,JSON.stringify(o.vox));ok('and it is that file which is saved',o.vox?.data!==d.vox?.data);
 /* another band */
 const g=await p.evaluate(()=>[...document.querySelector('[data-w="genre"]').options].map(x=>x.value).find(x=>/reggae|country|funk/i.test(x)));
 if(g){await p.selectOption('[data-w="genre"]',g);await p.waitForTimeout(2500);await ready();const e=await get();check(e,g);ok('the vocals stay with another band',e.vox?.name==='mysinging.wav');ok('another band plays other notes',JSON.stringify(e.song.parts)!==JSON.stringify(d.song.parts))}else ok('genres to choose from',false);
 await p.click('[data-w="splitVox"]');await p.waitForTimeout(1200);await ready();ok('back to the singing from the song',/singing/.test((await get()).vox?.name));
 await p.click('[data-w="hearMine"]');await p.waitForTimeout(2500);ok('it plays',await p.evaluate(()=>window.__songFile.playing()));
 await b.close();console.log(bad?`${bad} failed, ${good} ok`:`${good} ok`);process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e.message.slice(0,500));process.exit(1)});

// Cast the sound only (Dary, Dec 28: casting stuttered). A stand-in plays the Chromecast: it fetches the stream over the network address like
// the real one, and we count how much sound it always has in reserve, also when the page is blocked and the network stops for a while.
// node tools/cast-check.cjs [url]     SHOT=file.png saves a picture of the window, MP3=file.mp3 what the stand-in received
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs');const url=process.argv[2]||'http://localhost:5173/';let bad=0,good=0;const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,x)}else good++};
const BPS=40000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* Google's script, only the parts the app uses; loadMedia goes to the stand-in below */
const SDK=`(()=>{const L={};let S=null;const mk=()=>({ups:[],playerState:'PLAYING',idleReason:null,addUpdateListener(f){this.ups.push(f)}});
window.chrome=window.chrome||{};chrome.cast={AutoJoinPolicy:{PAGE_SCOPED:'page_scoped'},media:{DEFAULT_MEDIA_RECEIVER_APP_ID:'CC1AD845',StreamType:{LIVE:'LIVE'},MediaInfo:function(u,t){this.contentId=u;this.contentType=t},GenericMediaMetadata:function(){},LoadRequest:function(m){this.media=m}}};
window.cast={framework:{CastContextEventType:{SESSION_STATE_CHANGED:'s'},SessionState:{SESSION_ENDED:'SESSION_ENDED'},CastContext:{getInstance:()=>C}}};
const C={setOptions(o){window.__opt=o},addEventListener(k,f){L[k]=f},getCurrentSession:()=>S,requestSession:async()=>{if(window.__cancel)throw 'cancel';S={m:null,getCastDevice:()=>({friendlyName:'Test TV'}),loadMedia:async r=>{window.__req=JSON.parse(JSON.stringify(r));const e=await __tv(r.media.contentId);if(e)throw e;S.m=mk();window.__m=S.m},getMediaSession:()=>S.m,endSession:()=>{const o=S;S=null;if(o)L.s&&L.s({sessionState:'SESSION_ENDED'});__tvoff()}}}};
window.__onGCastApiAvailable(true)})()`;
/* the stand-in: starts to play when it has 1 s, then uses 40 000 bytes a second */
const TV={got:[],n:0,t0:0,low:1e9,dry:0,req:null,play(u){return new Promise(done=>{const r=TV.req=http.get(u,{headers:{Range:'bytes=0-'}},x=>{TV.type=x.headers['content-type'];TV.code=x.statusCode;x.on('data',d=>{TV.got.push(d);TV.n+=d.length;if(!TV.t0&&TV.n>BPS){TV.t0=Date.now();done('')}});x.on('close',()=>{TV.closed=true})});r.on('error',()=>done('load_media_failed'))})},left:()=>TV.n/BPS-(Date.now()-TV.t0)/1000};
setInterval(()=>{if(TV.t0&&!TV.closed){const l=TV.left();TV.low=Math.min(TV.low,l);if(l<=0)TV.dry++}},50).unref();
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:process.env.SHOT?2:1});p.setDefaultTimeout(30000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});await p.addInitScript(()=>localStorage.setItem('p16debug','1'));
 await p.route('**/cast_sender.js**',r=>r.fulfill({contentType:'text/javascript',body:SDK}));await p.exposeFunction('__tv',u=>{TV.url=u;return TV.play(u)});await p.exposeFunction('__tvoff',()=>{});
 let loads=0;p.on('load',()=>loads++);await p.goto(url);await p.waitForTimeout(5000);
 const msg=()=>p.textContent('#castHelp .csmsg'),st=()=>p.evaluate(()=>fetch('/p16-cast/status',{headers:{'x-pulse16':'1'}}).then(r=>r.json()));
 ok('no other page may use it',await p.evaluate(()=>fetch('/p16-cast/start',{method:'POST'}).then(r=>r.status))===403);
 await p.evaluate(()=>document.getElementById('outCast').click());ok('the Cast… button opens the window',await p.isVisible('#castHelp .csgo'));await p.click('#castHelp .csok');
 await p.click('#menubar [data-mi]:has-text("Play")');await p.click('.mbpop [data-k]:has-text("Cast to TV")');ok('the menu opens the same window',await p.isVisible('#castHelp .csgo')&&await p.locator('#castHelp').count()===1);
 ok('Chrome\'s own way is still described',/Cast tab/.test(await p.textContent('#castHelp')));
 await p.evaluate(()=>{window.__cancel=1});await p.click('.csgo');await p.waitForTimeout(500);ok('closing Chrome\'s box changes nothing',await p.textContent('.csgo')==='Cast the sound only'&&!(await st()).on);await p.evaluate(()=>{window.__cancel=0});
 /* a level meter on what this computer plays: the only way out goes through the last stage's link to the speakers */
 await p.evaluate(()=>{const c=AudioNode.prototype.connect,d=AudioNode.prototype.disconnect;window.__out=0;const {ceil}=__P16,dst=ceil.context.destination;AudioNode.prototype.connect=function(n,...a){if(this===ceil&&n===dst)__out++;return c.call(this,n,...a)};AudioNode.prototype.disconnect=function(n,...a){if(this===ceil&&n===dst)__out--;return d.call(this,n,...a)}}).catch(e=>ok('debug access',false,e.message));
 await p.evaluate(()=>document.getElementById('play').click());await p.waitForTimeout(2500);
 await p.click('.csgo');await p.waitForFunction(()=>/Casting to/.test(document.querySelector('.csmsg').textContent),null,{timeout:30000}).catch(()=>{});ok('casting',/Casting to Test TV/.test(await msg()),await msg());
 ok('asked for as a live MP3',await p.evaluate(()=>__req.media.contentType==='audio/mpeg'&&__req.media.streamType==='LIVE'&&__opt.resumeSavedSession===false)&&TV.type==='audio/mpeg'&&TV.code===200);
 ok('over the network address, not localhost',/^http:\/\/\d+\.\d+\.\d+\.\d+:\d+\/[0-9a-f]{24}\/live\.mp3$/.test(TV.url)&&!/127\./.test(TV.url),TV.url);ok('this computer is silent',await p.evaluate(()=>__out)===-1);
 ok('nothing else is handed out',await new Promise(r=>http.get(TV.url.replace(/\/[0-9a-f]{24}\//,'/x/'),x=>{x.resume();r(x.statusCode)}))===404);
 if(process.env.SHOT)await p.locator('#castHelp').screenshot({path:process.env.SHOT});
 await sleep(5000);const calm=TV.left();ok('about 5 s in reserve',calm>3.5&&calm<8,calm.toFixed(2));
 await p.evaluate(()=>{const t=performance.now();while(performance.now()-t<2000);});await sleep(1500);ok('a page that hangs for 2 s is not heard',TV.dry===0,'low '+TV.low.toFixed(2));
 TV.low=1e9;const s=TV.req.socket;s.pause();await sleep(3000);s.resume();await sleep(2000);console.log(`reserve ${calm.toFixed(1)} s, lowest during a 3 s break in the network ${TV.low.toFixed(1)} s`);ok('a 3 s break in the network is not heard',TV.dry===0&&TV.low>0);ok('and the reserve comes back',TV.left()>3,TV.left().toFixed(2));
 /* Stop the music: silence goes on, the engine does not fall asleep (it does after 20 s) */
 await p.evaluate(()=>document.getElementById('play').click());await sleep(26000);ok('silence does not end the stream',TV.dry===0&&TV.left()>3,TV.left().toFixed(2));
 /* the Chromecast gives up once: it is started again */
 TV.t0=0;TV.n=0;TV.req.destroy();await sleep(300);const first=Buffer.concat(TV.got);TV.closed=false;await p.evaluate(()=>{__m.playerState='IDLE';__m.idleReason='ERROR';__m.ups.forEach(f=>f(true))});await sleep(6000);ok('starts again by itself',TV.t0>0&&/Casting to/.test(await msg()),await msg());
 await p.click('.csgo');await sleep(800);ok('Stop casting',/back on this computer/.test(await msg())&&!(await st()).on&&TV.closed,await msg());ok('the sound is back here',await p.evaluate(()=>__out)===0);
 ok('the page was not reloaded',loads===1,loads);
 fs.writeFileSync(process.env.MP3||require('node:os').tmpdir()+'/cast-check.mp3',first);
 const a=await p.evaluate(async b64=>{const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer,a=await new OfflineAudioContext(2,1,48000).decodeAudioData(b),d=a.getChannelData(0);let pk=0,gap=0,run=0;const N=Math.min(d.length,48000*10);for(let i=24000;i<N;i++){pk=Math.max(pk,Math.abs(d[i]));if(d[i]===0){run++;gap=Math.max(gap,run)}else run=0}return {s:a.duration,pk,gap,ch:a.numberOfChannels}},first.toString('base64'));
 ok('what arrived is the music, whole',a.pk>.05&&a.ch===2&&a.gap<4800&&Math.abs(a.s-first.length/BPS)<1,JSON.stringify(a));
 console.log(`cast-check: ${good} ok, ${bad} failed`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

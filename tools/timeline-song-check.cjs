// Any song on the Timeline (Dary, Dec 27: "jag vill kunna välja in valfri låt i timeline"): pick a ready-made song in the window, a track per part, blocks decide
// what is heard and where, also while it plays; vocals too; undo, save and open, MIDI export; back to your own beat with nothing changed there.
// node tools/timeline-song-check.cjs [url]     The vocals are a made-up tone. SHOT=folder saves pictures.
const {chromium}=require('playwright');
const url=process.argv[2]||'http://localhost:5173/';
let bad=0,good=0;
const ok=(n,v,x='')=>{if(!v){bad++;console.error('FAIL',n,JSON.stringify(x)?.slice(0,600))}else good++};
const wav=(sec=40,sr=22050)=>{
 const n=sec*sr,b=Buffer.alloc(44+n*2);
 b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(9000*Math.sin(2*Math.PI*330*i/sr)*(i/sr%2<1?1:.3)),44+i*2);
 return b};
async function main(){
 const {Midi}=await import('@tonejs/midi').then(m=>m.default||m),m=new Midi();
 m.header.setTempo(120);
 [['Organ',16,48],['Melody',73,72],['Bass',33,36],['Drums',0,0]].forEach(([n,g,k],i)=>{const t=m.addTrack();t.name=n;t.channel=k?i:9;t.instrument.number=g;for(let b=0;b<64;b++)t.addNote({midi:k?k+[0,7,9,5][(b>>2)%4]:b%2?38:36,time:b*.5,duration:.45,velocity:.7})});
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
 const p=await b.newPage({viewport:{width:1700,height:1000},deviceScaleFactor:process.env.SHOT?2:1});if(process.argv[3])await p.addInitScript(s=>localStorage.setItem('pulse16size',s),process.argv[3]); /* app size, e.g. .7 = Smallest */
 p.setDefaultTimeout(20000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
 const shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}/${n}.png`}):0,W=t=>p.waitForTimeout(t);
 /* the vocals' own way out is the delay of 35.7 ms: listen there */
 await p.addInitScript(()=>{const k=AudioNode.prototype.connect;window.__ends=[];AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode)__ends.push(this);return k.call(this,d,...a)};const c=BaseAudioContext.prototype.createDelay;window.__dl=[];BaseAudioContext.prototype.createDelay=function(...a){const d=c.apply(this,a);window.__dl.push(d);return d}});
 await p.goto(url);await W(3500);
 await p.evaluate(()=>__timeline.open());await W(300);
 const band0=await p.evaluate(()=>JSON.stringify(__p16.state().tl||null));
 ok('starts with your own beat',await p.$eval('#tlSong',e=>e.value)==='band');
 const G=await p.$$eval('#tlSong optgroup',L=>L.map(g=>[g.label,g.children.length]));
 ok('the list has files, saved songs and every ready-made genre',G[0][0]==='Open'&&G.length>10,G);

 /* a ready-made song */
 await p.click('#tlSong');await p.waitForSelector('#submenu .smc');await shot('1-picker');await p.keyboard.press('Escape');
 const lib=await p.$eval('#tlSong',e=>[...e.options].find(o=>/Elise/.test(o.textContent))?.value);
 await p.selectOption('#tlSong',lib);await W(400);
 let s=await p.evaluate(()=>({v:__timeline.view(),sel:document.querySelector('#tlSong').selectedOptions[0].textContent,heads:[...document.querySelectorAll('#tlHeads .tln')].map(x=>x.textContent),parts:__songLive().parts.map(q=>q.name),pics:[...document.querySelectorAll('#tlGrid .tlwave path')].map(x=>x.getAttribute('d')?.length||0),on:__songLive().tl.on}));
 ok('a ready-made song opens with a track per part',s.v==='song'&&/Elise/.test(s.sel)&&s.heads.length===s.parts.length&&s.parts.every(n=>s.heads.includes(n)),s);
 ok('the notes are drawn, nothing is changed yet',s.pics.every(n=>n>20)&&!s.on,s);await shot('2-elise');

 /* your own file, with vocals */
 await p.setInputFiles('#songFile',{name:'mine.mid',mimeType:'audio/midi',buffer:Buffer.from(m.toArray())});
 await p.waitForFunction(()=>window.__songFile.get()?.song.parts.length===4&&/mine/.test(__songName()));await W(300);
 ok('a file opened anywhere shows up here',await p.$$eval('#tlHeads .tln',L=>L.length)===4);
 await p.setInputFiles('#songVoxFile',{name:'sing.wav',mimeType:'audio/wav',buffer:wav()});
 await p.waitForFunction(()=>window.__songVox.has());await p.waitForFunction(()=>document.querySelectorAll('#tlHeads .tln').length===5,null,{timeout:5000}).catch(()=>{});
 const T=await p.evaluate(()=>[...document.querySelectorAll('#tlHeads .tlhd[data-id]')].map(h=>[h.dataset.id,h.querySelector('.tln').textContent]));
 ok('the vocals have a track, drums and bass are at the bottom',T.length===5&&T[0][0]==='vox'&&T[4][1]==='Drums'&&T[3][1]==='Bass',T);
 const id=n=>T.find(x=>x[1]===n)[0],row=i=>`#tlGrid .tlrow[data-id="${i}"]`;
 const box=async(i,k=0)=>(await p.$$(row(i)+' .tlblk'))[k].boundingBox();
 const px=await p.evaluate(()=>parseFloat(document.querySelector('#tlGrid').style.width)/16*window.__size.get()); /* a bar in screen pixels, in any app size */
 ok('16 bars',/16 bars/.test(await p.$eval('#tlLen',e=>e.textContent)));
 const drag=async(x,y,dx)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/2,y,{steps:4});await p.mouse.move(x+dx,y,{steps:4});await p.mouse.up();await W(700)};
 const lane=async n=>JSON.stringify(await p.evaluate(i=>__songLive().tl.lanes[i]?.map(r=>[r.s,r.l,r.o||0]),id(n)));
 /* what is played, read from the exported MIDI file */
 const midi=async()=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>{document.querySelector('#songMidiWhich').value='all';document.querySelector('#songMidi').click()})]);
  const x=new Midi(require('fs').readFileSync(await d.path()));
  return Object.fromEntries(x.tracks.filter(t=>t.notes.length).map(t=>[t.name,t.notes.map(n=>+n.time.toFixed(2))]))};
 let B=await box(id('Melody'));await drag(B.x+B.width-3,B.y+20,-8*px);
 ok('drag the right edge: shorter',await lane('Melody')==='[[0,8,0]]',await lane('Melody'));
 let M=await midi();ok('only those bars are heard',M.Melody.length===32&&M.Bass.length===64,M.Melody?.length);
 B=await box(id('Melody'));await drag(B.x+B.width/2,B.y+20,4*px);
 ok('drag the block: it moves',await lane('Melody')==='[[4,8,4]]',await lane('Melody'));
 M=await midi();ok('with its music',M.Melody.length===32&&M.Melody[0]===8&&M.Melody[31]===23.5,M.Melody);
 await p.click('#tlUndo');await W(100);ok('undo',await lane('Melody')==='[[0,8,0]]',await lane('Melody'));
 await p.keyboard.press('Control+y');await W(100);ok('redo',await lane('Melody')==='[[4,8,4]]',await lane('Melody'));

 /* copy a piece and paste it over another place */
 B=await box(id('Bass'));await p.keyboard.down('Alt');await p.mouse.click(B.x+4*px,B.y+20);await p.keyboard.up('Alt');await W(100);
 B=await box(id('Bass'));await p.mouse.click(B.x+px,B.y+20);await W(500);await shot('3-panel');
 ok('a block has volume and fades',await p.$$eval('#timeline .tlpnl [data-p]',L=>L.map(e=>e.dataset.p).join())==='v'&&await p.$$eval('#timeline .tlpnl [data-pfi],#timeline .tlpnl [data-pfo]',L=>L.length)===2);
 await p.click('#timeline [data-pcopy]');
 await p.evaluate(()=>__songTl.setCursor(8));await p.click('#tlPaste');await W(100);
 ok('split, copy, paste',await lane('Bass')==='[[0,4,0],[4,4,0],[8,4,8],[12,4,0]]',await lane('Bass'));
 M=await midi();ok('the pasted piece plays the copied notes',M.Bass.length===64,M.Bass.length);

 /* while it plays */
 await p.evaluate(()=>{window.__n=0;const q=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){window.__n++;return q.apply(this,a)};__songTl.setCursor(0);document.activeElement?.blur()});
 await p.keyboard.press('Space');await p.waitForFunction(()=>__songPlaying()&&!__songHeld(),null,{timeout:30000});await W(1200);
 s=await p.evaluate(()=>({song:__songPlaying(),band:__p16.playing(),pos:__songTl.pos(),btn:document.querySelector('#tlPlay').textContent}));
 ok('Space plays the song that is shown, from the cursor',s.song&&!s.band&&s.pos>.2&&s.pos<4&&/Stop/.test(s.btn),s);
 await p.evaluate(()=>{for(const i of [...document.querySelectorAll('#tlHeads [data-clear]')].map(h=>h.dataset.clear))if(i!=='vox')document.querySelector(`#tlHeads [data-clear="${i}"]`).click()});await W(900);
 const n0=await p.evaluate(()=>__n);await W(1200);
 ok('None on every part while it plays: no more notes, the song goes on',await p.evaluate(()=>__n)===n0&&await p.evaluate(()=>__songPlaying()));
 await p.evaluate(()=>{for(const i of [...document.querySelectorAll('#tlHeads [data-fill]')].map(h=>h.dataset.fill))if(i!=='vox')document.querySelector(`#tlHeads [data-fill="${i}"]`).click()});await W(1200);
 ok('All: they are back at once',await p.evaluate(()=>__n)>n0);await shot('4-playing');
 /* the vocals: only inside their blocks */
 const level=()=>p.evaluate(async()=>{const v=__dl.find(d=>Math.abs(d.delayTime.value-.0357)<1e-4);if(!window.__va){__va=v.context.createAnalyser();__va.fftSize=8192;v.connect(__va)}const d=new Float32Array(8192);let m=0;await new Promise(r=>setTimeout(r,400));for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,60));__va.getFloatTimeDomainData(d);for(const x of d)m=Math.max(m,Math.abs(x))}return m});
 await p.evaluate(()=>__songTl.setCursor(8));const v1=await level();await p.evaluate(()=>document.querySelector('#tlHeads [data-clear=vox]').click());const v2=await level();
 await p.evaluate(()=>{__songTl.S().tl.lanes.vox=[{s:0,l:2},{s:12,l:4,v:-6}];__songTl.save();__songTl.setCursor(4)});const v3=await level();await p.evaluate(()=>__songTl.setCursor(12));const v4=await level();
 ok('the vocals are heard only inside their blocks, at the block\'s volume',v1>.02&&v2<v1*.01&&v3<v1*.01&&Math.abs(20*Math.log10(v4/v1)+6)<1,[v1,v2,v3,v4]);
 await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Space');await W(200);ok('Space stops',!await p.evaluate(()=>__songPlaying()));

 /* real sound waves of the instruments, fades from the cursor, a marked stretch, another instrument (Dary, Dec 27) */
 await p.click('#tlAll');await p.waitForFunction(()=>__songTl.lanes().every(l=>__songTl.pic(l.id).done===Infinity),null,{timeout:100000}).catch(()=>{});await W(200);
 const wv=await p.evaluate(()=>__songTl.lanes().map(l=>{const q=__songTl.pic(l.id);return [l.n,q.done===Infinity,Math.max(...q.u),q.u.filter(x=>x>0).length]}));
 ok('every track is worked out to the end',wv.every(x=>x[1]),wv);
 ok('and what can be loaded here has a wave that fills the song',wv.some(x=>x[0]!=='Vocals'&&x[2]>60&&x[3]>1000),wv);await shot('5-waves');
 const mel=id('Melody'),cur=b=>p.evaluate(b=>__songTl.setCursor(b),b),line=async n=>JSON.stringify((await p.evaluate(i=>__songLive().tl.lines?.[i],id(n)))?.map(([x,g])=>[+x.toFixed(2),+g.toFixed(2)])||null),full=async n=>JSON.stringify(await p.evaluate(i=>__songLive().tl.lanes[i]?.map(r=>[r.s,r.l,r.v||0,r.fi||0,r.fo||0]),id(n)));
 await p.click(`#tlHeads .tlhd[data-id="${mel}"] .tln`);await W(80);ok('click a track\'s name: it is the chosen one',await p.$eval('#tlHeads .tlhd.cho',e=>e.dataset.id)===mel&&!await p.$eval('#tlFo',e=>e.disabled));
 await cur(4);await p.click('#tlFo');await W(80);ok('fade out from the cursor',await line('Melody')==='[[4,1],[6,0]]',await line('Melody'));
 await cur(10);await p.selectOption('#tlFl','4');await p.click('#tlFi');await W(80);ok('fade in again further on',await line('Melody')==='[[4,1],[6,0],[10,0],[14,1]]',await line('Melody'));
 ok('the line is drawn, with its points',await p.$$eval(row(mel)+' .tllv circle',L=>L.length)===4);await shot('6-fades');
 await p.click(`#tlHeads .tlhd[data-id=vox] .tln`);await cur(8);await p.selectOption('#tlFl','2');await p.click('#tlFo');await W(80);ok('the vocals too',await line('Vocals')==='[[8,1],[10,0]]',await line('Vocals'));
 await p.click('#tlUndo');await W(80);
 B=await box(id('Bass'));await p.keyboard.down('Shift');await drag(B.x+4.2*px,B.y+20,3.7*px);await p.keyboard.up('Shift');
 ok('Shift+drag marks a stretch',await p.$$eval('#tlRg',L=>L.length)===1&&/bars 5–8/.test(await p.$eval('.tlpnl .tlph2 span',e=>e.textContent)),await p.$eval('.tlpnl',e=>e.textContent));
 const vol=async v=>{await p.$eval('.tlpnl [data-rv]',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);await W(200)};
 await vol(-9);ok('its volume, and only there',await line('Bass')==='[[4,1],[4,0.35],[8,0.35],[8,1]]',await line('Bass'));await shot('7-marked');
 await vol(3);ok('changed again: counted from how it was',await line('Bass')==='[[4,1],[4,1.41],[8,1.41],[8,1]]',await line('Bass'));
 await vol(0);ok('0 dB: as it was',(JSON.parse(await line('Bass'))||[]).every(q=>q[1]===1),await line('Bass'));
 await vol(-9);await p.keyboard.press('Escape');ok('Escape lets go of it, the volume stays',!await p.$('#tlRg')&&(await line('Bass')).includes('0.35'));
 await p.click('#tlMark');B=await box('vox');await drag(B.x+2.2*px,B.y+20,1.7*px);await p.click('.tlpnl [data-rs]');await W(80);await p.click('#tlMark');
 ok('Mark: a stretch of the vocals silent',await line('Vocals')==='[[2,1],[2,0],[4,0],[4,1]]',await line('Vocals'));
 /* one way to fade: the panel of a block works from the cursor too (Dary: "ska gälla från där markören står"), another length changes the same fade, and it is heard there */
 await p.click('#tlAll');await W(100);B=await box(mel);await p.mouse.click(B.x+6*px,B.y+20);await W(150);
 ok('the panel says where the fade starts',await p.$eval('#timeline .tlpnl .tlfat',e=>e.textContent)==='Fade from bar 7',await p.$eval('#timeline .tlpnl',e=>e.textContent.slice(0,200)));
 await p.selectOption('#timeline [data-pfl]','2');await p.click('#timeline [data-pfo]');await W(120);ok('fade out in the panel: from the cursor',await line('Melody')==='[[6,1],[8,0]]',await line('Melody'));await shot('9-fade');
 await p.selectOption('#timeline [data-pfl]','4');await W(120);ok('another length: the same fade',await line('Melody')==='[[6,1],[10,0]]',await line('Melody'));
 await p.click('#tlUndo');await p.click('#tlUndo');await W(80);await cur(6);await p.click(`#tlHeads .tlhd[data-id="${mel}"] .tln`);await p.selectOption('#tlFl','2');await p.click('#tlFi');await W(100);ok('fade in: from the cursor',await line('Melody')==='[[6,0],[8,1]]',await line('Melody'));
 await p.evaluate(()=>{const c=__p16.ctx(),a=c.createAnalyser();a.fftSize=2048;window.__out=a;for(const n of __ends)if(n.context===c)n.connect(a)});
 for(const n of ['Bass','Drums','Vocals'].filter(n=>wv.find(x=>x[0]===n)?.[2]>0||n==='Vocals')){
  await p.click('#tlAll');await W(60);await p.click(`#tlHeads .tlhd[data-id="${id(n)}"] .tln`);await cur(4);await p.selectOption('#tlFl','1');await p.click('#tlFo');await W(80);
  await p.evaluate(i=>{for(const h of [...document.querySelectorAll('#tlHeads [data-clear]')].map(h=>h.dataset.clear))if(h!==i)document.querySelector(`#tlHeads [data-clear="${h}"]`).click();__songTl.setCursor(3)},id(n));
  await p.click('#tlPlay');await p.waitForFunction(()=>__songPlaying()&&!__songHeld(),null,{timeout:30000});
  const L=await p.evaluate(async()=>{const o={a:0,b:0,c:0},d=new Float32Array(2048);for(;;){await new Promise(r=>setTimeout(r,30));const x=__songTl.pos();if(x>6||!__songPlaying())return o;__out.getFloatTimeDomainData(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));const k=x>3.2&&x<3.9?'a':x>4.7&&x<4.95?'b':x>5.3?'c':0;if(k)o[k]=Math.max(o[k],m)}});
  await p.click('#tlPlay');ok(n+': full before the cursor, sinking after it, then silent',L.a>.005&&L.b<L.a*.6&&L.c<L.a*.05,L)}
 await p.click('#tlAll');await W(80);

 /* the level line itself: drag it, arrow keys, in and out points; and Undo brings a removed track back */
 {const ly=(g)=>p.evaluate(([i,g])=>{const r=document.querySelector(`#tlGrid .tlrow[data-id="${i}"]`).getBoundingClientRect(),h=r.height;return r.top+h-6-(g<=1?g*.7:.7+(g-1)*.3)*(h-12)},[mel,g]);B=await box(mel);const X=b=>B.x+b*px,dr=async(x,y,dx,dy)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/2,y+dy/2,{steps:4});await p.mouse.move(x+dx,y+dy,{steps:4});await p.mouse.up();await W(150)};
  const y1=await ly(1),y5=await ly(.5);await dr(X(3),y1,0,y5-y1);let q=JSON.parse(await line('Melody'));ok('drag the line down: the whole track softer',q?.length===1&&Math.abs(q[0][1]-.5)<.06&&!JSON.parse(await full('Melody')||'null'),[q,await full('Melody')]);
  await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');await W(80);const q2=JSON.parse(await line('Melody'));ok('arrow up: a dB louder each time',Math.abs(20*Math.log10(q2[0][1]/q[0][1])-2)<.6,[q,q2]);await shot('10-line');
  await p.click('#tlUndo');await p.click('#tlUndo');await p.click('#tlUndo');await W(80);ok('undone step by step',await line('Melody')==='null',await line('Melody'));
  await p.mouse.dblclick(X(4),y1);await W(520);await p.mouse.dblclick(X(8),y1);await W(520);ok('double-click: a point; the block stays',await line('Melody')==='[[4,1],[4,1],[8,1],[8,1]]'&&await p.$$eval(row(mel)+' .tllv circle',L=>L.length)===2,await line('Melody'));
  await dr(X(6),y1,0,y5-y1);await W(100);q=JSON.parse(await line('Melody'));ok('between the two points only that piece moves',q.length===4&&q[0][1]===1&&q[3][1]===1&&Math.abs(q[1][1]-.5)<.06&&q[1][1]===q[2][1],q);await shot('11-points');
  await dr(X(8),y1,2*px,0);q=JSON.parse(await line('Melody'));ok('a point can be moved along the song',q[2][0]===10&&q[3][0]===10&&q[3][1]===1,q);
  await p.keyboard.press('Delete');await W(80);ok('Delete takes the point away',JSON.parse(await line('Melody')).length===2,await line('Melody'));
  await p.click('#tlAll');await W(60);await cur(5);await p.click(`#tlHeads .tlhd[data-id="${mel}"] .tln`);await p.click('#tlPt');await W(60);ok('Level point: where the cursor stands',await line('Melody')==='[[5,1],[5,1]]',await line('Melody'));
  await cur(9);await p.click('#tlFo');await W(60);const was=await line('Melody'),n0=await p.$$eval('#tlHeads .tln',L=>L.length);await p.click(`#tlHeads [data-rm="${mel}"]`);await W(200);const n1=await p.$$eval('#tlHeads .tln',L=>L.length);
  ok('a track removed',n1===n0-1&&!await p.$eval('#tlUndo',e=>e.disabled));await p.click('#tlUndo');await W(250);
  ok('Undo brings it back as it was, and it is heard again',await p.$$eval('#tlHeads .tln',L=>L.length)===n0&&await line('Melody')===was&&!await p.evaluate(()=>__songLive().parts.find(q=>q.name==='Melody').hush),[n0,was]);await p.click('#tlAll');await W(60)}

 await p.mouse.dblclick(B.x+5*px,B.y+B.height-8);await W(300);ok('double-click a block away from the line: removed, as before',await full('Melody')==='[]',await full('Melody'));await p.click('#tlUndo');await W(80);
 /* moving in the song: click, drag the line, arrow keys; silent and playing (Dary, Dec 27) */
 const at=()=>p.evaluate(()=>__songTl.playing()?__songTl.pos():__songTl.cursor()),nr=(x,y,e=.03)=>Math.abs(x-y)<e,phx=async()=>{const q=await (await p.$('#tlPh')).boundingBox();return q.x+1},unsel=()=>p.evaluate(()=>document.activeElement?.blur());
 const move=async w=>{
  B=await box(mel);const x0=B.x,y=B.y+20,far=w?.9:.03;
  await p.mouse.click(x0+3*px,y);await W(250);const c1=await at();ok(w+'click on a block: the cursor comes there',c1>=2.98&&c1<3+far,c1);
  ok(w+'and the block is still chosen',await p.$eval('#timeline .tlpnl',e=>!e.hidden));await p.click('#timeline [data-pc]');
  const lanes0=await full('Melody');await p.mouse.click(x0+8*px,y+(w?0:0));await W(250);const c2=await at();ok(w+'click on an empty place: the cursor, and no new block',c2>=7.98&&c2<8+far&&await full('Melody')===lanes0,c2);
  await W(300);const l=await phx();await p.mouse.move(l,y);await p.mouse.down();await p.mouse.move(x0+11*px,y,{steps:6});const hand=await p.$eval('#tlPh i',e=>e.textContent);await p.mouse.move(x0+12*px,y,{steps:3});await p.mouse.up();await W(250);const c3=await at();
  ok(w+'drag the line, with the bar shown on it',c3>=11.98&&c3<12+far&&hand==='12',[c3,hand]);
  await p.mouse.click(x0+4*px,y);await p.click('#timeline [data-pc]');await W(100);
  const k=async(key,n=1)=>{for(let i=0;i<n;i++)await p.keyboard.press(key);await W(300);return at()};
  let r=await k('ArrowRight',2);ok(w+'right arrow: a bar forward each time',r>=5.98&&r<6+far,r);
  r=await k('ArrowLeft',2);ok(w+'left arrow: back',r>=(w?2.98:3.98)&&r<4+far,r);
  await p.evaluate(()=>__songTl.setCursor(4));r=await k('Shift+ArrowRight');ok(w+'Shift: a beat',r>=4.2&&r<4.3+far,r);
  await p.evaluate(()=>__songTl.setCursor(4));r=await k('Control+ArrowRight',2);ok(w+'Ctrl: winds fast',r>=11.98&&r<12+far,r);
  r=await k('Control+ArrowLeft',5);ok(w+'to the start and no further',r>=0&&r<far,r);
  ok(w+(w?'it goes on playing':'it stays silent'),await p.evaluate(()=>__songPlaying())===!!w)};
 await p.evaluate(i=>{__songTl.S().tl.lanes[i]=[{s:0,l:6},{s:10,l:6}];__songTl.S().tl.on=true;__songTl.save();__timeline.render()},mel);await unsel();await move('');
 await cur(0);await p.click('#tlPlay');await p.waitForFunction(()=>__songPlaying()&&!__songHeld(),null,{timeout:30000});await move('playing: ');await p.click('#tlPlay');await W(100);

 {const h0=(await box(mel)).height,d0=await p.$eval(row(mel)+' .tlwave path',e=>e.getAttribute('d').length);for(let i=0;i<6;i++)await p.click('#tlZi');await W(200);const h1=(await box(mel)).height,hd=await p.$eval(`#tlHeads .tlhd[data-id="${mel}"]`,e=>e.offsetHeight),rw=await p.$eval(row(mel),e=>e.offsetHeight);
  ok('zoom makes the tracks higher too, names and tracks alike',h1>h0*1.8&&hd===rw,[h0,h1,hd,rw]);await shot('8-zoom');for(let i=0;i<6;i++)await p.click('#tlZo');await W(100);ok('and back',Math.abs((await box(mel)).height-h0)<2&&d0>100)}

 /* another instrument, while it plays; and a part with the song's own sound (from a sound file) can have one too, and get its own back */
 const pk=i=>`#tlHeads select[data-snd="${i}"]`,prt=n=>p.evaluate(n=>{const q=__songLive().parts.find(q=>q.name===n);return {slot:q.slot,snd:q.snd,own:q.own,n:q.notes.length}},n);
 ok('one list with every kind of instrument',(await p.$$eval(pk(mel)+' optgroup',L=>L.map(g=>g.label))).filter(x=>/Guitars|Pianos|Organs|Strings|Woodwinds|Synths/.test(x)).length>=6);
 await cur(0);await p.click('#tlPlay');await p.waitForFunction(()=>__songPlaying()&&!__songHeld(),null,{timeout:30000});
 await p.selectOption(pk(mel),'gtr|Acoustic steel');await W(500);s=await prt('Melody');ok('a new instrument while it plays',s.slot==='gtr'&&s.snd==='Acoustic steel'&&s.n===64&&await p.evaluate(()=>__songPlaying())&&await p.$eval(pk(mel),e=>e.value)==='gtr|Acoustic steel',s);
 await p.click('#tlPlay');
 await p.evaluate(()=>{const f=JSON.parse(JSON.stringify(__songFile.get())),q=f.song.parts.find(q=>q.name==='Organ');q.slot='rebuilt';delete q.snd;q.timbre={v:1,wide:0,alike:1,att:.01,rel:.05,held:[1,1,1,1],keys:[{m:48,L:[.3,.2,.1],R:[.3,.2,.1]}]};window.__f0=f;__songFile.set(f)});await W(600);
 const org=await p.evaluate(()=>[...document.querySelectorAll('#tlHeads .tlhd[data-id]')].find(h=>h.querySelector('.tln').textContent==='Organ').dataset.id);
 ok('the song\'s own sound is in the list',await p.$eval(pk(org),e=>e.value)==='own|');
 const peak=()=>p.evaluate(async()=>{const t=__songTl.taps().find(t=>t.tid===__songLive().parts.find(q=>q.name==='Organ').tid),a=t.node.context.createAnalyser(),d=new Float32Array(2048);t.node.connect(a);let m=0;for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(d);for(const x of d)m=Math.max(m,Math.abs(x))}t.node.disconnect(a);return m});
 await cur(0);await p.click('#tlPlay');await p.waitForFunction(()=>__songPlaying()&&!__songHeld(),null,{timeout:30000});const o1=await peak();
 await p.selectOption(pk(org),'syn|polyd');await W(500);s=await prt('Organ');const o2=await peak();ok('and can be changed for a real one, which is heard',s.slot==='polyd'&&o1>.005&&o2>.005,[s,o1,o2]);
 await p.selectOption(pk(org),'own|');await W(400);s=await prt('Organ');const o3=await peak();ok('and back',s.slot==='rebuilt'&&o3>.005,[s,o3]);await p.click('#tlPlay');
 ok('Play stops the drawing at once',!await p.evaluate(()=>{__songTl.waves.want(0);__songTl.startAt(0);__songTl.waves.stop();const b=__songTl.waves.busy();__songTl.stop();return b}));

 /* saved in the song; your own beat is left alone */
 const f=await p.evaluate(()=>JSON.parse(JSON.stringify(__songFile.get())));
 ok('blocks are in the song file',f.song.tl.on&&Object.keys(f.song.tl.lanes).length>=1,f.song.tl);
 await p.selectOption('#tlSong','band');await W(200);
 s=await p.evaluate(()=>({v:__timeline.view(),n:document.querySelectorAll('#tlHeads .tlhd[data-id]').length,tl:JSON.stringify(__p16.state().tl||null)}));
 ok('back to your own beat, untouched',s.v==='band'&&s.n>1&&s.tl===band0,s);
 await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Space');await W(800);
 await p.click('#tlGrid .tlbar[data-bar="4"]');await W(500);const b1=await p.evaluate(()=>__p16.playing());await p.keyboard.press('ArrowRight');await W(600);ok('the band: click and arrows while it plays',b1&&await p.evaluate(()=>__p16.playing()));
 {const i=await p.evaluate(()=>[...document.querySelectorAll('#tlHeads .tlhd[data-id]')].map(h=>h.dataset.id).find(x=>x!=='drums')),h=()=>p.evaluate(i=>[!!document.querySelector(`#tlHeads .tlhd[data-id="${i}"]`),!!__p16.state().bon[i]].join(),i),a0=await h();await W(700);await p.click(`#tlHeads [data-rm="${i}"]`);await W(300);const a1=await h();await p.click('#tlUndo');await W(400);ok('the band: a removed track comes back with Undo',a0==='true,true'&&a1==='false,false'&&await h()===a0,[i,a0,a1,await h()])}
 {const i=await p.evaluate(()=>[...document.querySelectorAll('#tlHeads .tlhd[data-id]')].map(h=>h.dataset.id).find(x=>x!=='drums'));const on=await p.evaluate(()=>__p16.playing());if(on){await p.click('#tlPlay');await W(200)}await p.click(`#tlHeads .tlhd[data-id="${i}"] .tln`);await p.click('#tlHome');await p.selectOption('#tlFl','1');await p.click('#tlFo');await W(100);await p.click('#tlGrid .tlbar[data-bar="2"]');await p.click('#tlPlay');await W(1500);
  const g=await p.evaluate(i=>__p16tlfx()[i]?.g,i);await p.click('#tlPlay');ok('the band has the level line too, and it is heard',g!=null&&g<.02,[i,g]);await p.click('#tlUndo');await W(300);if(on){await p.click('#tlPlay');await W(300)}}
 ok('and Space plays the band',await p.evaluate(()=>__p16.playing()&&!__songPlaying()));await p.keyboard.press('Space');
 await p.evaluate(()=>__songFile.set(null));await W(200);ok('no song: your own beat',await p.$$eval('#tlSong option[value=now]',L=>L.length)===0);
 await p.evaluate(f=>__songFile.set(f),f);await W(300);
 s=await p.evaluate(()=>({v:__timeline.view(),l:Object.keys(__songLive().tl.lanes).length}));ok('opened again with its blocks',s.v==='song'&&s.l>=1,s);
 await p.click('#tlAll');await W(150);M=await midi();ok('Reset: as written',M.Melody.length===64&&M.Bass.length===64);
 await p.click('#tlLess');await p.click('#tlLess');
 ok('the song can be made shorter',Math.abs(await p.evaluate(()=>__songFile.len())-16)<.1,await p.evaluate(()=>__songFile.len()));
 await b.close();
 console.log(bad?`timeline-song-check: ${bad} failed, ${good} ok`:`timeline-song-check: ${good} ok`);
 process.exit(bad?1:0)}
main().catch(e=>{console.error('FAIL',e.message.slice(0,500));process.exit(1)});

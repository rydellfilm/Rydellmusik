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
 const p=await b.newPage({viewport:{width:1700,height:1000},deviceScaleFactor:process.env.SHOT?2:1});
 p.setDefaultTimeout(20000);
 p.on('pageerror',e=>{bad++;console.error('page error',e.message.slice(0,300))});
 const shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}/${n}.png`}):0,W=t=>p.waitForTimeout(t);
 /* the vocals' own way out is the delay of 35.7 ms: listen there */
 await p.addInitScript(()=>{const c=BaseAudioContext.prototype.createDelay;window.__dl=[];BaseAudioContext.prototype.createDelay=function(...a){const d=c.apply(this,a);window.__dl.push(d);return d}});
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
 await p.waitForFunction(()=>window.__songVox.has());await W(300);
 const T=await p.evaluate(()=>[...document.querySelectorAll('#tlHeads .tlhd[data-id]')].map(h=>[h.dataset.id,h.querySelector('.tln').textContent]));
 ok('the vocals have a track, drums and bass are at the bottom',T.length===5&&T[0][0]==='vox'&&T[4][1]==='Drums'&&T[3][1]==='Bass',T);
 const id=n=>T.find(x=>x[1]===n)[0],row=i=>`#tlGrid .tlrow[data-id="${i}"]`;
 const box=async(i,k=0)=>(await p.$$(row(i)+' .tlblk'))[k].boundingBox();
 const px=await p.evaluate(()=>parseFloat(document.querySelector('#tlGrid').style.width)/16);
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
 ok('a block has volume and fades',await p.$$eval('#timeline .tlpnl [data-p]',L=>L.map(e=>e.dataset.p).join())==='v,fi,fo');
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

 /* saved in the song; your own beat is left alone */
 const f=await p.evaluate(()=>JSON.parse(JSON.stringify(__songFile.get())));
 ok('blocks are in the song file',f.song.tl.on&&Object.keys(f.song.tl.lanes).length>=4,f.song.tl);
 await p.selectOption('#tlSong','band');await W(200);
 s=await p.evaluate(()=>({v:__timeline.view(),n:document.querySelectorAll('#tlHeads .tlhd[data-id]').length,tl:JSON.stringify(__p16.state().tl||null)}));
 ok('back to your own beat, untouched',s.v==='band'&&s.n>1&&s.tl===band0,s);
 await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.press('Space');await W(800);
 ok('and Space plays the band',await p.evaluate(()=>__p16.playing()&&!__songPlaying()));await p.keyboard.press('Space');
 await p.evaluate(()=>__songFile.set(null));await W(200);ok('no song: your own beat',await p.$$eval('#tlSong option[value=now]',L=>L.length)===0);
 await p.evaluate(f=>__songFile.set(f),f);await W(300);
 s=await p.evaluate(()=>({v:__timeline.view(),l:Object.keys(__songLive().tl.lanes).length}));ok('opened again with its blocks',s.v==='song'&&s.l>=4,s);
 await p.click('#tlAll');await W(150);M=await midi();ok('Reset: as written',M.Melody.length===64&&M.Bass.length===64);
 await p.click('#tlLess');await p.click('#tlLess');
 ok('the song can be made shorter',Math.abs(await p.evaluate(()=>__songFile.len())-16)<.1,await p.evaluate(()=>__songFile.len()));
 await b.close();
 console.log(bad?`timeline-song-check: ${bad} failed, ${good} ok`:`timeline-song-check: ${good} ok`);
 process.exit(bad?1:0)}
main().catch(e=>{console.error('FAIL',e.message.slice(0,500));process.exit(1)});

import './live.css';
import {named} from './names.js';
// Live (Dary, Dec 20: "en helt ny modul för live framträdande där jag kan använda komp, loopar, byta instrument, programmera och spela i realtid").
// A stage desk in the style of Ableton Live's session view:
//  - Clip grid: one column per instrument (Drums, each band member that is on, and looper tracks), one row per song part (a scene).
//    A cell is a clip: what that instrument plays in that part. Drums: the row's drum pattern. Band: the row's variation (verse, chorus...).
//    Looper: audio you recorded into that cell.
//  - Click a clip: it starts on the next bar (or 2 / 4 bars, "Start at"). Click a playing clip, or ■ under a column: that column stops on the next bar.
//  - ▶ on a row (scene): the whole band switches to that part together, and the row's chords take over.
//  - Looper: click an empty loop cell (or ● under the column) to record your guitar or keys in time with the band, from the next bar,
//    for the chosen length. ● on a playing loop adds a layer (one pass), ↶ takes the last layer away.
// Nothing changes in the rest of the app: while Live is on, main.js asks window.__live who plays (off), which drum pattern (loop),
// which band variation (bv) and which chords (chord). Live off = the app plays exactly as before.
// Saved with the song: S.live = {rows:[{name,loop,bv,prog,cells:{id:0|1}}], nloop, q, len, clips:{'row:Lk':{bars,bpm,sr,len,layers:[ids]}}}.
// Recorded audio is kept in IndexedDB 'pulse16-live' (store 'layers'), loaded only when Live is on.

export function initLive(api){
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const COL={drums:'#f0b429',bass:'#9b7bff',gtr:'#ff7a45',gtrb:'#ff9f6e',ep:'#35b8ad',harp:'#4da3ff',harpb:'#79bbff',vox:'#e76fb3'},XC=['#8bc34a','#c0ca33','#26c6da','#ab47bc','#ffa726','#78909c'],LC='#e5534b';
 const BV={1:'Original',2:'Verse',3:'Chorus',4:'Groove',5:'Breakdown'},BVL={1:'Original',2:'Sparse (verse)',3:'Driving (chorus)',4:'Syncopated (groove)',5:'Long notes (breakdown)'},BVS={1:'Original',2:'Sparse',3:'Driving',4:'Syncopated',5:'Long notes'};
 const DEF=[['Intro',2,['drums','bass','ep']],['Verse',2,null],['Chorus',3,null],['Bridge',1,null,'~bridge'],['Breakdown',5,['ep','vox','bass']],['Outro',2,['drums','ep']]];
 const LS=()=>{const S=api.S();let L=S.live;if(!L||!Array.isArray(L.rows)){L=S.live={rows:DEF.map(([name,bv,only,prog])=>({name,loop:null,bv,prog:prog||'',cells:only?{_only:1,...Object.fromEntries(only.map(i=>[i,1]))}:{}})),nloop:2,q:1,len:4,clips:{}}}
  if(!L.brv){L.brv=1;L.rows.forEach(r=>{if(r.name==='Bridge'&&+r.bv===4&&!r.prog&&!r.th){r.bv=1;r.prog='~bridge'}})} /* Dary Dec 20: the old Bridge (Groove: straight pushed 16ths over the same chords) sounded awful; it now plays the style's own groove over bridge chords that lead back */
  L.clips=L.clips||{};L.nloop=Math.max(1,Math.min(8,+L.nloop||2));L.q=+L.q||1;L.auto=+L.auto||0;L.len=L.len==null?4:+L.len;return L};

 /* ---------- engine state (not saved): who plays now, what is waiting for the next bar ---------- */
 const E={rollFrom:-9,rollTo:-9,tk:0,mute:{},solo:{},breakBar:-9,endBar:Infinity,fillBar:-9,on:false,cur:{},pend:{},scene:-1,sceneBar:0,pendScene:null,fresh:true,bar:-1,barT:0,at:{},startBar:{}};
 const cols=()=>{const L=LS(),o=[{id:'drums',n:'Drums',k:'d',on:api.drumsOn()}];let xi=0;
  api.band().forEach(b=>{if(b.on)o.push({id:b.id,n:b.n,k:'b',on:true,c:COL[b.id]||XC[xi++%XC.length]});else if(!COL[b.id])xi++});
  for(let i=1;i<=L.nloop;i++)o.push({id:'L'+i,n:'Loop '+i,k:'l',on:true,c:LC});o[0].c=COL.drums;return o};
 const ckey=(r,id)=>r+':'+id;
 /* Basic grooves (Dary Dec 20: "val av grund grooves med bas och trummor"): a drum groove from the genre library plus a bass line that locks with it. A row with a groove plays it instead of its Beat; tempo stays yours */
 const GROOVES=[['Blues',[['Shuffle + walking bass','Blues shuffle','walk'],['Chicago shuffle + boogie bass','Chicago shuffle','boogie'],['Texas shuffle + boogie bass','Texas shuffle','boogie'],['Slow blues + slow walk','Slow blues','slow'],['Minor blues + slow walk','Minor blues','slow'],['Boogie + boogie bass','Boogie','boogie']]],
  ['Rock and punk',[['Rock eighths + driving bass','Rock','rock'],['Rock shuffle + shuffle bass','Shuffle','blues'],['Pop beat + root and fifth','Pop','rootfifth'],['Punk + down-picked eighths','Punk','punk'],['Post-punk + octave bass','Post-punk','octave'],['Rock ballad + half notes','Pop','ballad']]],
  ['Funk, soul, disco',[['Funk + octave bass','Funk','octave'],['Disco + octave bass','Disco','octave'],['R&B + bass with the kick','R&B','kick']]],
  ['Hip hop and electronic',[['Boom bap + bass with the kick','Boom bap','kick'],['Lo-fi + bass with the kick','Lo-fi','kick'],['House + bass with the kick','House','kick'],['Breakbeat + bass with the kick','Breakbeat','kick']]],
  ['Reggae and world',[['Reggae one drop + reggae bass','Reggae','reggae'],['Bossa nova + root and fifth','Bossa nova','rootfifth'],['Afrobeats + bass with the kick','Afrobeats','kick']]]];
 const GR={};GROOVES.forEach(([,l])=>l.forEach(([n,d,b])=>GR[n]={d,b}));
 const grOpts=v=>GROOVES.map(([g,l])=>`<optgroup label="${g}">${l.filter(([n,d])=>api.preset(d)).map(([n])=>`<option value="${esc(n)}"${v===n?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
 const grOf=row=>row?.gr&&GR[row.gr]&&api.preset(GR[row.gr].d)?GR[row.gr]:null;
 /* Bridge chords: a contrast to the song's chords that ends on V and leads back in. Blues: IV7 I7 IV7 V7; minor: VI VII iv V7; major: IV vi IV V7 (two bars each) */
 function bridge(){const k=api.S().prog||'',my=/^My chords: /.test(k)?(api.S().myprogs||[]).find(p=>'My chords: '+p.n===k):null,st=String(api.S().style||'')+' '+String(api.S().genre||'');
  const blues=/blues|shuffle/i.test(k+' '+st),minor=my?!!my.minor:/Minor|minor|Soul i7|Andalusian|Dorian|Post-punk i/.test(k);
  const s=blues&&!minor?'5:7 5:7 0:7 0:7 5:7 5:7 7:7 7:7':minor?'8:maj 8:maj 10:maj 10:maj 5:min 5:min 7:7 7:7':'5:maj 5:maj 9:min 9:min 5:maj 5:maj 7:7 7:7';
  return s.split(' ').map(x=>{const[a,b]=x.split(':');return {r:+a,q:b}})}
 const chordsOf=row=>{const k=row?.prog;if(!k)return null;const p=k==='~bridge'?bridge():k==='~own'?row.own:api.chords(k);return p?.length?p:null}; /* ~own: written bar by bar in the row's editor */
 const filled=(r,c)=>{const L=LS(),row=L.rows[r];if(!row)return false;if(c.k==='l')return !!L.clips[ckey(r,c.id)];const v=row.cells?.[c.id];if(v!=null)return !!v;if(!row.cells?._only)return true;
  return c.id==='gtr'&&cols().filter(x=>x.k!=='l'&&x.on&&row.cells[x.id]).length<2}; /* a row made for keys and voices in a band without them (Blues: Breakdown was one bass note a bar, close to silence): the guitar joins */

 const thL=row=>String(row?.th||'').split('+').filter((t,i,a)=>'ABC'.includes(t)&&t&&a.indexOf(t)===i&&api.theme(t).ok);
 const thOf=row=>thL(row).join('+')||null; /* A, B, C themes (Chords): a row can play one or a mix (Dary: "breakdown a + c"), each with its chords, key and variation, one after the other */
 function thAt(row,i){const T=thL(row).map(t=>({t,p:api.chords(api.theme(t).name)||[]})).filter(x=>x.p.length),n=T.reduce((a,x)=>a+x.p.length,0);if(!n)return null;let j=((i%n)+n)%n;for(const x of T){if(j<x.p.length)return {t:x.t,c:x.p[j],k:j,n:x.p.length};j-=x.p.length}return null}
 const CF=()=>{try{return JSON.parse(localStorage.getItem('pulse16livecolfold')||'{}')}catch(e){return {}}}; /* folded column tops, remembered per column */
 const live=window.__live={
  get on(){return E.on},
  off(id,bar){const r=E.cur[id];if(!(r>=0||r===-2))return true;if(E.mute[id])return true;if(Object.keys(E.solo).length&&!E.solo[id])return true;if(bar!=null){const b=Math.floor(bar+1e-6);if(b===E.breakBar||b>=E.endBar)return true;if(id==='drums'&&b>=E.rollFrom&&b<E.rollTo)return true}return false}, /* -2: plays as set (Live switched on while the music played) */
  fill(bar){return bar===E.fillBar},
  groove(){const r=E.cur.drums;if(!(r>=0))return null;const g=grOf(LS().rows[r]);return g?api.preset(g.d):null},
  bassMode(){const r=E.cur.bass;if(!(r>=0))return null;return grOf(LS().rows[r])?.b||null},
  loop(id){let r=id?E.cur[id]:E.cur.drums;if(id&&!(r>=0))r=E.cur.drums;const h=EDR?LS().edit?.home??null:null;if(!(r>=0))return h;const w=LS().rows[r],v=(id&&id!=='drums'?w?.mel:null)??w?.loop;return v==null||v===''?h:+v}, /* h: while one row is edited, S.cur is that row's loop; the rows on "Now" go on with the loop you had */
  dr(){const r=E.cur.drums,row=r>=0?LS().rows[r]:null;return !row?null:grOf(row)?'g':row.dr||null},
  base(){const row=E.scene>=0?LS().rows[E.scene]:null;return row&&(thOf(row)||chordsOf(row))?E.sceneBar:0},
  cycle(){const row=E.scene>=0?LS().rows[E.scene]:null;return !row?0:thOf(row)?thL(row).reduce((a,t)=>a+(api.chords(api.theme(t).name)||[]).length,0):chordsOf(row)?.length||0},
  bv(id,bar){const r=id?E.cur[id]:E.scene;if(!(r>=0))return id?live.bv(null,bar):null;const row=LS().rows[r],v=row?.bv;if(v)return +v;const th=thOf(row);if(th){const a=bar!=null?thAt(row,bar-(id&&E.startBar[id]!=null?E.startBar[id]:E.sceneBar)):null,x=+api.theme(a?.t||thL(row)[0]).v;return x>=1&&x<=5?x:null}return null}, /* a theme row without its own band setting plays that theme's Variation */
  theme(bar){const r=E.scene;if(!(r>=0))return null;const row=LS().rows[r];if(!thOf(row))return null;return bar!=null?thAt(row,bar-E.sceneBar)?.t||null:thL(row)[0]},
  chord(bar){const r=E.scene;if(!(r>=0))return null;const row=LS().rows[r],th=thOf(row);if(th)return thAt(row,bar-E.sceneBar)?.c||null;const p=chordsOf(row);if(!p)return null;const i=bar-E.sceneBar;return p[((i%p.length)+p.length)%p.length]},
  bar(B,t){onBar(B,t)},stopped(){onStop()}};

 function commit(B,t){const L=LS();let any=false;
  for(const id in E.pend){const r=E.pend[id];any=true;const was=E.cur[id];E.cur[id]=r;E.at[id]=t;if(r>=0&&(was!==r||id[0]==='L'))E.startBar[id]=B;if(id[0]==='L')loopLaunch(id,r,B,t)}
  E.pend={};if(E.pendScene!=null){E.scene=E.pendScene;E.sceneBar=B;E.pendScene=null;any=true}
  if(any){api.refresh();dirty=true}}
 function onBar(B,t){E.bar=B;E.barT=t;const L=LS();
  if(E.fresh){E.fresh=false;if(!cols().some(c=>c.on&&E.cur[c.id]>=0&&filled(E.cur[c.id],c))&&!Object.values(E.pend).some(r=>r>=0)&&E.pendScene==null)sceneLaunch(E.scene>=0?E.scene:0,true); /* only clips that can be heard count: one left from an instrument that is gone made Play silent */
   E.sceneBar=B;for(const id in E.startBar)E.startBar[id]=B; /* the part starts over from its first bar and chord */
   for(const id in E.cur)if(id[0]==='L'&&E.cur[id]>=0&&E.pend[id]==null)E.pend[id]=E.cur[id];commit(B,t)} /* Play: the clips that played before start again from their beginning */
  else if((Object.keys(E.pend).length||E.pendScene!=null)&&B%Math.max(1,L.q)===0)commit(B,t);
  if(L.auto&&!REC&&E.scene>=0&&E.pendScene==null&&L.rows[E.scene]&&Object.values(E.cur).some(x=>x>=0)){const n=rowBars(L.rows[E.scene]),k=B-E.sceneBar,nx=E.scene+1; /* parts change by themselves, with a fill in the last bar; a loop being recorded, or a stopped grid, holds the part */
   if(k>=n){if(nx<L.rows.length||L.auto===2){sceneLaunch(nx%L.rows.length,true);commit(B,t)}else if(E.endBar===Infinity){E.wantEnd=true;E.toTop=true}}else if(k===n-1&&n>1)E.fillBar=B}
  {const now=cols().filter(c=>c.k!=='l'&&c.on);if(E.known)now.forEach(c=>{if(E.cur[c.id]==null&&!E.known.has(c.id)){E.cur[c.id]=E.scene>=0?(filled(E.scene,c)?E.scene:-1):-2;E.at[c.id]=t;E.startBar[c.id]=B;dirty=true}});E.known=new Set(now.map(c=>c.id))} /* an instrument that came in while the music plays (a new genre, a part switched on) joins the row that plays */
  if(E.wantBreak){E.wantBreak=false;E.breakBar=B;dirty=true}if(E.wantEnd){E.wantEnd=false;E.endBar=B;api.hit(t);const ms=Math.max(0,(t-actx().currentTime)*1000)+api.barDur()*1000;clearTimeout(E.endTm);E.endTm=setTimeout(()=>{E.endBar=Infinity;api.stop()},ms);dirty=true} /* end on the one: crash and kick on the downbeat, then the music stops after that bar */
  if(E.wantRoll){const n=E.wantRoll;E.wantRoll=0;E.rollFrom=B;E.rollTo=B+n;api.roll(t,n*api.barDur());dirty=true} /* drum roll: the snare rolls louder and louder for 1 bar (Shift: 2), crash on the next one */
  recBar(B,t);loopBar(B,t);loopGains(B,t)}
 function onStop(){if(E.toTop){E.toTop=false;E.cur={};E.scene=0} /* played to the end: Start begins from the first part */E.fresh=true;E.endBar=Infinity;E.breakBar=-9;clearTimeout(E.endTm);Object.keys(SRC).forEach(k=>srcStop(k,api.ctx()?.currentTime||0));if(REC&&REC.st!=='fin')recCancel('Recording stopped with the music.');dirty=true}

 /* ---------- launching ---------- */
 function turnOn(){if(E.on)return;api.init();E.on=true;if(api.playing())cols().forEach(c=>{if(c.k!=='l'&&E.cur[c.id]==null)E.cur[c.id]=-2});else E.fresh=true;preloadAll();api.refresh();dirty=true} /* while the music plays nothing stops: each column goes on as set until you launch something */
 function ensureOn(){turnOn();if(!api.playing()){E.fresh=true;api.start()}dirty=true}
 function cellLaunch(r,id){const c=cols().find(x=>x.id===id);if(!c)return;
  if(!filled(r,c)){if(c.k==='l'){recArm(id,r);return}say(`That box is empty: ${c.n} rests in ${LS().rows[r]?.name||'that row'}. Coloured boxes make sound; Edit grid fills in empty ones.`);colStop(id);return}
  if(E.on&&api.playing()&&E.cur[id]===r&&E.pend[id]==null){colStop(id);return} /* a playing clip: click again stops it */
  E.pend[id]=r;ensureOn()}
 function colStop(id){if(!E.on)return;E.pend[id]=-1;if(REC&&REC.id===id&&REC.st==='arm')recCancel('');dirty=true}
 function sceneLaunch(r,noStart){const L=LS();if(!L.rows[r])return;cols().forEach(c=>{if(REC&&REC.id===c.id&&REC.st!=='fin')return;E.pend[c.id]=filled(r,c)?r:-1});E.pendScene=r;if(!noStart)ensureOn();dirty=true}
 function stopAll(){if(!E.on)return;cols().forEach(c=>{E.pend[c.id]=-1});dirty=true}

 /* ---------- looper: playback ---------- */
 const SRC={},OUT={},BUF={};let busy=0;
 const actx=()=>api.ctx();
 function outFor(id){if(OUT[id])return OUT[id];const ac=actx();const g=ac.createGain();g.gain.value=1;let ok=false;try{const M=window.__mixer;if(M?.addStrip){M.addStrip({id:'live'+id,name:'Loop '+id.slice(1),node:g,group:'Live'});ok=true}}catch(e){}if(!ok)g.connect(api.out());OUT[id]=g;return g}
 const rate=cl=>api.bpm()/(cl.bpm||api.bpm());
 function srcStop(id,t){const s=SRC[id];if(!s)return;delete SRC[id];const ac=actx();t=Math.max(t,ac.currentTime);try{s.g.gain.setTargetAtTime(0,t,.004);s.n.stop(t+.05)}catch(e){}setTimeout(()=>{try{s.g.disconnect()}catch(e){}},Math.max(0,(t-ac.currentTime)*1000)+400)}
 function srcPlay(id,buf,cl,t,off){const ac=actx();const n=ac.createBufferSource(),g=ac.createGain();n.buffer=buf;n.playbackRate.value=rate(cl);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.004);n.connect(g);g.connect(outFor(id));
  off=Math.max(0,off||0);n.start(t,off);SRC[id]={n,g,t0:t-off/rate(cl),buf,key:null};return SRC[id]}
 const lvol=id=>{const v=LS().vol?.[id];return v==null?1:Math.pow(Math.max(0,+v)/100,1.5)}; /* loop track volume, 100 = as recorded */
 function loopGains(B,t){const L=LS(),bd=api.barDur();for(let i=1;i<=L.nloop;i++){const id='L'+i,g=OUT[id];if(!g)continue;const v=(live.off(id,B)&&E.cur[id]>=0?0:1)*lvol(id);if(g._v!==v){g._v=v;g.gain.setTargetAtTime(v,Math.max(t,actx().currentTime),.008)}}}
 function loopMuteNow(){const ac=actx();if(!ac)return;const L=LS();for(let i=1;i<=L.nloop;i++){const id='L'+i,g=OUT[id];if(!g)continue;const v=((E.mute[id]||Object.keys(E.solo).length&&!E.solo[id])?0:1)*lvol(id);if(g._v!==v){g._v=v;g.gain.setTargetAtTime(v,ac.currentTime,.008)}}}
 live.tempo=()=>{const L=LS();for(const id in SRC){const s=SRC[id],cl=L.clips[s.key];if(cl)try{s.n.playbackRate.setTargetAtTime(rate(cl),actx().currentTime,.01)}catch(e){}}};
 function loopLaunch(id,r,B,t){srcStop(id,t);E.ph=E.ph||{};if(r>=0)E.ph[id]=B}
 function loopBar(B,t){const L=LS();for(let i=1;i<=L.nloop;i++){const id='L'+i,r=E.cur[id];if(!(r>=0))continue;const k=ckey(r,id),cl=L.clips[k];if(!cl)continue;const b=BUF[k];if(!b){loadClip(k);continue}
  const ph=E.ph?.[id]??B,bars=Math.max(1,cl.bars);if((B-ph)%bars===0||!SRC[id]){if(SRC[id])srcStop(id,t);const off=((B-ph)%bars)*api.barDur()*rate(cl);if(off<b.duration-.05){const s=srcPlay(id,b,cl,t,off);s.key=k}}}}

 /* ---------- looper: recorded audio kept in IndexedDB ---------- */
 let DBP=null;const db=()=>DBP||(DBP=new Promise((res,rej)=>{const q=indexedDB.open('pulse16-live',1);q.onupgradeneeded=()=>q.result.createObjectStore('layers',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
 const dbDo=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{const tx=d.transaction('layers',mode),st=tx.objectStore('layers');const q=fn(st);tx.oncomplete=()=>res(q?.result);tx.onerror=()=>rej(tx.error)}));
 const putLayer=o=>dbDo('readwrite',st=>st.put(o)),getLayer=id=>dbDo('readonly',st=>st.get(id)),delLayer=id=>dbDo('readwrite',st=>st.delete(id)).catch(()=>{});
 const LAY={}; /* layer id -> {sr,ch:[Float32Array]} in memory once loaded */
 const loading={};
 function loadClip(k){if(loading[k]||BUF[k])return loading[k];const cl=LS().clips[k];if(!cl||!actx())return null;
  loading[k]=Promise.all(cl.layers.map(id=>LAY[id]?Promise.resolve(LAY[id]):getLayer(id).then(o=>{if(o)LAY[id]=o;return o}))).then(()=>{delete loading[k];mixClip(k)}).catch(e=>{delete loading[k];console.warn('live load',e)});return loading[k]}
 function mixClip(k){const cl=LS().clips[k];if(!cl){delete BUF[k];return null}const ac=actx(),n=cl.len,ls=cl.layers.map(id=>LAY[id]).filter(Boolean);if(!ls.length){delete BUF[k];return null}
  const b=ac.createBuffer(2,n,cl.sr||ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);ls.forEach(l=>{const s=l.ch[Math.min(c,l.ch.length-1)];const m=Math.min(n,s.length);for(let i=0;i<m;i++)d[i]+=s[i]})}BUF[k]=b;return b}
 function preloadAll(){const L=LS();Object.keys(L.clips).forEach(loadClip)}
 /* swap the playing loop for a new mix without a gap (after recording or a new layer) */
 function swapPlaying(k){const L=LS();for(const id in SRC){const s=SRC[id];if(s.key!==k)continue;const cl=L.clips[k],b=BUF[k];if(!cl||!b){srcStop(id,actx().currentTime);continue}
  const ac=actx(),t=ac.currentTime+.06,off=(t-s.t0)*rate(cl);srcStop(id,t);if(off>=0&&off<b.duration-.05){const n=srcPlay(id,b,cl,t,off);n.key=k}}}

 /* ---------- looper: recording ---------- */
 let STREAM=null,INS=null,CAP=null,ZERO=null,MON=null,CH=[],REC=null,WK=false;
 const PROC=`class C extends AudioWorkletProcessor{constructor(){super();this.on=true;this.n=0;this.b=[[],[]];this.f=-1;this.port.onmessage=e=>{if(e.data==='stop')this.on=false}}
 process(ins){const x=ins[0];if(x&&x.length){if(this.f<0)this.f=currentFrame;for(let c=0;c<2;c++)this.b[c].push((x[c]||x[0]).slice());this.n+=x[0].length;
  if(this.n>=2048){const ch=this.b.map(a=>{const o=new Float32Array(this.n);let p=0;a.forEach(s=>{o.set(s,p);p+=s.length});return o});this.port.postMessage({f:this.f,ch},ch.map(a=>a.buffer));this.b=[[],[]];this.n=0;this.f=-1}}return this.on}}
 registerProcessor('p16-live-cap',C)`;
 const inDev=()=>localStorage.getItem('pulse16liveinput')||'';
 async function openInput(){const ac=actx();if(STREAM&&STREAM.active&&INS)return true;
  const dev=inDev();STREAM=await navigator.mediaDevices.getUserMedia({audio:{deviceId:dev&&dev!=='default'?{exact:dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,latency:0}});
  INS=ac.createMediaStreamSource(STREAM);monitor();devices();return true}
 function closeInput(){capOff();try{INS?.disconnect()}catch(e){}INS=null;STREAM?.getTracks().forEach(t=>t.stop());STREAM=null}
 function monitor(){const on=$('lvMon')?.checked&&INS;if(on&&!MON){MON=actx().createGain();INS.connect(MON);MON.connect(api.out())}else if(!on&&MON){try{INS?.disconnect(MON)}catch(e){}try{MON.disconnect()}catch(e){}MON=null}}
 async function capOn(){const ac=actx();if(CAP)return;if(!WK){const u=URL.createObjectURL(new Blob([PROC],{type:'text/javascript'}));await ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);WK=true}
  CAP=new AudioWorkletNode(ac,'p16-live-cap',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit'});CH=[];CAP.port.onmessage=e=>{CH.push(e.data);if(REC)recPoll()};
  ZERO=ac.createGain();ZERO.gain.value=0;INS.connect(CAP);CAP.connect(ZERO);ZERO.connect(ac.destination)} /* the capture runs only while a loop is recorded (keeps the audio thread light) */
 function capOff(){if(!CAP)return;try{CAP.port.postMessage('stop')}catch(e){}try{INS?.disconnect(CAP)}catch(e){}try{CAP.disconnect()}catch(e){}try{ZERO.disconnect()}catch(e){}CAP=null;ZERO=null;CH=[]}
 const latency=()=>{const ac=actx(),tr=STREAM?.getAudioTracks?.()[0],il=+(tr?.getSettings?.().latency||0);return (ac.outputLatency||0)+(ac.baseLatency||0)+il+(+localStorage.getItem('pulse16livelat')||0)/1000}; /* what you play reaches the app this much after the beat you heard */
 function grab(t0,t1){const ac=actx(),sr=ac.sampleRate,f0=Math.round(t0*sr),n=Math.max(1,Math.round((t1-t0)*sr)),o=[new Float32Array(n),new Float32Array(n)];let last=f0;
  CH.forEach(c=>{const a=c.f,len=c.ch[0].length;const s=Math.max(f0,a),e=Math.min(f0+n,a+len);if(e>s){for(let k=0;k<2;k++)o[k].set(c.ch[k].subarray(s-a,e-a),s-f0);last=Math.max(last,e)}});return {ch:o,got:last-f0,n}}
 async function recArm(id,r,dub){const L=LS();if(REC&&REC.st!=='fin'){if(REC.id===id&&REC.st==='rec'&&!REC.bars){REC.stopAsk=true;dirty=true;return}say('A loop is already being recorded. Wait for it to finish.');return}
  api.init();const ac=actx();try{await ac.resume()}catch(e){}
  try{await openInput()}catch(e){say('The input could not be opened: '+(e.message||e)+'. Allow the microphone for this page, or pick another input below.');return}
  const k=ckey(r,id),cl=L.clips[k];if(dub&&!cl)dub=false;
  REC={id,r,k,dub,st:'arm',bars:dub?cl.bars:(+L.len||0),bpm:api.bpm(),cnt:!api.playing()};
  if(!dub){E.pend[id]=-1}
  try{await capOn()}catch(e){REC=null;say('Recording is not possible here: '+(e.message||e));return}
  ensureOn();say(dub?'Adding a layer from the next bar, one pass.':api.playing()?'Recording starts on the next bar.':'One bar to count in, then recording starts.');dirty=true}
 function recBar(B,t){const R=REC;if(!R)return;const L=LS();
  if(R.st==='arm'){if(E.fresh)return;if(R.dub){const ph=E.ph?.[R.id]??B,bars=Math.max(1,L.clips[R.k]?.bars||1);R.off=((B-ph)%bars+bars)%bars}
   if(R.cnt){R.cnt=false;return} /* one bar to count in when the music was stopped */R.st='rec';R.startBar=B;R.t0=t+latency();R.barT=t;dirty=true;return}
  if(R.st==='rec'){if(R.stopAsk&&!R.bars)R.bars=Math.max(1,B-R.startBar);if(R.bars&&B>=R.startBar+R.bars){R.st='fin';R.t1=R.t0+(B-R.startBar)*api.barDur();R.endBar=B;R.endT=t;
    if(!R.dub){const ac=actx(),g=grab(R.t0,R.t1),b=ac.createBuffer(2,g.n,ac.sampleRate);b.copyToChannel(g.ch[0],0);b.copyToChannel(g.ch[1],1); /* the first pass plays what is there already; the rest follows in a moment */
     L.clips[R.k]={bars:R.bars,bpm:R.bpm,sr:ac.sampleRate,len:g.n,layers:[]};BUF[R.k]=b;srcStop(R.id,t);E.cur[R.id]=R.r;E.at[R.id]=t;E.ph=E.ph||{};E.ph[R.id]=B;E.startBar[R.id]=B}
    dirty=true}}}
 function recPoll(){const R=REC;if(!R||R.st!=='fin')return;const ac=actx(),sr=ac.sampleRate;const lastF=CH.length?CH[CH.length-1].f+CH[CH.length-1].ch[0].length:0;if(lastF<Math.round(R.t1*sr))return;recDone()}
 async function recDone(){const R=REC;if(!R||R.done)return;R.done=true;const L=LS(),g=grab(R.t0,R.t1);capOff();
  const id='lv'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),sr=actx().sampleRate;let ch=g.ch;
  if(R.dub){const cl=L.clips[R.k];if(!cl){REC=null;dirty=true;return}const n=cl.len,o=[new Float32Array(n),new Float32Array(n)],sh=Math.round((R.off||0)*n/Math.max(1,cl.bars)),rt=rate(cl),m=Math.min(n,Math.floor(g.n*rt));
   for(let c=0;c<2;c++){const s=ch[c];for(let j=0;j<m;j++)o[c][(sh+j)%n]+=s[Math.min(g.n-1,Math.floor(j/rt))]}ch=o} /* the new layer lines up with the loop wherever you started it */
  const lay={id,sr,ch};LAY[id]=lay;try{await putLayer(lay)}catch(e){say('The take could not be stored on this PC: '+(e.message||e))}
  const cl=L.clips[R.k];if(cl){cl.layers.push(id);mixClip(R.k);swapPlaying(R.k)}
  REC=null;api.save();say(R.dub?'Layer added. ↶ takes it away again.':'Loop recorded. It plays on; click it to stop, ● to add a layer.');dirty=true;render()}
 function recCancel(msg){const R=REC;REC=null;capOff();if(R&&!R.dub&&R.st==='fin'){const L=LS();const cl=L.clips[R.k];if(cl&&!cl.layers.length){delete L.clips[R.k];delete BUF[R.k];srcStop(R.id,actx()?.currentTime||0)}}if(msg)say(msg);dirty=true;render()}
 async function undoLayer(id){const L=LS(),r=E.cur[id]>=0?E.cur[id]:lastRow(id);if(r==null)return;const k=ckey(r,id),cl=L.clips[k];if(!cl)return;const lid=cl.layers.pop();if(lid){delLayer(lid);delete LAY[lid]}
  if(!cl.layers.length){delete L.clips[k];delete BUF[k];if(E.cur[id]===r){srcStop(id,actx()?.currentTime||0);E.cur[id]=-1}}else{mixClip(k);swapPlaying(k)}api.save();render();say(cl.layers.length?'Last layer taken away.':'Loop removed.')}
 function clearClip(r,id){const L=LS(),k=ckey(r,id),cl=L.clips[k];if(!cl)return;cl.layers.forEach(l=>{delLayer(l);delete LAY[l]});delete L.clips[k];delete BUF[k];if(E.cur[id]===r){srcStop(id,actx()?.currentTime||0);E.cur[id]=-1}api.save();render()}
 const lastRow=id=>{const L=LS();for(let r=L.rows.length-1;r>=0;r--)if(L.clips[ckey(r,id)])return r;return null};

 /* ---------- UI ---------- */
 let dirty=true,EDIT=false;
 const KEYLIST=[['Space','Start or stop the music'],['1 … 9','Play that row'],['PgUp PgDn','Previous or next part (many foot pedals send these)'],['F','Fill'],['D','Drum roll (Shift: 2 bars)'],['B','Break: everyone rests for one bar'],['E','End on the one'],['T','Tap the tempo'],['− +','Slower or faster (Shift: 5 BPM)'],['← → ↑ ↓','Move the white frame in the grid'],['Enter','Start or stop the framed box (Shift: its whole row)'],['Backspace','Stop the framed column'],['M S','Mute or solo the framed column'],['[ ]','Previous or next favourite sound'],['C','Edit the framed part'],['L','Listen to one box alone'],['R U','Record a loop, or take its last layer away'],['0','Stop all clips; the music keeps time']];
 const sec=document.createElement('section');sec.className='mod live';sec.dataset.mod='live';sec.id='liveUi';
 sec.innerHTML=`<div class="dhead"><h2><span class="mh" style="cursor:default">Live</span></h2></div><div class="mb">
 <div class="lvtop"><div class="lvnow" id="lvNow" aria-live="polite"></div><button class="btn" type="button" id="lvPlay" data-act="play" title="Start or stop the music (Space does the same)">▶ Play</button><button class="btn" type="button" id="lvShow" title="A short guide: it points at one thing at a time and moves on when you have tried it">Show me</button></div>
 <div class="lvcoach" id="lvCoach" hidden></div>
 <p class="lvmsg" id="lvMsg" role="status"></p>
 <div class="lvbar lvctl">
  <span class="lvgrp"><button class="btn" type="button" data-act="prev" title="Previous row (part)">◀ Part <kbd class="lvkc" data-kf="prev"></kbd></button><button class="btn" type="button" data-act="next" title="Next row (part)">Part ▶ <kbd class="lvkc" data-kf="next"></kbd></button></span>
  <span class="lvgrp"><button class="btn" type="button" data-act="fill" title="The drummer plays a fill at the end of this bar">Fill now <kbd class="lvkc" data-kf="fill"></kbd></button><button class="btn" type="button" data-act="roll" title="Drum roll: the snare rolls louder and louder through the next bar and lands on a crash (Shift: 2 bars). Key D">Drum roll <kbd class="lvkc" data-kf="roll"></kbd></button><button class="btn" type="button" data-act="break" title="Everyone rests for the next bar, then comes back">Break <kbd class="lvkc" data-kf="break"></kbd></button><button class="btn" type="button" data-act="end" title="End the song: a crash on the next one, then the music stops">End on the one <kbd class="lvkc" data-kf="end"></kbd></button></span>
  <span class="lvgrp"><span class="lvlab">Tempo</span><button class="btn" type="button" data-act="tm" title="Slower (Shift: 5 BPM)">−</button><b class="lvbpm" id="lvBpm">96</b><button class="btn" type="button" data-act="tp" title="Faster (Shift: 5 BPM)">+</button><button class="btn" type="button" data-act="tap" title="Tap the beat 3-4 times to set the tempo">Tap <kbd class="lvkc" data-kf="tap"></kbd></button></span>
  <label class="lvl" title="By hand: you press the next part. By itself: each part plays its length (set in ✎ Edit), then the next row takes over, with a fill before the change. Good when both hands are on the guitar">Change part <select id="lvAuto"><option value="0">When I press</option><option value="1">By itself, stop at the end</option><option value="2">By itself, round and round</option></select></label>
  <span class="lvsp"></span>
  <button class="btn" type="button" id="lvListen" data-act="listen" aria-pressed="false" title="Listen: click a part to hear it alone; click Listen again for the full band (key L)">🎧 Listen</button>
  <button class="btn" type="button" id="lvMore" aria-expanded="false" aria-controls="lvSet" title="Key, groove, ready-made parts, pedals and MIDI">Settings ▾</button>
  <button class="btn" type="button" id="lvCompact" aria-pressed="false" title="Fold everything in for a better overview: only the grid with instrument names is left. Click again to unfold everything">▴ Fold all</button>
 </div>
 <div class="lvset" id="lvSet" hidden>
  <div><b>Whole song</b><label class="lvl">Key <select id="lvKey" title="Key (changes at once)"></select></label><label class="lvl" title="Basic groove for every row at once: drums and bass together. Each row can have its own in Edit grid">Groove <select id="lvGr"></select></label></div>
  <div><b>Fill the grid with parts</b><button class="btn" type="button" id="lvDemo" title="Load a ready-made demo set: 8 song parts with beat, band and chords, and favourite sounds, to try Live right away. Your own rows can be brought back">Demo set</button><button class="btn" type="button" id="lvMine" hidden title="Bring back the rows you had before the demo set">My rows back</button><button class="btn" type="button" id="lvThemes" title="One verse row per theme: Verse A, Verse B, Verse C (your themes under Chords), each with its own chords, key and variation">Rows from themes</button><button class="btn" type="button" id="lvFromSong" title="Make the rows from your Song parts (Song tab)">Rows from Song</button></div>
  <div><b>Grid</b><button class="btn" type="button" id="lvOn" aria-pressed="false" title="Live on: the grid below decides who plays. Off: the app plays as before">Live off</button><label class="lvl">Start at <select id="lvQ" title="When a clip or row you click starts"><option value="1">Next bar</option><option value="2">Next 2 bars</option><option value="4">Next 4 bars</option></select></label><button class="btn" type="button" id="lvStopAll" data-act="stopall" title="Every column stops on the next bar; the music keeps time">■ Stop all clips</button><button class="btn" type="button" id="lvEdit" aria-pressed="false" title="Edit grid: click a cell to give that instrument a part in that row, or to leave it out">Edit grid</button><span class="lvpos" id="lvPos" aria-live="off">—</span></div>
  <div><b>Foot pedals and MIDI</b><button class="btn" type="button" id="lvLearn" aria-pressed="false" title="Learn: click a button here, then press a key, a foot pedal or a MIDI pad/knob to control it">Learn keys &amp; MIDI</button><button class="btn" type="button" id="lvMidi" title="Use MIDI controllers and foot pedals (the browser asks once)">MIDI: off</button></div>
 </div>
 <p class="lvmap" id="lvMap"></p>
 <div class="lvgrid" id="lvGrid"></div>
 <div class="lvbar lvlp">
  <b class="lvt">Record yourself</b><span class="lvlph">Click <b>● Record</b> in a Loop column. One bar counts in, then it records and keeps playing.</span>
  <label class="lvl">Input <select id="lvIn" title="Your guitar, keyboard or microphone (the audio interface input)"></select></label>
  <label class="lvl">Length <select id="lvLen" title="How long a new loop is. Free: press ● again to end it on the next bar"><option value="1">1 bar</option><option value="2">2 bars</option><option value="4">4 bars</option><option value="8">8 bars</option><option value="0">Free</option></select></label>
  <label class="chk" title="Hear the input through the app. Leave off if your amp or audio interface already lets you hear yourself"><input type="checkbox" id="lvMon"> Hear input</label>
  <label class="lvl" title="If your loops come in late or early, move them here (milliseconds; minus = earlier)">Timing fix, ms <input type="number" id="lvLat" step="5" min="-200" max="200" style="width:72px"></label>
  <button class="btn" type="button" id="lvLoopMore" title="Another looper track">+ Loop track</button>
 </div>
 <details class="lvhelp" id="lvHelp"><summary>How Live works</summary><div class="lvhb">
  <p><b>Think of it as a stage desk.</b> Each <b>column</b> is one instrument (Drums, Bass, Guitar, Keys, Lead, and Loop tracks for your own playing). Each <b>row</b> is a part of the song (Intro, Verse, Chorus…). A coloured box (a <b>clip</b>) means “this instrument plays in this part”, and it says how: sparse, driving, syncopated or long notes. A box with “rests” means that instrument is quiet in that part.</p>
  <ol><li><b>Start a part:</b> press <b>▶ left of a row</b> (or the number key 1–9). The whole band switches to that part together, with its own beat and chords, on the next bar. Press the next row's ▶ when you want to move on: Intro → Verse → Chorus.</li>
  <li><b>Change one instrument only:</b> click a single box. Only that instrument switches to that row's way of playing, on the next bar. A box <b>blinks</b> while it waits for the bar and <b>lights up</b> when it plays. Click a playing box (or ■ under the column) to stop that instrument.</li>
  <li><b>Loop yourself:</b> click a box with a red dot in a Loop column. After one bar to count in, it records your guitar or keys for the chosen length, then keeps playing it. ● adds another layer, ↶ removes the last one.</li></ol>
  <p><b>Change a part:</b> press <b>✎ Edit</b> on its row. There you choose who plays, the drums, the chords and the melody of that part, and hear it at once.</p>
  <p><b>Settings:</b> <b>Live on</b> means the grid is in charge; <b>Live off</b> gives the app back to normal. <b>Edit grid</b> does the same for all rows at once. <b>Demo set</b> fills in a ready-made song to try: press 1, then 2, 3, 4… Everything can be played from the keyboard (All keys, below).</p></div></details>
 <details class="lvhelp" id="lvKeys"><summary>All keys</summary><div class="lvhb"><table class="lvkt"><tbody>${KEYLIST.map(([k,t])=>`<tr><th>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join(' ')}</th><td>${t}</td></tr>`).join('')}</tbody></table></div></details>
 </div>`;
 let MSGT=0;const say=t=>{const m=$('lvMsg');if(m)m.textContent=t||'';clearTimeout(MSGT);if(t)MSGT=setTimeout(()=>say(''),12000)}; /* right under the top line: it used to appear below the grid, out of sight */

 /* the key that starts a row, shown on its ▶: the one you taught with Learn, else the number key unless Learn gave that number another job */
 const keyName=c=>c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ').replace(/^Arrow/,'').replace(/^Page/,'Pg ');
 function rowKey(r){const own=Object.keys(MAP).filter(c=>MAP[c]==='scene:'+r),k=own.find(c=>c.startsWith('k:')),d='Digit'+(r+1);return k?keyName(k.slice(2)):r<9&&!MAP['k:'+d]?String(r+1):own[0]?ctlName(own[0]).replace(/^MIDI (program|note)/,'MIDI'):''}
 const kcap=r=>{const k=rowKey(r);return k?`<kbd class="lvkey${k.length>2?' long':''}">${esc(k)}</kbd>`:''};
 /* ---------- ✎ Edit: change one part without leaving Live (Dary Dec 23: "redigera de olika delarna i live från live") ----------
    row.mel: the loop that holds the row's own notes. row.dr: the drums, same codes as the song parts in Workflow (r:N real drummer, b:x variation, l = the row's own steps). row.own: chords bar by bar.
    Steps and notes belong to a drum loop, so a row gets a loop of its own the first time you draw or write in it. While you do, S.cur is that loop and
    S.live.edit remembers what was open before (home, song mode); Done, another tab or a new genre puts it back */
 let EDR=null;
 const rowLoop=row=>row.loop==null||row.loop===''?null:+row.loop,homeLoop=()=>LS().edit?.home??api.cur(),
  melLoop=row=>row.mel??rowLoop(row)??homeLoop(),ownMel=row=>!!api.S().roll?.[melLoop(row)]?.harp?.length;
 function drName(row){const D=row.dr;if(D==='l')return 'Own beat';if(D?.[0]==='r')return api.drums(row).real.find(x=>x.v===D)?.l||'Real drummer';if(D?.[0]==='b')return api.drums(row).beats.find(x=>x.v===D)?.l||'Variation';return 'Beat '+(rowLoop(row)!=null?'ABCDEFGH'[rowLoop(row)]:'')}
 function editEnd(){const L=LS(),e=L.edit;if(e){delete L.edit;window.__notes?.close();api.curSet(Math.min(7,Math.max(0,+e.home||0)));api.songMode(e.song);api.refresh();api.save()}}
 function editRow(row){if(row===EDR)row=null;editEnd();EDR=row;MORE=new Set();render();if(row)sec.querySelector('.lvedit')?.scrollIntoView({block:'nearest'})}
 const isOwn=(row,n=rowLoop(row))=>{const L=LS(),u=x=>x!==row&&(rowLoop(x)===n||x.mel===n);return n!=null&&n!==homeLoop()&&!L.rows.some(u)&&!(L.mine||[]).some(u)&&!(api.S().arr||[]).some(x=>x.loop===n)};
 /* a loop only this row uses, with the beat and the notes the row has now; -1 when all eight are in use */
 const FULL='All eight drum loops are in use. Free one first: Band and drums, pick a loop you do not need, Clear.';
 const freeLoop=()=>{const L=LS();return api.loopFree([...L.rows,...(L.mine||[])].flatMap(x=>[rowLoop(x),x.mel]).concat(L.edit?.home??[]))};
 function ownLoop(row){const n0=rowLoop(row),mine=isOwn(row)&&row.mel!==n0,g=grOf(row),b=row.dr?.[0]==='b';let n=n0;
  if(!mine||g||b){if(!mine)n=freeLoop();if(n<0){say(FULL);return -1}api.loopCopy(n0??homeLoop(),n,row.dr,g?api.preset(g.d).p:null);row.loop=n}
  row.gr='';row.dr='l';api.refresh();api.save();return n} /* the steps are clicked in the editor itself */
 function notesLoop(row){const L=LS();let n=row.mel;if(n==null||!isOwn(row,n)){n=freeLoop();if(n<0){say(FULL);return -1}api.loopCopy(melLoop(row),n);row.mel=n} /* the drums keep following the band: only the notes come from here */
  if(!L.edit)L.edit={home:api.cur(),song:api.songMode()};api.songMode([false,false]);api.curSet(n);api.refresh();api.save();return n}
 /* the part you change is the part you hear: launched if music plays, lined up if not */
 function cue(r){turnOn();if(api.playing()){if(E.scene!==r||E.pendScene!=null)sceneLaunch(r);return}E.pend={};E.pendScene=null;E.scene=r;E.sceneBar=0;cols().forEach(c=>{E.cur[c.id]=filled(r,c)?r:-1});api.refresh();dirty=true}
 /* rows in a new order: ord = the old numbers (-1-n = a copy of row n). What plays, waits or is recorded follows its row */
 function reorder(ord){const L=LS(),to={};ord.forEach((o,i)=>{if(o>=0)to[o]=i});const m=x=>x>=0?to[x]??-1:x,key=k=>{const [r,id]=k.split(':');return to[r]==null?k:to[r]+':'+id},ren=o=>{const n={};for(const k in o)n[key(k)]=o[k];return n};
  L.rows=ord.map(o=>{if(o>=0)return L.rows[o];const c=JSON.parse(JSON.stringify(L.rows[-1-o]));const b=(c.name||'Part').replace(/ \d+$/,'');let n=2;while(L.rows.some(x=>x.name===b+' '+n))n++;c.name=b+' '+n;return c});
  L.clips=ren(L.clips);const B0=ren(BUF);Object.keys(BUF).forEach(k=>delete BUF[k]);Object.assign(BUF,B0);for(const id in SRC)if(SRC[id].key)SRC[id].key=key(SRC[id].key);
  for(const id in E.cur)E.cur[id]=m(E.cur[id]);for(const id in E.pend)E.pend[id]=m(E.pend[id]);E.scene=m(E.scene);if(E.pendScene!=null)E.pendScene=m(E.pendScene);CUR.r=Math.max(0,m(CUR.r));preloadAll();api.refresh();api.save();render()}
 function setCell(row,id,on){const r=LS().rows.indexOf(row);row.cells=row.cells||{};if(row.cells._only)C0(row);row.cells[id]=on?1:0;if(E.on&&E.scene===r)E.pend[id]=on?r:-1} /* a part that plays follows on the next bar */
 const CHQ=[['maj',''],['min','m'],['7','7'],['maj7','maj7'],['min7','m7'],['sus4','sus4'],['dim','dim']];
 /* the row's own beat: the drums it uses, and any other from the list */
 let MORE=new Set();
 function stepGrid(row){const P=api.loopPat(rowLoop(row)),T=api.tracks(),bl=api.beats()*4,core=['kick','snare','ch','oh'],use=T.map((t,i)=>i).filter(i=>core.includes(T[i].id)||MORE.has(i)||P[i]?.some(v=>v));
  return `<div class="lvsteps">${use.map(i=>`<div class="lvsr"><span>${esc(T[i].n)}</span>${P[i].slice(0,bl).map((v,k)=>`<button type="button" class="lvs1 v${v}${k%8<4?'':' alt'}" data-st="${i}:${k}" data-ek="s${i}:${k}" aria-label="${esc(T[i].n)}, step ${k+1}" aria-pressed="${v>0}"></button>`).join('')}</div>`).join('')}<div class="lvsr"><span></span><select data-ek="more" aria-label="Add a drum"><option value="">+ Another drum…</option>${T.map((t,i)=>use.includes(i)?'':`<option value="${i}">${esc(t.n)}</option>`).join('')}</select><button type="button" class="btn" data-ed="clear">Clear the beat</button></div></div>`}
 function editor(r,row,C){const D=api.drums(row),on=c=>filled(r,c),dc=C[0],now=!on(dc)?'off':grOf(row)?'g:'+row.gr:row.dr==='l'||!row.dr&&rowLoop(row)!=null?'l:'+rowLoop(row):row.dr||'',o=(v,l)=>`<option value="${esc(v)}"${v===now?' selected':''}>${esc(l)}</option>`,og=(l,h)=>h?`<optgroup label="${l}">${h}</optgroup>`:'';
  const th=thOf(row),P=chordsOf(row),own=row.prog==='~own',po=api.progOpts().replace(/ selected(="")?/g,''),mel=ownMel(row),steps=on(dc)&&row.dr==='l'&&isOwn(row),lead=C.find(c=>c.id==='harp'),lo=lead&&on(lead);
  return `<div class="lvedit" role="group" aria-label="Edit ${esc(row.name)}"><div class="lvel lveh"><b>Edit ${esc(row.name)}</b><button type="button" class="lvgo" data-ed="play">▶ Play ${esc(row.name)}</button><label class="lvl2">Length <select data-ek="bars" aria-label="Length of ${esc(row.name)}">${[...new Set([1,2,4,8,12,16,24,32,rowBars(row)])].sort((a,b)=>a-b).map(n=>`<option value="${n}"${n===rowBars(row)?' selected':''}>${n} bar${n>1?'s':''}</option>`).join('')}</select></label><small>${LS().auto?'Then the next part takes over.':'Counts when parts change by themselves (Change part, above).'}</small><span class="lvsp"></span><button type="button" class="btn" data-ed="up" title="Move this part up" aria-label="Move up"${r?'':' disabled'}>▲</button><button type="button" class="btn" data-ed="down" title="Move this part down" aria-label="Move down"${r<LS().rows.length-1?'':' disabled'}>▼</button><button type="button" class="btn" data-ed="copy" title="The same part once more, right below">Copy this part</button><button type="button" class="btn" data-ed="done" title="Close (Esc)">Done</button></div>
  <div class="lvel"><span class="lvek">Who plays</span>${C.filter(c=>c.k!=='l').map(c=>`<button type="button" class="lvew${on(c)?' on':''}" style="--c:${c.c}" data-ew="${c.id}" data-ek="w${c.id}" aria-pressed="${on(c)}">${esc(c.n)}</button>`).join('')}<small>Click to let an instrument play or rest in this part.</small></div>
  <div class="lvel"><span class="lvek">Drums</span>${D.led?'<small>The drum machine plays.</small>':`<select data-ek="drums" data-r="${r}" aria-label="Drums in ${esc(row.name)}">${o('','As the band plays now')}${og('Real drummer',D.real.map(x=>o(x.v,x.l)).join(''))}${og('Variations of the beat',D.beats.map(x=>o(x.v,x.v==='b:std'?'The beat without the real drummer':x.l)).join(''))}${og('Your own beats',[...new Set([...D.loops,...(rowLoop(row)!=null?[rowLoop(row)]:[])])].sort().map(l=>o('l:'+l,'Beat in loop '+'ABCDEFGH'[l])).join(''))}${GROOVES.map(([g,l])=>og(g+' (drums and bass)',l.filter(x=>api.preset(x[1])).map(([n])=>o('g:'+n,n)).join(''))).join('')}${o('off','No drums')}</select>${steps?'<small>Click the steps below: only this part plays them. Click again for a loud hit, once more to take it away.</small>':'<button type="button" class="btn" data-ed="draw">Draw the beat…</button><small>Makes a copy that only this part plays.</small>'}`}${steps&&!D.led?stepGrid(row):''}</div>
  <div class="lvel"><span class="lvek">Playing</span><select data-ek="bv" data-r="${r}" aria-label="How the band plays in ${esc(row.name)}"><option value="">As set</option>${Object.entries(BVL).map(([k,v])=>`<option value="${k}"${+row.bv===+k?' selected':''}>${v}</option>`).join('')}</select></div>
  <div class="lvel"><span class="lvek">Chords</span><select data-ek="prog" data-r="${r}" class="lvpr" aria-label="Chords in ${esc(row.name)}"${th?' disabled':''}><option value="">As the song</option><option value="~bridge">Bridge: leads back (auto)</option><option value="~own">Own chords, bar by bar</option>${po}</select>${th?`<small>Theme ${esc(th)} gives the chords.</small><button type="button" class="btn" data-ed="noth">Choose other chords</button>`:own?`<span class="lvech">${row.own.map((c,i)=>`<span class="lvc1"><small>${i+1}</small><select data-ek="cr${i}" data-ch="${i}:r" aria-label="Bar ${i+1}, chord">${Array.from({length:12},(_,k)=>`<option value="${k}"${k===c.r%12?' selected':''}>${esc(api.chordLabel({r:k,q:'maj'}))}</option>`).join('')}</select><select data-ek="cq${i}" data-ch="${i}:q" aria-label="Bar ${i+1}, kind">${(CHQ.some(q=>q[0]===c.q)?CHQ:[...CHQ,[c.q,api.chordLabel(c).slice(api.chordLabel({r:c.r,q:'maj'}).length)]]).map(([q,l])=>`<option value="${q}"${q===c.q?' selected':''}>${l||'major'}</option>`).join('')}</select></span>`).join('')}<button type="button" class="btn" data-ed="ch-" title="One bar less" aria-label="One bar less"${row.own.length<2?' disabled':''}>−</button><button type="button" class="btn" data-ed="ch+" title="One bar more" aria-label="One bar more"${row.own.length>15?' disabled':''}>+</button></span>`:P?`<small>${P.map(c=>esc(api.chordLabel(c))).join(' · ')}</small><button type="button" class="btn" data-ed="chown">Change them…</button>`:`<button type="button" class="btn" data-ed="chown">Write own chords…</button>`}</div>
  <div class="lvel"><span class="lvek">Melody</span><button type="button" class="btn" data-ed="notes">${mel?'Change the notes…':'Write a melody…'}</button><small>${!lead||!lo?'The lead rests in this part. Writing a melody lets it in.':mel&&row.mel!=null?'This part has its own notes.':mel?'Plays the melody of the song. Your changes here stay in this part.':'The band makes up the melody.'}</small></div></div>`}
 sec.addEventListener('change',e=>{const t=e.target,k=t.dataset?.ek,row=EDR;if(!row||!t.closest('.lvedit'))return;const L=LS(),r=L.rows.indexOf(row);if(r<0)return;
  if(k==='more'){if(t.value!=='')MORE.add(+t.value);render();return}
  if(k==='drums'){const v=t.value;setCell(row,'drums',v!=='off');if(v!=='off'){row.gr=v.startsWith('g:')?v.slice(2):'';delete row.dr;if(v.startsWith('l:')){const n=+v.slice(2);row.loop=n;row.dr='l'}else if(!v){row.loop=null}else if(!v.startsWith('g:'))row.dr=v}if(L.edit)editEnd()}
  else if(k==='bars')row.bars=+t.value;
  else if(k==='bv')row.bv=t.value?+t.value:null;
  else if(k==='prog'){if(t.value==='~own')startOwn(row);row.prog=t.value}
  else if(t.dataset.ch){const [i,q]=t.dataset.ch.split(':');row.own[+i][q]=q==='r'?+t.value:t.value}else return;
  api.refresh();api.save();render()});
 function startOwn(row){if(!row.own?.length)row.own=(chordsOf(row)||api.chords(api.S().prog)||[{r:0,q:'maj'}]).slice(0,16).map(c=>({r:c.r,q:c.q}))}
 sec.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const L=LS();if(t.dataset.edrow!=null){e.stopImmediatePropagation();editRow(L.rows[+t.dataset.edrow]);return}
  const row=EDR,r=L.rows.indexOf(row);if(!row||!t.closest('.lvedit'))return;e.stopImmediatePropagation();const k=t.dataset.ed,w=t.dataset.ew,sx=t.dataset.st;
  if(sx){const [i,n]=sx.split(':').map(Number),P=api.loopPat(rowLoop(row));P[i][n]=(P[i][n]+1)%3;t.className=t.className.replace(/v\d/,'v'+P[i][n]);t.setAttribute('aria-pressed',P[i][n]>0);api.loopChanged();return}
  if(k==='clear'){api.loopPat(rowLoop(row)).forEach(x=>x.fill(0));api.loopChanged();render();return}
  if(w){setCell(row,w,!filled(r,cols().find(c=>c.id===w)))}
  else if(k==='up'||k==='down'||k==='copy'){if(REC){say('A loop is being recorded. Wait for it to finish.');return}const o=L.rows.map((_,i)=>i);if(k==='copy')o.splice(r+1,0,-1-r);else{const q=r+(k==='up'?-1:1);if(q<0||q>=o.length)return;[o[r],o[q]]=[o[q],o[r]]}reorder(o);sec.querySelector('.lvedit')?.scrollIntoView({block:'nearest'});return}
  else if(k==='play'){sceneLaunch(r);return}else if(k==='done'){editRow(null);return}
  else if(k==='draw'){if(ownLoop(row)<0)return;setCell(row,'drums',true);cue(r);if(!api.playing())ensureOn()}
  else if(k==='notes'){if(notesLoop(row)<0)return;const s=api.S();if(!(s.band&&s.bon.harp))L.rows.forEach(x=>{if(x!==row&&!x.cells?._only&&x.cells?.harp==null)x.cells={...x.cells,harp:0}}); /* the lead comes in for this part, not for the others */
   if(!s.band)$('bandOn')?.click();if(!api.S().bon.harp)document.querySelector('#players [data-bo="harp"]')?.click();setCell(row,'harp',true);cue(r);window.__notes?.open();say(`The notes you write belong to ${row.name} only.`)}
  else if(k==='noth'){row.th=null}
  else if(k==='chown'){row.own=(chordsOf(row)||api.chords(api.S().prog)||[{r:0,q:'maj'}]).slice(0,16).map(c=>({r:c.r,q:c.q}));row.prog='~own'}
  else if(k==='ch-')row.own.pop();else if(k==='ch+')row.own.push({...row.own[row.own.length-1]});
  api.refresh();api.save();render()},true);
 document.addEventListener('change',e=>{if(LS().edit&&e.target.matches?.('#preset,#style,#beatStyle'))editEnd()},true); /* a new genre writes its beat into the open loop: never into the row's own */
 setInterval(()=>{const L=LS();if(EDR&&!L.rows.includes(EDR)){EDR=null;render()}if(L.edit&&(!EDR||sec.offsetParent===null)){editEnd();if(sec.offsetParent!==null)render()}},400); /* another tab, a removed row, an opened song or a reload in the middle of it */
 function rowHead(r,row){const L=LS(),has=api.loops(),cur=api.cur(),pats=has.map((h,i)=>h||i===cur?`<option value="${i}"${+row.loop===i&&row.loop!==null&&row.loop!==''?' selected':''}>${'ABCDEFGH'[i]}</option>`:'').join('');
  const po=api.progOpts().replace(/ selected(="")?/g,'');
  return `<div class="lvrh"><button class="lvsc" type="button" data-scene="${r}" data-act="scene:${r}" title="Play this row: the whole band switches to ${esc(row.name)} together${rowKey(r)?` (key ${esc(rowKey(r))})`:""}">${kcap(r)}▶</button>
   <input class="lvnm" data-rk="name" data-r="${r}" value="${esc(row.name)}" aria-label="Row name" maxlength="24"${thOf(row)?` title="Theme ${thOf(row)}: ${esc(thL(row).map(t=>api.theme(t).name).join(' + '))}"`:''}>
   ${['A','B','C'].some(t=>t!=='A'&&api.theme(t).ok)?`<span class="lvthr" title="Which themes this row plays (Chords: A, B, C). Click letters to mix them, e.g. A + C; none = as set">${['A','B','C'].filter(t=>api.theme(t).ok).map(t=>`<button type="button" class="lvthq lvth${t}${thL(row).includes(t)?' on':''}" data-thr="${r}:${t}" aria-pressed="${thL(row).includes(t)}" title="Theme ${t}: ${esc(api.theme(t).name)}">${t}</button>`).join('')}</span>`:''}
   <button class="lved${EDR===row?' on':''}" type="button" data-edrow="${r}" aria-expanded="${EDR===row}" title="Change ${esc(row.name)}: drums, chords, melody and who plays (key C)">✎ Edit</button>
   <button class="lvx" type="button" data-delrow="${r}" title="Remove this row (click twice)" aria-label="Remove row">✕</button>
   ${LS().auto?`<span class="lvgrc lvlen">${rowBars(row)} bars</span>`:''}${grOf(row)?`<span class="lvgrc" title="Basic groove: drums and bass play ${esc(row.gr)}">${esc(row.gr)}</span>`:''}
   <div class="lvrs"><label title="Basic groove: drums and bass together (takes over this row's Beat)">Groove <select data-rk="gr" data-r="${r}"><option value="">Beat below</option>${grOpts(row.gr||'')}</select></label><label title="Drum pattern in this row">Beat <select data-rk="loop" data-r="${r}"><option value="">Now</option>${pats}</select></label>
   <label title="How the band plays in this row">Band <select data-rk="bv" data-r="${r}"><option value="">As set</option>${Object.entries(BVL).map(([k,v])=>`<option value="${k}"${+row.bv===+k?' selected':''}>${v}</option>`).join('')}</select></label>
   <label title="Play one of your themes (A, B, C under Chords): its chords, key and variation">Theme <select data-rk="th" data-r="${r}"><option value="">None</option>${["A","B","C","A+B","A+C","B+C","A+B+C"].filter(c=>c.split('+').every(t=>api.theme(t).ok)).map(c=>`<option value="${c}"${thOf(row)===c?' selected':''}>${c.length===1?c+': '+esc(api.theme(c).name):c}</option>`).join("")}</select></label>
   <label title="Chords in this row (a Theme decides them when one is chosen)">Chords <select data-rk="prog" data-r="${r}" class="lvpr"><option value="">As set</option><option value="~bridge">Bridge: leads back (auto)</option>${row.own?'<option value="~own">Own chords</option>':''}${po}</select></label></div></div>`}
 for(const e of ['p16mine','p16mysounds'])document.addEventListener(e,()=>setTimeout(render,150)); /* your own sound got a new name: the lists here follow */
 function render(){const g=$('lvGrid');if(!g)return;const L=LS(),C=cols();
  let h=`<div class="lvtable${localStorage.getItem('pulse16livehead')==='0'?' lvhfold':''}" style="--cols:${C.length};--rows:${L.rows.length+2}"><div class="lvcorner"><button type="button" class="lvfold" id="lvHeadFold" title="Fold the column tops in or out (mute, solo, sound)">${localStorage.getItem('pulse16livehead')==='0'?'▸ Show volume and sounds':'▾ Hide volume and sounds'}</button></div>`+C.map(c=>`<div class="lvch${CF()[c.id]?' lvcf':''}" style="--c:${c.c}"><div class="lvchn" data-cfold="${c.id}" title="${esc(c.n)}: click to fold this column's top in or out">${CF()[c.id]||localStorage.getItem('pulse16livehead')==='0'?'▸ ':'▾ '}${esc(c.n)}</div>${volBox(c)}<div class="lvms"><button type="button" class="lvm${E.mute[c.id]?' on':''}" data-act="mute:${c.id}" title="Mute ${esc(c.n)} (at once)" aria-pressed="${!!E.mute[c.id]}">M</button><button type="button" class="lvs${E.solo[c.id]?' on':''}" data-act="solo:${c.id}" title="Solo ${esc(c.n)}: only soloed columns play" aria-pressed="${!!E.solo[c.id]}">S</button></div>${c.k==='l'?'':sndBox(c)}</div>`).join('');
  L.rows.forEach((row,r)=>{h+=rowHead(r,row)+C.map(c=>`<button type="button" data-act="cell:${r}:${c.id}" class="lvc${filled(r,c)?' f':''}${c.k==='l'?' lp':''}" data-r="${r}" data-c="${c.id}" style="--c:${c.c}" aria-label="${esc(c.n)}, ${esc(row.name)}"><i></i><span>${c.k==='l'?(L.clips[ckey(r,c.id)]?L.clips[ckey(r,c.id)].bars+(L.clips[ckey(r,c.id)].bars>1?' bars':' bar'):'● Record'):!filled(r,c)?'rests':c.k==='d'?(grOf(row)?GR[row.gr].d:drName(row)):(row.bv?BVS[row.bv]:'Plays')+(c.id==='harp'&&ownMel(row)?' ♪':'')}</span></button>`).join('')+(EDR===row?editor(r,row,C):'')});
  h+=`<div class="lvrh lvft"><button class="btn" type="button" id="lvAddRow" title="A new row (song part) at the bottom">+ Add a part</button></div>`+C.map(c=>`<div class="lvf"><button type="button" class="lvst" data-stop="${c.id}" data-act="stop:${c.id}" title="Stop ${esc(c.n)} on the next bar" aria-label="Stop ${esc(c.n)}">■${c.k==='l'?'':' Stop'}</button>${c.k==='l'?`<button type="button" class="lvrec" data-rec="${c.id}" data-act="rec:${c.id}" title="Record: adds a layer to the playing loop (one pass), or a new loop in the row that plays" aria-label="Record ${esc(c.n)}">●</button><button type="button" class="lvun" data-undo="${c.id}" data-act="undo:${c.id}" title="Take the last layer away" aria-label="Undo last layer">↶</button>`:''}</div>`).join('')+'</div>';
  {const gs=$('lvGr');if(gs){const v=new Set(L.rows.map(r=>r.gr||'')),one=v.size===1?[...v][0]:'~mix';gs.innerHTML=`<option value="">Each row's Beat</option>${one==='~mix'?'<option value="~mix">Mixed (per row)</option>':''}${grOpts(one)}`;gs.value=one}}
  const af=document.activeElement?.dataset?.ek;g.innerHTML=h;$('lvAuto').value=String(L.auto);if(af)g.querySelector(`[data-ek="${CSS.escape(af)}"]`)?.focus({preventScroll:true});g.querySelectorAll('[data-ek="prog"]').forEach(s=>{s.value=LS().rows[+s.dataset.r]?.prog||''});syncCtl();curShow();g.querySelectorAll('select[data-rk="prog"]').forEach(s=>{s.value=L.rows[+s.dataset.r]?.prog||''});dirty=true;paint()}
 /* Always one line at the top: how to start, what plays, or why it is silent and one button that helps (Dary Dec 23: "hör inget när jag är i live") */
 /* one thing to try next, in the top line while the band plays */
 function tip(ar){const L=LS(),i=E.scene,n=L.rows.length>1?(Math.max(i,0)+(i>=0?1:0))%L.rows.length:-1;if(ar||n<0)return 'Click a box to let one instrument rest or play.';const k=rowKey(n);return `${k?`Press <kbd class="lvkc">${esc(k)}</kbd>`:'Press ▶'} for ${esc(L.rows[n].name)}. Click a box to let one instrument rest or play.`}
 const rowBars=row=>{if(+row.bars)return +row.bars;if(/^(intro|outro)/i.test(row.name||''))return 4;const n=thOf(row)?thL(row).reduce((a,t)=>a+(api.chords(api.theme(t).name)||[]).length,0):(chordsOf(row)||api.chords(api.S().prog)||[]).length;return n>=8&&n<=16?n:8}; /* a part is as long as its chords unless you choose */
 function autoNext(pos){const L=LS(),row=L.rows[E.scene];if(!L.auto||!row||pos==null||!E.on)return null;const n=Math.max(1,Math.ceil(rowBars(row)-(pos-E.sceneBar)-1e-6)),nx=L.rows[E.scene+1]||(L.auto===2?L.rows[0]:null);return `${nx?nx.name:'the end'} in ${n} ${n>1?'bars':'bar'}`}
 const startRow=()=>E.scene>=0&&LS().rows[E.scene]?E.scene:0;
 function status(pl){const L=LS(),C=cols(),first=L.rows[startRow()]?.name||'row 1',B=C.filter(c=>c.k!=='l'&&c.on),many=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0];
  const vol=()=>api.master()>0?null:{k:'why',t:'Silent: the main volume is at 0.',b:'Turn it up',do:'master'};
  if(!pl)return vol()||{k:'idle',t:'The music is stopped.',s:'Press the button, Space, or the ▶ left of any row. Then press another row’s ▶, or the key shown on it, to change part.',b:'▶ Start the band: '+first,do:'start'};
  if(!E.on)return vol()||{k:'idle',t:'The band plays as usual; the grid is not in charge yet.',s:'Press the button, or the ▶ left of any row, to play from the grid.',b:'▶ Play from the grid: '+first,do:'start'};
  if(vol())return vol();
  const P=C.filter(c=>c.on&&(E.cur[c.id]===-2||E.cur[c.id]>=0&&(c.k!=='l'||filled(E.cur[c.id],c))));
  if(!P.length){if(E.pendScene!=null||Object.values(E.pend).some(r=>r>=0))return {k:'idle',t:'Starts on the next bar…'};if(REC)return {k:'on'};
   if(!B.length)return {k:'why',t:'Silent: the drums and every instrument are switched off.',s:'Switch some on under Band and drums.',b:'Open Band and drums',do:'band'};
   return {k:'why',t:'Silent: every clip is stopped.',s:'The music keeps time, but nobody plays.',b:'▶ Play '+first,do:'start'}}
  const ls=Object.keys(E.solo),h1=P.filter(c=>!E.mute[c.id]&&(!ls.length||E.solo[c.id]));
  if(!h1.length)return {k:'why',t:ls.length?`Silent: solo (S) is on for ${many(ls.map(i=>C.find(c=>c.id===i)?.n||'a part that is off'))}, which does not play now.`:'Silent: everything that plays is muted (M).',b:ls.length?'Turn solo and mute off':'Turn mute off',do:'ms'};
  const so=api.soloed();if(so.length&&!h1.some(c=>c.k!=='l'&&api.soloHeard(c.id)))return {k:'why',t:`Silent: ${so.includes('one drum')?'one drum':many(so.map(i=>C.find(c=>c.id===i)?.n||'another part'))} is soloed in the mixer or on the band card.`,s:'Nothing else is heard while that is on.',b:'Turn solo off',do:'solo'};
  if(h1.every(c=>volOf(c.id)===0))return {k:'why',t:'Silent: the volume is at 0 for everything that plays.',b:'Set the volume to 100',do:'vol'};
  return {k:'on'}}
 function nowAct(k){if(k==='start'){say('');sceneLaunch(startRow())}
  else if(k==='master')api.setMaster(80);
  else if(k==='band')document.querySelector('[data-tab="studio"]')?.click();
  else if(k==='ms'){if(E.lis)listenOn(false);E.mute={};E.solo={};loopMuteNow();api.refresh();render()}
  else if(k==='solo')api.soloOff();
  else if(k==='vol')cols().forEach(c=>{if(volOf(c.id)!==0)return;if(c.k==='l'){const L=LS();L.vol={...L.vol,[c.id]:100};loopMuteNow();api.save();return}const el=volEl(c.id);if(el){el.value=100;el.dispatchEvent(new Event('input',{bubbles:true}))}render()});
  dirty=true;paint()}
 /* Show me: one step at a time, moves on by itself when you have done it (Dary likes a guide with Next and Show me) */
 let COACH=null;const sound=()=>Object.keys(E.cur).filter(id=>id[0]!=='L'&&E.cur[id]>=0).length;
 const STEPS=[['Start the band.','Press the green button, or the Space key.','#lvNow .lvgo',()=>E.on&&api.playing()&&sound()>0],
  ['Change part.','Press ▶ on another row, or the key shown on it. The band follows on the next bar.','.lvrh:not(.now):not(.lvft) .lvsc',c=>E.scene!==c.scene],
  ['Let one instrument rest.','Click a lit box. It goes quiet on the next bar. Click it again and it comes back.','.lvc.p:not(.lp)',c=>E.scene===c.scene&&sound()<c.n],
  ['Ask the drummer for a fill.','Press Fill now, or the F key. Drum roll and Break sit beside it.','[data-act="fill"]',c=>E.fillBar!==c.fill],
  ['Make a part your own.','Press ✎ Edit on a row: who plays, the drums, the chords and the melody. Press Next here when you have looked.','.lved',()=>false],
  ['Record yourself, if you have a guitar or microphone connected.','Click ● Record in a Loop column. After one bar it records you and keeps playing it. Or press Next.','.lvc.lp:not(.f)',()=>REC?.st==='fin'],
  ['Hands on the guitar?','Set Change part to By itself, and the parts follow each other. Or press Next.','#lvAuto',c=>LS().auto!==c.auto],
  ['End the song.','Press End on the one: a crash on the next bar, then it stops.','[data-act="end"]',()=>!api.playing()]];
 function coach(i){const b=$('lvCoach');sec.querySelectorAll('.lvtarget').forEach(x=>x.classList.remove('lvtarget'));$('lvShow').textContent=i<0?'Show me':'Close guide';
  if(i<0||i>=STEPS.length){const fin=i>0;COACH=null;$('lvShow').textContent='Show me';b.hidden=!fin;if(fin){b.innerHTML='<b>That is all of it.</b> <span>You can play a whole song now. Show me starts the guide again.</span>';setTimeout(()=>{if(!COACH)b.hidden=true},9000)}dirty=true;return}
  if(i===0&&api.playing()&&E.on&&sound()>0)i=1;const p=STEPS[i];COACH={i,scene:E.scene,n:sound(),fill:E.fillBar,auto:LS().auto};b.hidden=false;
  b.innerHTML=`<small>${i+1} of ${STEPS.length}</small> <span><b>${p[0]}</b> ${p[1]}</span><button type="button" class="btn" data-co="n">Next</button><button type="button" class="btn" data-co="x">Close</button>`;dirty=true}
 function coachTick(){if(!COACH)return;const p=STEPS[COACH.i];if(p[3](COACH)){coach(COACH.i+1);return}if(COACH.i===2&&sound()>COACH.n)COACH.n=sound();const el=[...sec.querySelectorAll(p[2])].find(x=>x.offsetParent);sec.querySelectorAll('.lvtarget').forEach(x=>x!==el&&x.classList.remove('lvtarget'));el?.classList.add('lvtarget')}
 /* the key for a button, printed on it: the one taught with Learn first */
 function caps(){sec.querySelectorAll('.lvkc[data-kf]').forEach(e=>{const a=e.dataset.kf,own=Object.keys(MAP).find(c=>c.startsWith('k:')&&MAP[c]===a),d=Object.keys(DEFK).find(c=>DEFK[c]===a&&!MAP['k:'+c]),t=own?keyName(own.slice(2)):d?({PageUp:'PgUp',PageDown:'PgDn'})[d]||keyName(d):'';if(e.textContent!==t)e.textContent=t;e.hidden=!t})}
 /* the state of each cell: playing, waiting for the bar, recording */
 let lastSig=0,WASPL=false;function paint(){if(api.playing()!==WASPL){WASPL=!WASPL;dirty=true}if(!dirty&&++lastSig%8&&!(REC||Object.keys(E.pend).length||E.on&&api.playing()))return;dirty=false;const g=$('lvGrid');if(!g)return;const ac=actx(),now=ac?.currentTime||0,L=LS(),pl=api.playing();
  $('lvOn').textContent=E.on?'Live on':'Live off';$('lvOn').setAttribute('aria-pressed',E.on);$('lvOn').classList.toggle('on',E.on);{const b=$('lvPlay'),k=pl?'1':'0';if(b.dataset.k!==k){b.dataset.k=k;b.innerHTML=(pl?'■ Stop':'▶ Play')+' <kbd class="lvkc">Space</kbd>';b.hidden=!pl}} /* stopped: the green Start button is the way in */
  const pos=api.pos();{const sg=EDR&&g.querySelector('.lvsteps');if(sg){const k=pl&&pos!=null&&live.loop()===rowLoop(EDR)?Math.floor((pos%1)*api.beats()*4):-1;if(sg._k!==k){sg._k=k;sg.querySelectorAll('.lvs1').forEach(b=>b.classList.toggle('now',+b.dataset.st.split(':')[1]===k))}}}const p=$('lvPos');if(p){if(E.on&&pos!=null&&E.scene>=0){const b=pos-E.sceneBar,beats=api.beats();const bi=Math.max(0,Math.floor(b));p.textContent=`${L.rows[E.scene]?.name||''} · bar ${bi+1}.${Math.floor((b-bi)*beats)+1}`}else p.textContent=E.on?(pl?'Live':'Live · stopped'):'Off: the app plays as usual'}
  g.querySelectorAll('.lvc').forEach(b=>{const r=+b.dataset.r,id=b.dataset.c,cur=E.cur[id]===r,heard=cur&&(E.at[id]||0)<=now+.02,pend=E.pend[id];
   const playing=E.on&&pl&&cur&&heard,q=E.on&&pend===r,qs=E.on&&pl&&cur&&pend!=null&&pend!==r;
   const rc=REC&&REC.id===id&&REC.r===r?REC.st:'';
   b.classList.toggle('p',playing);b.classList.toggle('q',!!q);b.classList.toggle('qs',!!qs);b.classList.toggle('rec',rc==='rec'||rc==='fin'&&REC.dub);b.classList.toggle('arm',rc==='arm');b.classList.toggle('lis',!!(E.lis?.cell&&E.lis.cell.r===r&&E.lis.cell.id===id));
   if(rc==='rec'&&pos!=null&&REC.bars){b.style.setProperty('--pr',Math.max(0,Math.min(1,(pos-REC.startBar)/REC.bars)).toFixed(2))}else if(playing&&id[0]==='L'){const cl=L.clips[ckey(r,id)];const ph=E.ph?.[id];if(cl&&ph!=null&&pos!=null)b.style.setProperty('--pr',((((pos-ph)%cl.bars)+cl.bars)%cl.bars/cl.bars).toFixed(2))}else b.style.removeProperty('--pr')});
  g.querySelectorAll('.lvsc').forEach(b=>{const r=+b.dataset.scene,now=E.on&&pl&&E.scene===r,nx=E.on&&E.pendScene===r;b.classList.toggle('p',now&&E.pendScene==null);b.classList.toggle('q',nx);const h=b.closest('.lvrh');h?.classList.toggle('now',now);h?.classList.toggle('next',nx)});
  {const nb=$('lvNow');if(nb){const w=status(pl),nx=E.pendScene!=null?L.rows[E.pendScene]?.name:'',ar=nx?null:autoNext(pos);let h;
    if(w.k==='on'){const nm=E.scene>=0?L.rows[E.scene]?.name||'':'As set',tn=thNow(pos);h=`<span class="lvnr">▶ Now playing: ${esc(nm)}</span>`+(tn?` <span class="lvth">${tn}</span>`:'')+(nx?`<span class="lvnx">→ next: ${esc(nx)}</span>`:ar?`<span class="lvnx">→ ${esc(ar)}</span>`:'')+(!COACH&&!nx?`<span class="lvtip">${tip(ar)}</span>`:'')}
    else h=(w.b?`<button type="button" class="lvgo" data-now="${w.do}">${esc(w.b)}</button>`:'')+`<span class="lvwhy"><b>${esc(w.t)}</b>${w.s?' '+esc(w.s):''}</span>`;
    if(nb.dataset.h!==h){nb.dataset.h=h;nb.innerHTML=h}nb.classList.toggle('idle',w.k==='idle');nb.classList.toggle('mutedwhy',w.k==='why')}}}
 let THS='';setInterval(()=>{if(sec.offsetParent!==null){const ts=['A','B','C'].map(t=>api.theme(t).ok?api.theme(t).name:'').join('|');if(ts!==THS){THS=ts;render()}paint();coachTick();if(++E.tk%5===0)syncCtl()}if(REC?.st==='fin'&&!REC.done)recPoll()},90);

 sec.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!sec.contains(t))return;const L=LS(),ds=t.dataset;if(ds.now){nowAct(ds.now);return}
  if(t.id==='lvOn'){if(E.on){E.on=false;Object.keys(SRC).forEach(k=>srcStop(k,actx()?.currentTime||0));if(REC)recCancel('');E.cur={};E.pend={};E.scene=-1;E.pendScene=null;api.refresh()}else turnOn();dirty=true;paint();return}
  if(t.id==='lvPlay'){if(api.playing())api.stop();else{api.init();if(E.on)E.fresh=true;api.start()}dirty=true;return}
  if(t.id==='lvStopAll'){stopAll();return}
  if(t.id==='lvEdit'){EDIT=!EDIT;t.setAttribute('aria-pressed',EDIT);t.classList.toggle('on',EDIT);sec.classList.toggle('lvediting',EDIT);return}
  if(t.id==='lvAddRow'){L.rows.push({name:'Part '+(L.rows.length+1),loop:null,bv:null,prog:'',cells:{}});api.save();render();return}
  if(t.id==='lvFromSong'){const A=api.S().arr;if(!A?.length){say('There are no Song parts yet (Song tab). The rows stay as they are.');return}
   const old=L.rows;L.rows=A.map(x=>({name:x.name,loop:x.loop??null,bv:x.bv?+x.bv:null,prog:x.prog||'',cells:{}}));
   if(Object.keys(L.clips).length){/* loops stay in their row numbers */}api.save();render();say(`${A.length} rows made from your Song parts.`+(old.length>L.rows.length&&Object.keys(L.clips).some(k=>+k.split(':')[0]>=L.rows.length)?' Some loops are in rows that no longer exist; add rows to get them back.':''));return}
  if(ds.thr){const [r,tl]=ds.thr.split(':'),row=L.rows[+r];if(!row)return;const has=thL(row),nx=has.includes(tl)?has.filter(x=>x!==tl):[...has,tl];row.th=['A','B','C'].filter(x=>nx.includes(x)).join('+');api.refresh();api.save();render();say(row.th?`${row.name} plays ${row.th.split('+').join(' + ')}${row.th.length>1?', one after the other':''}.`:`${row.name} plays as set.`);return}
  if(t.id==='lvMore'){const o=$('lvSet').hidden;$('lvSet').hidden=!o;t.setAttribute('aria-expanded',o);localStorage.setItem('pulse16livemore',o?'1':'0');return}
  if(t.id==='lvShow'){coach(COACH?-1:0);return}
  if(ds.co){coach(ds.co==='x'?-1:COACH.i+1);return}
  if(t.id==='lvCompact'){compact(!sec.classList.contains('lvcompact'));return}
  if(t.id==='lvHeadFold'){localStorage.setItem('pulse16livehead',localStorage.getItem('pulse16livehead')==='0'?'1':'0');render();return}
  if(t.id==='lvListen'){listenOn(!E.lis);return}
  if(t.id==='lvDemo'){demo();return}
  if(t.id==='lvThemes'){const T=['A','B','C'].filter(x=>api.theme(x).ok);if(T.length<2){say('Make a B or C theme first: Chords, Themes, then pick a form with B or C. Verse A uses your Chords now.')}
   if(!L.mine)L.mine=JSON.parse(JSON.stringify(L.rows));const at=Math.max(0,L.rows.findIndex(x=>/^verse/i.test(x.name||'')));const keep=L.rows.filter(x=>!/^verse( [abc])?$/i.test(x.name||''));
   const add=T.map(x=>({name:'Verse '+x,th:x,bv:null,prog:'',loop:null,cells:{}}));keep.splice(Math.min(at,keep.length),0,...add);L.rows=keep;
   Object.keys(L.clips).forEach(k=>{if(+k.split(':')[0]>=L.rows.length)say('Some loops sit in rows that moved; check your loop cells.')});
   api.save();render();$('lvMine').hidden=false;if(T.length>=2)say(T.map(x=>`Verse ${x}: ${api.theme(x).name}`).join(' · ')+'. Each row plays its theme in its own key; press its ▶ (or its number) to switch.');return}
  if(t.id==='lvMine'){if(L.mine){L.rows=L.mine;delete L.mine;api.save();render();say('Your own rows are back.')}t.hidden=true;return}
  if(t.id==='lvLoopMore'){if(L.nloop>=8)return;L.nloop++;api.save();render();return}
  if(ds.scene!=null){sceneLaunch(+ds.scene);return}
  if(ds.delrow!=null){const r=+ds.delrow;if(t.dataset.arm!=='1'){t.dataset.arm='1';t.classList.add('arm');t.title='Click again to remove';setTimeout(()=>{t.dataset.arm='';t.classList.remove('arm')},2500);return}
   if(L.rows.length<=1)return;Object.keys(L.clips).forEach(k=>{const [rr,id]=k.split(':');if(+rr===r)clearClip(r,id)});const nc={};Object.entries(L.clips).forEach(([k,v])=>{const [rr,id]=k.split(':');nc[(+rr>r?+rr-1:+rr)+':'+id]=v});
   Object.keys(BUF).forEach(k=>delete BUF[k]);L.clips=nc;L.rows.splice(r,1);for(const id in E.cur){if(E.cur[id]===r)E.cur[id]=-1;else if(E.cur[id]>r)E.cur[id]--}if(E.scene===r)E.scene=-1;else if(E.scene>r)E.scene--;E.pend={};preloadAll();api.save();render();return}
  if(ds.stop){colStop(ds.stop);return}
  if(ds.rec){const id=ds.rec,r=E.cur[id];if(r>=0&&L.clips[ckey(r,id)]){recArm(id,r,true);return}
   const row=E.scene>=0?E.scene:0;let rr=row;if(L.clips[ckey(rr,id)]){rr=L.rows.findIndex((_,i)=>!L.clips[ckey(i,id)]);if(rr<0){say('Every row already has a loop on this track. Clear one first (Edit grid, then click it).');return}}recArm(id,rr);return}
  if(ds.undo){undoLayer(ds.undo);return}
  if(t.classList.contains('lvc')){{const i=cols().findIndex(x=>x.id===ds.c);if(i>=0){CUR.r=+ds.r;CUR.c=i;curShow()}}const r=+ds.r,id=ds.c,c=cols().find(x=>x.id===id);if(!c)return;
   if(EDIT){if(c.k==='l'){if(!L.clips[ckey(r,id)])return;if(t.dataset.arm!=='1'){t.dataset.arm='1';say('Click the loop again to delete it.');setTimeout(()=>{t.dataset.arm=''},2500);return}clearClip(r,id);say('Loop deleted.');return}
    const row=L.rows[r];row.cells=row.cells||{};const was=filled(r,c);if(row.cells._only){C0(row)}row.cells[id]=was?0:1;api.save();render();return}
   if(E.lis){listenCell(r,id);return}
   cellLaunch(r,id)}});
 const C0=row=>{const only=row.cells,r=LS().rows.indexOf(row),was=cols().filter(c=>c.k!=='l'&&only[c.id]==null).map(c=>[c.id,filled(r,c)?1:0]);delete only._only;was.forEach(([id,v])=>only[id]=v)}; /* a row made for a few instruments: the rest are written out as empty before you edit it */
 sec.addEventListener('change',e=>{const t=e.target,L=LS();if(t.id==='lvGr'){if(t.value==='~mix')return;L.rows.forEach(r=>r.gr=t.value);api.refresh();api.save();render();say(t.value?`Every row plays ${t.value} (drums and bass). Change single rows in Edit grid.`:'Every row plays its own Beat again.');return}
  if(t.dataset.rk){const r=+t.dataset.r,row=L.rows[r];if(!row)return;const k=t.dataset.rk;if(k==='loop')delete row.dr;row[k]=k==='gr'?(t.value||''):k==='th'?(t.value||null):k==='name'?t.value:k==='bv'?(t.value?+t.value:null):k==='loop'?(t.value===''?null:+t.value):t.value;api.refresh();api.save();if(k!=='name')render();return} /* heard at once while playing (Dary: every change in real time) */
  if(t.id==='lvAuto'){L.auto=+t.value;api.save();render();say(L.auto?'Each part plays its length, then the next row takes over. Set the length in ✎ Edit.':'');return}if(t.id==='lvQ'){L.q=+t.value;api.save();return}if(t.id==='lvLen'){L.len=+t.value;api.save();return}
  if(t.id==='lvIn'){localStorage.setItem('pulse16liveinput',t.value);if(STREAM){const was=!!REC;if(!was){closeInput();openInput().catch(err=>say('The input could not be opened: '+err.message))}}return}
  if(t.id==='lvMon'){localStorage.setItem('pulse16livemon',t.checked?'1':'');monitor();return}
  if(t.id==='lvLat'){localStorage.setItem('pulse16livelat',String(+t.value||0));return}});
 sec.addEventListener('click',e=>{const d=e.target.closest('[data-cfold]');if(!d)return;const f=CF(),id=d.dataset.cfold;if(f[id])delete f[id];else f[id]=1;localStorage.setItem('pulse16livecolfold',JSON.stringify(f));render()});
 sec.addEventListener('keydown',e=>{if(e.target.classList?.contains('lvnm')&&e.key==='Enter')e.target.blur()});
 async function devices(){const s=$('lvIn');if(!s)return;let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId!=='communications')}catch(e){}
  const v=inDev();s.innerHTML='<option value="">Default input</option>'+ds.filter(d=>d.deviceId!=='default').map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Input '+(i+1))}</option>`).join('');if([...s.options].some(o=>o.value===v))s.value=v}


 /* ---------- quick instrument switching: up to 8 favourite sounds per column ---------- */
 const picker=id=>id==='drums'?$('kit'):document.querySelector(`#players select[data-snd="${id}"]`);
 const favs=id=>{const L=LS();L.fav=L.fav||{};if(!L.fav[id]){const P=picker(id);L.fav[id]=P?.value?[P.value]:[]}return L.fav[id]}; /* starts with the sound you use now */
 function sndBox(c){const P=picker(c.id);if(!P)return '';const cur=P.value,F=favs(c.id).filter(v=>[...P.options].some(o=>o.value===v));
  const lab=v=>[...P.options].find(o=>o.value===v)?.textContent||v;const star=F.includes(cur);
  return `<div class="lvsnd"><button type="button" class="lvsb" data-act="snd:${c.id}:-" title="Previous favourite sound" aria-label="Previous favourite">‹</button><select data-lvsnd="${c.id}" title="Sound: your favourites first, then all sounds" aria-label="Sound for ${esc(c.n)}">`+
   (F.length?`<optgroup label="Favourites">${F.map((v,i)=>`<option value="${esc(v)}">${i+1}. ${esc(lab(v))}</option>`).join('')}</optgroup>`:'')+
   `<optgroup label="All sounds">${[...P.options].map(o=>`<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</optgroup></select><button type="button" class="lvsb" data-act="snd:${c.id}:+" title="Next favourite sound" aria-label="Next favourite">›</button><button type="button" class="lvstar${star?' on':''}" data-fav="${c.id}" title="${star?'Remove this sound from':'Add this sound to'} the favourites (8 per instrument)" aria-pressed="${star}">★</button></div>`}
 function setSound(id,v){const P=picker(id);if(!P||![...P.options].some(o=>o.value===v))return;if(P.value!==v){P.value=v;P.dispatchEvent(new Event('change',{bubbles:true}))}
  const F=favs(id);if(!F.includes(v)&&F.length<8){F.push(v);api.save()}setTimeout(render,0)} /* through the band card's own picker: the sound loads and changes at once, as there */
 function stepSound(id,d){const P=picker(id);if(!P)return;const F=favs(id).filter(v=>[...P.options].some(o=>o.value===v));if(!F.length)return;const i=F.indexOf(P.value);setSound(id,F[((i<0?(d>0?-1:0):i)+d+F.length)%F.length])}

 /* ---------- live controls ---------- */
 const TAP=[];function tap(){const n=performance.now();if(TAP.length&&n-TAP[TAP.length-1]>2000)TAP.length=0;TAP.push(n);if(TAP.length>5)TAP.shift();if(TAP.length>=3){const d=(TAP[TAP.length-1]-TAP[0])/(TAP.length-1);setBpm(Math.round(60000/d))}}
 function setBpm(v){api.setBpm(Math.max(60,Math.min(220,Math.round(v))));live.tempo();const b=$('lvBpm');if(b)b.textContent=api.bpm()}
 function nextScene(d){const L=LS(),n=L.rows.length;const base=E.pendScene!=null?E.pendScene:E.scene;sceneLaunch(base<0?(d>0?0:n-1):((base+d)%n+n)%n)}
 function doAct(a,ev){const [k,x,y]=a.split(':');const sh=ev?.shiftKey;
  if(k==='scene'){sceneLaunch(+x);return}if(k==='cell'){if(E.lis)listenCell(+x,y);else cellLaunch(+x,y);return}if(k==='stop'){colStop(x);return}
  if(k==='rec'){sec.querySelector(`[data-rec="${x}"]`)?.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
  if(k==='undo'){undoLayer(x);return}
  if(k==='mute'||k==='solo'){const M=k==='mute'?E.mute:E.solo;if(M[x])delete M[x];else M[x]=1;turnOn();loopMuteNow();api.refresh();render();return}
  if(k==='snd'){stepSound(x,y==='-'?-1:1);return}
  if(k==='tm'||k==='tp'){setBpm(api.bpm()+(k==='tp'?1:-1)*(sh?5:1));return}if(k==='tap'){tap();return}
  if(k==='next'){nextScene(1);return}if(k==='prev'){nextScene(-1);return}
  if(k==='fill'){if(!api.playing()){say('Start the music first, then Fill now.');return}turnOn();E.fillBar=E.bar;return}
  if(k==='roll'){if(!api.playing()){say('Start the music first (Space or a row), then Drum roll.');return}turnOn();E.wantRoll=sh?2:1;say('Drum roll from the next bar.');return}
  if(k==='listen'){listenOn(!E.lis);return}
  if(k==='break'){if(!api.playing()){say('Start the music first, then Break.');return}turnOn();E.wantBreak=true;return}
  if(k==='end'){if(!api.playing())return;turnOn();E.wantEnd=true;say('The song ends on the next one.');return}
  if(k==='cur'){curAct(x,ev);return}
  if(k==='stopall'){stopAll();return}if(k==='play'){$('lvPlay').click();return}}

 /* ---------- Learn: keys, foot pedals (they type keys) and MIDI ---------- */
 let LEARN=null,MAP={};try{MAP=JSON.parse(localStorage.getItem('pulse16livemap')||'{}')}catch(e){MAP={}}
 const DEFK={Digit1:'scene:0',Digit2:'scene:1',Digit3:'scene:2',Digit4:'scene:3',Digit5:'scene:4',Digit6:'scene:5',Digit7:'scene:6',Digit8:'scene:7',Digit9:'scene:8',Digit0:'stopall',PageDown:'next',PageUp:'prev',KeyF:'fill',KeyD:'roll',KeyL:'listen',KeyC:'cur:edit',KeyB:'break',KeyE:'end',KeyT:'tap',Minus:'tm',Equal:'tp',NumpadSubtract:'tm',NumpadAdd:'tp',
  ArrowUp:'cur:up',ArrowDown:'cur:down',ArrowLeft:'cur:left',ArrowRight:'cur:right',Enter:'cur:go',NumpadEnter:'cur:go',Backspace:'cur:stop',Delete:'cur:stop',KeyM:'cur:mute',KeyS:'cur:solo',KeyR:'cur:rec',KeyU:'cur:undo',BracketLeft:'cur:snd-',BracketRight:'cur:snd+',Comma:'cur:snd-',Period:'cur:snd+'}; /* Dary Dec 20: Live is played from the keyboard: arrows move the cursor in the grid */
 const actName=a=>{const [k,x,y]=a.split(':'),L=LS(),cn=id=>cols().find(c=>c.id===id)?.n||id;return k==='scene'?'Play '+(L.rows[+x]?.name||'row '+(+x+1)):k==='cell'?cn(y)+' in '+(L.rows[+x]?.name||''):k==='stop'?'Stop '+cn(x):k==='rec'?'Record '+cn(x):k==='undo'?'Undo '+cn(x):k==='mute'?'Mute '+cn(x):k==='solo'?'Solo '+cn(x):k==='snd'?cn(x)+(y==='-'?' previous sound':' next sound'):({tm:'Tempo −',tp:'Tempo +',tap:'Tap tempo',next:'Next part',prev:'Previous part',fill:'Fill now',roll:'Drum roll',listen:'Listen',break:'Break',end:'End on the one',stopall:'Stop all clips',play:'Play / Stop'})[k]||(k==='cur'?'Cursor '+x:a)};
 const ctlName=c=>c.startsWith('k:')?'key '+c.slice(2).replace(/^Key|^Digit/,''):c.startsWith('m:n:')?'MIDI note '+c.slice(4):c.startsWith('m:c:')?'MIDI CC '+c.slice(4):c.startsWith('m:p:')?'MIDI program '+c.slice(4):c;
 function showMap(){const m=$('lvMap');if(!m)return;caps();const e=Object.entries(MAP);m.innerHTML=LEARN?`<b>Learn:</b> press a key, a foot pedal or a MIDI pad/knob for “${esc(actName(LEARN))}” (Esc cancels).`:
  e.length?'Your controls: '+e.map(([c,a])=>`<span class="lvmk">${esc(ctlName(c))} → ${esc(actName(a))}</span>`).join(' ')+' <button type="button" class="lvx2" id="lvMapClr">Clear all</button>':''}
 function learned(ctl){if(!LEARN)return false;for(const c in MAP)if(MAP[c]===LEARN&&c.slice(0,2)===ctl.slice(0,2))delete MAP[c];MAP[ctl]=LEARN;localStorage.setItem('pulse16livemap',JSON.stringify(MAP));say(`${ctlName(ctl)} now does “${actName(LEARN)}”.`);LEARN=null;sec.querySelectorAll('.lvlearnwait').forEach(x=>x.classList.remove('lvlearnwait'));showMap();render();return true}
 document.addEventListener('keydown',e=>{if(sec.offsetParent===null||e.ctrlKey||e.metaKey||e.altKey)return;if(window.__typing?.(e.target)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(EDR&&!LEARN&&e.key==='Escape'){e.preventDefault();e.stopPropagation();editRow(null);return}
  if(LEARN){if(e.key==='Escape'){LEARN=null;sec.querySelectorAll('.lvlearnwait').forEach(x=>x.classList.remove('lvlearnwait'));showMap();}else if(!['Shift','Control','Alt','Meta'].includes(e.key))learned('k:'+e.code);e.preventDefault();e.stopPropagation();return}
  if(e.code==='Space'&&!e.repeat&&!MAP['k:Space']){if(window.__p16transport?.what?.liveSpace()===false)return; /* Play is set to something else than the active window */e.preventDefault();e.stopPropagation();if(api.playing())api.stop();else{turnOn();E.fresh=true;api.start()}dirty=true;return} /* Space on the Live tab: the grid is in charge and the part that plays is lit */
  if(e.repeat)return;const a=MAP['k:'+e.code]||(!E.learnOnly&&DEFK[e.code]);if(!a)return;if(a.startsWith('scene:')&&!LS().rows[+a.split(':')[1]])return;e.preventDefault();e.stopPropagation();doAct(a,e)},true); /* capture: a key used here does not also play the computer keyboard */
 let MIDI=null;const CCV={};
 function midiMsg(d){const st=d[0]&0xf0,a=d[1],b=d[2];let ctl=null;if(st===0x90&&b>0)ctl='m:n:'+a;else if(st===0xb0){const was=CCV[a]||0;CCV[a]=b;if(b>=64&&was<64)ctl='m:c:'+a}else if(st===0xc0)ctl='m:p:'+a;if(!ctl)return;
  if(learned(ctl))return;const act=MAP[ctl]||(st===0xc0&&LS().rows[a]?'scene:'+a:null);if(act)doAct(act)} /* a foot controller's program change N plays row N+1 unless you taught it something else */
 async function midiOn(){if(!navigator.requestMIDIAccess){say('This browser has no MIDI. Use Chrome or Edge.');return}try{MIDI=await navigator.requestMIDIAccess();const hook=()=>{const n=[];MIDI.inputs.forEach(i=>{i.onmidimessage=m=>midiMsg(m.data);n.push(i.name)});$('lvMidi').textContent=n.length?'MIDI: '+n.join(', '):'MIDI: no device';$('lvMidi').classList.toggle('on',!!n.length)};hook();MIDI.onstatechange=hook;localStorage.setItem('pulse16livemidi','1')}catch(e){say('MIDI was not allowed: '+(e.message||e))}}
 if(localStorage.getItem('pulse16livemidi')==='1'&&navigator.requestMIDIAccess)navigator.permissions?.query({name:'midi'}).then(p=>{if(p.state==='granted')midiOn()}).catch(()=>{});
 sec.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.id==='lvLearn'){const on=!E.learn;E.learn=on;LEARN=null;t.setAttribute('aria-pressed',on);t.classList.toggle('on',on);sec.classList.toggle('lvlearning',on);say(on?'Click the button you want to control, then press a key, a pedal or a MIDI pad.':'');showMap();e.stopImmediatePropagation();return}
  if(t.id==='lvMidi'){midiOn();e.stopImmediatePropagation();return}if(t.id==='lvMapClr'){MAP={};localStorage.setItem('pulse16livemap','{}');showMap();render();e.stopImmediatePropagation();return}
  if(t.dataset.fav){const id=t.dataset.fav,P=picker(id),F=favs(id),i=F.indexOf(P?.value);if(i>=0)F.splice(i,1);else if(P&&F.length<8)F.push(P.value);else if(F.length>=8)say('8 favourites already: take one away first (★ on that sound).');api.save();render();e.stopImmediatePropagation();return}
  const a=t.dataset.act;if(!a)return;
  if(E.learn){sec.querySelectorAll('.lvlearnwait').forEach(x=>x.classList.remove('lvlearnwait'));LEARN=a;t.classList.add('lvlearnwait');showMap();e.stopImmediatePropagation();return}
  if(/^(mute|solo|snd|tm|tp|tap|next|prev|fill|break|end|undo|stop|scene|cell)/.test(a)&&!t.id){doAct(a,e);e.stopImmediatePropagation()}},true);
 sec.addEventListener('change',e=>{const t=e.target;if(t.tagName==='SELECT')setTimeout(()=>t.blur(),0);if(t.dataset.lvsnd){setSound(t.dataset.lvsnd,t.value);e.stopImmediatePropagation();return}
  if(t.id==='lvKey'){const k=$('key');if(k){k.value=t.value;k.dispatchEvent(new Event('change',{bubbles:true}))}e.stopImmediatePropagation()}},true);
 function syncCtl(){const b=$('lvBpm');if(b)b.textContent=api.bpm();const k=$('lvKey'),m=$('key');if(k&&m){if(k.options.length!==m.options.length)k.innerHTML=m.innerHTML;k.value=m.value}
  sec.querySelectorAll('input[data-lvvol]').forEach(r=>{if(document.activeElement===r)return;const v=volOf(r.dataset.lvvol);if(v!=null&&+r.value!==v){r.value=v;r.nextElementSibling.textContent=v}});
  sec.querySelectorAll('select[data-lvsnd]').forEach(s=>{const P=picker(s.dataset.lvsnd);if(P&&s.value!==P.value&&document.activeElement!==s)s.value=P.value})}

 /* ---------- demo set (Dary Dec 20: "till live gör en demomall") ---------- */
 const DEMO=[['Intro',5,'Minor i–VI–III–VII',['ep','bass']],['Verse',2,'Minor i–VI–III–VII',['drums','bass','gtr','ep']],['Pre-chorus',4,'Minor i–iv–v',['drums','bass','gtr','ep']],
  ['Chorus',3,'Minor rock i–VII–VI–VII',null,1],['Solo',1,'Minor blues',['drums','bass','gtr','ep']],['Bridge',5,'Minor ballad i–VI–iv–V',['ep','bass','vox']],['Big chorus',3,'Minor rock i–VII–VI–VII',null,1],['Outro',2,'Andalusian i–VII–VI–V',['drums','bass','ep']]];
 const FAVK={bass:/bass/i,gtr:/guitar|clean|crunch|strat|tele|rhythm/i,gtrb:/guitar|clean|crunch/i,ep:/piano|rhodes|organ|wurl|keys/i,harp:/lead|guitar|solo/i,harpb:/lead|guitar|solo/i,vox:/choir|voice|vox|aah/i};
 function demo(){const L=LS(),has=api.loops(),ok=k=>!!api.chords(k);
  if(!L.mine)L.mine=JSON.parse(JSON.stringify(L.rows)); /* your rows are kept: My rows back */
  L.rows=DEMO.map(([name,bv,prog,only,alt])=>({name,bv,prog:ok(prog)?prog:'',loop:alt&&has[1]?1:null,cells:only?{_only:1,...Object.fromEntries(only.map(i=>[i,1]))}:{}}));
  cols().forEach(c=>{if(c.k==='l')return;const P=picker(c.id),re=FAVK[c.id];if(!P)return;const F=favs(c.id);if(F.length>1)return;
   [...P.options].filter(o=>o.value&&!/^Your sample|^Mine: /.test(o.value)&&(c.id==='drums'||!re||re.test(named(P,o.value)?.o||o.textContent))).slice(0,6).forEach(o=>{if(F.length<4&&!F.includes(o.value))F.push(o.value)})});
  api.save();render();$('lvMine').hidden=false;say('Demo set loaded: 8 song parts, top to bottom. Press 1 (or ▶ on Intro) to start; the band plays Intro. Press 2 for Verse, 3, 4… to move through the song. In Solo (5), click a red dot in Loop 1 to record yourself and play over it.')}

 /* ---------- keyboard cursor in the grid ---------- */
 const CUR={r:0,c:0};
 function curShow(){const C=cols(),L=LS();CUR.r=Math.max(0,Math.min(L.rows.length-1,CUR.r));CUR.c=Math.max(0,Math.min(C.length-1,CUR.c));const id=C[CUR.c]?.id;
  sec.querySelectorAll('.lvc.cur,.lvch.cur,.lvrh.cur').forEach(x=>x.classList.remove('cur'));const b=sec.querySelector(`.lvc[data-r="${CUR.r}"][data-c="${id}"]`);if(b){b.classList.add('cur');if(CUR.mv){CUR.mv=0;const ds=getComputedStyle(document.documentElement),q=b.getBoundingClientRect(),top=(parseFloat(ds.getPropertyValue('--toph'))||0)+(parseFloat(ds.getPropertyValue('--tabh'))||44)+120;if(q.top<top)scrollBy(0,q.top-top);else if(q.bottom>innerHeight-8)scrollBy(0,q.bottom-innerHeight+8)}}
  sec.querySelectorAll('.lvch')[CUR.c]?.classList.add('cur');sec.querySelectorAll('.lvsc')[CUR.r]?.closest('.lvrh')?.classList.add('cur')}
 function curAct(x,ev){const C=cols(),c=C[CUR.c];
  CUR.mv=1;
  if(x==='up'||x==='down'){if(ev?.shiftKey){nextScene(x==='down'?1:-1);CUR.r=E.pendScene??CUR.r}else CUR.r+=x==='down'?1:-1;curShow();return}
  if(x==='left'||x==='right'){CUR.c+=x==='right'?1:-1;curShow();return}
  if(x==='edit'){editRow(LS().rows[CUR.r]);return}
  if(!c)return;if(x==='go'){if(ev?.shiftKey)sceneLaunch(CUR.r);else cellLaunch(CUR.r,c.id);return}
  if(x==='stop'){colStop(c.id);return}if(x==='mute'||x==='solo'){doAct(x+':'+c.id);setTimeout(curShow,0);return}
  if(x==='rec'){const id=c.k==='l'?c.id:'L1';if(c.k==='l'&&!LS().clips[ckey(CUR.r,id)]&&!(E.cur[id]>=0)){recArm(id,CUR.r);return}doAct('rec:'+id);return}
  if(x==='undo'){undoLayer(c.k==='l'?c.id:'L1');return}if(x==='snd-'||x==='snd+'){if(c.k!=='l')stepSound(c.id,x==='snd+'?1:-1);return}}

 /* ---------- volume per column (Dary Dec 20): the band card's own volume, drums volume, or the loop track's volume ---------- */
 const volEl=id=>id==='drums'?$('dvol'):id[0]==='L'?null:$('bvol-'+id);
 const volOf=id=>{if(id[0]==='L'){const v=LS().vol?.[id];return v==null?100:+v}const S=api.S(),v=id==='drums'?S.dvol:S.bvol?.[id];return v==null?null:+v}; /* read from the song settings: the band card may not be drawn yet */
 function volBox(c){const v=volOf(c.id);if(v==null)return '';return `<label class="lvvol" title="Volume for ${esc(c.n)} (100 = normal; the same control as on its band card)"><input type="range" min="0" max="200" value="${v}" data-lvvol="${c.id}" aria-label="Volume ${esc(c.n)}"><b>${v}</b></label>`}
 sec.addEventListener('input',e=>{const t=e.target,id=t.dataset?.lvvol;if(!id)return;e.stopPropagation();const v=+t.value;t.nextElementSibling.textContent=v;
  if(id[0]==='L'){const L=LS();L.vol={...(L.vol||{}),[id]:v};loopMuteNow();clearTimeout(volBox._t);volBox._t=setTimeout(()=>api.save(),300);return}
  const el=volEl(id);if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}},true); /* heard at once while playing */
 sec.addEventListener('dblclick',e=>{const t=e.target;if(t.dataset?.lvvol){t.value=100;t.dispatchEvent(new Event('input',{bubbles:true}))}});

 /* ---------- Listen (Dary Dec 20: "lyssna på de individuella delarna"): hear one part alone, then go back ---------- */
 function listenOn(on){if(on===!!E.lis)return;const b=$('lvListen');
  if(on){E.lis={solo:{...E.solo},cur:{...E.cur},cell:null};say('Listen: click any part to hear it alone (from the next bar). Click Listen again to go back to the full band.')}
  else{const L0=E.lis;E.lis=null;E.solo=L0.solo;if(L0.cell){const {id}=L0.cell,was=L0.cur[id];if(E.cur[id]!==was)E.pend[id]=was==null?-1:was}loopMuteNow();api.refresh();say('')}
  b?.setAttribute('aria-pressed',on);b?.classList.toggle('on',on);sec.classList.toggle('lvlistening',on);render()}
 function listenCell(r,id){const c=cols().find(x=>x.id===id);if(!c)return;
  if(!filled(r,c)){say('That box is empty: nothing to hear. Pick a coloured one.');return}
  const L0=E.lis;if(L0.cell&&L0.cell.id!==id){const w=L0.cur[L0.cell.id];if(E.cur[L0.cell.id]!==w)E.pend[L0.cell.id]=w==null?-1:w} /* the part you heard before goes back to what it played */
  if(L0.cell&&L0.cell.id===id&&L0.cell.r===r){listenOn(false);return}
  L0.cell={r,id};E.solo={[id]:1};if(E.cur[id]!==r)E.pend[id]=r;loopMuteNow();ensureOn();api.refresh();
  say(`Listening to ${c.n} in ${LS().rows[r]?.name||''} alone. Click another part, or Listen again for the full band.`);render()}
 function thNow(pos){/* which theme plays right now: the row's own theme, else the song form (A, A+B, A+C, A+B+C) at this bar (Dary: see A, B, C or combined) */
  const row=E.scene>=0?LS().rows[E.scene]:null,th=thOf(row),bx=t=>`<b class="lvthb lvth${t}">${t}</b>`;
  if(th){const a=pos!=null?thAt(row,Math.floor(pos)-E.sceneBar):null,T=thL(row);if(T.length===1)return `Theme ${bx(th)} <i>${esc(api.theme(th).name)}${a?` · bar ${a.k+1}/${a.n}`:''}</i>`;
   return `Themes ${T.map(t=>a&&t===a.t?bx(t):`<b class="lvthb off">${t}</b>`).join('+')} <i>${a?esc(api.theme(a.t).name)+` · bar ${a.k+1}/${a.n}`:''}</i>`}
  if(row?.prog)return row.prog==='~bridge'?'Bridge chords <i>lead back to the verse</i>':`Own chords <i>${esc(row.prog)}</i>`;
  const at=pos!=null?window.__p16themeAt?.(Math.floor(pos)):null,f=api.S().form||'A';
  if(!at)return `Theme ${bx('A')} <i>${esc(api.theme('A').name)}</i>`;
  return `Form ${f.split('+').map(t=>t===at.t?bx(t):`<b class="lvthb off">${t}</b>`).join('+')} <i>${esc(at.name||'')} · ${esc(at.key||'')} · bar ${at.i+1}/${at.n}</i>`}
 function compact(on,init){sec.classList.toggle('lvcompact',on);const b=$('lvCompact');if(b){b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);b.textContent=on?'▾ Unfold all':'▴ Fold all'}
  if(init)return;localStorage.setItem('pulse16livecompact',on?'1':'0');localStorage.setItem('pulse16livehead',on?'0':'1');if(!on)localStorage.removeItem('pulse16livecolfold');render()} /* one click folds the column tops, the controls, the looper and the help; again unfolds all of it */
 function setup(){const L=LS();{const h=$('lvHelp');if(h){h.open=localStorage.getItem('pulse16livehelp2')==='1';h.addEventListener('toggle',()=>localStorage.setItem('pulse16livehelp2',h.open?'1':'0'))}}$('lvQ').value=String(L.q);{const o=localStorage.getItem('pulse16livemore')==='1';$('lvSet').hidden=!o;$('lvMore').setAttribute('aria-expanded',o)}$('lvLen').value=String(L.len);$('lvMon').checked=localStorage.getItem('pulse16livemon')==='1';$('lvLat').value=+localStorage.getItem('pulse16livelat')||0;compact(localStorage.getItem('pulse16livecompact')==='1',true);devices();render();showMap();$('lvMine').hidden=!L.mine}
 const place=()=>{const cs=document.querySelector('.case'),rec=document.querySelector('[data-mod=rec]');if(!cs||!rec||!window.__addTab){setTimeout(place,300);return}
  rec.after(sec);setup();window.__addTab('live','Live',sec,'Live: launch clips and song parts on the beat, loop your own playing');
  new MutationObserver(()=>{clearTimeout(place._t);place._t=setTimeout(()=>{if(sec.offsetParent!==null)render()},200)}).observe($('players')||document.body,{childList:true}); /* a band member switched on or off: the columns follow */
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab="live"]'))setTimeout(render,0)});[800,2500].forEach(ms=>setTimeout(render,ms))}; /* the band cards (sound pickers) are drawn after this tab: draw again once they exist */
 place();
 /* a song opened or Undo: the grid follows the saved rows */
 live.render=render;live.edit=i=>editRow(i==null?null:LS().rows[i]);live.state=()=>({on:E.on,cur:{...E.cur},pend:{...E.pend},scene:E.scene,rec:REC?{id:REC.id,r:REC.r,st:REC.st,bars:REC.bars}:null,clips:Object.keys(LS().clips)}); /* test hook */
 live.launch=(r,id)=>id?cellLaunch(r,id):sceneLaunch(r);live.stopCol=colStop;live.stopAll=stopAll;live.setOn=v=>{if(!!v!==E.on)$('lvOn').click()};
 live.record=(id,r,dub)=>recArm(id,r,dub);live.rms=k=>{const b=BUF[k];if(!b)return null;const d=b.getChannelData(0);let q=0;for(let i=0;i<d.length;i++)q+=d[i]*d[i];return Math.sqrt(q/d.length)};live.src=()=>Object.keys(SRC);live.undo=undoLayer;
}

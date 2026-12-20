/* Sound map: every drum sound the app can reach (the recorded kits' hits, the small acoustic kit, your own drum samples and any files you add),
   placed by how it sounds: left = dark, right = bright; top = short, bottom = long. Click a dot to hear it; with "Swap on click" it replaces
   the chosen drum track at once, also while the beat plays. Similar sounds sit close together. */
export function initSoundMap(A){
 const host=document.querySelector('[data-mod=drums] .mb');if(!host)return;
 const wrap=document.createElement('div');wrap.className='smap';wrap.hidden=true;
 const btn=document.createElement('button');btn.type='button';btn.className='btn sm';btn.id='smapBtn';btn.textContent='Sound map';btn.title='All drum sounds placed by how they sound: pick and swap drums live';
 const bar=host.querySelector('.bar .grp');if(bar)bar.append(btn);else host.prepend(btn);
 wrap.innerHTML=`<div class="smbar"><label>Drum track <select id="smTrack" aria-label="Drum track to swap"></select></label>
  <label class="chk"><input type="checkbox" id="smSwap" checked> Swap on click</label>
  <button type="button" class="btn sm" id="smScan">Find sounds</button><button type="button" class="btn sm" id="smAdd">Add files…</button>
  <button type="button" class="btn sm" id="smUndo" title="Back to the kit's own sound on this track">Kit sound</button><button type="button" class="btn sm" id="smKeep" title="Keep this sound on the track after a restart">Keep</button>
  <span id="smMsg" class="edited" role="status"></span></div>
  <p class="smhelp">Every drum sound the app has, placed by how it sounds: left dark, right bright, top short, bottom long. Press Find sounds, click a dot to hear it; with Swap on click it replaces the sound on the drum track you picked, also while playing. Keep keeps it after a restart, Kit sound goes back.</p>
  <div class="smleg" aria-hidden="true">${[['kick','Kick'],['snare','Snare'],['rim','Rim'],['clap','Clap'],['ch','Closed hat'],['oh','Open hat'],['ride','Ride'],['crash','Crash'],['ht','High tom'],['lt','Low tom'],['conga','Conga'],['cb','Cowbell'],['sh','Shaker'],['own','Your own']].map(([k,n])=>`<span><i style="background:${({kick:'#e8663d',snare:'#f2c14e',rim:'#d9a441',ch:'#7fd1b9',oh:'#5fb3a1',ride:'#6aa9e9',crash:'#8f8ff0',lt:'#d46a9b',ht:'#e48fb8',cb:'#b9d36a',sh:'#9ccf6a',conga:'#c99266',clap:'#f08a5d',own:'#ffffff'})[k]}"></i>${n}</span>`).join('')}</div>
  <canvas id="smCv" width="900" height="300" aria-label="Sound map: left dark, right bright, top short, bottom long"></canvas>
  <input type="file" id="smFiles" accept="audio/*" multiple hidden>`;
 host.insertBefore(wrap,host.querySelector('.grid'));
 const $=id=>document.getElementById(id),cv=$('smCv'),cx=cv.getContext('2d'),msg=t=>{$('smMsg').textContent=t};
 $('smTrack').innerHTML=A.tracks.filter(t=>t.id!=='bass').map(t=>`<option value="${A.tracks.indexOf(t)}">${t.n}</option>`).join('');
 const pts=[];let hover=-1,sel=-1,busy=false,last=null;
 const COL={kick:'#e8663d',snare:'#f2c14e',rim:'#d9a441',ch:'#7fd1b9',oh:'#5fb3a1',ride:'#6aa9e9',crash:'#8f8ff0',lt:'#d46a9b',ht:'#e48fb8',cb:'#b9d36a',sh:'#9ccf6a',conga:'#c99266',clap:'#f08a5d',own:'#ffffff'};
 function feat(b){const sr=b.sampleRate,d=b.getChannelData(0),n=Math.min(d.length,Math.floor(sr*3));let pk=0,pi=0;for(let i=0;i<n;i++){const a=Math.abs(d[i]);if(a>pk){pk=a;pi=i}}
  if(pk<1e-4)return null;let end=pi;const th=pk*.063;let run=0;for(let i=pi;i<n;i++){if(Math.abs(d[i])>th){end=i;run=0}else if(++run>sr*.05)break} // length: until it stays 24 dB under its peak
  const N=1024,st=Math.max(0,Math.min(n-N,pi-64));let num=0,den=0;for(let k=1;k<N/2;k++){let re=0,im=0;for(let i=0;i<N;i++){const w=.5-.5*Math.cos(2*Math.PI*i/N),x=(d[st+i]||0)*w,ph=2*Math.PI*k*i/N;re+=x*Math.cos(ph);im-=x*Math.sin(ph)}const m=Math.hypot(re,im);num+=m*k*sr/N;den+=m} // brightness: spectral centroid around the hit
  return {br:Math.log2(Math.max(60,num/(den||1))),len:Math.log2(Math.max(.02,(end-pi)/sr)+.02)}}
 const add=(name,cat,b)=>{if(pts.some(p=>p.name===name))return;const f=feat(b);if(!f)return;pts.push({name,cat,b,...f});draw()};
 function layout(){if(!pts.length)return;const bx=[Math.min(...pts.map(p=>p.br)),Math.max(...pts.map(p=>p.br))],ly=[Math.min(...pts.map(p=>p.len)),Math.max(...pts.map(p=>p.len))];
  pts.forEach((p,i)=>{const j=((i*7919)%13-6)*1.6; /* a little spread so identical sounds don't hide each other */p.x=24+(p.br-bx[0])/((bx[1]-bx[0])||1)*(cv.width-48)+j;p.y=24+(p.len-ly[0])/((ly[1]-ly[0])||1)*(cv.height-48)-j})}
 function draw(){layout();cx.fillStyle='#141418';cx.fillRect(0,0,cv.width,cv.height);cx.fillStyle='#a9b0b8';cx.font='600 13px system-ui';cx.textBaseline='alphabetic';cx.fillText('← darker',8,cv.height-8);const bw=cx.measureText('brighter →').width;cx.fillText('brighter →',cv.width-bw-8,cv.height-8);cx.fillText('↑ short',8,16);cx.fillText('↓ long',8,cv.height-26);
  pts.forEach((p,i)=>{cx.beginPath();cx.arc(p.x,p.y,i===sel?7:i===hover?6:4.5,0,7);cx.fillStyle=COL[p.cat]||'#bbb';cx.globalAlpha=i===sel||i===hover?1:.8;cx.fill();cx.globalAlpha=1;if(i===sel){cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke()}});
  if(hover>=0){const p=pts[hover];cx.fillStyle='#fff';cx.font='12px system-ui';const w=cx.measureText(p.name).width;cx.fillText(p.name,Math.min(cv.width-w-6,p.x+9),Math.max(14,p.y-8))}
  if(!pts.length){cx.fillStyle='#999';cx.font='13px system-ui';cx.fillText('Press "Find sounds" to place every drum sound here, or add your own files.',20,cv.height/2)}}
 const at=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height;let best=-1,bd=1600;pts.forEach((p,i)=>{const d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;best=i}});return best};
 cv.addEventListener('mousemove',e=>{const h=at(e);if(h!==hover){hover=h;draw()}});cv.addEventListener('mouseleave',()=>{hover=-1;draw()});
 cv.addEventListener('click',e=>{const i=at(e);if(i<0)return;sel=i;const p=pts[i];A.audition(p.b);
  if($('smSwap').checked){const tr=+$('smTrack').value;A.assign(tr,p.b);last={tr,p};msg(`${A.tracks[tr].n}: ${p.name}`)}else msg(p.name);draw()});
 $('smTrack').addEventListener('change',()=>{const tr=+$('smTrack').value,id=A.tracks[tr].id;const i=pts.findIndex(p=>p.cat===id);if(i>=0){sel=i;draw()}});
 $('smUndo').addEventListener('click',()=>{const tr=+$('smTrack').value;A.assign(tr,null);msg(`${A.tracks[tr].n}: the kit's own sound`)});
 $('smKeep').addEventListener('click',()=>{if(!last){msg('Pick a sound first');return}A.keep(last.tr,last.p.b,'Map '+last.p.name);msg(`Kept ${last.p.name} on ${A.tracks[last.tr].n}`)});
 $('smAdd').addEventListener('click',()=>$('smFiles').click());
 $('smFiles').addEventListener('change',async e=>{const fs=[...e.target.files];msg(`Reading ${fs.length} files…`);for(const f of fs){try{const b=await A.decode(await f.arrayBuffer());add(f.name.replace(/\.[^.]+$/,''),'own',b)}catch(x){}}msg(`${pts.length} sounds on the map`);e.target.value=''});
 $('smScan').addEventListener('click',async()=>{if(busy)return;busy=true;const list=A.sources();msg(`Finding sounds 0/${list.length}…`);let n=0;
  const run=async()=>{while(list.length){const s=list.shift();try{const b=s.buf||await s.load();if(b)add(s.name,s.cat,b)}catch(x){}msg(`Finding sounds ${++n}/${n+list.length}…`)}};
  await Promise.all([run(),run()]);busy=false;msg(`${pts.length} sounds on the map. Click one to hear it.`)});
 btn.addEventListener('click',()=>{wrap.hidden=!wrap.hidden;btn.classList.toggle('on',!wrap.hidden);btn.setAttribute('aria-pressed',!wrap.hidden);if(!wrap.hidden)draw()});
 const st=document.createElement('style');st.textContent='.smap{margin:8px 0 10px;display:grid;gap:6px}.smap[hidden]{display:none}.smap .smhelp{margin:0;font-size:12px;color:var(--dim,#9ba2ab)}.smap .smleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px}.smap .smleg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px}.smap .smbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px}.smap canvas{width:100%;max-width:900px;height:auto;border-radius:8px;border:1px solid #333;cursor:pointer;background:#141418}';document.head.append(st);
 draw()}

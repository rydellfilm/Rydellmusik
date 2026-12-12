import './mixer.css';
// Mixer: every sound source as a channel strip, like a studio desk. A pop-up that can fill the whole screen.
// Each strip: activity light, on/off, sound, drive / tone, reverb send, 3-band EQ, pan, mute, solo,
// a peak meter with hold and a vertical fader. The master has a stereo meter with a clip light.
// Band, drums and keyboard strips steer the app's own controls (same settings, same saving).
// Other code can add strips (for example separated stems): window.__mixer.addStrip({id,name,node,dest,group}).
export function initMixer(api){ /* api: {ctx, band, bon, taps, oscOn, oscOff, mx, mxSet, mxChain, out, master} */
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const btn=document.createElement('button');btn.className='btn drtop';btn.id='mixBtn';btn.type='button';btn.textContent='Mixer';btn.title='Mixer (F2): see what is playing, switch sources on or off, set volume, EQ, pan and effects';btn.setAttribute('aria-pressed','false');
 {const d=$('drumsTop');if(d){const w=document.createElement('span');w.style.cssText='display:flex;gap:8px;align-items:center';d.replaceWith(w);w.append(d,btn);const lk=$('lookBtn');if(lk)w.append(lk)}else document.querySelector('.top')?.append(btn)} /* next to Drums on, in the same place of the top bar */
 const box=document.createElement('div');box.id='mixer';box.className='mixer';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Mixer');document.body.append(box);
 const set=(sel,v)=>{const el=q(sel);if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const EXT={},GADD={};let HIDE=new Set();try{HIDE=new Set(JSON.parse(localStorage.getItem('pulse16mixhide')||'[]'))}catch(e){} /* channels removed from the mixer (kept with their settings) */
 const saveHide=()=>localStorage.setItem('pulse16mixhide',JSON.stringify([...HIDE])); /* GADD: an 'add' button at the end of a group (the song's + Add part) */ /* strips added by other code: stems and the like */
 const fdb=v=>{const g=(+v/100)**1.5;return g<=0?'-∞':(20*Math.log10(g)).toFixed(1)}; /* the app's faders: gain = (value/100)^1.5 */
 const strips=()=>[
  {id:'drums',n:'Drums',g:'Band',snd:'#kit',on:()=>q('#drumsTop')?.getAttribute('aria-pressed')!=='false',toggle:()=>q('#drumsTop')?.click(),vol:'#dvol',sub:()=>q('#kit')?.value||'',eq:1},
  ...api.band().map(b=>({id:b.id,n:b.n,g:'Band',on:()=>!!api.bon(b.id),toggle:()=>q(`[data-bo="${b.id}"]`)?.click(),vol:`#bvol-${b.id}`,snd:`#snd-${b.id}`,fx:[[`#drive-${b.id}`,'Drive'],[`#tone-${b.id}`,'Tone']],send:`#rev-${b.id}`,hear:()=>q(`[data-ba="${b.id}"]`)?.click(),eq:1})),
  ...Object.values(EXT).map(x=>({id:x.id,n:x.name,g:x.group||'Stems',ext:x,eq:1,vol:x.vol,snd:x.snd,pct:x.pct,on:()=>!x.off,toggle:()=>{x.off=!x.off;api.mxSet(x.id,'mute',x.off)}})),
  {id:'kb',n:'Keyboard',g:'Play',vol:'#syKbVol',snd:'#syKbSnd',sub:()=>'what the keys play'},
  {id:'osc',n:'Oscillator',g:'Play',vol:'#synthUi [data-sy="vol"]',on:()=>api.oscOn(),toggle:()=>api.oscOn()?api.oscOff():(q('[data-mod=synth]')?.scrollIntoView({behavior:'smooth'}),full(false)),sub:()=>api.oscOn()?'plays along':'off'}];
 const COL={drums:'#ff6b5a',bass:'#ff9f43',gtr:'#ffd166',ep:'#63d68b',harp:'#46d0c2',vox:'#64a8ff',kb:'#b48cff',osc:'#ff7ab6',master:'#e5e5ea'},col=id=>COL[id]||'#9aa0a6'; /* every channel has its own colour: the name tab, the edit panel */
 const scale=(max,ext)=>{const pos=db=>ext?100*10**(db/20)/max*100:100*10**(db/30)/max*100;return `<div class="mxscale" aria-hidden="true">${[6,0,-6,-12,-24,-48].map(db=>{const b=pos(db);return b<=100.5&&b>=1?`<span style="bottom:${b.toFixed(1)}%">${db>0?'+'+db:db}</span>`:''}).join('')}</div>`}; /* dB marks beside the fader */
 const knob=(cls,data,min,max,step,label,title)=>`<label class="${cls}" title="${esc(title||label)}">${label}<input type="range" min="${min}" max="${max}" step="${step}" ${data}><b></b></label>`;
 /* studio controls (src/studio.js). Each is stored in S.mx[id] as an offset from its default, so 0 = default.
    [label, min, max, default, log scale, unit, which end means off, text when off] */
 const PX={lf:['Low freq',30,500,120,1,'Hz'],mf:['Mid freq',100,8000,1000,1,'Hz'],mq:['Mid width (Q)',.3,8,.8,1,''],hf:['High freq',1500,16000,6000,1,'Hz'],
  hp:['Low cut',20,500,0,1,'Hz','min'],lp:['High cut',1500,20000,0,1,'Hz','max'],df:['Freq',60,12000,2500,1,'Hz'],dq:['Width (Q)',.5,8,1.5,1,''],dg:['Range',-12,12,0,0,'dB'],dt:['Threshold',-60,0,-24,0,'dB'],
  ca:['Attack',.1,100,8,1,'ms'],cr:['Release',20,2000,200,1,'ms'],cq:['Ratio',1,20,0,1,':1','min','auto'],ck:['Knee',0,24,6,0,'dB'],
  gl:['Glue',0,100,0,0,''],cd:['Drive',0,100,50,0,''],sd:['Drive',0,100,40,0,''],st:['Tone',-50,50,0,0,''],sdm:['Mix',0,100,100,0,'%'],vs:['Vintage',0,100,0,0,''],d:['Decay',.3,8,2.2,1,' s']};
 const PXT={lf:'Low band frequency (drag the L point sideways too)',mf:'Mid band frequency (drag the M point sideways too)',mq:'Mid band width: low = broad and musical, high = narrow and surgical',hf:'High band frequency',
  hp:'Low cut, 24 dB per octave: clears rumble and mud (far left = off)',lp:'High cut, 24 dB per octave: takes away hiss and harshness (far right = off)',
  df:'Dynamic band frequency',dq:'Dynamic band width',dg:'Dynamic band: how much it cuts (minus) or lifts (plus), only when that band gets louder than the threshold. 0 = off',dt:'Dynamic band threshold: the band reacts above this level',
  ca:'Compressor attack: slower lets the first hit through (punch), faster catches peaks',cr:'Compressor release: how fast it lets go',cq:'Ratio: how hard it squeezes above the threshold (far left = follows the Comp knob)',ck:'Knee: soft = gentle start, 0 = hard',
  gl:'Bus glue: a slow, gentle compressor that makes the channel sound like one tight group (0 = off)',cd:'Console drive: more colour from the channel strip',sd:'Saturation drive: more harmonics and grit (level stays about the same)',st:'Tone: minus = darker, plus = brighter',sdm:'Mix: blend the saturated sound with the clean one',
  vs:'Vintage reverb send (0 = off)',d:'Vintage reverb decay time'};
 const pxPos=(k,v)=>{const [,mn,mx,df,lg,,off]=PX[k];v=+v||0;if(off&&!v)return off==='min'?(lg?0:mn):(lg?1000:mx);const w=off?v:df+v;return lg?Math.round(Math.log(w/mn)/Math.log(mx/mn)*1000):w};
 const pxVal=(k,p)=>{const [,mn,mx,df,lg,,off]=PX[k];p=+p;if(off&&(off==='min'?p<=(lg?0:mn):p>=(lg?1000:mx)))return 0;let w=lg?mn*(mx/mn)**(p/1000):p;w=w>=100?Math.round(w):w>=10?Math.round(w*10)/10:Math.round(w*100)/100;return off?w:Math.round((w-df)*1000)/1000};
 const pxFmt=(k,v)=>{const [,,,df,,u,off,ot]=PX[k];v=+v||0;if(off&&!v)return ot||'off';const w=off?v:df+v;if(u==='Hz'&&w>=1000)return (w/1000).toFixed(w>=10000?0:1)+' kHz';return ((k==='dg'||k==='st')&&w>0?'+':'')+(w<10&&w%1?w.toFixed(w<1?2:1):Math.round(w))+(u?(u[0]===':'||u[0]===' '?u:' '+u):'')};
 const pxCtl=(id,k,X,cls='mxk px')=>{const [l,mn,mx,,lg]=PX[k],v=(X||{})[k];return `<label class="${cls}" title="${esc(PXT[k]||l)}">${l}<input type="range" min="${lg?0:mn}" max="${lg?1000:mx}" step="${lg?1:(mx-mn<=30?.5:1)}" data-px="${esc(id)}:${k}" value="${pxPos(k,v)}"><b>${pxFmt(k,v)}</b></label>`};
 const pxSel=(id,k,X,l,opts,t)=>`<label class="mxk px" title="${esc(t||l)}">${l}<select data-pxs="${esc(id)}:${k}">${opts.map(([v,n])=>`<option value="${v}"${((X||{})[k]||'')===v?' selected':''}>${n}</option>`).join('')}</select></label>`;
 const CHAR=[['','Clean',{}],['punch','Punch',{ca:17,cr:-110,ck:-3}],['smooth','Smooth (opto)',{ca:7,cr:250,ck:6}],['vocal','Vocal leveler',{ca:-4,cr:50,cq:3}],['bus','Bus',{ca:2,cr:100,ck:-2,cq:4}],['smash','Smash',{ca:-7.5,cr:-140,ck:-6,cq:10}]];
 const GT=[['','Clean'],['iron','Iron (warm)'],['steel','Steel (edge)']],GR=[['','4:1'],['2','2:1'],['10','10:1']],GA=[['','10 ms'],['.1','0.1 ms'],['.3','0.3 ms'],['1','1 ms'],['3','3 ms'],['30','30 ms']],GRL=[['','Auto'],['.1','0.1 s'],['.6','0.6 s'],['1.2','1.2 s']];
 const glueUI=(id,X)=>`<div class="edg"><small>Bus glue</small>${pxCtl(id,'gl',X)}${pxSel(id,'gr',X,'Ratio',GR,'Glue ratio')}${pxSel(id,'ga',X,'Attack',GA,'Glue attack: slower keeps the punch')}${pxSel(id,'grl',X,'Release',GRL,'Glue release')}${pxSel(id,'gt',X,'Transformer',GT,'Output transformer colour: Iron adds warm weight, Steel adds edge')}<i class="glr" data-glr="${esc(id)}"></i></div>`;
 function strip(s){const X=api.mx()[s.id]||{};const vol=s.vol&&q(s.vol),id=esc(s.id);
  /* one channel, most used first: name, what it plays, on / mute / solo, level, pan; then EQ, dynamics, sends and amp in sections that fold for every channel at once */
  const sec=(k,l,body)=>`<div class="sec" data-sec="${k}"><button type="button" class="sech" data-sech="${k}" title="Fold or open ${l} on every channel">${l}</button><div class="secb">${body}</div></div>`;
  const fxk=(s.fx||[]).filter(([sel])=>q(sel)).map(([sel,l],i)=>knob('mxk',`data-fx="${id}:${i}"`,0,100,1,l)).join('');
  return `<div class="mx${s.ext?' ext':''}" data-s="${id}" style="--cc:${col(s.id)}">
   <div class="mxt"><i class="led" data-led="${id}"></i><button type="button" class="mxrm" data-rm="${id}" title="Remove this channel from the mixer. It is switched off; + Add channel brings it back with its settings" aria-label="Remove ${esc(s.n)} channel">×</button><button type="button" class="mxn" data-hear="${id}" title="${s.hear?'Hear it':esc(s.n)}">${esc(s.n)}</button></div>
   <div class="mxsnd">${s.snd&&q(s.snd)?`<select data-snd="${id}" aria-label="${esc(s.n)} sound" title="What this channel plays">${[...q(s.snd).options].map(o=>`<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')}</select>`:`<small class="mxsub" data-sub="${id}"></small>`}${s.id==='drums'&&api.drumTracks?`<button type="button" class="mxkit${KITX?' on':''}" data-kitx title="Show each drum as its own channel: kick, snare, hi-hats, toms, cymbals…" aria-pressed="${KITX}">Kit ${KITX?'◂':'▸'}</button>`:''}</div>
   <div class="mxctl">${s.toggle?`<button type="button" class="btn sm mxon" data-tog="${id}"></button>`:'<span class="mxon"></span>'}${s.eq?`<button type="button" class="ms m${X.mute?' on':''}" data-mute="${id}" title="Mute">M</button><button type="button" class="ms s${X.solo?' on':''}" data-solo="${id}" title="Solo: hear only this (and other soloed channels)">S</button>`:''}</div>
   <div class="mxfd"><div class="meter" data-meter="${id}"><i></i><u></u></div>${vol||s.ext?`<div class="fdw">${s.id!=='kb'&&s.id!=='osc'&&!s.pct?scale(s.ext&&!vol?150:+(vol.max||100),!!s.ext&&!vol):''}<input type="range" class="vfader" min="0" max="${s.ext&&!vol?150:(vol.max||100)}" data-vol="${id}" aria-label="${esc(s.n)} volume"></div>`:''}</div>
   <b class="mxdb" data-vv="${id}"></b>
   <div class="mxpan">${s.eq?knob('mxk pan',`data-pan="${id}" value="${+X.pan||0}"`,-100,100,1,'Pan','Pan left / right (double-click: centre)'):''}</div>
   <div class="mxbody">${s.eq?
    sec('eq','EQ',[['hi','High'],['mid','Mid'],['lo','Low']].map(([k,l])=>knob('mxk eq',`data-eq="${id}:${k}" value="${+X[k]||0}"`,-12,12,.5,l,l+' EQ in dB (double-click: 0)')).join(''))+
    sec('dyn','Dynamics',`<div class="mxfx">${knob('mxk cmp',`data-cmp="${id}" value="${+X.comp||0}"`,0,100,1,'Comp','Compressor: evens out loud and soft, makes it punchier (0 = off; double-click: off). The small red number shows how much it squeezes now')}<i class="gr" data-gr="${id}"></i></div>`)+
    sec('send','Sends',(s.send&&q(s.send)?knob('mxk send',`data-send="${id}"`,0,100,1,'Reverb','Reverb send'):'')+knob('mxk echo',`data-echo="${id}" value="${+X.echo||0}"`,0,100,1,'Echo','Echo send: repeats in time with the tempo (0 = off; double-click: off)')+pxCtl(s.id,'vs',X,'mxk send'))+
    sec('amp',s.id==='drums'?'Solo':'Amp + FX',(s.id==='drums'?`<label class="mxk swp" title="A drum solo travels across the speakers, for example from left to right (needs stereo)">Solo moves<select data-swp>${[['','Off'],['lr','Left → right'],['rl','Right → left'],['pp','Back and forth']].map(([v,l])=>`<option value="${v}"${(X.swp||'')===v?' selected':''}>${l}</option>`).join('')}</select></label>`:'')+fxk+(s.fx?`<button type="button" class="btn sm mxfxb" data-fxo="${id}" title="Open the effects for this channel (compressor, drive, echo, chorus, octave...)">Effects…</button>`:''))
   :''}</div>
   <button type="button" class="mxtag" ${s.eq?`data-edit="${id}" title="Open ${esc(s.n)} in the channel editor: EQ curve, compressor, sends and amp"`:'tabindex="-1"'}>${esc(s.n)}</button>
  </div>`}
 /* Overview: a volume fader under every meter (Dary, Dec 12), the same control as the strip's fader */
 const brFd=s=>{const v=s.vol&&q(s.vol);if(!v&&!s.ext)return '';return `<div class="brfd"><input type="range" class="vfader" min="0" max="${v?(v.max||100):150}" value="${v?v.value:100}" data-vol="${esc(s.id)}" aria-label="${esc(s.n||'Master')} volume"></div><b class="brdb" data-brv="${esc(s.id)}"></b>`};
 function build(){const ALL=strips(),S=ALL.filter(x=>!HIDE.has(x.id)),groups=[...new Set(S.map(s=>s.g))];
  box.innerHTML=`<div class="mxh"><b>Mixer</b><small>The lights show what is sounding. Click a name to hear it. M mutes, S solos. Double-click a knob to reset it.</small><span class="mxsrc" hidden><select id="mxSrc" aria-label="Source" data-src title="Source: the app, or a song you separated (its stems get their own channels)"><option value="">App (band and drums)</option></select><button class="btn sm" type="button" data-srcp title="Play / stop the separated song">▶</button></span><span class="mxview" role="radiogroup" aria-label="What the channels show">${VIEWS.map(([k,l,t])=>`<button type="button" role="radio" data-view="${k}" title="${t}">${l}</button>`).join('')}</span><button class="btn sm" type="button" data-clr title="Clear every mute and solo">Clear M / S</button><button class="btn sm" type="button" data-flat title="Set every EQ and pan back to the middle">Flat EQ</button><button class="btn mxbig" type="button" data-full title="Full screen: the mixer fills the whole screen (double-click the Mixer title does the same; Esc goes back)">⤢ Full screen</button><button class="btn sm" type="button" data-x aria-label="Close mixer">✕</button></div>
  <div class="mxs">${groups.map(g=>`<div class="mxg"><small class="mxgl">${esc(g)}</small><div class="mxgs">${S.filter(s=>s.g===g).map(x=>strip(x)+(x.id==='drums'&&KITX?`</div></div>${kitGroup()}<div class="mxg"><small class="mxgl">&nbsp;</small><div class="mxgs">`:'')).join('')}${GADD[g]?`<button type="button" class="mxadd" data-gadd="${esc(g)}" title="${esc(GADD[g].title||'')}">${esc(GADD[g].label)}</button>`:''}</div></div>`).join('')}
  <div class="mxg mxaddg"><small class="mxgl">&nbsp;</small><div class="mxgs"><button type="button" class="mxadd" data-addch title="Add a channel: bring back one you removed, switch on a band member, or add a part to the song">+ Add channel</button></div></div>
  <div class="mxg"><small class="mxgl">Master</small><div class="mxgs"><div class="mx master" data-s="master" style="--cc:${col('master')}"><div class="mxt"><i class="led clip" data-clip title="Clip: the output went over full scale (click to reset)"></i><b class="mxn">Master</b></div><div class="mxsnd"><small class="mxsub">all channels</small></div><div class="mxctl"></div>
   <div class="mxfd"><div class="meter" data-meter="L"><i></i><u></u></div><div class="meter" data-meter="R"><i></i><u></u></div><div class="fdw">${scale(100)}<input type="range" class="vfader" min="0" max="100" data-vol="master" aria-label="Master volume"></div></div><b class="mxdb" data-vv="master"></b><small class="mxsub" data-peak></small><div class="mglue">${pxCtl('master','gl',api.mx().master,'mxk px mg')}${pxSel('master','gt',api.mx().master,'',GT,'Master bus glue transformer: Iron adds warm weight, Steel adds edge')}<i class="glr" data-glr="master"></i></div><button type="button" class="mxtag" tabindex="-1">Master</button></div></div></div></div>`;
  for(const k in MEL)delete MEL[k];for(const k in LEL)delete LEL[k];DRAWK='';
 const mxs=box.querySelector('.mxs');mxs.lastElementChild.classList.add('mxgm');mxs.insertAdjacentHTML('beforeend','<aside class="mxed" aria-label="Channel editor" hidden></aside>');
  const E=S.filter(s=>s.eq);
  /* Overview: a meter bridge with every channel, its compressor and its mute / solo */
  mxs.insertAdjacentHTML('beforebegin',`<div class="mxbridge">${E.map(s=>`<div class="br" style="--cc:${col(s.id)}"><div class="meter big" data-meter="${esc(s.id)}"><i></i><u></u></div><i class="gr" data-gr="${esc(s.id)}"></i><span class="brms"><button type="button" class="ms m" data-mute="${esc(s.id)}" title="Mute">M</button><button type="button" class="ms s" data-solo="${esc(s.id)}" title="Solo">S</button></span>${brFd(s)}<button type="button" class="mxtag" data-edit="${esc(s.id)}">${esc(s.n)}</button></div>`).join('')}<div class="br mst" style="--cc:${col('master')}"><div class="brm2"><div class="meter big" data-meter="L"><i></i><u></u></div><div class="meter big" data-meter="R"><i></i><u></u></div></div><i class="gr"></i><span class="brms"></span>${brFd({id:'master',vol:'#master'})}<span class="mxtag">Master</span></div></div>`);
  /* channel tabs along the bottom: pick the channel to edit */
  mxs.insertAdjacentHTML('afterend',`<nav class="mxtabs" aria-label="Channels">${E.map(s=>`<button type="button" style="--cc:${col(s.id)}" data-edit="${esc(s.id)}">${esc(s.n)}</button>`).join('')}</nav>`);
  box.querySelectorAll('.mxk input').forEach(showK);secApply();setView(view());fillSrc();sync()}
 /* views, as on a digital desk: Overview (all meters at once), Mix (faders), Edit (one channel large), Sends, All (every knob on every strip) */
 const VIEWS=[['bridge','Overview','Every channel\'s meter, compressor and mute / solo at a glance'],['mix','Mix','Faders, meters, pan, mute and solo'],['edit','Edit','One channel large: amp, EQ curve, compressor curve and sends'],['send','Sends','Every channel shows its reverb and echo sends'],['all','All','Every knob on every strip']];
 const view=()=>{const v=localStorage.getItem('pulse16mixview');return VIEWS.some(x=>x[0]===v)?v:(localStorage.getItem('pulse16mixknobs')==='0'?'mix':'all')};
 function setView(v){box.dataset.view=v;localStorage.setItem('pulse16mixview',v);localStorage.setItem('pulse16mixknobs',v==='mix'?'0':'1');box.classList.toggle('noknobs',v==='mix');box.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view===v;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
  if(v==="edit")edit(ED||strips().find(x=>x.eq&&!HIDE.has(x.id))?.id);else edit(null,true)}
 /* the channel editor: tabs Amp, EQ, Dynamics, Sends. Drag the EQ points up or down, drag the compressor threshold left or right. Same controls as on the strip */
 let ED=null;const fq=new Float32Array(160).map((_,i)=>20*Math.pow(1000,i/159)),mg=new Float32Array(160),ph=new Float32Array(160);let EQN=null;
 const BANDS=[['lo',120,'Low'],['mid',1000,'Mid'],['hi',6000,'High']],fx2=f=>Math.log(f/20)/Math.log(1000);
 const bandF=(X,k)=>k==='lo'?120+(+X.lf||0):k==='mid'?1000+(+X.mf||0):6000+(+X.hf||0);
 /* the curve the channel really has: three bands at their frequencies, the cuts (two filters each = 24 dB per octave), and the dynamic band at full range (dashed) */
 function eqCurve(id,dyn){const ac=api.ctx(),X=api.mx()[id]||{},out=new Float32Array(160);if(!ac)return out;if(!EQN)EQN=['lowshelf','peaking','highshelf','highpass','highpass','lowpass','lowpass','peaking'].map(t=>{const b=ac.createBiquadFilter();b.type=t;return b});
  const L=[];BANDS.forEach(([k],i)=>{const b=EQN[i];b.gain.value=+X[k]||0;b.frequency.value=bandF(X,k);b.Q.value=k==='mid'?.8+(+X.mq||0):.7;L.push(b)});
  if(+X.hp>0)[[3,-5.34],[4,2.33]].forEach(([i,q])=>{EQN[i].frequency.value=+X.hp;EQN[i].Q.value=q;L.push(EQN[i])});if(+X.lp>0)[[5,-5.34],[6,2.33]].forEach(([i,q])=>{EQN[i].frequency.value=+X.lp;EQN[i].Q.value=q;L.push(EQN[i])});
  if(dyn){const b=EQN[7];b.frequency.value=2500+(+X.df||0);b.Q.value=1.5+(+X.dq||0);b.gain.value=+X.dg||0;L.push(b)}
  L.forEach(b=>{b.getFrequencyResponse(fq,mg,ph);for(let j=0;j<160;j++)out[j]+=20*Math.log10(mg[j]||1e-6)});return out}
 let HND=[];
 let FONT='';const F=(d,px,w=500)=>`${w} ${Math.round(px*d)}px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif`;
 const fit=cv=>{const d=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);if(w&&h&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}return d}; /* sharp at any size: the canvas follows its box */
 let DRAWK='';
 function draw(id){const ed=box.querySelector('.mxed');if(!ed||ed.hidden)return;const c=col(id),X=api.mx()[id]||{};const key=id+ed.dataset.tab+JSON.stringify(X)+[...ed.querySelectorAll('canvas')].map(v=>v.clientWidth+'x'+v.clientHeight).join();if(key===DRAWK)return;DRAWK=key; /* draws only when a value or the size changed: no work while you just listen */ed.querySelectorAll('canvas').forEach(cv=>{if(cv.offsetParent){const d=fit(cv);cv._d=d}});
  const ce=ed.querySelector('canvas.eqc');if(ce&&ce.offsetParent){const d=ce._d||1,g=ce.getContext('2d'),W=ce.width,H=ce.height,y=db=>H/2-db/15*(H/2-14*d);FONT=F(d,11);g.clearRect(0,0,W,H);g.lineWidth=1;g.font=FONT;
   [50,100,200,500,1000,2000,5000,10000].forEach(f=>{const x=fx2(f)*W;g.strokeStyle='rgba(255,255,255,.06)';g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();if([100,1000,10000].includes(f)){g.fillStyle='rgba(235,235,245,.38)';g.fillText(f>=1000?f/1000+' kHz':f+' Hz',x+5*d,H-8*d)}});
   [-12,-6,0,6,12].forEach(dd=>{g.strokeStyle=dd?'rgba(255,255,255,.06)':'rgba(255,255,255,.16)';g.beginPath();g.moveTo(0,y(dd));g.lineTo(W,y(dd));g.stroke();g.fillStyle='rgba(235,235,245,.3)';g.fillText((dd>0?'+':'')+dd,6*d,y(dd)-4*d)});
   const r=eqCurve(id);g.beginPath();r.forEach((d,i)=>{const x=i/159*W;i?g.lineTo(x,y(d)):g.moveTo(x,y(d))});g.lineWidth=2.2*d;g.strokeStyle=c;g.globalAlpha=.25;g.lineWidth=7*d;g.stroke();g.globalAlpha=1;g.lineWidth=2.2*d;g.stroke();g.lineTo(W,y(0));g.lineTo(0,y(0));g.closePath();const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,c+'40');gr.addColorStop(1,c+'08');g.fillStyle=gr;g.fill();
   const ix=f=>Math.max(0,Math.min(159,Math.round(fx2(f)*159)));HND=[];
   if(+X.dg){const rd=eqCurve(id,1);g.setLineDash([6*d,6*d]);g.beginPath();rd.forEach((v,i)=>{const x=i/159*W;i?g.lineTo(x,y(v)):g.moveTo(x,y(v))});g.lineWidth=1.6*d;g.strokeStyle=c;g.globalAlpha=.7;g.stroke();g.globalAlpha=1;g.setLineDash([]);const f=2500+(+X.df||0);HND.push(['dyn',fx2(f)*W,y(rd[ix(f)]||0),'D'])}
   BANDS.forEach(([k,,l])=>{const f=bandF(X,k);HND.push([k,fx2(f)*W,y(r[ix(f)]||0),l[0]])});
   if(+X.hp>0)HND.push(['hp',fx2(+X.hp)*W,y(r[ix(+X.hp)]||0),'⟋']);if(+X.lp>0)HND.push(['lp',fx2(+X.lp)*W,y(r[ix(+X.lp)]||0),'⟍']);
   HND.forEach(([,x,yy,t])=>{g.beginPath();g.arc(x,yy,9*d,0,7);g.fillStyle='rgba(28,28,30,.9)';g.fill();g.lineWidth=2*d;g.strokeStyle=c;g.stroke();g.fillStyle='#fff';g.font=F(d,10,700);g.textAlign='center';g.fillText(t,x,yy+3.5*d);g.textAlign='left';g.font=FONT});
   g.fillStyle='rgba(235,235,245,.45)';g.fillText('Drag a point: up / down = level, sideways = frequency',10*d,20*d)}
  const cc=ed.querySelector('canvas.cpc');if(cc&&cc.offsetParent){const d=cc._d||1;FONT=F(d,11);const g=cc.getContext('2d'),W=cc.width,H=cc.height,C=+X.comp||0,CP=api.compP?.(id)||{T:-C*.3,R:1+C*.05,K:C?6:0,M:C*.08},T=CP.T,R=CP.R,K=CP.K,M=CP.M,tx=d=>(d+60)/60*W,ty=d=>H-(d+60)/60*H;g.clearRect(0,0,W,H);g.lineWidth=1;g.font=FONT;
   [-48,-36,-24,-12].forEach(dd=>{g.strokeStyle='rgba(255,255,255,.06)';g.beginPath();g.moveTo(tx(dd),0);g.lineTo(tx(dd),H);g.moveTo(0,ty(dd));g.lineTo(W,ty(dd));g.stroke();g.fillStyle='rgba(235,235,245,.3)';g.fillText(dd+' dB',tx(dd)+5*d,H-8*d)});
   g.setLineDash([5,7]);g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(0,H);g.lineTo(W,0);g.stroke();g.setLineDash([]);
   const o=x=>{let v=x<T-K/2?x:x>T+K/2?T+(x-T)/R:x+(1/R-1)*(x-T+K/2)**2/(2*(K||1));return Math.min(0,v+M)};
   g.beginPath();for(let i=0;i<=120;i++){const x=-60+i/2,px=tx(x),py=ty(o(x));i?g.lineTo(px,py):g.moveTo(px,py)}g.lineWidth=2.2*d;g.strokeStyle=c;g.globalAlpha=.25;g.lineWidth=7*d;g.stroke();g.globalAlpha=1;g.lineWidth=2.2*d;g.stroke();g.lineTo(W,H);g.lineTo(0,H);g.closePath();const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,c+'38');gr.addColorStop(1,c+'05');g.fillStyle=gr;g.fill();
   const px=tx(T),py=ty(o(T));g.beginPath();g.arc(px,py,9*d,0,7);g.fillStyle='rgba(28,28,30,.9)';g.fill();g.lineWidth=2*d;g.strokeStyle=c;g.stroke();g.fillStyle='#fff';g.font=F(d,10,700);g.textAlign='center';g.fillText('T',px,py+3.5*d);g.textAlign='left';
   g.font=FONT;g.fillStyle='rgba(235,235,245,.6)';g.fillText(C?`Threshold ${T.toFixed(0)} dB   Ratio ${R.toFixed(1)} : 1   Knee ${K.toFixed(0)} dB   Attack ${(CP.A*1000||8).toFixed(1)} ms   Release ${Math.round(CP.L*1000||200)} ms   Make-up +${M.toFixed(1)} dB`:'Off: drag T to the left to start compressing',10*d,20*d)}}
 /* dragging on the curves */
 box.addEventListener('pointerdown',e=>{const cv=e.target.closest('canvas.eqc,canvas.cpc');if(!cv||!ED)return;e.preventDefault();cv.setPointerCapture(e.pointerId);const eq=cv.classList.contains('eqc'),ed=box.querySelector('.mxed');
  const r0=cv.getBoundingClientRect(),cx=(e.clientX-r0.left)/r0.width*cv.width,cy=(e.clientY-r0.top)/r0.height*cv.height;let band=null;if(eq){let best=1e9;HND.forEach(([k,x,yy])=>{const d=(x-cx)**2+((yy-cy)*.5)**2;if(d<best){best=d;band=k}})}
  const setPx=(k,v)=>{const el=ed.querySelector(`[data-px="${CSS.escape(ED)}:${k}"]`);if(el){el.value=pxPos(k,v);el.dispatchEvent(new Event('input',{bubbles:true}))}else api.mxSet(ED,k,v)};
  const FK={lo:'lf',mid:'mf',hi:'hf',dyn:'df'};
  const mv=ev=>{const r=cv.getBoundingClientRect();if(eq){const yy=(ev.clientY-r.top)/r.height,H=cv.height,db=Math.max(-12,Math.min(12,Math.round(((H/2-yy*H)/(H/2-14*(cv._d||1))*15)*2)/2)),hz=20*Math.pow(1000,Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)));
    const fk=FK[band]||band;if(fk){const [,mn,mx,df,,,off]=PX[fk],h=Math.max(mn,Math.min(mx,hz)),w=h>=100?Math.round(h):Math.round(h*10)/10;setPx(fk,off?w:w-df)}
    if(band==='dyn')setPx('dg',db);else if(BANDS.some(b=>b[0]===band)){const el=ed.querySelector(`[data-eq="${CSS.escape(ED)}:${band}"]`);if(el){el.value=db;el.dispatchEvent(new Event('input',{bubbles:true}))}}}
   else{const xx=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)),T=Math.max(-30,Math.min(0,xx*60-60)),c=Math.round(-T/.3);const el=ed.querySelector(`[data-cmp="${CSS.escape(ED)}"]`);if(el){el.value=c;el.dispatchEvent(new Event('input',{bubbles:true}))}}};
  mv(e);const up=()=>{cv.removeEventListener('pointermove',mv);cv.removeEventListener('pointerup',up)};cv.addEventListener('pointermove',mv);cv.addEventListener('pointerup',up)});
 function edSync(){const ed=box.querySelector('.mxed');if(!ed||ed.hidden||!ED)return;const r=box.querySelector(`.mxs .mx[data-s="${CSS.escape(ED)}"]`);if(!r)return;
  ed.querySelectorAll('input[type=range],select').forEach(el=>{if(document.activeElement===el)return;const k=[...el.attributes].find(a=>a.name.startsWith('data-'))?.name;if(!k)return;const twin=r.querySelector(`[${k}="${CSS.escape(el.getAttribute(k))}"]`);if(twin&&twin.value!==el.value){el.value=twin.value}const b=el.parentElement.querySelector('b');const tb=twin?.parentElement?.querySelector('b');if(b&&tb)b.textContent=tb.textContent});
  ['mute','solo'].forEach(k=>ed.querySelector(`[data-${k}]`)?.classList.toggle('on',!!r.querySelector(`[data-${k}]`)?.classList.contains('on')));const t=ed.querySelector('[data-tog]'),tt=r.querySelector('[data-tog]');if(t&&tt){t.textContent=tt.textContent;t.classList.toggle('on',tt.classList.contains('on'));t.setAttribute('aria-pressed',tt.getAttribute('aria-pressed'))}
  draw(ED)}
 const ETABS=[['amp','Amp + FX'],['eq','EQ'],['dyn','Dynamics'],['color','Color'],['send','Sends']];
 function edit(id,keepView){const ed=box.querySelector('.mxed');if(!ed)return;box.querySelectorAll('[data-edit]').forEach(b=>b.classList.toggle('on',!!id&&b.dataset.edit===id));
  if(!id){if(!keepView)ED=null;ed.hidden=true;box.querySelectorAll('.mxs .mx.sel').forEach(x=>x.classList.remove('sel'));return}
  const r=box.querySelector(`.mxs .mx[data-s="${CSS.escape(id)}"]`),s=S1(id);if(!r||!s){edit(null);return}ED=id;box.querySelectorAll('.mxs .mx').forEach(x=>x.classList.toggle('sel',x===r));
  if(box.dataset.view!=='edit'){box.dataset.view='edit';localStorage.setItem('pulse16mixview','edit');box.classList.remove('noknobs');box.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view==='edit';b.classList.toggle('on',on);b.setAttribute('aria-checked',on)})}
  const clone=sel=>{const n=r.querySelector(sel);return n?n.outerHTML:''},sec=sel=>{const n=r.querySelector(sel);return n?n.querySelector('.secb')?.innerHTML||'':''};
  const tab=localStorage.getItem('pulse16edtab')||'eq',X=api.mx()[id]||{},VV=api.mx().vv||{};
  ed.style.setProperty('--cc',col(id));ed.innerHTML=`<header><i class="dot"></i><b>${esc(s.n)}</b><nav class="edtabs" role="tablist">${ETABS.map(([k,l])=>`<button type="button" role="tab" data-etab="${k}" class="${k===tab?'on':''}">${id==='drums'&&k==='amp'?'Solo':l}</button>`).join('')}</nav></header>
   <div class="edp" data-p="amp"><div class="edrow">${clone('.mxsnd')}${clone('.mxctl')}</div><div class="edk">${sec('[data-sec=amp]')}</div></div>
   <div class="edp" data-p="eq"><canvas class="eqc" width="1400" height="520"></canvas><div class="edk">${sec('[data-sec=eq]')}<button type="button" class="btn sm" data-eqflat="${esc(id)}">Flat</button></div>
    <div class="edk pro"><div class="edg"><small>Bands</small>${['lf','mf','mq','hf'].map(k=>pxCtl(id,k,X)).join('')}</div><div class="edg"><small>Cuts</small>${pxCtl(id,'hp',X)}${pxCtl(id,'lp',X)}</div><div class="edg"><small>Dynamic band</small>${['dg','df','dq','dt'].map(k=>pxCtl(id,k,X)).join('')}</div></div></div>
   <div class="edp" data-p="dyn"><canvas class="cpc" width="1400" height="520"></canvas><div class="edk">${sec('[data-sec=dyn]')}</div>
    <div class="edk pro"><div class="edg"><small>Compressor</small>${pxSel(id,'cs',X,'Character',CHAR.map(([v,n])=>[v,n]),'Sets attack, release, knee and ratio for a typical job; adjust them after')}${['ca','cr','cq','ck'].map(k=>pxCtl(id,k,X)).join('')}</div>${glueUI(id,X)}</div></div>
   <div class="edp" data-p="color"><div class="edk pro"><div class="edg"><small>Console</small>${pxSel(id,'con',X,'Channel strip',[['','Off'],['e','E-console snap'],['73','73 thickness']],'Console colour: E-console = tight, forward and crisp; 73 = thick low mids and a silky top')}${pxCtl(id,'cd',X)}</div>
    <div class="edg"><small>Saturation</small>${pxSel(id,'sat',X,'Circuit',[['','Off'],['tape','Tape'],['triode','Triode tube'],['pentode','Pentode tube'],['trans','Transistor'],['diode','Diode (grit)']],'Saturation circuit: Tape = soft and round, Triode = warm, Pentode = bright, Transistor = hard, Diode = gritty')}${pxCtl(id,'sd',X)}${pxCtl(id,'st',X)}${pxCtl(id,'sdm',X)}</div>
    <p class="edhint">Colour is added after the compressor. Everything here is off until you pick it, and costs nothing while off.</p></div></div>
   <div class="edp" data-p="send"><div class="edk">${sec('[data-sec=send]')}${clone('.mxpan')}</div>
    <div class="edk pro"><div class="edg"><small>Vintage reverb (shared)</small>${pxSel('vv','m',VV,'Era',[['','80s (bright, dense)'],['70s','70s (dark, grainy)'],['now','Now (smooth)']],'Character of the shared vintage reverb')}${pxSel('vv','t',VV,'Space',[['','Plate'],['hall','Hall'],['room','Room'],['chamber','Chamber']],'Type of space')}${pxCtl('vv','d',VV)}</div></div></div>`;
  ed.dataset.tab=tab;
  delete MEL._gr;delete MEL._glr;ed.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ed.hidden=false;box.classList.add('editing');edSync()}

 /* Source: pick a separated song; its stems show up as their own channels (the stems part provides window.__stemSrc) */
 async function fillSrc(){const P=window.__stemSrc,w=box.querySelector('.mxsrc');if(!w)return;if(!P){w.hidden=true;return}let L=[];try{L=await P.list()||[]}catch(e){}const sel=w.querySelector('select');if(document.activeElement===sel)return;sel.innerHTML='<option value="">App (band and drums)</option>'+L.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');sel.value=L.find(x=>x.open)?.id||'';w.hidden=false;srcBtn()}
 const srcBtn=()=>{const b=box.querySelector('[data-srcp]'),P=window.__stemSrc;if(!b||!P)return;let on=false;try{on=!!P.playing()}catch(e){}b.textContent=on?'■':'▶';b.disabled=!box.querySelector('[data-src]')?.value;b.classList.toggle('on',on)};
 window.addEventListener('stemsrc',()=>{if(!box.hidden)fillSrc()});
 function secApply(){let F={};try{F=JSON.parse(localStorage.getItem('pulse16mixsec')||'{}')}catch(e){}['eq','dyn','send','amp'].forEach(k=>box.classList.toggle('fold-'+k,!!F[k]))}
 const showK=el=>{const b=el.parentElement.querySelector('b');if(!b)return;const v=+el.value;if(el.dataset.px){const k=el.dataset.px.slice(el.dataset.px.lastIndexOf(':')+1);b.textContent=pxFmt(k,pxVal(k,v));return}b.textContent=el.dataset.pan!=null?(v===0?'C':v<0?'L'+(-v):'R'+v):el.dataset.eq?(v>0?'+':'')+v+' dB':(el.dataset.cmp||el.dataset.echo)&&!v?'off':v};
 const S1=id=>strips().find(x=>x.id===id);
 /* the drum kit, one channel per drum: level (the drum track's own volume), mute, solo, pan; the meter shows each hit */
 let KITX=localStorage.getItem('pulse16mixkit')==='1';
 const dkdb=v=>{const g=(+v/100)**1.5;return g<=0?'-∞':(20*Math.log10(g)).toFixed(1)};
 function kitGroup(){const D=api.dmx();return `<div class="mxg mxkitg"><small class="mxgl">Drum kit</small><div class="mxgs">${api.drumTracks().map(t=>{const d=D[t.id]||{},id=esc(t.id);
  return `<div class="mx dk${t.used?'':' unused'}" data-dk="${id}" style="--cc:${col('drums')}"><div class="mxt"><i class="led" data-dkled="${t.i}"></i><b class="mxn" title="${esc(t.n)}">${esc(t.n)}</b></div>
   <div class="mxsnd"><small class="mxsub">${t.used?'in this beat':'not in this beat'}</small></div>
   <div class="mxctl"><span class="mxon"></span><button type="button" class="ms m${d.m?' on':''}" data-dkm="${id}" title="Mute ${esc(t.n)}">M</button><button type="button" class="ms s${d.s?' on':''}" data-dks="${id}" title="Solo: hear only this drum (and other soloed drums)">S</button></div>
   <div class="mxfd"><div class="meter" data-dkmeter="${t.i}"><i></i><u></u></div><div class="fdw">${scale(100)}<input type="range" class="vfader" min="0" max="100" value="${t.vol}" data-dkv="${t.i}" aria-label="${esc(t.n)} volume"></div></div>
   <b class="mxdb" data-dkvv="${t.i}">${dkdb(t.vol)} dB</b>
   <div class="mxpan"><label class="mxk pan" title="Pan ${esc(t.n)} left / right (double-click: centre)">Pan<input type="range" min="-100" max="100" step="1" value="${+d.p||0}" data-dkp="${id}"><b>${(+d.p||0)===0?'C':(d.p<0?'L'+(-d.p):'R'+d.p)}</b></label></div>
   <button type="button" class="mxtag" tabindex="-1">${esc(t.n)}</button></div>`}).join('')}</div></div>`}
 function kitMeters(){if(!KITX)return;const now=performance.now();box.querySelectorAll('[data-dkmeter]').forEach(m=>{const i=+m.dataset.dkmeter,h=api.dhit(i),vol=+(box.querySelector(`[data-dkv="${i}"]`)?.value||0);let l=0;if(h&&now>=h.t)l=Math.min(1,h.v*((vol/100)**1.5))*Math.exp(-(now-h.t)/280);
  m.style.setProperty('--h',(l*100).toFixed(1)+'%');m.style.setProperty('--hn',l.toFixed(3));m.style.setProperty('--vu',Math.min(1.06,l*1.05).toFixed(3));m.style.setProperty('--p',(l*100).toFixed(1)+'%');
  const led=box.querySelector(`[data-dkled="${i}"]`);if(led){led.style.setProperty('--l',l.toFixed(2));led.classList.toggle('lit',l>.05)}})}
 /* + Add channel: removed channels come back (and switch on); band members that are off; the song's + Add part */
 function addMenu(btn){box.querySelector('.mxmenu')?.remove();const all=strips();
  const back=all.filter(s=>HIDE.has(s.id)),off=all.filter(s=>!HIDE.has(s.id)&&s.toggle&&s.on&&!s.on()&&!s.ext);
  const it=(id,l,sub)=>`<button type="button" data-addpick="${esc(id)}" style="--cc:${col(id.replace(/^\+/,''))}"><i></i>${esc(l)}${sub?`<small>${esc(sub)}</small>`:''}</button>`;
  let h='';if(back.length)h+=`<small>Bring back</small>`+back.map(s=>it(s.id,s.n,s.g)).join('');
  if(off.length)h+=`<small>Switch on</small>`+off.map(s=>it(s.id,s.n,'is off now')).join('');
  const ga=Object.entries(GADD);if(ga.length)h+=`<small>Song</small>`+ga.map(([g,o])=>it('+'+g,o.label.replace(/^\+\s*/,''),'a copy of the melody on another instrument')).join('');
  if(!h)h='<small>Every channel is in the mixer. Remove one with × to hide it.</small>';
  const m=document.createElement('div');m.className='mxmenu';m.setAttribute('role','menu');m.innerHTML=h;btn.parentElement.append(m);
  const close=e=>{if(!m.contains(e.target)&&e.target!==btn){m.remove();document.removeEventListener('pointerdown',close,true)}};setTimeout(()=>document.addEventListener('pointerdown',close,true))}
 function sync(){if(box.hidden)return;const X=api.mx();strips().forEach(s=>{const r=box.querySelector(`[data-s="${CSS.escape(s.id)}"]`);if(!r)return;
  const t=r.querySelector('[data-tog]');if(t){const on=s.on();t.textContent=on?'On':'Off';t.classList.toggle('on',on);t.setAttribute('aria-pressed',on);r.classList.toggle('off',!on)}
  const sd=r.querySelector('select[data-snd]');if(sd&&document.activeElement!==sd&&q(s.snd)){if(sd.options.length!==q(s.snd).options.length){build();return}sd.value=q(s.snd).value;sd.title=sd.selectedOptions[0]?.textContent||''}
  const sub=r.querySelector('[data-sub]');if(sub)sub.textContent=s.sub?.()||'';
  const v=r.querySelector('[data-vol]');if(v&&document.activeElement!==v){if(s.ext&&!s.vol){v.value=Math.round((s.ext.node.gain?.value??1)*100);r.querySelector('[data-vv]').textContent=(20*Math.log10(Math.max(1e-6,v.value/100))).toFixed(1)+' dB'}else if(q(s.vol)){v.value=q(s.vol).value;r.querySelector('[data-vv]').textContent=(s.id==='kb'||s.id==='osc'||s.pct?v.value+'%':fdb(v.value)+' dB')}}
  (s.fx||[]).forEach(([sel],i)=>{const f=r.querySelector(`[data-fx="${CSS.escape(s.id)}:${i}"]`);if(f&&document.activeElement!==f&&q(sel)){f.value=q(sel).value;showK(f)}});
  const sn=r.querySelector('[data-send]');if(sn&&document.activeElement!==sn&&q(s.send)){sn.value=q(s.send).value;showK(sn)}
  const x=X[s.id]||{};box.querySelectorAll(`[data-mute="${CSS.escape(s.id)}"]`).forEach(b=>b.classList.toggle('on',!!x.mute));box.querySelectorAll(`[data-solo="${CSS.escape(s.id)}"]`).forEach(b=>b.classList.toggle('on',!!x.solo));box.querySelectorAll(`.mxbridge [data-edit="${CSS.escape(s.id)}"]`).forEach(b=>b.closest('.br')?.classList.toggle('off',s.on?!s.on():false))});
  const mv=box.querySelector('[data-vol=master]');if(mv&&document.activeElement!==mv&&q('#master')){mv.value=q('#master').value;box.querySelector('[data-vv=master]').textContent=fdb(mv.value)+' dB'}
  box.querySelectorAll('.mxbridge [data-vol]').forEach(f=>{if(document.activeElement===f)return;const id=f.dataset.vol,t=box.querySelector(`.mxs [data-vol="${CSS.escape(id)}"]`);if(t&&f.value!==t.value)f.value=t.value;const b=box.querySelector(`[data-brv="${CSS.escape(id)}"]`),tb=box.querySelector(`.mxs [data-vv="${CSS.escape(id)}"]`);if(b&&tb&&b.textContent!==tb.textContent)b.textContent=tb.textContent});
  srcBtn();const anySolo=Object.values(X).some(x=>x?.solo);box.classList.toggle('soloing',anySolo);edSync()}
 box.addEventListener('click',e=>{const t=e.target.closest('button,[data-clip]');if(!t)return;
  if(t.dataset.rm!=null){const s=S1(t.dataset.rm);if(!s)return;try{if(s.toggle&&s.on?.())s.toggle()}catch(x){}if(s.ext&&!s.toggle){api.mxSet(s.id,'mute',true)}HIDE.add(s.id);saveHide();if(ED===s.id)ED=null;build();return}
  if(t.dataset.addch!=null){addMenu(t);return}
  if(t.dataset.kitx!=null){KITX=!KITX;localStorage.setItem('pulse16mixkit',KITX?'1':'0');build();return}
  if(t.dataset.dkm!=null||t.dataset.dks!=null){const id=t.dataset.dkm??t.dataset.dks,k=t.dataset.dkm!=null?'m':'s',v=!api.dmx()[id]?.[k];api.dmxSet(id,k,v);t.classList.toggle('on',v);return}
  if(t.dataset.addpick!=null){const id=t.dataset.addpick;box.querySelector('.mxmenu')?.remove();if(id.startsWith('+')){try{GADD[id.slice(1)]?.fn()}catch(x){}return}const s=S1(id);HIDE.delete(id);saveHide();try{if(s?.toggle&&s.on&&!s.on())s.toggle()}catch(x){}if(s?.ext&&api.mx()[id]?.mute){api.mxSet(id,'mute',false);if(EXT[id])EXT[id].off=false}build();return}
  if(t.dataset.gadd!=null){try{GADD[t.dataset.gadd]?.fn()}catch(x){console.warn(x)}return}
  if(t.dataset.sech){const k=t.dataset.sech,F=JSON.parse(localStorage.getItem('pulse16mixsec')||'{}');F[k]=!F[k];localStorage.setItem('pulse16mixsec',JSON.stringify(F));secApply()}else if(t.dataset.fxo){if(!box.classList.contains('full'))close();else full(false);window.__fxFor?.(t.dataset.fxo==='lead'?'harp':t.dataset.fxo)}else if(t.dataset.view){setView(t.dataset.view)}else if(t.dataset.edit){edit(t.dataset.edit)}else if(t.dataset.etab){localStorage.setItem('pulse16edtab',t.dataset.etab);const ed=box.querySelector('.mxed');ed.dataset.tab=t.dataset.etab;ed.querySelectorAll('[data-etab]').forEach(b=>b.classList.toggle('on',b===t));requestAnimationFrame(()=>draw(ED))}else if(t.dataset.eqflat){const id=t.dataset.eqflat;['lo','mid','hi'].forEach(k=>api.mxSet(id,k,0));build()}else if(t.dataset.srcp!=null){const P=window.__stemSrc;if(P){try{P.playing()?P.stop():P.play()}catch(x){}setTimeout(srcBtn,150)}}else if(t.dataset.x!=null)close();else if(t.dataset.full!=null)full(!box.classList.contains('full'));
  else if(t.dataset.clr!=null){Object.keys(api.mx()).forEach(id=>{api.mxSet(id,'mute',false);api.mxSet(id,'solo',false)});Object.values(EXT).forEach(x=>x.off=false);sync()}
  else if(t.dataset.flat!=null){Object.keys(api.mx()).forEach(id=>['lo','mid','hi','pan'].forEach(k=>api.mxSet(id,k,0)));build()}
  else if(t.dataset.tog){S1(t.dataset.tog)?.toggle();setTimeout(sync,60)}
  else if(t.dataset.hear){S1(t.dataset.hear)?.hear?.()}
  else if(t.dataset.mute){const id=t.dataset.mute,v=!api.mx()[id]?.mute;api.mxSet(id,'mute',v);if(EXT[id])EXT[id].off=v;sync()}
  else if(t.dataset.solo){const id=t.dataset.solo;api.mxSet(id,'solo',!api.mx()[id]?.solo);sync()}
  else if(t.dataset.clip!=null){PK.clip=0;t.classList.remove('lit')}});
 box.addEventListener('input',e=>{const el=e.target;if(el.type!=='range')return;const a=[...el.attributes].find(x=>/^data-(eq|cmp|echo|pan|send|fx|vol|px)$/.test(x.name));if(!a)return;box.querySelectorAll(`[${a.name}="${CSS.escape(a.value)}"]`).forEach(t=>{if(t!==el){t.value=el.value;showK(t)}})},true); /* the strip and the editor show the same value */
 box.addEventListener('click',()=>setTimeout(edSync,70));box.addEventListener('input',()=>requestAnimationFrame(edSync));box.addEventListener('change',()=>setTimeout(edSync,90));
 const dkPan=(el)=>{const v=+el.value;api.dmxSet(el.dataset.dkp,'p',v);const b=el.parentElement.querySelector('b');if(b)b.textContent=v===0?'C':v<0?'L'+(-v):'R'+v};
 box.addEventListener('input',e=>{const el=e.target;if(el.dataset.dkv!=null){const i=+el.dataset.dkv;api.dvol(i,+el.value);const b=box.querySelector(`[data-dkvv="${i}"]`);if(b)b.textContent=dkdb(el.value)+' dB'}else if(el.dataset.dkp!=null)dkPan(el)});
 box.addEventListener('dblclick',e=>{const el=e.target.closest('input[data-dkp]');if(el){el.value=0;dkPan(el)}});
 box.addEventListener('dblclick',e=>{const el=e.target.closest('input[type=range]');if(!el||!(el.dataset.eq||el.dataset.pan!=null||el.dataset.cmp||el.dataset.echo||el.dataset.px))return;el.value=el.dataset.px?pxPos(el.dataset.px.slice(el.dataset.px.lastIndexOf(':')+1),0):0;el.dispatchEvent(new Event('input',{bubbles:true}))});
 box.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.vol==='master'){set('#master',el.value);box.querySelector('[data-vv=master]').textContent=fdb(el.value)+' dB'}
  else if(el.dataset.vol){const s=S1(el.dataset.vol);if(s?.ext&&!s.vol){s.ext.node.gain?.setTargetAtTime(el.value/100,api.ctx().currentTime,.02)}else if(s)set(s.vol,el.value);sync()}
  else if(el.dataset.fx){const [id,i]=el.dataset.fx.split(':');set(S1(id).fx[+i][0],el.value);showK(el)}
  else if(el.dataset.send){set(S1(el.dataset.send).send,el.value);showK(el)}
  else if(el.dataset.eq){const [id,k]=el.dataset.eq.split(':');api.mxSet(id,k,+el.value);showK(el)}
  else if(el.dataset.pan!=null){api.mxSet(el.dataset.pan,'pan',+el.value);showK(el)}
  else if(el.dataset.cmp){api.mxSet(el.dataset.cmp,'comp',+el.value);showK(el)}
  else if(el.dataset.echo){api.mxSet(el.dataset.echo,'echo',+el.value);showK(el)}
  else if(el.dataset.px){const p=el.dataset.px,i=p.lastIndexOf(':'),k=p.slice(i+1),v=pxVal(k,el.value);api.mxSet(p.slice(0,i),k,v);box.querySelectorAll(`[data-px="${CSS.escape(p)}"]`).forEach(t=>{const b=t.parentElement.querySelector('b');if(b)b.textContent=pxFmt(k,v)})}});
 box.addEventListener('change',async e=>{const el=e.target;if(el.dataset.swp!=null){api.mxSet('drums','swp',el.value);return}
  if(el.dataset.pxs){const p=el.dataset.pxs,i=p.lastIndexOf(':'),id=p.slice(0,i),k=p.slice(i+1);api.mxSet(id,k,el.value);
   if(k==='cs'){const c=CHAR.find(x=>x[0]===el.value)?.[2]||{};['ca','cr','ck','cq'].forEach(n=>api.mxSet(id,n,c[n]||0));if(!+api.mx()[id]?.comp){api.mxSet(id,'comp',30);box.querySelectorAll(`[data-cmp="${CSS.escape(id)}"]`).forEach(t=>{t.value=30;showK(t)})}}
   if(ED&&k==='cs')edit(ED,true);return} /* a choice can change other values: redraw the editor */if(el.dataset.src!=null){const P=window.__stemSrc;if(P){try{await P.pick(el.value||null)}catch(x){}build()}return}if(el.dataset.snd){const s=S1(el.dataset.snd);set(s.snd,el.value);setTimeout(sync,80);
   /* hear the new sound at once, as everywhere else in the app (band channels already audition through their own list) */
   if(s.id==='drums')setTimeout(()=>q('#dkitTry')?.click(),60);else if(s.id==='kb'){const b={lead:'harp',piano:'ep',guitar:'gtr',bass:'bass',choir:'vox'}[el.value];if(b)setTimeout(()=>q(`[data-ba="${b}"]`)?.click(),60)}}});
 /* meters: peak level with a hold line, per strip; the master in stereo with a clip light */
 const AN={},PK={clip:0},SMV={},SMT={},LV={};let raf=0;const buf=new Float32Array(1024);
 function level(id,node){const ac=api.ctx();if(!ac||!node)return null;if(!AN[id]||AN[id].src!==node){try{const an=ac.createAnalyser();an.fftSize=1024;node.connect(an);AN[id]={an,src:node}}catch(e){return null}}
  AN[id].an.getFloatTimeDomainData(buf);let e=0,p=0;for(let i=0;i<buf.length;i++){const x=buf[i];e+=x*x;const a=x<0?-x:x;if(a>p)p=a}return {rms:10*Math.log10(e/buf.length+1e-12),pk:20*Math.log10(p+1e-9),p}}
 let split=null;
 /* the meters let go of the sound when the mixer closes: a connected analyser makes the audio thread compute its channel all the time, even when nothing is shown */
 function unmeter(){const keep=new Set(['drums',...api.band().map(x=>x.id)]);for(const [id,a] of Object.entries(AN)){if(keep.has(id))continue;try{a.src.disconnect(a.an)}catch(e){}delete AN[id]}if(split){try{api.master().disconnect(split)}catch(e){}try{split.disconnect()}catch(e){}split=null}}
 const MEL={},LEL={};let lastM=0;
 function meters(){const ac=api.ctx();if(!ac||box.hidden){raf=0;return}const nowF=performance.now();if(nowF-lastM<32){raf=requestAnimationFrame(meters);return}lastM=nowF; /* about 30 meter updates a second: smooth to the eye, light on the audio */const taps={...api.taps()};Object.values(EXT).forEach(x=>taps[x.id]=api.mxChain(x.id)?.out);
  if(!split&&api.master()){split=ac.createChannelSplitter(2);api.master().connect(split);['L','R'].forEach((k,i)=>{const g=ac.createGain();split.connect(g,i);split['_'+k]=g})}
  if(split){taps.L=split._L;taps.R=split._R}
  const now=performance.now();
  kitMeters();
  for(const [id,node] of Object.entries(taps)){const l=level(id,node);if(!l)continue;
   const led=LEL[id]!==undefined?LEL[id]:(LEL[id]=box.querySelector(`[data-led="${CSS.escape(id)}"]`));if(led){const k=LV[id]=Math.max(Math.max(0,Math.min(1,(l.rms+60)/50)),(LV[id]||0)-.02);led.style.setProperty('--l',k.toFixed(2));led.classList.toggle('lit',k>.05)}
   const ms=MEL[id]||(MEL[id]=[...box.querySelectorAll(`[data-meter="${CSS.escape(id)}"]`)]);if(ms.length){const m={style:{setProperty:(k,v)=>ms.forEach(x=>x.style.setProperty(k,v))},classList:{toggle:(c,o)=>ms.forEach(x=>x.classList.toggle(c,o))}};const raw=Math.max(0,Math.min(100,(l.pk+60)/60*100)),sm=SMV[id]??0,dt=Math.min(100,now-(SMT[id]||now));SMT[id]=now;const h=SMV[id]=raw>sm?sm+(raw-sm)*.5:Math.max(raw,sm-dt*.03),H=PK[id]||{v:0,t:0}; /* calm meter: quick rise, falls about 18 dB a second, like a studio peak meter */if(h>=H.v){H.v=h;H.t=now}else if(now-H.t>1200)H.v=Math.max(h,H.v-1.2);PK[id]=H;m.style.setProperty('--h',h.toFixed(1)+'%');m.style.setProperty('--hn',(h/100).toFixed(3));m.style.setProperty('--vu',Math.min(1.06,10**((h*.6-60+14)/20)/1.4125).toFixed(3)); /* needle position on a real VU scale (0 VU = -14 dBFS, +3 VU at full right) */m.style.setProperty('--p',H.v.toFixed(1)+'%');m.classList.toggle('hot',l.pk>-3)}
   if((id==='L'||id==='R')&&l.p>=.999){PK.clip=1;box.querySelector('[data-clip]')?.classList.add('lit')}}
  (MEL._gr||(MEL._gr=[...box.querySelectorAll('[data-gr]')])).forEach(g=>{const r=(api.mx()[g.dataset.gr]?.comp?api.gr?.(g.dataset.gr):0)||0;const t=r<-.5?r.toFixed(0):'';if(g.textContent!==t)g.textContent=t});(MEL._glr||(MEL._glr=[...box.querySelectorAll('[data-glr]')])).forEach(g=>{const r=(+api.mx()[g.dataset.glr]?.gl>0?api.glr?.(g.dataset.glr):0)||0;const t=r<-.5?r.toFixed(1)+' dB':'';if(g.textContent!==t)g.textContent=t});const pe=box.querySelector('[data-peak]');if(pe&&PK.L&&PK.R){const v=Math.max(PK.L.v,PK.R.v)/100*60-60,t='peak '+(v<=-59?'-∞':v.toFixed(1))+' dB';if(pe.textContent!==t)pe.textContent=t} /* text only rewritten when it changes: less layout work per frame */
  raf=requestAnimationFrame(meters)}
 /* activity lights on the page itself: a band player's name and the Drums header glow while they sound */
 setInterval(()=>{if(document.hidden||!document.body.classList.contains('metal')||!api.ctx())return;const taps=api.taps();
  const T=performance.now(),act=(el,id,l)=>{if(!el)return;if(l&&l.rms>-58)ACT[id]=T;el.classList.toggle('act',T-(ACT[id]||0)<400)}; /* stays lit 0.4 s after the sound, so it does not flicker */
  api.band().forEach(b=>act(q(`.name[data-ba="${b.id}"]`),b.id,level(b.id,taps[b.id])));
  act(q('[data-mod=drums] .mh'),'drums',level('drums',taps.drums))},90);const ACT={};
 let tick=0;
 function full(on,real=true){box.classList.toggle('full',on);if(real){try{if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})}catch(e){}} /* real browser full screen too, so the mixer fills the whole monitor */document.body.classList.toggle('mxfull',on);if(!box.hidden)localStorage.setItem('pulse16mixfull',on?'1':'0');const b=box.querySelector('[data-full]');if(b)b.textContent=on?'⤡ Smaller':'⤢ Full screen'}
 function open(){box.hidden=false;btn.classList.add('on');btn.setAttribute('aria-pressed','true');localStorage.setItem('pulse16mixer','1');build();full(localStorage.getItem('pulse16mixfull')==='1',false);clearInterval(tick);tick=setInterval(sync,400);if(!raf)raf=requestAnimationFrame(meters)}
 function close(){box.hidden=true;unmeter();if(box.classList.contains('full')&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});box.classList.remove('full');document.body.classList.remove('mxfull');btn.classList.remove('on');btn.setAttribute('aria-pressed','false');localStorage.setItem('pulse16mixer','0');clearInterval(tick)}
 btn.addEventListener('click',()=>box.hidden?open():close());
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&box.classList.contains('full'))full(false,false)}); /* Esc out of browser full screen: the mixer gets smaller too */
 box.addEventListener('dblclick',e=>{if(e.target.closest('.mxh>b'))full(!box.classList.contains('full'))});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden){if(box.dataset.view==='edit')setView('mix');else close()}});
 if(localStorage.getItem('pulse16mixer')==='1')setTimeout(open,800);
 /* other parts of the app add their own channels here */
 const M={open,close,toggle:()=>box.hidden?open():close(),full,
  addStrip({id,name,node,dest,group,vol,snd,pct}){if(!id||!node)return;const ch=api.mxChain(id),o=EXT[id];if(!o||o.node!==node){if(o)try{o.node.disconnect(ch.in)}catch(e){}try{node.disconnect()}catch(e){}node.connect(ch.in)}if(!o||o.dest!==dest){try{ch.out.disconnect()}catch(e){}ch.out.connect(dest||api.out());if(ch.es)ch.out.connect(ch.es);if(ch.vs)ch.out.connect(ch.vs)}EXT[id]={id,name:name||o?.name||id,node,dest,group:group||o?.group,vol,snd,pct,off:!!api.mx()[id]?.mute};if(!box.hidden)build()}, /* idempotent by id: a second call only updates name/dest; silent nodes keep their strip */
  groupAdd(g,o){if(o)GADD[g]=o;else delete GADD[g];if(!box.hidden)build()},
  unhide(id){HIDE.delete(id);saveHide();if(!box.hidden)build()},
  removeStrip(id){const x=EXT[id];if(!x)return;delete EXT[id];if(!box.hidden)build()}};
 window.__mixer=M;return M}

// What the red Play button starts (Dary, Dec 27 2026: "jag vill kunna välja vad som spelas mixer etc" and "som default är det bra om ... den följer med och
// växlar till det fönster som är aktivt"). One picker beside Play (and in the floating transport): "Active window" follows the open tab, the mixer or the
// Timeline, whichever you used last; or one thing that Play always starts, whatever is open. Space does the same as Play everywhere.
// Nothing here makes sound: every choice presses the Play that already exists for it. Changing the choice while something plays switches at once.
const KEY='pulse16playwhat',$=id=>document.getElementById(id),ok=f=>{try{return f()}catch(e){return null}};
const WINS=[['mixer','mixer'],['timeline','timeline']];
export function initPlayWhat(api){ /* api: {S(), start(bar), timeline(), playing(), stopAll(), say(text)} */
 const tab=()=>document.querySelector('nav.tabs [data-tab].on')?.dataset.tab||'studio',on=id=>!!$(id)?.classList.contains('on'),live=()=>!!ok(()=>window.__live?.on);
 const songName=()=>ok(()=>window.__songName?.())||'the song',songIn=()=>!!ok(()=>window.__songUses?.())&&!$('songPlay')?.disabled,cue=()=>!!ok(()=>window.__songFile?.film?.()),ownVox=()=>window.__p16last==='song'&&!!ok(()=>window.__songVox?.own?.());
 const steps=()=>Object.keys(api.S().smp?.pat||{}).length>0,desk=()=>{const b=$('flPlay');return b&&!b.disabled?()=>b.click():(d=>d&&(()=>d.play()))([...(window.__p16desks||[])].find(d=>ok(()=>d.ready())))};
 const band=()=>({k:'band',name:live()?'Live':'band and drums',play:()=>api.start()}),song=()=>({k:'song',name:songName(),play:()=>$('songPlay').click()});
 const inMixer=()=>songIn()&&(!!ok(()=>window.__mixer?.song?.())||window.__p16last==='song');
 const tlSong=()=>songIn()&&ok(()=>window.__timeline.shows())==='song';
 /* what each choice is: label, whether there is anything to play, why not, and how it starts */
 const SRC={
  mixer:{n:'Mixer',sub:()=>inMixer()?songName():live()?'Live':'band and drums',play:()=>(inMixer()?song():band()).play()},
  band:{n:'Band and drums',play:()=>{if(live())window.__live.setOn(false);api.start()}}, /* the band itself, not Live's grid */
  timeline:{n:'Timeline',sub:()=>tlSong()?songName():'',play:()=>{if(tlSong()){song().play();return}const S=api.S();if(live())window.__live.setOn(false);if(S.tl&&!S.tl.on){S.tl.on=true;ok(()=>window.__timeline?.render())}api.timeline()}},
  song:{n:'Song',sub:songName,has:songIn,no:'none open',play:()=>song().play()},
  film:{n:'Film music',has:cue,no:'no music written yet',play:()=>$('fmPlay').click()},
  sampler:{n:'Sampler alone',has:steps,no:'no steps yet',play:()=>$('sdHear').click()},
  live:{n:'Live',has:()=>!!window.__live,no:'not ready',play:()=>{window.__live.setOn(true);api.start()}},
  remix:{n:'Remix',has:()=>!!desk(),no:'no song split yet',play:()=>desk()?.()},
  voice:{n:'Voices',has:()=>!!ok(()=>window.__voiceMix.has()),no:'none imported',play:()=>$('vmPlay').click()},
  rec:{n:'Separated song',has:()=>!!ok(()=>window.__stemSrc?.current?.()),no:'none open',play:()=>window.__stemSrc.play()},
  /* the two synth machines: by hand only, so these are never kept to the next start (see tools/no-synth-check.mjs) */
  vd:{n:'Drum machine alone',has:()=>!!$('vdPlay'),once:true,play:()=>$('vdPlay').click()},
  stk:{n:'Synth tracks alone',has:()=>!!$('stkPlay'),once:true,play:()=>$('stkPlay').click()}};
 let pick=ok(()=>localStorage.getItem(KEY))||'auto';if(!SRC[pick]||SRC[pick].once)pick='auto';
 const can=k=>!SRC[k].has||!!SRC[k].has();
 /* the active window: an open Timeline, the mixer when it was opened or clicked last, else the open tab */
 let act='tab',seenTab='';const seen={};
 const look=()=>{const t=tab();if(t!==seenTab){seenTab=t;act='tab'}for(const [k,id] of WINS){const e=$(id),o=!!e&&!e.hidden;if(o&&!seen[k])act=k;else if(!o&&act===k)act='tab';seen[k]=o}};
 document.addEventListener('pointerdown',e=>{const t=e.target;if(!t?.closest)return;look();const w=WINS.find(([,id])=>t.closest('#'+id));if(w)act=w[0];else if(t.closest('.case')&&!t.closest('.top'))act='tab';paint()},true);
 function ofTab(){const t=tab(),mix=act==='mixer';
  if(t==='song'&&songIn())return song();
  if(t==='film'&&cue())return {k:'song',name:'Film music',play:SRC.film.play};
  if(t==='flow'){const p=desk();if(p&&!$('flPlay')?.disabled)return {k:'desk',name:'Remix',play:p}}
  if(t==='voice'&&!mix&&can('voice'))return {k:'voice',name:'Voices',play:SRC.voice.play};
  if(t==='rec'&&can('rec'))return {k:'src',name:'Separated song',play:SRC.rec.play};
  if(t==='sampler'&&!mix&&steps()&&!api.S().smp.on)return {k:'smp',name:'Sampler',play:SRC.sampler.play}; /* with "Play with the song" on, the pads play along with the band instead */
  if(t==='live')return {k:'band',name:'Live',play:SRC.live.play};
  if(songIn()&&ownVox())return song(); /* a song with your own vocals stays what Play plays, also after changes in the mixer or on another tab, until the band is started on its own (Dary, Dec 26: "behåll sångstämma även om jag ändrar instrument") */
  if(t==='film'&&!mix&&$('fmPlay'))return {k:'song',name:'Film music',play:SRC.film.play}; /* writes the music first, as the tab's own Play */
  return band()}
 function auto(){look();const ow=ok(()=>window.__p16owner?.());if(ow)return ow; /* an open window that holds the work (the WAV guide's backing) */
  if(act==='mixer'&&songIn()&&ok(()=>window.__mixer?.song?.()))return song();
  if(seen.timeline){const o=ok(()=>window.__timeline.owner());return o&&o!=='band'?o:{k:'band',name:'Timeline',play:()=>api.timeline()}} /* an open Timeline is what Play plays, also after a click or another tab behind it: the loaded song it shows, or your own band (Dary, Dec 27: "om timeline är aktivt spelar den inte upp midi spåret") */
  return ofTab()}
 const label=k=>{const s=SRC[k],x=s.sub?.();return !can(k)?`${s.n} (${s.no})`:x?`${s.n}: ${x}`:s.n};
 const owner=()=>pick!=='auto'&&can(pick)?{k:pick,name:label(pick),play:SRC[pick].play}:auto();
 /* the picker, one beside Play and one in the floating transport; both show the same */
 const TIP='What Play and Space start. Active window: the tab, mixer or Timeline you are working in. Or pick one thing that Play always starts. Changing it while music plays switches at once';
 const SEL=new Set();let shown='';
 function paint(){const a=auto().name,L=[['auto','Active window: '+a,true],...Object.keys(SRC).map(k=>{const c=can(k);return [k,label(k)+(!c&&k===pick?', plays '+a:''),c]})],sig=pick+JSON.stringify(L);if(sig===shown)return;shown=sig;
  for(const s of SEL){if(s.options.length!==L.length)s.innerHTML=L.map(([v])=>`<option value="${v}"></option>`).join('');L.forEach(([v,t,c],i)=>{const o=s.options[i];if(o.textContent!==t)o.textContent=t;const d=!c&&v!==pick;if(o.disabled!==d)o.disabled=d});if(s.value!==pick)s.value=pick;s.title=TIP}}
 function set(k){if(k!=='auto'&&!SRC[k])return;const was=api.playing();if(was)api.stopAll();pick=k;ok(()=>localStorage.setItem(KEY,k!=='auto'&&SRC[k].once?'auto':k));shown='';paint();if(was)owner().play()}
 const add=s=>{SEL.add(s);s.addEventListener('change',()=>{set(s.value);s.blur()});shown='';paint();return s}; /* blur: Space is Play again right after a choice */
 const l=document.createElement('label');l.className='pwhat';l.innerHTML='<span>Play starts</span><select id="playWhat" aria-label="What Play starts"></select>';$('play').after(l);add(l.querySelector('select'));
 setInterval(paint,500);
 return {owner,add,set,get:()=>pick,paint,
  /* what else is playing on its own: Play stops the sampler always, the synth machines when they are what Play started (else they go on together with the band, as before) */
  extra:()=>[{k:'voice',on:()=>on('vmPlay'),stop:()=>{if(on('vmPlay'))$('vmPlay').click()}},{k:'smp',on:()=>!!window.__sampler?.state?.().own,stop:()=>$('sdHear').click()},...(pick==='vd'||pick==='stk'?['vdPlay','stkPlay'].map(id=>({k:id,on:()=>on(id),stop:()=>{if(on(id))$(id).click()}})):[])],
  liveSpace:()=>owner().name==='Live'}} /* Space on the Live tab is Live's own key only when Live is what Play starts: not with the Timeline open over it, or another choice */

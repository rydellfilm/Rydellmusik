/* The lead melody as sheet music (Dary, Dec 22: "låt mig om lead se melodin i noter med möjlighet att redigera med nya noter eller att spela med klaviaturen").
   A floating window on the same notes as the piano roll (S.roll[loop].harp: {s: bar*16+step, m: midi, d: length in 16ths, v, b: bend, L: bars}).
   - nothing written yet: shows what the band plays; the first change makes a copy of it, which then is yours
   - click the staff = new note, drag a note = move it, arrows / Delete = change it
   - Write with the keyboard: every key you play becomes the next note. Record: play in time with the band
   - five melodies for the genre that plays now, on the chords that play now (src/melodies.js)
   Note shapes: abcjs (MIT, Paul Rosen and Gregory Dyke). */
import GL from 'abcjs/src/write/creation/glyphs.js';
import {mkWin} from './polish.js';
import './notes.css';
import {MEL,family,realise} from './melodies.js';
const mod=(a,n)=>((a%n)+n)%n,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NAT=[0,2,4,5,7,9,11],LET='CDEFGAB';
/* spelling: the letter comes from the note's place in the key, so B flat in F is a B flat and not an A sharp */
const FIFTHS=[0,-5,2,-3,4,-1,6,1,-4,3,-2,5],TMAJ=[0,1,1,2,2,3,3,4,5,5,6,6],TMIN=[0,0,1,2,2,3,3,4,4,5,6,6];
const DMAJ=[0,0,1,2,2,3,3,4,5,5,6,6],DMIN=[0,1,1,2,2,3,4,4,5,5,6,6];
export function keyInfo(key,minor){const f=minor?(key===3?-6:FIFTHS[mod(key+3,12)]):FIFTHS[key],alt=Array(7).fill(0),sh=[3,0,4,1,5,2,6];
 if(f>0)for(let i=0;i<f;i++)alt[sh[i]]=1;else for(let i=0;i<-f;i++)alt[sh[6-i]]=-1;
 return {key,minor,f,alt,ton:(minor?TMIN:TMAJ)[key]}}
/* midi -> {p: place on the staff (7 per octave, middle C = 28), a: -2..2 sharps} */
export function spell(m,K){const deg=(K.minor?DMIN:DMAJ)[mod(m-K.key,12)];let l=mod(K.ton+deg,7),a=mod(m-NAT[l]+6,12)-6;
 if(Math.abs(a)>1){l=mod(l+Math.sign(a),7);a=mod(m-NAT[l]+6,12)-6} /* no double sharps or flats: easier to read */
 return {p:7*(Math.round((m-a-NAT[l])/12)-1)+l,a}}
export const pitchAt=(p,K)=>{const l=mod(p,7);return 12*(Math.floor(p/7)+1)+NAT[l]+K.alt[l]};
/* one length into lengths that can be written, tied together; at = where in the bar it starts */
export function split(at,len,rest){const o=[];while(len>0){const r=4-at%4;let v;
  if(at%4===0)v=[16,12,8,6,4,3,2,1].find(x=>x<=len&&(x<8||at%(x===12?4:x)===0||x===8)&&(!rest||x<=4||at%8===0));
  else if(at%4===2&&len>=4&&!rest)v=4;else v=Math.min(len,r);
  if(rest&&(v===3||v===6||v===12))v=v===12?8:v===6?4:2;
  o.push([at,v]);at+=v;len-=v}return o}
/* notes -> bars of written events (absolute steps, bl per bar) */
export function engrave(notes,bars,bl){const T=bars*bl,G=new Map();
 for(const n of notes){const b=Math.floor(n.s/16),st=n.s-b*16;if(st>=bl||b>=bars||b<0)continue;let q=Math.floor(st+1e-6);const f=st-q;if(f>.01)q=q-q%4+(st%4>=2.3?2:st%4>=1?Math.round(st%4):0); /* a triplet's place is written as the straight eighth the swing starts from */
  const a=b*bl+q;if(!G.has(a))G.set(a,[]);G.get(a).push(n)}
 const on=[...G.keys()].sort((a,b)=>a-b),out=Array.from({length:bars},()=>[]);
 const put=(a,len,ns)=>{let first=true;while(len>0){const b=Math.floor(a/bl),at=a-b*bl,here=Math.min(len,bl-at),S=!ns&&here===bl?[[0,bl]]:split(at,here,!ns);S.forEach(([x,v],i)=>{out[b].push({at:x,v,ns,tie:!!ns&&(i<S.length-1||len>here),cont:!first,full:!ns&&here===bl});first=false});a+=here;len-=here}};
 let pos=0;on.forEach((a,i)=>{const nx=on[i+1]??T,ns=G.get(a),d=Math.max(...ns.map(n=>n.d)),room=nx-a;if(a>pos)put(pos,a-pos,null);
  let len=Math.max(1,Math.round(d));if(d%1&&room-len<=Math.max(1,room*.25))len=room;len=Math.min(len,room);put(a,len,ns);pos=a+len}); /* the band lets go of a note a little early: written as the full note */
 if(pos<T)put(pos,T-pos,null);return out}

export function initNotes(A){
 const $=id=>document.getElementById(id),P=window.__p16,NT=P.notes,S=()=>A.S(),K0=1.55,ST=3.1;
 let X=null,val=4,dot=false,sel=null,cur=0,write=false,want=0,geo=null,drag=null,sig='',raf=0,timer=0,hover=null,msg='';
 const own=()=>S().roll?.[S().cur]?.harp||[],blank=()=>NT.blank()===S().cur,bl=()=>A.BL(),len=()=>val*(dot?1.5:1);
 const abs=n=>Math.floor(n.s/16)*bl()+n.s%16,toS=a=>Math.floor(a/bl())*16+a%bl();
 const auto=()=>{const n=NT.cycle();return n<=4?(n===3?12:4):[8,12,16].find(v=>v%n===0)||[8,12,16].find(v=>v>=n)||4};
 const bars=()=>own().length?NT.len(own()):want||auto();
 const lbar=b=>b+(window.__live?.on?window.__live.base():0); /* Live: bar 1 here is the first bar of the row that plays */
 const bandNotes=()=>{const o=[];for(let b=0;b<bars();b++)((P.bandPlain||P.bandBar)(lbar(b)).ev.harp||[]).forEach(e=>e.n.forEach(m=>o.push({s:b*16+e.s,m,d:Math.max(.5,e.d),v:e.v,...(e.bend?{b:e.bend}:{})})));return o};
 const shown=()=>own().length?own():blank()?[]:bandNotes();
 const say=t=>{msg=t;const e=$('nwMsg');if(e)e.textContent=t};
 const leadOn=()=>{const s=S();if(!s.band)$('bandOn')?.click();if(!S().bon.harp)document.querySelector('#players [data-bo="harp"]')?.click()};
 function setNotes(N,L=bars()){const s=S();s.roll=s.roll||{};const R=s.roll[s.cur]=s.roll[s.cur]||{};N.sort((a,b)=>a.s-b.s||a.m-b.m);N.forEach(n=>{if(L>4)n.L=L;else delete n.L});R.harp=N;NT.blank(N.length?-1:s.cur);want=L;A.refresh();A.save();A.rollDraw();paint()} /* the last note taken away leaves an empty sheet, not the band's melody */
 /* every change goes through here: the band's melody becomes yours first. i = the note's number in what was shown */
 function edit(fn){const L=bars(),was=own().length?null:blank()?[]:bandNotes(),N=was||own().slice(),i=sel?(was?shownIdx(sel,was):N.indexOf(sel)):-1;sel=i>=0?N[i]:null;const r=fn(N)||N;leadOn();setNotes(r,L)}
 const shownIdx=(n,L)=>L.findIndex(x=>x.s===n.s&&x.m===n.m);
 const hear=m=>{const c=A.ctx();if(A.playing())return;A.playEv('harp',A.E(0,[m],2,.7),c.currentTime+.02)};
 const trim=(N,a,d,keep)=>{for(const n of N){if(n===keep)continue;const x=abs(n);if(x<a&&x+n.d>a)n.d=Math.max(.5,a-x)}}; /* one voice: a note stops where the next begins */
 const room=(N,n)=>{const a=abs(n),nx=Math.min(bars()*bl(),...N.filter(o=>o!==n&&abs(o)>a+.01).map(abs));return nx-a};

 /* ---------- drawing ---------- */
 const path=(x,y,g,c='',z=1)=>`<path class="${c}" d="${GL.getPathForSymbol(x,y,g,z,z).map(a=>a.join(" ")).join("")}"/>`;
 function paint(){const box=$('nwSheet');if(!box||X.W.hidden)return;const s=S(),B=bl(),L=bars(),mine=own().length>0,N=shown(),K=keyInfo(s.key,NT.minor());if(sel&&!N.includes(sel)){const i=shownIdx(sel,N);sel=i>=0?N[i]:null}
  const sp=N.map(n=>spell(n.m,K).p).sort((a,b)=>a-b),med=sp.length?sp[sp.length>>1]:34,ott=drag?geo.ott:med>=43?1:med<=26?-1:0;
  const lo=Math.min(28,...sp.map(p=>p-7*ott)),hi=Math.max(40,...sp.map(p=>p-7*ott)),top=drag?geo.top:20+(hi-38)*ST+14,bot=drag?geo.bot:Math.max(26,(30-lo)*ST+20),H=top+8*ST+bot;
  const W=Math.max(320,box.clientWidth-2)/K0,left=30+Math.abs(K.f)*6.5+(ott?4:0),unit=B*6.4+20,per=[4,2,1].find(n=>n<=L&&(W-left-22)/n>=unit)||1,rows=Math.ceil(L/per),bw=(W-left-22)/per;
  geo={W,H,top,bot,left,bw,per,rows,ott,K,B,L};
  const Y=(row,p)=>row*H+top+(38-(p-7*ott))*ST,XX=(bar,st)=>left+(bar%per)*bw+(bar<per&&bar%per===0?22:11)+(st/B)*(bw-(bar<per&&bar%per===0?26:15));geo.XX=XX;geo.Y=Y;
  const ev=engrave(N,L,B),o=[],hits=[];
  for(let r=0;r<rows;r++){const y0=r*H+top,nb=Math.min(per,L-r*per),x1=left+nb*bw;
   for(let i=0;i<5;i++)o.push(`<path class="ln" d="M4 ${y0+i*2*ST}H${x1}"/>`);
   o.push(path(6,y0+6*ST,'clefs.G'));if(ott)o.push(`<text class="ott" x="14" y="${ott>0?y0-13:y0+8*ST+17}">8</text>`);
   {const pos=K.f>0?[38,35,39,36,33,37,34]:[34,37,33,36,32,35,31],n=Math.abs(K.f);for(let i=0;i<n;i++)o.push(path(27+i*6.5,y0+(38-pos[i])*ST,K.f>0?'accidentals.sharp':'accidentals.flat'))}
   if(r===0)o.push(path(left+3,y0+2*ST+3,B===12?'3':'4'),path(left+3,y0+6*ST+3,'4'));
   for(let b=0;b<nb;b++){const x=left+(b+1)*bw,last=r*per+b===L-1;o.push(`<path class="bl" d="M${last?x-3:x} ${y0}V${y0+8*ST}"/>`);if(last)o.push(`<path class="bl2" d="M${x} ${y0}V${y0+8*ST}"/>`);
    o.push(`<text class="ch" x="${XX(r*per+b,0)-3}" y="${r*H+11}">${esc(P.chordOf(lbar(r*per+b))||'')}</text><text class="bn" x="${left+b*bw+(b?3:0)}" y="${y0-3}">${r*per+b+1}</text>`)}}
  let tie=null;
  ev.forEach((E,b)=>{const row=Math.floor(b/per),acc={},dr=[];
   E.forEach(e=>{const x=e.full?(XX(b,0)+XX(b,B))/2-8:XX(b,e.at),base=e.v===12||e.v===6||e.v===3?e.v/1.5:e.v,dt=base!==e.v;
    if(!e.ns){const g=e.full||base===16?'rests.whole':base===8?'rests.half':base===4?'rests.quarter':base===2?'rests.8th':'rests.16th';o.push(path(x,Y(row,(g==='rests.whole'?36:34)+7*ott),g,'rs'));dr.push(null);tie=null;return}
    const hd=base>=16?'noteheads.whole':base===8?'noteheads.half':'noteheads.quarter',H0=e.ns.map(n=>({n,...spell(n.m,K)})).sort((a,b)=>a.p-b.p),col=e.ns.includes(sel)?'nt sel':'nt';
    const D={x,e,base,row,b,lo:H0[0].p-7*ott,hi:H0.at(-1).p-7*ott,w:GL.getSymbolWidth(hd),sel:e.ns.includes(sel)};
    H0.forEach((h,i)=>{const y=Y(row,h.p),q=h.p-7*ott,off=i&&h.p-H0[i-1].p===1&&!H0[i-1].off?D.w-1:0;h.off=off;const c=h.n===sel?'nt sel':'nt';
     for(let l=28;l>=q;l-=2)o.push(`<path class="ln" d="M${x-3} ${Y(row,l+7*ott)}h${D.w+6}"/>`);for(let l=40;l<=q;l+=2)o.push(`<path class="ln" d="M${x-3} ${Y(row,l+7*ott)}h${D.w+6}"/>`);
     const known=acc[h.p]??K.alt[mod(h.p,7)];if(!e.cont&&known!==h.a){acc[h.p]=h.a;o.push(path(x-(h.a?7.4:6.6),y,h.a===1?'accidentals.sharp':h.a===-1?'accidentals.flat':'accidentals.nat',c,.85))}
     o.push(path(x+off,y,hd,c));if(dt)o.push(`<circle class="${c}" cx="${x+D.w+4+off}" cy="${y-(q%2===0?ST:0)}" r="1.6"/>`);
     if(h.n.b&&!e.cont)o.push(`<text class="bd" x="${x+D.w}" y="${y-7}">${h.n.b===2?'↑1':'↑½'}</text>`);
     if(e.cont&&tie){const f=tie.find(t=>t.p===h.p);if(f){const up=q>=34?-1:1,yy=y+up*5,sameRow=f.row===row,xa=sameRow?f.x+f.w-1:left+2,xb=x+1;o.push(`<path class="ti" d="M${xa} ${yy}Q${(xa+xb)/2} ${yy+up*5} ${xb} ${yy}Q${(xa+xb)/2} ${yy+up*3.6} ${xa} ${yy}"/>`)}}
     hits.push({n:h.n,x:x+off+D.w/2,y})});
    tie=e.tie?H0.map(h=>({p:h.p,x,w:D.w,row})):null;dr.push(base<16?D:null)});
   /* stems, flags and beams, one group per beat */
   let g=[];const flush=()=>{if(!g.length)return;const gg=g;g=[];const mid=(Math.min(...gg.map(d=>d.lo))+Math.max(...gg.map(d=>d.hi)))/2,up=mid<34,sx=d=>up?d.x+d.w-.4:d.x+.4,y=q=>Y(gg[0].row,q+7*ott),c=d=>d.sel?'st sel':'st';
     if(gg.length===1){const d=gg[0],tip=up?Math.min(y(d.hi)-7*ST,y(34)):Math.max(y(d.lo)+7*ST,y(34));o.push(`<path class="${c(d)}" d="M${sx(d)} ${y(up?d.lo:d.hi)}V${tip}"/>`);if(d.base<4)o.push(path(sx(d)-(up?.2:.4),tip,`flags.${up?'u':'d'}${d.base===2?'8th':'16th'}`,d.sel?'nt sel':'nt'));return}
     const a=gg[0],z=gg.at(-1);let ya=up?y(a.hi)-7*ST:y(a.lo)+7*ST,yz=up?y(z.hi)-7*ST:y(z.lo)+7*ST;const sl=Math.max(-6,Math.min(6,yz-ya));yz=ya+sl;
     const at=d=>ya+(yz-ya)*(sx(d)-sx(a))/((sx(z)-sx(a))||1);let sh=0;gg.forEach(d=>{const need=up?y(d.hi)-6*ST:y(d.lo)+6*ST;sh=up?Math.min(sh,need-at(d)):Math.max(sh,need-at(d))});ya+=sh;yz+=sh;
     const beam=(x1,x2,k)=>{const f=x=>ya+(yz-ya)*(x-sx(a))/((sx(z)-sx(a))||1)+(up?1:-1)*k*4.6,h=up?3:-3;o.push(`<path class="bm" d="M${x1} ${f(x1)}L${x2} ${f(x2)}v${h}L${x1} ${f(x1)+h}z"/>`)};
     gg.forEach(d=>o.push(`<path class="${c(d)}" d="M${sx(d)} ${y(up?d.lo:d.hi)}V${at(d)}"/>`));beam(sx(a)-.4,sx(z)+.4,0);
     for(let i=0;i<gg.length;i++)if(gg[i].base===1){let j=i;while(gg[j+1]?.base===1)j++;if(j>i)beam(sx(gg[i])-.4,sx(gg[j])+.4,1);else{const w=i?-6:6;beam(Math.min(sx(gg[i]),sx(gg[i])+w),Math.max(sx(gg[i]),sx(gg[i])+w),1)}i=j}};
   let beat=-1;dr.forEach(d=>{const t=d?Math.floor(d.e.at/4):-1;if(!d||d.base>=4||t!==beat)flush();if(!d)return;beat=t;g.push(d);if(d.base>=4)flush()});flush()});
  geo.hits=hits;
  if(write){const a=sel?abs(sel):cur,b=Math.floor(a/B);if(b<L){const x=XX(b,a%B)+4,y=Math.floor(b/per)*H+top;o.push(`<path class="cu" d="M${x} ${y-9}v${8*ST+18}"/>`)}}
  box.innerHTML=`<svg id="nwSvg" class="${mine?'mine':blank()?'mine':'band'}" width="${W*K0}" height="${rows*H*K0}" viewBox="0 0 ${W} ${rows*H}" role="img" aria-label="The lead melody as sheet music, ${N.length} notes">${o.join('')}<g id="nwGh"></g><path id="nwPh" class="ph" d=""/></svg>`;
  ui(mine,N)}
 function ui(mine,N){const s=S(),L=bars(),set=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t},tog=(id,v)=>{const e=$(id);e.classList.toggle('on',v);e.setAttribute('aria-pressed',v)};
  const fam=MEL[family(s.genre,bl())],js=JSON.stringify(own().map(n=>[n.s,n.m,n.d])),h=fam.map((x,i)=>`<button type="button" class="btn${mine&&JSON.stringify(made(x).map(n=>[n.s,n.m,n.d]))===js?' on':''}" data-pre="${i}">${esc(x[0])}</button>`).join('');
  if($('nwPre')._h!==h){$('nwPre')._h=h;$('nwPre').innerHTML=h}set('nwGen',s.genre);
  set('nwPlay',A.playing()?'■ Stop':'▶ Play');tog('nwRec',NT.rec());set('nwRec',NT.rec()?'■ Stop recording':'● Record');tog('nwWrite',write);tog('nwDot',dot);
  X.body.querySelectorAll('[data-val]').forEach(b=>{const o=+b.dataset.val===val;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});
  ['nwUp','nwDn','nwDel'].forEach(id=>{$(id).disabled=!sel});$('nwRest').disabled=!write;
  if($('nwBars').value!==String(L))$('nwBars').value=L;
  const lead=s.band&&s.bon.harp;$('nwOn').hidden=!!lead;
  set('nwWho',`Loop ${'ABCDEFGH'[s.cur]}. ${mine?`Your melody, ${N.length} notes.`:blank()?'Empty sheet. The lead rests until you write a note.':N.length?'Grey notes: the band plays this now. Change a note and the melody becomes yours.':'The band has no melody here. Click the staff to write one.'}`);
  if(!msg)say(write?'Play on the Keyboard or your piano. Each key becomes a note at the orange line. Click a note first to change that one.':'Click the staff for a new note. Drag a note to move it.')}
 const made=x=>{const L=want&&!own().length?want:own().length?NT.len(own()):auto();return realise(x,{bars:L,key:S().key,scale:NT.scale(),chords:NT.chords(L),bl:bl()})};

 /* ---------- mouse and touch ---------- */
 const at=e=>{const r=$('nwSvg').getBoundingClientRect(),k=r.width/geo.W,x=(e.clientX-r.left)/k,y=(e.clientY-r.top)/k,row=Math.max(0,Math.min(geo.rows-1,Math.floor(y/geo.H))),c=Math.max(0,Math.min(geo.per-1,Math.floor((x-geo.left)/geo.bw))),bar=Math.min(geo.L-1,row*geo.per+c),x0=geo.XX(bar,0),x1=geo.XX(bar,geo.B),g=Number.isInteger(len())&&val>1&&!(dot&&val===2)?2:1;
  const st=Math.max(0,Math.min(geo.B-g,Math.round(((x-4.5-x0)/(x1-x0)*geo.B)/g)*g)),p=Math.round(38-(y-row*geo.H-geo.top)/ST)+7*geo.ott;return {x,y,bar,st,p,row,on:x>=geo.left-2}};
 const near=q=>{let b=null,bd=1e9;for(const h of geo.hits){const dx=Math.abs(h.x-q.x),dy=Math.abs(h.y-q.y);if(dx<9&&dy<5.5&&dx+dy<bd){bd=dx+dy;b=h}}return b};
 const lim=m=>Math.max(36,Math.min(96,m));
 function down(e){if(e.button)return;const q=at(e);const h=near(q);e.preventDefault();if(document.activeElement!==document.body)document.activeElement?.blur?.();
  if(h){sel=h.n;const base=[16,8,4,2,1].find(v=>v<=h.n.d+.4)||1;val=base;dot=Math.abs(h.n.d-base*1.5)<.5&&base>1;drag={n:h.n,q,s:h.n.s,m:h.n.m,p:spell(h.n.m,geo.K).p,mv:false};X.body.querySelector('#nwSheet').setPointerCapture(e.pointerId);hear(h.n.m);msg='';say('Arrow keys change the note. Delete takes it away.');paint();return}
  if(!q.on)return;
  const m=lim(pitchAt(q.p,geo.K)),d=len(),a=q.bar*geo.B+q.st;sel=null;
  edit(N=>{const n={s:toS(a),m,d,v:q.st%8===0?.82:.72};N.push(n);n.d=Math.min(d,room(N,n));trim(N,a,n.d,n);sel=n;return N});cur=wrap(a+d);hear(m);
  drag={n:sel,q,s:sel.s,m:sel.m,p:spell(sel.m,geo.K).p,mv:false};X.body.querySelector('#nwSheet').setPointerCapture(e.pointerId)}
 function move(e){if(!geo||!$('nwSvg'))return;const q=at(e);if(!drag){ghost(near(q)||!q.on?null:q);return}
  const dp=Math.round(-(q.y-drag.q.y)/ST),a1=q.bar*geo.B+q.st,far=Math.abs(q.x-drag.q.x)>8;if(!dp&&!far&&!drag.mv)return;
  const m=dp?lim(pitchAt(drag.p+dp,geo.K)):drag.m,s=far||drag.moved?toS(a1):drag.s;if(far)drag.moved=true;if(sel&&m===sel.m&&s===sel.s)return;const pm=sel?.m;
  drag.mv=true;edit(N=>{if(!sel)return N;sel.m=m;sel.s=s;sel.d=Math.min(sel.d,room(N,sel));return N});if(m!==pm)hear(m)}
 function up(){if(!drag)return;const d=drag;drag=null;if(d.mv&&sel)edit(N=>{trim(N,abs(sel),sel.d,sel);return N.filter(n=>n===sel||n.s!==sel.s||n.m!==sel.m)});else paint()}
 function ghost(q){const g=$('nwGh');if(!g)return;const k=q?q.bar+'|'+q.st+'|'+q.p:'';if(hover===k&&g.innerHTML)return;hover=k;if(!q){g.innerHTML='';return}const hd=val>=16?'noteheads.whole':val===8?'noteheads.half':'noteheads.quarter';g.innerHTML=path(geo.XX(q.bar,q.st),geo.Y(q.row,q.p),hd,'gh')}
 const wrap=a=>a>=bars()*bl()?0:a;

 /* ---------- changing the chosen note ---------- */
 const shift=(fn)=>{if(!sel)return;edit(N=>{if(sel)fn(sel,N);return N});if(sel)hear(sel.m)};
 const del=()=>{if(!sel)return;edit(N=>{const i=N.indexOf(sel),a=abs(sel);if(i>=0)N.splice(i,1);sel=null;cur=a;return N})};
 const step=(k)=>{const N=shown().slice().sort((a,b)=>a.s-b.s);if(!N.length)return;const i=sel?N.indexOf(sel):-1;sel=N[mod(i+k,N.length)];paint();hear(sel.m)};
 const setVal=(v,d)=>{val=v;dot=d&&v>1;if(sel)edit(N=>{if(!sel)return N;const r=room(N,sel);sel.d=Math.min(len(),r);say(len()>r?'The next note is in the way, so this one stops where it starts.':'');msg='';return N});else paint()};
 /* one key on the keyboard = one note */
 function key(m){if(!write||!X||X.W.hidden)return;m-=12*(+S().loct||0);
  if(sel){edit(N=>{sel.m=m;const L=N.slice().sort((a,b)=>a.s-b.s),nx=L.find(n=>n.s>sel.s);cur=wrap(abs(sel)+Math.max(1,Math.round(sel.d)));sel=nx||null;return N});return}
  const a=cur>=bars()*bl()?0:cur,d=Math.min(len(),bars()*bl()-a);edit(N=>{N=N.filter(n=>!(abs(n)>=a-.01&&abs(n)<a+d));const n={s:toS(a),m,d,v:a%8===0?.82:.72};N.push(n);trim(N,a,d,n);return N});cur=wrap(a+d);paint()}
 const rest=()=>{if(!write)return;const a=sel?abs(sel):cur,d=Math.min(len(),bars()*bl()-a);sel=null;if(shown().some(n=>abs(n)>=a-.01&&abs(n)<a+d||abs(n)<a&&abs(n)+n.d>a))edit(N=>{N=N.filter(n=>!(abs(n)>=a-.01&&abs(n)<a+d));trim(N,a,d);return N});cur=wrap(a+d);paint()};

 /* ---------- buttons ---------- */
 const kbLead=()=>{const kb=$('syKbSnd');if(kb&&kb.value!=='lead'){kb.value='lead';for(const t of ['input','change'])kb.dispatchEvent(new Event(t,{bubbles:true}))}}; /* you hear the lead while you write it */
 const recStop=()=>{if(NT.rec())$('rollRec')?.click();NT.rec(0);if(blank()&&!own().length&&recNew)NT.blank(-1);recNew=false};let recNew=false;
 const setWrite=v=>{write=v;if(v){recStop();kbLead();leadOn();sel=null;msg='';if(!own().length)cur=0}};
 function record(){if(NT.rec()){recStop();msg='';say(own().length?'Recorded. Click a note to change it.':'Nothing was played.');paint();return}
  write=false;sel=null;leadOn();kbLead();const L=bars();if(!own().length){if(!blank())recNew=true;NT.blank(S().cur);want=L}NT.rec(L); /* on the band's melody a recording starts from an empty sheet */
  const p=$('rollPart');if(p&&p.value!=='harp'){p.value='harp';p.dispatchEvent(new Event('change',{bubbles:true}))}$('rollRec')?.click();say(`Recording. Play along with the band. The ${L} bars go round until you stop.`);paint()}
 const act={nwPlay:()=>{A.playing()?A.stop():(A.ctx(),A.start())},nwRec:record,nwWrite:()=>setWrite(!write),nwUndo:()=>{sel=null;P.undo()},nwDot:()=>setVal(val,!dot),nwUp:()=>shift(n=>{n.m=lim(n.m+1)}),nwDn:()=>shift(n=>{n.m=lim(n.m-1)}),nwDel:del,nwRest:rest,
  nwNew:()=>{const L=bars();recStop();sel=null;cur=0;setNotes([],L);leadOn();msg='';say('Empty sheet. Click the staff, or press Write with the keyboard. Undo brings the old melody back.')},
  nwBand:()=>{recStop();sel=null;setNotes([],bars());NT.blank(-1);want=0;A.refresh();msg='';say('The band makes up the melody again. Undo brings yours back.')},nwOn:leadOn,nwRoll:()=>{const p=$('rollPart');if(p){p.value='harp';p.dispatchEvent(new Event('change',{bubbles:true}))}window.__tab?.('studio');window.__win?.show('roll')}};
 function pick(i){const x=MEL[family(S().genre,bl())][i];if(!x)return;recStop();sel=null;const L=own().length?NT.len(own()):want||auto(),c=auto(),bs=L%NT.cycle()===0?L:c;leadOn();want=bs;setNotes(realise(x,{bars:bs,key:S().key,scale:NT.scale(),chords:NT.chords(bs),bl:bl()}),bs);msg='';say(`${x[0]} plays on your chords. Change any note you like.`);if(!A.playing()){A.ctx();A.start()}}
 function setBars(L){const N=own().map(n=>({...n})).filter(n=>n.s<L*16),old=bars();if(!own().length){want=L;paint();return}
  if(L>old)for(let k=old;k<L;k+=old)for(const n of own())if(n.s+k*16<L*16)N.push({...n,s:n.s+k*16}); /* longer: the melody is repeated, ready to be changed */
  N.forEach(n=>{const e=L*bl()-abs(n);n.d=Math.min(n.d,e)});sel=null;setNotes(N,L)}

 function build(){
  X=mkWin({id:'ntWin',title:'Lead melody: sheet music',ls:'pulse16ntwin',w0:1160,dx:60,dy:110,parts:false,hint:''});
  const ic=(v)=>{const hd=v>=16?'noteheads.whole':v===8?'noteheads.half':'noteheads.quarter',w=GL.getSymbolWidth(hd);return `<svg viewBox="-3 -27 22 33" width="20" height="30" aria-hidden="true">${path(0,0,hd)}${v<16?`<path class="st" d="M${w-.4} 0V-22"/>`:''}${v<4?path(w-.6,-22,v===2?'flags.u8th':'flags.u16th'):''}</svg>`};
  X.body.innerHTML=`<div class="nw">
  <div class="nw-r"><b class="nw-l">1 Pick a melody <small>for <span id="nwGen"></span></small></b><div class="nw-c"><div class="nw-g" id="nwPre" role="group" aria-label="Ready melodies"></div><div class="nw-g"><button type="button" class="btn" id="nwNew" title="Start with no notes at all">Empty sheet</button><button type="button" class="btn" id="nwBand" title="Take your notes away: the band makes up the melody again">Band's own</button></div></div></div>
  <div class="nw-r"><b class="nw-l">2 Listen or play</b><div class="nw-c"><div class="nw-g"><button type="button" class="btn" id="nwPlay">▶ Play</button><button type="button" class="btn psolo" data-psolo="harp" aria-pressed="false" title="Hear only the lead">Only the lead</button></div><div class="nw-g"><button type="button" class="btn" id="nwWrite" aria-pressed="false" title="Each key you press on the Keyboard, the computer keys or a MIDI piano becomes the next note. No hurry: it does not follow the tempo">Write with the keyboard</button><button type="button" class="btn" id="nwRec" aria-pressed="false" title="Play in time with the band. What you play is written down">● Record</button></div><button type="button" class="btn" id="nwOn" hidden>Turn the lead on</button></div></div>
  <div class="nw-r"><b class="nw-l">3 Change the notes</b><div class="nw-c"><div class="nw-g nw-v" role="group" aria-label="Note length">${[[16,'Whole note'],[8,'Half note'],[4,'Quarter note'],[2,'Eighth note'],[1,'Sixteenth note']].map(([v,t])=>`<button type="button" class="btn" data-val="${v}" title="${t}" aria-label="${t}">${ic(v)}</button>`).join('')}<button type="button" class="btn" id="nwDot" title="Dotted: half as long again">Dot</button></div><div class="nw-g"><button type="button" class="btn" id="nwUp" title="Half a step up (arrow up)">♯ Up</button><button type="button" class="btn" id="nwDn" title="Half a step down (arrow down)">♭ Down</button><button type="button" class="btn" id="nwDel" title="Take the chosen note away (Delete)">Delete</button><button type="button" class="btn" id="nwRest" title="Skip ahead without a note, while you write with the keyboard">Rest</button><button type="button" class="btn" id="nwUndo" title="Ctrl+Z">Undo</button></div><label class="nw-b">Length<select id="nwBars">${[4,8,12,16].map(b=>`<option value="${b}">${b} bars</option>`).join('')}</select></label></div></div>
  <p class="nw-m" id="nwMsg" role="status"></p><div id="nwSheet" class="nw-s"></div><p class="nw-w"><span id="nwWho"></span> <button type="button" class="nw-k" id="nwRoll">Open the same notes in the Piano roll</button></p></div>`;
  X.W.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pre)pick(+b.dataset.pre);else if(b.dataset.val){msg='';setVal(+b.dataset.val,dot)}else if(act[b.id]){act[b.id]();paint()}setTimeout(()=>b.blur(),0)}); /* Space keeps playing and stopping the band after a click */
  $('nwBars').addEventListener('change',e=>{setBars(+e.target.value);e.target.blur()});
  const sh=$('nwSheet');sh.addEventListener('pointerdown',down);sh.addEventListener('pointermove',move);sh.addEventListener('pointerup',up);sh.addEventListener('pointercancel',up);sh.addEventListener('pointerleave',()=>ghost(null));
  new ResizeObserver(()=>{if(!X.W.hidden&&sh.clientWidth!==sh._w){sh._w=sh.clientWidth;paint()}}).observe(sh)}
 /* anything that changed elsewhere (genre, key, loop, piano roll, undo, a recording) is shown at once */
 const look=()=>{const s=S();return [s.cur,s.key,s.prog,s.genre,s.form,s.bon.harp,s.band,s.mseed,s.lmode,A.BL(),A.playing(),NT.rec(),NT.blank(),NT.cycle(),JSON.stringify(own()),own().length?'':JSON.stringify(bandNotes())].join('|')};
 function tick(){if(X.W.hidden)return;if(NT.blank()>=0&&NT.blank()!==S().cur)NT.blank(-1);if(drag)return;const k=look();if(k!==sig){sig=k;paint()}}
 function frame(){if(X.W.hidden)return;raf=requestAnimationFrame(frame);const e=$('nwPh');if(!e||!geo)return;const p=A.playing()?P.pos():null;let d='';
  if(p&&p.step>=0){const b=NT.bar(p.bar,geo.L),x=geo.XX(b,Math.min(p.step,geo.B))+4,y=Math.floor(b/geo.per)*geo.H+geo.top;d=`M${x.toFixed(1)} ${y-7}v${8*ST+14}`}if(e._d!==d){e._d=d;e.setAttribute('d',d)}}
 function open(){if(!X)build();const was=X.W.hidden;X.show();X.onClose=closed;if(was){sig='';sel=null;msg='';want=0;clearInterval(timer);timer=setInterval(tick,200);cancelAnimationFrame(raf);frame();btns(true)}tick()}
 function closed(){recStop();write=false;sel=null;drag=null;NT.blank(-1);clearInterval(timer);cancelAnimationFrame(raf);btns(false)}
 const btns=v=>document.querySelectorAll('[data-notes]').forEach(b=>{b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)});
 {const was=window.__sqRec;window.__sqRec=m=>{was?.(m);key(m)}} /* every key press (screen, computer keys, MIDI piano) comes by here */
 /* arrows and Delete belong to the chosen note while there is one (Delete would otherwise clear the drum loop) */
 window.addEventListener('keydown',e=>{if(!X||X.W.hidden||e.ctrlKey&&!/^Arrow/.test(e.key)||e.altKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName||''))return;const k=e.key;
  if(!sel&&!(write&&k==='Backspace'))return;const stopIt=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(k==='ArrowUp'||k==='ArrowDown'){stopIt();const d=(k==='ArrowUp'?1:-1)*(e.ctrlKey||e.shiftKey?12:1);shift(n=>{n.m=lim(n.m+d)})}
  else if(k==='ArrowLeft'||k==='ArrowRight'){stopIt();step(k==='ArrowRight'?1:-1)}
  else if(k==='Delete'||k==='Backspace'){stopIt();if(!sel){const N=shown().filter(n=>abs(n)<cur||cur===0).sort((a,b)=>a.s-b.s);sel=N.at(-1)||null}del()}
  else if(k==='Escape'){stopIt();sel=null;paint()}},true);
 document.addEventListener('pointerdown',e=>{if(sel&&X&&!X.W.hidden&&!X.W.contains(e.target)&&!e.target.closest?.('[data-mod=kb]')){sel=null;paint()}},true);
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-notes]');if(!b)return;if(X&&!X.W.hidden)X.close();else open();setTimeout(()=>b.blur(),0)});
 /* the way in: beside New melody on the Lead card, and in the Piano roll */
 {const mk=(id,t)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.id=id;b.dataset.notes='1';b.textContent=t;b.setAttribute('aria-pressed','false');b.title='See the lead melody as notes on a staff. Change them, write new ones, play them in from the keyboard, or pick one of five melodies for the genre';return b};
  $('newmel')?.before(mk('notesBtn','Sheet music'));$('rollCopy')?.before(mk('notesBtn2','Sheet music (lead)'))}
 /* Workflow step 4 lists the same five under Try (src/workflow.js) */
 const list=()=>{const js=JSON.stringify(own().map(n=>[n.s,n.m,n.d])),h=own().length>0;return MEL[family(S().genre,bl())].map((x,i)=>({n:x[0],on:h&&JSON.stringify(made(x).map(n=>[n.s,n.m,n.d]))===js,go:()=>pick(i)}))};
 window.__notes={list,open,close:()=>X?.close(),state:()=>({sel,cur,write,val,dot,bars:bars(),geo,msg,own:own(),shown:shown()})}}

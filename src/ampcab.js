// Amps, speaker cabinets and microphones (Dary, 27 Dec: "saknar val av förstärkare för bas, orgel, gitarr").
// The amp list is sorted by the instrument the amp is made for. Every amp can play through another cabinet and be miked in another way; until one is
// picked the amp keeps the cabinet it always had here, so nothing that is already saved changes. The first group is measured from real amps, the others are models (EQ and drive).

/* new amp models: same fields as AMPS in main.js. cabk = the cabinet that belongs to it, rot = the speed a rotary speaker starts at. o: level-matched, tools/amp-levels.mjs */
/* cap: measured from the real amp (src/realamps.js), with a real 4x12 cabinet. g: the input level that brings a guitar here to the level the amp was measured at */
export const STDAMP='Marshall crunch (JCM2000)';
export const AMPS2={
 'Marshall crunch (JCM2000)':{cap:'dsl',c:2,g:.8,o:.068},
 'Marshall lead (JVM)':{cap:'od2',c:3,g:.8,o:0.111},
 'Marshall hot crunch (JVM)':{cap:'jvmc',c:2,g:.8,o:0.088},
 'Marshall clean (JCM2000)':{cap:'dslcl',c:1,g:.8,o:.044},
 'Bass amp, tubes and 8x10 cabinet':{cap:'dsl',c:1,g:.35,o:.145,voice:'bass',cabk:'b810'},
 'Fender Twin Reverb':{cap:'twin',c:1,lo:-2,g:.8,o:0.111},
 'Sound City 120 (modelled)':{cap:'dsl',c:2,g:.35,o:0.066,hp:75,mf:1150,mg:3.5,lo:-1.5,mq:.8},
 'Deluxe Reverb (Fender-style)':{c:1,g:2,o:.74,lp:6500,hp:65,mf:480,mg:-3,lo:2,mq:.7},
 '5150 lead (Peavey-style)':{c:3,g:16,o:.15,lp:5400,hp:125,mf:900,mg:2,lo:2,lq:1.2},
 'Solid-state bass combo (GK-style)':{c:1,g:1,o:1.5,lp:5500,hp:35,mf:900,mg:2,lo:2},
 'Bassman 100 (Fender-style)':{c:1,g:2,o:.66,lp:4200,hp:35,mf:450,mg:-2,lo:4},
 'Rotary speaker, clean tube amp (Leslie 122-style)':{c:1,g:1.2,o:1.35,lp:7500,hp:45,mf:800,mg:1,lo:1,cab:0,cabk:'rotary',rot:'slow'},
 'Rotary speaker, driven tube amp (Leslie 147-style)':{c:2,g:3,o:.6,lp:6500,hp:55,mf:900,mg:2,lo:1,cab:0,cabk:'rotary',rot:'fast'},
 'Organ through a rock stack (Marshall-style)':{c:2,g:5,o:.3,lp:5600,hp:80,mf:700,mg:3,lo:1,cabk:'4x12'},
 'Transistor organ combo (Vox-style)':{c:1,g:1.4,o:.96,lp:6000,hp:110,mf:1400,mg:3,lo:-2,cabk:'2x12'}};

for(const a of Object.values(AMPS2))if(a.cap)Object.assign(a,{lp:20000,hp:20,mf:800,mg:0,lo:0,cab:0},{...a});
const G={
 'Guitar, real amps':['Marshall crunch (JCM2000)','Marshall lead (JVM)','Marshall hot crunch (JVM)','Marshall clean (JCM2000)','Fender Twin Reverb','Sound City 120 (modelled)'],
 'Guitar, clean':['Clean combo','Twin Reverb clean (Fender-style)','Deluxe Reverb (Fender-style)','Jazz Chorus (Roland-style)','DR103 (Hiwatt-style)','Katana clean (Boss-style)','Jazz warm'],
 'Guitar, crunch':['British crunch','British plexi stack (Marshall-style)','AC30 chime (Vox-style)','Tweed Deluxe (Fender-style)','Bassman 4x10 (Fender-style)','Sound City stack (Sound City-style)','Katana crunch (Boss-style)'],
 'Guitar, high gain':['High gain','British 800 lead stack (Marshall-style)','Rockerverb (Orange-style)','Rectifier (Mesa-style)','5150 lead (Peavey-style)','Katana lead (Boss-style)','Fuzz'],
 'Bass':['Bass amp, tubes and 8x10 cabinet','Bass tube','SVT bass stack (Ampeg-style)','B-15 flip-top bass (Ampeg-style)','Bassman 100 (Fender-style)','Solid-state bass combo (GK-style)','Bass fuzz'],
 'Organ':['Rotary speaker, clean tube amp (Leslie 122-style)','Rotary speaker, driven tube amp (Leslie 147-style)','Organ through a rock stack (Marshall-style)','Transistor organ combo (Vox-style)'],
 'Harmonica':['Bullet mic']};
export const kindOf=(role,snd)=>/organ|hammond/i.test(snd||'')?'Organ':role==='bass'||/\bbass\b/i.test(snd||'')?'Bass':/^harmonica/i.test(snd||'')?'Harmonica':'Guitar';
/* [[category, [names]]]: the instrument's own amps first. An amp nobody sorted still shows, last */
export function ampGroups(all,kind){const k=Object.keys(G),L=[...k.filter(x=>x.startsWith(kind)),...k.filter(x=>!x.startsWith(kind))].map(x=>[x,G[x].filter(n=>all.includes(n))]);
 const rest=all.filter(n=>n!=='Direct'&&!L.some(([,a])=>a.includes(n)));if(rest.length)L.push(['Other',rest]);return L.filter(([,a])=>a.length)}
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const ampOpts=(all,kind,cur)=>`<option value="Direct"${cur==='Direct'?' selected':''}>Direct (no amp)</option>`+ampGroups(all,kind).map(([l,a])=>`<optgroup label="${l}">${a.map(n=>`<option value="${E(n)}"${n===cur?' selected':''}>${E(n)}</option>`).join('')}</optgroup>`).join('');

/* cabinets: five bands [Hz, dB] low thump, boxiness, presence, speaker roll-off (Hz), fizz. l: dB that keeps it as loud as the standard cabinet (tools/amp-levels.mjs) */
export const CABS={
 'none':{n:'No cabinet (line out)',b:null,l:0.2},
 '1x12':{n:'1x12 open-back combo',b:[[130,1],[380,-2],[2700,3.5],5200,[7200,-5]],l:0.2},
 '2x12':{n:'2x12 open-back',b:[[105,2],[450,-3],[3000,4],5800,[7600,-5]],l:0},
 '4x10':{n:'4x10 tweed',b:[[95,2.5],[520,-2],[2100,3],5000,[6800,-6]],l:-0.4},
 '4x12':{n:'4x12 closed-back (British)',b:[[110,4.5],[420,-4],[2400,3],4800,[7000,-7]],l:-1},
 '4x12m':{n:'4x12 closed-back (modern)',b:[[90,5.5],[500,-6],[3200,4.5],5600,[7500,-6]],l:-0.8},
 'b15':{n:'1x15 bass',b:[[75,4],[300,-2],[1100,2],2600,[5000,-8]],l:-2.3},
 'b410':{n:'4x10 bass',b:[[90,2.5],[450,-3],[2200,3.5],4600,[7000,-4]],l:-0.8},
 'b810':{n:'8x10 bass',b:[[60,4],[350,-3],[1500,3],3600,[6000,-7]],l:-3.3},
 'rotary':{n:'Rotary speaker (Leslie-style)',b:null,l:0}};
const CG={Guitar:['1x12','2x12','4x10','4x12','4x12m'],Bass:['b15','b410','b810'],Organ:['rotary']};
export function cabOpts(kind,cur){const k=Object.keys(CG),L=[...k.filter(x=>x===kind),...k.filter(x=>x!==kind)];
 return `<option value=""${cur?'':' selected'}>The amp's own</option>`+L.map(g=>`<optgroup label="${g}">${CG[g].map(c=>`<option value="${c}"${c===cur?' selected':''}>${CABS[c].n}</option>`).join('')}</optgroup>`).join('')+`<option value="none"${cur==='none'?' selected':''}>${CABS.none.n}</option>`}

/* how the cabinet is miked: low shelf (220 Hz) and high shelf (2.6 kHz) in dB; far = the floor and wall come back a few ms later */
export const CMICS={
 '':{n:'As the amp',lo:0,hi:0},
 centre:{n:'Close, centre of the speaker (bright)',lo:0,hi:4},
 edge:{n:'Close, edge of the speaker (soft)',lo:1,hi:-4.5},
 ribbon:{n:'Ribbon mic, close (dark, full)',lo:3,hi:-6},
 far:{n:'One metre away (airy, some room)',lo:-3,hi:-1,far:1}};
export const cmicOpts=cur=>Object.entries(CMICS).map(([k,m])=>`<option value="${k}"${k===(cur||'')?' selected':''}>${m.n}</option>`).join('');

/* what is already in the recording, so that nobody stacks two amps by mistake */
export function inRec(name,c){if(!c)return '';
 if(c.rot)return 'rotary';
 if(/amp capture|dUg pedal|Rock bass \(studio/.test(name))return 'amp';
 if(c.bfx==='amped')return 'amp'; /* the bass Dary picked for songs from files has its SVT inside */
 if(c.jb&&/^(grit|dist|chicago)$/.test(c.bfx||''))return 'drive';
 return ''}
export function ampNote(rec,model,cab){const two=model!=='Direct';
 if(rec==='amp')return {warn:two,t:two?'Two amps after each other: this sound was already recorded through an amp. Pick Direct to hear only that one, or another sound if you want to choose the amp yourself.':'This sound was recorded through an amp. Direct plays it as it was recorded.'};
 if(rec==='drive')return {warn:two,t:two?'This sound already has its own amp drive, and the amp you picked comes after it. Direct plays it without a second amp.':'This sound already has its own amp drive, so it needs no amp.'};
 if(rec==='rotary')return cab?{t:'The organ plays straight into this amp. Its own rotary speaker is left out.'}:{warn:two,t:two?'The organ goes through its own rotary speaker first and then this amp. Pick a cabinet, or one of the organ amps, to leave the built-in one out.':'This organ plays through its own rotary speaker.'};
 return null}

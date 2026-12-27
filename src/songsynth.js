// The synth from the WAV guide as an instrument of its own (Dary, Dec 27, clip 96: "ok so far, bygg synth"): a rebuilt sound (ownsound.js) with the app's oscillators under it.
// It is picked by hand for a song part, never by a genre, a preset or the band. The sound is a few KB of overtone levels and is kept on this computer; nothing of the recording is in it.
const KEY='pulse16songSynths',MAX=24,mem={L:null};
const PURE=h=>1/h**1.15;
/* made here from plain saws: wide, a little driven, slowly moving, every note dying away */
export const FAT={name:'Fat synth (wide, driven)',timbre:{v:1,wide:2,alike:.5,att:.004,rel:.04,held:[1,1,1,1],side:[.5,-.1,-.2],fall:4.4,gain:.09,keys:[36,48,60,72,84].map(m=>{const L=Array.from({length:40},(_,i)=>PURE(i+1)),e=Math.sqrt(2*L.reduce((a,x)=>a+x*x,0));return {m,L:L.map(x=>+(x/e).toPrecision(3)),R:L.map(x=>+(x/e).toPrecision(3))}}),osc:oscSet(1.4,.45),mod:modSet(1)}};
export function oscSet(mix,drive){return {mix,det:10,sub:.12,drive,snap:1.2}}
/* the filter opens and closes a little more than once every two seconds, and the pitch leans a few cents */
export function modSet(x){return x?{rate:.57,cut:2800,depth:+(1.4*x).toFixed(2),vib:+(3*x).toFixed(1)}:undefined}
export function mine(){if(!mem.L)try{mem.L=JSON.parse(localStorage.getItem(KEY)||'[]').filter(x=>x?.name&&x.timbre?.keys?.length)}catch(e){mem.L=[]}return mem.L}
const put=L=>{try{localStorage.setItem(KEY,JSON.stringify(L));mem.L=L;return true}catch(e){return false}};
/* false when the browser has no room left */
export function save(name,timbre){return put([{name,timbre:{...timbre,sweep:undefined}},...mine().filter(x=>x.name!==name)].slice(0,MAX))}
export const drop=name=>put(mine().filter(x=>x.name!==name));
export const find=name=>[FAT,...mine()].find(x=>x.name===name)||null;
export const names=()=>[FAT.name,...mine().map(x=>x.name)];
/* the four controls: [id, name, max, what it does] */
export const KNOBS=[['osc','Fatness',200,"The app's own oscillators under the sound: six saws a little out of tune and a soft octave below. 0 is the plain sound"],['drv','Drive',100,'Overdrive on every note: rawer, with more bite. 0 is clean'],['mod','Movement',200,'The filter opens and closes slowly and the pitch leans a little. 0 is still'],['len','Note length',150,'How long every note is held: 100 is as it is written, less is shorter and more distinct']];
export const value=(T,k)=>Math.round(100*(k==='osc'?T.osc?.mix||0:k==='drv'?T.osc?.drive??.45:k==='mod'?(T.mod?.depth||0)/1.4:T.len??1));
/* a new timbre with one control changed; as loud as before */
export function turn(T,k,v){const x=v/100,o={...T};if(k==='len'){o.len=Math.max(.1,x);return o}if(k==='mod'){o.mod=modSet(x);return o}
 const was=T.osc?.mix||0,mix=k==='osc'?x:was;if(k==='drv'&&!mix)return o;o.osc=mix?oscSet(mix,k==='drv'?x:T.osc?.drive??.45):undefined;if(T.gain)o.gain=+(T.gain*Math.sqrt((1+was*was)/(1+mix*mix))).toPrecision(3);return o}

// The search field in Tools > All instruments (Dary, Dec 26: "instrument under tools behöver ett sök").
// Finds an instrument by its name, the app's own name when you have renamed it, its heading, and by common words for it, in English or Swedish.
const WORDS=[ /* what an instrument is also called; tested on "name | heading" */
 [/LP-style/i,'les paul gibson humbucker'],[/S-style/i,'strat stratocaster fender'],[/hollow-body|^jazz \| guitars/i,'archtop semi jazz gibson'],
 [/slide guitar/i,'bottleneck dobro blues'],[/steel guitar/i,'pedal steel lap steel country hawaii'],[/acoustic steel/i,'western akustisk stalstrang'],[/^nylon/i,'classical spanish klassisk spansk akustisk'],
 [/\| guitars/i,'guitar gitarr elgitarr'],[/\| (basses|synth bass)/i,'bass bas elbas'],[/^upright \||contrabass/i,'double bass kontrabas standbas'],
 [/piano \||\| pianos/i,'piano klaver keys tangenter'],[/^grand piano/i,'flygel steinway'],[/rhodes|wurlitzer|cp80|pianet/i,'electric piano elpiano'],[/harpsichord/i,'cembalo'],
 [/\| organs/i,'organ orgel'],[/church organ|pipe organ/i,'kyrkorgel'],[/drawbar|tonewheel|rock organ/i,'hammond leslie'],
 [/strings|\| strings/i,'strings strakar strak'],[/violin/i,'fiol fiddle'],[/concert harp/i,'harpa'],[/zither/i,'cittra'],
 [/\| (brass|big band)/i,'brass bleck blas'],[/french horn/i,'valthorn'],[/trombone/i,'trombon'],[/mute/i,'sordin'],
 [/sax/i,'saxophone saxofon'],[/flute/i,'flojt'],[/clarinet/i,'klarinett'],[/harmonica/i,'munspel mouth harp'],[/recorder/i,'blockflojt'],[/\| woodwinds/i,'trablas'],[/bagpipe/i,'sackpipa'],
 [/bells|glockenspiel/i,'klockor klockspel'],[/vibraphone|vibes/i,'vibrafon'],[/timpani/i,'pukor kettledrum'],
 [/\| choir|choir|voices/i,'choir kor sang rost singer vocal'],[/\| drum|drums/i,'drums trummor trumset trumkit'],[/^tattoo/i,'march marsch virvel snare military'],
 [/\| (synth|my synth)/i,'synth'],[/\| my (synth|loops)|\| your own/i,'my own egna mina']];
export const plain=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/* one letter wrong, missing or too many ("guitarr") */
function near(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;let x=a.length-1,y=b.length-1;while(x>=i&&y>=i&&a[x]===b[y]){x--;y--}return x-i<1&&y-i<1}
const has=(ws,t)=>ws.some(w=>w.startsWith(t))||t.length>3&&ws.some(w=>w.includes(t));
/* L: every instrument {n, nm, cat}. The best headings first: those with the words in an instrument's own name */
export function search(L,q){
 const T=plain(q).split(' ').filter(Boolean);if(!T.length)return [];
 const I=L.map(x=>{const name=plain(x.nm+' '+x.n).split(' '),k=`${x.n} | ${x.cat}`;return {x,name,all:[...name,...plain(x.cat+' '+WORDS.filter(([r])=>r.test(k)).map(w=>w[1]).join(' ')).split(' ')]}});
 let R=I.filter(i=>T.every(t=>has(i.all,t)));
 if(!R.length)R=I.filter(i=>T.every(t=>has(i.all,t)||t.length>3&&i.all.some(w=>near(w,t))));
 const top=i=>T.every(t=>has(i.name,t))?1:0,C=new Map();
 for(const i of R){if(!C.has(i.x.cat))C.set(i.x.cat,[]);C.get(i.x.cat).push(i)}
 return [...C.values()].map(l=>[...l.filter(top),...l.filter(i=>!top(i))]).sort((a,b)=>top(b[0])-top(a[0])).flat().map(i=>i.x)}

// Plays: which ways of playing suit which kind of instrument (Dary, 26 Dec: "om jag väljer ex grand piano som spelar rytm då vill jag kunna välja
// de olika spelsätten för just den instrumentgruppen"). A part's Plays list follows the sound it plays: first the ways that belong to that kind of
// instrument, with names that fit it, then every other way (nothing is taken away, and a saved choice always stays in the list).
// The patterns themselves are chordPlays / bassPlays in main.js.
import {instCat} from './instcat.js';

const FAMS={
 guitar:['guitar',['strum','pick','arp','ring','power','rock','punk','blues','reggae','two','bossa','studio','bcomp','four']],
 piano:['piano',['ring','half','comp','ppop','broken','arp','stabs','ballad','stride','woogie','bcomp','four','bossa','montuno','reggae']],
 organ:['organ',['ring','half','comp','stabs','bubble','reggae','bcomp','four','arp']],
 strings:['strings',['ring','half','comp','stabs','arp','broken']],
 brass:['brass',['bbarr','bbpad','bbswing','bbriff','bbshout','ring','half','stabs','comp']],
 winds:['wind instruments',['bbmiller','bbmpad','bbmriff','ring','half','stabs','arp']],
 mallets:['harp, mallets and bells',['arp','broken','pick','ring','half','stabs','montuno']],
 voices:['voices',['ring','half','stabs','comp','arp']],
 synth:['synth',['ring','half','comp','stabs','arp','broken']]};
const CATFAM={Guitars:'guitar',Pianos:'piano',Organs:'organ',Strings:'strings','Big band':'brass',Brass:'brass','Woodwinds and reeds':'winds',Pipes:'winds','Mallets and bells':'mallets','Choir and voices':'voices',
 'Synth leads':'synth','Synth pads and strings':'synth','Synth brass':'synth','Synth keys and plucks':'synth',Synths:'synth','My synth sounds':'synth'};
/* the lists were named for the guitar; everything else gets plain names for the same patterns */
const PLAIN={strum:'Full chords in eighths (strummed rhythm)',pick:'Note by note',ring:'Held chords',sustain:'Held chords',two:'Two notes at a time',blues:'Blues shuffle (low notes)',bossa:'Bossa nova (bass note and off-beat chords)',four:'Swing, a short chord on every beat',
 rock:'Rock (accents and short low chords)',punk:'Punk (hard eighths)',bcomp:'Blues chords (sparse ninths, on the beat)'};
const NAMES={strings:{comp:'Short eighth notes (spiccato feel)',stabs:'Accents'},brass:{comp:'Short eighth notes',stabs:'Punches'},organ:{reggae:'Reggae skank (on 2 and 4)'},voices:{stabs:'Short "hits"',comp:'Short eighth notes'}};

/* the kind of instrument a sound belongs to, or null (your own sample, timpani, a bass): then the list stays as it is */
export function famOf(name,hint,syn){
 if(!syn){if(/mandolin|banjo|ukulele|zither|bouzouki/i.test(name))return 'guitar';if(/concert harp|vibes/i.test(name))return 'mallets';if(/harpsichord/i.test(name))return 'piano';
  if(/^mellotron/i.test(name))return /string|violin|cello/i.test(name)?'strings':/choir|voice/i.test(name)?'voices':/organ/i.test(name)?'organ':/guitar/i.test(name)?'guitar':/brass|trumpet/i.test(name)?'brass':/flute|sax/i.test(name)?'winds':null}
 return CATFAM[syn?window.__synCat?.(syn)||'Synths':instCat(name,hint)]||null}

/* list: [[value,label]] as the app has it; pre: what stands before a chord pattern's key ('' or 'p-'). → [{l:heading or '',o:[[value,label]]}] */
export function playGroups(list,fam,pre,isPlay){
 const F=FAMS[fam],key=v=>v.startsWith(pre)?v.slice(pre.length):null,own=[],plays=new Map();
 for(const [v,l] of list){const k=key(v);if(k!=null&&isPlay(k))plays.set(k==='sustain'?'ring':k,[v,l]);else own.push([v,l])}
 const G=own.length?[{l:'',o:own}]:[];
 if(!F){if(plays.size)G.push({l:pre?'Play the chords':'',o:[...plays.values()]});return G}
 const nm=(k,[v,l])=>[v,fam==='guitar'?l:NAMES[fam]?.[k]||PLAIN[k]||l],fit=F[1].filter(k=>plays.has(k));
 G.push({l:(pre?'Chords, for ':'For ')+F[0],o:fit.map(k=>nm(k,plays.get(k)))});
 const rest=[...plays].filter(([k])=>!fit.includes(k)).map(([k,x])=>nm(k,x));if(rest.length)G.push({l:'Other ways to play',o:rest});
 return G}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
export const groupHTML=(G,val)=>G.map(g=>{const o=g.o.map(([v,l])=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(l)}</option>`).join('');return g.l?`<optgroup label="${esc(g.l)}">${o}</optgroup>`:o}).join('');

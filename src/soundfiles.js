// Which instruments play the sound files in each folder of public/samples (and the big local libraries), for "remove an instrument" in Tools > All instruments
// (Dary, Dec 27: "de ska raderas", "ska inte gå att väljas tillbaka"). Read by the app (src/removed.js) and by the little server on this computer (tools/remove/remove-plugin.js).
// A folder is deleted only when every instrument in its row is removed. A folder that is not here is never deleted: tools/remove-check.mjs fails when a new one is missing.
export const FOLDERS={
 'samples/acoustic':['kit|Small acoustic kit'],
 'samples/bassround':['rec|bass|Finger bass (round, soft touch)'],
 'samples/bassflat':['rec|bass|Flatwound bass (dry)'],
 'samples/bassflat6':['rec|bass|Flatwound bass (deep, Bass VI)'],
 'samples/bassfdrive':['rec|bass|Finger bass (driven, dUg pedal)'],
 'samples/bassfinger':['rec|bass|Finger bass (5-string, neck pickup)','rec|bass|Finger bass (warm, bass amp)'],
 'samples/basspdrive':['rec|bass|Picked bass (rock, dUg pedal)'],
 'samples/basspick':['rec|bass|Picked bass (bridge pickup)'],
 'samples/basspmute':['rec|bass|Picked bass (palm muted)'],
 'samples/rockbass':['rec|bass|Rock bass (studio, round)'],
 'samples/demo':null, /* the example song of the WAV guide, not an instrument */
 'samples/drs':['kit|Rock kit (DRS)'],
 'samples/drsst':['kit|Rock studio kit (DRS)'],
 'samples/film':null, /* the film orchestra (src/filmorch.js), chosen per song part, not in the band's lists */
 'samples/gtrclean':['rec|gtr|Studio clean guitar (amp capture)'],
 'samples/gtrcrunch':['rec|gtr|Studio crunch guitar (amp capture)'],
 'samples/knight':['rec|ep|Upright piano'],
 'samples/mics/drs':['kit|Rock kit (DRS)'],
 'samples/mics/drsst':['kit|Rock studio kit (DRS)'],
 'samples/mics/naked':['kit|Studio kit (Naked)'],
 'samples/mics/rusty':['kit|Big Rusty rock kit'],
 'samples/mics/unruly':['kit|Vintage kit (Unruly)'],
 'samples/mics/virt':['kit|Studio drums'],
 'samples/naked':['kit|Studio kit (Naked)'],
 'samples/organ/hballad':['rec|ep|Hammond M100 (ballad)'],
 'samples/organ/hblues':['rec|ep|Hammond M100 (blues)'],
 'samples/organ/hgospel':['rec|ep|Hammond M100 (gospel)'],
 'samples/organ/hjazz':['rec|ep|Hammond M100 (jazz, percussion)'],
 'samples/organ/hrock':['rec|ep|Hammond M100 (rock, all drawbars)'],
 'samples/organ/hsoul':['rec|ep|Hammond M100 (soul, percussion)'],
 'samples/pluck/bouzouki':['rec|gtr|Bouzouki'],
 'samples/drumroom':null, /* the room every acoustic kit plays in */
 'samples/pluck/ukulele':['rec|gtr|Ukulele'],
 'samples/pluck/zither':['rec|gtr|Zither'],
 'samples/rusty':['kit|Big Rusty rock kit'],
 'samples/smd-oh':['kit|Studio drums II','kit|Heavy 4-piece kit'],
 'samples/unruly':['kit|Vintage kit (Unruly)'],
 'local-samples/SMDrums':['kit|Studio drums II','kit|Heavy 4-piece kit']};
/* files in those folders that something else plays: they always stay */
export const KEEP={'samples/drs':['rim/4_1.ogg']}; /* the metronome's click (src/metronome.js) */
/* the folders nobody plays any more once these instruments are gone */
export const freed=gone=>Object.keys(FOLDERS).filter(d=>FOLDERS[d]?.length&&FOLDERS[d].every(k=>gone.has(k)));
/* the instruments that still play the same files as this one: that is why those files stay */
export const sharing=(key,gone)=>[...new Set(Object.values(FOLDERS).filter(l=>l?.includes(key)).flat().filter(k=>k!==key&&!gone.has(k)))];

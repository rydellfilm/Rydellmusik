// Dary 26 Dec: "gittarer, pianon, orglar, strings ska alltid finnas både som lead och rythm. i bass valet ska även ingå strings och då kontrabas och cello".
// Every guitar, piano, organ and string sound must be pickable for Lead (harp), Rhythm guitar (gtr) and Keys (ep), and the Bass list must hold
// the strings, double bass and cello among them. Runs the instrument table and the block that shares it, exactly as main.js has them.
import fs from 'node:fs';
globalThis.window = globalThis.window || {}; globalThis.document = globalThis.document || {addEventListener(){},querySelectorAll:()=>[]};
const {instCat} = await import('../src/instcat.js');
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const a = main.indexOf('const CAT={'), b = main.indexOf("{const MAP={'Finger'");
if (a < 0 || b < 0) { console.error('lists-check: could not find the instrument table in main.js'); process.exit(1); }
const CAT = Function('const LOCALPB=[],RJSDATA={normal:[{}]};' + main.slice(a, b) + ';return CAT')();
const WANT = ['Guitars', 'Pianos', 'Organs', 'Strings'], SLOTS = ['gtr', 'harp', 'ep', 'bass'], bad = [];
const ALIAS = n => ['Distortion', 'Jazz', 'Muted', 'Overdrive'].includes(n); // old General MIDI names kept for saved songs; in the bass list the same names are basses, the same recordings are listed under their own names
for (const from of Object.keys(CAT)) for (const n of Object.keys(CAT[from])) {
  const c = instCat(n, from); if (!WANT.includes(c) || ALIAS(n)) continue;
  for (const to of SLOTS) { if (to === 'bass' && c !== 'Strings') continue; if (!(n in CAT[to])) bad.push(`${n} (${c}) is missing for ${to}`); }
}
for (const r of [/contrabass/i, /cello/i]) if (!Object.keys(CAT.bass).some(n => r.test(n))) bad.push(`the Bass list has no ${r.source}`);
if (bad.length) { console.error('lists-check FAILED:\n  ' + [...new Set(bad)].join('\n  ')); process.exit(1); }
console.log(`lists-check ok: every guitar, piano, organ and string sound is pickable as Lead, Rhythm and Keys; the Bass list has strings incl. double bass and cello`);

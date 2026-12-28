// The instruments removed in Tools > All instruments, kept in a file in your user folder: outside the app's code, so an update never brings them
// back, and outside the browser, so clearing its data doesn't either. Read by remove-plugin.js and tools/local-instruments.mjs.
//   removed: gone now.  back: brought back with Undo; a browser that still thinks they are removed learns it from here.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const FILE = () => process.env.P16_REMOVED || path.join(os.homedir(), 'pulse16-removed.json');
export const HOLD = () => process.env.P16_HELD || path.join(os.homedir(), 'pulse16-removed-files'); /* sound files set aside until you undo, or delete them for good */
const strs = L => new Set((L || []).filter(k => typeof k === 'string'));
function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE(), 'utf8')); return { removed: strs(o.removed), back: strs(o.back) }; }
  catch (e) { if (e.code === 'ENOENT') return { removed: new Set(), back: new Set() }; throw new Error('The list of removed instruments could not be read (' + FILE() + ')'); }
}
function write(o) {
  const f = FILE(); fs.writeFileSync(f + '.tmp', JSON.stringify({ app: 'Pulse 16', about: 'Instruments removed in Tools > All instruments', removed: [...o.removed].sort(), back: [...o.back].sort() }, null, 1));
  fs.renameSync(f + '.tmp', f);
}
export const readGone = () => read().removed;
export const readBack = () => read().back;
export function addGone(keys) { const o = read(); for (const k of keys) { o.removed.add(k); o.back.delete(k); } write(o); return o.removed; }
export function dropGone(keys) { const o = read(); for (const k of keys) { o.removed.delete(k); o.back.add(k); } write(o); return o.removed; }
/* a downloaded instrument (src/local/pianobook.json) is removed when it is removed in every part it stands under: a guitar can be both a rhythm and a lead guitar */
export const goneItem = (gone, it) => !!it.slots?.length && it.slots.every(s => gone.has(`rec|${s}|${it.name}`));

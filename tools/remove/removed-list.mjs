// The instruments removed for good in Tools > All instruments, kept in a file in your user folder: outside the app's code, so an update never brings them
// back, and outside the browser, so clearing its data doesn't either. Read by remove-plugin.js and tools/local-instruments.mjs.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const FILE = () => process.env.P16_REMOVED || path.join(os.homedir(), 'pulse16-removed.json');
export function readGone() {
  try { const o = JSON.parse(fs.readFileSync(FILE(), 'utf8')); return new Set((o.removed || []).filter(k => typeof k === 'string')); }
  catch (e) { if (e.code === 'ENOENT') return new Set(); throw new Error('The list of removed instruments could not be read (' + FILE() + ')'); }
}
export function addGone(keys) {
  const all = readGone(); for (const k of keys) all.add(k);
  const f = FILE(); fs.writeFileSync(f + '.tmp', JSON.stringify({ app: 'Pulse 16', about: 'Instruments removed for good in Tools > All instruments', removed: [...all].sort() }, null, 1));
  fs.renameSync(f + '.tmp', f); return all;
}
/* a downloaded instrument (src/local/pianobook.json) is removed when its name is, in any part */
export const goneName = (gone, name) => [...gone].some(k => k.startsWith('rec|') && k.slice(k.indexOf('|', 4) + 1) === name);

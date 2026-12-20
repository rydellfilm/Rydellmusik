// lets node import the app's synth modules (they import a .css file and touch window at load)
import {register} from 'node:module';
globalThis.window=globalThis.window||{};
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s.endsWith('.css'))return {url:'data:text/javascript,',shortCircuit:true};return n(s,c)}`));

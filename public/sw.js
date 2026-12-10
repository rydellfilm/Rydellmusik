// Pulse 16 service worker: the page itself always comes fresh from the network when online (so updates arrive),
// the app files and the recorded instrument samples are kept in a cache so they load fast and work offline once heard.
const APP='pulse16-app-v1',SMP='pulse16-samples-v1';
const SAMPLE_HOSTS=/raw\.githubusercontent\.com|cdn\.jsdelivr\.net|smpldsnds\.github\.io|gleitz\.github\.io|fonts\.(googleapis|gstatic)\.com/;
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(APP).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))));return}
 if(u.origin===location.origin||SAMPLE_HOSTS.test(u.host)){const name=u.origin===location.origin?APP:SMP;
  e.respondWith(caches.open(name).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))))}});

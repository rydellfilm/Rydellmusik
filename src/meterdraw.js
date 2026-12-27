// Draws what moves in the mixer's level meters: the needle of a VU meter, or the bar's cover and its peak line.
// Each meter has a small canvas of its own on top of its face, so a new level changes that little picture and nothing else.
// Before, the levels were CSS variables on the meters: each of the 400 changes a second made the browser work out and paint the
// page around them again, more than all the rest of the app together, and on Dary's PC the sound crackled (Dary, Dec 26).
// The faces, the glass and the colours still come from the style sheets (mixer.css, skins.css): they are read from the
// meter's own <i> (cover or glass) and <u> (line or needle), which stay in place and only stop being shown where the canvas draws them.
const VU='.mxs .mxfd .meter,.br .meter,.dkc .meter',D=new Map(); /* the meters that are drawn: element -> its canvas and sizes */
let RO=null,last=0;
const skin=()=>document.body.className,lightLook=()=>document.body.classList.contains('skin-light'); /* the Light look: smaller pictures, 20 a second */
const rgb=s=>(s.match(/rgba?\([^)]*\)/g)||[]);

const layer=z=>{const c=document.createElement('canvas');c.className='mtrc';c.setAttribute('aria-hidden','true');c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;will-change:transform;z-index:'+z;return c};
/* transferred: a new picture goes straight to the screen without a paint of the page */
const pen=c=>{const o=c.transferControlToOffscreen?c.transferControlToOffscreen():c;return [o,o.getContext('2d')]};

function look(m){const i=m.querySelector('i'),u=m.querySelector('u');if(!i||!u)return null;let c=m.querySelector('.mtrc');
 if(!c){c=layer(1);m.append(c)}
 const w=m.clientWidth,h=m.clientHeight,k=lightLook()?1:Math.min(2,devicePixelRatio||1),X={m,c,w,h,k,skin:skin(),vu:/skin-(vintage|navy)/.test(skin())&&m.matches(VU),at:null};if(!w||!h)return X;
 const ci=getComputedStyle(i),cu=getComputedStyle(u);
 if(X.vu)X.len=u.offsetHeight;else{const g=rgb(ci.backgroundImage);X.cover=g.length>1?g:[ci.backgroundColor];X.line=cu.backgroundColor}
 u.style.setProperty('visibility','hidden','important');i.style.setProperty('visibility',X.vu?'visible':'hidden','important');
 [X.o,X.g]=c._p||(c._p=pen(c));
 X.o.width=Math.round(w*k);X.o.height=Math.round(h*k);return X}

function paint(X,v){const {g,w,h,k}=X;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);
 if(X.vu){const a=(-48+v*96)*Math.PI/180;g.translate(w/2,h-4);g.rotate(a);g.shadowColor='rgba(60,30,0,.4)';g.shadowBlur=1.5*k;g.shadowOffsetX=2*k;g.shadowOffsetY=k;g.fillStyle='#111';g.fillRect(-.6,-X.len,1.2,X.len);g.shadowColor='transparent';return}
 const y=h*(1-m1(v.h/100));let f=X.cover[0];if(X.cover.length>1){f=g.createLinearGradient(0,0,0,Math.max(1,y));X.cover.forEach((c,n)=>f.addColorStop(n/(X.cover.length-1),c))}
 g.fillStyle=f;g.fillRect(0,0,w,y);g.fillStyle=X.line;g.fillRect(0,h*(1-m1(v.p/100))-2,w,2)}
const m1=x=>Math.max(0,Math.min(1,x));

/* a new level for a meter: h = the bar and p = its peak line (0 to 100), vu = the needle (0 to 1.06) */
export function setMeter(m,h,p,vu){m._m={h,p,vu};if(!D.has(m)){D.set(m,null);(RO||(RO=new ResizeObserver(l=>{for(const e of l)if(D.has(e.target))D.set(e.target,null)}))).observe(m)}}

/* draws the meters, from the mixer's own frame loop. The needle glides to its new place, about as fast as it did with the CSS transition */
export function drawMeters(now){const dt=Math.min(100,now-last);if(dt<(lightLook()?48:30))return;last=now;const s=skin(),k=1-Math.exp(-dt/85);
 for(let [m,X] of D){if(!m.isConnected){D.delete(m);RO.unobserve(m);continue}
  if(!X||X.skin!==s){X=look(m);if(!X){D.delete(m);continue}D.set(m,X)}if(!X.w||!X.h)continue; /* not in view */
  const t=m._m;if(X.vu){const v=X.at==null?t.vu:X.at+(t.vu-X.at)*k;if(X.at!=null&&Math.abs(v-X.at)<.0008)continue;X.at=v;paint(X,v)}
  else if(!X.at||Math.abs(t.h-X.at.h)>.25||Math.abs(t.p-X.at.p)>.25)paint(X,X.at=t)}}

/* the activity lamp beside a channel's name: grey when quiet, green to amber by level l (0 to 1), in 10 steps */
export function setLamp(el,l){const v=l>.05?Math.round(Math.min(1,l)*10)/10:-1;if(el._l===v)return;el._l=v;let g=el._g;if(!g){if(v<0)return;el.style.position='relative';const c=layer(0);let o;[o,g]=pen(c);o.width=o.height=1;el._g=g;el.append(c)}
 g.clearRect(0,0,1,1);if(v>=0){g.fillStyle=`rgb(${60+190*v},${200-40*v},70)`;g.fillRect(0,0,1,1)}}

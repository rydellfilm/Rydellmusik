# Vintage steel look: oak/teak side cheek texture (Dary Dec 20 "var noggrann"). python3 tools/wood-cheek.py src/oak-cheek.jpg 5
# Left half = left cheek (chamfer outside), right half = mirrored right cheek; 2x density for sharp screens; tile-seamless vertically.
import numpy as np, sys
from PIL import Image
rng=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 5)
W,H=36,4000   # one cheek at 2x (18 css px), grain runs along H
def smooth1d(n,scale):
    k=max(1,int(scale)); x=rng.standard_normal(n//k+3)
    xi=np.interp(np.arange(n)/k,np.arange(len(x)),x); return xi
def fbm_y(n,scales,amps): return sum(a*smooth1d(n,s) for s,a in zip(scales,amps))
y=np.arange(H)[:,None]; x=np.arange(W)[None,:]
# grain: the board is flat-sawn: lines run lengthwise, drifting slowly sideways with the growth rings
drift=fbm_y(H,[1200,400,120],[14,4,1.0])[:,None]+0.08*x          # sideways wander of the lines, in px
u=(x+drift)                                             # across-grain coordinate
# ring spacing varies: map u through a slowly varying density
dens=1/ (16+6.0*smooth1d(H,700))[:,None]
phase=u*dens*2*np.pi + fbm_y(H,[400],[1.2])[:,None]
ring=0.5+0.5*np.cos(phase)                              # 1 = earlywood (light), 0 = latewood line
late=np.clip((0.35-ring)/0.35,0,1)**1.8                # thin darker latewood lines
soft=ring**3
fine=0.5+0.5*np.cos(u*2*np.pi/4.2+fbm_y(H,[200],[2.0])[:,None])
# pores: fine short dark streaks along the grain
por=rng.random((H//9+2,W))<0.035
por=np.repeat(por,9,axis=0)[:H].astype(float)
por=np.minimum(1,por*(0.4+0.6*rng.random((H,W))))
# colour variation along the board
tone=fbm_y(H,[1400,500],[0.05,0.025])[:,None]
base=np.array([178,134,84])/255      # honey teak/oak (reference photo)
light=np.array([200,158,104])/255
dark=np.array([138,96,56])/255
t=soft*0.55
img=base*(1-t[...,None])+light*t[...,None]
img=img*(1-0.68*late[...,None])+dark*(0.68*late[...,None])
img=img*(1-0.07*por[...,None])*(1-0.05*fine[...,None])
img=img*(1+tone[...,None])
# satin lacquer: very soft sheen across the face, no tube shading; thin light chamfer on the outer edge, shadow where it meets the panel
xs=np.linspace(0,1,W)
sheen=1+0.06*np.exp(-((xs-0.35)/0.28)**2)
img=img*sheen[None,:,None]
edge=np.ones(W); edge[0]=0.55; edge[1]=1.18; edge[2]=1.08; edge[-1]=0.6; edge[-2]=0.78; edge[-3]=0.9
img=img*edge[None,:,None]
# seamless tile: crossfade the last 300 rows into the first
F=300; a=np.linspace(0,1,F)[:,None,None]
top=img[H-F:]*(1-a)+img[:F]*a  # first rows fade from the end of the board into its start
img=img[:H-F].copy();img[:F]=top  # so the last row runs on into the first: no seam when tiled
img=np.clip(img*255,0,255).astype(np.uint8)
left=img; right=img[:,::-1]   # mirror for the left cheek so the chamfer is on the outside
out=np.concatenate([left,right],axis=1)
Image.fromarray(out).save(sys.argv[1],quality=88)

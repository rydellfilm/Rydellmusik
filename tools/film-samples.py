#!/usr/bin/env python3
"""The film orchestra of the Film music tab (src/filmorch.js): real recordings only, all CC0.
Sources: Versilian "VSCO 2 Community Edition" and "Versilian Community Sample Library" (VCSL).
Every file is trimmed to its start, tuned (measured pitch against the note name), brought to one loudness,
long notes get a loop with a crossfaded seam, and it is written as Opus to public/samples/film.
The table with key, tuning, tuning, level, start, loop points, natural level, loudest moment and file name is src/filmorch.json.
usage: python3 tools/film-samples.py <VSCO-2-CE folder> <VCSL folder>   (needs numpy, scipy, soundfile, ffmpeg)
A full run starts the folder over: run tools/film-band.py after it for the guitars, bass and drum kit, and tools/film-solocello.py for the solo cello."""
import sys,os,re,json,glob,subprocess,shutil
from concurrent.futures import ProcessPoolExecutor
import numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt
VS,VC=sys.argv[1].rstrip('/'),sys.argv[2].rstrip('/')
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','public','samples','film');TAB=os.path.join(HERE,'..','src','filmorch.json')
SR=48000;PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
IDI='Idiophones/Struck Idiophones/';MEM='Membranophones/Struck Membranophones/'
# name: (kind, stereo, longest seconds, kbit, [(library, pattern with NOTE, layer, round robin)...]). kind: sus = held and looped, hit = rings by itself
def S(lib,d,pat,lays,rrs=(1,)):return [(lib,d+'/'+pat.replace('{L}',str(l)).replace('{R}',str(r)),i,k) for i,l in enumerate(lays) for k,r in enumerate(rrs)]
INST={
 'violins':('sus',1,7,80,S(VS,'Strings/Violin Section/susVib','VlnEns_susVib_NOTE_v{L}',(1,2))),
 'violas':('sus',1,7,80,S(VS,'Strings/Viola Section/susvib','ViolaEns_susvib_NOTE_v{L}_1',(1,2))),
 'cellos':('sus',1,7,80,S(VS,'Strings/Cello Section/susvib','susvib_NOTE_v{L}_1',(1,3))),
 'basses':('sus',0,7,56,S(VS,'Strings/Solo Contrabass/SusVib','BKCtbss_SusVib_NOTE_v{L}_rr1',(1,3))),
 'violin':('sus',0,8,64,S(VS,'Strings/Solo Violin/Arco Vib','LLVln_ArcoVib_NOTE_{L}',('p','f'))),
 'vlntrem':('sus',1,6,72,S(VS,'Strings/Violin Section/Trem','VlnEns_Trem_NOTE_v{L}',(1,2))),
 'vlatrem':('sus',1,6,72,S(VS,'Strings/Viola Section/trem','Violas_trem_NOTE_v{L}_rr1',(1,2))),
 'vctrem':('sus',1,6,72,S(VS,'Strings/Cello Section/trem','trem_NOTE_v{L}_1',(1,2))),
 'vlnspic':('hit',1,1.4,72,S(VS,'Strings/Violin Section/Spic','VlnEns_Spic_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'vlaspic':('hit',1,1.4,72,S(VS,'Strings/Viola Section/spic','Violas_spic_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'vcspic':('hit',1,1.4,72,S(VS,'Strings/Cello Section/spic','spic_NOTE_v{L}_RR{R}',(1,2),(1,2))),
 'cbspic':('hit',0,1.4,56,S(VS,'Strings/Solo Contrabass/Spic','BKCtbss_Spic_NOTE_v{L}_rr{R}',(1,3),(1,2))),
 'vlnpizz':('hit',1,1.6,72,S(VS,'Strings/Violin Section/Pizz','VlnEns_Pizz_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'vlapizz':('hit',1,1.8,72,S(VS,'Strings/Viola Section/pizz','ViolaEns_pizz_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'vcpizz':('hit',1,2.2,72,S(VS,'Strings/Cello Section/pizzT','pizzT_NOTE_v{L}_RR{R}',(1,2),(1,2))),
 'cbpizz':('hit',0,3,64,S(VS,'Strings/Solo Contrabass/Pizz','BKCtbss_Pizz_NOTE_v{L}_rr{R}',(1,3),(1,2))),
 'horn':('sus',0,7,64,S(VS,'Brass/F Horn/sus','MOHorn_sus_NOTE_v{L}_1',(1,3))),
 'hornstac':('hit',0,1.6,56,S(VS,'Brass/F Horn/stac','MOHorn_stac_NOTE_v{L}_rr{R}',(1,3),(1,2))),
 'trumpet':('sus',0,7,64,S(VS,'Brass/Trumpet/sus','Sum_SHTrumpet_sus_NOTE_v{L}_rr1',(1,3))),
 'trpstac':('hit',0,1.2,56,S(VS,'Brass/Trumpet/stac','Sum_SHTrumpet_stac_NOTE_v{L}_rr{R}',(1,3),(1,2))),
 'trpmute':('sus',0,6,64,S(VS,'Brass/Trumpet/straightM-sus','Sum_SHTrumpet_straightM-sus_NOTE_v{L}_rr1',(1,3))),
 'trombone':('sus',0,6,64,S(VS,'Brass/Tenor Trombone/sus','tenortbn_sus_NOTE_v{L}_1',(1,3))),
 'tbnstac':('hit',0,1.4,56,S(VS,'Brass/Tenor Trombone/stac','tenortbn_stac_NOTE_v{L}_rr{R}',(1,3),(1,2))),
 'tuba':('sus',0,5,56,S(VS,'Brass/Tuba/sus','Tuba3_sus_NOTE_v{L}_rr1_Mid',(1,2))),
 'tubastac':('hit',0,1.4,56,S(VS,'Brass/Tuba/stac','Tuba3_stac_NOTE_v{L}_rr{R}_Sum',(1,2),(1,2))),
 'flute':('sus',0,6,64,S(VS,'Woodwinds/Flute/susvib','LDFlute_susvib_NOTE_v1_{R}',(1,),(1,))),
 'flutestac':('hit',0,1,56,S(VS,'Woodwinds/Flute/stac','LDFlute_stac_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'piccolo':('sus',0,4,64,S(VS,'Woodwinds/Piccolo/Sus','piccolo_NOTE_sustain1',(1,))),
 'oboe':('sus',0,6,64,S(VS,'Woodwinds/Oboe/Vib','Oboe_Vib_NOTE_v{L}_Main',(1,3))),
 'oboestac':('hit',0,1,56,S(VS,'Woodwinds/Oboe/Stacc','Oboe_Stacc_NOTE_v{L}_rr{R}_Main',(1,3),(1,2))),
 'clarinet':('sus',0,7,64,S(VS,'Woodwinds/Clarinet/susLong','DCClar_susLong_NOTE_v{L}_rr1_sum',(1,3))),
 'clarstac':('hit',0,1,56,S(VS,'Woodwinds/Clarinet/stac','DCClar_stac_NOTE_v{L}_rr{R}_sum',(1,3),(1,2))),
 'bassoon':('sus',0,6,64,S(VS,'Woodwinds/Bassoon/vib','PSBassoon_NOTE_v{L}_1',(1,2))),
 'bassoonstac':('hit',0,1,56,S(VS,'Woodwinds/Bassoon/stac','PSBassoon_NOTE_v{L}_rr{R}',(1,2),(1,2))),
 'harp':('hit',1,8,72,[(VS,'Strings/Harp/KSHarp_NOTE_'+x,0,0) for x in ('mf','f','mp')]),
 'piano':('hit',1,10,64,S(VC,'Chordophones/Zithers/Grand Piano, Steinway B/Sus','JHPiano_Sus_Close_NOTE_vl{L}_rr1',(2,3,4))),
 'glock':('hit',0,5,72,S(VC,IDI+'Glockenspiel','glock_medium_NOTE_01',(1,))),
 'xylo':('hit',0,1.6,64,S(VC,IDI+'Xylophone/Medium Mallets','Xylo_Medium_NOTE_{L}_01_far',('pp','ff'))),
 'marimba':('hit',0,3.5,64,S(VC,IDI+'Marimba','Marimba_hit_Outrigger_NOTE_{L}_01',('soft','loud'))),
 'vibes':('hit',0,7,72,S(VC,IDI+'Vibraphone/Soft Mallets','Vibes_soft_NOTE_v{L}_rr1_Main',(1,2))),
 'vibesbow':('sus',0,7,72,S(VC,IDI+'Vibraphone/Bowed','Vibes_bowed_NOTE_rr1_Main',(1,))),
 'tubular':('hit',0,9,72,[(VC,IDI+'Tubular Bells 1/chimes_NOTE_'+x,1,0) for x in ('ff_rr1','ff_rr2','f_rr1','fff_rr1')]),
 'handchime':('hit',0,5,72,S(VC,IDI+'Hand Chimes','sus_NOTE_r01_main',(1,))),
 'kalimba':('hit',0,3,64,[(VC,f'Idiophones/Plucked Idiophones/Kalimba, Kenya/Mbira6_Normal_MainSpirit_NOTE_k{k}_vl3_rr2',0,0) for k in (1,8,12,15,7,2,6,13,10,14,11)]),
 'glass':('sus',0,8,72,[(VC,f'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass{k}_NOTE_Slow_{n}_Main',0,0) for k,n in ((1,1),(2,1),(3,1),(4,2))]),
 'harmonica':('sus',0,6,64,S(VC,'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib','Hohner-Super64_Vib_NOTE',(1,))),
 'psaltery':('sus',0,5,64,[(VC,f'Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow/BowedPsaltery_NOTE_Main_LongBow_rr{r}',0,0) for r in (1,2)]),
}
# struck and special sounds without a pitch: General MIDI drum keys where there is one, soft to loud
P=lambda d,*f:[(VS,'Percussion/'+x,i,0) for i,x in enumerate(f)] if d=='p' else [(VC,d+x,i,0) for i,x in enumerate(f)]
PERC={36:(4.5,P('p',*[f'BDrumNewhit_v{v}_rr1_Sum' for v in (2,4,5,7)])),35:(4.5,P(MEM+'Bass Drum 2/','bassdrum_hit_mp1','bassdrum_hit_f','bassdrum_hit_ff')),24:(7,P(MEM+'Bass Drum 2/','bassdrum_roll_mp','bassdrum_roll_ff')),
 38:(1.5,P('p','Snare2-HitSN_v1_rr1_Sum','Snare2-HitSN_v5_rr1_Sum','Snare2-HitSN_v9_rr1_Sum')),40:(1.5,P('p','Snare2-HitSN_v1_rr2_Sum','Snare2-HitSN_v5_rr2_Sum','Snare2-HitSN_v9_rr2_Sum')),
 25:(6,P('p','Snare2-rollSN_v1_rr1_Sum','Snare2-rollSN_v5_rr1_Sum')),
 49:(6,P('p','cymbal-crash1_pp_rr1','cymbal-crash1_mp_rr1','cymbal-crash1_mf_rr1','cymbal-crash1_ff_rr1')),51:(6,P('p','susCymb1-hit_pp_rr1','susCymb1-hit_mp_rr1','susCymb1-hit_f_rr1')),
 55:(5,P('p','susCymb1-cresc-Short_v1')),57:(8,P('p','susCymb1-cresc-Median_v1')),59:(12,P('p','susCymb1-cresc-Long_v1')),
 52:(10,P('p','gongHit_p','gongHit_mf','gongHit_f','gongHit_fff')),
 54:(1.5,P(IDI+'Tambourine 1/','Tamb1_Hit_v1_rr1_Mid','Tamb1_Hit_v2_rr1_Mid')),70:(1,P(IDI+'Shaker, Large/','LShaker_Shake1D_rr2_Mid')),69:(1,P(IDI+'Shaker, Large/','LShaker_Shake1U_rr1_Mid')),
 56:(1.2,P('p','Cowbell1_Hit_v2_rr1_Sum','Cowbell1_Hit_v4_rr1_Sum')),58:(2.5,P(IDI+'Vibraslap/Legacy/','vibraslap_rr1')),37:(1.2,P(IDI+'Slapstick/','slapstick_quiet_rr1','slapstick_rr1')),
 39:(1.2,P(IDI+'Claps/','SoloClap_vl2','Clap_rr1')),73:(1.5,P('p','Guiro-Hit_v1_rr1_Sum')),74:(2.6,P('p','Guiro-Slow_v1_Sum')),75:(1.2,P('p','Claves1_Hit_v1_rr1_Sum','Claves1_Hit_v3_rr1_Sum')),
 76:(1,P(IDI+'Woodblock/','wood_click_pp_rr1','wood_click_f_rr1')),77:(1,P(IDI+'Woodblock/','wood_click3_vl1','wood_click3_vl2')),
 80:(1.2,P(IDI+'Triangles/','Triangle3_HitM_v1_rr1_Mid','Triangle3_HitM_v2_rr1_Mid')),81:(5,P(IDI+'Triangles/','Triangle3_Hit_v1_rr1_Mid','Triangle3_Hit_v2_rr1_Mid')),
 83:(1.5,P('p','Sleighbells_Hit_v1_rr1_Mid')),84:(6,P(IDI+'Mark Trees/Legacy/','windchimes_asc1')),85:(6,P(IDI+'Mark Trees/Legacy/','windchimes_desc1')),
 86:(3,P(IDI+'Flexatone/','flexatone1')),87:(3,P(IDI+'Ratchet/','Ratchet1_Crank_rr1_Mid')),88:(2,P('Aerophones/Edge-blown Aerophones/Ball Whistle/','Main_BallWhistle_Short-001')),
 89:(5,P('Aerophones/Free Aerophones/Siren/','Main_SirenWhistle-002')),
 41:(3.5,P(MEM+'Tom 2/Mallet/',*[f'TomL_HitM_v{v}_rr1_Mid' for v in (2,3,4)])),45:(3.5,P(MEM+'Tom 1/Mallet/',*[f'TomH_HitM_v{v}_rr1_Mid' for v in (2,3,4)])),
 90:(2,P('p','Anvil_Hit1_v1_Sum','Anvil_Hit1_v3_Sum')),91:(2,P('p','BrakeDrum1_Hammer_v1_Sum','BrakeDrum1_Hammer_v3_Sum')),
 60:(1.2,P('p','LogDrumHi_MedM_v1_rr1_Sum','LogDrumHi_MedM_v3_rr1_Sum')),61:(1.2,P('p','LogDrumLo_MedM_v1_rr1_Sum','LogDrumLo_MedM_v3_rr1_Sum'))}
FX={36:(12,P('p','gongscrape_mf')),37:(12,P('p','gongscrape_pp')),38:(12,P('p','susCymb1-bow-1')),39:(12,P('p','susCymb1-bow-2')),40:(12,P('p','susCymb1-bow-3')),41:(12,P('p','susCymb1-bow-4')),
 42:(8,P('p','bassdrum_rub1_v1')),43:(8,P('p','bassdrum_rub2_v1')),44:(8,P('p','bassdrum_rub3_v1')),45:(8,P('p','bassdrum_rub4_v1')),46:(8,P('p','alien1_pp','alien1_ff')),47:(8,P('p','alien2_f')),48:(8,P('p','alien3_f')),
 49:(6,P('p','vibraring_v1_rr1')),50:(8,P('p','susCymb1-scrape1_v1')),51:(8,P('p','susCymb1-scrape2_v1')),52:(8,P(IDI+'Brake Drum/','BrakeDrum1_Bowed_rr2_Mid')),53:(8,P(IDI+'Brake Drum/','BrakeDrum2_Bowed_rr1_Mid'))}
TIMP=[('1B',38.64),('1C',39.98),('7B',42.78),('7A',43.75),('3A',46.15),('3B',48.06),('3C',50.03),('4A',53.31),('5B',57.02)] # measured, see src/timpani.js
ROLL=[(1,41.72,3,5),(2,47.65,3,5),(3,49.13,3,5),(4,52.07,3,5),(5,54.99,2,4)]

def read(f):
    x,sr=sf.read(f,dtype='float32',always_2d=True)
    if sr!=SR:g=np.gcd(sr,SR);x=resample_poly(x,SR//g,sr//g,axis=0).astype(np.float32)
    return x if x.shape[1]>1 else np.repeat(x,2,1)
SOS=butter(2,55,'highpass',fs=SR,output='sos')
def rms(x):return float(np.sqrt((sosfilt(SOS,x,axis=0)**2).mean()+1e-12))
def env(x,ms=10):w=SR*ms//1000;n=len(x)//w;return np.sqrt((x[:n*w].reshape(n,-1)**2).mean(1)+1e-12),w
def pitch(x,target):
    """cents the recording is off from `target` (float key); harmonic comb around the wanted note"""
    a=int(.25*SR);n=min(len(x)-a,2*SR)
    if n<SR//3:a=int(.05*SR);n=min(len(x)-a,SR)
    y=x[a:a+n].mean(1)*np.hanning(n);N=2**19;F=np.abs(np.fft.rfft(y,N));best=(-1,0)
    for c in np.arange(-70,71,2):
        f=440*2**((target+c/100-69)/12);s=0
        for h in range(1,9):
            k=f*h*N/SR
            if k<N/2-3:s+=F[int(k)-1:int(k)+3].max()**.5/h**.5
        if s>best[0]:best=(s,c)
    return best[1],best[0]
def tuned(name,x,k):
    c=pitch(x,k)[0];return c if abs(c)<=45 or name in('kalimba','glass') else 0 # further off than a player would be: the measurement is wrong, not the note
def octave(x,k):
    """which octave the file tag means: 0 or +12 (libraries differ in calling middle C C3 or C4)"""
    y=x[int(.2*SR):int(.2*SR)+min(len(x)//2,SR)].mean(1);y=y*np.hanning(len(y));N=2**18;F=np.abs(np.fft.rfft(y,N))
    def s(m):
        f=440*2**((m-69)/12);v=[F[max(0,int(f*h*N/SR*.985)):int(f*h*N/SR*1.015)+2].max() for h in (1,2,3,4,5,6) if f*h*1.02<SR/2];odd=v[0]+(v[2] if len(v)>2 else 0)+(v[4] if len(v)>4 else 0);return odd/(sum(v)+1e-9)
    return 12 if s(k)<.12 else 0
def key(tag):m=re.match(r'([A-G])(#?)(-?\d)$',tag);return 12*(int(m[3])+1)+PC[m[1]]+(1 if m[2] else 0)
def loopit(x,xf=.35):
    """the end flows back into the middle: the last xf seconds are blended with what comes before the loop's start"""
    n=len(x);X=int(xf*SR);e,w=env(x,50);best=None
    for ls in range(int(1.2*SR),max(int(1.2*SR)+1,n-int(2.2*SR)),int(.1*SR)):
        a,b=x[ls-X:ls],x[n-X:n];ra,rb=np.sqrt((a**2).mean()),np.sqrt((b**2).mean());d=abs(20*np.log10(ra/rb))
        c=float((a*b).sum()/np.sqrt((a**2).sum()*(b**2).sum()+1e-12));s=d*1.0-c*1.5-(n-ls)/SR*.12
        if best is None or s<best[0]:best=(s,ls,c)
    _,ls,c=best;t=np.linspace(0,1,X)[:,None];c=max(0,min(.95,c));up=np.sin(t*np.pi/2);dn=np.cos(t*np.pi/2);nrm=np.sqrt(up**2+dn**2+2*c*up*dn)
    y=x.copy();y[n-X:]=(x[n-X:]*dn+x[ls-X:ls]*up)/nrm;return y,ls/SR,n/SR
def save(y,name,fn,st,kb):
    d=os.path.join(OUT,name);os.makedirs(d,exist_ok=True);y=y if st else y.mean(1,keepdims=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(y.shape[1]),'-i','-','-c:a','libopus','-b:a',f'{kb}k','-vbr','on',os.path.join(d,fn+'.ogg')],input=y.astype('<f4').tobytes(),check=True)
def job(a):
    name,kind,st,maxd,kb,f,k,lay,rr=a;x=read(f);e,w=env(x);pk=e.max()
    if kind=='sus':
        body=np.median(np.sort(e)[int(len(e)*.35):]);i=int(np.argmax(e>body*.05));x=x[max(0,i*w-int(.01*SR)):];e,w=env(x);tail=len(e)-1-int(np.argmax(e[::-1]>body*.6));x=x[:max(int(1.5*SR),(tail-6)*w)];x=x[:int(maxd*SR)]
        on=float(np.argmax(e>body*.5))*w/SR;cents=0 if name=='timproll' else tuned(name,x,k)
        ls=le=0
        if len(x)>int(2.4*SR):
            x,ls,le=loopit(x);x=np.concatenate([x,x[int(ls*SR):int(ls*SR)+int(.05*SR)]]) # a little past the seam, so the decoder never runs out
        else:x[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None]
        lvl=rms(x[int(min(on+.2,.8)*SR):])
    else:
        i=int(np.argmax(e>pk*.12));hop=48;j=max(0,(i-2)*w);fine=np.abs(x[j:j+4*w]).max(1);t=int(np.argmax(fine>np.abs(x).max()*.04));x=x[max(0,j+t-hop):];x[:hop]*=np.linspace(0,1,hop)[:,None]
        e,w=env(x);end=len(e)-1-int(np.argmax(e[::-1]>pk*10**(-52/20)));n=min(len(x),int(maxd*SR),(end+2)*w);x=x[:n].copy();fo=min(n//2,int((.6 if maxd>4 else .2)*SR));x[-fo:]*=(np.linspace(1,0,fo)**2)[:,None]
        on=0;ls=le=0;cents=0 if k is None or name in('perc','fx','kit','timp','timproll','hand','phu','tabla','brush','palma','side','congas','strat') else tuned(name,x,k);lvl=max(rms(x[i0:i0+int(.25*SR)]) for i0 in range(0,max(1,min(len(x),2*SR)-int(.2*SR)),int(.05*SR)))
        if name in('perc','fx','kit','hand','phu','tabla','brush','palma','side','congas'):lvl=max(lvl,np.abs(x).max()/6)
    g=.1/lvl;pkx=np.abs(x).max()*g
    if pkx>.95:g*=.95/pkx
    fn=f"{int(round(k)):d}_{lay}"+(f"_{rr}" if rr else '');save(x*g,name,fn,st,kb)
    return name,[round(float(k)+cents/100,2),lay,rr,round(.1/(lvl*g),3),round(on,3),round(ls,4),round(le,4),round(20*np.log10(lvl),1),round(float(np.argmax(env(x,50)[0]))*.05,2),fn],round(len(x)/SR,2)
def main():
    jobs=[];only=sys.argv[3].split(',') if len(sys.argv)>3 else None
    for name,(kind,st,maxd,kb,pats) in INST.items():
        if only and name not in only:continue
        got={}
        for root,pat,lay,rr in pats:
            for f in glob.glob(glob.escape(root+'/'+pat+'.wav').replace('NOTE','*')):
                m=re.search(re.escape(os.path.basename(pat)).replace('NOTE',r'([A-G]#?-?\d)')+r'\.wav$',f)
                if m:got.setdefault((key(m[1]),lay,rr),f)
        if not got:print('NOTHING for',name);continue
        L=sorted(got);v=[octave(read(got[q]),q[0]) for q in L[::max(1,len(L)//9)]];up=12 if sum(1 for a in v if a)>len(v)/2 else 0
        up=OCT.get(name,up);print(name,len(got),'files, tags',f'+{up}' if up else 'as written',v)
        jobs+=[(name,kind,st,maxd,kb,f,k+up,lay,rr) for (k,lay,rr),f in got.items()]
    for nm,T in (('perc',PERC),('fx',FX)):
        if only and nm not in only:continue
        for k,(maxd,L) in T.items():
            for root,p,lay,rr in L:
                f=root+'/'+p+'.wav'
                if os.path.exists(f):jobs.append((nm,'hit',1,maxd,72,f,k,lay,rr))
                else:print('missing',f)
    if not only or 'timp' in only:
        for d,p in TIMP:
            for lay,v in enumerate((2,3,5)):jobs.append(('timp','hit',1,4.5,72,f'{VC}/{MEM}Timpani 2/Hit/Timpani{d}_hit_v{v}_rr1_main.wav',p,lay,0))
        for d,p,a,b in ROLL:
            for lay,v in enumerate((a,b)):jobs.append(('timproll','sus',1,7,72,f'{VC}/{MEM}Timpani 1/Roll/Timpani{d}_Roll_v{v}_rr1_Sum.wav',p,lay,0))
    jobs=[j for j in jobs if os.path.exists(j[5]) or print('missing',j[5])]
    if not only:shutil.rmtree(OUT,ignore_errors=True)
    tab=json.load(open(TAB)) if only and os.path.exists(TAB) else {}
    for j in jobs:tab.pop(j[0],None)
    with ProcessPoolExecutor(4) as ex:
        for name,row,_ in ex.map(job,jobs,chunksize=6):
            kind='sus' if name=='timproll' or name in INST and INST[name][0]=='sus' else 'hit';tab.setdefault(name,{'k':kind,'z':[]})['z'].append(row)
    for t in tab.values():t['z'].sort()
    open(TAB,'w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':'),default=float) for k,v in tab.items())+'\n}\n');print(len(jobs),'files')
OCT={} # set by hand where the octave test is unsure
if __name__=='__main__':main()

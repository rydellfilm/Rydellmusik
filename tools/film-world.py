#!/usr/bin/env python3
"""The film orchestra's instruments from around the world, for the genres Tibet, Japan, Greece, Scotland, Arabic, Africa and Finland of the Film music tab. Real recordings only.
Prepared like the orchestra (tools/film-samples.py): trimmed, tuned, equally loud, as Opus in public/samples/film. Held notes keep the loops their makers cut.
Sources (all CC0, except bowl, ney and shaku with some CC BY 4.0 recordings: FILM in src/filmorch.js names them in `by`, the tab shows the credit):
 ohmpacks (github.com/singpentinkhappy/ohmpacks, sounds/world*, with sitar and tabla; every recording and its licence in sounds/licenses/freesound.md), VCSL, Karoryfer Gogodze Phu vol. I (Ghanaian drums) and
 Cithara Barbarica (lyre), FreePats Button Accordion HN, Spanish Classical Guitar and World Percussion (flamenco cajon, claps, castanets, maracas; slaps on bongos), SP-Kora and SP-whistle (Simone Piervergili), the warm trumpet from TinySOL (zenodo.org/records/3685367, CC BY 4.0), Big Rusty Drums with brushes, VocalSet's male6 by tools/film-voice.py (CC BY 4.0), and the app's own bouzouki, zither and Hammond M100 in public/samples. The mandolin (Philharmonia) is only measured, see remote().
usage: python3 -I tools/film-world.py <ohmpacks> <VCSL> <gogodze-phu-vol-i> <cithara-barbarica> <button-accordion-HN> <spanish-classical-guitar> <world-percussion> <SP-Kora> <SP-whistle> <TinySOL> <Stratocaster from tools/film-strat.py> <singer from tools/film-voice.py> [only these instruments ...]"""
import sys,os,re,json,glob,subprocess,tempfile,importlib.util
from concurrent.futures import ProcessPoolExecutor
OHM,VC,PHU,CITH,ACC,NYL,WP,KORA,WHI,SOL,STRAT,VOX=[a.rstrip('/') for a in sys.argv[1:13]];ONLY=sys.argv[13:];sys.argv=[sys.argv[0],'-','-'];HERE=os.path.dirname(os.path.abspath(__file__));P=os.path.join(HERE,'..','public','samples')
sp=importlib.util.spec_from_file_location('film_samples',os.path.join(HERE,'film-samples.py'));F=importlib.util.module_from_spec(sp);sys.modules['film_samples']=F;sp.loader.exec_module(F)
import numpy as np,soundfile as sf
SR=F.SR;MEM=f'{VC}/Membranophones/Struck Membranophones/';IDI=f'{VC}/Idiophones/Struck Idiophones/'
# these long notes come from played phrases: file's key -> (its strongest partial, the key it sounds as)
STEADY={'ney':{59.7:(71.7,71.7),61.9:(73.9,73.9),71.4:(71.4,71.4)},'shaku':{60.0:(71.9,60),72.2:(72.1,72.1)}}
NOTE={'db':'C#','eb':'D#','gb':'F#','ab':'G#','bb':'A#'}
def steady(x,m,keep=.3):
    """a breath instrument taken from a phrase wanders in pitch: the wandering round key `m` (its strongest partial) is made smaller. Gives the sound and the new place of every old sample"""
    n,h=4096,512;c=440*2**((m-69)/12);y=x.mean(1);w=np.hanning(n);N=8*n;b=SR/N;lo,hi=int(c*2**(-1.6/12)/b),int(c*2**(1.6/12)/b)+1;d=[]
    for i in range(0,len(y)-n,h):
        G=np.abs(np.fft.rfft(y[i:i+n]*w,N))[lo:hi];j=int(G.argmax());d.append(12*np.log2((lo+j)*b/c))
    d=np.convolve(np.pad(np.array(d),3,'edge'),np.ones(7)/7,'valid');at=np.arange(len(d))*h+n/2;dev=np.interp(np.arange(len(y)),at,d)*(1-keep);to=np.concatenate([[0],np.cumsum(2**(dev/12))]);t=np.interp(np.arange(int(to[-1])),to,np.arange(len(to)))
    t=np.clip(t,0,len(y)-1.001);i=t.astype(int);u=(t-i)[:,None];return (x[i]*(1-u)+x[i+1]*u).astype(np.float32),to
def looped(a):
    """a held note with the loop its maker cut (seconds in the file)"""
    name,st,kb,f,k,lay,rr,ls,le=a;x=F.read(f)
    if name in STEADY and round(k,1) in STEADY[name]:
        m,k=STEADY[name][round(k,1)];x,to=steady(x,m);ls,le=to[int(ls*SR)]/SR,to[int(le*SR)]/SR
    e,w=F.env(x);body=np.median(e[len(e)//4:]);i=max(0,int(np.argmax(e>body*.05))*w-int(.01*SR));i=min(i,int(ls*SR)-int(.05*SR));i=max(0,i)
    a0,a1=int(ls*SR)-i,int(le*SR)-i;x=x[i:].copy();X=min(int(.012*SR),a0);u=np.linspace(0,1,X)[:,None];x[a1-X:a1]=x[a1-X:a1]*(1-u)+x[a0-X:a0]*u;x=np.concatenate([x[:a1],x[a0:a0+int(.05*SR)]]);n=int(.004*SR);x[:n]*=np.linspace(0,1,n)[:,None]
    e,w=F.env(x);on=float(np.argmax(e>body*.5))*w/SR;lvl=F.rms(x[a0:a1]);g=.1/lvl;pk=np.abs(x).max()*g
    if pk>.95:g*=.95/pk
    if name in ('ney','shaku','bansuri'):k=settled(x[a0:a1],k)
    fn=f'{k*10:.0f}_{lay}'+(f'_{rr}' if rr else '');F.save(x*g,name,fn,st,kb)
    return name,[round(float(k),2),lay,rr,round(.1/(lvl*g),3),round(on,3),round(a0/SR,4),round(a1/SR,4),round(20*np.log10(lvl),1),0,fn]
def settled(x,k):
    """where a breath instrument's held part really sits (its makers' figure can be a quarter of a step out)"""
    o=[]
    for i in range(0,len(x)-int(.17*SR),int(.05*SR)):
        y=x[i:i+int(.17*SR)].mean(1);G=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<17));b=SR/(1<<17);t=[]
        for h in (1,2):
            c=440*2**((k-69)/12)*h;lo,hi=int(c*2**(-.9/12)/b),int(c*2**(.9/12)/b);j=int(G[lo:hi].argmax());t.append((G[lo+j],12*np.log2((lo+j)*b/c)))
        o.append(max(t)[1])
    d=float(np.median(o)) if o else 0;return k+d if abs(d)<.5 else k
def run(j):return looped(j[1:]) if j[0]=='loop' else F.job(j[1:])[:2]
def pack(folder,ident):return [z for i in json.load(open(f'{OHM}/sounds/{folder}/pack.json'))['instruments'] if i['id']==ident for z in i['zones']]
PHIL='https://raw.githubusercontent.com/skratchdot/philharmonia-samples/master/audio/mandolin/'
def remote(a):
    """Philharmonia's mandolin may be used in any music but not passed on as samples: the app plays it from its public backup, only what was measured here goes in the table (times count from the first pick)"""
    name,note,dyn,lay,k=a;fn=f'mandolin_{note}_very-long_{dyn}';x=b''
    r=subprocess.run(['curl','-sf','--retry','3',PHIL+fn+'.mp3'],capture_output=True)
    if r.returncode:return None
    d=tempfile.mkdtemp();f=d+'/a.mp3';open(f,'wb').write(r.stdout);w=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;os.remove(f);os.rmdir(d)
    x=np.frombuffer(w,np.float32);x=np.repeat(x[int(np.argmax(np.abs(x)>np.abs(x).max()*.05)):,None],2,1);c=F.pitch(x,k)[0];c=c if abs(c)<40 else 0;ls=le=0
    if 'tremolo' in dyn:
        e,h=F.env(x,20);n=(len(e)-int(np.argmax(e[::-1]>np.median(e)*.6))-4)*h;W=int(.05*SR);best=(9,0,0) # the best place to go round: the sound just before both ends is most alike
        for a0 in range(int(.5*SR),int(1.0*SR),240):
            A=x[a0-W:a0,0]
            for b0 in range(max(a0+int(.6*SR),n-int(.5*SR)),n,240):
                B=x[b0-W:b0,0];q=float(((A-B)**2).sum()/((A**2).sum()+(B**2).sum()+1e-9));best=min(best,(q,a0,b0))
        # finer
        q,a0,b0=best
        for b1 in range(b0-240,min(len(x),b0+240),4):
            A,B=x[a0-W:a0,0],x[b1-W:b1,0];q1=float(((A-B)**2).sum()/((A**2).sum()+(B**2).sum()+1e-9));best=min(best,(q1,a0,b1))
        ls,le=best[1]/SR,best[2]/SR;lvl=F.rms(x[int(.2*SR):int(le*SR)])
    else:lvl=max(F.rms(x[i:i+int(.25*SR)]) for i in range(0,int(.5*SR),2400))
    return name,[round(k+c/100,2),lay,0,round(.1/lvl,3),0,round(ls,5),round(le,5),round(20*np.log10(lvl),1),0,fn],len(x)/SR
def main():
    J=[]
    def hit(name,f,k,lay=0,rr=0,st=0,maxd=5,kb=64):J.append(('hit',name,'hit',st,maxd,kb,f,k,lay,rr))
    # plucked and struck, from ohmpacks. The recording's own measured pitch is the key
    for name,folder,ident,keep,maxd in (('qanun','world-more','qanun',lambda k:1,4),('saz','world-more','baglama',lambda k:1,2.2),('gayageum','world-more','gayageum',lambda k:1,6),('bowl','world-more','bowl',lambda k:1,12),
      ('sitar','world-more','sitar',lambda k:1,4),('koto','world-extra','koto',lambda k:k>55 and not 57<k<58 and not 60<k<63 and not 67<k<68,4),('oud','world-more','oud',lambda k:42<k<49,3)):
        for z in pack(folder,ident):
            if keep(z['root']):hit(name,f"{OHM}/sounds/{folder}/{z['file']}",z['root'],maxd=maxd)
    for name,folder,ident,keep in (('ney','world-more','ney',lambda k:not 61<k<61.6 and not 64<k<66 and k<72),('shaku','world-extra','shakuhachi',lambda k:1),('bansuri','world','bansuri',lambda k:not 88<k<89),('pipes','world','bagpipe',lambda k:k>60),('drones','world','bagpipe',lambda k:k<60)):
        seen=set()
        for z in pack(folder,ident):
            if not keep(z["root"]) or round(z['root'],1) in seen:continue
            seen.add(round(z['root'],1));f=f"{OHM}/sounds/{folder}/{z['file']}";sr=sf.info(f).samplerate;J.append(('loop',name,0,64,f,z['root'],0,0,z['loopStart']/sr,z['loopEnd']/sr))
    # VCSL
    for lay,v in enumerate((2,3)):
        for f in glob.glob(f'{VC}/Chordophones/Composite Chordophones/Folk Harp/EWHarp_Normal_*_v{v}_RR1.wav'):hit('folkharp',f,F.key(re.search(r'Normal_([A-G]#?\d)',f)[1])+12,lay,0,1,6,72)
    for lay in range(3):
        for f in glob.glob(f'{IDI}Balafon/**/EthnicXylo_tradM_*_vl{lay+1}_rr*_Mid.wav',recursive=True):hit('balafon',f,F.key(re.search(r'tradM_([A-G]#?\d)',f)[1])+12,lay,0,0,2)
    for f in glob.glob(f'{VC}/Idiophones/Plucked Idiophones/Mbira dzaVadzimu*/MBira4_pluck_Main_*.wav'):
        m=re.search(r'Main_([A-G]#?\d)_(\d+)_',f);k=F.key(m[1])+12;rr=sum(1 for j in J if j[1]=='mbira' and j[7]==k);hit('mbira',f,k,0,rr,0,3.5)
    # the lyre: ten strings, fingers and nails, three takes each (the string its files call b5 sounds a)
    for lay,d in enumerate(('finger','nail')):
        for f in sorted(glob.glob(f'{CITH}/Samples/{d}/cithara_*_{d}_rr[123].wav')):
            n,o,r=re.search(r'cithara_([a-g]b?)(\d)_\w+_rr(\d)',f).groups();n='a' if n+o=='b5' else n;hit('lyre',f,F.key(NOTE.get(n,n.upper())+o),lay,int(r)-1,0,5)
    # the app's own bouzouki, zither, Hammond organ
    for lay,d in enumerate(('soft','midhard','hard')):
        for f in glob.glob(f'{P}/pluck/bouzouki/*_{d}.ogg'):hit('bouzouki',f,int(os.path.basename(f).split('_')[0]),lay,0,0,4)
    for f in glob.glob(f'{P}/pluck/zither/*_[12].ogg'):
        k,r=os.path.basename(f)[:-4].split('_');hit('zither',f,int(k),0,int(r)-1,0,5)
    for k,(f,c,a,b) in json.load(open(os.path.join(HERE,'..','src','organ.json')))['hballad'].items():
        if int(k)%3==0 and 36<=int(k)<=93:J.append(('loop','hammond',0,64,f'{P}/organ/hballad/{f}',int(k)+c/100,0,0,a,b))
    # accordion: file names give the note, the .sfz its tuning and loop
    for m in re.finditer(r'<region> sample=(?!rel/)(.+?\.flac) pitch_keycenter=(\d+).*?tune=(-?\d+)\s+loop_start=(\d+) loop_end=(\d+)',open(glob.glob(f'{ACC}/*.sfz')[0]).read()):
        f=f'{ACC}/{m[1]}';sr=sf.info(f).samplerate;J.append(('loop','accordion',0,64,f,int(m[2])-int(m[3])/100,0,0,int(m[4])/sr,int(m[5])/sr))
    # drums without a pitch: hands on frame drums and darbuka, bells and cymbals; the five drums of a Ghanaian ensemble, bell and shaker
    def d(name,k,maxd,*L):
        for lay,fs in enumerate(L):
            for rr,f in enumerate(fs if isinstance(fs,tuple) else (fs,)):hit(name,f,k,lay,rr,1,maxd,72)
    FD=MEM+'Frame Drum/HDrum';d('hand',36,3.6,*[tuple(f'{FD}L_Hit_v{v}_rr{r}_Sum.wav' for r in (1,2)) for v in (2,3)]);d('hand',37,1.6,*[tuple(f'{FD}L_HitMuted_v{v}_rr{r}_Sum.wav' for r in (1,2)) for v in (2,3)])
    d('hand',41,2.4,*[tuple(f'{FD}S_Hit_v{v}_rr{r}_Sum.wav' for r in (1,2)) for v in (2,3)]);d('hand',42,1,*[tuple(f'{FD}S_HitMuted_v{v}_rr{r}_Sum.wav' for r in (1,2)) for v in (2,3)])
    for n in range(1,6):d('hand',59+n,1.2,*[tuple(f'{MEM}Darbuka/Darbuka_{n}_hit_vl{v}_rr{r}.wav' for r in (1,2)) for v in (1,2)])
    d('hand',54,1.4,IDI+'Tambourine 2/Tamb2_Hit_v1_rr1_Mid.wav',IDI+'Tambourine 2/Tamb2_Hit_v2_rr2_Mid.wav');d('hand',55,1,tuple(f'{IDI}Tambourine 2/Tamb2_Shake_rr{r}_Mid.wav' for r in (3,4)));d('hand',80,6,IDI+'Finger Cymbals/Fing_Cymb.wav')
    for n in (1,2,3):d('hand',80+n,3,f'{IDI}Hand Bells, Nepalese/HB_{n}.wav')
    for k,n in ((36,'bass'),(38,'tenor_l'),(39,'tenor_l2'),(40,'tenor_s'),(41,'tenor_s2'),(43,'treble_l'),(44,'treble_l2'),(45,'treble_s'),(46,'treble_s2')):d('phu',k,2.5,*[tuple(f'{PHU}/Samples/bobobo/bobobo_{n}_vl{v}_rr{r}.wav' for r in (1,2,3)) for v in (2,3,4)])
    d('phu',67,1.2,IDI+'Agogo Bells/Agogo_High_v2_rr1_Mid.wav',IDI+'Agogo Bells/Agogo_High_v3_rr1_Mid.wav');d('phu',68,2,IDI+'Agogo Bells/Agogo_Low_v1_rr1_Mid.wav',IDI+'Agogo Bells/Agogo_Low_v2_rr1_Mid.wav')
    for k,w in ((70,'Down'),(69,'Up')):d('phu',k,.6,tuple(f'{IDI}Shaker, Small/Mid_ShakerDouble_{w}_rr{r}.wav' for r in (1,2)))
    # the Spanish guitar, and what flamenco is clapped and drummed on; a field drum with rope for Scotland
    for f in glob.glob(f'{NYL}/samples/*.flac'):hit('nylon',f,F.key(os.path.basename(f)[:-5]),0,0,0,5)
    for k,dr,maxd,fs in ((36,'CajonFlamenco',.6,'109 110 205 206'),(38,'CajonFlamenco',.6,'101 102 201 216'),(39,'HandClap',.6,'01_02 01_03 01_05 01_06'),(40,'HandClap',.6,'02_02 02_05'),(41,'Castanets',.5,'01 02 03 04'),(42,'Castanets',.5,'05 06 09 12'),(70,'Maracas',.4,'02_05 02_06 02_09 02_04')):d('palma',k,maxd,tuple(f'{WP}/samples/{dr}/{n}.flac' for n in fs.split()))
    d('side',38,1.2,*[tuple(f'{MEM}Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl{v}_rr{r}.wav' for r in R) for v,R in ((1,(1,2)),(2,(1,2)),(3,(1,3)),(4,(1,2)))])
    # Africa: congas and bongos struck open, muted and with the palm, slaps, slit drums. The three big drums are the same congas on a slower tape. A real kora: its low strings only, pitches measured by hand
    MC,MB=MEM+'Conga/',MEM+'Bongos/';T2=tempfile.mkdtemp()
    def slow(f,st):
        x,sr=sf.read(f);o=os.path.join(T2,f'{st}_{os.path.basename(f)}');sf.write(o,x,int(round(sr*2**(-st/12))),subtype='FLOAT',format='WAV');return o
    if not ONLY or 'congas' in ONLY:
        for k,n,L,st,maxd in ((36,'Tumba_HitN',(3,4),9,2.2),(38,'Conga_HitN',(2,3),6,1.8),(40,'Quinto_HitN',(2,3),5,1.6)):d('congas',k,maxd,*[tuple(slow(f'{MC}{n}_v{v}_rr{r}_Sum.wav',st) for r in (1,2)) for v in L])
        for k,n,L in ((44,'Conga_HitFM',(1,2)),(45,'Tumba_HitFM',(3,4)),(47,'Tumba_HitN',(3,4)),(48,'Conga_HitN',(2,3)),(50,'Quinto_HitN',(2,3))):d('congas',k,1.2,*[tuple(f'{MC}{n}_v{v}_rr{r}_Sum.wav' for r in (1,2)) for v in L])
        for k,n in ((52,'L_Hit1'),(53,'L_HitMuted2'),(55,'H_Hit1'),(56,'H_HitMuted1')):d('congas',k,.8,*[tuple(f'{MB}Bongo{n}_v{v}_rr{r}_Mid.wav' for r in (1,2)) for v in (2,3)])
        for k,ns in ((57,'1_04 1_05 1_12'),(58,'2_02 2_04 1_03')):d('congas',k,.6,tuple(f'{WP}/samples/Bongos/{n}.flac' for n in ns.split()))
        for k,n in ((60,'Hi'),(61,'Lo')):d('congas',k,1.2,*[f'{IDI}Slit Drum/LogDrum{n}_MedM_v{v}_rr1_Sum.wav' for v in (2,3)])
    for f in glob.glob(f'{KORA}/**/*.wav',recursive=True):
        k={'Kora F#2':41.62,'Kora 2 043-2':42.63,'Kora C3':47.86,'Kora 2 049':48.5,'Kora 2 049-3':48.51}.get(os.path.basename(f)[:-4])
        if k:hit('kora',f,k,0,{'Kora 2 049-3':1}.get(os.path.basename(f)[:-4],0),0,3)
    for n,k,a,b in (('C6',84,31373,44910),('E6',88,20634,39245)):J.append(('loop','whistle',1,64,f'{WHI}/samples/Whistle {n}.wav',k+(.18 if k==84 else 0),0,0,a/48000,b/48000))
    for f in glob.glob(f'{STRAT}/*.wav'):
        m=re.match(r'(\d+)_(\d)',os.path.basename(f));hit('strat',f,int(m[1]),int(m[2]),0,0,5)
    # a second trumpet player, close and warm, every whole tone, soft and loud
    for lay,dy in enumerate(('mf','ff')):
        for f in glob.glob(f'{SOL}/Brass/Trumpet_C/ordinario/TpC-ord-*-{dy}-*.wav'):
            k=F.key(re.search(r'ord-([A-G]#?\d)-',f)[1])
            if k%2==0 or k==55:J.append(('trumpetw','trumpetw','sus',0,6,64,f,k,lay,0))
    # a man's voice; medieval, Renaissance and silent film from VCSL (its file names sit an octave under what sounds)
    for f in glob.glob(f'{VOX}/*.wav'):
        k,y,a,b=os.path.basename(f)[:-4].split('_');J.append(('loop','joik',0,64,f,int(k)/100,0,int(y),int(a)/SR,int(b)/SR))
    AE,ZI=f'{VC}/Aerophones/Edge-blown Aerophones/',f'{VC}/Chordophones/Zithers/';tag=lambda f:F.key(re.findall(r'_([A-G]#?-?\d)(?=[_.])',os.path.basename(f))[-1])+12
    for name,d in (('recsop','Baroque Soprano Recorder/Sustain'),('recalto','Baroque Alto Recorder/SusVib'),('rectenor','Baroque Tenor Recorder/SusVib'),('recbass','Baroque Bass Recorder/Sustain'),('portative',"Renaissance Organ/8'")):
        for f in glob.glob(f'{AE}{d}/*_rr1*.wav') or glob.glob(f'{AE}{d}/*.wav'):J.append((name,name,'sus',0,7,64,f,tag(f),0,0))
    for f in glob.glob(f'{ZI}Harpsichord, Italian/Sustains/stop1/*.wav'):hit('harpsi',f,tag(f),maxd=5)
    for f in glob.glob(f'{ZI}Psaltery, Bowed and Plucked/Pluck/*.wav'):hit('psalpl',f,tag(f),maxd=4)
    for f in glob.glob(f'{VC}/Chordophones/Composite Chordophones/Strumstick/Finger/*.wav'):hit('strum',f,tag(f),int(re.search(r'_vl(\d)',f)[1])-1,maxd=4)
    for f in glob.glob(f'{ZI}Upright Piano, Knight/Sustains/*.wav'):
        if 21<=tag(f)<=105:hit('upright',f,tag(f),int(re.search(r'_vl(\d)',f)[1])-1,0,1,6,72)
    for i,z in enumerate(pack('world-more','tabla')):i==3 or hit('tabla',f"{OHM}/sounds/world-more/{z['file']}",36+i,maxd=3) # ghe, dhec, ghe (bent), ke, tun, na, na (open), tas, re, te, duggi
    if not ONLY or 'brush' in ONLY: # Karoryfer Big Rusty Drums (CC0) with brushes: snare, stirs, hi-hat, ride
        T=tempfile.mkdtemp()
        def rusty(f):
            o=os.path.join(T,os.path.basename(f));subprocess.run(['curl','-sfg','--retry','3','-o',o,'https://raw.githubusercontent.com/sfzinstruments/karoryfer.big-rusty-drums/main/Samples/'+f+('.wav' if 'bstir' in f else '.flac')]);return o
        for k,pat,L,maxd in ((38,'snare_14/brush/top/sn_b_vl{}_rr{}',(2,4,6),1),(42,'hihat_14/tc_brush/cl/ht_tc_b_vl{}_rr{}',(2,4),.8),(51,'ride_22/brush/cl/rd_b_vl{}_rr{}',(2,4),4)):d('brush',k,maxd,*[tuple(rusty(pat.format(v,r)) for r in (1,2)) for v in L])
        d('brush',39,2,tuple(rusty(f'snare_14/bstir/top/sn_stir_dl{n}_rr1') for n in (2,3)))
    G=[]
    for j in J:
        f=j[4] if j[0]=='loop' else j[6]
        if ONLY and j[1] not in ONLY:continue
        G.append(j) if os.path.exists(f) else print('missing',f)
    tab=json.load(open(F.TAB))
    for j in G:tab.pop(j[1],None)
    with ProcessPoolExecutor(4) as ex:
        for name,row in ex.map(run,G,chunksize=4):
            if name=='mbira':row[0]={46.16:47.2,81.0:81.5,85.0:85.5}.get(row[0],row[0]) # measured by hand: three tines the tuner misheard
            tab.setdefault(name,{'k':'sus' if row[6] else 'hit','z':[]})['z'].append(row)
        M=[(n,f'{q}{o}',d,l,12*(o+1)+i) for n,D in (('mandolin',('piano_normal',)),('mandtrem',('piano_tremolo','forte_tremolo'))) if not ONLY or n in ONLY for l,d in enumerate(D) for o in (3,4,5,6) for i,q in enumerate('C Cs D Ds E F Fs G Gs A As B'.split()) if 55<=12*(o+1)+i<=93 and not (n=='mandolin' and f'{q}{o}' in ('Cs5','Gs5','C6','Cs6','D6'))]
        for n in {m[0] for m in M}:tab.pop(n,None)
        for r in ex.map(remote,M):
            if r:tab.setdefault(r[0],{'k':'sus' if r[0]=='mandtrem' else 'hit','z':[]})['z'].append(r[1])
    for t in tab.values():t['z'].sort()
    open(F.TAB,'w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':'),default=float) for k,v in tab.items())+'\n}\n');print(len(G),'files')
if __name__=='__main__':main()

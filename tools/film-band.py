#!/usr/bin/env python3
"""The film orchestra's band: electric guitars, acoustic guitar, bass and drum kit, for the genres Youth and Western of the Film music tab.
From recordings the app already has in public/samples (gtrclean, gtrcrunch, bassfinger, basspdrive, rusty) and Karoryfer Shinyguitar (acoustic microphone), all CC0.
They get copies of their own in public/samples/film, prepared like the orchestra (tools/film-samples.py: trimmed, tuned, equally loud), so removing an instrument from the app's lists never empties a film cue.
usage: python3 tools/film-band.py <folder with Shinyguitar Samples/acoustic/*.wav> [only these instruments ...]"""
import sys,os,json,glob,importlib.util
from concurrent.futures import ProcessPoolExecutor
SHINY=sys.argv[1].rstrip('/');ONLY=sys.argv[2:];sys.argv=[sys.argv[0],'-','-'];HERE=os.path.dirname(os.path.abspath(__file__));P=os.path.join(HERE,'..','public','samples')
sp=importlib.util.spec_from_file_location('film_samples',os.path.join(HERE,'film-samples.py'));F=importlib.util.module_from_spec(sp);sys.modules['film_samples']=F;sp.loader.exec_module(F)
KIT={36:('kick',(2,5,8,11,14),2),38:('snare',(1,3,5,7,10),3),37:('rim',(1,3),2),42:('ch',(1,3,5,8),3),46:('oh',(1,3,6),2),49:('crash',(1,3,5),2),51:('ride',(2,5,9),2),45:('lt',(2,5,8),2),48:('ht',(2,4,6),2)}
NAMES='c db d eb e f gb g ab a bb b'.split()
def main():
    J=[]
    for name,d in (('twang','gtrclean'),('egtr','gtrcrunch')):
        for m in range(40,77):
            for lay,dy in enumerate(('mf','f')):
                for r in (1,2):J.append((name,'hit',0,4,64,f'{P}/{d}/m{m}_{dy}_rr{r}.ogg',m,lay,r-1))
    for name,d in (('ebass','bassfinger'),('dbass','basspdrive')):
        for m in range(28,56):
            for lay,dy in enumerate(('p','f')):
                for r in (1,2):J.append((name,'hit',0,4,56,f'{P}/{d}/m{m}_{dy}_rr{r}.ogg',m,lay,r-1))
    for m in range(42,82,3):
        for lay,v in enumerate((1,2,4)):
            for r in (1,2):J.append(('agtr','hit',0,5,72,f'{SHINY}/{NAMES[m%12]}{m//12-1}_vl{v}_rr{r}_1.wav',m,lay,r-1))
    for k,(d,L,n) in KIT.items():
        for lay,v in enumerate(L):
            for r in range(1,n+1):J.append(('kit','hit',1,3.5 if d in('crash','ride') else 1.6,80,f'{P}/rusty/{d}/{v}_{r}.ogg',k,lay,r-1))
    J=[j for j in J if os.path.exists(j[5]) or print('missing',j[5])];J=[j for j in J if not ONLY or j[0] in ONLY];tab=json.load(open(F.TAB))
    for j in J:tab.pop(j[0],None)
    with ProcessPoolExecutor(4) as ex:
        for name,row,_ in ex.map(F.job,J,chunksize=6):tab.setdefault(name,{'k':'hit','z':[]})['z'].append(row)
    for t in tab.values():t['z'].sort()
    open(F.TAB,'w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':'),default=float) for k,v in tab.items())+'\n}\n');print(len(J),'files')
if __name__=='__main__':main()

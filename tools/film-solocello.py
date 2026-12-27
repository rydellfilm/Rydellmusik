#!/usr/bin/env python3
"""The solo cello of the film orchestra (src/filmorch.js, id solocello): one player, for small string groups in New arrangement.
Karoryfer x bigcat cello (https://github.com/sfzinstruments/karoryfer-bigcat.cello, CC0), sustained down-bows, soft and medium strong,
prepared like the orchestra (tools/film-samples.py: trimmed, tuned, looped, equally loud) into public/samples/film/solocello.
usage: python3 tools/film-solocello.py <folder with Samples/sus>     (run after tools/film-samples.py, which starts the folder over)"""
import sys,os,json,importlib.util
from concurrent.futures import ProcessPoolExecutor
SRC=sys.argv[1].rstrip('/');sys.argv=[sys.argv[0],'-','-'];HERE=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location('film_samples',os.path.join(HERE,'film-samples.py'));F=importlib.util.module_from_spec(sp);sys.modules['film_samples']=F;sp.loader.exec_module(F)
PC={'C':0,'Eb':3,'Gb':6,'A':9}
def main():
    J=[]
    for o in range(1,5):
        for n,p in PC.items():
            k=24+12*o+p # the library writes the open C string as C1; it sounds as key 36
            if k>76:continue
            for lay,dy in enumerate(('p','mf')):J.append(('solocello','sus',0,8,64,f'{SRC}/{n}{o}_{dy}_d.wav',k,lay,0))
    J=[j for j in J if os.path.exists(j[5]) or print('missing',j[5])];tab=json.load(open(F.TAB));tab.pop('solocello',None)
    with ProcessPoolExecutor(4) as ex:
        for name,row,_ in ex.map(F.job,J,chunksize=2):tab.setdefault(name,{'k':'sus','z':[]})['z'].append(row)
    tab['solocello']['z'].sort()
    open(F.TAB,'w').write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':'),default=float) for k,v in tab.items())+'\n}\n');print(len(J),'files')
if __name__=='__main__':main()

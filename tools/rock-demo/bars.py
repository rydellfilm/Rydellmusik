import mido,sys
from collections import Counter
CAT={36:'K',38:'S',40:'S',37:'r',42:'h',22:'h',44:'f',46:'o',26:'o',49:'C',55:'C',57:'C',52:'C',51:'R',59:'R',53:'B',48:'T',50:'T',45:'T',47:'T',43:'T',58:'T'}
f,bpm=sys.argv[1],float(sys.argv[2])
m=mido.MidiFile(f);t=0;ev=[]
for msg in m:
    t+=msg.time
    if msg.type=='note_on' and msg.velocity>0: ev.append((t*bpm/60,msg.note,msg.velocity))
nb=int(ev[-1][0]//4)+1
for b in range(min(nb,int(sys.argv[3]) if len(sys.argv)>3 else 999)):
    c=Counter(CAT.get(n,'?') for x,n,v in ev if b*4-.12<=x<b*4+4-.12)
    sv=[v for x,n,v in ev if b*4-.12<=x<b*4+4-.12 and CAT.get(n)=='S']
    print(b,' '.join(f'{k}{c[k]}' for k in 'KSrhfoCRBT?' if c[k]), 'snv',max(sv) if sv else 0)

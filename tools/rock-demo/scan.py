import mido,csv
from collections import Counter
CAT={36:'K',38:'S',40:'S',37:'r',42:'h',22:'h',44:'f',46:'o',26:'o',49:'C',55:'C',57:'C',52:'C',51:'R',59:'R',53:'B',48:'T',50:'T',45:'T',47:'T',43:'T',58:'T'}
def seq(f,bpm):
    m=mido.MidiFile(f);t=0;ev=[]
    for msg in m:
        t+=msg.time
        if msg.type=='note_on' and msg.velocity>0: ev.append((t*bpm/60,msg.note))
    nb=int(ev[-1][0]//4)+1;s=''
    for b in range(nb):
        c=Counter(CAT.get(n,'?') for x,n in ev if b*4-.12<=x<b*4+4-.12)
        if c['T']>=2 or c['S']>=5: s+='F'
        elif c['S'] in(2,3) and c['K']>=2 and c['h']+c['o']>=6: s+='H'
        elif c['S'] in(2,3) and c['K']>=2 and (c['R']+c['C']>=4 or c['o']>=4): s+='R'
        else: s+='.'
    return s
r=[x for x in csv.DictReader(open('info.csv')) if x['style'].split('/')[0] in('rock','punk','pop') and x['beat_type']=='beat' and x['time_signature']=='4-4' and 105<=int(x['bpm'])<=140 and float(x['duration'])>=30]
for x in r: print(x['bpm'],x['midi_filename'],seq(x['midi_filename'],int(x['bpm']))[:120])

import mido,csv
CAT={36:'K',38:'S',40:'S',37:'r',42:'h',22:'h',44:'f',46:'o',26:'o',49:'C',55:'C',57:'C',52:'C',51:'R',59:'R',53:'B',48:'T',50:'T',45:'T',47:'T',43:'T',58:'T'}
def seq(f,bpm):
    m=mido.MidiFile(f);t=0;ev=[]
    for msg in m:
        t+=msg.time
        if msg.type=='note_on' and msg.velocity>0 and msg.note in CAT: ev.append((t*bpm/60*4,CAT[msg.note],msg.velocity))
    nb=int(ev[-1][0]//16)+1;s=''
    for b in range(nb):
        e=[(round(x-b*16),c,v) for x,c,v in ev if b*16-.5<=x<b*16+15.5]
        K=[p for p,c,v in e if c=='K'];S=[p for p,c,v in e if c=='S' and v>60];TT=[p for p,c,v in e if c=='T']
        tk=[p for p,c,v in e if c in 'hoRC']
        if len(S)>=4 or TT: s+='F';continue
        ok= K and 0 in K and all(p%2==0 for p in K) and sorted(S)==[4,12] and len(tk)>=6 and sum(p%2 for p in tk)<=1
        s+='H' if ok else '.'
    return s
r=[x for x in csv.DictReader(open('info.csv')) if x['beat_type']=='beat' and x['time_signature']=='4-4' and 95<=int(x['bpm'])<=150 and float(x['duration'])>=25]
res=[]
for x in r:
    s=seq(x['midi_filename'],int(x['bpm']))
    import re
    best=max((len(m.group(0)) for m in re.finditer(r'[HF]*',s) if m.group(0).count('H')>=8),default=0)
    if best>=12: res.append((best,x['style'],x['bpm'],x['midi_filename'],s[:90]))
for z in sorted(res,reverse=True)[:25]: print(*z)

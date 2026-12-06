import csv, json, re, collections
rows=[]
for f in 'abcde':
    rows+=list(csv.DictReader(open(f'data/{f}.tsv'),delimiter='\t'))
def san(p): return [t for t in p.split() if not re.match(r'^\d+\.',t)]
BLACK=re.compile(r'Defen[cs]e|Countergambit|Counterattack|Counter-Gambit|^Benko|^Duras|^Elephant|^Englund|^Latvian|Queen.s Indian|^Slav Indian',re.I)
OVR={'Colle System':'d4 d5 Nf3 Nf6 e3',"King's Gambit Declined":'e4 e5 f4'}
fam=collections.OrderedDict()
for r in sorted(rows,key=lambda r:(r['name'].split(':')[0],len(san(r['pgn'])),r['name'])):
    fam.setdefault(r['name'].split(':')[0],[]).append(r)
basic=[];adv=[]
for k,v in sorted(fam.items()):
    side='b' if BLACK.search(k) else 'w'
    bare=[r for r in v if r['name']==k]
    if bare: mv=san(bare[0]['pgn']); eco=bare[0]['eco']
    else:
        lines=[san(r['pgn']) for r in v]; mv=[]
        for i in range(min(map(len,lines))):
            if all(l[i]==lines[0][i] for l in lines): mv.append(lines[0][i])
            else: break
        if not mv: mv=lines[0]
        eco=v[0]['eco']
    if k in OVR: mv=OVR[k].split()
    basic.append([k,eco,' '.join(mv),side,len(v)])
    for r in v:
        vs=side
        var=r['name'].split(':',1)[1].split(',')[0] if ':' in r['name'] else ''
        if side=='b' and re.search(r'\b(Gambit|Attack)\b',var) and not re.search(r'Counter',var): vs='w'
        adv.append([r['name'],r['eco'],' '.join(san(r['pgn'])),vs])
import os
pop=json.load(open('tools/pop.json')) if os.path.exists('tools/pop.json') else {}
def games(mv):
    out=[]
    for k,m in enumerate(mv):
        p=pop.get(' '.join(mv[:k]))
        out.append(p['kids'].get(m,0) if p else 0)
    return out
for b in basic: b.append(games(b[2].split())[-1])
for a in adv: a.append(games(a[2].split()))
json.dump({'basic':basic,'advanced':adv},open('openings.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(basic),len(adv))
for b in basic[:8]: print(b)

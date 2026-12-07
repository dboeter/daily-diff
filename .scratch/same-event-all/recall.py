import json,re,math,collections,sys
exec(open('.scratch/same-event-all/extract.py').read().split('df=collections.Counter')[0].replace("import re,glob,json,sys,collections,math","import re,glob,json,collections,math"))
df=collections.Counter(w for r in rows for w in r['words']); N=len(rows)
days=sorted({r['day'] for r in rows})
idf=lambda w: math.log(N/df[w])
def sim(a,b): return sum(idf(w) for w in a['words']&b['words'])
norm=lambda s: re.sub(r'[^a-z0-9]','',s.lower())
def find(day,page,quote):
    q=norm(re.sub(r'^\|?\s*(\d{4}-\d\d-\d\d\s*\|)?','',quote))[:25]
    c=[r for r in rows if r['day']==day and r['page']==page[3:] and q and q in norm(r['text'])]
    if c: return c[0]
    qw={w for w in re.findall(r'[a-z0-9][a-z0-9.\-]{3,}',quote.lower())}
    c=sorted([r for r in rows if r['day']==day and r['page']==page[3:]],key=lambda r:-len(qw&r['words']))
    return c[0] if c and len(qw&c[0]['words'])>=2 else None
P=json.load(open('.scratch/same-event-all/pairs.json'))['pairs']
K=int(sys.argv[1]); hits=miss=0; perday=collections.Counter(r['day'] for r in rows)
for i,p in enumerate(P):
    a=find(p['day_a'],p['page_a'],p['quote_a']); b=find(p['day_b'],p['page_b'],p['quote_b'])
    if not a or not b: print(i,'unmatched',bool(a),bool(b)); continue
    if rows.index(a)>rows.index(b): a,b=b,a
    di=days.index(b['day']); window=set(days[max(0,di-2):di+1])
    earlier=[r for r in rows if r['day'] in window and r is not b and (r['day']<b['day'] or rows.index(r)<rows.index(b))]
    ranked=sorted(earlier,key=lambda r:-sim(b,r))
    rank=ranked.index(a)+1 if a in ranked else None
    ok=rank is not None and rank<=K and sim(a,b)>0
    hits+=ok; miss+=not ok
    print(i,p['confidence'],'rank',rank,'of',len(earlier),'sim',round(sim(a,b),1),'OK' if ok else 'MISS')
print('found',hits,'missed',miss,'lines/day',round(sum(perday.values())/len(perday),1))

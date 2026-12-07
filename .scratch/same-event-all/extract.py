import re,glob,json,sys,collections,math
days=sorted(d.split('/')[1] for d in glob.glob('digests/2026-1*') if '2026-11-23'<=d.split('/')[1]<='2026-12-06')
STOP=set("this that with from have been were will into their about which after over more than also when your they them what only such through using used uses based adds added fixes fixed issue reports report release releases prerelease model models open source news story stories page user users code data says said support supports github https http www com org html".split())
rows=[]
for day in days:
    for f in sorted(glob.glob(f'digests/{day}/ai-*.md')):
        page=f.split('/')[-1][3:-3]; sec=sub=''
        for line in open(f):
            line=line.rstrip()
            if line.startswith('## '): sec=line[3:]; sub=''; continue
            if line.startswith('### '): sub=line[4:]; continue
            if sec in('Highlights','Signals') or not (line.startswith('- ') or line.startswith('| ')): continue
            if line.startswith('|') and set(line.replace('|','').strip())<=set('-: '): continue
            if 'Quiet today' in line or line.startswith('| Date') or line.startswith('| #'): continue
            links=re.findall(r'\]\((https?://[^)]+)\)',line)
            if not links or sec.startswith(('Action required','Coming up')): continue
            text=re.sub(r'\]\([^)]+\)',']',line)
            words={w for w in re.findall(r'[a-z0-9][a-z0-9.\-]{3,}',text.lower()) if w not in STOP and not re.fullmatch(r'20\d\d-\d\d-\d\d',w)}
            rows.append(dict(day=day,page=page,sec=sec,sub=sub,text=text[:230],links=links,words=words))
df=collections.Counter(w for r in rows for w in r['words'])
N=len(rows)
def score(a,b):
    sh=a['words']&b['words']
    if not sh: return 0
    w=lambda x: math.log(N/df[x])
    return sum(w(x) for x in sh)/min(sum(w(x) for x in a['words']) or 1,sum(w(x) for x in b['words']) or 1)
from datetime import date
pairs=[]
for i,a in enumerate(rows):
    for b in rows[i+1:]:
        d=(date.fromisoformat(b['day'])-date.fromisoformat(a['day'])).days
        if d>3: continue
        if set(a['links'])&set(b['links']) and d>0: kind='samelink'
        else: kind=''
        s=score(a,b)
        if s>=float(sys.argv[1]) or kind: pairs.append((s,kind,a,b))
pairs.sort(key=lambda p:-p[0])
print(len(rows),'rows',len(pairs),'pairs')
json.dump([dict(score=round(s,2),kind=k,a={x:a[x] for x in('day','page','sec','sub','text','links')},b={x:b[x] for x in('day','page','sec','sub','text','links')}) for s,k,a,b in pairs],open('/tmp/same-event-candidates.json','w'),indent=1)
for s,k,a,b in pairs[:int(sys.argv[2])]:
    print(f"{s:.2f} {k} | {a['day'][5:]} {a['page']}/{a['sec'][:14]}/{a['sub'][:14]}: {a['text'][:110]}\n          {b['day'][5:]} {b['page']}/{b['sec'][:14]}/{b['sub'][:14]}: {b['text'][:110]}")

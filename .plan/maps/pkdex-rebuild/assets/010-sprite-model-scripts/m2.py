import json, sys, re, collections
d=json.load(open(sys.argv[1]))
pk=[p[len('pokemon/'):] for p in d if p.startswith('pokemon/')]
def dirof(p): return '/'.join(p.split('/')[:-1]) or '<root>'
c=collections.Counter(dirof(p) for p in pk)
for k,v in sorted(c.items()):
    if k.startswith('versions/generation-ix/scarlet') or k.startswith('versions/generation-v') or k.startswith('versions/generation-viii') or 'female' in k and v>50: print(v,k)
root=[p for p in pk if '/' not in p]
names=collections.Counter(re.sub(r'\d+','N',p) for p in root)
print('root name shapes', names.most_common(8))
ids=sorted(int(m.group(1)) for p in root if (m:=re.fullmatch(r'(\d+)\.png',p)))
print('root numeric ids', len(ids), ids[:2], ids[-3:], 'max<=1025', sum(i<=1025 for i in ids))
print('gen9 items', [p for p in d if p.startswith('items/gen9/')][:8])
print('ext', collections.Counter(p.rsplit('.',1)[-1] for p in pk))

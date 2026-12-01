import json, sys, re, collections
d=json.load(open(sys.argv[1]))
top=collections.Counter(p.split('/')[0] for p in d)
print('top', dict(top))
items=[p for p in d if p.startswith('items/')]
sub=collections.Counter('/'.join(p.split('/')[:2]) if p.count('/')>1 else 'items/<file>' for p in items)
print('items sub', sub.most_common(10))
pk=[p[len('pokemon/'):] for p in d if p.startswith('pokemon/')]
def dirof(p): return '/'.join(p.split('/')[:-1]) or '<root>'
c=collections.Counter(dirof(p) for p in pk)
for k,v in sorted(c.items()): 
    if v>200: print(v,k)

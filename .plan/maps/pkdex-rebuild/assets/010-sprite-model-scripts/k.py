import json, sys, collections
base='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/'
def leaves(o, pre=''):
    for k,v in o.items():
        if isinstance(v, dict): yield from leaves(v, pre+k+'.')
        else: yield pre+k, v
km=collections.defaultdict(collections.Counter)
stemsets=collections.Counter()
for path, tbl in [(sys.argv[1],'pokemonsprites'),(sys.argv[2],'pokemonformsprites')]:
    for r in json.load(open(path))['data'][tbl]:
        for k,v in leaves(r['sprites']):
            if v:
                rel=v[len(base):]; d,f=rel.rsplit('/',1); km[k][(d,f.rsplit('.',1)[1])]+=1
multi={k:c for k,c in km.items() if len(c)>1}
print('keys',len(km),'keys with >1 dir/ext',len(multi))
for k,c in list(multi.items())[:6]: print(k, c.most_common(3))
sets=collections.Counter(k.rsplit('.',1)[0] if '.' in k else '<top>' for k in km)
print('sets',len(sets)); print(sorted(sets.items())[:60])

import json, sys, collections, re
base='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/'
def leaves(o, pre=''):
    for k,v in o.items():
        if isinstance(v, dict): yield from leaves(v, pre+k+'.')
        else: yield pre+k, v
man=set(json.load(open(sys.argv[3])))
for path, tbl, nm in [(sys.argv[1],'pokemonsprites','pokemon'),(sys.argv[2],'pokemonformsprites','pokemonform')]:
    rows=json.load(open(path))['data'][tbl]
    mixed=0; nonnull=0; total=0; stems_ex=[]; off=0; notinman=0; dup=0; keys=set(); emptyrows=[]
    for r in rows:
        stems=set(); urls=[]
        for k,v in leaves(r['sprites']):
            total+=1; keys.add(k)
            if v is None: continue
            if not isinstance(v,str) or not v.startswith(base): off+=1; continue
            nonnull+=1; rel=v[len(base):]
            if rel not in man: notinman+=1
            urls.append(rel)
            stems.add(rel.rsplit('/',1)[-1].rsplit('.',1)[0])
        dup+=len(urls)-len(set(urls))
        if not urls: emptyrows.append(r[nm]['name'])
        if len(stems)>1:
            mixed+=1
            if len(stems_ex)<5: stems_ex.append((r[nm]['name'],sorted(stems)[:4]))
    print(tbl,'rows',len(rows),'leafkeys',len(keys),'total',total,'nonnull',nonnull,'off-base',off,'not-in-manifest',notinman,'dup-urls-in-row',dup)
    print(' mixed-stem rows',mixed,stems_ex)
    print(' rows with no sprite',len(emptyrows),emptyrows[:12])

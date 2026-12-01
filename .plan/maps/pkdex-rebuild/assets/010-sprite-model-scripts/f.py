import json, sys, collections
def leaves(o, pre=''):
    for k,v in o.items():
        if isinstance(v, dict): yield from leaves(v, pre+k+'.')
        else: yield pre+k, v
P={r['pokemon']['id']:(r['pokemon']['name'],dict(leaves(r['sprites']))) for r in json.load(open(sys.argv[1]))['data']['pokemonsprites']}
F=json.load(open(sys.argv[2]))['data']['pokemonformsprites']
same_rows=0; same_keys=0; ex=[]; nd=0; partial=0; dflt_extra=0; dflt_missing=0
for r in F:
    pf=r['pokemonform']; pn,pl=P[pf['pokemon_id']]; fl=dict(leaves(r['sprites']))
    if pf['is_default']:
        a={k for k,v in fl.items() if v}; b={k for k,v in pl.items() if v}
        dflt_extra+=len(a-b); dflt_missing+=len(b-a); continue
    nd+=1
    eq=[k for k,v in fl.items() if v and v==pl.get(k)]
    if eq:
        same_rows+=1; same_keys+=len(eq)
        if len([k for k,v in fl.items() if v])>len(eq): partial+=1
        if len(ex)<10: ex.append((pf['name'],pn,len(eq),eq[0]))
print('non-default form rows',nd,'rows reusing base-pokemon URL',same_rows,'keys',same_keys,'rows partially own',partial)
for e in ex: print(' ',e)
print('default form rows vs pokemon row: extra keys',dflt_extra,'missing keys',dflt_missing)

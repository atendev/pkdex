import json,glob,re,collections
BASE='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/'
samples={}; folders=collections.defaultdict(set)
for f in glob.glob('.cache/sources/pokeapi/sprites-page-*.json'):
    for r in json.loads(json.load(open(f))['body'])['data']['rows']:
        s=r['pokemonsprites'][0]['sprites'] if r['pokemonsprites'] else None
        if not s: continue
        def walk(o,p):
            for k,v in o.items():
                if isinstance(v,dict): walk(v,p+[k])
                elif v:
                    key='/'.join(p+[k]); assert v.startswith(BASE),v
                    rel=v[len(BASE):]; d,_,fn=rel.rpartition('/'); stem,_,ext=fn.rpartition('.')
                    folders[key].add((d,ext))
        walk(s,[])
bad=[k for k,v in folders.items() if len(v)!=1]
assert not bad, bad
VG=set(); 
for f in glob.glob('.cache/sources/pokeapi/games-page-*.json'):
    for r in json.loads(json.load(open(f))['body'])['data']['rows']: VG.add(r['versiongroup']['name'])
VERSIONS={'gold','silver'}
ART={'red-and-blue':'red-blue','red-and-green':'red-green','gold-and-silver':'gold-silver'}
ARTLINK={'red-and-blue':'red-blue','red-and-green':'red-green-japan','gold-and-silver':'gold-silver'}
sets={}; keys=[]
for key in sorted(folders):
    parts=key.split('/'); leaf=parts[-1]; seg=parts[:-1]
    toks=leaf.split('_'); direction=toks[0]; rest=toks[1:]
    variant=direction+('-shiny' if 'shiny' in rest else '')+('-female' if 'female' in rest else '')
    extra=[t for t in rest if t in ('gray','transparent','gbc')]
    suffix=''.join('-'+t for t in extra)
    link=None; kind='game'
    if seg==[]: base='main'; kind='style'
    elif seg[0]=='other' and seg[1] in('home','dream_world','showdown') and len(seg)==2: base=seg[1].replace('_','-'); kind='style'
    elif seg==['other','official-artwork']: base='official-artwork'; kind='style'
    elif seg[:3]==['other','official-artwork','versions']:
        a=seg[4]; base='official-artwork-'+ART[a].replace('-japan',''); kind='style'; link={'versionGroup':ARTLINK[a]}
        base={'red-and-blue':'official-artwork-red-blue','red-and-green':'official-artwork-red-green','gold-and-silver':'official-artwork-gold-silver'}[a]
        kind='style'
    elif seg[0]=='versions':
        gen=seg[1]; rest2=seg[2:]
        if rest2[0]=='icons':
            base=gen+'-icons'; rest2=rest2[1:]
            if rest2: assert rest2==['animated']; base+='-animated'
        else:
            game=rest2[0]; base=game
            for x in rest2[1:]:
                assert x in('animated','icons'),x; base+='-'+x
            if game in VG: link={'versionGroup':game}
            elif game in VERSIONS: link={'version':game}
            else: raise Exception(game)
    else: raise Exception(key)
    name=base+suffix
    if name in sets: assert sets[name]=={'kind':kind,**({'link':link} if link else {})},(name,sets[name])
    else: sets[name]={'kind':kind,**({'link':link} if link else {})}
    (d,ext),=folders[key]
    keys.append({'key':key,'set':name,'variant':variant,'folder':d,'extension':ext})
seen=collections.Counter((k['set'],k['variant']) for k in keys)
assert max(seen.values())==1,[x for x,c in seen.items() if c>1]
out={'sets':dict(sorted(sets.items())),'keys':keys}
json.dump(out,open('tables/sprite-vocabulary.json','w'),indent=2); open('tables/sprite-vocabulary.json','a').write('\n')
print(len(keys),len(sets))
for n,v in sets.items(): print(n,v.get('link',''))

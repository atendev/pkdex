import csv,json,sys,collections as C
S=sys.argv[1]
def rd(f): return list(csv.DictReader(open(f'{S}/pokeapi/{f}.csv')))
vg={r['identifier']:int(r['id']) for r in rd('version_groups')}
meth={r['id']:r['identifier'] for r in rd('pokemon_move_methods')}
species={int(r['id']):int(r['species_id']) for r in rd('pokemon')}
forms=C.defaultdict(list)
for r in rd('pokemon_forms'):
    if r['form_identifier'].endswith('gmax') or 'totem' in r['form_identifier']: continue
    forms[species[int(r['pokemon_id'])]].append((int(r['form_order']),int(r['pokemon_id']),r['identifier']))
for k in forms: forms[k].sort()
api=C.defaultdict(lambda:C.defaultdict(set))
for r in rd('pokemon_moves'):
    api[int(r['version_group_id'])][int(r['pokemon_id'])].add((int(r['move_id']),meth[r['pokemon_move_method_id']],int(r['level'] or 0),r['enhancement_level']))
M={'levelup':'level-up','evolution':'level-up','tm':'machine','tr':'machine','egg':'egg','tutor':'tutor','reminder':'reminder'}
G={'redgreen':'red-blue','yellow':'yellow','goldsilver':'gold-silver','crystal':'crystal','rubysapphire':'ruby-sapphire','emerald':'emerald','fireredleafgreen':'firered-leafgreen','galeofdarkness':'xd','diamondpearl':'diamond-pearl','platinum':'platinum','heartgoldsoulsilver':'heartgold-soulsilver','blackwhite':'black-white','black2white2':'black-2-white-2','xy':'x-y','omegarubyalphasapphire':'omega-ruby-alpha-sapphire','sunmoon':'sun-moon','ultrasunultramoon':'ultra-sun-ultra-moon','letsgopikachueevee':'lets-go-pikachu-lets-go-eevee','swordshield':'sword-shield','brilliantdiamondshiningpearl':'brilliant-diamond-shining-pearl','legendsarceus':'legends-arceus','scarletviolet':'scarlet-violet','legendsza':'legends-za'}
res={}
for g,v in G.items():
    d=json.load(open(f'{S}/fortelle/repo/dist/{g}.json'))
    gens=[vg[v]]
    if v=='sword-shield': gens+=[vg['the-isle-of-armor'],vg['the-crown-tundra']]
    if v=='scarlet-violet': gens+=[vg['the-teal-mask'],vg['the-indigo-disk']]
    if v=='legends-za': gens+=[vg['mega-dimension']]
    A=C.defaultdict(set)
    for x in gens:
        for p,s in api[x].items(): A[p]|=s
    F=C.defaultdict(set); nomap=[]; extra=C.Counter()
    for e in d:
        sp,fo=e['pokemon'],e['form']
        own=[m for m in e['moves'] if 'pokemon' not in m]
        fl=forms.get(sp,[])
        if fo<len(fl): pid=fl[fo][1]
        else: nomap.append((sp,fo)); continue
        for m in own:
            if m['method'] in M: F[pid].add((m['move'],M[m['method']],m.get('level',0),str(m.get('master_level',''))))
            else: extra[m['method']]+=1
    common=set(F)&set(A)
    pn={int(r['id']):r['identifier'] for r in rd('pokemon')}
    mv={int(r['id']):r['identifier'] for r in rd('moves')}
    for me in ['level-up','machine','egg','tutor','reminder']:
        a={(p,t[0]) for p in common for t in A[p] if t[1]==me}; f={(p,t[0]) for p in common for t in F[p] if t[1]==me}
        for lab,x in (('F+',f-a),('A+',a-f)):
            if x: print('  ',g,me,lab,len(x),'moves',[(mv.get(m,m),n) for m,n in C.Counter(m for p,m in x).most_common(5)],'mons',len({p for p,m in x}),[pn[p] for p,n in C.Counter(p for p,m in x).most_common(5)])
    bad=[m for p in F for t in F[p] for m in [t[0]] if m not in mv]
    if bad: print('  unknown moves',g,len(set(bad)),sorted(set(bad))[:8])
    st={'forte':len(F),'api':len(A),'common':len(common),'forteOnly':sorted(set(F)-set(A)),'apiOnly':sorted(set(A)-set(F)),'nomap':len(nomap),'extra':dict(extra),'methods':{}}
    for me in ['level-up','machine','egg','tutor','reminder']:
        a={(p,t[0]) for p in common for t in A[p] if t[1]==me}; f={(p,t[0]) for p in common for t in F[p] if t[1]==me}
        if a or f: st['methods'][me]=(len(a&f),len(f-a),len(a-f))
    a={(p,t[0],t[2]) for p in common for t in A[p] if t[1]=='level-up'}; f={(p,t[0],t[2]) for p in common for t in F[p] if t[1]=='level-up'}
    st['lvl_exact']=(len(a&f),len(f-a),len(a-f))
    eq=sum({(t[0],t[1]) for t in A[p]}=={(t[0],t[1]) for t in F[p]} for p in common); st['formes_identical']=eq
    fm={fl[i][1] for fl in forms.values() for i in range(1,len(fl))}
    st['altforms']=(sum(1 for p in common if p>10000),sum(1 for p in common if p>10000 and {(t[0],t[1]) for t in A[p]}=={(t[0],t[1]) for t in F[p]}))
    res[g]=st
    print(g,{k:(v if k not in('forteOnly','apiOnly') else (len(v),v[:8])) for k,v in st.items()})
mn={int(r['id']):r['identifier'] for r in rd('moves')}
mx=max(mn)
json.dump(res,open(f'{S}/work/res.json','w'))
print('legendsza api groups', {x:(len(api[vg[x]]),sum(map(len,api[vg[x]].values()))) for x in ['legends-za','mega-dimension','colosseum','xd','red-green-japan','blue-japan','champions','the-indigo-disk','the-crown-tundra']})

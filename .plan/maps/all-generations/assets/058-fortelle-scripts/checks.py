import csv,json,sys,collections as C
S=sys.argv[1]; R=S+'/fortelle/repo/'
def rd(f): return list(csv.DictReader(open(f'{S}/pokeapi/{f}.csv')))
vg={r['identifier']:r['id'] for r in rd('version_groups')}
meth={r['id']:r['identifier'] for r in rd('pokemon_move_methods')}
A=C.defaultdict(list)
for r in rd('pokemon_moves'): A[r['version_group_id']].append((int(r['pokemon_id']),int(r['move_id']),meth[r['pokemon_move_method_id']],int(r['level']),r['enhancement_level']))
def raw(p):
    for l in open(R+'raw/'+p+'.txt',encoding='utf-8'):
        a=l.rstrip('\n').split('\t')
        if len(a)<2: continue
        d,_,f=a[0].partition('.')
        yield int(d),int(f or 0),[x.split(':') for x in a[1].split(',') if x]
za=A[vg['legends-za']]
apim={(p,m) for p,m,me,l,e in za if me=='machine'}
allm={(p,m) for p,m,*_ in za}
for v in ['1.0.0','2.0.0']:
    av={(int(a.split('.')[0]),int(a.split('.')[1])) for a in open(R+f'raw/legendsza@{v}/availabilities.txt').read().split()}
    tag=set();untag=set()
    for d,f,ms in raw(f'legendsza@{v}/tm'):
        if f==0 and (d,f) in av:
            for m in ms:
                (tag if len(m)>1 and m[1] else untag).add((d,int(m[0])))
    a0={x for x in apim if x[0]<10000}
    print(v,'base-forme TM-tagged',len(tag),'both',len(tag&a0),'F+',len(tag-a0),'A+',len(a0-tag),'untagged',len(untag),'untagged in api any method',len(untag&allm))
    tms={m[1] for d,f,ms in raw(f'legendsza@{v}/tm') for m in ms if len(m)>1 and m[1]}
    print(' distinct TMs',len(tms),max(tms))
    print(' species avail',len({d for d,f in av if d}),'formes',len(av))
    # master level vs enhancement level, base formes
    fl={(d,int(m[0]),int(m[1])):int(m[2]) for d,f,ms in raw(f'legendsza@{v}/levelup') if f==0 and (d,f) in av for m in ms if len(m)>2}
    al={(p,m,l):int(e) for p,m,me,l,e in za if p<10000 and e and me=='level-up'}
    k=set(fl)&set(al);print(' mastery level compared',len(k),'equal',sum(fl[x]==al[x] for x in k))
sp1={d for d,f,m in raw('legendsza@1.0.0/availabilities') } if False else None
def av(v): return {int(a.split('.')[0]) for a in open(R+f'raw/legendsza@{v}/availabilities.txt').read().split()}-{0}
new=av('2.0.0')-av('1.0.0'); print('DLC-new species',len(new),'in api legends-za',len(new&{p for p,*_ in za}))
# ORAS tutor extras
o=A[vg['omega-ruby-alpha-sapphire']]
for mv,name in [(214,'sleep-talk'),(399,'dark-pulse'),(355,'roost')]:
    print(name,'api methods in ORAS',C.Counter(me for p,m,me,l,e in o if m==mv), 'in XY',C.Counter(me for p,m,me,l,e in A[vg['x-y']] if m==mv)['tutor'])
# BDSP
b=A[vg['brilliant-diamond-shining-pearl']]
for sp in (301,429):
    f=[(int(m[0]),int(m[1])) for d,fo,ms in raw('brilliantdiamondshiningpearl/levelup') if d==sp and fo==0 for m in ms]
    a=sorted((m,l) for p,m,me,l,e in b if p==sp and me=='level-up')
    print('bdsp',sp,'F',sorted(f),'\n API',a)
# XD / colosseum
for g,v in [('colosseum','colosseum'),('galeofdarkness','xd')]:
    rows=A[vg[v]]; print(v,'api methods',C.Counter(x[2] for x in rows))
    for fn,me in [('levelup','level-up'),('tm','machine'),('egg','egg'),('tutor','tutor'),('purification','xd-purification')]:
        try: F={(d,int(m[0])) for d,fo,ms in raw(f'{g}/{fn}') if fo==0 and d for m in ms if int(m[0])}
        except FileNotFoundError: continue
        a={(p,m) for p,m,x,l,e in rows if p<10000 and (x==me or (me=='xd-purification' and 'purification' in x))}
        print(' ',fn,'F',len(F),'api',len(a),'both',len(F&a))

import sys
exec(open(sys.argv[2]).read().split("za=A[")[0])
import json
idx=json.load(open(R+'index.json'))
for g in ['swordshield','scarletviolet','legendsza','brilliantdiamondshiningpearl']: print(g,idx[g])
def table(v,fn):
    av={tuple(map(int,a.split('.'))) for a in open(R+f'raw/legendsza@{v}/availabilities.txt').read().split()}
    return {(d,f):{tuple(m) for m in ms} for d,f,ms in raw(f'legendsza@{v}/{fn}') if (d,f) in av and d}
for fn in ['levelup','tm','oyabun']:
    a,b=table('1.0.0',fn),table('2.0.0',fn); k=set(a)&set(b)
    print(fn,'shared formes',len(k),'changed',sum(a[x]!=b[x] for x in k),'rows removed',sum(len(a[x]-b[x]) for x in k),'added',sum(len(b[x]-a[x]) for x in k),'moves removed ids',sum(len({m[0] for m in a[x]}-{m[0] for m in b[x]}) for x in k),'new formes',len(set(b)-set(a)))
    print(' rows',sum(map(len,b.values())))
for fn in ['egg','pokewalker','special']:
    p='heartgoldsoulsilver/'+fn
    print(p,sum(len(m) for d,f,m in raw(p) if d))
bd=A[vg['brilliant-diamond-shining-pearl']]
F={(d,int(m[0]),int(m[1])) for d,f,ms in raw('brilliantdiamondshiningpearl/levelup') if f==0 for m in ms}
x=[(p,m,l) for p,m,me,l,e in bd if me=='level-up' and p<10000 and (p,m,l) not in F]
print('bdsp api-only by level',C.Counter(l for *_,l in x).most_common(4),len(x))

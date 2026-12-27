import json, os, sys
a, b = sys.argv[1], sys.argv[2]
def walk(x, y, p, out):
    if x == y: return
    if isinstance(x, dict) and isinstance(y, dict):
        for k in sorted(set(x) | set(y)):
            walk(x.get(k, '∅'), y.get(k, '∅'), p + '.' + k, out)
    elif isinstance(x, list) and isinstance(y, list):
        key = lambda i: i.get('id') or i.get('path') or json.dumps(i, sort_keys=True) if isinstance(i, dict) else json.dumps(i)
        mx, my = {key(i): i for i in x}, {key(i): i for i in y}
        added, gone = [k for k in my if k not in mx], [k for k in mx if k not in my]
        if added: out.append((p, '+', added))
        if gone: out.append((p, '-', gone))
        for k in mx:
            if k in my: walk(mx[k], my[k], p + '[' + k[:40] + ']', out)
    else:
        out.append((p, x, y))
for f in sys.argv[3:]:
    pa, pb = os.path.join(a, f), os.path.join(b, f)
    if not os.path.exists(pa):
        print('NEW', f, open(pb).read()[:900]); continue
    out = []
    walk(json.load(open(pa)), json.load(open(pb)), '', out)
    print('##', f, len(out))
    for p, x, y in out[:40]:
        if x in ('+', '-'): print(' ', p, x + str(len(y)), ' '.join(map(str, y)))
        else: print(' ', p, json.dumps(x, ensure_ascii=False)[:120], '=>', json.dumps(y, ensure_ascii=False)[:120])

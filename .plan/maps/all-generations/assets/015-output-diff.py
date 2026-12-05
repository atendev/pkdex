"""Field-level diff of two data trees. Usage: python3 -I 015-output-diff.py <before> <after>"""
import collections, json, os, sys

def files(root):
    return {os.path.relpath(os.path.join(d, f), root) for d, _, fs in os.walk(root) for f in fs if f.endswith('.json')}

before, after = sys.argv[1], sys.argv[2]
a, b = files(before), files(after)
for label, only in (('added', b - a), ('removed', a - b)):
    print(label, len(only), ' '.join(sorted(only)))
fields = collections.defaultdict(list)
for f in sorted(a & b):
    x, y = (json.load(open(os.path.join(r, f))) for r in (before, after))
    if x == y:
        continue
    top = f.split(os.sep)[0]
    if f.endswith('index.json') or not (isinstance(x, dict) and isinstance(y, dict)):
        fields[(top, 'file ' + f)].append((f, '', ''))
        continue
    for k in sorted(set(x) | set(y)):
        if x.get(k) != y.get(k):
            fields[(top, k)].append((f, x.get(k), y.get(k)))
for (top, k), rows in sorted(fields.items()):
    f, old, new = rows[0]
    print(f'{top} {k} x{len(rows)} e.g. {f}: {json.dumps(old)[:70]} => {json.dumps(new)[:70]}')

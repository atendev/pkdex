"""Size a grouped move-to-learners index: {versionGroup: {method: [formeId]}} per move.

Usage: python3 -I measure_learners.py <pokemonmove.json>
"""
import gzip, json, statistics, sys
from collections import defaultdict

rows = json.load(open(sys.argv[1]))
idx = defaultdict(lambda: defaultdict(lambda: defaultdict(set)))
for r in rows:
    idx[r["move"]["name"]][r["versiongroup"]["name"]][r["movelearnmethod"]["name"]].add(r["pokemon"]["name"])
files = [json.dumps({v: {m: sorted(s) for m, s in d.items()} for v, d in vd.items()}, separators=(",", ":")).encode() for vd in idx.values()]
s = sorted(len(f) for f in files)
print(json.dumps({"moves": len(s), "total_min": sum(s), "median": statistics.median(s), "p95": s[int(len(s) * .95)], "max": s[-1], "gz_concat": len(gzip.compress(b"".join(files), 9))}))

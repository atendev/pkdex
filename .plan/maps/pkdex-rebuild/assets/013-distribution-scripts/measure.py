"""Size candidate learnset encodings from the 005 raw PokeAPI fetch.

Usage: python3 -I measure.py <pokemonmove.json> <out.json>
PokeAPI pokemon names stand in for canonical forme IDs; sizes are within a few percent.
"""
import gzip, json, statistics, subprocess, sys
from collections import defaultdict

src, out = sys.argv[1], sys.argv[2]
rows = json.load(open(src))

def mini(o):
    return json.dumps(o, separators=(",", ":"), ensure_ascii=False).encode()

def br(b):
    return len(subprocess.run(["brotli", "-c", "-q", "11"], input=b, capture_output=True, check=True).stdout)

def gz(b):
    return len(gzip.compress(b, 9))

recs = []
for r in rows:
    rec = {"move": r["move"]["name"], "method": r["movelearnmethod"]["name"], "versionGroup": r["versiongroup"]["name"]}
    if rec["method"] == "level-up":
        rec["level"] = r["level"]
        if r["order"] is not None:
            rec["order"] = r["order"]
    if r["enhancement_level"] is not None:
        rec["enhancementLevel"] = r["enhancement_level"]
    recs.append((r["pokemon"]["name"], rec))
del rows

by_forme = defaultdict(list)
for f, rec in recs:
    by_forme[f].append(rec)

def opt_tail(rec):
    t = []
    if "level" in rec:
        t.append(rec["level"])
        if "order" in rec or "enhancementLevel" in rec:
            t.append(rec.get("order"))
        if "enhancementLevel" in rec:
            t.append(rec["enhancementLevel"])
    elif "enhancementLevel" in rec:
        t += [None, None, rec["enhancementLevel"]]
    return t

def enc_records(lst):
    return lst

def enc_grouped(lst):
    g = defaultdict(lambda: defaultdict(list))
    for rec in lst:
        tail = opt_tail(rec)
        g[rec["versionGroup"]][rec["method"]].append([rec["move"], *tail] if tail else rec["move"])
    return g

shapes = {"records": enc_records, "grouped": enc_grouped}
result = {"rows": len(recs), "formes": len(by_forme), "shapes": {}}

for name, fn in shapes.items():
    files = {f: mini(fn(lst)) for f, lst in by_forme.items()}
    sizes = sorted(len(b) for b in files.values())
    gzs = sorted(gz(b) for b in files.values())
    combined = mini({f: fn(lst) for f, lst in by_forme.items()})
    result["shapes"][name] = {
        "combined_min": len(combined), "combined_gz": gz(combined), "combined_br": br(combined),
        "per_file_median": statistics.median(sizes), "per_file_p95": sizes[int(len(sizes) * 0.95)], "per_file_max": sizes[-1],
        "per_file_gz_median": statistics.median(gzs), "per_file_gz_max": gzs[-1],
        "per_file_total": sum(sizes),
    }
    print(name, result["shapes"][name], flush=True)

moves = sorted({r["move"] for _, r in recs}); mi = {m: i for i, m in enumerate(moves)}
vgs = sorted({r["versionGroup"] for _, r in recs}); vi = {v: i for i, v in enumerate(vgs)}
mets = sorted({r["method"] for _, r in recs}); ki = {m: i for i, m in enumerate(mets)}
col = {"moves": moves, "versionGroups": vgs, "methods": mets, "learnsets": {}}
for f, lst in by_forme.items():
    g = defaultdict(list)
    for rec in lst:
        g[vi[rec["versionGroup"]]].append([mi[rec["move"]], ki[rec["method"]], *opt_tail(rec)])
    col["learnsets"][f] = g
b = mini(col)
result["shapes"]["indexed-single-file"] = {"combined_min": len(b), "combined_gz": gz(b), "combined_br": br(b)}
print("indexed", result["shapes"]["indexed-single-file"], flush=True)

sv = {f: [r for r in lst if r["versionGroup"] == "scarlet-violet"] for f, lst in by_forme.items()}
sv = {f: enc_grouped(l) for f, l in sv.items() if l}
b = mini(sv)
result["scarlet_violet_only_grouped"] = {"formes": len(sv), "min": len(b), "gz": gz(b), "br": br(b)}

by_vg = defaultdict(dict)
for f, lst in by_forme.items():
    g = enc_grouped(lst)
    for v, d in g.items():
        by_vg[v][f] = d
vgsz = {v: len(mini(d)) for v, d in by_vg.items()}
result["per_version_group_file_min"] = {"max": max(vgsz.values()), "max_vg": max(vgsz, key=vgsz.get), "median": statistics.median(vgsz.values())}

ml = defaultdict(lambda: defaultdict(lambda: defaultdict(set)))
for f, rec in recs:
    ml[rec["move"]][f][rec["versionGroup"]].add(rec["method"])
ml_files = {m: mini({f: {v: sorted(s) for v, s in d.items()} for f, d in fd.items()}) for m, fd in ml.items()}
s = sorted(len(x) for x in ml_files.values())
allb = b"".join(ml_files.values())
result["move_learners_index"] = {"moves": len(ml_files), "per_file_median": statistics.median(s), "per_file_max": s[-1], "total_min": sum(s), "total_gz_concat": gz(allb)}

mlsv = defaultdict(lambda: defaultdict(set))
for f, rec in recs:
    if rec["versionGroup"] == "scarlet-violet":
        mlsv[rec["move"]][f].add(rec["method"])
b = mini({m: {f: sorted(s) for f, s in d.items()} for m, d in mlsv.items()})
result["move_learners_sv_single_file"] = {"min": len(b), "gz": gz(b), "br": br(b)}
print(json.dumps(result, indent=1))
json.dump(result, open(out, "w"), indent=1)

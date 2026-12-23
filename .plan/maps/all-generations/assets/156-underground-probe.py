"""Compares the 18 Grand Underground pages of the Bulbapedia fixture with PKHeX's underground files.

python3 -I 156-underground-probe.py tests/fixtures/pipeline/bulbapedia.json.gz <dir with encounter_{bd,sp}_underground.pkl>
"""
import gzip, json, struct, sys
from collections import Counter

CAVES = """spacious-cave grassland-cave sunlit-cavern still-water-cavern riverbank-cave big-bluff-cavern bogsunk-cavern typhlo-cavern
glacial-cavern stargleam-cavern dazzling-cave fountainspring-cave icy-cave sandsear-cave rocky-cave volcanic-cave whiteout-cave swampy-cave""".split()
extracts = json.loads(gzip.open(sys.argv[1]).read())['extracts']
rows = [(cave, r) for cave in CAVES for r in extracts[f'bdsp-{cave}']['rows']]
print('rows', len(rows), Counter(r['section'] for _, r in rows), 'methods', Counter(r['method'] for _, r in rows), 'with a form', sum(r['form'] != '' for _, r in rows))
print('rate cells', Counter((r['section'], r['other'] or 'percent') for _, r in rows))
print('rows at 14.3%', Counter(cave for cave, r in rows if r['other'] == '14.3%'))
print('visible rows with a percent', Counter((cave, r['rates'][0]) for cave, r in rows if r['section'] == 'Visible Encounters' and r['rates']))
print('levels', Counter((r['min'], r['max']) for _, r in rows))
everything = set()
for game in ('bd', 'sp'):
    mine = [(cave, r) for cave, r in rows if r['versions'] in ('both', game)]
    visible = {(cave, r['dex']) for cave, r in mine if r['section'] == 'Visible Encounters'}
    rare = {(cave, r['dex']) for cave, r in mine if r['section'] == 'Rare Spawns'}
    page = {dex for _, dex in visible | rare}
    everything |= page
    data = open(f'{sys.argv[2]}/encounter_{game}_underground.pkl', 'rb').read()
    count = struct.unpack_from('<H', data, 2)[0]
    at = struct.unpack_from(f'<{count + 1}I', data, 4)
    low, forms = {}, set()
    for i in range(count):
        for k in range(at[i] + 4, at[i + 1], 4):
            word, minimum, _ = struct.unpack_from('<HBB', data, k)
            low[word & 0x3FF] = min(low.get(word & 0x3FF, 100), minimum)
            if word >> 11: forms.add((word & 0x3FF, word >> 11))
    page_low = {dex: min(r['min'] for _, r in mine if r['dex'] == dex) for dex in page}
    sums = {cave: round(sum(r['rates'][0] if r['rates'] else float(r['other'].rstrip('%')) for c, r in mine if c == cave and r['section'] == 'Rare Spawns'), 1) for cave in CAVES}
    sums = {cave: total for cave, total in sums.items() if total != 100}
    print(game, 'cells', len(visible | rare), 'visible', len(visible), 'rare', len(rare), 'in both', len(visible & rare), 'rare only', len(rare - visible), 'rare sums other than 100', sums)
    print(game, 'tables', count, 'page species', len(page), 'file species', len(low), 'page only', page - set(low), 'file only', set(low) - page, 'forms above 0', sorted(forms))
    print(game, 'species whose lowest level differs', sum(page_low[d] != low[d] for d in page))
print('species', len(everything))

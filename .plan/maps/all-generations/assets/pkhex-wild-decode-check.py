"""Decodes the PKHeX wild tables of the target games and prints what they hold. Read-only check for ticket 099.

Usage: python3 -I pkhex-wild-decode-check.py <dir with the encounter_*.pkl files> [location-game-indices.json]

The optional JSON is the output of PokeAPI GraphQL v1beta2
  { locationgameindex(limit: 3000) { game_index generation { name } location { name } } }
and turns on the join check: how many table location numbers a PokeAPI game index of the right generation names.
The tables are untrusted data. Offsets are read from the pinned EncounterArea*.cs files and not copied.
"""
import collections, json, struct, sys

def entries(data, wide=False):
    n = struct.unpack_from('<H', data, 2)[0]
    out = []
    for i in range(n):
        s, e = struct.unpack_from('<HH', data, 4 + i * 2) if wide else struct.unpack_from('<II', data, 4 + i * 4)
        out.append(data[s:e])
    return out

def la(data):  # EncounterArea8a: location list, type, 8-byte slots
    areas = []
    for a in entries(data):
        lc = a[0]; locs = list(a[1:1 + lc]); at = lc + 1; at += at & 1
        t, c = a[at], a[at + 1]; slots = []
        for i in range(c):
            e = a[at + 2 + i * 8: at + 10 + i * 8]
            slots.append(dict(sp=e[0] | e[1] << 8, form=e[2], alpha=e[3], min=e[4], max=e[5], gender=e[6], flaw=e[7]))
        areas.append(dict(locs=locs, type=t, slots=slots))
    return areas

def bs(data):  # EncounterArea8b / 6AO / 5 / 7: u16 location, type, 4-byte slots (10-bit species, 5-bit form)
    areas = []
    for a in entries(data):
        body = a[4:]; slots = []
        for i in range(len(body) // 4):
            e = body[i * 4: i * 4 + 4]; v = e[0] | e[1] << 8
            slots.append(dict(sp=v & 0x3ff, form=v >> 11, min=e[2], max=e[3]))
        areas.append(dict(loc=a[0] | a[1] << 8, type=a[2], slots=slots, rem=len(body) % 4))
    return areas

def sv(data):  # EncounterArea9: byte location, cross-from, 8-byte slots with time and weather masks
    areas = []
    for a in entries(data):
        body = a[4:]; slots = []
        for i in range(len(body) // 8):
            e = body[i * 8: i * 8 + 8]
            slots.append(dict(sp=e[0] | e[1] << 8, form=e[2], gender=e[3], min=e[4], max=e[5], time=e[6], weather=e[7]))
        areas.append(dict(loc=a[0], cross=a[2], slots=slots, rem=len(body) % 8))
    return areas

def za(data):  # EncounterArea9a: u16 location, 16-bit link table, 8-byte slots with alpha and shiny
    areas = []
    for a in entries(data, wide=True):
        body = a[4:]; slots = []
        for i in range(len(body) // 8):
            e = body[i * 8: i * 8 + 8]
            slots.append(dict(sp=e[0] | e[1] << 8, form=e[2], gender=e[3], min=e[4], max=e[5], alpha=e[6], shiny=e[7]))
        areas.append(dict(loc=a[0] | a[1] << 8, slots=slots, rem=len(body) % 8))
    return areas

def main():
    d = sys.argv[1].rstrip('/') + '/'
    idx = collections.defaultdict(dict)
    if len(sys.argv) > 2:
        for x in json.load(open(sys.argv[2]))['data']['locationgameindex']:
            idx[x['generation']['name']][x['game_index']] = x['location']['name']
    games = [('legends-arceus', la, 'encounter_la.pkl', 'generation-viii'), ('brilliant-diamond', bs, 'encounter_bd.pkl', 'generation-iv'),
             ('shining-pearl', bs, 'encounter_sp.pkl', 'generation-iv'), ('scarlet-violet', sv, 'encounter_wild_paldea.pkl', 'generation-ix'),
             ('legends-za', za, 'encounter_za.pkl', 'generation-ix'), ('mega-dimension', za, 'encounter_hyperspace_za.pkl', 'generation-ix')]
    for name, fn, file, gen in games:
        areas = fn(open(d + file, 'rb').read())
        locs = sorted({l for a in areas for l in (a['locs'] if 'locs' in a else [a['loc']])})
        slots = sum(len(a['slots']) for a in areas)
        bad = sum(a.get('rem', 0) for a in areas)
        line = f'{name}: {len(areas)} areas, {slots} slots, {len(locs)} location numbers, {bad} stray bytes'
        if idx:
            hit = [l for l in locs if l in idx[gen]]
            line += f'; {len(hit)} of {len(locs)} numbers have a PokeAPI {gen} game index (not proof they name the same place)'
        print(line)

main()

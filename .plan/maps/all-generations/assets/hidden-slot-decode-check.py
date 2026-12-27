"""Reads the PKHeX Generation 6 and 7 wild, gift and personal files and prints what they hold for Scatterbug, Spewpa, Vivillon, Pumpkaboo and Gourgeist. Read-only check for ticket 103.

Usage: python3 -I hidden-slot-decode-check.py <PKHeX checkout at cd20cbed02fb817663cd52ee711418a5d4563a4c>

Only numbers are read. The offsets come from the pinned PKHeX.Core files (EncounterArea6XY.cs, EncounterArea6AO.cs, EncounterArea7.cs, WC6.cs, WC6Full.cs,
WC7.cs, WC7Full.cs, PersonalInfo6XY.cs and the later PersonalInfo classes) and no code is copied. The files are untrusted data.
"""
import collections, re, struct, sys

root = sys.argv[1].rstrip('/') + '/PKHeX.Core/'
SPECIES = {664: 'Scatterbug', 665: 'Spewpa', 666: 'Vivillon', 710: 'Pumpkaboo', 711: 'Gourgeist'}
ABILITY_TYPE = {0: 'OnlyFirst', 1: 'OnlySecond', 2: 'OnlyHidden', 3: 'Any12', 4: 'Any12H'}

def areas(data):
    """BinLinker container: 2 tag bytes, u16 count, count+1 u32 offsets. Each area: u16 location, u8 slot type, 1 pad byte, 4-byte slots."""
    n = struct.unpack_from('<H', data, 2)[0]
    offs = [struct.unpack_from('<I', data, 4 + i * 4)[0] for i in range(n + 1)]
    return [data[offs[i]:offs[i + 1]] for i in range(n)]

print('== Wild files (location, slot type, level range per slot of the five species) ==')
WILD = [('x', 'Gen6/encounter_x.pkl'), ('y', 'Gen6/encounter_y.pkl'), ('or', 'Gen6/encounter_or.pkl'), ('as', 'Gen6/encounter_as.pkl'),
        ('sn', 'Gen7/encounter_sn.pkl'), ('mn', 'Gen7/encounter_mn.pkl'), ('us', 'Gen7/encounter_us.pkl'), ('um', 'Gen7/encounter_um.pkl')]
for name, file in WILD:
    data = open(root + 'Resources/legality/wild/' + file, 'rb').read()
    total, stray, kinds, hits = 0, 0, collections.Counter(), collections.defaultdict(list)
    for area in areas(data):
        loc, kind, body = area[0] | area[1] << 8, area[2], area[4:]
        stray += len(body) % 4
        for i in range(len(body) // 4):
            e = body[i * 4:i * 4 + 4]
            v = e[0] | e[1] << 8
            species, form = v & 0x3ff, v >> 11
            total += 1
            kinds[kind] += 1
            if species in SPECIES:
                hits[(species, form)].append((loc, kind, e[2], e[3]))
    print(f'{name}: {len(areas(data))} areas, {total} slots, {stray} stray bytes, slot types {dict(sorted(kinds.items()))}')
    for (species, form), rows in sorted(hits.items()):
        print(f'  {SPECIES[species]} ({species}) form {form}: {len(rows)} slots (location, type, min, max) {rows}')
    if not hits:
        print('  none of the five species')

print('\n== Friend Safari species list of EncounterArea6XY.cs ==')
text = open(root + 'Legality/Encounters/Templates/Gen6/EncounterArea6XY.cs').read()
block = text.split('AllFriendSafariSpecies =>')[1].split('];')[0]
numbers = [int(x) for x in re.findall(r'\b\d{3}\b', block)]
print(f'{len(numbers)} entries; Pumpkaboo (710) x{numbers.count(710)}, Gourgeist (711) x{numbers.count(711)}, Vivillon (666) x{numbers.count(666)} (Vivillon has its own slot)')

print('\n== Gift databases (WC6/WC7 gift = 0x108 bytes: species u16 at 0x82, form at 0x84, ability type at 0xA2, card type at 0x51) ==')
GIFTS = [('wc6full.pkl', 0x310, 0x310 - 0x108), ('wc6.pkl', 0x108, 0), ('wc7full.pkl', 0x310, 0x310 - 0x108), ('wc7.pkl', 0x108, 0)]
for file, size, start in GIFTS:
    data = open(root + 'Resources/legality/mgdb/' + file, 'rb').read()
    count = len(data) // size
    found = collections.Counter()
    top = 0
    for i in range(count):
        g = data[i * size + start:i * size + start + 0x108]
        species = g[0x82] | g[0x83] << 8
        top = max(top, species)
        if species in SPECIES:
            found[(species, g[0x84], ABILITY_TYPE.get(g[0xA2], g[0xA2]), g[0x51])] += 1
    print(f'{file}: {len(data)} bytes, {count} gifts, highest species {top}')
    for (species, form, ability, card), n in sorted(found.items()):
        print(f'  {SPECIES[species]} ({species}) form {form} ability type {ability} card type {card}: {n}')
    if not found:
        print('  none of the five species')

print('\n== Personal tables (national row: form count at 0x20, first form row at 0x1c; abilities at 0x18, 0x19, 0x1a) ==')
for game, size in [('xy', 0x40), ('ao', 0x50), ('sm', 0x54), ('uu', 0x54)]:
    data = open(root + 'Resources/byte/personal/personal_' + game, 'rb').read()
    row = lambda i: data[i * size:(i + 1) * size]
    print(f'{game}: {len(data) // size} rows')
    for species, label in SPECIES.items():
        r = row(species)
        index, count = struct.unpack_from('<H', r, 0x1c)[0], r[0x20]
        line = f'  {label} ({species}): abilities {r[0x18]}, {r[0x19]}, {r[0x1a]}; form count {count}, first form row {index}'
        if count > 1 and index:
            line += '; form rows ' + ', '.join(f'{k + 1}: {row(index + k)[0x18]}/{row(index + k)[0x19]}/{row(index + k)[0x1a]}' for k in range(count - 1))
        else:
            line += ' (no rows of its own for the forms)' if count > 1 else ''
        print(line)

"""Ticket 115: check Serebii's Sword and Shield wild held item list against the item slots of PKHeX's personal_swsh.

usage: python3 -I 115-swsh-held-slot-check.py <personal_swsh> <holditems.shtml>

personal_swsh: PKHeX.Core/Resources/byte/personal/personal_swsh at the pinned commit. Entry size 0xB0, item slots at 0xC (50%), 0xE (5%) and 0x10 (100%),
form index at 0x1E and form count at 0x20. holditems.shtml: the page, saved for the run only (it is not kept in the repo).
A row is confirmed when the number of items equals the number of non-empty slots (the same item in two slots adds its chances) and the chances equal the slots'.
Also prints any item key that maps to two item numbers or the reverse. Result of the run on 2026-12-10: 217 rows, 208 confirmed, 9 not (the species that carry one item in two slots),
no item key with two numbers and no number with two keys.
"""
import collections
import re
import struct
import sys

SZ = 0xB0
data = open(sys.argv[1], 'rb').read()
html = open(sys.argv[2], encoding='latin-1').read()


def slots(i):
    return struct.unpack_from('<HHH', data, i * SZ + 0xC)


def forms(i):
    return struct.unpack_from('<H', data, i * SZ + 0x1E)[0], data[i * SZ + 0x20]


parts = re.split(r'<td align="center" class="fooinfo">\s*#(\d+)\s*</td>', html)
ok, bad = [], []
item_num, num_item = collections.defaultdict(set), collections.defaultdict(set)
for i in range(1, len(parts), 2):
    body, dex = parts[i + 1], int(parts[i])
    icon = re.findall(r'/icon/(\d+)(-[a-z]+)?\.png', body)[0]
    tag = icon[1][1:] if icon[1] else ''
    items = [(a, int(p)) for a, p in re.findall(r'/itemdex/([a-z0-9-]+)\.shtml">.*?</a>\s*-\s*(\d+)%', body, re.S)]
    idx = dex if tag == '' else (forms(dex)[0] if forms(dex)[1] > 1 else None)
    s = slots(idx) if idx is not None and dex <= 898 else None
    if s is None:
        bad.append((dex, tag, items, 'no table row'))
        continue
    by_item = collections.defaultdict(int)
    for n, c in zip(s, (50, 5, 100)):
        if n:
            by_item[n] += c
    if len(by_item) != len(items) or sorted(by_item.values()) != sorted(p for _, p in items):
        bad.append((dex, tag, items, s))
        continue
    for a, p in items:
        cand = [n for n, v in by_item.items() if v == p]
        if len(cand) == 1:
            item_num[a].add(cand[0])
            num_item[cand[0]].add(a)
    ok.append((dex, tag))
print('rows', len(ok) + len(bad), 'confirmed', len(ok), 'not confirmed', len(bad))
for b in bad:
    print(b)
print('item key with more than one number', [(k, v) for k, v in item_num.items() if len(v) > 1])
print('number with more than one item key', [(k, v) for k, v in num_item.items() if len(v) > 1])

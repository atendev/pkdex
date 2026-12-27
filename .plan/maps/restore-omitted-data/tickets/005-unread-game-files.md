---
type: research
blocked_by: []
claimed_by:
claimed_at:
---

# What the unread game files hold

## Question

What do the approved PKHeX, pret, XD-Code and za-textport files hold that pkdex does not read: Grand Underground slots, static, gift and trade, raid, outbreak and GO encounters, price tables, unnamed Arceus items?

## Done when

- [ ] Per file, what it holds, record count and how hard it is to read
- [ ] Anything whose meaning is unclear said so

## Answer

Grand Underground files hold 23,379 (Brilliant Diamond) and 24,144 (Shining Pearl) slots, without rates. Event outbreaks (12,636), raids and GO encounters are binary. No price tables were found in PKHeX or XD-Code. Static, gift and trade tables are C# source, so reading them needs an owner decision under ADR 0005. 137 Arceus item numbers have no record and the file gives no names. Counts come from a scratch decoder.

Full findings: [005-unread-game-files.md](../assets/005-unread-game-files.md).

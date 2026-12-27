# Decision report: What do Z-A's `ValueEffectRatio` numbers mean?

Auto mode, research ticket. The user has not confirmed these choices.

| # | Question | Options | Choice | Who |
|---|---|---|---|---|
| 1 | Read `ValueEffectRatio` as `hpCut` | percent; divisor; do not read | Do not read. No source states the unit, and 15 and 20 fit no main-game fraction. | main thread |
| 2 | Ship Substitute's 1/8 from Bulbapedia | ship; keep `no-source` | Keep `no-source`. The page cites nothing, and 1/8 fits neither 15% nor 1/15 from the game's own table. Ticket 170 shipped Arceus costs from Bulbapedia where no game number existed. | main thread |
| 3 | Self-Destruct and Explosion as 1/1 in Z-A | ship; keep `no-source` | Keep `no-source`, and surface a ticket. Serebii's Z-A list says the user faints, but the build reads no effect text, and no flag was found in the game table. | main thread |

Audit: APPROVE, round 1, single-mode Claude seat (haiku), score 8. The other two seats were skipped for quota.

- Minor, fixed: say why Bulbapedia is rejected here when ticket 170 used it.
- Minor, declined: the seat did not check the 340 usable moves. The count comes from `CanUseMove` in `waza_array.json` at the pin.

Gates: no commit question, as the master's brief sets. No CI run (billing-blocked). `deslop` skipped, since the diff is Markdown under `.plan/` only.

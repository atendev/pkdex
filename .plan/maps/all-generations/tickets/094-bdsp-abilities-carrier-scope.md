---
type: task
blocked_by: [091-narrow-roster-ability-presence, 092-bdsp-formes-presence]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/091-narrow-roster-ability-presence-report.md]
---

# Scope BDSP abilities by their carriers

## Question

Build what [Decide ability presence where the forme roster is narrower than the ability table](./091-narrow-roster-ability-presence.md) decided for BDSP, as its Answer describes under "Scope BDSP abilities by their carriers". One carrier-scope helper parameterized by group, mod dex and mod ability rows replaces `createScope`'s Champions branch and serves `champions` and `brilliant-diamond-shining-pearl`, so the BDSP abilities cell becomes `partial`. Add the tests, the goldens and roster counts taken after [Read BDSP formes presence from the mod's learnsets](./092-bdsp-formes-presence.md), the gap row for BDSP's uncarried abilities, and the CONTEXT.md and schema-doc change.

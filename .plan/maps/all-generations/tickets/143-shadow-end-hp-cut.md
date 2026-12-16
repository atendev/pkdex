---
type: task
blocked_by: [136]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:25:33Z
assets: [../assets/137-shadow-end-recoil-fraction-report.md]
---

# Fill Shadow End's self HP cut from its Bulbapedia page

## Question

[Settle Shadow End's recoil fraction from XD's effect 48 text](./137-shadow-end-recoil-fraction.md) settled that Shadow End costs its user half of the user's current HP and that Rock Head does not stop it. Once [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md) adds the HP-cut field, fill it for Shadow End as `{ target: 'user', fraction: [1, 2], of: 'current' }` from the Shadow move page the build already reads, leave `recoil` unset, and cover it with tests.

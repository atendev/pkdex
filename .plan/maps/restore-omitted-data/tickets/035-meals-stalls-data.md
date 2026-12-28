---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T01:54:39Z
---

# Restaurant, cafe and stall food, and sandwich piece limits

## Question

Which allowed source has this food data, and how big is it compressed: Paldea meals with Meal Powers, Alola malasadas and cafe drinks, the Kalos Juice Shoppe, Z-A food, and pieces per sandwich ingredient? The Alola, Kalos and Z-A places come from memory, so check that they exist. Surfaced by [ticket 027](./027-cooking-data-shape.md).

## Done when

- [x] Each has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Findings: [assets/035-meals-stalls-data.md](../assets/035-meals-stalls-data.md). Report: [assets/035-meals-stalls-data-report.md](../assets/035-meals-stalls-data-report.md). Checked on 2026-12-27.

- **Bulbapedia has all the food, about 10 kB compressed:** 87 Paldea dishes with Meal Powers (6.2 kB), 126 Z-A café menu rows, the Juice Shoppe, 6 flavored malasadas, 6 café drinks with their daily bonus, and the 4 Z-A battle-course restaurants. Official names, numbers and game text only.
- **Every place from memory exists.** The Juice Shoppe is in X and Y only.
- **Sandwich piece limits cannot be had** (decided in auto mode). No allowed source has them. One repo with no licence does, and an MIT repo copies its data. They go to `docs/limitations.md` unless the owner approves one.
- **Also a gap:** how much friendship a Z-A café drink gives.


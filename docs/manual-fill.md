# Manual fill file

`tables/manual-fill.json` holds values you fill in by hand where the data holds a missing marker. The build replaces the marker with your value. The file ships empty.

## Entry format

```json
{
  "entries": [
    {
      "key": "forme:absol-mega-z:evYield",
      "value": { "atk": 2 },
      "source": "Where you read the value",
      "added": "2026-12-06"
    }
  ]
}
```

The value above shows the shape only.

| Field | Content |
|---|---|
| `key` | `<kind>:<id>:<fieldPath>`, plus `:<versionGroup>` for one group's value. A key may appear once. |
| `value` | The value, in the field's type. It cannot be `null` or a marker, and an object takes no keys the type does not list. |
| `source` | Where the value came from. Not empty. |
| `added` | The date you added the entry, `YYYY-MM-DD`. |

All four are required, and no other field is allowed.

## Keys

- `kind` is one of `species`, `forme`, `move`, `ability`, `item`, `type` or `pokedex`.
- `id` is the record's ID.
- `fieldPath` is a field name, with dots for a nested place, such as `abilities.H`, `baseStats.atk` or `damageTaken.shadow`.
- `versionGroup` is a version group ID. Leave it out for the top-level value. `scarlet-violet` reads the top level, so it takes the top-level key.

A fill changes only the value its key names. A top-level fill leaves every other group that held the same marker still holding it, so fill each of those with its own `:<versionGroup>` key.

A group holds a record when its roster lists it as present or unknown. A group with no roster of that kind, such as Colosseum for items, holds every record introduced by its generation, as the history build does.

Only a history field has per-group values, and only once the build ships history for that kind (the record's schema in `scripts/schema/` has a `history` field). Until then the top-level value is every group's value, and a `:<versionGroup>` key fails. When a kind gains history, run the build and add the group keys you need.

The build report (`.cache/reports/report.json`, under `missing.values`) lists every marker with its `kind`, `id`, `path` and `group`, which give the key. Write the report's `pokedexes` kind as `pokedex`. A row of an index kind, such as `formesIndex`, copies a record, so fill the record.

## What fails the build

- A file that is not valid JSON or has the wrong shape, including a repeated key.
- A key that names an unknown kind, field or version group.
- A value that does not match the field's type.
- A key that holds no marker. This includes an entry whose value the sources have since supplied: delete it.

## Exceptions stay

An [`exceptions/absent-fields.json`](../exceptions/absent-fields.json) entry records that the sources lack a value. A fill does not change that, so keep the entry.

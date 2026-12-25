# Keeping thresholds and steps under measured roofs

The [one metre roof survey](roof-cell-planes.md) rejected some fits
because the new eave estimate changed the chosen front wall, shifted an
opening, or changed the landing or stair flight. An aerial roof survey
does not locate a front door. The additional 127 roofs retain the earlier
entrance and use 594 measured planes on 115 sheets.

## Selection and controls

* Revisit only the 138 front-wall, 595 door and 377 stair failures in
  the first screen. Keep the original classification and storeys. Retain
  the fitted pitches, offsets, intersections and nominal eave unchanged.
* Mark only these candidate pitch arrays at decoding. A checked sheet
  must install the exact array before the entrance model uses its
  pre-fit wall and roof record. Entrance planning and stair placement
  share this record. Wall geometry, eaves and lintel tests use the new
  roof. Both the walking sheet and skyline still require the matching
  original signatures. Nothing is assigned by street name or proximity.
* Rerun every ordinary entrance, clearance, lintel, fixture and surface
  test. Of 1,110 proposals, 165 moved a fixture, 272 failed ground
  clearance, 144 failed lintel clearance and 55 failed the mesh gains.
  This left 474 for comparison. Reject any house whose mean error rises
  or stays flat in the final group of grid cells at any of the four
  mesh levels.
* Load independent original and candidate street districts. Preserve
  every step parameter, door and garage centre, door height reference,
  door reach, shutter width and walking height at the landing and each
  tread. Leave photographically registered openings alone. On both
  near detail levels trace horizontal rays to the actual door or shutter
  at three stations and four heights. Require finite hits matching to
  within 4 mm after rounding to millimetres. Cast vertical rays under
  the projecting roof and canopy at two offsets from the wall. Require
  at least 1.95 m clear height and reject losses over 1 mm below 2.11 m.
  This physical check excluded 347 further houses.
* The [garden crossing survey](closed-drives.md) subsequently removed
  one speculative shutter from both the control and the fitted home.
  The retained group now has 11 garages and 170 treads. Its 891 landing
  and tread checks, 3,312 horizontal panel checks across two levels and
  overhead probes pass. The lowest overhead probe is 1.961 m. These
  checks sample the walk and visible geometry. They do not validate the
  dimensions of a real doorway from a street photograph.

The last grid group is a screening check from the same survey. It was
used to select the release. Mean absolute height errors below are in cm.
The former skyline missed one tested point, now covered. The comparison
uses the common points.

| Mesh | Grid samples | Previous | Updated |
|---|---:|---:|---:|
| Walking | 3,665 | 20.15 | 7.41 |
| Medium | 3,665 | 20.01 | 7.13 |
| Coarse | 3,665 | 19.89 | 7.24 |
| Skyline | 3,664 | 19.30 | 7.01 |

## Replay

Use the initial `--cells` pilot from the [cell plane instructions](roof-cell-planes.md)
as `$work`. The first command extracts the entry failures from that
screen. The second screening step checks actual meshes with the other
approved cell profiles left in place.

```sh
D=scripts/auckland
node "$D/roof-entry-review.mjs" "$work/accepted.jsonl" "$work/pilot.json" "$work/entries.jsonl"
node "$D/roof-facets-pack.mjs" "$work/entries.jsonl" "$work/guard.gz" "$work/candidates.mjs" "$work/candidates.json" --entries
node "$D/roof-facets-report.mjs" "$work/held.gz" "$work/entry-screen.json" --entries "$work/candidates.mjs"
node "$D/roof-entry-review.mjs" "$work/entries.jsonl" "$work/entry-screen.json" "$work/retained.jsonl" "$work/candidates.mjs" "$work/gates.json"
node "$D/roof-facets-pack.mjs" "$work/retained.jsonl" "$work/guard.gz" "$work/entry.js" "$work/entry.json" --entries
cmp "$work/entry.js" src/auckland/architecture-entry-facets-data.js
node "$D/roof-facets-report.mjs" "$work/held.gz" "$work/entry-results.json" --entries
node test/roof-entry-facets.mjs
node test/architecture-porch-clearance.mjs
node test/architecture-opening-clearance.mjs
```

The same 2024 Auckland terrain and surface surveys, 2024–25 urban
imagery and building outline sources as the initial screen apply.
See [credits](../../public/credits.txt) for attribution and licensing.

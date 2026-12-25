# Vehicle clearance at detached outbuildings

The existing house renderer can infer a wide garage shutter on the long
street-facing side of a small shed. Its recess occupies 36 cm of the
available depth. A 4.9 m wide roller can have less than 3 m behind it.
This pass checks the footprint, roof edge and possible vehicle access
at the same time.

Across 379 urban sheets, 677 openings become paired metal storage doors
and 76 receive a single service leaf. Two garages have clear evidence
of a paved approach reaching an existing private vehicle lane on a short
end. Those shutters now face the lane. Only these two receive a painted
approach. The original footprint, floor level, terrain, road, signed
drives and kerb geometry are unchanged.

## Survey

* The [layout scan](shed-rows.mjs) starts after the
  [previous outbuilding corrections](shed-doors.md). Keep unaddressed
  rectangular outbuildings near homes. Exclude recorded doorways,
  named uses, garage rows, service buildings, shops, measured façades,
  dedicated approaches, current paths, direct road crossings and the
  weak or inconsistent IDs from the [outline audit](outline-audit.md).
  Keep the reserved reference sheet out. Check the two short walls even
  if the normal opening planner rejects one of them.
* Use the 2024 Auckland surface and terrain grids in NZTM2000, plus the
  60 cm Auckland Council aerial imagery distributed with the viewer.
  The [measurements](shed_surveys.py) reserve a fifth of each grid first.
  Reject footprints with more than 3.75 m depth along the former vehicle
  axis. Require a low, consistent, elevated roof inside the outline.
  A mostly green roof needs tighter checks on elevation and colour.
  Require two surface cells at least 81 cm below the inner roof and a
  median drop of at least 85 cm across the 2.32 m strip from 37 cm to
  1.96 m beyond the back. This can miss real sheds next to trees,
  fences and other buildings.
* A plausible paved, clear approach to either end vetoes a storage
  substitution. A nearby mapped lane is also a veto. At the longer
  outbuildings require that each end either lacks a suitable opening
  or shows obstructions or inadequate paving. Reject conflicting
  building uses in the source map. The paired opening needs a
  1.556 m sill, clearance for both leaves and at most 16.3 cm of
  crossfall. A narrow wall or uneven sill can still take the single
  service leaf.
* A turned garage needs one suitable paved end with low returns and
  room for a car, a registered lane and a lane crossing broad enough
  to meet the painted approach. The same near and block meshes must
  pass tests for clear openings, slope, paving coverage, neighbouring
  buildings, tree trunks and boundary screens. The [registration
  script](register-storage.mjs) also saves a signature of the source
  plan, dimensions, previous opening and nearby road. A changed
  signature cancels the correction.

The scan measured 9,487 candidate plans. In the withheld grid cells at
the final 755, 1,583 of 1,675 inner roof samples were at least 1.76 m
above ground and 422 of 518 rear samples showed a drop over 81 cm.
Among former approaches to the storage cases, 1,706 of 5,161 colour
samples resembled paving and 684 of 1,787 surface samples were near
ground. These counts measure support for the geometry. They cannot
identify the type of leaf, prove that a property has no roller door
or locate the internal walls. A small workshop or tool shed could
have roller hardware. The rendered doors and precise dimensions are
estimates. No street photograph of these openings is asserted.

The optional classified-return check used ten local point tiles from
the same survey. In an initial depth-only review, four of 24 sampled
locations showed little or no drop behind the plan. The additional
surface check excluded those four and nine more. At the remaining
11 locations the median elevations of 890 roof returns and 338 rear
returns showed a drop of at least 2.03 m per building. This small
comparison informed selection and shares the source flights.

## Replay

Use the same Node and Python setup, `WORK`, `SURVEY`, `OUTLINES` and
`ways.gz` as [the first scan](shed-doors.md#reproduction). Source
provenance and licensing are in the [credits](../../public/credits.txt).
The derived registration data are available under ODbL 1.0.

```sh
node scripts/auckland/shed-rows.mjs "$OUTLINES" --storage > "$WORK/compact.jsonl"
python3 scripts/auckland/shed_surveys.py "$WORK/compact.jsonl" \
  "$WORK/ways.gz" "$SURVEY" "$WORK/strips.jsonl"
python3 test/storage-depth.py
node scripts/auckland/register-storage.mjs "$WORK/strips.jsonl" \
  "$WORK/roles.js" "$WORK/storage.json" "$WORK/audit.json"
cmp "$WORK/roles.js" src/auckland/architecture-storage-data.js
cmp "$WORK/storage.json" test/storage-pages.json
node test/storage-doors.mjs --all
node test/yard-doors.mjs
```

For the optional raw comparison use SciPy and laspy with lazrs. Set
`CLOUD` to a directory containing the 2024 Auckland 1:1,000
[point tiles](roof-primary.md#inputs) AZ31 4941, BA31 2832, 3631, 3632,
3742 and 4750, BA32 4249 and 4532, and BB32 0531 and 0627.

```sh
python3 scripts/auckland/storage_points.py "$WORK/audit.json" "$CLOUD"/*.laz
```

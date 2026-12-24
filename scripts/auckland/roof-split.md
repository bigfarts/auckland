# Pitched and flat roofs at two levels

Use the 2024 LINZ Auckland 1 m surface model and the archive described in
[the pitched roof supplement](roof-primary.md). Start from its refinement
pass, retaining the plans and registrations in `OUT` and the shared 198
full or masked DSM sheets in `SURVEY`. Existing measured splits and both
previous supplements take precedence. These commands run offline from
the application root.

```sh
python3 -B scripts/auckland/roof-split.py "$OUT"/plans.jsonl \
  "$OUT"/registered.json "$SURVEY"/dsm --output "$OUT"/split.jsonl
node scripts/auckland/roof-split-pack.mjs "$OUT"/split.jsonl \
  "$OUT"/architecture-split-data.js "$OUT"/split-report.json
cmp "$OUT"/architecture-split-data.js src/auckland/architecture-split-data.js
python3 -B test/architecture-split.py
node test/architecture-tiers.mjs --all
```

The detector looked for a sudden height change in 68,533 high-relief
plans. Missing data anywhere in the plan bounds excludes the building.
Use three interleaved groups of cells for detecting jumps on one- and
two-metre baselines. Both endpoints must be in those groups. Intersect
each proposed cut with the measured outline and fit a separate surface
on either side. Compare the quantised models at 13 points along the join.
They must stay at least 92.9 cm apart, with a median gap over 1.45 m.

Check against the old rendered profile over the entire interior, including
the seam. Both the fitting group and a separate fourth group must improve by
at least 10.9 cm and 23.9% in mean absolute height error. The 484 proposals
include five reserved homes. Another 320 fail one or more checks on the
building and its approach, including door and stair alignment, retaining
the full entrance wall and clearance above terrain. Confirm the street
outline and previous pitch stamp, verify the original AKV2 vertices and
check other registrations for overlap. The browser receives only 159
additional records on 132 pages. Existing splits are still read first.

Retain the fifth group of cells for reporting only. In the accepted sample,
mean absolute vertical error over 4,955 reserved cells falls from 43.51 cm
to 20.74 cm. Six houses have higher error, with a maximum increase of
16.2 cm. Each `check` in the report is a cell count and the sums of the
previous and updated absolute errors in metres. These checks are from
the same DSM. The local dense point controls did not intersect these 159
plans. A roof step alone does not identify an interior storey or room.

The mesh test checks active skyline vertices and walks all 960 split
plans at each local detail level. Older plans can have a newer approach
across the cut. Where the entrance fits on one of the two wall segments,
use that segment's local origin, preserving opening and stair coordinates.
A landing astride a flat lower roof's edge keeps a continuous ground-floor
wall with the upper storey on its measured side of the join.

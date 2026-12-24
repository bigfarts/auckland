# Lower roofs on projecting wings

Some plans include a low projection beneath a much taller eave. A fit to the main ridge alone can continue the upper storey across a garage-sized wing. The [earlier split survey](roof-split.md) started at a peak-to-wall difference of 2.4 m. A modestly pitched roof can hide a much larger step if both recorded heights come from the taller part of the house.

This pass retains 208 homes across 143 walking sheets. They include 165 with an original peak-to-wall difference below 2.4 m. The lower roofs cover about 6,114 m². Fifty are modelled as flat. At 115 homes the old main ridge, hip ends, pitch and eave height still fit the measurements. The change leaves that part of the roof in place.

## Survey and registration

1. Start from 202,004 positive-ID dwelling and outbuilding plans in the walking archive. The [reader](roof-wing-rows.mjs) omits the separate review area on sheet `-7_-7`, prior corrections, low-confidence outlines, named buildings, attached housing candidates, known service structures and plans with independent roof, solar or finish registrations. Both the source stamp and the corrected winding of the exterior wall are retained.
2. The [geometry check](roof-wing.py) looks for two nearly perpendicular returns on either side of an exterior edge. Anchor the cut at the end of the shorter return. The opposite end must meet another vertex or a specific fraction of the existing wall. A correction of at most 19 cm along that wall can account for slight plan skew. Reject a cut that would divide a second projection. This retains the surveyed perimeter.
3. Compare the actual old roof to the 2024 Auckland 1 m surface grid. Inset the roof by 48 cm. Number cells by `(column + 3 * row) % 5`. Fit on groups 0–2, check the estimates on group 3 and reserve group 4 for reporting. A missing survey window disqualifies the plan. The old archive uses measurements from the same campaign. The reserve is independent of this new fit and its selection.
4. Evaluate the original single ridge first when available, accounting for the eave drop. Compare it to a refitted pitch or flat surface. Fit the lower surface independently in the same frame. The lower roof needs a clear improvement in both the fitting and check groups. The whole plan must improve by at least 4.8 cm on each. Compare opposing neighbours across the cut with several stations along the step, excluding the reporting group. The projected step must be at least 75.8 cm high with a median of at least 99 cm. This left 516 proposals.
5. The [aerial check](roof_wing_edges.py) retained 369. It uses the existing 60 cm Auckland Council 2024–25 photographs. Check interior vegetation, missing pixels and shadow, then compare the two sides of each outside edge. At least 48% of sampled edge stations need a mean channel contrast of 18 levels or more, with support along at least two edges. Aerial overlays were reviewed before registration.
6. The [packer](roof-split-pack.mjs) requires the exact old street outline and pitch, a unique span in the original packed skyline, enough clearance at all doorways, residential land use and no more than one recorded address point in the ring. It rejects any split that would move an entrance, stair or garage, subdivide an entrance wall, displace a covered entrance or conflict with another registration. The 208 accepted records use the existing two-level worker at all distances. The skyline checks the complete old vertex stamp independently. No outbuilding passed all checks.

## Accuracy and limits

| Comparison | Samples | Old mean absolute error | New mean absolute error |
| --- | ---: | ---: | ---: |
| Reserved cells, whole roof | 6,048 | 42.3 cm | 20.6 cm |
| Reserved cells, projecting wing | 931 | 146.9 cm | 22.4 cm |
| Dense returns, whole roof | 36,981 | 64.6 cm | 33.6 cm |
| Dense returns, projecting wing | 4,728 | 190.0 cm | 15.0 cm |

Four homes had a higher whole-roof error on the reserved cells. The largest increase was 15.7 cm. In that case both reserved samples on the small projection lay within 53 cm of the step. The point samples and the wall can sit on different sides of the transition. These results apply to the accepted plans only.

The independent dense comparison selects single-return building points from six cached laser tiles, inset 48 cm. It uses at least 100 points per house and 14 on the projecting wing. All 19 overlapping houses improved. Ten of the 19 come from one tile. These returns are from the same flight campaign as the surface model. The measurements support a roof step. They cannot tell which wings are garages, rooms or open verandas. The model keeps the existing walls, openings, driveways and inferred use.

## Offline replay

The browser reads the [compact data](../../src/auckland/architecture-wing-data.js) directly. For survey replay, set `SURVEY` to the [shared rasters](street-surveys.md) and `OUTLINES` to the directory with `empty.json` and `bad.json` from the [outline audit](outline-audit.md). Use Node.js and a Python environment with NumPy, Rasterio, Shapely 2, Pillow, SciPy and laspy with lazrs. The final comparison accepts additional LAZ files. To reproduce the dense figures use AZ31 4936, BA32 4333, 4335 and 4249, and BB32 0531 and 0631 from the two Auckland 2024 point clouds in the [credits](../../public/credits.txt).

```sh
work=$(mktemp -d)
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" > "$work/plans.jsonl"
python3 -B scripts/auckland/roof-wing.py "$work/plans.jsonl" "$SURVEY/dsm" "$work/proposals.jsonl"
python3 -B scripts/auckland/roof_wing_edges.py "$work/proposals.jsonl" "$work/checked.jsonl"
node scripts/auckland/roof-split-pack.mjs "$work/checked.jsonl" "$work/data.js" "$work/report.json" --wings
cmp "$work/data.js" src/auckland/architecture-wing-data.js
python3 -B scripts/auckland/roof-wing-check.py "$work/plans.jsonl" "$work/checked.jsonl" "$work/report.json" "$CLOUDS"/*.laz
python3 -B test/architecture-wing.py
node test/architecture-tiers.mjs --wings
```

The report stores the whole-plan and wing-only error totals on reserved cells, projected area, number of supporting pairs, minimum step height, whole-plan error totals on the check cells, original ridge retention and aerial counts. Each error triplet holds the number of samples and the two sums of absolute height errors in metres. Only the fitted geometry and registration checks go into the viewer.

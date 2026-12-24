# Paving beside a house

At an unrecorded car pad the ordinary surface planner can assign two
wheel tracks and a strip of grass. The [aerial review](side_paving.py)
found 396 side approaches on 212 sheets where the entire centre appears
paved. Their doors, turns, kerbs, parking clearance, gates and footpaths
retain the earlier coordinates.

The [test](../../test/side-paving.mjs) compares every path before and
after the survey record is applied and checks the actual ground mask.
In the source snapshot, 140 approaches change visibly. The previous
layout put a grass strip down the middle at 76. The survey changes the
finish at 74, with ten changes in both groups. Other prior estimates
already had a consistent surface.

## Selection

* Reuse the [side garden scan](side-gardens.md), including its exclusions
  for previous corrections, garages, registered walks and uncertain
  building outlines. Never infer a road crossing from surface colour.
* Check the 60 cm Auckland Council 2024–25 imagery and 1 m Auckland
  2024 surface and terrain grids on both sides of the drive. Require a
  paving response at the crossing and in every third of the private run.
  Require at least 86% over the private strip, at least 80% through its
  central 68 cm, and support on both wheel tracks. At least 77% of the
  valid height samples must lie close to ground and no high canopy is
  allowed within the fitted strip.
* Consider a broad material tone only from the privately situated
  tracks, beyond the inferred property line. Reject strong blue shadows
  or large brightness spreads. Require a sunlit shoulder beside dark
  paving. The records include 58 pale, 44 mid-tone and eight dark
  surfaces. Where the class is uncertain the earlier material remains.
* [The table](../../src/auckland/streetscape-side-paving.js) stores the
  house identifier, original crossing checksum, sheet key and tone.
  Changed building, road or prior approach geometry invalidates a fit.

A fifth of each grid was reserved for consistency checks on the same
survey dates. Paving appeared in 5,879 of 6,144 private colour samples
and 3,637 of 3,839 wheel-track samples. None of 1,692 centre samples
showed a grass response. The surface was close to ground in 2,752 of
2,987 height samples. Median brightness on the reserved private strips
was 181, 138 and 114 on a 0–255 scale for the pale, mid-tone and dark
groups. Paving is an estimate. These checks do not resolve the actual
surface material, fine seams, ownership or exact edge positions.

## Reproduction

Use the same cache, outline exclusions and packages as the side garden
review. The first command generates the same input in both reviews.

```sh
node scripts/auckland/side-drive-rows.mjs "$OUTLINES" > "$WORK/side.jsonl"
python3 scripts/auckland/side_paving.py "$WORK/side.jsonl" "$SURVEY" "$WORK/paving.js"
cmp "$WORK/paving.js" src/auckland/streetscape-side-paving.js
node test/side-paving.mjs
node test/side-gardens.mjs
node test/vehicle-crossings.mjs
```

The [credits](../../public/credits.txt) cover the surveys and
OpenStreetMap contributors. The derived table is available under ODbL
1.0.

# Detached walls beneath surveyed roof lines

An aerial building outline can include part of the roof overhang. Drawing a wall on that outline and then adding a fascia can put both surfaces outside their likely positions. This pass moves 21,358 side or rear wall lines on 19,561 existing houses inward by an estimated 236 mm. The selection is per edge. The displacement is a single cautious estimate from the exploratory laser strips. The 1 m surface grid does **not** resolve the actual wall under the roof, the precise overhang width or the construction detail at a particular house.

## Selection and rendering

* Start with the detached pitched-roof export used by the [roof survey](roof-primary.md). Require a positive LINZ ID, one or two levels, a fitted pitch array, a simple ring of 4–20 corners and no weak interior or mismatched outline in the [outline audit](outline-audit.md).
* Sample the 2024 first-surface heights across each 4.2–29 m side. Stations follow the wall, ending 740 mm short of the corners. The cross section extends 1.52 m either way. Its 80 mm steps interpolate the same 1 m grid cells. They add no independent observations. Skip missing cells and page boundaries. Require elevations near the expected roof inside, low ground outside and a single sustained transition between them.
* At least five stations and 57% of attempted stations must qualify. Require median transition between 560 mm inside and 130 mm outside, median absolute deviation up to 170 mm, and agreement within 260 mm between alternating stations. The halves also pass individual location limits. Alternating stations can sample overlapping grid cells.
* Exclude changed plans, surveyed face or service overrides, schools, attached walls, courts, registered shelters, shared entrances, roof equipment and complex tiers. Lock the entire entrance and garage sides together with their two neighbouring sides. Check remaining corners for near-right angles, deep returns, other structures and sufficient wall height. Intersect the translated edges. Check the resulting ring against its old bounds, roof surface and ground.
* Clip to the revised walls while retaining the original pitch coordinates, ridge axis, flue basis and material origin. Existing style-based fascia depths still apply. The shifted walls, foundations, windows, drains and attached fittings move together. Check fittings against their actual host wall and all surrounding buildings. Vegetation and neighbouring clearance queries retain the conservative full outline.
* Decode records only for the active sheets. Check the ID, ring, ground level, heights, kind, storeys and pitch before use. Lock the current entrance and garage again. Walking collision follows the adjusted wall with the existing 169 mm trim reserve. With a 220 mm avatar radius this recovers 67 mm of clearance along a straight edge. The separate distant skyline and survey atlas retain the original outline.

The survey considered 239,295 plans in 2,818 pages. The grid supported at least one edge on 80,852 plans. Registration excluded 6,490 stale or changed plans, 3,304 protected plans, 30,513 for access or shared boundaries, and 20,984 for clearance or geometry. The packed result spans 184.2 km in 1,636 pages and uses 203,732 bytes of JavaScript, 141,575 bytes gzipped. Neither the grids nor the control clouds ship to the browser.

## Checks against laser returns

Eight tiles were reserved from parameter selection for this pass. Their individual returns stayed out of the candidate and registration code. The surface grid and raw returns come from the same aerial survey. This checks consistency with denser observations and gives **no independent field accuracy guarantee**.

The reference lip is the median outer edge of high classified first returns in roughly 1.15 m strips along each wall. Report that value raw, then allow for gaps in finite sampling with a density-based adjustment of 39–135 mm. For a separate wall check, look on either side of the original line for a dense vertical cluster below the roof. Require at least nine single returns with a median deviation under 53 mm, a vertical spread over 840 mm, over 1.82 m of horizontal coverage and at least four different bins on both axes. Most walls are hidden from above or lack sufficient returns.

| Observable edge group | Samples | Mean absolute error before | After | Improved | Worse |
| --- | ---: | ---: | ---: | ---: | ---: |
| All candidates, raw lip | 450 | 0.679 m | 0.453 m | 441 | 9 |
| All candidates, adjusted lip | 450 | 0.610 m | 0.392 m | 433 | 17 |
| All candidates, vertical strip | 59 | 0.665 m | 0.461 m | 55 | 4 |
| Registered, raw lip | 118 | 0.658 m | 0.433 m | 116 | 2 |
| Registered, adjusted lip | 118 | 0.589 m | 0.373 m | 113 | 5 |
| Registered, vertical strip | 17 | 0.663 m | 0.483 m | 15 | 2 |

Adjusted lip error fell on average on each of the eight tiles. Five individual edges worsened, one in BA32 2202 and four in AZ31 4936. The two vertical strips that worsened were in BA31 3649 and BA32 4303. All remain in the comparison. Applying the same shift to another 1,463 observable edges on the sampled houses that failed the grid screen would worsen 725 adjusted lip errors. Those lines retain their prior positions.

## Replay

Use Node with the project dependencies, C++17 and Python 3.11 with NumPy, rasterio, SciPy, Shapely 2, laspy and lazrs. Inputs are the Auckland 2024 [LINZ grids and point cloud](roof-primary.md#inputs) in NZTM2000 and NZVD2016, the project archive, and the two local reports `empty.json` and `bad.json` from [the matching outline snapshot](outline-audit.md#reproduce-the-checks). The run used the 198 full and partially masked survey sheets described by `street-surveys.json`, preserving missing pixels. See [source attribution](../../public/credits.txt).

Set `ELEVATION` to the directory containing the `dsm` folder generated by `street-surveys.py`, `OUTLINES` to the outline report directory and `LAS` to the directory of classified 2024 LAZ tiles named `BA31_3742.laz` and so on. Keep these intermediate files outside the published tree.

```sh
work=screens/eave-check
mkdir -p "$work"
node scripts/auckland/roof-primary-rows.mjs --refine > "$work/rows.jsonl"
python3 scripts/auckland/eave-lines.py "$work/rows.jsonl" "$ELEVATION/dsm" "$OUTLINES" "$work/candidates.jsonl"
node scripts/auckland/eave-lines.mjs "$work/candidates.jsonl" "$work/data.js" "$work/registered.json"
cmp "$work/data.js" src/auckland/architecture-drip-data.js
set -- "$LAS/BA31_3742.laz" "$LAS/BA31_3649.laz" "$LAS/BA32_2202.laz" "$LAS/BA32_4303.laz" \
       "$LAS/AZ31_4936.laz" "$LAS/BB32_2231.laz" "$LAS/BB32_0627.laz" "$LAS/BA32_4335.laz"
python3 scripts/auckland/eave-controls.py --catalogue "$@" > "$work/bounds.json"
node scripts/auckland/eave-controls.mjs "$work/bounds.json" "$work/plans.json"
python3 scripts/auckland/eave-controls.py "$work/plans.json" "$work/candidates.jsonl" "$work/registered.json" "$@"
python3 test/eave-lines.py
node test/architecture-drip.mjs --all
node test/architecture-drip.mjs --mesh
```

Revisions to the archive or its access rules can change registration. Regenerate and review changes before replacing the data. The full geometric test checks the registered rings, roof clipping, height continuity and walking margins. The mesh sample compares entrance and garage surfaces at all three street detail levels, inspects downpipe transforms, raycasts translated foundations and exercises the walking collision filter.

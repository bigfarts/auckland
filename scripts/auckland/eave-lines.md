# Detached walls beneath surveyed roof lines

An aerial building outline can include part of the roof overhang. Drawing a wall on that outline and then adding a fascia can put both surfaces outside their likely positions. The first pass moves 21,358 side or rear wall lines on 19,561 existing houses inward by an estimated 236 mm. The selection is per edge. The displacement is a single cautious estimate from the exploratory laser strips. The 1 m surface grid does **not** resolve the actual wall under the roof, the precise overhang width or the construction detail at a particular house.

The [second pass](#deeper-returns-and-measured-widths) revises 5,098 lines, including 810 new ones. Together they affect **22,168 exterior edges on 20,227 houses**. Direct returns support both the wall and the outer roof line on 39 of those edges. Elsewhere at least one of those positions is estimated.

## Selection and rendering

* Start with the detached pitched-roof export used by the [roof survey](roof-primary.md). Require a positive LINZ ID, one or two levels, a fitted pitch array, a simple ring of 4–20 corners and no weak interior or mismatched outline in the [outline audit](outline-audit.md).
* Sample the 2024 first-surface heights across each 4.2–29 m side. Stations follow the wall, ending 740 mm short of the corners. The cross section extends 1.52 m either way. Its 80 mm steps interpolate the same 1 m grid cells. They add no independent observations. Skip missing cells and page boundaries. Require elevations near the expected roof inside, low ground outside and a single sustained transition between them.
* At least five stations and 57% of attempted stations must qualify. Require median transition between 560 mm inside and 130 mm outside, median absolute deviation up to 170 mm, and agreement within 260 mm between alternating stations. The halves also pass individual location limits. Alternating stations can sample overlapping grid cells.
* Exclude changed plans, surveyed face or service overrides, schools, attached walls, courts, registered shelters, shared entrances, roof equipment and complex tiers. Lock the entire entrance and garage sides together with their two neighbouring sides. Check remaining corners for near-right angles, deep returns, other structures and sufficient wall height. Intersect the translated edges. Check the resulting ring against its old bounds, roof surface and ground.
* Clip to the revised walls while retaining the original pitch coordinates, ridge axis, flue basis and material origin. Existing style-based fascia depths still apply. The shifted walls, foundations, windows, drains and attached fittings move together. Check fittings against their actual host wall and all surrounding buildings. Vegetation and neighbouring clearance queries retain the conservative full outline.
* Decode records only for the active sheets. Check the ID, ring, ground level, heights, kind, storeys and pitch before use. Lock the current entrance and garage again. Walking collision follows the adjusted wall with the existing 169 mm trim reserve. With a 220 mm avatar radius this recovers 67 mm of clearance along a straight edge. The separate distant skyline and survey atlas retain the original outline.

The initial survey considered 239,295 plans in 2,818 pages. The grid supported at least one edge on 80,852 plans. Registration excluded 6,490 stale or changed plans, 3,304 protected plans, 30,513 for access or shared boundaries, and 20,984 for clearance or geometry. The packed result spans 184.2 km in 1,636 pages and uses 203,732 bytes of JavaScript, 141,575 bytes gzipped. Neither the grids nor the control clouds ship to the browser.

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

## Deeper returns and measured widths

The 1 m surface model frequently overstates the extent of a building at a sharp drop. A trial of increasing short eave widths on every positive transition worsened 11 of 16 measurable adjusted lip errors in the exploratory sample. The second pass therefore uses either an unusually clear inward transition or direct classified returns.

* **Stronger inner transition.** At least seven sections, median deviation at most 120 mm, both interleaved groups at least 80 mm inside the outline and agreement within 160 mm. If the median lies at least 120 mm inside, the estimated setback increases to 343 mm on 1,826 edges. At 280 mm inside or more with both groups at least 200 mm inside, the estimate is 414 mm on 2,352 edges. These are displacement classes. They do not express millimetre precision.
* **Observed lip, estimated wall.** On 871 edges the model overstates the roof by at least 240 mm. Retain the generic projection and move the wall inward by up to 400 mm. On ten other edges with a previously estimated wall, a short generic eave would end well inside the measured lip. Retain the wall estimate and extend the projection. In the first check all five increased adjusted lip errors were on short 209 mm projections with the grid transition still outside. The dense returns support correcting four of them, including three in AZ31 4936. The fifth lacked four usable fitting strips. The two vertical regressions still lack a reliable simultaneous wall and lip observation.
* **Observed lip and wall.** On 39 edges class 6 returns support both lines. The observed setbacks range from 190 to 660 mm after rounding, with projections of 180 to 700 mm. Require at least nine lower single returns, a vertical spread over 910 mm, coverage over 1.96 m, four distinct height bins and three distinct positions along the side. Median wall deviation must stay within 46 mm and the two wall halves must agree within 83 mm. Ignore shallow displacements that would push the trim reserve past the original collision envelope.

For the direct pass, divide each edge into strips at most 880 mm long. The fitter omits every third strip. Require classified first returns at roof level in at least four of the others, at least 81% coverage, density at least 4.1 returns per square metre, median deviation under 128 mm and agreement between halves within 170 mm. A split beam can hit the roof and then the ground. Its first return still helps locate the lip. Require single returns for the vertical check.

Recheck the first pass access, grade, plan and height limits after every change. For unequal depths, intersect the two offset lines at the corner so the mitres meet. Test the joint at both extremes of the standard fascia depth and reject self-intersections and conflicts with neighbouring buildings. The supplemental module stores only changed sides in 918 pages, 69,247 bytes of JavaScript or 44,031 bytes gzipped. The combined result spans 1,638 pages. The separate distant silhouette stays unchanged.

### Additional checks

The comparison is against the first pass. For the grid-only changes, use eight fresh tiles outside selection of the displacement classes. For direct fitting, use the reserved strips, then report the eight-tile subset separately. The original eight-tile check above is retained for context. Those original tiles informed the second investigation, so they are excluded from the fresh subset. All comparisons still share the underlying aerial survey. A roof lip is much easier to observe than a vertical face.

| Observable subset | Samples | Mean absolute error before | After | Improved | Worse |
| --- | ---: | ---: | ---: | ---: | ---: |
| Deeper grid estimate on fresh tiles, adjusted lip | 18 | 0.611 m | 0.456 m | 18 | 0 |
| Deeper grid estimate on fresh tiles, wall | 3 | 0.572 m | 0.394 m | 3 | 0 |
| All direct fits, raw lip | 789 | 0.675 m | 0.331 m | 776 | 13 |
| All direct fits, adjusted lip | 789 | 0.602 m | 0.263 m | 777 | 12 |
| All direct fits, wall | 81 | 0.601 m | 0.308 m | 75 | 6 |
| Direct fits on fresh tiles, adjusted lip | 182 | 0.636 m | 0.293 m | 180 | 2 |
| Direct fits on fresh tiles, wall | 18 | 0.663 m | 0.408 m | 16 | 2 |
| Paired observations only, adjusted lip | 38 | 0.222 m | 0.035 m | 29 | 9 |
| Paired observations only, wall | 30 | 0.374 m | 0.027 m | 30 | 0 |

Among the paired observations on the fresh tiles, six of seven adjusted lip errors and all seven observable wall errors improved. The small wall samples measure repeatability in other strips on the same building. They cannot establish citywide wall accuracy.

### Replay the additional pass

Continue from the output of the first pass using the same local LAZ naming convention. The final eight tile names in this list are the fresh subset. The classification and selection code reads no online data.

```sh
set --
for tile in BA31_4238 BB32_0631 BA31_3548 BA32_4435 BA31_4750 BB32_0531 BA31_2734 BA32_4248 \
            BA31_3742 BA31_3649 BA32_2202 BA32_4303 AZ31_4936 BB32_2231 BB32_0627 BA32_4335 \
            BA31_2735 BB32_2637 AY30_4850 BB31_4945 BA32_4406 BA32_4407 BB33_0903 BA31_3049 \
            BA32_3806 BA31_3119 BA32_3604 BA31_4931 BA31_3250 AZ31_0110 BA32_4218 BA32_3504 \
            BB32_1327 BA31_3631 AZ31_4941 AZ31_1736 AZ31_4942 BA31_2832 BA31_4433 BA31_3632 \
            BA32_4249 BA32_4301 BA32_4333
do
  set -- "$@" "$LAS/$tile.laz"
done
python3 scripts/auckland/eave-controls.py --catalogue "$@" > "$work/direct-bounds.json"
node scripts/auckland/eave-controls.mjs "$work/direct-bounds.json" "$work/direct-plans.json"
python3 scripts/auckland/eave-strips.py "$work/direct-plans.json" "$work/strips.jsonl" "$@"
python3 scripts/auckland/eave-depths.py "$work/direct-plans.json" "$work/registered.json" "$work/strips.jsonl" "$work/proposals.json"
node scripts/auckland/eave-strips.mjs "$work/proposals.json" "$OUTLINES" "$work/strips.js" "$work/accepted.json"
cmp "$work/strips.js" src/auckland/architecture-drip-strips.js
python3 scripts/auckland/eave-depths.py "$work/direct-plans.json" "$work/registered.json" "$work/strips.jsonl" "$work/proposals.json" --check "$work/accepted.json"
python3 test/eave-strips.py
node test/architecture-drip.mjs --mesh --focus "$work/accepted.json"
```

The focused mesh run covers every measured projection. Alongside finite geometry and ground support checks, it verifies matching three-dimensional eave corners at four standard projection depths and compares each locked entrance and garage to the original uninset mesh at all three street detail levels.

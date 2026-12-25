# Detached walls beneath surveyed roof lines

An aerial building outline can include part of the roof overhang. Drawing a wall on that outline and then adding a fascia can put both surfaces outside their likely positions. The first pass moves 21,358 side or rear wall lines on 19,561 existing houses inward by an estimated 236 mm. The selection is per edge. The displacement is a single cautious estimate from the exploratory laser strips. The 1 m surface grid does **not** resolve the actual wall under the roof, the precise overhang width or the construction detail at a particular house.

The [second pass](#deeper-returns-and-measured-widths) revises 5,098 lines, including 810 new ones. The two original tables covered **22,168 exterior edges on 20,227 houses**. Direct returns support both the wall and the outer roof line on 39 of those edges. Elsewhere at least one of those positions is estimated.

The [additional laser strips](#additional-laser-strips) contribute 269 edges on 258 previously unchanged houses. After retiring 14 earlier estimates on 13 translated plans, that pass covered **22,423 edges on 20,472 houses**. Direct observations supported both positions on 55 of those edges.

A [further comparison](#direct-measurements-on-65-more-tiles) now covers **23,114 active sides on 21,081 houses** across 1,637 sheets. Four previous signatures have since changed or disappeared. The reader ignores them. Of 121 observed projection widths, 111 measure both surfaces and ten retain a previously estimated wall position.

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
python3 scripts/auckland/eave-depths.py "$work/direct-plans.json" "$work/registered.json" "$work/strips.jsonl" "$work/proposals.json" --check "$work/accepted.json"
python3 test/eave-strips.py
node test/architecture-drip.mjs --mesh --focus "$work/accepted.json"
```

The focused mesh run covers every measured projection. Alongside finite geometry and ground support checks, it verifies matching three-dimensional eave corners at four standard projection depths and compares each locked entrance and garage to the original uninset mesh at all three street detail levels.

## Additional laser strips

An audit of 37 more 2024 LiDAR tiles found 8,096 compact plans, including 7,559 with positive building IDs. The direct sampler produced 38,008 edge observations. Registration retained **16 wall and lip pairs** and **253 lip-only estimates**. Together the additions span 2.55 km of walls on 258 houses, 50 viewer pages and 33 laser tiles. After removing obsolete estimates the two tables grew by 2,483 bytes, about 1.9 kB compressed.

The same direct classifier and the same held strips apply. A hidden wall requires an extra check. A band of low points at or beyond the apparent lip can be a lower wing or an adjacent object. A wall translated only part of the way inward can also end up outside the visible roof. Require room for the existing 169 mm trim inside the observed lip at both the proposed wall and any low cluster. Keep the previous style projection for these 253 edges. The lip supplies evidence for the displacement, while the position of the hidden wall remains uncertain.

Reserve every earlier grid or direct registration, all 2,372 connected and 160 [cell-maximum](roof-cell-max.md) ridge plans, and the six street frontage controls in [eave-reserved.json](eave-reserved.json). For current plans the earlier packed records retain their stamps and payloads when sorted together with new ones. No building outline, entry vertex, ridge, distant skyline or source pitch changes. The shifted geometry applies at all three walking detail levels. Its absence from the more distant outline is an existing approximation.

A later offset survey translated 13 plans away from the original surface strips. The reader had already rejected those rows because their signatures changed. The offline export drops the obsolete records only where the original signature agrees with the pre-translation plan and the current reader finds no matching correction. They comprise 14 grid estimates including three deeper revisions. None carried a measured projection. Do not apply the old offsets to the new coordinates.

### Measured pairs

Tiles use the 1000 sheet naming convention. The edge index starts at zero on the archived ring. Count is the number of lower, single-return points used for the wall. The setback is relative to the archived outline and the projection is measured from the translated wall. Distances are rounded to centimetres for storage.

| Laser tile | Viewer page | Outline ID | Edge | Count | Setback (m) | Projection (m) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| BA31_3849 | -1_0 | 3977875 | 0 | 10 | 0.45 | 0.68 |
| BA31_4326 | -10_3 | 3657080 | 9 | 13 | 0.65 | 0.26 |
| BA32_4205 | 1_2 | 4027562 | 5 | 17 | 0.26 | 0.64 |
| BA32_4205 | 1_3 | 4027287 | 2 | 26 | 0.20 | 0.28 |
| BA32_4532 | 12_4 | 4136126 | 4 | 11 | 0.55 | 0.19 |
| BB31_3442 | -4_28 | 4252781 | 5 | 16 | 0.25 | 0.38 |
| BB31_4946 | -2_37 | 1018132 | 3 | 13 | 0.22 | 0.44 |
| BB32_0218 | 7_8 | 4125339 | 2 | 34 | 0.48 | 0.61 |
| BB32_0408 | 2_10 | 4083048 | 2 | 10 | 0.60 | 0.35 |
| BB32_0630 | 11_11 | 4100806 | 4 | 38 | 0.46 | 0.60 |
| BB32_0630 | 11_11 | 4102651 | 7 | 10 | 0.47 | 0.58 |
| BB32_0630 | 11_11 | 4102674 | 12 | 35 | 0.19 | 0.51 |
| BB32_0630 | 11_11 | 4102677 | 3 | 29 | 0.28 | 0.59 |
| BB32_1127 | 10_14 | 4192387 | 9 | 11 | 0.30 | 0.38 |
| BB32_1322 | 8_15 | 4215654 | 0 | 12 | 0.36 | 0.39 |
| BB32_1527 | 10_16 | 4186483 | 2 | 23 | 0.40 | 0.25 |

### Reserved observations

The fit omits every third longitudinal strip. Only the original control thresholds determine whether that third can be scored. The comparison uses the previous release as the baseline. Earlier checks indicated that the provisional lip-only selection included conflicting low clusters. The additional physical check followed that review. Results for this group are therefore diagnostic. The paired criteria were unchanged. Both sets use the same airborne survey as the source archive.

| Observable position | Edges | Mean absolute error before | After | Improved | Worse |
| --- | ---: | ---: | ---: | ---: | ---: |
| Paired wall | 12 | 0.333 m | 0.030 m | 11 | 1 |
| Paired adjusted lip | 14 | 0.315 m | 0.056 m | 12 | 2 |
| Lip-only estimate, wall | 10 | 0.631 m | 0.294 m | 10 | 0 |
| Lip-only estimate, adjusted lip | 220 | 0.442 m | 0.090 m | 220 | 0 |
| All adjusted lips | 234 | 0.435 m | 0.088 m | 232 | 2 |
| All raw lips | 234 | 0.499 m | 0.140 m | 232 | 2 |

The one increase in wall error was 5 mm. Two adjusted lip errors rose by 57 mm and 14 mm, respectively. The small samples of lower returns do not establish wall accuracy for the entire city.

### Replay the additional strips

Start with the earlier 69,247-byte `strips.js` (SHA-256 `4f7e488f6b7222bf5fd427df35ced8e455d4ab060d1fb2cf177b28af81a6fe28`) and the same outline audit. Later plan translations can change the earlier passes. Use the archived table for exact replay. Supply the local classified LAZ tiles under `LAS`. The two final arguments to the registration program are the earlier table and the synchronized grid output. The comparison also reports a geographic subset using alternating tiles in sorted order.

```sh
set --
for tile in AZ31_5033 BA31_2122 BA31_2131 BA31_3525 BA31_3722 BA31_3750 BA31_3849 \
            BA31_4125 BA31_4326 BA31_4428 BA32_3007 BA32_3615 BA32_3711 BA32_4205 \
            BA32_4221 BA32_4247 BA32_4336 BA32_4532 BA32_4706 BA32_4918 BB31_3442 \
            BB31_4840 BB31_4946 BB31_4947 BB32_0108 BB32_0218 BB32_0313 BB32_0408 \
            BB32_0615 BB32_0630 BB32_0632 BB32_0726 BB32_1127 BB32_1322 BB32_1527 \
            BB32_1731 BB32_2141
do
  set -- "$@" "$LAS/$tile.laz"
done
python3 scripts/auckland/eave-controls.py --catalogue "$@" > "$work/new-bounds.json"
node scripts/auckland/eave-controls.mjs "$work/new-bounds.json" "$work/new-plans.json"
python3 scripts/auckland/eave-strips.py "$work/new-plans.json" "$work/new-strips.jsonl" "$@"
python3 scripts/auckland/eave-depths.py "$work/new-plans.json" "$work/registered.json" "$work/new-strips.jsonl" "$work/new-proposals.json" --extend
node scripts/auckland/eave-strips.mjs "$work/new-proposals.json" "$OUTLINES" "$work/final.js" "$work/new-accepted.json" "$work/strips.js" "$work/grid.js"
cmp "$work/grid.js" src/auckland/architecture-drip-data.js
cmp "$work/final.js" src/auckland/architecture-drip-strips.js
python3 scripts/auckland/eave-depths.py "$work/new-plans.json" "$work/registered.json" "$work/new-strips.jsonl" "$work/new-proposals.json" --extend --check "$work/new-accepted.json"
python3 test/eave-strips.py
node test/architecture-drip.mjs --mesh --complete-focus --focus "$work/new-accepted.json"
```

The complete focused run compares 1,548 meshes at three walking detail levels, checks the original entrance and garage geometry, verifies ground support at 807 surfaces and makes 1,076 walking probes.

## Direct measurements on 65 more tiles

The 2024 laser runs cover 13,400 candidate rings on 65 additional tiles. Of these, 12,900 have positive survey IDs. The first group comprises 50 distinct point clouds. The final 15 tiles were held aside geographically. Each is a dense tile in a different 6.75 km grid square. Their wall and roof samples did not enter the choice of limits. These checks use the same survey and are not independent ground truth.

The registration reuses 151 plans with grid estimates, extends to 613 more houses and preserves earlier direct measurements. A lower cluster that fills less than half the sampled lower returns can indicate more than one wall or a covered opening. Skip a fit of that kind when the cluster contains at least six points spanning 64 cm in height. Keep a second clearance check at 169 mm outside any estimated face. Where the previous grid already moved that side, ignore changes of up to 71 mm unless there is a direct wall and lip pair.

Both surfaces have to be unusually clear to move a face more than 69 cm or to model a projection wider than 70.6 cm. A new wide fit needs at least twelve returns across 3 m, with 1.38 m of vertical range and no more than 41 mm median absolute deviation. Require at least five reliably covered stations at the outer edge. Test the whole translated ring against its ground, original roof and neighbours, including old grid sides on the same plan.

The table adds 696 sides and revises 119 prior displacements. In 56 cases both surfaces are observed. The other 759 changes estimate the inset from the upper edge. A roof edge constrains the projection. It cannot identify the positions of windows or establish the visible finish.

| Reserved samples | Edges | Mean absolute error before | After | Closer | Further |
|---|---:|---:|---:|---:|---:|
| All tiles, density-adjusted roof edge | 710 | 389 mm | 80 mm | 701 | 9 |
| All tiles, raw outer return | 710 | 451 mm | 127 mm | 706 | 4 |
| All tiles, lower return | 64 | 448 mm | 98 mm | 64 | 0 |
| Lower return when both positions are observed | 45 | 393 mm | 27 mm | 45 | 0 |
| Lower return when only the lip is observed | 19 | 577 mm | 268 mm | 19 | 0 |
| Separate 15 tiles, density-adjusted roof edge | 351 | 392 mm | 81 mm | 347 | 4 |
| Separate 15 tiles, raw outer return | 351 | 455 mm | 130 mm | 349 | 2 |
| Separate 15 tiles, lower return | 22 | 454 mm | 78 mm | 22 | 0 |

The same one-in-three station holdout and error definitions apply as above. Only 64 of 815 changes have a clear lower return in the withheld sections. The 15-tile rows are a subset of the total. Areas without returns, recent redevelopment and photo-registered façades retain their earlier positions.

### Replay the 65 tiles

Use local classified files under `LAS` with names such as `BA31_0438.laz`. Use the outline audit for these plans and the earlier strip table from commit `77c81dc3`. The last 15 names in this command are the geographic check. To reproduce just those rows, repeat the catalogue, control and strip commands with only the last 15 names, then run the final Python check with those controls and the full accepted list.

```sh
git show 77c81dc3:src/auckland/architecture-drip-strips.js > "$work/earlier.mjs"
set --
for tile in AZ31_4735 BA31_0438 BA31_1149 BA31_1741 BA31_2142 \
            BA31_3350 BA31_3531 BA31_3533 BA31_3845 BA31_3921 \
            BA31_3946 BA31_3949 BA31_4032 BA31_4128 BA31_4141 \
            BA31_4148 BA31_4343 BA31_4533 BA31_4536 BA31_4645 \
            BA31_4646 BA32_3111 BA32_3602 BA32_3703 BA32_3805 \
            BA32_4015 BA32_4215 BA32_4308 BA32_4315 BA32_4330 \
            BA32_4627 BA32_4727 BA32_4732 BA32_4837 BA32_4907 \
            BA32_4937 BA32_5036 BA32_5037 BB31_0704 BB32_0415 \
            BB32_0417 BB32_0721 BB32_0802 BB32_0829 BB32_1843 \
            BB32_2036 BB32_2446 BB32_2546 BB32_4024 BB32_4532 \
            BA31_3433 BA31_3648 BA31_4237 BA31_4628 BA31_4737 \
            BA32_2402 BB32_0230 BB32_0311 BB32_0515 BB32_0609 \
            BB32_1321 BB32_1430 BB32_1621 BB32_1938 BB32_4025
do
  set -- "$@" "$LAS/$tile.laz"
done
python3 scripts/auckland/eave-controls.py --catalogue "$@" > "$work/clouds.json"
node scripts/auckland/eave-controls.mjs "$work/clouds.json" "$work/sites.json"
python3 scripts/auckland/eave-strips.py "$work/sites.json" "$work/samples.jsonl" "$@"
python3 scripts/auckland/eave-depths.py "$work/sites.json" - "$work/samples.jsonl" "$work/fits.json" --refine
node scripts/auckland/eave-strips.mjs "$work/fits.json" "$OUTLINES" "$work/revised.js" \
  "$work/accepted.json" "$work/earlier.mjs" "$work/grid.js" --refine
cmp "$work/grid.js" src/auckland/architecture-drip-data.js
cmp "$work/revised.js" src/auckland/architecture-drip-strips.js
python3 scripts/auckland/eave-depths.py "$work/sites.json" - "$work/samples.jsonl" "$work/fits.json" --refine --check "$work/accepted.json"
python3 test/eave-strips.py
node test/architecture-drip.mjs --mesh --complete-focus --focus "$work/accepted.json"
node test/architecture-drip.mjs --all
```

The focused walk checks all 764 plans, including 52 additional unchanged grid sides. It compares 4,584 meshes across three levels of detail. It checks 3,468 walking positions, 2,601 foundation contacts, 764 entrance thresholds and 135 garages. The changes add 7,676 bytes to the source table. No run-time fetch or rebuild is needed.

Source data include NZ Building Outlines © Toitū Te Whenua LINZ, Auckland 2024 LiDAR [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9), captured by Woolpert for the Ministry for the Environment, Regional Software Holdings Limited, Auckland Council and LINZ, CC BY 4.0. See [the project credits](../../public/credits.txt).

## Separate the roof edge from the wall on 91 more laser tiles

Auckland Council and Toitū Te Whenua LINZ, Auckland 2024 classified LiDAR
via OpenTopography, [Part 1](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.042025.2193.1)
and [Part 2](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.062025.2193.2),
CC BY 4.0. The viewer contains the derived offsets only.

The earlier method could locate the outer edge accurately and still draw
a generic fascia in the wrong place. On new strips, retain the existing
conservative setback for a hidden wall. Where the lip has a median
absolute deviation at most 94 mm, agreement between halves within 134 mm
and at least 86% coverage, compute the width from the signed lip and wall
positions. Use centimetres, with an 18–70 cm range for this estimate.
The two-line fit for visible walls retains its separate checks. Reserve
plans with a projected garage or a registered lane entry. Either fitting
can depend on the original plan even if the selected edge is at the rear.

The scan considered 25,370 plans on 91 tiles. After the access, geometry
and evidence checks, 84 tiles contributed changes. These cover 10.35 km
of edges on 1,083 houses across 103 viewer sheets. There are 872 houses
new to the setback table. The 1,149 edges include 147 revisions of
grid estimates and 1,002 new edges. Both wall and lip are observed on
106 edges. A further 855 have an explicit width from a supported lip and
an estimated wall. The last 188 retain the standard projection on a
recessed wall. Existing direct fits and the grid file are unchanged.

| Withheld observations | Edges | Mean absolute error before | After | Closer | Further |
| --- | ---: | ---: | ---: | ---: | ---: |
| Density-adjusted roof edge | 999 | 397 mm | 58 mm | 986 | 13 |
| Unadjusted outer return | 999 | 461 mm | 87 mm | 990 | 9 |
| Lower return, all usable walls | 115 | 427 mm | 92 mm | 111 | 4 |
| Lower return, both lines observed | 85 | 379 mm | 23 mm | 83 | 2 |
| Lower return, only the lip observed | 30 | 561 mm | 285 mm | 28 | 2 |

As above, every third section is withheld. The checks share the same
flight and classification. These are selected edges with useful echoes.
The wall under a wide overhang can be hidden. Treat its location as an
estimate even when the outer edge fits to within centimetres. A roof
return gives no evidence about the arrangement of windows.

### Reproduce the 91 tiles

Use the preceding outline audit, with the exterior plan and strip table
from `f0bdc42e` as input. Use the new scripts and the same abbreviated
filenames in `LAS`. For example, `BA32_4245.laz` corresponds to
`CL2_BA32_2024_1000_4245.laz` in the second collection.

```sh
git show f0bdc42e:src/auckland/architecture-drip-strips.js > "$work/earlier.mjs"
set --
for tile in AZ31_4836 AZ31_4843 AZ32_4911 BA31_0450 BA31_1250 BA31_1746 \
            BA31_2043 BA31_2222 BA31_2312 BA31_2339 BA31_2446 BA31_2839 \
            BA31_3030 BA31_3232 BA31_3424 BA31_3432 BA31_3650 BA31_3744 \
            BA31_3746 BA31_3748 BA31_3749 BA31_4026 BA31_4131 BA31_4247 \
            BA31_4346 BA31_4347 BA31_4349 BA31_4436 BA31_4442 BA31_4629 \
            BA31_4637 BA31_4641 BA32_0303 BA32_0304 BA32_1401 BA32_2302 \
            BA32_2401 BA32_2705 BA32_2750 BA32_2802 BA32_2805 BA32_3505 \
            BA32_3506 BA32_3515 BA32_3605 BA32_3606 BA32_3716 BA32_3718 \
            BA32_4113 BA32_4201 BA32_4208 BA32_4245 BA32_4314 BA32_4331 \
            BA32_4332 BA32_4404 BA32_4509 BA32_4510 BA32_4528 BA32_4530 \
            BA32_4534 BA32_4610 BA32_4615 BA32_4630 BA32_4709 BA33_2905 \
            BB31_0327 BB32_0130 BB32_0331 BB32_0432 BB32_0517 BB32_0610 \
            BB32_0625 BB32_0633 BB32_0720 BB32_0729 BB32_1032 BB32_1221 \
            BB32_1324 BB32_1420 BB32_1421 BB32_1426 BB32_1427 BB32_1520 \
            BB32_1521 BB32_1530 BB32_1622 BB32_1734 BB32_1940 BB32_2235 \
            BB32_2927
do
  set -- "$@" "$LAS/$tile.laz"
done
python3 scripts/auckland/eave-controls.py --catalogue "$@" > "$work/clouds.json"
node scripts/auckland/eave-controls.mjs "$work/clouds.json" "$work/sites.json"
python3 scripts/auckland/eave-strips.py "$work/sites.json" "$work/samples.jsonl" "$@"
python3 scripts/auckland/eave-depths.py "$work/sites.json" - "$work/samples.jsonl" "$work/fits.json" --project
node scripts/auckland/eave-strips.mjs "$work/fits.json" "$OUTLINES" "$work/revised.js" \
  "$work/accepted.json" "$work/earlier.mjs" "$work/grid.js" --refine
cmp "$work/grid.js" src/auckland/architecture-drip-data.js
cmp "$work/revised.js" src/auckland/architecture-drip-strips.js
python3 scripts/auckland/eave-depths.py "$work/sites.json" - "$work/samples.jsonl" "$work/fits.json" --project --check "$work/accepted.json"
python3 test/eave-strips.py
node test/architecture-drip.mjs --mesh --complete-focus --focus "$work/accepted.json"
node test/architecture-drip.mjs --all
```

The focused test compares the complete door and garage meshes at three
detail levels. It also checks the original room pattern on translated
plans, all foundations, projecting lips and collision points.

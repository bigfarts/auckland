# Measured pitches on detached buildings

The [additional survey](roof-extended.py) fits 2,717 roofs on 748 sheets. The earlier [paired survey](roof-paired.md) keeps its own measurements. Of the added plans, 1,134 have more than four corners. The results include 596 single slopes, 1,576 gables, 138 roofs with a third slope and 407 with four slopes. The [packed data](../../src/auckland/architecture-extended-data.js) occupy 250,577 bytes before compression. A walker downloads no source elevation grids or point files.

## Survey and coordinates

Use the [Auckland grids and licences](garage-roofs.md#sources). Compare the Auckland 2024 surface with the 2016–18 northern and 2016–17 southern surfaces. Use NZTM2000 metre centres and NZVD2016 heights. The 2024 terrain model helps distinguish low roof proposals from bare ground. Council aerial colour at 60 cm spacing screens for vegetation and missing imagery.

The [row export](roof-wing-rows.mjs) yielded 64,648 plans, of which 29,263 passed the interior coverage and height range checks. Of those, 27,708 had sufficient agreement across the two dates. After image screening, minimum sample count and height spread checks, 19,544 remained. These are selection counts. A house that changed between flights may be missing from this survey even if it has a good current measurement.

1. Keep samples at least 43 cm inside the source ring. Use three of five spatial groups for the plane fit. Within those groups require heights to agree within 23.5 cm and weight the current surface by 0.72. The other two groups retain finite samples even if shadow or an obstruction makes them unsuitable for the fit.
2. Find a common axis from the edge bearings, counting perpendicular walls in the same direction. Compare a robust single plane and a family of offset gable and hip fits. Penalise a model by 12 mm per extra slope. Require support on every proposed slope and check the residuals against each date separately.
3. Evaluate the peak at corners, plane crossings along the ring and internal hip junctions. Encode slopes and offsets relative to the lower bounding corner. The street and distant meshes share the same facets. The registered pitch applies only when the existing footprint and earlier data still match.
4. Reserve group 3 for both-date residual checks and tests of actual emitted triangles. Of 4,623 proposals, 2,720 passed. The review rejected 846 for clearance, 703 for lintel height, 194 for surface error, 134 for rooftop fixtures, 18 for entrance matching, seven for another detail level and one for prior survey ownership.
5. Compare the 2,720 trial roofs with the originals on 52,942 additional 2024 grid points in group 4. Drop any proposal whose mean absolute error rose at any level. Three failed this check. The group 4 means for all 2,720 trials at street level were 197.0 mm before and 59.6 mm after. The retained subset uses this last check for selection.

| View | Before, 52,918 retained points | After |
|---|---:|---:|
| Walking | 197.0 mm | 59.6 mm |
| Medium | 197.0 mm | 59.3 mm |
| Coarse | 196.6 mm | 59.9 mm |
| Skyline | 196.8 mm | 58.6 mm |

## Return check

The [point inventory](roof-extended-points.json) lists 82 available classified tiles by name and file digest. The tiles fully contain 192 trial plans with at least 65 cm of margin. No plan selected this way failed the grid review. Use single or last returns 40 cm inside the footprint, excluding noise classes, with the [same storey bounds](roof-paired.py) used for the earlier survey. On 277,026 returns the walking mesh improved from 193.6 mm to 56.9 mm mean absolute error. Median absolute error fell from 153.2 mm to 29.3 mm. No house in this subset worsened on average at any level. Individual points still miss. On the walking mesh 7,153 residuals exceeded 25 cm.

These points come from the same 2024 flight programme as one input grid. They check interpolation and the actual geometry. They do not independently validate the epoch or establish roof outlines beneath trees, wall materials, window positions or door heights.

## Entrances and upper landings

Use the existing [entrance record](../../src/auckland/architecture-entry-facets.js) for layout. The mesh test verifies 111,438 roof edge probes, all 30 registered fixtures and the original entry envelope. For a measured landing exclusion a changed height requires a fresh [balcony check](balcony-ground.md).

The changed roof at 3709403 no longer generates the excluded span. Remove the obsolete observation. At 3952640, 3792159 and 3883911 the inner strips retain four, five and four valid low cells. At 4039678 the BB32_0531 strip still has 13 low returns spanning 7.68 m and 76 roof controls. The highest outer return is 1.55 m below the revised landing. The four resulting decisions retain the same centre, direction and width with the checked heights.

## Replay

Use the same outline audit files, registered surveys and earlier surface mosaic as the [paired checks](roof-paired.md). The work directory must exist. The optional point comparison accepts original classified files named by tile, with a .laz extension. The Python steps use NumPy, Shapely 2, Rasterio and the existing survey image reader. Laspy and lazrs are needed for the point comparison.

```sh
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --extended | gzip -1 > "$WORK/plans.gz"
python3 scripts/auckland/roof-extended.py "$WORK/readings.gz" "$WORK" --jobs 3 --plans "$WORK/plans.gz" --survey "$SURVEY" --old "$PRIOR"
node scripts/auckland/roof-facets-pack.mjs "$WORK/candidates.jsonl" "$WORK/check.gz" "$WORK/trial.mjs" "$WORK/pack.json" --extended
node scripts/auckland/roof-facets-report.mjs "$WORK/extra.gz" "$WORK/report.json" --extended "$WORK/trial.mjs"
node scripts/auckland/roof-paired-review.mjs "$WORK/trial.mjs" "$WORK/report.json" "$WORK/accepted.mjs" --extended
cmp "$WORK/accepted.mjs" src/auckland/architecture-extended-data.js
node test/roof-facets.mjs --extended --all
node test/balcony-ground.mjs --all
python3 scripts/auckland/roof-paired.py "$WORK/plans.gz" "$SURVEY" "$PRIOR" "$WORK" --clouds "$CLOUDS" --extended
node scripts/auckland/roof-facets-report.mjs "$WORK/dense.gz" "$WORK/direct.json" --extended "$WORK/accepted.mjs"
```

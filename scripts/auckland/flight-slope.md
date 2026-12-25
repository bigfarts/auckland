# Projecting a roof into the Auckland orthomosaic

A vertical structure can appear to lean in the aerial imagery. Looking up a roof texture at the surveyed wall location can then capture a driveway or trees. The worker leaves walls, walk surfaces, shade geometry and survey coordinates in place. Only the texture lookup changes.

## Lookup

`flightSlope(x,z)` in [flight-slope.js](../../src/auckland/flight-slope.js) takes a roof plan centre in regional metres. A result [dx,dz,confidence] gives a displacement towards the east and south in the image, per metre above local ground. Multiply before converting to tile coordinates. With NZTM northings, a positive south displacement decreases northing. Use one estimate across the roof.

```js
const shift=flightSlope(cx,cz)
const h=roofY-localGroundY
const photoX=shift?x+shift[0]*h:x
const photoZ=shift?z+shift[1]*h:z
```

A null result leaves the original projection in place unless there is a [surveyed local prior](survey-additions.md#measured-aerial-registration) for this exact roof and source image directory. The worker checks it only in the absence of a regional result. The ordinary image refinement still applies.

Confidence is a dimensionless quality index between 0 and 1 based on separation of peaks, spatial support and agreement of independent fits. It is not a probability or an extra displacement multiplier. `flightSupport(x,z)` reports the largest number of contributing roof plans in one supporting neighbourhood, or zero. Neighbourhoods can share plans. The fit uses height breaks from 2.18 m up to 17 m. It does not justify arbitrary extrapolation on a tower, nor establish the true position of a wall.

## Estimation

1. Read the 1 m DSM minus the DTM and the corresponding 60 cm urban photo page. The image has a one-pixel collar. Use the [roof discontinuity estimator](offset_lean.py) from the [plan shift survey](offset-survey.md). Require a steady interior, a lower exterior and a transition resolving the local edge normal. Associate each sample with the plan just inside it. Ignore unassigned transitions and exclude missing imagery.
2. Search east/south slopes from −0.48 to 0.48 in 0.06 increments. At each trial, measure photo contrast in the direction perpendicular to the eave. Bound the influence of very strong edges and interpolate a smoothed gradient tensor at subpixel locations. Keep a separate response for every roof. The fitted peak receives a quadratic sub-grid correction.
3. Withhold one fifth of plan IDs and split the remaining plans into two groups by a deterministic ID hash. Fit on a 60 m lattice. Combine roofs within 88 m with a Gaussian weight of 39 m standard deviation. Limit each roof to the weight of 75 edge samples. Reject weak or ambiguous peaks, poorly distributed support, disagreements between the two training subsets and differences from the inner 47 m fit.
4. Compare nearby cells. Drop unsupported estimates and reject likely flight seams. The [data](../../src/auckland/flight-slope-data.js) stores five bytes per admitted node. Nine bits identify a cell within a 1,200 m sheet, seven bits store plan count, two signed bytes store the slopes in 1/240 units and a byte records quality. At query time interpolate compatible neighbours by distance and quality. Decline when coverage is thin, competing estimates conflict or the projected shift is negligible.

## Checks

The Auckland run fitted 107,654 candidate nodes on 1,103 sheets. The lookup contains 53,106 measurements across 810 sheets in 366,533 bytes of JavaScript. Three of those nodes have almost zero displacement and are ignored as standalone estimates.

The test excludes all twelve pilot sheets. It uses reserved plans with at least 19 height breaks, sufficient variation in edge orientation, and at least one neighbourhood fitting on their sheet. No reserved profile contributes to a fitted vector or its quality. Of 63,316 test plans, 29,201 received a projection. Their mean normal edge response increased from 0.802 to 0.879, improving on 22,476 plans. Reversing the slope decreased the mean to 0.688.

The distance check compares the projection with the strongest displacement measured independently for the individual reserved plan. It multiplies slope disagreement by mean eave height. Use only distinct two-dimensional peaks, with maximum component below 0.445, response above 0.28 and a margin over 4.1% against slopes at least 0.15 away from the best grid cell.

| Photo sampling | Projected plans with distinct peaks | Median at zero | Median projected | Median reversed | Improved | Worse by more than 0.4 m |
|---|---:|---:|---:|---:|---:|---:|
| 60 cm | 11,999 | 0.966 m | 0.474 m | 1.680 m | 9,413 | 1,009 |
| 60 cm, quality at least 0.67 | 6,943 | 0.994 m | 0.448 m | 1.750 m | 5,616 | 498 |
| 15 cm | 1,163 | 0.802 m | 0.336 m | 1.477 m | 976 | 53 |
| 15 cm, quality at least 0.67 | 652 | 0.850 m | 0.312 m | 1.604 m | 572 | 19 |

For the 15 cm check, select the 48 non-pilot sheets with the most projected controls covered by locally available overview blocks. Repeat the search using colour gradients on the 15 cm pixels, excluding any eave samples whose search would leave the available image. Of 1,640 qualifying reserved plans, 1,360 gained edge response. Mean response rose from 0.539 to 0.655. This subset depends on the available block cache.

The comparison uses the apparent optimum in imagery, not an independent ground survey. Roof overhangs, changes between flights, glare, vegetation, edge aliasing and seam position all affect the observed peaks. A common local estimate can be wrong on a particular house. The 15 cm comparison uses a different sampling of the same acquisition.

## Reproduction

Use a clean work directory, the paired terrain and surface cache from [street surveys](street-surveys.md), Node.js, a C++17 compiler, NumPy, OpenCV, Rasterio, Shapely and Pillow. The Python tools read local files only. The grid stage reuses existing per-sheet results, so use a fresh work directory when inputs or fitting settings change.

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python scripts/auckland/flight-grid.py "$CACHE" "$WORK"
python scripts/auckland/flight-pack.py "$WORK"
python test/flight-slope.py "$WORK"
node test/flight-slope.mjs
python scripts/auckland/flight-check.py "$WORK"
python scripts/auckland/flight-check.py "$WORK" --cache "$CACHE" --blocks "$BLOCKS"
```

The last command is optional and adds checks using locally available [15 cm overview blocks](berm-paths.md). Further block folders may follow the first. The sample changes with local coverage. The synthetic test checks the sign and magnitude of a known displacement and reverses every reserved roof profile to ensure the fitted grid does not change. The JavaScript test replays every packed node, checks page gaps and rejects interpolation across large jumps.

## Sources

[Auckland urban aerials 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 2024 LiDAR DSM and DEM © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) via LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped building records © OpenStreetMap contributors. Combined derived measurements are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [project credits](../../public/credits.txt).

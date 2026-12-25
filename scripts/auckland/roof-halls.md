# Roof sections on larger buildings

The 2024 survey supports 67 corrections on 46 sheets. They cover 80,787 m² of plan area. There are 52 workshops or industrial buildings, ten commercial buildings and five school or campus buildings. The prior archive showed 37 flat roofs, ten simple hips and 20 single gables.

A 17,221 m² shed near Savill Link (4110530) had a flat top at 13 m. The surface rises from 11.53 m to an off-centre 13.78 m crest and falls to 10.20 m. At Hastie Avenue (4162826) a single gable covered several opposing slopes. At Tangaroa College (4104192) two sloping sections rise separately on either side of a narrow lower roof.

## How the sections are selected

* The [export](roof-halls-rows.mjs) starts with positive LINZ records from the [outline audit](outline-audit.md) with close footprint agreement and strong interior height support. It excludes prior roof registrations, measured façades, special buildings, courtyards, known shifts and conflicting uses. The archive and original audit predate the split into training and reporting cells. The survey pass considered 5,900 records with plan areas between 115 and 45,000 m².
* The [fitter](roof-halls.py) uses 1 m DSM and DEM grids on the NZTM2000 lattice with NZVD2016 heights. The groups are `(column + 3 × row) mod 5`. Groups 0–2 fit each proposed surface. Group 3 tests it before registration. Group 4 stays out of the fitting and selection code. Ground, plate and interior checks reject displaced or unsupported outlines. At least 99.6% of eligible interior cells 72 cm inside the outline need height support. Any low cells must be confined to the first 50 cm of that band. At least 54% of the exterior collar from 0.87 to 2 m must be over 1.12 m below the old plate.
* Test the two main axes of each building. Partition median heights in 90 cm strips by dynamic programming. Fit robust slopes to the original training cells within each panel. Intersect neighbouring slopes where they meet. Allow a vertical step only when measurements on both sides support a height change. Check all panel ends and prohibit a step through a recorded light or rooftop unit. Keep joint coordinates, distances and elevations to centimetre precision for the renderer. These increments represent storage resolution.
* The predicted surface must reduce mean absolute error by at least 11.3 cm and 40.4% in each group of fitting and verification cells. Require improvement after removing the median bias and with a vertical discrepancy of either sign of 11 cm. Of 1,993 larger-error buildings reaching the section solver, 263 passed the height tests. The [aerial check](roof_wing_edges.py) at 60 cm resolution retained 228. At least 48% of paired stations must show an optical edge. The roof interior must have little vegetation and usable exposure.
* [Registration](roof-halls-pack.mjs) requires a unique match across every packed vertex of the old silhouette, clear of all existing claims. Reject changes to displayed floor count, inadequate ground clearance, adjacent buildings touching the sampled wall, measured shop walks and active fittings that would disappear. Compare the emitted door and shutter positions, heads, thresholds and collision boxes. On shops retain the same plate and compare the lower façade vertices, materials, colours, normals, UVs, labels and obstacles at all three walking levels. In both the walk and the skyline the reserved verification cells must improve by over 6.6 cm and 30.1% on the actual triangles.

The [67 retained records](../../src/auckland/architecture-bay-data.js) contain 147 panels with 15 abrupt joins across ten buildings. The atlas gains ten stepped roofs and 57 fitted roofs. The nominal peak to the nearest decimetre changes on 62 buildings. All 41 active roof fittings on these buildings remain visible. The fitting keeps the existing outline, ownership and grade. A lower service wing can reduce its own eave height while other walls keep their original room for doors.

The data file is 14,317 bytes, about 6.9 kB gzipped. Each registered span contains the prior skyline row and independent position and roof checksums. The profile holds an azimuth in 10⁻⁵ radians, an initial cross-section distance and triples of start height, end height and end distance. The distances are relative to the plan bounding-box centre. Heights are relative to the archived datum. Both are stored in centimetres. The renderer clips strips against the complete perimeter and closes each step with a vertical return. On these buildings, the detailed meshes use 377,582 vertices compared with 370,428 before. Their packed replacements use 6,492 vertices compared with 4,554. No new imagery or point clouds are loaded during the walk.

## Withheld measurements

The [mesh test](../../test/architecture-bay-roof.mjs) confirms complete roof area, individual joints, stale-input rejection and retirement of the exact old packed span. It finds the quantised replacement in the actual decoded skyline. It compares vertical rays at every held-out position with the complete prior and current triangles, including ridge caps and fittings. The selection was frozen before this report.

Mean absolute vertical errors in centimetres follow.

| Sample | Buildings | Positions | Walk 0 before | Walk 0 after | Walk 1 before | Walk 1 after | Walk 2 before | Walk 2 after | Skyline before | Skyline after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved 1 m cells | 67 | 14,888 | 53.84 | 5.67 | 53.84 | 5.67 | 53.83 | 5.61 | 53.75 | 5.72 |
| Single building returns | 1 | 2,196 | 59.58 | 3.49 | 59.58 | 3.49 | 59.61 | 3.36 | 59.48 | 3.39 |

No rays missed a surface and all 67 buildings improved at every detail level. The median building error in walk level 0 fell from 30.64 to 3.98 cm. Neighbouring raster samples can share laser pulses. The single-return check uses withheld positions from the same flight at Hastie Avenue, the only accepted building wholly within the available point tiles. It cannot establish dense-return accuracy across the region. These observations support the 2024 roof shape. They do not establish current conditions, exact wall construction, entrance design, colour or the room layout. Shapes that vary substantially in both directions often fail the strip model.

## Reproduction

Use Node, Python 3.11, NumPy, SciPy, Rasterio, Shapely 2, Pillow and laspy with lazrs. Run from the project root. Use a scratch directory `WORK` and a folder `SURVEYS` holding the 198 [survey pairs](street-surveys.json) under `dsm` and `dem` from [street-surveys.py](street-surveys.py). The optional `BB32_0108.laz` point file comes from [Auckland Part 1](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_0108.laz). The source snapshot for this run is 24cf655f with the supplied section changes. Subsequent registration or survey updates may alter eligibility.

```sh
mkdir -p "$WORK"
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1 GDAL_NUM_THREADS=1
python3 -B test/architecture-bay-roof.py
node scripts/auckland/roof-halls-rows.mjs | gzip -1 > "$WORK/plans.gz"
python3 -B scripts/auckland/roof-halls.py "$WORK/plans.gz" "$SURVEYS" "$WORK/section.jsonl"
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/section.jsonl" "$WORK/guard.gz"
node scripts/auckland/roof-halls-pack.mjs "$WORK/section.jsonl" "$WORK/guard.gz" "$WORK/bays.js" "$WORK/selection.json"
cmp "$WORK/bays.js" src/auckland/architecture-bay-data.js
node test/architecture-bay-roof.mjs
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/selection.json" "$WORK/held.gz" --report
node test/architecture-bay-roof.mjs "$WORK/held.gz" "$WORK/report.json"
```

To repeat the direct laser check, use the optional point file.

```sh
python3 -B scripts/auckland/roof-connected-returns.py "$WORK/plans.gz" "$WORK/selection.json" "$WORK/laser.gz" "$WORK/BB32_0108.laz"
node test/architecture-bay-roof.mjs "$WORK/held.gz" "$WORK/report.json" "$WORK/laser.gz"
```

## Credits

The [2024 Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) surface survey was captured by Woolpert and supplied by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand, via LINZ and OpenTopography. Elevations © RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ. [Urban aerial photography 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ. These sources use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Building classes and context © OpenStreetMap contributors. The derived records are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).

# Measured sections on previously pitched halls

The earlier ridge representation can describe several intersecting hips and gables. Every wing still sits above the same low plate. On some large buildings a side bay sits below that plate or meets another roof at a vertical step. The prior [hall survey](roof-halls.md) excluded all records with existing pitches.

These [replacement sections](../../src/auckland/architecture-refit-data.js) cover 51 buildings on 44 sheets, with approximately 63,103 m² of plan area. The archive classes are 44 workshops and industrial buildings, four commercial sites and three school or campus buildings. There are 160 roof planes in section and 49 vertical joins on 39 plans. On Sir William Avenue, 4067240 now has a low projecting bay that rises to 3.64 m above datum and meets a 6.45 m eave. The roof of 4126286 on MacLeans Road has four slopes and three returns.

## Selection

The [exporter](roof-halls-rows.mjs) accepts only positive outline IDs with good volume support, close footprint agreement and existing quarter-degree pitches. Existing overrides, measured frontages, courtyards, special uses and claimed skyline ranges retain priority. Each correction keeps the old row intact. The renderer checks the live outline, old pitch and fitting stamp and the decoder checks the original packed vertex range. An edited pitch, added storey or replaced outline disables the profile.

The [survey fitter](roof-halls.py) reconstructs the original envelope from its own axis, clipping planes, ridge ends and nominal plate. It evaluates opposing slopes and vertical returns under the [hall criteria](roof-halls.md#how-the-sections-are-selected). The 1 m DSM and DEM are in NZTM2000 with NZVD2016 elevations. The partition is `(column + 3 × row) mod 5`. Three groups fit, a fourth checks the result and the last group stays out of the new profile selection. The original archive, outline audit and source grid interpolation predate this split.

Of 10,780 plans, 3,203 reached the section solver. Of 148 that passed its geometric checks, 127 passed the 60 cm aerial perimeter and exposure check. The [mesh comparison](roof-halls-pack.mjs) rejected 76 more over clearance, neighbours, corners, retail or access changes and unmatched skyline ranges. Each retained surface reduced mean absolute error by over 6.6 cm and 30.1% on verification cells in both the walk and packed skyline.

The [renderer](../../src/auckland/architecture-folds.js) splits shared bay edges at original plan vertices before rounding the distant mesh to 1/32 m. The old unsplit edges left narrow slits at concave corners, confirmed by two missed rays in a preliminary 49-building point check. After this tessellation repair two additional buildings passed the original verification criteria. No measured dimensions or selection thresholds changed. Tests exercise edge splits on all existing bay, shallow and refitted profiles.

## Measurements

Mean absolute vertical distances are in centimetres. The [mesh test](../../test/architecture-bay-roof.mjs) uses complete roof triangles including the fitted equipment. It decodes the skyline, finds each active replacement and checks that the retired range has no active triangle.

| Source | Buildings | Rays | Walk 0 before | After | Walk 1 before | After | Walk 2 before | After | Skyline before | After |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved 1 m cells | 51 | 11,581 | 30.54 | 7.29 | 30.54 | 7.29 | 30.54 | 7.25 | 30.55 | 7.30 |
| Single building returns | 4 | 16,535 | 36.10 | 15.20 | 36.10 | 15.20 | 36.13 | 15.09 | 36.08 | 15.14 |

Every plan improved at each level. No ray missed the final mesh. Median building error at walk level 0 on the reserved cells fell from 26.04 to 6.29 cm. The class 6 single returns come from the same flight as the DSM. They sample different positions, with the same reserved-cell rule. Their coverage is limited to four locally available tiles, and two helped diagnose triangulation. These comparisons measure agreement with the 2024 surface.

A separate [optical audit](roof-halls-photo.py) tests contrast across interior steps against two parallel lines 3 m away. Each uses the same 60 cm aerial pixels, distance between samples and search tolerance. The earlier aerial gate checked exposure, foliage and the outer boundary. Interior contrast did not select the geometry. Of 49 vertical joins, 43 on 35 roofs had space for at least 12 matched stations. Over 2,161 usable stations, the median line score at joins was 38 channel levels compared with 3.83 on controls. At 37 of the 43 joins the signal exceeded both controls. Six had weaker or ambiguous evidence and six lacked room for the check. Contrast can come from paint or shadows. It supports a visible boundary but cannot establish its height.

All 27 active rooftop fittings remained visible. At the closest level 336 door, shutter and trim observations on 47 buildings and 151 collision records were unchanged. All three walk levels retained the checked access geometry. Floor count checks and optical agreement do not independently identify doors, fixtures or current building use. On the 51 buildings the detailed vertex count changed from 278,542 to 270,011 and packed vertices from 6,358 to 6,786. The generated file is 14,552 bytes, about 7 kB compressed. The viewer does not request raw point or photo files for these sections.

## Reproduction

Use the [hall dependencies, attribution and survey pairs](roof-halls.md#reproduction), this source revision and the accompanying atlas. Later buildings or prior registrations can change eligibility. Set `WORK` to a scratch directory and `SURVEYS` to the survey pairs root.

```sh
mkdir -p "$WORK"
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1 GDAL_NUM_THREADS=1
python3 -B test/architecture-bay-roof.py
node scripts/auckland/roof-halls-rows.mjs --refit | gzip -1 > "$WORK/plans.gz"
python3 -B scripts/auckland/roof-halls.py "$WORK/plans.gz" "$SURVEYS" "$WORK/fits.jsonl"
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/fits.jsonl" "$WORK/guard.gz"
node scripts/auckland/roof-halls-pack.mjs --refit "$WORK/fits.jsonl" "$WORK/guard.gz" "$WORK/bays.js" "$WORK/selection.json"
cmp "$WORK/bays.js" src/auckland/architecture-refit-data.js
python3 -B scripts/auckland/roof-halls-photo.py "$WORK/plans.gz" "$WORK/fits.jsonl" "$WORK/selection.json" "$WORK/contrast.json"
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/selection.json" "$WORK/held.gz" --report
node test/architecture-bay-roof.mjs --refit "$WORK/held.gz" "$WORK/report.json"
node test/architecture-bay-roof.mjs
node test/architecture-bay-roof.mjs --falls
```

For the optional point check, provide [BA31 2142](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2142.laz), [BA32 2705](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2705.laz), [BA32 4301](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4301.laz) and [BB32 1530](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1530.laz) in `LAS`.

```sh
python3 -B scripts/auckland/roof-connected-returns.py "$WORK/plans.gz" "$WORK/selection.json" "$WORK/points.gz" "$LAS/CL2_BA31_2024_1000_2142.laz" "$LAS/CL2_BA32_2024_1000_2705.laz" "$LAS/CL2_BA32_2024_1000_4301.laz" "$LAS/CL2_BB32_2024_1000_1530.laz"
node test/architecture-bay-roof.mjs --refit "$WORK/held.gz" "$WORK/report.json" "$WORK/points.gz"
```

[Survey credits](roof-halls.md#credits) apply. Auckland 2024 LiDAR © RSHL and Auckland Council, 2024–25 urban aerial photography © Auckland Council and NZ Building Outlines © LINZ, supplied under CC BY 4.0. Context © OpenStreetMap contributors. Derived records are offered under ODbL 1.0.

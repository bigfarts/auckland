# Lean of isolated mature crowns

The initial crown extractor measures the difference of the two opposing
radii on each cardinal scan line. An asymmetric canopy can put a branch
tip on one line and a gap on the next. Use the upper footprint across the
whole tree as a second estimate. Keep the registered base of the trunk,
the two horizontal axes, height, growth habit, colour and seasonal response.
The lean moves the upper branches and the walking obstacle follows the
stem at chest height. The largest movement of that obstacle is 18.5 cm.

## Selection and fit

Use segmented crowns from [ALTO release 6.5](https://doi.org/10.5281/zenodo.25375627),
Better Places Lab, University of Auckland, [CC BY 4.0](https://alto.org.nz/terms.html).
Select active, high-confidence broadleaf crowns 11.5–25.5 m tall with
60–425 m² of area. Check elongation, missing cells, vegetation index and
the mix of vegetation and building returns. Exclude nearby peaks that
could distort the shape, including unclassified rivals. Require a
matching anonymous viewer peak within 1.57 m horizontally and 1.04 m
in height. The two estimated areas must also agree to within the limits
in [the pairing script](vegetation-lean.py).

The registered peak is only an estimate of the trunk location. Preserve
any moved bases, tagged species, groves, special plantings, roadside
trees and previously fitted forms. Require matching position, height,
both radii, both original lean components and growth family in the AKV2
horizon records. Compare a 33 by 33 m window of 2024 Auckland LiDAR
surface minus ground heights with the projected foliage of each walking
model. Use the envelope above 44% of tree height, excluding observations
beyond 1.52 radii. Sample triangle centres and edge midpoints as well as
vertices on the sparsest model.

Three fifths of the metre cells propose a correction using the difference
in footprint centroids. Test a small neighbourhood of quarter-metre
offsets with a maximum walking change of 2 m and a lean limit of
12.45% of height. Require better footprint and height agreement on
the near and middle models. Allow a small tolerance on the distant
model. A separate fifth of the cells screens for regressions. Use the
final fifth only for reporting. Verify street, path, wall and roof
clearances in all three block sizes. Retain the existing geometry if
any check fails.

An upper crown can favour the opposite side of the trunk even after
limiting its lean. A proposed change can then exceed 2 m. If the
original neighbourhood produced no passing score, try 0.75, 1.25,
1.625 and 1.875 m along those oversized displacements. Quantize again
on the same grid. Discard duplicates and changes over 2 m relative to
either the walking stem or the original AKV2 offset. Those offsets
sometimes differ because the walking model already fits local
clearance. Apply the same tests to each alternative. Skip addresses
already measured in [the roof survey](garage-roofs.md).

## Results

Of 2,280 paired windows, 1,042 reached the fit. Twelve had shortened
alternatives but no original candidate in range. Four of those passed.
Another three passed after the original candidates failed. All 229
previously selected records were preserved. This brings the total to
236 isolated crowns on 168 sheets. Of those, 149 were within 48 m of
a named street, covering 143 different names.

On the reserved cells, the overlap is intersection over union. Height
error is the mean absolute difference on occupied cells common to both
footprints.

| Walking mesh | Original overlap | Fitted overlap | Original height error | Fitted height error |
|---|---:|---:|---:|---:|
| Near | 0.642 | 0.693 | 1.64 m | 1.48 m |
| Middle | 0.641 | 0.693 | 1.68 m | 1.54 m |
| Distant | 0.628 | 0.675 | 1.79 m | 1.63 m |

All seven additional crowns improved reserved overlap on each mesh.
Their pooled near overlap rose from 0.601 to 0.662 and height error
fell from 1.71 to 1.41 m. The greatest change to a walking obstacle
in this group was 15.5 cm.

Two checks used observations outside the fitting loop. Where the 60 cm
orthophoto was available, the cells added to the near footprint were
greener on average than those removed in 140 of 230 comparisons,
including six of the seven additions. This is a weak check because
lawns, shadow and overhanging branches can all affect the colour.
With classified high-vegetation first echoes from 14 available LAZ
tiles, pooled overlap rose from 0.526 to 0.558 and height error fell
from 1.65 m to 1.50 m. Overlap improved for 14 of 15 trees. On
BB32_1843 it fell from 0.385 to 0.374. Only one addition had this
control, on BB32_0632, where overlap rose from 0.394 to 0.412.
ALTO, the elevation grids and the raw points share a LiDAR survey.
These comparisons measure agreement with that survey. They cannot
establish the actual inclination of the trunk or changes since capture.

## Replay

Set `ALTO` to the directory containing the crowns CSV, `SURVEY` to the
directory containing the 2024 one-metre `dem` and `dsm` grids, and
`WORK` to a scratch directory. The optional controls require laspy with
lazrs. Pass one or more directories of point clouds for this step.

```sh
python3 scripts/auckland/vegetation-lean.py "$ALTO/akl_2026-11-06_crowns.csv.gz" "$SURVEY" "$WORK/windows.f32"
node scripts/auckland/vegetation-lean-fit.mjs "$WORK/windows.f32" > "$WORK/fit.jsonl"
node scripts/auckland/vegetation-lean-pack.mjs "$WORK/fit.jsonl" > "$WORK/lean.js"
diff -u src/auckland/vegetation-lean-data.js "$WORK/lean.js"
node test/vegetation-lean.mjs --all --controls "$WORK/check.f32"
python3 scripts/auckland/vegetation-lean-check.py "$WORK/check.f32" "$LAZ"
```

Control tiles were BA31_2122, BA31_2131, BA31_2832, BA31_3049,
BA31_3119, BA32_4308, BB32_0108, BB32_0415, BB32_0615, BB32_0627,
BB32_0632, BB32_1731, BB32_1843 and BB32_2036.

The 12-byte records refer to the original 2 cm AKV2 stem address,
the six source bytes from height through growth family and two new
lean components in twelfths of a metre. Apply the change before
clearance fitting in the walking worker and to the matching AKV2
record when reading the horizon. The original binary and seasonal
area table remain valid.

Auckland Parts 1 and 2 LiDAR, DSM and DEM (2024) © Regional Software
Holdings Limited, produced by Woolpert and supplied by LINZ.
Auckland urban aerial imagery 2024–2025 © Auckland Council, produced
by Aerial Surveys and supplied by LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Mapped infrastructure © OpenStreetMap contributors.
Combined data under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
See [credits](../../public/credits.txt).

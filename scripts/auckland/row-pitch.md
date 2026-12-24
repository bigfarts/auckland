# Parallel roofs on one outline

[Measured sections](row-pitch.json) cover 37 ridges on 10 original plans. Each
record is a roof measurement. It has no bearing on the number of homes,
doorways, property boundaries or floor levels. Retain the archive wall
perimeter, foundation, courtyards, access and terrain. A change to the
original plan or roof invalidates the fit.

## Evidence and method

* The inputs are Toitū Te Whenua LINZ NZ Building Outlines, the archive's
  building classes and land use, the Auckland 2024 Part 1 and Part 2 1 m
  DSM and DEM, and the archived downsampled `detail` and `ortho` images.
  See [credits and licences](../../public/credits.txt) for Woolpert's laser
  survey, Auckland Council 2024–25 urban imagery, NIWA 2024 rural imagery
  and OpenStreetMap contributors. No image or elevation grid is needed to
  load a measured section in the viewer.
* [Export](row-pitch-rows.mjs) the original single-rise or flat roof
  planes after archive corrections. Reserve the reviewed and stepped
  buildings, terrace and attached plans, solar and other fitted surfaces,
  and the separate work on sheet `-7_-7`. Skip outlines with a reported
  mismatch or little height support. Check the archive ring, identity,
  class, eave and crest with the original outline export.
* [Fit](row-pitch.py) using valid 1 m cell centres at least 69 cm inside
  the outline. Reserve one in five 2 m squares before selecting direction,
  number of bays, shape and levels. Search both principal directions.
  Compare a symmetric section with a skewed sawtooth and an eight-chord
  barrel. A distinctly better barrel causes the detector to abstain.
  Round to viewer precision before measuring residuals.
* The accepted fit has lower mean, median and 85th percentile absolute
  height errors than the original surface. Its mean error must also be at
  least 40% below the best re-levelled centred gable, transverse gable or
  hip. Check both flanks of every bay, relief in each longitudinal third,
  the dips on both sides of every inner valley, and a light response in
  the aerial image at the fixed measured spacing. Deeply notched outlines,
  incomplete repeats and weak returns often fail these checks.
* The original survey pass found 61,802 eligible envelopes on sheets with
  elevation inputs. Of 24,245 nearly rectangular plans, 7,384 warranted
  further testing after coverage, occupancy and original error checks.
  Only 85 gave promising periodic signals. Ten passed. The 2024 survey
  also informed the original models. The withheld cells test fit consistency
  on these ten roofs. They cannot establish independent accuracy across all
  of Auckland.

## Review

Training and withheld samples were compared to the original and revised
roof triangles. Mean absolute errors below are in metres on the withheld
2 m squares. Roof use and material remain inferences.

| Sheet | Building | Evidence | Bays | Cells | Old | Revised |
|---|---:|---|---:|---:|---:|---:|
| -10_2 | 3749375 | Three ramps with short abrupt returns. Two dark interior bands in the photo. | 3 | 97 | 0.690 | 0.027 |
| -11_0 | 3736486 | Low twin pitches above a recessed industrial frontage | 2 | 175 | 0.237 | 0.045 |
| -6_2 | 3743121 | Five regular 15 m spans, aligned light strips | 5 | 424 | 0.416 | 0.030 |
| -6_2 | 3743123 | Four adjacent white roof spans at the same scale | 4 | 393 | 0.404 | 0.015 |
| 10_10 | 4103566 | Long warehouse with a deep central valley | 2 | 1515 | 0.427 | 0.103 |
| 19_5 | 4105231 | Red residential roof, two small parallel gables | 2 | 18 | 0.280 | 0.070 |
| -3_36 | 5216427 | Red residential roof, two high strips either side of the central trough | 2 | 35 | 0.326 | 0.083 |
| -19_-15 | 2681941 | Farm glasshouse, repeated fine framing across light and dark roof panels | 7 | 451 | 0.451 | 0.161 |
| -13_-8 | 2696626 | Farm glasshouse, translucent grey-green strips between similar nursery structures | 4 | 178 | 0.369 | 0.178 |
| 23_14 | 5063223 | Farm glasshouse, alternating translucent panels alongside another growing range | 6 | 387 | 0.544 | 0.137 |

Only the three one-storey industrial-class farm ranges use the existing
greenhouse model. All three have low eaves, spans of 5–7.2 m and at least
four adjacent runs with strong repeated tones. Their transparency and
framing are estimates. On the sawtooth, the steep face spans 12.5% of
each bay. The geometry is measured, the clerestory finish is inferred.

## Reproduce

Use Node, NumPy, SciPy, Shapely 2 and Rasterio with WebP support.
Set `OUTLINES` to a completed [outline audit](outline-audit.md) directory
containing `pages.jsonl`, `bad.json` and `empty.json` for the same archive.
Set `SURVEY` to the [street survey](street-surveys.md) directory.
The review used the 198-sheet manifest with partial coverage. Keep the
generated dense samples outside version control. For registration use the
original scene at `7120cae7` as BASE. All ten historical roof spans must
match their position bytes, material and unchanged pitch stamp. A different
archive requires a new registration.

```sh
work=screens/parallel-roofs
mkdir -p "$work"
node scripts/auckland/row-pitch-rows.mjs "$OUTLINES" > "$work/rows.jsonl"
python3 scripts/auckland/row-pitch.py "$work/rows.jsonl" "$SURVEY" "$work/result.json" --controls "$work/cells.jsonl"
cmp "$work/result.json" scripts/auckland/row-pitch.json
node scripts/auckland/register-row-pitch.mjs "$BASE" "$work/ranges" "$work/rows.js"
cmp "$work/rows.js" src/auckland/architecture-row-pitch-data.js
python3 test/architecture-row-pitch.py
node test/architecture-row-pitch.mjs "$work/cells.jsonl"
```

[The synthetic test](../../test/architecture-row-pitch.py) isolates
survey geometry from aerial screening. It rejects 64 negative and missing
data cases. It recovers all 16 symmetric runs and 12 of 16 sawtooth runs.
A short steep face may leave too few full cells after perimeter erosion.
Perturbing withheld heights by 14 m leaves every decision unchanged.

[The mesh test](../../test/architecture-row-pitch.mjs) can run without
the optional cells file to check the archive revision, wall cuts, footprint
area and ridge count. It verifies active triangles at three local levels and both skyline encodings. With the file it checks 18,340 cell centres against
both sets of emitted triangles. The 3,673 withheld cells have pooled mean
absolute errors of 0.432 m before and 0.094 m after, with median errors of
0.351 m and 0.038 m. Large industrial roofs contribute most of the samples.

The record format is `[id,pitchStamp,wall,peak,[angle,period,shift,short,kind]]`.
Wall and peak are absolute NZVD2016 centimetres. The cross-axis angle
is in 0.00001 radians, period and shift in millimetres about the world
bounding-box centre, and the short face in thousandths of a cycle. Use
[rowPitch](../../src/auckland/architecture-row-pitch.js) for all height
and axis calculations. Kind 0 is opaque, 1 a greenhouse and 3 a clerestory.

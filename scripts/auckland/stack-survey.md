# Where a guessed chimney conflicts with a continuous roof

The walking model sometimes adds a brick shaft, pots and a TV aerial by
house style and random seed. The shaft is 84 by 65 cm, with a 96 by 75 cm
cap at least a metre above the roof. This review checks the location
where the model would put it. A clear result applies only at that point
on that version of the building.

On 1,238 urban sheets with the detailed aerial layer, 94,550 of 516,022
house-type plans carry rooftop fixture records and 876 have linked solar
arrays. The sample excludes a reference sheet, negative IDs, outline
exceptions, terraces with dedicated geometry, campus land, named plans,
solar arrays, upper setbacks, wing and tier fits, measured façades and
several other survey passes. This leaves 46,053 proposed masonry stacks,
28,232 with aerials, and 72,293 recorded fixture positions for comparison.
The [existing detector](architecture-plant.py) estimates a local summit.
A recorded summit can be a flue, vent, antenna or masonry chimney.

## Tests on each roof

1. Require 2.07 m of clearance from the outline. A 1 m DSM cell centre
   must land inside a 77 by 58 cm inset of the rotated shaft. A roof
   without that alignment receives no exclusion.
2. Estimate the local plane from at least five surface cells 1.09 to
   2.07 m away. The slope must be below 0.70, the fitted central
   elevation within 35 cm of the model roof, the absolute residuals
   below 27 cm in that ring and below 19 cm inside it. No central
   fitting sample may exceed the model support elevation by 46 cm.
3. Check the viewer's 60 cm Auckland Council aerial layer within 1.58 m.
   Reject very dark or bright patches, likely foliage and a luminance
   span of 22 or more on the 8-bit scale. In the central 81 cm, each
   channel must lie within 14 of the corresponding outer mean.
4. Reserve every fifth cell outside 80 cm on each grid before fitting.
   Require a reserved observation on each grid and veto any absolute
   plane residual of 36 cm or colour departure of 24 or more. These
   checks are part of selection.

Of 16,088 proposed positions with suitable clearance, sample alignment
and grid coverage, 2,776 pass the first three tests. The reserved cells
have a median maximum absolute height residual of 6.5 cm and a median
maximum channel departure of 5.4. 2,500 positions on 580 sheets pass
all four tests, including 1,521 with modelled aerials. None of the
29,551 similarly eligible recorded fixture positions pass the first
three tests. Those records originally came from the same DSM, so the
comparison checks consistency with existing work.

## Check against classified returns

The optional point-cloud comparison uses 20 locally available tiles from
the same 2024 flights. It does not contribute to selection. A second
plane fit uses classified building points from 1.06 to 2.07 m away.
It requires 17 returns and retains at least 12 within 22 cm after the
first fit. The central measurement includes all non-ground, non-noise
classes within a 96 by 75 cm rectangle.

* 50 accepted caps had at least three returns, 590 points in
  total. Their maximum excesses over the local plane had a median of
  5.45 cm and a 95th percentile of 21 cm. The largest was 29.1 cm.
* 1,048 of 1,224 recorded fixture controls exceeded 56 cm under
  that same test. 92 of 698 other inferred stacks also
  had a peak exceeding that threshold.

A 1 m surface model can interpolate across a small structure. The
photography can miss low-contrast features and taller objects can lean
in the image. The test cannot rule out thin pipes, a TV aerial itself,
a stack elsewhere on the same roof or later alterations. The viewer
omits the guessed supports and their accessories together. All surveyed
fixtures remain in place. There is no change to the distant atlas, which
already omits guessed stacks.

A before/after mesh replay of all 2,500 plans removes 570,060 near,
283,692 middle-distance and 30,000 far street triangles across the city.
The replay checks the number and positions of the original shafts,
checks the attached TV aerials where visible and compares collision
shapes and labels at each distance.

The per-sheet registry stores little-endian pairs of unsigned 32-bit
building IDs and signatures, encoded in base64. Each signature checks
the site, roof, wall, fixture records and centre of the proposed shaft
to the centimetre. Changing a signature disables that exclusion.

## Reproduce

Run from the repository root with Node and the project dependencies.
Use Python with NumPy, Rasterio, Pillow, Shapely 2 and OpenCV. Set
`SURVEY` to the [street rasters](street-surveys.md) and `OUTLINES` to
the directory containing `bad.json` and `empty.json` from the
[outline audit](outline-audit.md). Keep intermediate files outside the
published site. See the [source credits](../../public/credits.txt).

```sh
work=screens/chimney-review
mkdir -p "$work"
node scripts/auckland/stack-sites.mjs "$OUTLINES" >"$work/sites.jsonl"
python3 scripts/auckland/stack_surface.py "$work/sites.jsonl" "$SURVEY" \
  "$work/survey.js" --audit "$work/pass.json"
cmp "$work/survey.js" src/auckland/architecture-stack-data.js
python3 test/stack-survey.py
node test/stack-survey.mjs --mesh
```

For the optional raw check, install SciPy and laspy with lazrs. Set
`CLOUD` to a directory holding the following Auckland 2024 1:1,000
LAZ tiles from [both published point clouds](roof-primary.md#inputs).
For example, `CL2_BA31_2024_1000_3649.laz` corresponds to BA31 3649.

| Sheet | Tiles |
| --- | --- |
| AZ31 | 1736, 4942 |
| BA31 | 3049, 3548, 3632, 3649, 3742, 3750, 4238, 4433, 4750 |
| BA32 | 2202, 4301, 4303, 4333, 4335, 4532 |
| BB32 | 0531, 0627, 2141 |

```sh
python3 scripts/auckland/stack_points.py "$work/sites.jsonl" \
  "$work/dense.jsonl" "$CLOUD"/*.laz --audit "$work/pass.json"
```

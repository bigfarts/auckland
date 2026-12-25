# Small trees on grass berms

Some young crowns span only one or two cells of the 1 m surface survey.
Recover these from the classified first returns. Keep only gaps in the
existing active trees, with separate checks on the aerial image, road and
room around the trunk. The fitted centre describes the crown. The root
position, species and branching remain estimates.

## Sources

* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9), via OpenTopography.
  Ministry for the Environment, Regional Software Holdings Limited,
  Auckland Council and Toitū Te Whenua LINZ, captured by Woolpert.
  Auckland Council owns copyright in the underlying Part 2 dataset.
* [Auckland Council 2024–25 urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  including the 60 cm resampling in the viewer. The point cloud and
  aerial are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* Road checks use © OpenStreetMap contributors, ODbL 1.0.
  See [credits](../../public/credits.txt).

## Reproduction

Use the project Python environment with NumPy, SciPy, Rasterio,
Shapely, Pillow and `laspy[lazrs]`. From the root of the repository
put the public point tiles in a local folder named by `WORK`. The
intermediate file is only for offline checks.

```sh
WORK=screens/check-verges
mkdir -p "$WORK"
python3 scripts/auckland/pulse-verges.py "$WORK/peaks.json" \
  "$WORK/AZ31_1736.laz" \
  "$WORK/AZ31_4936.laz" \
  "$WORK/AZ31_4941.laz" \
  "$WORK/AZ31_4942.laz" \
  "$WORK/AZ31_5033.laz" \
  "$WORK/BA31_2734.laz" \
  "$WORK/BA31_2735.laz" \
  "$WORK/BA31_2832.laz" \
  "$WORK/BA31_3232.laz" \
  "$WORK/BA31_3250.laz" \
  "$WORK/BA31_3525.laz" \
  "$WORK/BA31_3533.laz" \
  "$WORK/BA31_3548.laz" \
  "$WORK/BA31_3631.laz" \
  "$WORK/BA31_3632.laz" \
  "$WORK/BA31_3649.laz" \
  "$WORK/BA31_3722.laz" \
  "$WORK/BA31_3742.laz" \
  "$WORK/BA31_3750.laz" \
  "$WORK/BA31_3849.laz" \
  "$WORK/BA31_3921.laz" \
  "$WORK/BA31_4125.laz" \
  "$WORK/BA31_4128.laz" \
  "$WORK/BA31_4237.laz" \
  "$WORK/BA31_4238.laz" \
  "$WORK/BA31_4343.laz" \
  "$WORK/BA31_4428.laz" \
  "$WORK/BA31_4536.laz" \
  "$WORK/BA31_4646.laz" \
  "$WORK/BA32_2202.laz" \
  "$WORK/BA32_2705.laz" \
  "$WORK/BA32_4218.laz" \
  "$WORK/BA32_4221.laz" \
  "$WORK/BA32_4248.laz" \
  "$WORK/BA32_4249.laz" \
  "$WORK/BA32_4330.laz" \
  "$WORK/BA32_4335.laz" \
  "$WORK/BA32_4336.laz" \
  "$WORK/BA32_4510.laz" \
  "$WORK/BA32_4532.laz" \
  "$WORK/BA32_4610.laz" \
  "$WORK/BA32_4706.laz" \
  "$WORK/BB31_3442.laz" \
  "$WORK/BB31_4945.laz" \
  "$WORK/BB31_4947.laz" \
  "$WORK/BB32_0408.laz" \
  "$WORK/BB32_0531.laz" \
  "$WORK/BB32_0615.laz" \
  "$WORK/BB32_0625.laz" \
  "$WORK/BB32_0627.laz" \
  "$WORK/BB32_0630.laz" \
  "$WORK/BB32_0631.laz" \
  "$WORK/BB32_0632.laz" \
  "$WORK/BB32_0633.laz" \
  "$WORK/BB32_0829.laz" \
  "$WORK/BB32_1127.laz" \
  "$WORK/BB32_1527.laz" \
  "$WORK/BB32_2036.laz" \
  "$WORK/BB32_2231.laz"
node scripts/auckland/pulse-verges.mjs "$WORK/peaks.json" "$WORK/plants.js"
cmp "$WORK/plants.js" src/auckland/vegetation-verge-pulses.js
node test/pulse-verges.mjs --walk
node test/vegetation-berm.mjs
node test/connected-aprons.mjs
```

## Measurements

Work in 120 m blocks with 8 m of overlap. Connect class 3–5 first
returns within 86.6 cm in plan. Require 18–500 points, a span under
5.8 m, a well-supported ground plane and a compact high part. Estimate
that plane from class 2 returns, including later echoes. Measure height
at the 98.4th percentile above it. Fit the centre to the core of the
crown and estimate a radius from its 94.5th percentile distance. Both
axes must have substantial spread. Reject long hedges, nearby roofs,
taller features above the core and continuous canopy.

Check the green channel and local contrast inside the projected circle
on the 60 cm image. That image can also detect grass below a sparse
plant, so retain the raw height, spread, crown density and clear outer
annulus requirements. Ignore components within 6 m of a laser tile edge.
A survey does not establish that every observed tree survives today.

Resolve the candidates against live roads, footpaths, other trees and
the latest observed entrances before recording them. An existing tree
keeps its original root and priority. In the worker, check the road
signature and local ground again. Use the same tree and footpath checks
as the other short crowns. A shift of more than 60 cm, a changed road
registration or a ground discrepancy over 23 cm cancels the placement.
Trees remain subject to the ordinary size and distance cutoffs.

## Coverage

The number of accepted trees follows each source tile in parentheses.

AZ31_1736 (0), AZ31_4936 (16), AZ31_4941 (5), AZ31_4942 (7),
AZ31_5033 (14), BA31_2734 (6), BA31_2735 (4), BA31_2832 (0),
BA31_3232 (0), BA31_3250 (5), BA31_3525 (0), BA31_3533 (2),
BA31_3548 (7), BA31_3631 (0), BA31_3632 (0), BA31_3649 (3),
BA31_3722 (6), BA31_3742 (9), BA31_3750 (8), BA31_3849 (32),
BA31_3921 (0), BA31_4125 (1), BA31_4128 (0), BA31_4237 (2),
BA31_4238 (1), BA31_4343 (15), BA31_4428 (4), BA31_4536 (7),
BA31_4646 (0), BA32_2202 (0), BA32_2705 (2), BA32_4218 (24),
BA32_4221 (11), BA32_4248 (3), BA32_4249 (9), BA32_4330 (5),
BA32_4335 (0), BA32_4336 (0), BA32_4510 (3), BA32_4532 (0),
BA32_4610 (4), BA32_4706 (10), BB31_3442 (18), BB31_4945 (1),
BB31_4947 (3), BB32_0408 (2), BB32_0531 (12), BB32_0615 (3),
BB32_0625 (0), BB32_0627 (3), BB32_0630 (35), BB32_0631 (32),
BB32_0632 (9), BB32_0633 (4), BB32_0829 (0), BB32_1127 (0),
BB32_1527 (1), BB32_2036 (0), BB32_2231 (4).

Of 2,879 isolated laser and aerial candidates, 923 fall within
the roadside test strip. 463 coincide with previously resolved trees.
The final set adds 352 trees on 193 road segments. Their high cores
contain 23,845 classified first returns in total. The walk check samples
20,416 positions, with a maximum rise of 0.024 m. These tests cover
the footpath around each accepted tree. Measured from each fitted
trunk centre, the nearest planned pedestrian approach edge is at least
88 cm away. The nearest driveway edge is at least 23 cm away even
when extending the widest mouth back to the house. These distances
do not establish exact stem diameters or public boundaries.

## Flat Bush

BB32_0630 gives 79 isolated candidates after the photograph check,
52 on the roadside strip and 35 additional trees on 15 road segments.
Fifteen locations already have trees. Two more fail the clearance
checks. The selected crowns have 2,541 high returns in total, with
23–234 in each core. The two Repehina Road trees include the one
at (14034.44, 13752.11) beside the [recovered houses](survey-additions.md).
Its 34 high returns give a fitted height of 3.37 m and radius of 1.29 m.
The front lawns at those two houses have no such row. Keep them clear
of estimated garden hedges.

Walking and offset block requests agree on all 35 roots. The largest
shift from the measured centre is 0.52 m. Closest trunk distances are
0.86 m to the road and 1.11 m to the footpath centre. The walk test
checks 2,030 positions in both directions along the path by each stem.

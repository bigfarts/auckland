# Mapped footways under measured roofs

Sixteen former solids on 12 Auckland pages cover 2,519.52 m² in plan.
Intersecting each plan with the existing ground-level pedestrian network
gives 662.37 m of centreline under the roofs. This length counts the
union of clipped segments at millimetre precision within each plan, including
short spurs and the ends at two existing buildings. Some routes were partly
open under the retail setback rule. Access rights remain unchanged.

The scan paired surveyed outlines with OSM roof and shelter polygons.
The selected roofs are on a positive layer, cover a mapped footway, agree
with the aerial layout, and have a plausible observed surface above ground.
An entire shopping complex does not qualify because one canopy overlaps it.
Already passable retail verandas, wharves and plans with uncertain vertical
circulation were excluded. Heights are NZVD2016 metres. The overlap is
intersection area divided by the larger plan area. Support counts 1 m
grid centres at least 41 cm inside the outline where the 2024 DSM is within
26 cm of the rendered height and over 1.72 m above the DEM.

| Page | Viewer ID | Roof or shelter way | Overlap | Path m | Supported cells |
|---|---:|---:|---:|---:|---:|
| 1_-1 | -1105449393 | 1105449393 | .992 | 44.30 | 3/126 |
| 1_-1 | -653473374 | 653473374 | .992 | 80.90 | 82/166 |
| 1_-1 | -454834924 | 454834924 | .991 | 85.76 | 162/351 |
| 1_-2 | -355457404 | 355457404 | .990 | 42.40 | 196/241 |
| -9_1 | -1214223590 | 1214223590 | .989 | 26.61 | 69/75 |
| 0_-6 | -1198849518 | 1198849518 | .983 | 22.14 | 26/28 |
| 0_-6 | -1198849519 | 1198849519 | .981 | 22.37 | 15/25 |
| 0_-7 | -1369003844 | 1369003844 | .989 | 19.03 | 50/61 |
| 1_-7 | -1426303395 | 1426303395 | .983 | 52.47 | 155/235 |
| -10_1 | -1491412459 | 1491412459 | .980 | 52.00 | 69/71 |
| 2_13 | -846618642 | 846618642 | .970 | 35.53 | 34/34 |
| 7_2 | 3991495 | 1525405463 | .840 | 53.22 | 50/79 |
| 10_15 | 4174583 | 965489552 | .765 | 9.80 | 37/38 |
| 10_15 | 4174584 | 965489553 | .726 | 20.58 | 71/72 |
| 20_27 | -982144726 | 982144726 | .977 | 50.56 | 58/76 |
| -1_-11 | 3784051 | 968673914 | .894 | 44.71 | 103/152 |

## Interpretation

The 2024 surface grid can contain street, tree or neighbouring tower returns
on the same narrow canopy. The lowest continuous roof bands were fitted
along the path and checked against the raw point cloud at the downtown
corners. These agreement counts are in-sample measurements.

* Gore Street has little usable surface grid coverage. In BA32_3604, 28
  raw points at least 38 cm inside the plan are within 10 cm of 7.07 m.
  The roof height of 7.1 m is extrapolated around the bend. The adjacent
  high building remains intact. The former copied 25.2 m upper contour
  is excluded from the sidewalk roof.
* Commerce Street has 93, 345, 56 and 161 points within 10 cm of the
  6.72, 7.18, 7.50 and 8.24 m bands. Customs Street East has 877 and
  255 points near 7.22 and 7.98 m in BA32_3504. The breaks are estimated.
  The long Queen Street run follows the repeated lower DSM band at 17.98 m,
  turning onto the higher rising frontage. Overhead returns make that
  corner less certain.
* Both Selwyn Road structures are independently tagged shelters. Their
  signed LINZ plans are retained despite the modest shift from the OSM
  outlines. 108 of 110 interior cells match the fitted roofs. The two
  North Shore hairpins use cross sections along each turn.
* Post locations and sizes, structural depths, finishes and exact fascia
  connections are inferred. The model preserves gaps where a host wall
  and roof do not meet in plan. It omits a second shop awning only when
  the signed host bay projects into the corrected canopy. A tagged glass
  roof on The Strand retains opaque shading.

## Checks

Run the following offline from the project root with the corresponding
OSM building export, [street survey grids](street-surveys.py), and
BA32_3604.laz and BA32_3504.laz in the final directory.

```
python scripts/auckland/pedestrian-covers.py PATH/ways.gz GRIDS CLOUDS
node test/building-identities.mjs
node test/covered-walks.mjs
```

The JS checks exercise the original sheet and coarse records, the direct
skyline row, 15 packed vertex ranges and altered source controls, three
street geometry levels and 10 shop hosts. Walking probes 19 cm apart include
duplicate segments from adjacent sheets. Of 4,567 probes under the additions,
4,550 clear the player with a minimum 1.967 m soffit height. The other
17 reach the collision boundary of existing buildings 3696157 and 5060649.
The 149 supporting posts have their own collision checks. Barrier-free
routing through buildings or stairways cannot be inferred from this check.

OSM plans, tags, footways and associations © OpenStreetMap contributors,
[ODbL 1.0](https://www.openstreetmap.org/copyright). NZ Building Outlines,
Auckland Council 2024–25 urban aerial imagery via LINZ, the Woolpert 2024
Auckland Part 1 and Part 2 LiDAR terrain and surface models via LINZ, and
the [Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T) are used under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the
[dataset credits](../../public/credits.txt).

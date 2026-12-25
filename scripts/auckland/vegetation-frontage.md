# Fitting measured front garden strips

The two surveys used here are the 2024 Auckland Part 1 and Part 2 elevation
grids and 2024–25 Auckland urban orthophotos credited in
[the frontage survey](frontage-edges.md), and
[Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) of the 2024 Auckland point cloud. Source attribution and
CC BY 4.0 terms appear in [credits](../../public/credits.txt).

[The surface survey](vegetation-frontage.py) samples a cross-section every
44.3 cm and measures the green ridge along an existing parcel guide. A
separate [laser profile](vegetation_screens.py) can recover low growth
beneath another canopy. In both sets the strip is the observation. Individual
plant positions, clipping style, species, and the presence of a fence below
the foliage remain estimates.

When full-depth planting conflicts with an approach or panel, the worker
can fit a narrower part of the same strip. Reserve this second attempt for
the low laser profiles and the broader rows with at least four cross-section
samples. A coarse surface can merge a thin fence and a garden behind it.
Keep the original height, station and observation limits. A station on the
garden side can move up to 40 cm towards the measured inner edge if the
narrower crown still fits. The same paths, stems, gates, walls, driveways
and fixture tests apply. A lone candidate still needs a viable neighbour.

## Checks against the returns

The first six rows in [the placement test](../../test/vegetation-strips.mjs)
had no plants from this survey pass before the second attempt. Read the
native point tiles in NZTM2000. Viewer east and south coordinates map to
1756000 + x and 5919600 − z. The table counts only the newly fitted segments.

| 2024 tile | Street | Stations | Raised returns |
| --- | --- | ---: | ---: |
| BA31_3250 | Queen Street | 10 | 155 |
| BA31_3548 | Sentinel Road | 6 | 92 |
| BA31_2122 | Gumdiggers Lane | 17 | 379 |
| BA32_4221 | Waddell Avenue | 9 | 134 |
| BA31_3742 | Point Chevalier Road | 7 | 77 |
| BB32_2231 | Kabardin Street | 6 | 29 |

For each point, use the median ground elevation of the four closest class 2
points in plan, requiring one within 4.7 m. Project into the strip frame and
round both coordinates and relative elevation to centimetres. Count returns
in classes 1, 3, 4 and 5 from 0.46 to 3.59 m above the ground. Exclude withheld
points. For each station, span half its pitch on each side, and use its fitted
half-depth plus 4 cm across the row. For freely rotated shrubs, including those
on Kabardin Street, use the larger of both fitted radii. The 55 station windows
had at least two such returns each. The point and raster products share
a survey campaign. These checks support the presence of raised vegetation
within the strip and cannot verify the precise individual roots.

The high screen on Point Chevalier Road stands on a raised garden. Ground
returns under it are about 15.95 m NZVD2016, compared with about 15.1 m
on the path. Within the seven fitted widths, vegetation tops are
18.53–18.82 m. The front roof edge, several metres further back, has
building returns at 18.92–19.04 m. From across the road the foliage can
obscure windows all the way up to that edge.

## Displaced screens

A garden-side setback intended to clear a rail can move the planting to
the wrong side of the observed strip. When that setback puts the root
more than 25 cm past the inner edge, check the original axis at its
midpoint against the existing walls, approach paths and fixtures. Use
that axis when there is room, then run the usual checks at every station.
The midpoint test is limited to strips up to 12 m long, so adjacent blocks
can see it in their path and fixture queries. Longer runs and blocked
midpoints retain their previous fit.

The last six rows of the test check the signed offset. The counts below
use the same station windows as above, comparing matching stations in
both layouts. In the last row, one additional station at the end of the
old line has no room next to the approach on the measured axis.

| 2024 tile | Street | Matched stations | Returns at old setback | Returns at observed offset |
| --- | --- | ---: | ---: | ---: |
| BA31_2122 | Cobblers Lane | 8 | 3 | 177 |
| BB32_0630 | Ballyholey Drive | 7 | 0 | 154 |
| BA32_3007 | Philomel Crescent | 6 | 0 | 41 |
| BA32_4435 | Sale Street | 7 | 36 | 142 |
| BB32_0218 | Jellicoe Street | 6 | 21 | 124 |
| BB32_0630 | Charlestown Drive | 8 | 11 | 133 |

Run the placement test with Node. The full frontage checks exercise the
existing mesh envelopes and route clearances with the same survey data.

```sh
node test/vegetation-strips.mjs
node test/vegetation-frontage.mjs
node test/vegetation-frontage.mjs --laser
node test/frontage-edges.mjs
```

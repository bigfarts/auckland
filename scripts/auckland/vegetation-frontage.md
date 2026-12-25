# Fitting measured front garden strips

The two surveys used here are the 2024 Auckland Part 1 and Part 2 elevation
grids and 2024–25 Auckland urban orthophotos credited in
[the frontage survey](frontage-edges.md), and the
[2024 Auckland point cloud](https://doi.org/10.5069/G9HH6H8T). Source attribution and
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

The six rows in [the placement test](../../test/vegetation-strips.mjs)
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
half-depth plus 4 cm across the row. For the freely rotated shrubs on
Kabardin Street use the larger of both fitted radii. The 55 station windows
had at least two such returns each. The point and raster products share
a survey campaign. These checks support the presence of raised vegetation
within the strip and cannot verify the precise individual roots.

Run the placement test with Node. The full frontage checks exercise the
existing mesh envelopes and route clearances with the same survey data.

```sh
node test/vegetation-strips.mjs
node test/vegetation-frontage.mjs
node test/vegetation-frontage.mjs --laser
node test/frontage-edges.mjs
```

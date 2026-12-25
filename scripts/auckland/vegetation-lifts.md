# Tall construction returns in the 2024 survey

The 1 m Auckland DSM contains temporary structures at full height. A thin
crane arm can produce multiple apparent tree peaks tens of metres apart.
Retain the surrounding trees and the lower planting. The exclusions in
`vegetation-returns.js` require the original metre cell and height byte.
The two-centimetre offsets apply only to previously resolved AKV2 stems.

Use the 2024 LINZ DSM and DEM pairs from `street-surveys.py`, the 2024
orthophotos and, where available, the point clouds listed in
`public/credits.txt`. Elevation © Regional Software Holdings Limited,
CC BY 4.0, produced by Woolpert and sourced via Toitū Te Whenua LINZ.

## Review measurements

Look for narrow connected high returns over construction sites, with a
straight top in plan and a steady gradient or a level span in section.
Review the entire arm including lower supports in the aerial and DSM.
A narrow crown, LiDAR class or lack of a tree label alone is insufficient.

Each row gives a sample cell in the viewer grid. Its NZTM centre is
(1756000 + x + 0.5, 5919600 − z − 0.5). In a 151 × 151 m DSM window
subtract the DEM height at that cell. Starting at the highest pixel in the
central 7 × 7 m, collect its eight-connected neighbours above the stated
cut. Project their horizontal coordinates on the principal axis.
Span is the extent along that axis, σ the standard deviation across it.
These are checks on individual reviewed sections, not classification
thresholds for nearby trees. All lengths are metres.

| Cell x, z | Cut | Span | σ | Highest | Excluded peaks |
|---|---:|---:|---:|---:|---:|
| −1893, 942 | 6 | 16.8 | 0.68 | 22.1 | 2 |
| −1148, −1299 | 25 | 17.4 | 0.67 | 64.8 | 1 |
| −712, 6803 | 9 | 11.0 | 0.59 | 44.8 | 2 |
| 1923, 290 | 28 | 56.1 | 1.17 | 59.4 | 1 |
| 2108, 1596 | 16 | 11.7 | 0.42 | 42.8 | 1 |
| 2684, 696 | 27 | 63.1 | 0.74 | 47.1 | 2 |
| 2719, 2520 | 14 | 10.0 | 0.36 | 42.9 | 1 |
| 3254, −2901 | 19 | 29.5 | 0.97 | 51.0 | 2 |
| 5278, −387 | 26 | 58.2 | 0.49 | 36.7 | 2 |
| 5827, −286 | 16 | 11.4 | 0.34 | 27.7 | 2 |
| 5944, −240 | 25 | 47.5 | 0.55 | 32.4 | 3 |
| 7906, 1839 | 35 | 98.1 | 0.84 | 43.8 | 4 |

One more peak at (7903, 1904) lies on the unfinished building directly
beneath the last arm. The DSM shows the same straight stepped parapet
and continuous 23–25 m roof surface for more than ten metres inland.

## Point cloud controls

Within 10 m in both axes of each cell centre, omit withheld points and
keep returns above 56% of the highest local return relative to the centre
ground. The local [2024 Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) survey cache gives 202 points along the Jervois Road arm in BA31_3548 (σ 0.31 m), 296 and
1,000 on the two Maunsell Road returns in BA32_3806 (σ 0.51 and 0.69 m)
and 223 on the western Paritai Drive section in BA32_3711 (σ 0.26 m,
limited by the tile edge). Some are themselves labelled vegetation.

By contrast the 33.2 and 42.2 m conifers at (3140, 4613) and (3190, 4590)
in BA32_4407 have 3,500 and 5,579 high returns spanning both horizontal
axes (σ 3.39 and 4.69 m). The trees and their original horizon records
remain in `node test/vegetation-lifts.mjs`, along with the lower tree
near the Jervois Road site. Vegetation beneath a boom cannot be inferred
reliably from that boom's peak.

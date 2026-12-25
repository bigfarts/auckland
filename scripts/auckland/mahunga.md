# 13 Mahunga Drive, Māngere Bridge

[Slab coverage screening](nathan-residences.md) found a 1,313-cell
roof group on the western side of Mahunga Drive. The only LINZ plan
on the site was 4161649, 229.9 m², from capture source 1014 ending
6 May 2017. Its whole ring fits inside the newer ground plan. The
[OSM footprint](https://www.openstreetmap.org/way/329287762/history)
v2 of 29 September 2020 confirms the location of a substantially larger
building. The [NZ Addresses](https://data.linz.govt.nz/layer/105689-nz-addresses/)
record lies within the replacement.

[Statesman Projects](https://www.statesmanprojects.co.nz/projects/mahunga-drive/)
documents construction on sloping ground and the 10 m cantilever.
Its photos show two shutters, dark lower panels, pale vertical cladding
and a projecting office. The long white reveal frames 11 lights.
The [2024–25 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0108.json)
confirms the distinct rooflights, canopies, yard and vehicle access.
The gate is shown open. Wall finishes, opening positions, office
setback and small fittings are estimates. The narrow parking space
against the wall is left empty given uncertain clearances.

The local axes begin at NZTM2000 (1759751, 5909800). U runs clockwise
from east by `atan2(−10.91,43.89) + 0.038` radians and V follows
clockwise by another quarter turn. The fitted wall outline occupies
1,192.1 m². Including the office projection and loading canopy gives
1,596.2 m². The nearest retained plan lies 7.56 m from the walls and
3.45 m from the roof. The 2024 point survey controls all four slopes.

| Region | U slope | V slope | Withheld points | Median / P90 cm |
| --- | ---: | ---: | ---: | ---: |
| North | 0.00005 | 0.06728 | 810 | 0.99 / 2.62 |
| South | 0.00047 | −0.06719 | 831 | 1.03 / 2.63 |
| Loading | −0.00021 | −0.06574 | 541 | 1.17 / 3.10 |
| Office | 0.07302 | 0.00081 | 144 | 1.84 / 17.00 |

From the repository root, using the same packages as [Te Tiki Road](te-tiki.md),
run

```sh
python3 scripts/auckland/mahunga.py BB32_1000_0108.laz /tmp/mahunga.json
node test/mahunga.mjs /tmp/mahunga.json
```

The first command accepts a class 6 single-return cache or the original
LAZ. One fifth of two-metre cells are excluded from each plane fit.
The second comparison includes fitting points, taking one highest
single building return per half-metre square at least 63 cm inside
the roof. All 5,977 probes hit each of three walking levels and the
packed skyline. Absolute height errors in cm are 1.18 median, 2.73 mean
and 4.61 P95 near, 1.32 median, 2.44 mean and 4.48 P95 packed. Both
checks use the same survey and cannot confirm every opening.

Without the JSON, the test still covers fixed roof controls, stale
data rejection, independent packed span checks, approach paving,
two kerb intervals, thresholds, 567 internal yard probes and 2,643
mapped route probes. Eight of the latter already touch neighbouring
4076293 at the service lane return. The replacement leaves this
separate structure intact and introduces no additional contacts.

Auckland 2024 laser survey via LINZ and OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T)
and [Part 2](https://doi.org/10.5069/G9M906V9), survey by Woolpert,
© RSHL and Auckland Council. Imagery © Auckland Council, addresses
and outlines © LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Building identity and approaches © OpenStreetMap contributors.
Derived site record available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
No contractor photographs or graphics are redistributed.

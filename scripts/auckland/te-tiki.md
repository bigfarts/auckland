# Te Tiki Road service yards at Landing Drive, Māngere

[Slab coverage screening](nathan-residences.md) located two whole
buildings absent from the original 0_12 inventory. Their separate
identities come from [way 1319189608](https://www.openstreetmap.org/way/1319189608/history),
v1 of 29 September 2024 and [way 1078679588](https://www.openstreetmap.org/way/1078679588/history),
v2 of 23 June 2024. Both are tagged `building=yes`. The eastern plan
contains [NZ Addresses](https://data.linz.govt.nz/layer/105689-nz-addresses/)
35 Te Tiki Road. ACO New Zealand's [February 2024 move](https://www.aconz.co.nz/moving)
and [contact page](https://www.aconz.co.nz/contact) place its office
and warehouse there. No tenant is assigned to the opposite plan.

The [2024–25 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0802.json)
and [adjoining tile](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0702.json)
show two completed sheds with different rooflight spacing, offices
and covered loading areas. The model uses 7.34 m and 5.29 m light
spacing respectively. Shutters, office glazing, exact post locations,
bracing, ridge caps, colours and concealed entrances are estimates.

## Parking and the open gates

The aerial resolves three regular parking rows with parked vehicles.
The western office row has nine centres at roughly 2.65 m intervals,
the western wall has nine at 2.63 m and the eastern row has 14 at
2.57 m. The last is also visible in the 2024 point cloud above the
hardstand from U 136 to 170. The lane alongside its back edge is
OpenStreetMap way 822777629. The model leaves the irregular groups
and wide vehicles at the end of the western row unmarked. Striping,
wheel stops, the vehicle mix and present occupancy are estimates.

The dark fence lines turn at the corner facing Te Tiki Road.
The aerial shows breaks outside the western office and truck apron,
and at the eastern driveway. The short shadows and visible posts
suggest an open metal fence. The panel pattern and 1.8 m height
are approximate. The eastern mouth spans 5.3 m between U 129 and
132, with room for the footpath to continue across it. The two
wider crossings use two adjoining kerb drops each.

## Local survey

U follows the ridges from NZTM2000 (1756735.45, 5904937.40), clockwise
from east by `atan2(60.3, 83.3) + 0.00958` radians. V runs clockwise
another quarter turn. Western vertical returns support U 0.85 and
106.39 and V 2.40. Eastern walls begin at U 136.74 with the office
projecting to U 134.52. Both loading canopies stay outside the
ground occupancy polygons. The walking meshes, collision data and
packed additions use the same axes and NZVD2016 heights.

| Site | Ground m² | Including canopy m² | Nearest original outline | Ridge before cap | Fitted slopes |
| --- | ---: | ---: | ---: | ---: | ---: |
| West | 6,808.8 | 8,327.9 | 0.293 m | 24.28 m | +0.0618, −0.0608 |
| East | 1,935.1 | 2,395.6 | 0.165 m | 19.90 m | +0.0867, −0.0866 |

[te-tiki.py](te-tiki.py) fits a line in V on each slope. It withholds
one fifth of two-metre cells and rejects departures over 13 cm from
each succeeding fit. The four roof slopes have median absolute
withheld residuals of 1.46 to 3.21 cm. The canopies slope the opposite
ways, with gradients +0.0527 and +0.0889. The northern office lies
outside the fine cloud and uses the 1 m surface model. Only 23
withheld returns cover the eastern office projection, with 6.67 cm
median and 81.64 cm P90. Treat its edge detail with caution.

## Verification

From the repository root with Python, NumPy, Shapely 2, SciPy,
Rasterio, laspy and lazrs installed, run

```sh
python3 scripts/auckland/te-tiki.py BB32_1000_0802.laz BB32_10000_0101.tiff /tmp/te-tiki.json
node test/te-tiki.mjs /tmp/te-tiki.json
```

The second source is the 1 m DSM. The LAZ argument also accepts
the class 6 single-return cache from slab-coverage.py. The mesh
comparison retains the highest single building return in each
half-metre square, 65 cm inside the roof boundary. It includes
internal steps and roof furniture. The DSM covers both whole
buildings. The sources share a survey and these comparisons include
fitting points. They cannot validate independent wall positions.

| Sample | Rays per level | Walking median / mean / P95, cm | Packed median / mean / P95, cm |
| --- | ---: | ---: | ---: |
| West laser | 26,561 | 2.79 / 3.48 / 8.30 | 2.87 / 3.67 / 8.92 |
| West DSM | 8,061 | 2.48 / 3.49 / 7.18 | 2.49 / 3.56 / 7.63 |
| East laser | 9,087 | 1.45 / 2.65 / 5.17 | 1.43 / 2.53 / 4.93 |
| East DSM | 2,268 | 1.18 / 3.90 / 4.82 | 1.27 / 3.84 / 4.70 |

Without the optional JSON the test checks fixed ray controls at
all three walking levels and the packed skyline, the two office
thresholds, shared hardstand polygons, 14,208 mapped route probes
and 605 positions across the loading and pedestrian approaches.
It checks the 32 spaces in separate 48 m chunks, 288 points on
their painted rectangles, parked vehicle clearances, all five
kerb intervals and 315 crossing probes against the terrain, road
edges, walls and fence colliders.
The near and map records require an unchanged building inventory
and seven approach signatures. The packed additions require the
original vertex and index counts and a CRC of all positions. They
append without removing any original mesh span. The neighbouring
industrial plans and silo correction retain their identities.

Elevation data via LINZ and OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T)
and [Part 2](https://doi.org/10.5069/G9M906V9), survey by Woolpert,
© RSHL and Auckland Council. Imagery © Auckland Council, addresses
and building outlines © LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Building identities and mapped approaches © OpenStreetMap contributors.
Derived site records available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
No photographs, logos or commercial signage are distributed.

# Retirement village north wing and entrance

LINZ 3971014 on 5_3 contains 49 address records for 221 Abbotts Way.
The whole retirement complex has separate buildings. This record
joins the entrance and three-storey facilities, two-storey inner
garden, taller eastern return and staggered five-storey apartments.
See [Abbotts Way](abbotts.md) for the independent block across the lane.

## Sources and limits

* [Ryman Healthcare](https://www.rymanhealthcare.co.nz/retirement-villages/auckland/edmund-hillary)
  identifies the operator, address and mix of uses. The public
  [Sto photographs on EBOSS](https://www.eboss.co.nz/ebossnow/sto-exterior-render-aged-healthcare-building-low-maintenance)
  show the golf course side, paired sashes, recessed balconies, top
  arches, low service plinth, open drop-off, glazed entry, lantern
  and aerial context. No photograph is distributed.
* LINZ NZ Building Outlines and NZ Addresses, and Auckland Council
  2024–25 7.5 cm urban imagery via Toitū Te Whenua, CC BY 4.0.
  BA32_1000_4315 and BA32_1000_4215 confirm the outlines of the two
  glazed atria, the crossing ridges and the glass over the drop-off.
* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T),
  [BA32 4315](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4315.laz)
  and [BA32 4215](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4215.laz).
  Underlying data copyright Regional Software Holdings Limited,
  provided by the Ministry for the Environment, RSHL and Toitū Te
  Whenua Land Information New Zealand under CC BY 4.0. Horizontal
  coordinates use NZTM2000 and vertical coordinates NZVD2016.

The solvers operate in metres above the archived 35.90 m base.
Measure on single building returns from flight line 2492.
Successive local slopes along the northern wing are ±0.26, then
roughly ±0.52 across fifteen higher cross-gables. Their positions
come from peaks measured within 1.5–4.5 m of the front in the
rotated frame. Floor bands follow horizontal groups of side hits
at about 5.7, 8.7 and 11.7 m over base, with the ground near
2.6 m. The building steps down to three levels at the cafe and
two around the garden. The maximum roof height is 55.54 m NZVD2016.

The 1,116 signed roof triangles in `village-roof.py` share the wall
outline at all walking levels and in the distance. The original ring
and six-sided open garden remain unchanged. The different wing
heights use the same occupied floor envelope on both meshes.
The 3.67 m soffit over the approach stands on four solid piers. At
least 28 cm inside the canopy edge there are 123 ground hits on
line 2492 and 135 on line 2392, with median ground elevations of
35.593 and 35.589 m. Pedestrians can walk beneath the canopy up to
the foyer. The footprint includes the canopy for map and provenance.

The cross-gables locate groups of bays. The exact number and sizes
of individual lights, room function, spandrel and rail profiles,
balcony depth, pier positions, some wing transitions and material
colours are approximations. The recessed upper windows, balcony
arches and entrance glazing follow photo evidence. Glass is
represented by a reflective finish over a dark backing. The viewer
does not reconstruct the atrium interiors.

## Replay

Use Shapely 2.2.0, GEOS 3.14.1, NumPy, rasterio, laspy and lazrs,
and the survey directory described in [street-surveys.py](street-surveys.py).

```sh
node test/village-wings.mjs
node test/abbotts.mjs
python3 scripts/auckland/village-wings.py /path/to/surveys /path/to/BA32_4315.laz /path/to/BA32_4215.laz
```

The replay reconstructs the facets, verifies the signed data and
samples the actual walking, block and packed meshes. Each ray is
at least 65 cm inside the plan. Keep every qualifying hit, including
ones through glazing or against a vertical wall. The check uses all
single building hits on line 2392. This reserved line was excluded
from the plane fits. Inspection of the finished meshes prompted
a correction to the finite clipping range for nearly parallel
pitches and restoration of the same rim and string courses at a
distance. The DSM includes the same campaign.

| Rays | Walking MAE, m | Block MAE, m | Packed MAE, m |
| --- | --- | --- | --- |
| 9,729 DSM | 2.285 → 0.705 | 2.324 → 0.705 | 2.321 → 0.705 |
| 83,077 laser | 2.574 → 0.825 | 2.577 → 0.825 | 2.560 → 0.824 |

Walking absolute error on line 2392 has a 6.4 cm median and a
6.58 m 95th percentile. Roof agreement improves by more than
10 cm for 72,191 laser rays and worsens by that amount for 4,555.
In the north wing alone the 26,232 laser rays improve from 1.81
to 1.26 m MAE. The 2,750 DSM cells there worsen from 1.02 to
1.16 m. On portions of the long stepped sides the digitised footprint
extends 0.7–1.4 m beyond the highest returns, especially on the third
setback. Vertical wall, tree, shadow and open-ground observations
are mixed there. The available evidence is insufficient to move
those walls and adjoining circulation safely.

The walking and packed surfaces agree within 10.4 cm at the 99th
percentile. One DSM ray and 17 laser rays differ by more than 15 cm,
all within 41 mm of a vertical break. The largest difference is
8.81 m where rounding to the packed grid selects a different wing.
The largest walking-to-block difference is 22.3 cm. These statistics
measure consistency with the survey, not visual accuracy of every
wall or the condition of the building after the flight.

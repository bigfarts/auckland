# Separating a roof from occupied walls in Flat Bush

The two local camera positions are `14374.634,13634.247,-.166,.158` at the front and `14383.735,13605.8,1.765,.22` under the patio cover.

The archived 4100745 encloses the full footprint of a 2017 roof. Its single
3.1 m eave had been applied to both the house and the low glazed addition.
The updated plan distinguishes two storeys, two low rear wings and a
lightweight roof over a clear floor with a deeper recess at its centre.

## Measurements

* The [split-pulse search](park-shelters.md) detected 306 paired returns near
  regional (14380.631, 13605.856). Of these, 255 contributed to the floor
  test. Two strips with 198 and 197 roof echoes independently support the spacing. Their
  direct floor and upper return signals differ in phase by 177° and 143°.
  The initial 0.715 m period estimate is close to the mean 0.729 m module
  of 17 intervals over 12.39 m in the aerial and classified returns.
* Local U points along the street-facing wall, W towards the patio. The
  datum is 39.0 m NZVD2016. The plan in
  `src/auckland/architecture-patio-pitch.js` gives the frame, clip
  rectangles and height planes. Evaluate each pitch as the minimum of
  its planes and take the highest wing at overlaps. The main hip and
  the forward gable share their western plane. The paired ground and
  roof echoes and image geometry support two short rear pitches
  flanking a 3 m recess. The canopy falls 91 mm per metre.
* A robust fit used 3,244 classified high roof returns. A spatial
  holdout of 650 returns gave 22 mm median absolute error and 78 mm
  at the 95th percentile. For the sloped screen, 126 held out from
  618 returns gave 27 and 90 mm. These are internal checks on the same
  laser survey. Absolute registration and obscured wall positions
  remain less certain. The aerial displaces tall features by parallax.
* Under the two proposed balcony spans, respectively 59 and 46
  first returns reach grade. Two isolated echoes near the left wall
  at 2.48 and 2.64 m above datum give no support for a continuous
  upper landing. Keep the upper windows, earlier siding palette and
  address. The captured paving indicates the wider right garage and
  open apron. Window patterns, door dimensions and placement, colour,
  paving finish and intermediate bearing posts are inferred. No
  street photographs of this site or independently surveyed doors
  are available. The earlier small chimney lacks a matching raised
  cluster at its registered position.

## Exterior fittings

The corner to the left of the gable has a compact cluster centred at
U −6.06, W −18.69. Twelve echoes include several split pulses and
vegetation classes 3 and 4. The highest lies 1.33 m above datum.
The shrub shape is inferred. There is no broad planting strip along
the front of the house.

At the left edge of the vehicle approach, both flight strips 2195 and
2196 include high outliers near U −0.32, W −20.85. Three class 18
echoes range from 0.48 to 0.65 m above datum. A small rectangular
object and an offset shadow are also visible in the aerial. The
model represents this as a freestanding letterbox. Its exact function,
finish and fittings remain unknown. The number uses the existing
address reference.

Three returns in front of the right garage jamb lie at U 5.82–5.88
between 1.36 and 3.84 m above datum. A narrow downpipe in front of that
wall reaches the gutter. The fixture type, colour and top bend are
inferred. One isolated echo above the entry cannot confirm a projecting
awning. Neither it nor the entrance roof of a neighbouring house is
used to infer a canopy here.

## Coverage and checks

The [LINZ outline](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
source period ends 6 May 2017. Its area is 259.534 m². The former decimetre
ring covered 259.555 m². The updated walls enclose 171.710 m², with 66.16%
intersection over union against the earlier roof polygon.

| Projected component | Area in m² |
| --- | ---: |
| Main cap, front gable and low wings | 200.657 |
| Of this, eaves and projections outside the walls | 28.947 |
| Tilted screen including its laps | 49.818 |
| Screen and opaque roofs overlapping | 2.912 |
| Union of all roof surfaces | 247.563 |
| Union inside the 2017 polygon | 242.520 |

Roof intersection over union is 91.66%. The historical perimeter extends
8.32 m² beyond the front drips, 6.06 m² along the flanks and 2.63 m²
elsewhere. The current roofs extend 5.04 m² outside it. Each figure uses
the union of projected rectangles, with shared areas counted once.

Run `node test/patio-pitch.mjs`. It samples all three walking meshes,
the direct skyline and the original compressed skyline, checks stale
inputs and traverses the street crossing, door, garage, side walk,
covered patio and recessed bay in both directions. The 82 packed
vertices must match the archived positions and the earlier recovered
envelope before replacement.

[Auckland 2024 classified LiDAR](https://doi.org/10.5069/G9HH6H8T)
BB32_0630 via OpenTopography, Woolpert, Regional Software Holdings
Limited, Ministry for the Environment and Toitū Te Whenua LINZ.
[Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
BB32_1000_0630 at 75 mm and NZ Building Outlines via LINZ,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Street alignment © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL 1.0. See the [project credits](../../public/credits.txt).

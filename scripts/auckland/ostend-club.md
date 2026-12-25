# Ostend Domain clubhouse, Waiheke

The archived plan 4265028 on page 21_-6 had a house classification and
a fitted roof. The [local gallery](https://www.yheke.co.nz/waiheke-reserves-clubs/ostend-domain-and-clubhouse/)
by Jordan Eichler shows a single-storey sports clubhouse with a raised
row of lights, separate service wing, public deck, field lights and
entrances off the car park. Use the same measured shell on the street
and in the skyline. The signed plan takes the previous building's
slot. The original footprint and roof remain in `clubPages`.

Require the original plan and its attributes, including the archived
pitch fit where available. The packed check covers the 193 old
vertices starting at 52027 and both page counts. Keep the adjacent
[tennis enclosure](tennis-wire.md) clear. Its former roof used the
clubhouse footprint as evidence that the neighbouring survey worked.
Only the exact replacement can recover that original witness for both
checks. The [apron](domain-apron.md) signs the revised ring directly.

## Survey frame

Use NZTM east 1782056.1 and north 5925697.1 as origin. Coordinates
u and v in the horizontal plane rotate 0.972 rad clockwise from
viewer east and south. All vertical coordinates are metres NZVD2016.
The main roof extends over u 0.865–29.425 and v −0.554–13.58.
Locate edges in [2024–25 7.5 cm aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
on BA33_1000_2905, blocks (3,3) and (3,4). Use heights and separations
from [2024 classified returns](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland2/CL2_BA33_2024_1000_2905.laz).

* The field plane at 5.020 + 0.21302v intersects the car park
  plane at 8.188 − 0.22450v. The higher car park plane continues
  forward over u 10.33–22.94 to v 4.418. Two sets of returns
  overlap between v 4.418 and 4.856, one near 6.0 m and the other
  near 7.2 m. Carry the lower plane under that lip up to the glass.
* The service wing extends over u −7.89 to −0.418 and v 7.87–13.58.
  Resolve its own fall by fitting a plane, then successively trimming
  walls and eaves with the cutoffs in `ostend-club.py`. Its 358
  inliers support 8.270 − 0.21566v + 0.02525u. Preserve the existing
  hall roof swatch. Subtract (4,6,18) RGB on the wing, the difference
  between its median of (138,148,136) at u −7.2 to −1 and v 8.67–12.7,
  and the parallel hall slope (142,154,154) at u 1.6–28.6, v 7.7–12.8.
* The deck and passage have median elevations 2.684 m and 2.639 m.
  Carry the tread heights into the walking surface. The ten columns,
  handrail, mast and three tables have their own obstacles. Leave the
  club and service wing interiors closed. The elevated cluster by the
  field has 24 points with median height 19.096 m. Its label is
  vegetation, but the [field photograph](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Main-1200x900.webp)
  and two closer views show the mast and three lamps. The
  [evening model](turf-lights.md#evening-use) estimates operating hours.

## Photographic controls

Use the [car park](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Clubhouse-1200x900.webp),
[stairs](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Clubhouse-3-1200x900.webp)
and [veranda](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Clubhouse-2-1200x900.webp)
as shape references. For the first two views use pinhole cameras centred
at (600,450) in the 1200 × 900 images. Fit position, yaw, pitch,
roll and focal length to eaves, ridge, thresholds, clerestory corners,
flue and stair corners as visible. The respective control point errors
in the two images have medians 3.5 and 7.4 px. The fitted poses are
in `elevations`. Use the back projection onto v 13.33 or 1.564 for
the jamb stations. The assembled panes sit 106 mm inside. Their
projected outer jamb columns reproduce six parking and twelve field
observations with median absolute errors 0.29 and 1.61 px.

These are registration residuals. The number of lights, exact setbacks,
window bars, joints and colours remain estimates. The side wall is
foreshortened, and several areas are obscured. No detail is claimed
for unseen service elevations, lettering, loose equipment or the
inside of the building. Photographs are not included.

## Mesh checks

Run the first test without external files. For the second, install
NumPy and laspy with lazrs and supply the tile linked above.

```sh
node test/ostend-club.mjs
node test/open-pitches.mjs
node test/domain-apron.mjs
python scripts/auckland/ostend-club.py "$CLOUDS/BA33_2905.laz"
```

The Node check exercises the original and mutated records, ownership,
all three walking levels and the fresh and quantised skyline. It
checks 3,093 foot positions and compares every roof triangle.
The Python check projects all 4,113 class 6 returns over the two
rectangles from strip 2316 vertically onto the actual surfaces.
Errors in metres are computed only where a roof intersects the ray.
The final column counts matches against the full set of 4,113.

| Mesh | Covered | Median | 90th percentile | Within 15 cm |
| --- | ---: | ---: | ---: | ---: |
| Earlier walking | 4,019 | 0.037 | 0.134 | 3,651 |
| Revised walking | 4,113 | 0.019 | 0.054 | 4,007 |
| Earlier packed | 3,880 | 0.043 | 0.220 | 3,314 |
| Revised packed | 4,111 | 0.019 | 0.055 | 4,004 |

On common coverage, 119 walking and 199 packed points improve by
more than 25 cm. Both tiers have 26 points worsening by that amount,
25 at the clerestory. A vertical ray sees only the topmost roof.
Allowing the second real layer recovers 23 more points there within
15 cm. The wing includes probable wall returns. Its walking p90 on
all covered points increases from 0.179 m to 0.490 m with the added
coverage. On the same 395 points the new value is 0.116 m.
All these comparisons measure agreement with the same survey used
for fitting. They cannot establish independent accuracy.

Aerial © Auckland Council and Toitū Te Whenua LINZ. Auckland 2024
[Part 2 LiDAR](https://doi.org/10.5069/G9M906V9), Ministry for the
Environment, Regional Software Holdings Ltd and LINZ, captured by
Woolpert and distributed via OpenTopography. Copyright in the
underlying point dataset from which this work has been derived is
owned by Regional Software Holdings Ltd.
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Geography © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

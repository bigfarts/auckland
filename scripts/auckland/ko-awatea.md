# Ko Awatea 2 at Middlemore Hospital

[Slab coverage screening](nathan-residences.md) flagged a connected roof
between the older plans 4084315 and 4084317. The LINZ capture source
1014 for those plans ends 6 May 2017. [Leighs Construction](https://www.leighs.co.nz/projects/counties-manukau-district-health-board/ko-awatea-2,-middlemore-hospital)
dates the three-level teaching and innovation building to March 2018.
[OpenStreetMap way 832770578](https://www.openstreetmap.org/way/832770578/history)
v2 of 2 November 2020 supplies a separate building identity. Its
`building=yes` tag has no name. The identity of the entrance comes
from the name, orientation and distinctive silhouette in the exterior
photographs. The newer survey and aerial show a completed building.

## Survey controls

The frame starts at NZTM2000 (1764073.60, 5907687.05). The positive U
axis follows the entrance front eastward, proportional to (+9.8, −0.6).
V points into the building. The 2024 class 6 laser returns and the
[7.5 cm aerial BB32_1000_0417](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0417.json)
refine the outline. The upper plane covers the sheltered entry.
There is a diagonal cutout along the eastern service court. The ground
plan occupies 674.2 m² and the roof projection 697.8 m². Each stays
at least 1.07 m from all archived outlines on this sheet. No adjoining
plan, raised link, existing wall or public route is removed.

[ko-awatea.py](ko-awatea.py) fits a height, U gradient and V gradient
by repeated least squares on the four interiors. Each fit rejects
departures above 13 cm when estimating its next plane. The residuals
below include all single building returns in the respective height
bands. Heights are in metres NZVD2016.

| Roof | Hits | U slope | V slope | Median absolute deviation from fit |
| --- | ---: | ---: | ---: | ---: |
| Upper | 9,892 | +0.00025 | +0.08806 | 1.2 cm |
| Rear hall | 5,806 | −0.00148 | −0.09728 | 3.5 cm |
| East link | 1,594 | −0.09086 | +0.00251 | 1.2 cm |
| Entrance | 1,169 | −0.00182 | −0.09399 | 1.4 cm |

Higher linear returns along the rear edges inform the raised parapets.
At the old 12.8 m canopy peak (8096.5, 11915.5), all 100 single building
hits within 1 m are above 20.29 m elevation on this roof or its
parapet. The aerial shows a continuous white roof. The precise
unmarked tree is excluded on the walk and in the old AKV2 buffer.
Tagged, inferred and reference trees are protected.

## Exterior and circulation

[Insite Facades](https://www.insitefacades.co.nz/projects/middlemore-hospital-ko-awatea-building/)
identifies the golden high-pressure laminate and aluminium parapet caps.
The [front view](https://www.insitefacades.co.nz/media/wj0erbxy/banner.jpg)
constrains the diagonal glazing, wall ribs, upper openings and seat.
The [entrance view](https://www.insitefacades.co.nz/media/xabhx2tu/main.jpg)
locates the plain name and 54 on the return, above a low corner window.
The hard surface joins the doors to footway 1378568989. Bed edges,
species, heights, sill levels, unphotographed returns and the interior
are estimates. This is an outdoor walk. The old plans elsewhere on the
hospital campus retain their existing heights and finishes.

## Replay

```sh
python3 scripts/auckland/ko-awatea.py "$BB32_0417" "$WORK/awatea.json"
node test/ko-awatea.mjs "$WORK/awatea.json"
```

The source argument accepts the original LAZ or the single-return
cache used by slab-coverage.py. The test also runs without the optional
JSON. It checks map and walking sheets, all three walking meshes, the
combined packed mesh, 1,800 probes along public routes, 153 between the
door and footway, 59 planted stems and guards against revised data.

A separate mesh comparison keeps the highest return per half-metre
cell at least 55 cm inside the roof projection. All 2,610 probes hit a
surface at each level. Walking absolute height errors are 2.28 cm
median, 9.63 cm mean and 15.27 cm at P95. Packed errors are 2.75 cm,
9.91 cm and 15.20 cm respectively. The observations come from the
fitting survey. Near steep steps a residual can span the height of a
whole wall. These numbers do not establish independent wall accuracy.

The walk requires the current footprint inventory and four approach
signatures. The packed page independently verifies its vertex and index
counts and a CRC of all recorded positions. It appends a zero-length
replacement span, so every earlier range remains in place.

Elevation data via LINZ and OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T)
and [Part 2](https://doi.org/10.5069/G9M906V9), survey by Woolpert,
© RSHL and Auckland Council. Imagery © Auckland Council, building
outlines © LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Building identity and approaches © OpenStreetMap contributors.
Derived site records are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
No exterior photographs or logos are distributed.

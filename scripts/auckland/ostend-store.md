# Service yard behind the Ostend Domain clubhouse

On Waiheke page 21_-6 the two rectangular sheds 4265022 and
4265025 approximate three distinct roofs. Their two signed source
plans remain in `clubPages`. Check both page counts, the old attributes,
footprints and checksums before replacing the 22 packed vertices at
51933 and 52005. The original footprints and their old packed surfaces
are controls for the [clubhouse](ostend-club.md) survey.

## Two circular lids

Use the same clubhouse u, v frame and NZVD2016 datum. The
[2024 point cloud](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland2/CL2_BA33_2024_1000_2905.laz)
labels all 222 high points by the tanks as vegetation (classes 4
and 5). The [2024–25 urban orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
shows two circles. Separate them at u 1.52 m and robustly fit a cone
to each. With every fifth height removed, the apices are at
(−0.453,17.123,4.687) and (3.724,16.878,5.130) and falls are 0.169
and 0.225 metres per metre. Estimated rim radii are 1.827 and 1.849 m.
Aerial medians in the central 2.42 m squares are RGB (135,141,132)
and (100,105,102).

In the [parking photo](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Clubhouse-1200x900.webp)
by Jordan Eichler, the higher tank projects at the left edge using the
clubhouse controls. A sample on the barrel (x 22–82, y 490–545) has
median RGB (12,24,35), much darker than the blue club wall (128,146,162)
at x 303–363 and y 489–523. Use a dark blue-grey approximation for that
barrel. Exposure and shade limit absolute colour estimates. The lower
tank body takes its tint from the lid. Neither plumbing nor contents
are known.

Keep one atlas identity with a narrow connection between outlines.
For collision, test the two cylinders separately. The model has
0.51 m clearance between rims. Survey uncertainty matters at this
scale. No public route through this gap has been verified.

## Service box

The three roof panels fit separate planes. For the local frame
(26038.562, −6080.92, −0.47852) the box spans 7.74 × 2.84 m with
steps at −1.59 m and 1.79 m. The 193 top points carry class 5 labels.
The central panel is substantially lighter and lower. Swatches inside
the three panel boundaries give RGB (201,170,144), (240,240,233) and
(201,178,156) from BA33_1000_2905 blocks (2,4), (3,4) and (3,3).
For the walking view, sample nine cross sections of eight positions
inside each weathered end panel. Convert the 3 × 3 pixel medians to
relative brightness, interpolate the variations over the panel and
keep metal rib coordinates continuous. The packed surface keeps four
broad colour bands per section. The replay checks all 144 relative
values in the actual walking batch. Construction details of the
fluted sides are estimates. There is insufficient evidence to place
openings on the concealed walls.

## Replay

Use Node, Python, laspy with lazrs, NumPy, SciPy and the aerial cache
dependencies of `architecture-appearance.py`. The second command uses
a local cache unless given an explicit aerial byte allowance via
`--download`.

```sh
node test/ostend-store.mjs
python3 scripts/auckland/ostend-store.py BA33_2905.laz path/to/native
```

Compare the highest mesh face at each sampled position. Coverage counts
all points under a modelled surface. Median absolute vertical errors use
only covered positions. The final columns count errors below 0.15 m
over the full set including uncovered positions as misses.

| Roof | Tier | Coverage before → after | Median m before → after | Within 15 cm before → after |
|---|---|---|---|---|
| Lower lid, 110 | Walk | 106 → 104 | 0.528 → 0.024 | 0 → 94 |
| Higher lid, 112 | Walk | 112 → 106 | 0.156 → 0.020 | 53 → 95 |
| Box, 193 | Walk | 193 → 193 | 0.068 → 0.017 | 165 → 192 |
| Lower lid, 110 | Packed | 96 → 99 | 0.518 → 0.022 | 0 → 93 |
| Higher lid, 112 | Packed | 107 → 104 | 0.151 → 0.021 | 53 → 93 |
| Box, 193 | Packed | 174 → 193 | 0.052 → 0.019 | 168 → 192 |

The circular lids omit some positions near the edge of the rectangle.
Both new meshes have lower median error on the common covered samples
for every roof. The replay also refits the three planes and both cones
with every fifth height reserved. This checks stability within one
survey. Panel boundaries and released planes use the full observations,
so the results cannot establish out-of-sample accuracy.

Aerial © Auckland Council and Toitū Te Whenua LINZ. Auckland 2024
[Part 2 LiDAR](https://doi.org/10.5069/G9M906V9), Ministry for the
Environment, Regional Software Holdings Ltd and LINZ, captured by
Woolpert and distributed via OpenTopography. Copyright in the
underlying point dataset from which this work has been derived is
owned by Regional Software Holdings Ltd.
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Geography © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

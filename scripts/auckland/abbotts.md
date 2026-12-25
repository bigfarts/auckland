# Stepped apartment courts on Abbotts Way

The archived plan on sheet 5_3, LINZ building 4026955, has a single
16.3 m industrial shell. All 48 address points inside this plan identify
221 Abbotts Way. They remain inside the revised ring. This registration
covers the long residential block along the industrial boundary. Other
buildings in the retirement village are outside its scope.

## Evidence

* [Ryman Healthcare](https://www.rymanhealthcare.co.nz/retirement-villages/auckland/edmund-hillary)
  identifies the village, its address and the apartment use.
  [Planning evidence, paragraph 4.26](https://www.waikatodistrict.govt.nz/docs/default-source/your-council/plans-policies-and-bylaws/plans/district-plan-review/hearings/hearing-10/submitter-evidence/ports-of-auckland-evidence-mark-arbuthnot-hearing-10.pdf#page=16)
  describes the four-storey apartments facing the industrial area.
* [Sto on EBOSS](https://www.eboss.co.nz/ebossnow/sto-exterior-render-aged-healthcare-building-low-maintenance)
  shows the pale render, horizontal bands, paired openings and recessed
  balconies around the village. In its aerial view this long block is
  the row behind the main entrance with four projecting wings and the
  taller return on the left. The room sequence, rail profiles, materials
  and exact colours are estimates. No third-party photographs are shipped.
* LINZ NZ Building Outlines, NZ Addresses and Auckland Council 2024–25
  urban photography via Toitū Te Whenua, CC BY 4.0. The existing detail
  sheet distinguishes muted brown pitches, dark inner decks, clipped
  corners and the triangles below the rear of each tall wing.
* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T), tile
  [BA32 4315](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4315.laz).
  Underlying dataset copyright Regional Software Holdings Limited,
  provided by the Ministry for the Environment, RSHL and Toitū Te Whenua
  Land Information New Zealand under CC BY 4.0. Coordinates use NZTM2000
  and NZVD2016.

## Geometry

Work in a rotated frame along the spine, metres above the archived
34.5 m base. Use single class 6 returns on lines 2391, 2491 and 2492.
Quarter-metre bins at the 65th percentile suppress wall hits. At the
four low rear decks, separating the upper and lower returns along
45-degree edges gives apices near (33.15,48.15), (91.45,48.35),
(159.40,48.85) and (217.65,49.10). The deck medians step from 2.23 m
to 3.22 m to 4.16 m. The low west end and the east return above
the service area are separate surfaces.

Each main wing meets the spine at a valley. The robust plane fits
give rises of 0.505–0.514 m per horizontal metre on the steep bands,
then a flat inner roof at 13.92 m, 14.84 m or 15.87 m. The eastern
horseshoe reaches 17.03 m. Repeated returns near 4, 7, 10 and 13 m
support another exposed storey there, falling back to four levels
where the grade rises towards the east. The exact transition and
ground-floor layout remain uncertain.

The south-east diagonal releases 67.115 m² from a square corner over
an open area. The removed portion contains 102 ground returns and
one high building hit on the three fitting lines, then 93 ground
returns and one high building hit on line 2392.

Three further projections facing the approaches are light-framed
covers. The Auckland 2024–25 7.5 cm image BA32_1000_4315 shows dark
centres, pale borders and parking or pavement in front of them.
The first high returns are set back 1.2–1.7 m. Move the walls back
to those eave lines and keep the covers at heights of 2.83, 2.86
and 3.82 m above base. This releases 14.52 m² under the covers.
The glazing, frame details and exact positions of the lights behind
them are inferred. No entrance is mapped here, and the wall remains
solid. The survey suggests the true glazing could be another 0.2–0.7 m
inside the high eave.

The old plan stays
available through `previousTerrace`. Replacement requires the matching
source fields and checked archived vertex range. The signed mesh has
437 triangles and 108 perimeter edges. Intersections are noded before
packing so both sides of each vertical step share horizontal positions.

## Replay

Use the [local elevation cache](street-surveys.py), Python with NumPy,
rasterio, laspy and lazrs, and Shapely 2.2.0 with GEOS 3.14.1 for the
exact triangulation order. The replay rebuilds all facets from the stored
measured cuts in `abbotts-roof.py` and checks the signed data.

```sh
node test/abbotts.mjs
python3 scripts/auckland/abbotts.py /path/to/surveys /path/to/BA32_4315.laz
```

Measure the highest actual mesh intersection at least 65 cm inside
the revised walls. Both comparisons include the low rear roofs and
retain all test points. The second comparison takes all single
building returns from the reserved flight line, including wall and
parapet strikes. The DSM incorporates the same flight. These checks
measure surface agreement within one campaign and cannot establish
the exact appearance of each flat.

| Controls | Walking MAE, m | Block MAE, m | Packed MAE, m |
| --- | --- | --- | --- |
| 7,425 DSM cells | 3.037 → 0.242 | 3.037 → 0.242 | 3.046 → 0.243 |
| 56,066 points on line 2392 | 3.381 → 0.518 | 3.381 → 0.517 | 3.391 → 0.517 |

Revised walking median error is 7.3 cm on the DSM and 8.8 cm on
reserved returns. The 95th percentiles are 0.651 m and 2.92 m.
Walking and packed heights agree within 9.2 cm for 99% of laser
probes. Two grid rays and 30 laser points differ by more than 15 cm
between those meshes. All are within 13 mm horizontally of a vertical
step, where AKV2 rounding to 1/32 m can switch a ray between decks
up to 9.5 m apart. No walking-to-block difference exceeds 15 cm.

Check the three covers separately at least 15 cm inside the released
areas. There are 21 ground points on the fitting lines and 25 on
line 2392. Four high class 6 returns on the fitting lines and five
on line 2392 fall within 35 cm of the revised outline. For the 44
single building returns on line 2392 the median walking error is
5.5 cm, the 90th percentile is 33 cm and the mean is 41 cm.

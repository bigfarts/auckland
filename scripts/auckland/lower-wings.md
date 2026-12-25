# Low wings beside tall buildings

The height audit compares the roof actually drawn to the Auckland 2024
surface. On the pre-edit survey (`6bcc79da`), seven tall, non-landmark
LINZ records with a simple model and supported survey had walking medians
at least 12 m above that surface. Four display the exact flat fallback
from `buildings.py`, `round(31.3 × levels)` decimetres. The other three
involve high returns. A large residual is a review queue, never an
instruction to shorten the building. A late completion, a crane, a
porch, a separate footprint or a displaced upper return can give
similar numbers.

Use the pre-edit inputs from [the mesh audit](mesh-heights.md) and
[building_ways.py](building_ways.py). This joins intersecting OSM
building ways to the candidate LINZ outlines, reporting both the
fraction of each outline covered and its share of the way. The optional
`--clouds` (laspy, lazrs and SciPy) also reproduces the Customs and Gore
Street roof fits.

```sh
python3 scripts/auckland/lower-wings.py "$WORK/review.csv" "$ATLAS/pages.jsonl" "$WORK/ways.gz" --clouds "$CLOUDS"
node test/lower-wings.mjs
```

The inputs must share a revision. A new draw after correction may
exclude these former tall candidates. Reuse the same sites for paired
ray measurements when the plan stamp is unchanged. Distances to these
data report survey agreement, not independent validation.

## Customs Street East, 67

OpenStreetMap contributors, way [154089905](https://www.openstreetmap.org/way/154089905/history/7)
(31 March 2026), identify a 16-storey hotel at this address. The
[hotel](https://so-hotels.com/en/auckland/) and
[Heart of the City](https://heartofthecity.co.nz/hotels/so-auckland)
also identify the site. LINZ 3972876 holds the address and covers 68%
of the mapped complex. Its 68.2 m top agrees with the surveyed median.
The neighbouring 224 m² LINZ 3972874 lies 96.8% within the same way but
accounts for just 25.7% of it. The 16-storey fallback had spread onto
this whole western wing.

The [north](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3504.laz)
and [south](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3604.laz)
tiles of the Auckland 2024 survey have 1,167 class 6 points at least
40 cm inside this outline. Only 38 exceed 25 m. Four intervals measured
south from the Customs Street end give the following NZVD2016 heights.

| Interval (m) | Returns | Median (m) |
| --- | ---: | ---: |
| 0–2.1 | 70 | 13.125 |
| 2.6–11.9 | 330 | 19.325 |
| 12.5–19.7 | 169 | 16.882 |
| 20.4–29.5 | 526 | 19.269 |

The two upper runs use the shared plane fitted to 852 returns from
18 to 20 m. Its median absolute residual is 2.1 cm and P90 is 6.0 cm.
The terrace is level at 16.9 m and the low street end at 13.1 m.
Window rows, how far the roofs return at the edges, the centre recess
and the surfaces below these runs are inferred. The archive shape,
ground collisions, title and neighbouring tower remain unchanged.

On 160 matching interior DSM cells, mean absolute difference fell
from 34.16 to 1.31 m across all three meshes. The median fell from
34.35 m to 0.03 m. Returns near the tower still affect this comparison.
The largest near-to-skyline change was 1 mm. Details such as guessed
roof plant or a projecting balcony no longer cross the fitted surfaces.
The test checks the two 3D roof runs, terrace and ledge, street access,
unchanged plan and title, and refusal to act when the plan, anchor
tower, storeys or supplemental roof are revised.

## Wellesley Centre, 44–52 Wellesley Street West

OpenStreetMap [130501842 v6](https://www.openstreetmap.org/way/130501842/history/6)
spans both LINZ 3972612 and 3972626. They cover 40.0% and 59.7% of that
way. The twelve levels belong to the office tower. A uniform 37.6 m
extrusion wrongly repeated them across the western and southern wing.
The Auckland 2024 DSM puts the main podium roof at 32.4 m NZVD2016,
the rear section at 37.2 m and a narrow return next to Wellesley Court
at about 49.5 m. The two higher plates over 3972626 reach 65.3 m and
71.6 m. The short glazed entrance projection reaches 35.4 m.

The [Shop 2A listing](https://www.realestate.co.nz/42222155/commercial/lease/shop-2a-44-52-wellesley-street-west-auckland-central)
shows the corner, ten horizontal office rows, the vertical core,
stepping canopy, suspension rods, entrance projection and corner sign.
The plan shows three shops along Mayoral Drive, with a solid return.
The [Level 12 office](https://property.jll.nz/office-lease/auckland-central/suite-12a-44-52-wellesley-street-w-93675)
also shows the window bands. The model uses these broad proportions,
the current mapped tenant records and the public building title.
Exact shop divisions, smaller fixtures, ground-floor interiors, back
walls and room layouts are interpretations.

The 2021 [roof way 1009844598](https://www.openstreetmap.org/way/1009844598/history/1)
and the separate 2022 office wall share a boundary. The old 627.8 m²
LINZ outline included the canopy along Wellesley. It blocked 31 m
of [the 2025 footway](https://www.openstreetmap.org/way/1444393597)
in the scene. The revised solid is 477.2 m². Of the 150.6 m² outside
the wall, 126.1 m² also lies inside the separately mapped roof.
The canopy follows the outer survey edge and wraps to
[the Mayoral Drive walk](https://www.openstreetmap.org/way/1444393598).
This deliberate roof versus wall distinction will reduce the raw
footprint intersection score. Both plans, both footways in the street
archive and all tower plates must match before the correction applies.
The map and ground collisions now use the shopfront line.

## Nelson Street and Warimu Place

LINZ 3922709 contains both 118 Nelson Street and 7 Warimu Place.
OSM [291058273](https://www.openstreetmap.org/way/291058273/history/3)
and [291058291](https://www.openstreetmap.org/way/291058291/history/3)
occupy 64.5% and 30.9% of that plan. The former has an eight-level
hostel tag from 2025. The [Nelson Street listing](https://www.bayleys.co.nz/listings/commercial/auckland/auckland/118-nelson-street-auckland-4107347)
shows a basement that emerges as the footpath drops, with two main
rows and a dark pitched roof. The ground rises from about 43 to 47 m.
The 2024 DSM supports two joined roof runs, with eave 50.9 m and
peaks 53.8 and 53.6 m. The archive had placed a level roof over
both addresses at 70 m. The model keeps a shared plan and avoids
extending a trading name to the adjoining address. The newer tag
alone cannot establish the current number of internal levels.

The raised entry, basement openings and two rows of divided windows
follow the Nelson Street photograph. Around the Warimu Place forecourt
the minimum wall grades on six returns are 45.70 to 47.45 m, above
the 45.26 m lower sill. These slopes receive one row above 48.66 m.
Both return entrance edges still use the grade-aware door layout.

The roof rises more steeply at the Nelson Street eave. Median rise
per metre of inset in the 0.6–1.2 and 1.2–1.8 m strips was 1.19 and
1.12 m respectively. The model limits the roof to a slope of 1.14
there. At the 37 paired cell centres within 2 m of this edge, the
mean absolute DSM residual falls from 30.3 to 14.0 cm. The extra
plane applies only to registered pitch records and supporting edges
that leave the entire plan on the inside. Both mesh generation and
height queries use the same limit.

## 9 Gore Street

OSM [154089917 v4](https://www.openstreetmap.org/way/154089917/history/4)
describes a three-storey car park. The LINZ plan 3973177 covers 74%
of the way. Two LINZ points at number 9, a [street entrance](https://property.jll.nz/retail-lease/auckland-central/9-gore-street-27775)
and [upper-floor offices](https://property.jll.nz/office-lease/auckland-central/level-1-2-9-gore-street-mlnzl0002809)
with an [exposed roof](https://property.jll.nz/office-lease/auckland-central/level-2-9-gore-street-31121)
support three commercial levels here. The use is inferred. We omit the
car-park title on this fragment without assigning a current occupant.

The [ground-floor photograph](https://property.jll.nz/office-lease/auckland-central/ground-9-gore-street-mlnzl0017063)
shows white masonry, a large display and a dark address plate on the
right pier. The paired stair flights, opening sizes and upper windows
are estimates. The flights at both buildings stay inside the footprint.
The scene retains solid building collision at the property line.

Of 1,565 class 6 points at least 40 cm inside the plan, 1,272 lie
between 14 and 19.25 m NZVD2016. High returns from scan 2241 remain
near the adjoining tower. The robust fit to the main roof uses a
hipped shape. Median absolute residual before quantization is 2.68 cm
and P90 is 21.6 cm. The scene stores eave 15.3 m and ridge 18.9 m.
The high returns still inflate the DSM error on this small roof.

## Paired check of the four central plans

Run `node test/podium-wings.mjs`. The test verifies the full source
records, map, title and tenant labels, signs of revised survey data,
and 26 roof controls against close, mid and combined skyline geometry.
It also checks the approach to all three flights from mapped footways,
the rendered tread heights at two distances and the uphill window sills.
On both footways, 286 centre samples have at least 2.93 m clear below
the first overhead surface at all four detail levels. The previous
solid contained 157 points at 20 cm spacing. Both shoulders are free.

The paired survey check holds **every** original 1 m cell centre
at least 65 cm inside the original plan constant, even under awnings.
The measurements below use metres. Maximum jump compares the walking
and distant meshes. The maximum across any two tiers is 104 mm at a
narrow ridge cap. These are errors against the fitting data.

| LINZ | Cells | Old mean absolute error | New mean absolute error | New median | Old max jump | New max jump |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3972612 | 366 | 28.27 | 1.02 | 0.062 | 1.676 | 0 |
| 3972626 | 556 | 1.73 | 1.07 | 0.083 | 41.065 | 0 |
| 3922709 | 945 | 17.41 | 0.28 | 0.208 | 1.383 | 0.055 |
| 3973177 | 265 | 20.04 | 3.20 | 0.064 | 0.021 | 0.049 |
| Combined | 2,132 | 15.51 | 0.98 | 0.109 | 41.065 | 0.055 |

To replay selected IDs, set `ORIGINAL` to the prior `pages.jsonl` or
`pages.jsonl.gz`, `OWNER` to the owner file at the revision being
tested and `ELEVATION` as in [the mesh audit](mesh-heights.md).
For the baseline use the original file for both roles. Keep the same
probe order when reading back the corresponding mesh results.

```sh
set -- 3972612 3972626 3922709 3973177
python3 scripts/auckland/mesh-replay.py "$ORIGINAL" "$ELEVATION" "$@" --current "$OWNER" > "$WORK/points.jsonl"
node scripts/auckland/mesh-heights.mjs "$WORK/points.jsonl" > "$WORK/hits.jsonl"
python3 scripts/auckland/mesh-replay.py "$ORIGINAL" "$ELEVATION" "$@" --current "$OWNER" --result "$WORK/hits.jsonl"
```

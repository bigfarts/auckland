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
`--clouds` (laspy and lazrs) also reproduces the Customs Street roof fit.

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

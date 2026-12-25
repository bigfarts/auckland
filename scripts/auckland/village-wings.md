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

## Cafe terrace and drop-off

The separate inferred house −169263485759 is the front terrace.
The 2024–25 image on BA32_1000_4315 shows the pale tiled surface,
furniture and four pier caps. The Sto photograph facing the pond
shows the open gallery, balusters, doors and piers. The slab now
meets three actual segments of 3971014. Its 201.44 m² cafe wing
encloses the old 115.26 m² survey rectangle. The new profile
preserves the old ID and datum. The measured upper slab is 5.74 m
above the main building datum, 6.04 m above the terrace datum.
Laser medians on the lower gallery rim are 2.63 and 2.64 m above
the main datum. The model uses 2.66 m at the walking surface.
A linear fit to four groups of raised cap returns gives a pier
interval of 6.204 m.

The recess behind the piers, openings, slab thickness, finish and
furniture shapes are estimates. The dividers stay at every distance.
Only the closer levels show the lower furniture. The movable shade
in the photograph is omitted. The gallery is open on the ground
floor with solid posts. The upper decks are exterior geometry.

The old shed 3970141 lies over the arrival drive. The 2024–25
image shows asphalt and parked vehicles. There are 645 returns
35 cm or more inside that old outline, including 338 ground
returns and zero building returns. The highest return there is
37.066 m, well below the former 38.30 m roof. The removal requires
the old survey row, the same mapped service lane, the adjoining
plans and the address context within five metres. The packed
page separately checks its size and original position checksums.
This change leaves mapped surfaces, parking and planting unchanged.

Run this additional check with the 4315 point cloud linked above.

```sh
node test/village-terrace.mjs
python scripts/auckland/village-terrace.py CL2_BA32_2024_1000_4315.laz
```

Both flight lines informed this terrace fit. These measurements
report same-survey consistency. They are separate from the reserved
main roof controls above. All single class 6 returns 35 cm or more
inside the corresponding footprint count, including returns on
rails and furniture. On 1,759 common rays the absolute error
decreases by over 10 cm on 1,226 walking rays and increases by
over 10 cm on 111. The face counts below include the new
garden beyond the cafe. This original footprint accounts for
1,858 walking and 696 block triangles before adding that wing.

| Mean absolute error in metres | Walking | Block | Packed |
| --- | --- | --- | --- |
| Original, 1,759 rays | 0.314 | 0.314 | 0.311 |
| Revised, same rays | 0.105 | 0.115 | 0.121 |
| Full revised deck, 2,734 rays | 0.148 | 0.156 | 0.163 |

## Arrival paving and palms

The area survey omits the middle of the turning space. The two
signed service ways have a nominal 3.81 m width, well short of
the open drive under the canopy. The new surface uses the
2024–25 verticals to connect four old parking polygons. This
supersedes the earlier unchanged paving at the former shed.
The garden island, the walk at the cafe and the connection to the
southwest wing use the same contours on the near and distant masks.
The pavement changes require the original adjacent plans, service
lanes, paths, address context and four unmodified lot polygons.

The camera remains above the existing terrain. The slope beside
the east end is real. Near the path the surveyed ground rises by
about 1.6 m over three metres. Under the planted edge the ground
returns are sparse. The individual paving joints, surface wear,
rule widths and kerb transitions are estimates. The 25 white and
two amber rules describe the visible dividers. No restriction or
vehicle occupancy was inferred. The two yellow dividers in the
walking view are fitted to the actual terrain triangles. The
distant view draws their centrelines in the drive mask.

The five palms retain the source peak IDs and archived heights.
Sto's entrance view and the native imagery support the plume-like
frond shape. No species is asserted. Above 68% of each local
crown height, 1,838 class 5 returns support the five spread
radii of 2.64 to 3.40 m. Shaft positions use a compact cluster in
each flight line below 56% of the local tree height. Four agree
within 18 cm between flight lines. The western tree at cell
6929,3840 retains its original position. Its sparse shaft hits
are marked as noise. Both lines contribute to these measurements.

```sh
node test/village-drive.mjs
node test/vegetation-palms.mjs
python scripts/auckland/village-drive.py CL2_BA32_2024_1000_4315.laz CL2_BA32_2024_1000_4215.laz --cache /path/to/chips
node scripts/auckland/canopy-changes.mjs --cells=5_3 --dry
```

The optional image check uses two 512-pixel chips and the header
of the [LINZ 7.5 cm image](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_4315.tiff).
Add `--fetch` to fill missing chips using `architecture-appearance.py`.
The check compares each line with parallel transects three pixels
away, allowing 1.5 pixels for centre alignment. Of the 25 white
rules, 24 have a mean brightness advantage above 20 on the 8-bit
scale. The partly obscured southwest separator has 7.3. Both
yellow rules have a red-green versus blue contrast gain above 12.
These are source alignment checks on the imagery used for tracing.

## Upper garden above the bowling green approach

The 201.44 m² cafe adjoins another 845.28 m² of upper terrace.
The supplement follows the three short adjoining walls and
terminates on the diagonal eastern wing. The registered plan totals
1,046.72 m², with unchanged ID, original source footprint, access
lane and addresses. All three meshes share the terrace edge. The
walking surface of the upper garden is exterior scenery. The lower
arcade remains open beside the paved court and the path round the
bowling green. The sloping western lip is solid.

The 2024–25 vertical imagery and laser line 2492 locate the broken
perimeter, green panels, screen runs, groups of furniture and 14
pier caps. The additional perimeter was checked on line 2392. Its
139 cap hits have median centres within 36 cm of their assigned
posts. The largest median height difference is 6.4 cm. The 31
hits on the slope have a 5.7 cm median absolute error. Under the
middle bays the open floor carries 63 hits beyond the edge. Exact
wall setbacks, windows, column sections, handrails, the continuation
into deep shadow and movable objects are estimates.

The elevated surface was partly classified as vegetation. Of the
2,597 single class 5 returns on the reserved line, 2,289 lie
between 5.59 m and 5.84 m over the main datum. The exterior
surface is green in parts of the photo, with little evidence for
tree crowns. The revised footprint rules out four false stems.
Two more are explicitly rejected at their original cells and
heights while the gallery registration is current. The latter
would otherwise shift onto the path. Lower plantings in the
border follow 13 measured clusters at ground level. The forms
and number of individual plants within each group are estimated.

```sh
node test/village-terrace.mjs
node test/village-drive.mjs
python scripts/auckland/village-terrace.py CL2_BA32_2024_1000_4315.laz CL2_BA32_2024_1000_4215.laz
```

The extra replay uses every single return except noise classes
7 and 18 at least 35 cm inside the new wing on flight 2392. It
retains 120 observations below 3 m and 103 above 7.1 m. The line
is a check of new geometry within one campaign. Both lines had
already informed the shared cafe height. The original archive
covers none of these 6,248 rays in any of the three meshes.

| Absolute error, 6,248 new rays | Walking | Block | Packed |
| --- | --- | --- | --- |
| Mean, m | 0.305 | 0.304 | 0.301 |
| Median, m | 0.041 | 0.041 | 0.036 |
| 95th percentile, m | 1.016 | 1.016 | 1.011 |

The cafe and upper garden together use 5,922 walking and 2,282
block triangles, compared with 7,244 and 82 on the original
inferred house at this revision. The two signatures for the old
shed and arrival paving now refer to the expanded ring. The latter
also checks the footpath beside the new ground paving. The walk
test samples the arcade, 1,711 points along that path, all 18
pier centres and the area of the upward-facing surface including
the green panels. Regenerate the 5_3 canopy corrections after
changing the footprint or its registered planting.

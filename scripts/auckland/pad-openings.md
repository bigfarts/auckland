# Garage approaches measured across the paving

The layout planner ordinarily chooses a single or double opening on a
house and fills most of the end wall of a detached garage. On some lots
this puts the shutter, the sides of the drive and the gate across grass
or a neighbouring garden. This pass adjusts eight integral garages and
14 detached openings on 18 sheets. Fifteen openings are narrower, two
are wider and five move along the same wall at the original width.
Every site already had a simulated drive from the shutter to a street.

## Survey

The [layout scan](width-rows.mjs) uses the existing building and access
planners. It reserves a 54 m margin inside the sheet and protects recorded
entrances, manually surveyed walls, commercial uses, lane connections,
[existing garage records](entry-bays.md), measured walks and other access
edits. It excludes the [outline audit](outline-audit.md) discrepancies
and low-support records. In the survey snapshot, 13,326 ordinary integral
approaches qualified. Of 37,706 detached openings examined, 9,047 had
eligible approaches. The scan also retained 290 existing driveway
registrations as protected references. They cannot receive revised widths.

The [fit](width_survey.py) uses the local 60 cm aerial tiles and both
2024 [LiDAR grids](street-surveys.md). It reserves one fifth of the cells
on each grid first. Search across the wall for a hard surface between
vegetated shoulders. Compare the inner and outer sections of a drive and
require mineral colour just inside both edges. Check low surface returns
along the approach and sustained elevated returns inside the building
over the first four metres of parking depth. Width estimates on this
grid are approximate, particularly for drives parallel to the pixel rows.

Of 82 proposals, 78 passed the initial geometry checks. Native imagery
review covered the 68 highest scoring proposals. Reject parking courts,
oblique or obscured approaches, competing tracks, possible shelters and
cases where a narrow strip opens into a much wider apron at the house.
The [review table](pad-review.json) records the retained measurements,
source tiles and interpretation. A site with a station difference over
0.58 m between the coarse and native readings was also excluded.

* Each section is a triple in metres. The first value measures distance
  out from the wall. The other two give the visible left and right limits
  of the private approach, relative to the centre of the original shutter
  and looking towards the house. A pair of wheel tracks uses the outer
  edges. In regional coordinates, positive station runs along
  `[normalZ, -normalX]`.
* The nearer `edge` reading locates the centre, rounded to 5 cm for
  placement and constrained by the original wall. The fine increment
  keeps adjacent parts aligned. It does not indicate survey precision.
  Retain a 2.65 m or 4.92 m opening class consistent with the surveyed
  pad. The street and vehicle planners refit the entrance strip, fence
  and kerb opening from that location.
* The `check` reading measures a second section, generally 4.5 m out.
  It is held out of the numerical fit. One site has no second reading
  because the left edge disappears beneath foliage.

## Approach surfaces

The material of an inferred driveway used to depend on the position of
the garage sill. Moving a shutter could change plain grey paving to red
bricks. For the reviewed drives, keep the original sill as the seed for
joint spacing. Keep both the existing setback for parcel hedges and the
clearance required by the fitted drive. A narrower approach can expose
lawn in front of a fence without establishing that a hedge grew there.

The review table records `paving`, the interval in metres out from the
original sill for reading the approach colour. These intervals avoid
parked vehicles, public paths and the main roof shadows in the native
photos. Ignore the outer 24 cm on each side, turf, cells with strong
colour and returns outside −0.40 to +0.44 m above the terrain. On the
60 cm grid, `light` is the nearest integer to median brightness
(0.29 R + 0.60 G + 0.11 B) over those pixels, excluding the reserved
fifth. The same low-height filter applies to both subsets.

* Approximate 21 of the neutral runs with jointed concrete. Use the
  existing wear channel to darken it by 0.3 mask units for each level
  below 187, up to the existing limit of 22 for dark paving. Full joint
  coverage remains 44. One dark, apparently continuous surface has a
  level of 97 and uses the sealed finish. The generated table encodes
  this choice with a negative sign.
* Two native windows show paired tracks with a grass strip between them.
  Their `grass` fields give the start, end, width and lateral offset in
  metres relative to the fitted centre. Withhold that centre strip when
  sampling colour. Only the visible lengths of grass are painted.
* The fit uses 504 pixels. At the 21 sites with reserved samples, the
  mean absolute difference between the fit and the median of the
  reserved samples is 3.3 levels out of 255 (131 pixels). Wheel tracks
  are the least certain readings. One has four fitting pixels, another
  has no reserved pixels. The photographs cannot confirm the concrete
  mix, weathering, joint locations or precise colour under daylight.

## Verification and limits

For the 21 second sections, mean absolute driveway centre error falls
from 0.71 m to 0.12 m. Mean absolute error across the two edges falls
from 1.06 m to 0.22 m. The original and revised measurements project
the actual drive width and angle onto each section. On the reserved
60 cm cells the share of the simulated strip with a grey paving response
rises from 233/343 to 244/286. Along revised drives 95/98 height samples
are near the ground. Behind their openings 49/53 are elevated within
the mapped plan.

These checks concern the approach. The aerial photographs cannot establish
door dimensions, colour, leaf count, height or exact enclosure. Wall
styles and finishes remain independent of the driveway survey. Shadows, trees, parked cars
and the offset from a roof edge to the actual wall limit precision. The
two image scales and the review sections use the same acquisition, and
the complete images were visible during site selection. The error figures
apply to the reviewed sites only.

The [mesh checks](../../test/pad-clearance.mjs) test the live drive
and pedestrian paths against buildings, boundary screens, surveyed
obstructions and other approaches. The pedestrian doorway, stairs and
walk must remain identical. Test aperture visibility and the walkable
lip at both near mesh levels and compare the complete distant shell
before and after. The runtime verifies the original stamp and refits
the grade and position. Registered openings retain priority.

## Replay

Use Node.js and Python with NumPy, OpenCV, Rasterio, Pillow and Shapely 2.
Set `OUTLINES` to the directory containing the audit's `bad.json` and
`empty.json`, `SURVEY` to the region's DSM and DEM cache and `WORK` to
a temporary directory. The released table can be rebuilt offline.

```sh
node scripts/auckland/width-rows.mjs "$OUTLINES" > "$WORK/houses.jsonl"
node scripts/auckland/width-rows.mjs "$OUTLINES" --detached > "$WORK/sheds.jsonl"
python3 scripts/auckland/width_survey.py "$WORK/houses.jsonl" "$SURVEY" "$WORK/house-fits.jsonl"
python3 scripts/auckland/width_survey.py "$WORK/sheds.jsonl" "$SURVEY" "$WORK/shed-fits.jsonl"
node scripts/auckland/register-pad-openings.mjs "$WORK/house-fits.jsonl" "$WORK/shed-fits.jsonl" \
  "$WORK/width-data.js" scripts/auckland/pad-review.json "$WORK/pages.json" "$WORK/selected.json"
cmp "$WORK/width-data.js" src/auckland/architecture-width-data.js
cmp "$WORK/pages.json" test/pad-pages.json
python3 scripts/auckland/width_survey.py "$WORK/selected.json" "$SURVEY" --verify-only
python3 test/pad-survey.py
node test/pad-openings.mjs
```

For optional image inspection run the following after the survey. The
second command reads public native GeoTIFF windows. Red marks the original
opening and cyan the trial. The 360 × 320 view uses 21/360 m per pixel.
The old shutter centre lies at (180, 130) and the drive runs downwards.
Keep the images out of the published files.

```sh
node scripts/auckland/register-pad-openings.mjs "$WORK/house-fits.jsonl" "$WORK/shed-fits.jsonl" \
  "$WORK/trials.json" --discover
python3 scripts/auckland/pad_images.py "$WORK/trials.json" "$WORK/native"
```

Auckland Council [2024–25 urban aerial photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
Auckland 2024 LiDAR terrain and surface models and New Zealand Building
Outlines from Toitū Te Whenua LINZ, CC BY 4.0. Contains © OpenStreetMap
contributors. The derived tables are available under ODbL 1.0.
See [source credits](../../public/credits.txt).

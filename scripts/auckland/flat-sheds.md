# Detached garage and shed roofs

The revised survey corrects heights on 87 existing outbuildings across
75 sheets. The first pass covered 67 four-sided outbuildings on 60
sheets. An original high roof return could produce a large gable
on a small shed. The later fallback reduced the steepest ridges. The
remaining problem includes moderate, narrow gables and eaves that are
still too low. The surface and roof colour at the reviewed sites support
a low, approximately level envelope.

The [fit](flat_sheds.py) uses the 2024 Auckland 1 m terrain and surface
grids and 2024–25 urban imagery at 60 cm. The first pass required a
near-rectangular four-sided plan, a clear address buffer and one storey. Require
low relief, little vegetation and a shallow fitted slope. The median
interior height, rounded to decimetres, supplies the new level. Retain
the original footprint, base grade, wall palette and openings. A small
fall for drainage, parapet and roof material cannot be established at
this spacing. A low plane does not establish whether a structure is
open. Existing carports, registered entrances and measured service uses
are left alone.

Hold aside the cells where `(3 * column + row) % 5 === 0` when estimating
slope and height. The [registration](register-flat-sheds.mjs) checks each
of those cells against both the previous roof, including its applicable
steep-gable fallback, and the proposed height. It also tests the doors,
grade and service openings. The packed panorama must have one exact
contiguous match for the old building positions and no prior replacement.
A visual review removed six ambiguous or obscured plans. Across those
178 check points, mean absolute height error falls from 0.823 m to
0.058 m. These points participate in acceptance. They do not estimate
the error of the entire city.

The [reference file](flat-shed-references.json) gives sheet, ID, original
wall and peak and new height in decimetres, number of fit cells, tilt in
millimetres per metre, fit error in millimetres, check points and summed
absolute errors before and after in millimetres. A point is a column
and row on the 1 m grid of that walking sheet, then the NZVD2016
surface height in millimetres. Add 0.5 m to each grid index for its centre.

The walking worker checks the plan and earlier level signature. The
panorama checks its own original position checksum before adjusting only
the vertical coordinates and texture spacing. The low plane takes
precedence over the old generic pitch limit. A changed source, measured
roof or occupied replacement keeps its own geometry.

## Additional low roofs

The next review covers two gabled roofs with angular returns and 18
roofs represented by a single, steeply tilted plane. These 20 records
cover 19 sheets. All retain their original walls in plan, opening
positions and site use. No cylindrical structure was treated as a shed.
The [outline review](court-roofs.md#review-of-the-outline-exceptions)
had already found the small plan differences inconclusive. A separate
check of near-round ancillary structures found low crowns as well as
dense vegetation and taller structures. A low central return alone cannot
identify a shed, tank or roof shape.

The extra cases require a positive LINZ ID, one floor, a longest edge of
at least 4.16 m and a width of at least 2.51 m. For the angular returns
also require at least 62% fill of the oriented rectangle, circularity
no higher than 0.82 and no side below 29 cm. The new level must sit at
least 80 cm below the old peak. Reject the new candidates if any fit or
acceptance sample differs by more than 30 cm. Check the 2024–25 aerial
imagery for a separate roof at the same location. Omit adjoining plans,
unclear roof surfaces, heavy shadows and uncertain uses. Preserve
existing eave measurements and registered openings. Two of the original
67 garages acquired paired storage doors later in the survey. Replay
their original inferred opening, then check the signed storage opening
against the revised height and ground.

For these additional records use `(3 * column + row) % 5` to allocate
groups 1–3 to the fit (187 samples) and group 0 to acceptance. Group 4 is absent
from the discovery output and evaluated during replay of the reviewed
list. The optional final array in each reference row records the former
roof style, the group 4 points and the two summed errors on them.
The original 67 reference rows are unchanged.

| Additional records | Cells | Mean absolute error before | After |
| --- | ---: | ---: | ---: |
| Acceptance | 61 | 46.3 cm | 6.2 cm |
| Group 4, single slopes | 58 | 43.0 cm | 7.7 cm |
| Group 4, angular gables | 5 | 117.9 cm | 7.2 cm |

All 20 improve on mean group 4 error. The two angular gables had
previously appeared in a preliminary shape screen that used more cells.
The single slopes are the fresh comparison. The samples within a roof
are correlated. One group 4 sample at 4252298 is still 1.152 m above
the revised level. An approximately level roof cannot reproduce local
projections, shallow falls or vegetation in the surface grid.

## Replay

Use the [regional survey cache](street-surveys.md) and the Python
environment in the [footprint review](renewed-sites.md). From the project
root, set WORK to a new scratch folder and SURVEY to the grid cache.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/flat_sheds.py "$WORK" "$SURVEY"
node scripts/auckland/architecture-eaves.mjs flat-sheds . "$WORK"
cmp "$WORK/architecture-flat-shed-data.js" src/auckland/architecture-flat-shed-data.js
cmp "$WORK/flat-shed-references.json" scripts/auckland/flat-shed-references.json
node test/flat-sheds.mjs
node test/architecture-eaves.mjs
```

The optional `--discover` switch on both survey commands scans a broader
pool for review, without the published selection. It writes only under
WORK. Check the proposed locations visually before accepting changes.

See the [viewer credits](../../public/credits.txt) for Auckland Council
aerial imagery, LINZ and Auckland Council surface and terrain grids
and source footprint licences.

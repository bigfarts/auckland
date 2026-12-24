# Detached garage and shed roofs

This is a height correction for 67 existing four-sided outbuildings on
60 sheets. An original high roof return could produce a large gable
on a small shed. The later fallback reduced the steepest ridges. The
remaining problem includes moderate, narrow gables and eaves that are
still too low. The surface and roof colour at the reviewed sites support
a low, approximately level envelope.

The [fit](flat_sheds.py) uses the 2024 Auckland 1 m terrain and surface
grids and 2024–25 urban imagery at 60 cm. Each accepted plan has four
near-rectangular sides, a clear address buffer and one storey. Require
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
A visual review removed six ambiguous or obscured plans. Across the final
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

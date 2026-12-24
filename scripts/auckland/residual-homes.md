# Residential roof returns in gaps between mapped buildings

82 reconstructed houses occupy about 12,391 m² on 35 walking sheets.
The same plans are used for collision, entrances, the three walking
mesh distances and the packed city. Additions include four roofs along
Ascent Street and three each along Rongomai Street and Drumnaconagher
Road. The [mapped replacements and additions](renewed-sites.md) remain
unchanged. None of the earlier plans are removed here.

## What the surveys can establish

An address on open ground can represent a future dwelling, a driveway
or part of another development. The [survey](residual_homes.py) uses
an address only to select a window. It compares the 2024 Auckland
ground and surface grids with the 60 cm aerial tiles already used by
the viewer. The [regional raster selection](street-surveys.md) has
coverage gaps. All 56 m windows must have complete elevation samples.
Existing active footprints and nearby eligible closed residential ways
exclude a site. They never supply an edge of the new plan.

* Several elevation and colour masks offer initial rectangles. A joint
  fit refines the four edges along two perpendicular axes, allowing
  modest variations in the measured orientation. Every side needs
  both an optical edge and a surface drop. A consistent interior roof
  tone, smoothly varying elevations, plausible storey heights and
  limited terrain slope reduce false positives from trees and slopes.
* One spatially interleaved fifth of interior cells is excluded from
  plane fitting. The [roof solver](replacement_sites.py) estimates a
  flat, hipped, gabled or single-slope roof. The check cells participate
  in acceptance. Mean absolute height error for the retained homes was
  approximately 0.177 m on 1,953 check cells. This describes a selected
  set of simple returns.
* The program resolves repeated prompts on the same roof, rejects
  competing rectangles and checks approaches, roads, parcel guides and
  other mapped objects. The accepted polygons were also inspected over
  aerial crops. Two otherwise suitable sites conflicted with trees in
  the packed city and were left out.
* The [registration step](register-residual.mjs) checks the inventory
  after mapped corrections and the packed position checksum. It uses
  local age estimates except for seven plans in groups of at least
  three nearby additions with no positive historical footprint within
  60 m. Those groups use contemporary house styling.
* The 11 single-storey, 69 two-storey and two three-storey plans are
  estimates. An address count cannot establish legal units. Roof edges
  may include eaves. The fit cannot distinguish a partly obscured
  extension, renovation or construction date. Façades, thresholds,
  finishes and boundary details remain approximations.

## Independent geometry check

The [control run](residual_homes.py) reserves a separate sample of 110
sheets outside the LINZ calibration split. It draws up to 13 simple
near-rectangular active LINZ plans per sheet with interior address points
and withholds each footprint from the fitter. Only its address selects
the window. Neighbour tests omit that one plan. The unchanged fit and
edge thresholds passed 157 of 1,222 usable windows from 1,248 prompts.
The comparison precedes the final checks for parcel lines, roads, other
proposals and canopy. Some of these sheets also contain unrelated
unmapped candidates or OpenStreetMap examples.

| Percentile | Intersection over union | Centre offset |
| --- | ---: | ---: |
| 10th | 0.652 | 0.34 m |
| 50th | 0.788 | 0.80 m |
| 90th | 0.894 | 1.76 m |

The comparison measures agreement with earlier mapped outlines. Survey
dates, footprint definitions and changes to houses can contribute to
differences. Small return porches, irregular roofs and continuous
terraces are poorly represented by a rectangle. These controls cannot
establish accuracy on arbitrary Auckland properties.

The [records](residual-references.json) store sheet key, synthetic ID,
local survey prompt in integer metres, mask index, interior address count,
edge loss in thousandths, coverage statistics, height errors in mm,
check cell count, up to five check probes, and the group style flag.
Coverage statistics give elevated support, coarse mask support, core
support, colour agreement, mean and minimum optical edge fraction,
mean and minimum surface edge fraction, then mean and minimum steep
drop fraction. Fractions use thousandths. The three errors give the fit
mean, check mean and overall 94th percentile. Probes use integer cell
column and row plus absolute height in mm. Add half a metre to reach
each cell centre.

## Offline replay

The app needs no preprocessing or runtime downloads of the LiDAR grids.
Use an empty `WORK` directory, a source checkout at `5bc73195` for
`BASELINE` with its survey and vendor folders, the [regional manifest](street-surveys.md)
for `SURVEY` and the [December 2026 New Zealand extract](renewed-sites.md#replay)
for `PBF`. Use the Python dependencies in that replay plus OpenCV 5.1.0.
The archived OSM building ways provide an exclusion check. The new rings
and elevations are reconstructed from the CC BY surveys credited in
[the viewer](../../public/credits.txt).

```sh
mkdir -p "$WORK"
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
node scripts/auckland/replacement-source.mjs --baseline="$BASELINE" --work="$WORK"
python3 scripts/auckland/residual_homes.py "$WORK" "$SURVEY" --ways "$WORK/ways.gz" \
  --review scripts/auckland/residual-references.json
node scripts/auckland/register-residual.mjs --baseline="$BASELINE" --work="$WORK"
cmp "$WORK/architecture-residual-data.js" src/auckland/architecture-residual-data.js
cmp "$WORK/residual-references.json" scripts/auckland/residual-references.json
python3 scripts/auckland/residual_homes.py "$WORK" "$SURVEY" --controls
node test/architecture-residual.mjs
node test/architecture-renewed.mjs
node test/architecture-clearance.mjs
```

Omit `--review` to survey all covered sheets. Pass `--discover=1`
to the registration step to evaluate the results independently of the
reviewed list. Repeat the visual, mesh, clearance and canopy checks for
any changed selections. The worker test verifies the current selection
with 410 sample locations at four mesh distances, clear front doors,
collision interiors, nearby and packed tree stems, and rejection of
stale survey sheets.

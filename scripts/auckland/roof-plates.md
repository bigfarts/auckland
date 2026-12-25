# Tall roofs and raised internal volumes

An envelope height can describe the top of an enclosure over a lift
shaft or mechanical plant. Applying that height to the whole footprint
raises the facade and hides the step on the roof. This pass measures
the lower deck and the positions of substantial elevated volumes.
It does not infer their purpose, windows or ventilation systems.

## Inputs and scope

Use the 2024 Auckland 1 m DSM and DEM cache described in
[the mesh audit](mesh-heights.md), NZTM2000 / NZVD2016, from the LINZ
National Elevation Programme. Survey data and source outlines are
licensed CC BY 4.0. The archive also includes OpenStreetMap contributor
building metadata under the ODbL.

Only plans present with matching geometry and registered equipment
in both the walk and direct skyline are eligible. The direct skyline
contains 801 buildings. Exclude sloping roofs, special builders,
registered parking terraces, transit structures, changed plans and
ambiguous neighbouring solids. The decoder matches the complete
geometry, class, floor count and fixtures independently in each view.
Neither paint nor the building title can alter the registration.
The original record remains available for mapped access and naming.

The main facade keeps its original finish classification. The archive
builder in `buildings.py` estimates levels from wall height if none
were tagged. A credible independent count can survive a slightly
shorter corrected floor pitch. For example, Life Apartments has 20
mapped levels on OSM way 1089409215. Yoobee / The College of Law has
eight on way 243875786. The survey cannot verify individual floors.
Unmapped window rows and the number of rows on an upper tier remain
estimates.

## Measurement

The program reserves one parity of the 2 by 2 DSM lattice per plan
before fitting. It retains all valid cells for later evaluation. Coverage
uses the availability mask. Withhold the reserved heights from deck
selection, dimensions, orientation and fitting thresholds.

* Require at least 65 training cells more than 96 cm inside the
  exposed tier. Fit the dominant horizontal mode, rejecting a tilted
  plane, a lower wing or a roof with evidence only in one part. Keep
  clearance above the lower storeys and reject decks where another
  footprint overlaps more than 5% of the surface.
* The fitted deck must be at least 1.08 m below the nominal top. Search
  the higher observations on a 70 cm grid aligned with the walls.
  Require a supported raised volume near the original upper height.
  Each rectangle needs at least 8.7 m², convincing height evidence
  and a positive score after penalising covered low surfaces.
  The script reserves all measured equipment, removes no survey
  records, and never extends a new housing outside its support.
* The result covers 86 decks on 84 buildings in 17 sheets. Forty-four use the
  main wall and 42 an existing upper contour. Twenty buildings retain
  earlier fixture records. The 129 additional volumes use closed
  shells. The application checks the supporting tier again at the
  centre, corners and midpoints before drawing each one.

## Reproduce

From the project root with Node, Python, NumPy, Shapely 2 and rasterio,
set `ELEVATION` to the local DSM and DEM cache. Keep outputs in a
scratch directory. The baseline invocation disables only this table
in a separate process. The test also checks the actual generated
surfaces in the absence of a survey cache.

```sh
work=screens/plate-review
mkdir -p "$work"
node scripts/auckland/roof-plates.mjs > "$work/plans.jsonl"
python3 scripts/auckland/roof-plates.py fit "$work/plans.jsonl" "$ELEVATION" "$work/plates.js" "$work/cells.jsonl"
cmp "$work/plates.js" src/auckland/architecture-plate-data.js
node scripts/auckland/roof-plates.mjs --before "$work/cells.jsonl" > "$work/before.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/cells.jsonl" > "$work/after.jsonl"
python3 scripts/auckland/roof-plates.py score "$work/plans.jsonl" "$work/cells.jsonl" "$work/before.jsonl" "$work/after.jsonl"
node test/roof-plates.mjs --all
```

## Results on reserved cells

There are 47,425 training and 15,825 reserved interior rays across
the 84 buildings. Each building improved at all three detail levels.
The table weights valid, unambiguous cell centres equally.

| Surface | Prior MAE in m | Current MAE in m | Prior p90 in m | Current p90 in m | Better by >25 cm | Worse by >25 cm |
|---|---:|---:|---:|---:|---:|---:|
| Walking | 2.874 | 0.394 | 4.534 | 0.803 | 14,075 | 763 |
| Block detail 2 | 2.872 | 0.393 | 4.531 | 0.798 | 14,074 | 764 |
| Direct skyline | 2.843 | 0.394 | 4.511 | 0.802 | 14,010 | 785 |

Walking and skyline heights differed by 4.4 cm on average before
and 0.2 cm after. Including rims and untargeted parts of the same
plans, 32,896 reserved rays gave walking MAE 2.926 to 1.518 m and
skyline MAE 2.980 to 1.610 m. The affected walking batches produced
729,091 triangles before and 723,133 after.

This measures agreement with held-out samples of the same acquisition,
which can share interpolation and registration errors with training
cells. Raised walls and edges remain approximate at metre resolution.
A clean fit over the interior cannot establish the details of a screen,
roof garden or mechanical assembly.

## Surface colour

On the **additional volumes only**, use the archived 60 cm pages of
[Auckland Council 2024–25 urban imagery via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
CC BY 4.0. Keep existing photographs, fitted material records and
earlier equipment in place. With OpenCV Python and the same plans as
above, rebuild the swatches offline.

```sh
python3 scripts/auckland/roof-plate-tones.py "$work/plans.jsonl" "$work/plates.js" "$work/tones.js" --score
cmp "$work/tones.js" src/auckland/architecture-plate-tone-data.js
```

1. Reserve the odd row and odd column intersection of every 2 × 2
   source block. Replace these pixels with the average of their four
   neighbours for edge detection and exclude them from colour fitting.
2. Estimate the lean of the photograph using projected image gradients
   normal to the deck perimeter and the raised volumes, with displacement
   proportional to height above the datum. Require evidence for both,
   with a distinct peak over solutions farther than 2.05 m away.
3. Require 20 training pixels at least 0.95 m inside each projected
   enclosure and eight at least 1.45 m inside. Reject inconsistent
   colours across the two margins, deep shadows and vegetation hues.
   Limit extremes to the 10th and 90th percentiles of each channel
   before averaging. Apply the [roof tone transform](roof-interior.md)
   with its brighter range for well supported whites.
4. Where a change crosses both halves of a long roof and reduces the
   variance substantially, allow up to four longitudinal sections.
   Store the swatch for each and the distance to each join in decimetres.
   Check the wall height and the complete ordered list of volumes again
   in the viewer. Their position and bearing define one continuous set of
   texture coordinates across the colour changes and all three views.

The 2,513-byte table supplies 70 tops across 58 buildings. Six tops
have more than one colour. The other 59 enclosures keep a neutral
estimate. Only the tops were visible enough to sample. Rib spacing,
flashing, edge closures and the grey cladding of the sides are
architectural estimates. No new fans or windows follow from this pass.

Across 78 regions the mean absolute error per sRGB channel between
the swatch and the same transform on reserved pixels fell from 37.66
to 2.22 levels compared with the old close-up housing colour
`#c4c9c4`. One region on 3960495 changed from 1 to 3 levels. Scoring
individual reserved pixels instead of region averages, the error fell
from 42.81 to 24.76 across 3,618 pixels. Shadows, mixed materials
and small installations can contribute to the colour. This checks
agreement within a single photograph before lighting. It cannot
verify the paint formulation, material type or final render brightness.

## Repeated rectangular markings

A separate check tests for dark markings on the matched surfaces.
Run `roof-plate-inlays.py` after generating the base swatches. It
keeps their values, uses the same training split, checks for a bright
border around each rectangle and requires a complete grid. The size,
spacing and projected position must agree for every instance. The
renderer replaces only those patches of the marked band, retaining
one continuous UV frame, the measured height and the same surface area.

```sh
python3 scripts/auckland/roof-plate-inlays.py "$work/plans.jsonl" "$work/inlays.js"
cmp "$work/inlays.js" src/auckland/architecture-plate-inlay-data.js
```

Only the Auckland Council Albany Hub passed. The six shapes appear
in two columns on the bright middle section of a long raised volume.
Applied RGB (82, 88, 88) agrees more closely with the aggregate of
56 reserved pixels (78, 84, 84) than the surrounding band (168, 173, 171).
The photograph establishes a colour contrast. It leaves the actual
use of these shapes unknown.

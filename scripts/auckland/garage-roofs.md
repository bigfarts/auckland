# Low roofs on garages and workshops

The first survey recovered 1,045 detached outbuildings on 514 sheets
with measured roof planes in the walking and horizon meshes. All retain their plan and ground level.
The shapes are 550 gables, 386 single slopes and 109 flats. The source
does not distinguish all garages from workshops, establish ownership or
identify door materials. In particular, high returns alone can indicate
an overhanging tree, a gutter, an aerial or a new storey.

## Sources

* [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
  via Toitū Te Whenua Land Information New Zealand (LINZ), CC BY 4.0.
  Building context © OpenStreetMap contributors, ODbL.
* [Both 2024 Auckland terrain and surface grids](roof-primary.md)
  © Regional Software Holdings Limited via LINZ. The [earlier surface
  surveys](recent-roofs.md) are Auckland North 2016–18 and Auckland
  South 2016–17, Auckland Council via LINZ. Elevations in NZVD2016
  and positions in NZTM2000. All CC BY 4.0.
* [2024 point cloud part 1](https://doi.org/10.5069/G9HH6H8T) from the
  Ministry for the Environment, Regional Software Holdings Limited and LINZ,
  and [part 2](https://doi.org/10.5069/G9M906V9) from Auckland Council
  and LINZ. Captured by Woolpert and distributed via OpenTopography, CC BY 4.0.
  [Earlier northern point survey](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.072020.2193.2)
  from Auckland Council via OpenTopography, CC BY 4.0. Copyright in the underlying dataset from which this work has been derived is owned by Auckland Council.
* [Urban orthophotos, 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  Auckland Council and Aerial Surveys via LINZ, CC BY 4.0. The grid
  pass uses the existing 60 cm overview. The back lane check used
  the 7.5 cm source in BA31_1000_4237. See [back lanes](back-lanes.md).

## Selection

Start with approximately rectangular one-storey outbuildings whose prior
rise or peak looked implausibly high. Of 25,156 candidates, 22,174 reached
the survey pass after plan and context checks. The [manifest](garage-roofs.json)
records the accepted subset and identifiers. Replaying it checks the
evidence and the current renderer for those records. It does not repeat
the region-wide search or promote a rejected roof.

* 887 use corresponding 1 m cells across the two generations of grids.
  Reject large grade changes, missing or conflicting height bands, a
  possible new upper surface, insufficient agreement or a small core
  concentrated at one end. Keep a fifth of positions on both dates
  out of the plane fit.
* 158 use laser returns. The 2024 and historical grids must still support
  the inferred low roof. The extra check uses separate flight lines on 42,
  spatially separated samples on 115, and a second survey date on one.
  Garage 3704152 was substantially obscured in 2024. The earlier building
  returns define the gable. Two 2024 strips still see parts of that surface.
* Compare a robust plane, a level roof and paired slopes in both principal
  directions. Limit the peak and fall, require support on both sides of
  a ridge, and check residuals before rounding to the runtime coefficients.
  The minimum rise is measured from the stored decimetre wall elevation.
* Check the original front and each opening against the new planes.
  A separate [lane registration](back-lanes.md) supplies an approach
  and corrects one door orientation. The roof change must preserve those
  decisions. Require the correct prior pitch, shape and archived vertex
  signature. A single street record has two permitted prior signatures,
  depending on whether its supplemental roof file was loaded.
* Cast rays against all three walking meshes and the packed horizon
  before accepting a change. Use the same palette and registrations as
  the viewer, including the older limit on overly steep shed roofs.

## Checks and limits

The following errors are absolute vertical differences in metres at
the walker's most detailed level. Points are pooled across the plans.
The comparison of the selected sites is conditional on the selection.

| Check | Sites | Rays | Prior mean | New mean | New median | New 90th percentile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Acceptance samples | 1,045 | 17,255 | 0.917 | 0.035 | 0.025 | 0.076 |
| Unused narrow edge strip | 943 | 4,343 | 0.582 | 0.141 | 0.046 | 0.382 |
| Raw returns on grid fits | 40 | 14,466 | 0.954 | 0.080 | 0.031 | 0.105 |

The acceptance samples include residual filtering on point fits. For
the supplementary edge comparison take cell centres 9–26 cm inside
grid outlines and last returns 9–18 cm inside laser outlines. The
height band 1.87–4.04 m retains 4,343 of 8,250 observations. A further
102 buildings have no observation in that band. There is no residual
or original-model filter. This strip includes mixed pixels, eaves and
low branches. Of 943 measured sites, 102 have higher mean error at the
edge, including 61 with an increase greater than 5 cm. In the horizon
mesh 105 have higher mean error. The largest changes often involve
only one or two cells. These results do not certify eave geometry.

For the third check use 20 sites in the available point tiles and
20 on eight additional tiles selected to examine edge discrepancies.
Take all last returns except noise 34 cm or more inside the plan,
1.72–4.54 m above its base. All 40 improved on average. These raw
observations share the acquisition used to make the grids. They give
another check on spatial sampling within that survey.
The horizon means in table order were 0.036, 0.142 and 0.080 m.

## Ordinary garages and workshops

A second search looked for low, regular outbuildings that still had
generic flat or pitched roofs. The [ridge register](garage-ridges.json)
adds 5,324 buildings on 774 sheets, including 4,601 gables, 705 single
slopes and 18 level roofs. The two registers together cover 6,369 plans
on 913 sheets. They leave the original horizontal boundaries intact.
Neither search establishes what is kept inside a particular building.

* From 147,570 plans in the outbuilding class, 123,432 had a positive
  outline ID, four corners and no fitted planes, steps or holes. Restrict
  the search to small single-storey rectangles of 14–112 m², without a
  nearby address point. The check of the source outline, wall and peak
  heights, both survey dates and aerial availability left 64,637 windows.
* Keep at least 17 inner grid positions. On 14 or more, comprising at
  least 76% of all positions, both surveys must support a low roof and
  agree within 22.5 cm. Require 90% current and 86% prior height coverage.
  Reject green cover over 17%. Require at least three withheld current
  cells for acceptance. The unrounded planes must have at most 11.3 cm
  mean and 22.6 cm maximum absolute error at those cells.
* Run the same doorway, registration and mesh checks as for the first
  register. Require a reduction in mean error of over 7.3 cm and 23%
  at walking and horizon scales. Also test intermediate meshes against
  the prior near mesh. Exclude any site without an edge sample, with a
  higher mean edge error at any level or with a resulting mean of 27 cm
  or more on that strip. Exclude conflicts with the earlier signed roof
  paint survey. The inner and edge samples both influence selection.
* Use a separate check on 457 buildings covered by 88 available raw
  point tiles. Apply the 34 cm inset and height range described above.
  Of the 221,858 final returns, 45,336 were more than 25 cm closer to
  the revised mesh and 216 were more than 25 cm further away. All 457
  improved in mean error. Shared capture dates, uneven point density
  and availability of tiles limit what can be inferred elsewhere.

| Check | Sites | Rays | Prior mean | New mean | New median | New 90th percentile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Inner cells | 5,324 | 31,365 | 0.191 | 0.035 | 0.027 | 0.074 |
| Edge strip | 5,324 | 19,952 | 0.324 | 0.079 | 0.043 | 0.183 |
| Raw returns | 457 | 221,858 | 0.182 | 0.040 | 0.029 | 0.077 |

The table uses absolute vertical differences in metres, weighted by
sample. The corresponding raw point mean on the horizon mesh dropped
from 0.183 to 0.040 m. The exact ridge line, material and state of
repair of a structure can still differ from the model.

## Crown recheck

BA31_4237 includes five otherwise missing crowns. The ground below
them is obscured. Fit the upper spread to the 3rd and 97th percentiles
of classified first vegetation returns in each cluster above the higher
of 3.6 m and 36% of tree height. Use the 99th percentile elevation
and a separate ground sample. Keep the estimated roots on unpaved
ground outside building, fence, furniture and driveway clearances.
Do not add the two already present canopy peaks or the southern lobe
of the large eastern crown as extra stems. The upper offset of the
western tree is limited to clear the roof. Growth forms are estimates.

Three broadleaves have measured crown offsets larger than 16% of
height. Use the higher branching form there, with more room for lean.
Intersecting the building and trunk limits still takes precedence.
The centre of the rendered metre cells above 40.5% of tree height
is within 0.71 m of each fitted centre at all three local resolutions.
These tests measure placement relative to the fit. They do not verify
the stem coordinates independently.

On the tree above 3705725 a 2024 classified surface centred near
(−6428.7, 3336.1) supports a westward lean. The stem stays at
(−6427.5, 3335.5). The offset changes from (1.5, 0.5) to (−1.5, 0.25).
The [isolated-tree search](vegetation-lean.md) normally limits changes
to 2 m. This individual check used the actual upper point distribution,
a retained fifth of the metre cells and the same three-dimensional
clearance test. Held cell intersection over union at walking level
increased from 18/33 to 21/30. Unchanged height, both radii, initial
offset and form are required at walking and regional scales.

## Drainage on measured pitches

The slope test also applies to previously fitted garages on other streets.
It requires a four-sided single-storey shell, an explicit pitch, a resolved
garage or service opening and no second entrance, courtyard or shutter row.
Leave an unmeasured or flat shed alone. The roof, sill and driveway stay
where the surface and entrance surveys put them.

At each candidate eave, sample the height 24 cm towards the inside along
the wall normal. Require a fall towards the gutter of at least 2.2% and
reject a fall along the eave steeper than 64% of that value. The existing
limits on trough length, longitudinal slope and mitred returns still apply.
A clear outlet needs at least 1.73 m to ground and may not intersect a
portal or neighbouring wall. Choose the lower available end, keep the
shaft and shoe at walking distance, and simplify the same bends at block
distance. Local geometry tests cover the receiving face, neck and shaft.
Water flow, hardware placement and paint are inferred from the roof form
and trim. They have not been measured on individual properties.

The first regional audit rebuilt all three levels of 5,796 candidates.
Of these, 4,959 had at least one eligible channel. The two nearest meshes
agreed on positions for 5,987 outlets on 4,201 sheds. The mean cost per
candidate was 139 additional triangles at the nearest level and less than
one at the next. The third level and skyline did not change.

## Replay

Use the caches in [recent roofs](recent-roofs.md) for SURVEY and PRIOR.
Python needs NumPy, Shapely 2, rasterio, laspy and lazrs. Put the LAZ
files identified in `current` in CLOUDS/samples using the short names,
for example [BA31_4237.laz](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_4237.laz).
The other 2024 collection uses the NZ24_Auckland2 prefix. Put
[the earlier tile](https://opentopography.s3.sdsc.edu/pc-bulk/NZ16_NAuckland/CL3_BA31_2016_1000_4237.laz)
in CLOUDS/old/BA31_4237.laz. The optional third comparison requires
the `validation` entries in CLOUDS/samples. The checksums are SHA-256.

```sh
mkdir -p "$WORK/ridges"
python3 scripts/auckland/garage-roofs.py "$SURVEY" "$PRIOR" "$CLOUDS" "$WORK"
python3 scripts/auckland/garage-roofs.py "$SURVEY" "$PRIOR" "$CLOUDS" "$WORK/ridges" --ridges
cat "$WORK/profiles.jsonl" "$WORK/ridges/profiles.jsonl" >"$WORK/all.jsonl"
node scripts/auckland/garage-roofs.mjs "$WORK/all.jsonl" "$WORK/low"
cmp "$WORK/low.js" src/auckland/architecture-garage-roof-data.js
python3 scripts/auckland/garage-roofs.py "$SURVEY" "$PRIOR" "$CLOUDS" "$WORK" --validation
python3 scripts/auckland/garage-roofs.py "$SURVEY" "$PRIOR" "$CLOUDS" "$WORK/ridges" --ridges --validation
for dir in "$WORK" "$WORK/ridges"
do
  for name in checks edges validation
  do
    node scripts/auckland/roof-facets-report.mjs "$dir/$name.jsonl.gz" "$dir/$name.json" --garages
  done
done
node test/garage-roofs.mjs --all
node test/architecture-spouting.mjs
node test/garage-crowns.mjs
node test/back-lanes.mjs
```

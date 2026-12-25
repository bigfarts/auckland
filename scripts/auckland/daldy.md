# The completed office at 30 Daldy Street

A date conflict matters at this site. The six old LINZ plans together
cover 44.9% of today's complex. At 3918946 the renderer rose to 72.8 m
NZVD2016 on one 84 m² fragment. The 2024 survey shows construction
underway, with two narrow high returns running across the site. In this
fragment, 10 of the 59 interior cells (65 cm inset) exceed 55 m but
the median is 28.94 m. Those isolated returns are consistent with
cranes rather than a 20-storey building.

## Resolving the footprint and date

* The [tenant's June 2024 announcement](https://media.one.nz/aklofficemove)
  describes two connected towers and a planned move. Its
  [November 2025 opening report](https://media.one.nz/new-auckland-support-office-daldy-street)
  confirms occupation and shows the view from Level 6.
* OpenStreetMap contributors, [way 293128269 v6](https://www.openstreetmap.org/way/293128269/history/6),
  28 December 2025, identify the completed office at the LINZ address.
  The viewer retains all 13 distinct projected vertices to 0.1 m.
  Nodes 13412646044–13412646047 give four entrances. Node 10209317662
  joins the loading dock to service road 1462240623. All five match the
  model within 12 cm, including both entrances on the glazed axis.
* In [the developer's property photographs](https://www.30daldy.co.nz/),
  the [aerial](https://www.30daldy.co.nz/images/30-daldy-st-30.jpg)
  shows the repeated copper stair, a recessed upper row and two rooftop
  enclosures. The [entrance photograph](https://www.30daldy.co.nz/Completed%20Photos%202026/30%20Daldy%20St%20%20%2822%29.jpg)
  shows the brick reveal, dark-framed glass door and paired lamps.
  [KFI](https://www.kfi.co.nz/30-daldy-street) describe the curtain walls,
  copper-look cladding, solar shading, brick slips and full-height atrium.
  Only reference observations inform the model. No photographs or
  corporate graphics are used as textures.
* OSM and [JLL](https://www.realestate.co.nz/42649621/commercial/lease/30-daldy-street-auckland-central)
  give seven levels. [ACx Engineering](https://acx-engineering.co.nz/30-daldy-st/)
  and [Agile](https://agile-eng.co.nz/project/30-daldy-st-development/)
  give eight. We model the seven-storey principal volumes, an extra
  inset eighth row and separate plant screens as seen in the aerial.
  No inference about floors below grade affects the ground mesh.

## Fit and uncertainty

Use the 2024 Auckland DSM and DEM from [the outline audit](outline-audit.md),
in NZTM2000 / NZVD2016. In viewer metres local X runs from the north-west
corner along the north side, with local Z towards Gaunt Street. The office
runs 78.68 by 50.22 m at 0.3386232 radians. The atrium occupies about
5.86 m between the inner ends of the two north and south walls.

An independent check on this division takes all 1 m DSM cell centres
at least 50 cm within the OSM ring. Use the first OSM point
(367.50, −1452.15) and project onto its axis towards (441.75, −1426.00).
The west, central and east medians are 28.91, 5.82 and 24.66 m at
breaks 36.5 and 42.3 m (1,777, 284 and 1,766 cells). These are heights
during construction. The difference between the wing slabs suggests
roughly 4.2 m per upper floor. With the photographed levels as a check,
the model estimates a 33.1 m terrace, a 37.2 m office roof and 40.4 m
plant screens. Setbacks, equipment, dimensions of brick and copper
details, the two less visible elevations and glazing are approximations.
The interior is closed.

## Paths and outdated plans

The 2026 aerial shows open ground north of the completed office.
Pedestrian way [1091817341](https://www.openstreetmap.org/way/1091817341)
(December 2025) crosses 31.7 m of former plan 3955062. Parking aisle
[1505420779](https://www.openstreetmap.org/way/1505420779)
(April 2026) crosses 38.3 m of that plan and 6.6 m of 3954692.
Neither intersects another building in the December 2026 OSM extract.
In the same 65 cm inset as above, 740/849 and 145/152 cells respectively
lie below 30 cm of relief. There are 47 and 0 cells above 2.25 m.
The larger plan alone would fail the open-field survey's uniform
clearance test. Both plans have later through routes, no address,
zero roof tint, unchanged default height and dated images of the site.
The signed open-ground checks keep a newly named, surveyed, addressed
or shifted shell.

The model retires six superseded LINZ polygons (3918943, 3918945,
3918946, 3955061, 3955091, 3955092), registers the OSM way as
−293128269, and clears the two other obsolete plans. It preserves
the source archive, address, transit stops, routes and levels of
surrounding public paths. The earlier crane contour check on 3955092
still runs before replacement. The street and direct skyline require
their respective prior plan inventories and exact source records.
Three separate AKV2 spans must match vertex counts and position
checksums. The omission audit labels the six former plans as
redevelopment and the other two as lane.

The archived L-shaped fence on Daldy Street matches OpenStreetMap
[way 1115395821 v1](https://www.openstreetmap.org/way/1115395821/history/1)
of 19 November 2022. Its 19.26 m span divides the public footway
from stop 1072 and its short return projects toward the kerb opposite
the new Daldy entrance. The developer's aerial shows
open frontage there. Its type and height were unknown and the timber
finish had been inferred. Omit the two spans only with that complete
original line, the replacement office and unchanged approaches. The
street test probes rendered fence segments as well as solid buildings.

Run `node test/daldy.mjs` and `node test/architecture-overhead.mjs --all`.
The former checks 416 interior mesh rays across three scales (maximum
difference 71 mm at rooflight mullions), both nearby public bus stops,
2,617 passage samples, entrance coordinates, changed source records
and all three packed removals. The latter replays the crane check.
The 416 rays test continuity of the current model. They do not compare
a 2025 roof to the incomplete 2024 structure.

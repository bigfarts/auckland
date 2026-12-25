# Auckland port cement terminal

The [mapped silo](https://www.openstreetmap.org/way/817442014), NZ Building
Outlines 3920713, sits beside the Holcim office. The [2015 project paper,
table 1](https://cdn.ymaws.com/concretenz.org.nz/resource/resmgr/docs/conf/2015/s6_p4.pdf#page=3)
specifies an outside diameter of 41.2 m and a height of 27.5 m for the Auckland
dome before the top equipment. Figure 1 of [Benjamin Davis, Shotcrete,
Winter 2017](https://shotcrete.org/wp-content/uploads/2020/05/2017Win_International-Davis.pdf#page=1)
shows the Auckland shell, blue lower runs, upper gallery and north support.
The neighbouring figure is a different terminal at Timaru.

## Sources and geometry

* [2024 classified laser returns, BA32 3505](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3505.laz)
  from Woolpert via LINZ and OpenTopography. The local origin is NZTM
  (1758310, 5920855) with z positive south. Heights are NZVD2016.
* [Auckland urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from Auckland Council. Native tile BA32_1000_3505, zero-based 512 px
  columns 9 and 10 and rows 16 and 17, shows the four upper boxes,
  gallery, access paths, pipe runs and tarmac. The 60 cm 1_-2 sheet
  supplies context for the perimeter road. The accepted yard lies inside
  this boundary.
* The original direct and walking records had three horizontal roofs at
  18.6, 24.5 and 31.6 m. Check both complete contour sets, the original
  datum, use, title and absence of fittings before changing these. Keep
  the same identifier and datum. Both tiers, collisions and the inspector
  use the revised 60-sided perimeter. The reported 30.27 m apex excludes
  raised machinery. Ground to apex above the archive datum is 26.87 m.
  The difference from the engineering height remains unresolved. The
  original foundation reference and archive ground need not coincide.
* The robust radial fit to 8,069 shoulder returns gives centre offsets
  (1.113, −0.018), centre height 9.741 m and radius 20.526 m. Round to
  centimetres. Below the shoulder the radius tapers from 20.86 m at
  the lower wall to 20.53 m. Measured median radii in three 1.5 m
  height bands starting at 4.5, 7 and 9 m are 20.85, 20.71 and 20.63 m.
  This tapered profile and the machinery layout come from observations.
  The nominal engineering dimensions provide a separate size check.
* The gallery axis is about 20° clockwise from north. The platform is
  near 30.58 m, with a median height of 32.17 m on the four equipment
  housings. Returns along the outside support recur about every 2.71 m.
  The tower's own contact is separate from the drum. The space under
  the gallery remains clear. Treads, braces, risers, exact rib spacing,
  pipe fittings, paving edges and colours are estimates. The daylight
  volume follows the rounded shell and omits fine equipment, rails and
  open supports. No image or laser data are loaded by the viewer.

## Validation

Reserve one fifth of 2 m cells by a fixed coordinate rule. Exclude the
central equipment, the near-vertical skirt and the full gallery corridor
from the vertical ray comparison. Of the 1,942 withheld radial checks,
1,572 points meet those vertical-ray criteria. The median and P90
absolute radial errors are 2.2 and 6.2 cm. These are spatial checks from
the same laser campaign. They do not measure later physical changes.

| Drawing tier | Old median / P95 m | Revised median / P95 m | Triangles |
| --- | --- | --- | ---: |
| Walking | 1.742 / 3.820 | 0.033 / 0.114 | 13524 |
| Intermediate | 1.742 / 3.820 | 0.037 / 0.126 | 6406 |
| Coarse | 1.742 / 3.820 | 0.064 / 0.198 | 4198 |
| Skyline | 1.747 / 3.965 | 0.064 / 0.198 | 2466 |

The tests also check the head, gallery, platform, ground contact,
road and walkway clearance at 4,962 probes, stale data, 4,148 dome
light columns and 496 conical [grain bin](grain-bins.md) light columns.
The two closed storage types share an analytic daylight height function.

Use the project Node dependencies, Python with NumPy, SciPy, laspy
and lazrs, a scratch directory `WORK` and the linked `LAZ` file.

```sh
python3 scripts/auckland/cement-terminal.py "$LAZ" "$WORK/check.json"
node test/cement-dome.mjs "$WORK/check.json"
node test/architecture-silos.mjs
```

With no argument the first mesh test uses 536 deterministic samples
and checks the same equipment and light masks.

## Loading frame and service shed

The two nearby records were drawn as two- and four-storey residential
buildings. Keep both NZ Building Outlines identifiers and datums.
The frame straddles [way 809867663](https://www.openstreetmap.org/way/809867663)
and [way 884266729](https://www.openstreetmap.org/way/884266729).
Use the two original records and full lane stamps together at street
level, and both signed vertex spans together in the separate packed
skyline. An edited source leaves that pair untouched. Neither the
road network nor the underlying ground elevations are edited.

The measurements use the same BA32 3505 laser survey and aerial
columns, including row 15 further north. Local x follows the roof
fall and z points towards the dome. The origin is the fitted dome
centre (1.114, −0.021) in the axes above. Rotate (x, z) by +20°
in east and south coordinates, then translate to that origin.

* **3920715** has a 13.02 × 25.65 m wall plan and a 13.54 × 25.92 m
  roof. The single fall `h = 7.976 − 0.08685x − 0.00072z` fits
  2,076 samples. At the 534 withheld observations inside the main
  roof field, median and P95 absolute vertical errors are 1.4 and
  4.0 cm for the walking mesh, 1.4 and 3.8 cm for the packed skyline.
* **3920717** has six contact points outside or between the lanes.
  Three visible levels in the laser survey are the west platform
  (100 samples, median 16.587 m), vessel lid (64, 24.738 m) and
  headhouse (66, 26.321 m). Across those 230 checks, walking errors
  are 2.7 and 8.4 cm. Packed errors are 2.6 and 9.3 cm. These
  observations also informed the model. They are not held out.
  Open steelwork starts above the truck lanes. The lower geometry
  of the shrouded transfer apparatus, braces, railings, service
  pipes and colours is approximate. No accessible industrial interior
  or public access permission is implied.

The four mesh tiers leave both lanes clear at 1,247 horizontal
samples. Minimum model clearance over the terrain is 4.68 m.
This is a simulation check only. Actual vehicle clearances are unknown.
Two light quality settings give 184 checks through the frame and
the solid shed. To replay, request the additional output file.

```sh
python3 scripts/auckland/cement-terminal.py "$LAZ" "$WORK/check.json" "$WORK/loader.json"
node test/cement-loader.mjs "$WORK/loader.json"
```

## Freight lane and screens

The truck circuit uses the same laser axes as the loading frame.
The 7.5 cm imagery shows twelve white stripes on the western approach
at z ≈ −44.4 and eight on the eastern approach at z ≈ −58.2.
Both runs have a pitch near 0.9 m. Amber lines on the west approach
span x ≈ −39.3 to −28.0 and continue south of the frame. The west
diamond and arrow are also visible. The older Auckland project
photograph supports a sealed circuit. Edge segments beyond the
visible markings, paint widths and exact shades are estimated.

The service masks retain this seal over the mapped lanes on both
rendering paths. The same check covers the separately measured
[feedmill](feedmill.md) service loop. The walking mask includes
foreground markings. The coarser masks retain just the seal.

Keep every existing mapped fence and gate opening. The north barriers
throw very thin shadows in the imagery, with sparse vertical returns
near the gates. Higher west runs have returns near elevations 5.4 to
5.6 m. Only the six matching paths with no existing material, height
or fence profile are drawn as industrial mesh. The fabric, posts and
heights of 1.6–2.3 m are estimates. The actual access rules, vehicle
movements and barrier specifications are unknown.

Run `node test/terminal-yard.mjs` for both survey reload modes, three
walking resolutions, crossing counts and unchanged fence alignments.

## East gate

The same native imagery shows the second pair of crossings, stencilled
numbers, remnants of the old loading rectangle, a scuffed white arrow,
pedestrian link and the raised lamp on the east side. Compare OSM
[gate 7571805986](https://www.openstreetmap.org/node/7571805986) and
[crossing 10725097126](https://www.openstreetmap.org/node/10725097126).
Twenty above-ground returns between heights 4.2 and 5.1 m follow the
gate at z ≈ −60 m. A second cluster reaches 5.06 m by the pole base.
The model uses a retracted gate, estimated 9 m mast from the shadow,
approximate light output, cabinet shape and post finish. It makes no
claim about hours of operation or permission to enter the port.

The gate, crossing, warehouse and four paths must still match. The
access attributes and position of each path remain intact. Run
`node test/terminal-entry.mjs` for the 21 outer stripe marks, shared
light lens, collision volumes and 1,560 checks across the private
footpaths and service road. The earlier 20 stripes remain in place.

## Edge warehouses

Two infill IDs on sheet 1_-2 were previously treated as houses. Both
keep their IDs and 3.3 m datums, with the same address records. These
are inferred IDs, not building identifier claims. The signed neighbours,
loading pair, original paths and both roof records must still match.
The skyline requires the original paired loader spans and both original
warehouse spans. The inspector records both profiles as fitted.

* −165253605588 shares the back wall of Eastport Service Centre. The
  [mapped warehouse](https://www.openstreetmap.org/way/531457272)
  extends to the southern eave. The lower portion has its own shallow
  pitch. A plane over 1,014 returns falls 56 mm per metre to the south.
  There are 93 low returns under its eave. Set the wall 1.24 m back.
  The ground outline shares two exact vertices with 3920719. See
  the Eastport section below for the three covered lanes.
* −165253725987 adjoins [Shed 1](https://www.openstreetmap.org/way/23907249).
  A horizontal cylinder fits 2,757 returns with radius 11.88 m. Its
  centreline drifts 11 mm south to north per metre towards Shed 1.
  The crest is at elevation 13.55 m. The closed ground plan has a
  2.27 m recess at the west end with 121 low returns below the lip.
  The two narrow returns continue to the outer arch.
* The route on 809867663 used to pass through the barrel roof. The
  7.5 cm native photograph, columns 9–11 and rows 15–16 of the same
  BA32 tile, shows an open movement aisle, marked boxes and crossings.
  Move four vertices to eight points on the observed bend, preserving
  the gate, far side, lane width, direction and access attributes.
  Keep the short unmeasured boundary by Eastport as a mesh return in
  place of a timber panel. The rail finish, joinery, membrane details,
  exact wall offsets, paint and traffic
  alignment within the aisle are estimates. No business signs or
  additional rights of access are inferred.

The repeat fit omits the same fifth of 2 m cells as the dome check.
Median / P95 residuals on those cells are 14 / 50 mm vertically and
20 / 65 mm radially. The vertical mesh test includes 193 observations
on the west roof and 535 on the arch, excluding its steepest edge.
The source skyline covered only 191 and 410 respectively, with median
errors of 101 and 179 mm on those hits. Every new tier covers all 728.
The revised skyline medians are 14 and 27 mm. The walking medians
are 14 and 23 mm. These are checks within one laser campaign. The
tests also cover 2,915 aisle samples, both clear recesses, stale rows,
the effect of either loader or annex span changing, both roof survey
loading modes and 216 daylight columns.

```sh
python3 scripts/auckland/terminal-sheds.py "$LAZ" "$WORK/sheds.json"
node test/terminal-annex.mjs "$WORK/sheds.json"
node test/cement-loader.mjs
node test/terminal-yard.mjs
```

## Raised vessel beside Shed 1

The urban aerial shows a pale disk and exposed steelwork between
the barrel roof and Shed 1, in BA32_1000_3505 column 11 and rows
15–16. The [March 2023 port minutes, page 4](https://www.poal.co.nz/sites/default/files/2024-09/CRG%20Minutes%20March%202023.pdf#page=4)
describe nearby works. They do not identify this individual vessel
or its contents. Keep it unbranded, without a building ID or ground
outline. Its centre lies 30.607 m along and −33.829 m across the
terminal axes. Both views attach to the checked barrel shed, with an
additional wall and road clearance check in the streamed district.

```sh
python3 scripts/auckland/terminal-bin.py "$LAZ" "$WORK/vessel.json"
node test/terminal-bin.mjs "$WORK/vessel.json"
```

* The radius fit uses 105 returns from the shell at elevations
  14.11–20.21 m. The robust circular fit gives 3.364 m, rounded to
  3.365 m for the model. The median radial residual is 23 mm. Repeat
  the fit without every fifth 333 mm elevation band. The 19 omitted
  points have a median absolute residual of 32 mm. This checks
  stability within the same survey.
* Three circular steelwork bands have 20, 28 and 48 points near
  elevations 5.17, 9.06 and 12.14 m. Approximate the bottom rail
  at 5.32 m to preserve headroom over the smoothed terrain. Infer
  the eight support positions, diagonals, tapered underside, pipe
  runs and hatch from the visible frame and related vessels.
  Twelve upper returns support a separate off-centre fitting at
  about 22.12 m. The fitting profile remains approximate.
* Compare all four mesh tiers to 217 lid returns outside the
  fittings. Median vertical error stays below 18 mm and P95 below
  55 mm. Validate an open underside over 61 ground returns, 630
  walk positions through the legs, and 106 daylight columns.
  Only the eight footing plates block walking. The vessel adds
  2,912 triangles nearby and 176 in the skyline. Access to the
  real yard remains restricted.

## Golden Bay Cement, Eastport Service Centre

This separate business immediately west of the Holcim terminal
comprises 3920719 and the lower exit wing −165253605588. Keep
the mapped title. The [2010 engineering account](https://demm.co.nz/node/391)
describes a nominal 24 × 34 × 24 m enclosure. The
[silo fabricator](https://www.pfsengineering.co.nz/our-work/golden-bay-cement-silos/)
lists six large and four smaller steel vessels. The
[2012 equipment account, p. 18](https://bulk-distributor.com/wp-content/uploads/2012/04/Bulk-Distributor-February-Low-Res.pdf#page=18)
confirms three lanes for loading tankers and a blending plant. The
larger bulk storage building across the yard is a separate structure.
The engineering dimensions give a scale check independent of the laser.

* The roof and side walls span about 23.9 × 35.0 m including the
  canopies, reaching elevation 26.1 m at the boxes, about 22.9 m above
  the stored ground reference. The difference from the published
  nominal height remains unresolved. Keep the 2024 measured profile.
  The east wall extends about 1 m past the old plan. A repeat fit gives
  median offsets of 36 mm over 139 lower east wall returns and 22 mm
  over 341 upper north wall returns. The north wall has returns at
  every metre of elevation from 13 to 24 m. Six full height fins
  project past the southern wall. These observations support a
  continuous industrial enclosure.
* Native BA32_1000_3505 columns 8 and 9, rows 15 and 16, show the
  recessed entry above the three lanes and eight upper and three
  lower roof housings. Check the housings individually in the point
  cloud. They are external fittings. The roof shape and housing count
  do not describe the arrangement of the internal cement vessels.
  The old single roof cabinet centre was within 0.6 m of the raised
  north-east fitting. Use the new height instead of the lower shelf.
* [Lane 1](https://www.openstreetmap.org/way/1153134849),
  [lane 2](https://www.openstreetmap.org/way/1153134850) and
  [lane 3](https://www.openstreetmap.org/way/1153134851) carry the
  OpenStreetMap `tunnel=building_passage` tag. The original converter
  excluded these covered aisles. Restore all three precisely between
  their 5 cm approach and exit points with the same private, one-way
  classification and width. Match all six external ways, both ground
  plans, the annex and exact original records first. Direct skyline
  registration checks the old upper contour and cabinet independently.
* The front fascia has 48 returns between 9.64 and 11.87 m, with a
  median setback of 0.462 m from the lower wall. The two cheek plates
  reach forward toward the lip, with 18 and 24 returns. The low folding
  edge wraps the lip. The five pale tips beyond it in the aerial match
  five separate raised islands. At each end, compare the five island
  heights with the four intervening wheel strips using the same sampling
  depth and height limits. Even the lowest median island elevation
  exceeds the highest strip by at least 0.20 m. At the three near
  tiers, all ten island tops agree with the observed medians within
  75 mm. Approximate their curvature and taper the walking contacts.
* OpenStreetMap nodes 10725097545–547 identify the three loading
  dock numbers. Plate style, position, cladding joints and trim
  are estimates. The fourth lowered strip has no mapped through
  route or corresponding lift gate in this extract. Keep it closed,
  with an inferred metal infill panel.
* The west side also has a narrow mapped
  [fence](https://www.openstreetmap.org/way/1153134745).
  The cropped point cloud contains 187 returns along its inner run.
  Only eight exceed 3.8 m in elevation, with a maximum of 4.483 m
  against a median of 2.908 m. Estimate a 1.6 m industrial mesh
  here. The precise material is unresolved. Require an exact path
  match, preserve every opening and leave any tagged material or
  height alone.
* The wall colours, interior partitions, retractable loading spouts,
  lights and gate arms are estimates. The raised position
  follows the three lift-gate nodes 10725097562–564 with approximate
  lateral support offsets. The walkable simulation conveys no permission
  to enter and the clearance checks are for the rendered mesh only.

Run the two checks below in the same setup as for the dome.

```sh
python3 scripts/auckland/eastport.py "$LAZ" "$WORK/eastport.json"
node test/eastport.mjs "$WORK/eastport.json"
```

Withhold the same 2 m cells and repeat the fits to the shallow canopy,
shoulder and gable. Check 50, 169 and 567 vertical observations and 11
housing positions. The prior skyline covered 761 of 786 field samples
with a median absolute error of 0.841 m and P95 of 2.893 m. The four
revised tiers cover all samples with median 0.015 m and P95 at most
0.053 m. The tests exercise the full walker, including street furniture
and gates, in both directions. They cover 6,102 positions across the
three lanes and 634 light columns. The largest height change over a
12 cm step is 0.014 m and the minimum measured model clearance is
4.67 m. The tests cover the centre and both edges of every 2.87 m
mapped aisle and verify that all ten island contacts block the walker.
The two parts use 6,056 triangles together at walking distance
and 448 for the skyline before packing.

NZ Building Outlines © Toitū Te Whenua LINZ, Auckland Council photography
by Aerial Surveys, and the Auckland laser survey by Woolpert supplied
through LINZ by Regional Software Holdings Ltd and Auckland Council
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
© OpenStreetMap contributors. Derived records are offered under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Shed 1 and the engineering workshop

One NZ Building Outline (3920705) covers several heights. The 2024
survey shows eight ridges, a side lean-to, an overhead courtyard cover
and a short canopy over seven loading positions. Four earlier horizontal
contours cut through the gables. Retain the plan at grade and its hole.
Fit roof spans together, splitting each step where the adjacent slopes
cross. The edge coordinates follow the LINZ ring to within 6 cm after
decimetre rounding. The spot under the court cover is clear in the
model. No through route is inferred.

* Use BA32 tiles 3505, 3506, 3605 and 3606 of the 2024 survey and
  the corresponding 7.5 cm Auckland urban photographs credited above.
  The imagery checks use parts of columns 10–12 and 0–1, rows 16–18
  on the north tiles and row 0 on the south tiles. The survey origin
  is NZTM (1758311.114, 5920855.021). Rotate the easting towards
  south by 20 degrees less the arctangent of 0.017.
* © OpenStreetMap contributors, New Zealand extract, 23 December 2026.
  [Shed 1](https://www.openstreetmap.org/way/23907249),
  [Engineering Workshop](https://www.openstreetmap.org/way/531457290)
  and the [four-storey wing](https://www.openstreetmap.org/way/1050249809)
  distinguish the uses and heights. Loading dock nodes 9992028116
  and 9992033217–3222 give references O–U and positions along the
  south wall. The shutter dimensions, closed state, colour, lettering,
  edge trim, east upper translucent band and support details are estimates.
  The port's [March 2023 meeting notes](https://www.poal.co.nz/sites/default/files/2024-09/CRG%20Minutes%20March%202023.pdf#page=4)
  provide historical context. The visual model implies no public access.
* Two [SmartShelters project photographs](https://smartshelters.co.nz/articles/smartshelters-nz-turnkey-solutions-for-straddle-carriers)
  published in 2020 relate the wing to the adjacent shelter and the
  dome. They show the blue WORKSHOP lettering, tall paired apertures
  and nearby roller doors. The end of the office has two upper rows
  of glazing, a blue panel and a low window strip. Recess the closed
  loading leaves behind the front frame. Glazing elsewhere, including
  the long parking-facing band, is estimated from the apparent changes
  of material and gaps in laser returns. The repeated window divisions,
  seam spacing and paint tones are approximate. No photos are included.
* Each of the ten signed plant locations meets a panel in a regular
  four-by-eleven rooflight array. All 23–27 class-6 hits within
  1.8 × 1.6 m at each location are within 9 cm of the continuous pitch.
  Render flush sheets there. Place raised vents separately only where
  a raised group of points and aerial feature agree. Fitting shapes and
  service runs are approximate.
* Keep the archive and its original stamps intact. Check the full
  1_-2 outline with and without the auxiliary roof packet and replace
  the independent packed range only on an exact signature. The atlas
  reports the principal eave and highest fitted ridge. The same profile
  supplies the walking and distant meshes and the daylight grid.

Use the four CL2_BA32_2024_1000_NNNN.laz files together in one
directory. The Python replay uses laspy with lazrs, NumPy and SciPy.

```sh
python3 scripts/auckland/port-workshop.py "$LAZ_DIR" "$WORK/workshop.json"
node test/port-workshop.mjs "$WORK/workshop.json"
```

Repeat the fits while withholding one fifth of 2 m cells. Compare 12,758
class-6 returns in those cells with all four rendered tiers. The original
packed mesh covered 12,717, with median absolute vertical difference
2.979 m and P95 of 4.446 m. All four new tiers cover the full set with
medians under 0.019 m and P95 under 0.067 m. These are checks on the same
survey epoch, including equipment on the smaller service roofs. The
laser's high return tail on the rear western span reaches 0.226 m at
P90 before adding its service line.

The geometry test also checks the canopy and courtyard soffit, compares
18,184 light columns at both spacings, samples 8,922 positions in both
directions along the adjoining private routes and checks 700 clear
positions within the courtyard. Additional horizontal rays verify the
paired shutter recesses and their centre pier. All three walking tiers
must retain textured cladding, the concrete plinth and glazing.
The compact skyline uses 364 triangles.
NZ Building Outlines, laser and aerial data retain the CC BY 4.0
attribution above. Derived map records in architecture-port-workshop.js
and architecture-port-workshop-plan.js are offered under ODbL 1.0.

## Straddle carrier maintenance shelter

The maintenance shelter beside the engineering workshop spans the two
open bays in [OpenStreetMap way 1050249811](https://www.openstreetmap.org/way/1050249811).
The [2020 SmartShelters installation report and photographs](https://smartshelters.co.nz/articles/smartshelters-nz-turnkey-solutions-for-straddle-carriers)
identify a 36.6 m long H plan, 17.2 m wide, with five stacked containers
on each side and four under an elevated working platform. The drone
photograph shows the twin gables, workshop apertures and dome used to
locate these bays. The entry photo shows an open passage beneath the
centre platform. A separate project with six tiers and a 24 m span
does not match this site's dimensions.

* The 2024 classified survey uses
  [BA32 3606](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3606.laz).
  At the exposed sides 98 and 185 class-6 points align at local
  offsets of 29.108 and 46.176 m. The older roof polygon is 2.6 to
  4.0 m east of the canopy ends. Use a corrected decimetre ring under
  the original OSM identity only on an exact source match.
* Use the returns for height. The archived flat 17.1 m top in the
  walking build becomes a fabric vault at 17.7 to 22.4 m NZVD2016.
  The nominal 19.8 m height from the project description is about
  half a metre above the surveyed rise from the apron to the crown.
  Keep the original grade datum on the record. The crossing width,
  stair geometry, platform rail, metal ribs and finishes are estimates.
  No brand marks, workers or photography are reproduced.
* The two old skyline sources omit this structure. Only append it
  when the entire archived position stream and counts agree on 2_-1.
  Cast rays through the adjoining packets to rule out duplicate coverage.
  The side containers and interrupted centre block feed the light grid
  and collisions independently of the canopy. Preserve the port access
  classification. The raised service platform is scenery.

Run with laspy, lazrs, NumPy and SciPy as for Shed 1.

```sh
python3 scripts/auckland/port-maintenance.py "$LAZ_DIR/CL2_BA32_2024_1000_3606.laz" "$WORK/service.json"
node test/port-maintenance.mjs "$WORK/service.json"
```

The 4,349-point refit excludes the same one fifth of 2 m cells as the
neighbouring workshop. For the 1,084 remaining samples, radial median
error is 0.024 m and P95 is 0.067 m. Actual vertical rays into the
walking and packed meshes hit all 1,084 points within 0.030 m median
and 0.093 m P95. Clearances apply to the simulation only. The minimum
beneath the doorway is 2.04 m across three 40 m tracks. The test checks
3,978 pedestrian positions, 2,112 light columns, five adjacent parked
carriers and the four geometry budgets. The skyline adds 216 triangles.

The same Auckland 2024 survey attribution and CC BY 4.0 terms apply.
© OpenStreetMap contributors. The derived record in
architecture-maintenance-plan.js is available under ODbL 1.0.

## Multi Cargo Office

NZ Building Outlines 3920709 and [OSM way 23907254](https://www.openstreetmap.org/way/23907254)
identify the hall on the north side of the engineering workshop.
The [port plan](https://www.poal.co.nz/sites/default/files/2024-10/Helicopter%20operations.pdf#page=3)
shows its use. A subsequent [port operations update](https://www.poal.co.nz/news-media/operations-update-25)
describes a temporary move. Preserve the source name for the outline and
omit the old generated tenant sign. These measurements represent the
2024 structure. They do not establish current occupancy.

* Use the same axes as Shed 1 and Auckland 2024 laser tile BA32_3506.
  The median offsets of the four long wall strips below 7.26 m are
  0.003–0.023 m from the adopted lines. The aerial check uses portions
  of columns 0–2, rows 16–17 of the Auckland 2024–25 0.075 m urban
  ortho BA32_1000_3506. It confirms the different roof materials,
  transverse joint, two low shoulders, west wings and paired vents.
* Retain the office as one enclosed building. The west wing steps up
  abruptly above a lower return. The laser records both heights near
  the joint. Keep the west eave projecting over the last ground hits.
  The adopted wall line beneath it is approximate. The adjoining low
  monopitch has a continuous plane mainly from class 1 points. Check
  that plane separately. Use class 6 for the other roof fits.
* Forty-five samples trace the two stair flights and the level
  landings. The median and 95th percentile residuals to this profile
  are 0.067 and 0.203 m. Thirty-four returns resolve three sloping
  covers outside the main eaves. Another 48 points locate the low
  west cover and two equipment pairs appear at separate heights in the
  shadowed recess. The pedestrian leaf near the west end
  faces the mapped short path. The other doors are inferred beneath
  those covers and at the level landing. Estimate the tread and rail
  sections, glass bands, pane sizes, cabinet use and paint. The landing
  models industrial equipment. Walking continues underneath the higher
  stair, with no implied public access to the upper door.
* Require the full old record on the walk, and the original vertex
  and index counts and position hash for the old skyline span. Replace
  precisely vertices 120–141. The rendered width, light grid and
  ground containment use the revised shape. Private paths and service
  lanes 1153134760, 1153134859 and 1153134862 remain unchanged.

```sh
python3 scripts/auckland/port-office.py "$LAZ_DIR/CL2_BA32_2024_1000_3506.laz" "$WORK/office.json"
node test/port-office.mjs "$WORK/office.json"
```

Refit after reserving one fifth of the two-thirds-metre survey cells.
The 1,871 held points include 35 on the low western monopitch. The old
packed block covers 1,804 with median absolute vertical error 0.809 m
and P95 3.983 m. All revised tiers cover 1,871 with median below
0.017 m and P95 below 0.057 m. This is a spatial replay of the same
survey epoch. The test covers 10,834 route samples, 4,071 light columns
and the actual ground and skyline triangles over the stairs and the
four covers. Counts are 4,362, 3,038 and 2,554 triangles for the
walking tiers and 356 in the skyline.

The same NZ Building Outlines, laser and aerial credits apply under
CC BY 4.0. Derived records in architecture-port-office-plan.js are
offered under ODbL 1.0. © OpenStreetMap contributors.

## Straddle Station

[NZ Building Outlines 3920703 and OSM way 531457293](https://www.openstreetmap.org/way/531457293)
refer to the same narrow high structure. Preserve the tagged name and
four levels. Interpret these as the four observed external landings
on the industrial structure. The original housing model enclosed the
vehicle entrance and placed residential floors across the bay.

Use the same local axes as Shed 1 and the Auckland 2024 LiDAR tile
BA32_3506. The Auckland urban aerial tile BA32_1000_3506, row 18,
column 2, shows the three longitudinal rooflights, the outside stairs,
the lower return and two compact units. The active record requires
the whole archived row unmodified. The packed mesh requires the exact
position hash of vertices 22–43 on the 986-vertex page and matching
index count. The neighbouring office has a separate signature.

* Across three walls, 639 returns between 3.22 and 17.04 m have
  median offsets of 37–45 mm per face. The adopted western wall is
  179.625 m along the local axis. The side walls run from that plane
  to 191.901 m. The south shield continues outside with 97 supporting
  points on a tapered face. Its top line is a conservative allowance
  above the outermost recorded hits.
* Only two returns cross the high open end inside its posts. Another
  89 occur below 3 m inside the bay, as far in as about 4 m from
  its eastern roof edge. Keep a continuous apron to the rear wall.
  Model three closed sides, an open elevated entrance, the south
  screen and a second low cover on its exterior. Keep the private
  service routes unchanged. No public access is implied.
* Four bands align at 5.56, 8.12, 10.72 and 13.33 m NZVD2016. Return
  runs on the outside stairs trace two descending lines separated
  by approximately 5.2 m. Hardware, treads, lower run, bracing, finish
  and industrial lights are estimated. The little cover is mostly
  unclassified in the laser, so require a separate stable plane and
  the corresponding aerial trace. No generated house signs remain.

```sh
python3 scripts/auckland/straddle-station.py "$LAZ_DIR/CL2_BA32_2024_1000_3506.laz" "$WORK/straddle.json"
node test/straddle-station.mjs "$WORK/straddle.json"
```

Reserve a fixed fifth of half-metre cells before replaying the
fits. On the high roof the former packed block has a median absolute
height error of 0.111 m and P95 of 0.314 m across 174 hits. Revised
medians are below 0.016 m and P95 below 0.053 m in every mesh.
On the 15 low cover samples, medians are below 0.015 m and P95
below 0.100 m. These controls are from the same survey epoch.
The test also samples the actual roof clearance, 6,344 walk positions
and 1,107 light columns over the bay, screen and cover. Geometry
counts are 2,778, 1,648 and 1,432 triangles on the walking tiers
and 218 in the skyline. CC BY 4.0 credits above apply to the LINZ
outline, elevation and aerial evidence. The derived record in
architecture-straddle-plan.js is available under ODbL 1.0.
© OpenStreetMap contributors.

## Centra Forklifts warehouse

* NZ Building Outlines 3920707 combined a gable and a low part of the
  east service row in one six-corner plan. [OpenStreetMap way 23907260](https://www.openstreetmap.org/way/23907260) identifies the warehouse.
  The [operator](https://centrafork.co.nz/contact/) lists a port branch.
  Neither source establishes a sign. Retain the label in metadata.
* Use the Shed 1 axes, Auckland 2024 LiDAR tile BA32_3506 and the
  Auckland 2024–25 urban aerial BA32_1000_3506, 7.5 cm, zero-based
  columns 1 and 2 of rows 17 and 18. The gable has a single ridge,
  an absolute crest near 11.62 m and a slope of 0.2684. Three brighter
  marks on the northern pitch have no separate raised plane. One thin
  shadow and four high outliers suggest a small aerial, excluded from
  the roof fit. Its type and dimensions are estimates.
* At the gable ends, 94 and 101 vertical returns have median absolute
  offsets of 53 and 43 mm. The two long walls are less certain. Estimate
  their insets from the hardstand edges and the narrow pitched covers
  below the main roof. Ground points under those two covers and one
  west awning number 86, 76 and 34. Leave these paths open. Doors,
  glazing, shutter, framing and finishes are inferred from industrial
  use and cover positions. No public route through the building is
  inferred.
* The three much lower east planes match one tan and two white
  rectangles in the aerial. Use class 6 for the tan roof, class 1 for
  both white roofs. Their centres have only one, one and zero ground
  returns. Perimeter returns suggest closed structures with varying
  overhang. The exact uses, wall lines and doorway positions are
  unknown. The warehouse plan records only its own wall outline. The
  three service volumes are yard equipment on that record, with their
  own light occlusion, obstructions and distant geometry.

```sh
python3 scripts/auckland/port-forklifts.py "$LAZ_DIR/CL2_BA32_2024_1000_3506.laz" "$WORK/forklifts.json"
node test/port-forklifts.mjs "$WORK/forklifts.json"
```

Reserve one fifth of half-metre cells when replaying the fits. Of 78
roof samples on the east, the original packed mesh reached just 31
and had a median absolute height error of 4.57 m on those. All four
revised meshes cover all 78, with medians under 15 mm and P95 under
45 mm. Across 482 samples on the high roof, the median falls from 95
to at most 17 mm and P95 from 215 to at most 47 mm. Ten west cover
samples outside the high eave have medians below 15 mm. All controls
are from the same survey. The walker checks 13,496 positions, including
the private mapped lanes. The two light grids check 3,277 columns.
Triangle counts are 2,296, 1,778, 1,338 and 192. The CC BY 4.0
credits above apply. The derived record in architecture-forklifts-plan.js
is available under ODbL 1.0. © OpenStreetMap contributors.

## Workshop apron

Auckland 2024–25 urban aerial BA32_1000_3506 supplies the dark seal,
the lighter southern concrete fan, pedestrian links, zebra bars and
bay hatching. Rectify zero-based 512 px blocks in rows 16 through 18,
columns 0 through 2, plus column 3 in row 17. The trace uses 12 units
per metre starting at (90, −85) on the same survey axes as Shed 1.
A shared canvas transform carries the paint to the real ground. The
two lower resolution surfaces omit paint, while retaining the slab
and seal boundaries. No new roads, access classes, parked equipment
or pedestrian routes are generated.

Require all three current port office, warehouse and station records,
the 19 parking polygons, the western zebra and ways 809867661,
1153134760, 1153134859, 1153134861, 1153134862 and 806396613. The two
approach diamonds and two bright crossings are distinct from the worn
bars to the west. Pedestrian stencils use the gate figure and observed
orientations. Keep the last diagonal stencil back from the Shed 1
wall. The paint geometry passes 960 clearance probes against the walls,
steps and service equipment. Wear, stencil
details and line segments obscured by parked vehicles are estimates.

The short southern crossing faces a low service room. Its northern
stripe ends 2.15 m before the wall. Faint lines in shadow turn west
on this landing. Immediately east, the yellow band in the orthophoto
agrees with a raised run in the 2024 laser survey. The optional
port-forklifts.py replay finds 50 returns between 2.72 and 3.38 m
NZVD2016 over 11.92 m in strip 2242. The centre line slopes −0.0168
on the local axes. The upper 26 returns fit heights from 3.11 to
3.14 m, about 0.8 m above grade. A tapered barrier represents this
edge. Its cross section, seams and paint finish are estimates. Test
the route from the east doors around the short end of the barrier,
walk the crossing in three positions and check both sides of the run.
The yard remains private.

```sh
node test/port-markings.mjs "$WORK/workshop.json"
python3 scripts/auckland/workshop-paint.py "$RGB_DIR/BA32_1000_3506.tiff" "$WORK/workshop.json"
```

The optional replay checks projection against the same source aerial,
not a separate survey. All 16 bright crossing bars are lighter than
the gaps on both sides. The 14 walking symbols have positive median
green excess. Sample the longer line segments roughly every 25 cm.
Within 15 cm of the projected centre line, 2,114 of 2,252 white
samples exceed their flanks by 15 levels and 1,401 of 1,690 amber
samples have an increase of over eight in red minus blue. The CC BY
4.0 aerial credits above apply. The derived record in
quay-workshop-paint.js is available under ODbL 1.0.
© OpenStreetMap contributors.

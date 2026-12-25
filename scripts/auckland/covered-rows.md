# Houses with shared porch roofs

3744017 in Te Atatū Peninsula has a continuous low porch spanning four
entrances. See `?here=-8546.8114,-1583.3262,-1.9133,.159` and sheet
`-8_-2`. Two near-flat end bays meet the hip. Two recessed projections
carry small gables with segmental lights. The original roof outline
merged all these heights into a single volume.

## Sources and limits

KartaView contributor 40982 and Grab, sequence 3590517, 22 August 2020.
The registered measurements and their derived data use
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Only numeric observations are distributed. The [2024 Auckland classified
point cloud](https://doi.org/10.5069/G9HH6H8T), tile BA31_3533, is from
Regional Software Holdings Limited and LINZ under CC BY 4.0. Building
references are supplied by NZ Building Outlines as credited in
`public/credits.txt`.

**Same-day joins.** The two passes from [frames 28–32](https://kartaview.org/details/3590517/29)
and [frames 130–140](https://kartaview.org/details/3590517/135) share a
sequence and date. Each pass has a separate camera solution aligned to
the later roof survey. They give complementary bearings on the end bay
and porch. They cannot establish that the paint, glazing or planting
remained the same four years later. Sunlight on the light trim supplies
an approximate colour reference. The four measured wall colours transfer
to seven runs of the new perimeter. Small differences in shadow,
reflections and paint ageing remain unresolved.

The base in `covered-rows.json` places U along the row and W inward from
the street in metres. Height zero is 21.80 m on the survey datum.
Each of the following pairs independently checks the same upper opening
from two photo stations. The face index counts from zero on the fitted
wall ring.

| Face | Frames | Visible control |
| --- | --- | --- |
| 0 | [132–133](https://kartaview.org/details/3590517/133) | Three lights under a top rail |
| 2 | 133–134 | Short light above first entrance |
| 6 and 10 | 134–135 | Paired casements with curved fanlights |
| 14 | 135–136 | Short light above last entrance |
| 17 and 19 | 28–29 | Wide window with top rail and a narrow return |

For each fanlight the code projects nine stations on a circular arc
into both images. The observed rising edges must agree within 113 mm
between views and the median offset in either view must be within 54 mm
of the model. The two fitted arcs rise about 26 cm. The circular profile
and depth of the surround approximate the visible trim.

The lower openings and partly obscured returns include 14 inferred
windows. The four estimated entry leaves use the four visible gaps and
recesses in the shared porch. Individual glazing, colour, sill levels,
post sections, braces, rails and pipe details are estimates. The
inspector counts only the seven upper windows verified in pairs.

## Area and height checks

The wall polygon encloses 239.38 m². The union of the nine roof rectangles
projects over 316.60 m². In source order, the hip contributes 250.07 m²,
its rear strip 11.41 m², the end caps 8.22 and 8.04 m², the two gables
0.59 and 0.60 m², and the porch 37.68 m² of additional area, with the
remaining pitches fully overlapped in plan. This covers all the
enclosed walls and 283.29 m² of the prior 285.98 m² ring. The exposed
edges and low porch extend beyond that ring. The combined footprint
intersection over union is 88.72%.

Against 819 held-out interior roof returns the previous triangulation
had median absolute height error 8.54 cm and 90th percentile 22.1 cm.
The new walking mesh measured 1.84 and 5.23 cm and the packed skyline
1.95 and 5.28 cm respectively. This check uses the 2024 scan itself,
with a 15 cm setback from the enclosed perimeter. It does not test the
porch overhang or validate the 2020 door details.

## Four pedestrian approaches

Seven detached stone ends are visible between the paths in
[frame 135](https://kartaview.org/details/3590517/135) and
[frame 137](https://kartaview.org/details/3590517/137). The same
positions have raised returns in 2024. For example, the two longer
crests are centred at W −1.96 and −1.89 m and heights 0.67 and 0.57 m
above the survey datum. Local thickness is approximated as 0.46 m.
The mortar, stones, capping and dark tar finish are estimates. The
right pier in frame 135 and the central pier in frame 137 show pale
pointing around darker stone. Only these surveyed freestanding piers use
that contrast. The exact rock colours and pattern remain approximate.
The four gaps remain open to the path mapped by OpenStreetMap
contributors (way 1221420185). They have no inferred gates or driveways.

Two clipped end hedges and two smaller planted areas use the extents
of the 2024 returns, with approximate foliage. Profiles allow for
the grade change. The tall street trees are separate from these beds.
The derived yard measurements in `src/auckland/streetscape-yard-survey.js`
use the same photographic attribution and licence as the row above.
The test follows all four approaches in both directions, on centre and
19 cm to either side. It checks the paving connection, every exposed
stone face, clearance from hedge meshes, and step heights.

## Stepped terraces along Lone Tree Avenue

Four separate outlines (3744360–3744363) meet a bend in the same
suburb. Try `?here=-8594.2768,-1423.9243,-1.4608,.0905` and
`?here=-8574.9958,-1411.2763,-.9386,.1882`. Each has its own
wall ring, roof planes and street registration. The leading house is
about 3.6 m closer to the street than the other three in the row frame.
The repeated gable pitches intersect a long diagonal roof over the
garage. One boundary roof continues into a lower return.

**Same-day joins.** This run uses a third camera solution from
frames 439–452 in the
same sequence on the same date. The pairs below share lighting and
sometimes a frame. They sample several views of one scene. They do
not demonstrate that the finishes survived unchanged to 2024. The
five areas of wallboard and four of pale render use approximate
colour balance based on a shaded white blind and brighter trim.
The calibration names `overcast` and `evening` describe light on
those samples. They do not record weather or time of day.

| Outline | Frames | Datum in m | Interior roof probes | Median / p95 error in cm |
| --- | --- | --- | --- | --- |
| 3744360 | 442–445 | 20.10 | 390 | 3.1 / 9.0 |
| 3744361 | 444–446 | 20.00 | 384 | 3.0 / 10.2 |
| 3744362 | 446–448 | 20.00 | 391 | 2.8 / 8.8 |
| 3744363 | 448–450 | 19.90 | 384 | 3.1 / 10.0 |

The table compares fitted pitches to held-out interior samples from
BA31_3533. Including the 819 probes at 3744017, the walking triangulation
covered 2,368/2,368 points with median / p90 absolute errors of
2.52 / 6.75 cm. The packed skyline gave 2.65 / 6.81 cm. Before fitting,
2,341 points had coverage with errors of 11.68 / 60.08 cm. These are
vertical tests of exposed surfaces. They cannot prove the position of
a recessed wall or the depth of a balcony.

Two complete openings had suitable paired edge checks. Frames 442–443
locate the lower sash directly above the first shutter. Frames 448–449
locate the wide lower window behind the last railing. All other openings
use partial observations and repeated spacing. The model infers the
angled head, screens hiding the upper sills, entry details, shutter
panels and concealed sides. The balcony lips use quadratic arcs with
separate deck surfaces and an inset rear edge. The return depth,
rail gaps, joints, cap profiles and canopy thickness are approximate.

Frames 444–450 show aggregate slabs, side landings and clipped gardens.
The route to each staircase turns off the slab beside the shutter.
The driveway crossing joins the seal of OpenStreetMap way 44084488.
Ten short wall runs and 15 clipped strips follow the photographs and
changes of height in the later scan. In front of the second home,
three separate raised crowns have 2024 upper returns near 22 m on
the survey datum, with the paths near 19.5 m. The additional shrubs
and strap plants approximate the silhouettes. The species, individual
shoots and exact paving shade are unknown. The yard and planting
observations in `src/auckland/streetscape-yard-survey.js` and
`src/auckland/vegetation-photo-beds.js` share the licence above.

`test/balcony-rows.mjs` checks both edges of all eight screens at
three detail levels, both directions on each approach and garage
slab, and both 18 cm offsets beside the centre. The test uses emitted
obstacles, stair heights and planted geometry. It checks clearance
along the turn and verifies that the crossings reach road level.

### Window treatments

The open portion of each curtain is stored as fractional left and
right edges of the visible glass, rounded to twelfths in the renderer.
A pair of equal values describes a closed curtain. Clear glass gets
the interval 0 to 1. These controls set the fabric behind the glass
and the projection of the clear area onto the room and street. The
surface reflections still respond to the sky. There is no photograph
or baked lighting in a pane.

* Frames 443 and 444
  show a pale roller across the visible top of the first high opening
  and a short valance over the sheer below. The model extends the
  roller to the hidden sill. The valance drop is about 12% of the
  lower glazing height.
* Frames 445 and 446
  show folds across the exposed part of the second upper window and
  a narrow gathering on the right at ground level.
* Frames 447 and 448
  show a light pleated curtain across the third lower window.
  Frames 449 and 450
  show the last curtain drawn mostly to the right. Both high windows
  look dark in the visible area, so the model leaves them clear.

The lower sash above the first garage shows horizontal slats. On its
rectified centre the dominant pitch is 43.6 mm in frame 444. Weaker
peaks occur at 45.0 and 44.2 mm in frames 442 and 445. The light is
too narrow for the paired short-pane audit in
[street-cladding.md](street-cladding.md). The record therefore marks
44 mm as an estimated repeat. The dimensions and paint of the
furnishings, their state outside the 2020 photographs and the rooms
behind them are unknown.

## Raked end house on the bend

At `?here=-8605.0258,-1425.6562,-.8154,.1985` the roof of
3744280 rises above the left shutter. A separate high window and a
lower opening share the return. This outline previously had one
archived floor. Two sets of light heads and a deep upper return
support two floors on the new plan. Its height datum is 20.80 m.

**Same-day joins.** Frames 439–442
overlap the run above. A local camera fit uses the measured roof edges
of this house, with the original plan stamp as a guard. The source,
date, licence and same-day limits are those above. The lower light
above the garage has a paired check in frames 440 and 441. Each of
the two narrow lights on the return is 40 cm across. Their outside
edges agree across frames 439, 440 and 441. Only the three complete
openings count towards the inspector total.

The narrow check needs an explicit index, a registered undivided
opening at least 80 cm high and at least three distinct frames.
Opposing edges must have opposite contrast of at least 18 levels,
agree in width within 5 cm of each other and of the proposed span,
and pass the usual head and sill checks. General windows retain the
48 cm minimum width. The raked light above the garage, the partially
visible glass behind the terrace, the door and the sidelight remain
estimates. The plaster sample between 2.96 and 4.41 m above datum
avoids the bright streak at the upper corner. The canopy, side columns
and garden piers use that same approximate cream.

The sealed court continues to the foot of the stairs with a left
turn toward the crossing. The masonry skirt follows the exposed rail.
The raised walls, two step heights in the screen and clipped strip
agree with the later returns. Their precise thickness, the metalwork,
door fittings, paving finish and concealed rear elevations are inferred.
`test/slope-front.mjs` follows the rise through both approaches on
16 tracks including offsets up to 1.47 m beside the garage centre.
It checks the raked opening, narrow panes, roof lights and stair skirt
in the emitted mesh.

### Roof and area checks

The enclosed plan is 120.96 m². The main pitches and forward returns
project over 137.09 m². The two curved covers bring the union to
144.96 m². A low rear cover extends a further 11.03 m², giving
155.98 m² after rounding. All walls are inside this projection.
Of the old 165.01 m² ring, 141.61 m² falls within the roof union
(78.94% intersection over union). The remaining 23.40 m² is mostly
beside the canopy and stairs (14.87 m²) and along the right flank
(7.70 m²). All class 6 returns above 2.35 m there fall within
18 cm of an edge of the surveyed roofs.

The rear cover has no supporting street photograph. In BA31_3533,
111 of 135 first returns in the building and unclassified groups
on its exposed area agree to 15.5 cm with a level surface 2.562 m
above datum. Each of twelve cells contains at least five supporting
points. The exact pitch, finish and the arrangement of supports are
unknown. The model extends the lower sheet beneath the main eave to
the wall. It adds no obstacles on the ground.

The 421 held-out interior probes have median and p95 absolute errors
of 2.72 and 10.14 cm. All 13 errors above 15 cm remain included.
Eight at the upper return and four at the garage include vertical
surfaces well below the roof, raising the mean to
11.78 cm. Across all six homes 2,789/2,789 probes reach the walking
roof, with median and p90 errors of 2.57 and 6.86 cm. The packed
skyline gives 2.69 and 7.03 cm. The prior scene covered 2,762 probes
with median and p90 errors of 12.14 and 57.40 cm.

## Two exposed sides at Vin Santo Lane

Houses 3743973 and 3744333 lie on opposite sides of the lane in
sheet `-7_-2`. The five camera stations come from one pass on 22 August
2020 by KartaView contributor 40982 and Grab, sequence 3590517,
frames 281–285. Adapted measurements are available under CC BY-SA 4.0.
The pose solution uses the alignment of the give-way triangle, roof
corners, vertical edges and repeated points on opposite walls. This
checks the geometry of the 2020 photographs against 2024 laser data.
It cannot verify the current paint, glazing or curtain choices.

The 2024 Auckland classified point cloud BA31_3533 from Regional
Software Holdings Limited and LINZ, CC BY 4.0, supplies both parallel
ridges, the lower wings and the independent heights of projecting
slabs. There are 1,060 class 6 points within 8.6 cm of the eight
flat ledges. Each spans at least 3.8 m of the supporting wall with
at least six returns in each of six intervals. A repeated 2.99 m
difference in height supports an additional room level on the
downhill wall only. The doors and paths on that elevation are still
inferred. The landing and overhead clearance use the lowest slab
as the upper limit.

| Survey ID | Fully checked openings | Cladding | Held-out roof probes | Median / p95 |
| --- | --- | --- | ---: | ---: |
| 3743973 | Two short offset lights in 283, 284 and 285 | 110 mm vertical repeat, 284–285 | 1,012 | 1.5 / 6.9 cm |
| 3744333 | Three lights and a return window in 283 and 284 | 110 and 115 mm vertical repeats, 283–284 | 1,014 | 1.5 / 10.8 cm |

The survey links each measured light to its directed wall. A left
return with a partly hidden jamb and a right return behind the palm
are estimates. Neither enters the inspector's count of six windows.
On the right, horizontal blinds are visible in the nearer two windows
and the first return. The 43 and 44 mm pitches are estimates from the
central glass, where neither a tree nor a glazing stop crosses the
stripes. They lack the full-aperture checks used for measured slats.
The tops and sides of two lower glazed openings behind fencing are
visible. Their sills, functions and surrounding fittings remain
estimates. They receive glazing with no public route through them.

Two separate strips in frame 283 show horizontal boards on the
left projecting room at about 155 mm. The corresponding return
around the right courtyard shows 155 mm and 150 mm. Much of this
angle is lost behind trees in 282 and outside the field of view in
284. Only the repeat is used. The pale paint on those returns and
the finish of unobserved walls are estimates from the measured
neighbouring panels. Three additional partly visible openings on
the right return remain estimates, excluded from the verified count.
Frames 283 and 284 also locate a projecting cabinet and a drainpipe
on each house. The replay checks contrast at the two cabinet slots,
horizontal divisions, lower edges and the adjacent wall joints.
The pipe bends, lamp sizes, colours and hardware are approximate.

The projected roof and slab unions cover 255.85 and 272.65 m². Every
wall vertex lies within them. The corresponding enclosed areas are
199.93 and 198.75 m² before rounding the plan to decimetres. The
older 2017 NZ Building Outlines rings from LINZ cover 264.84 and
335.85 m². Their intersections with the modelled roofs measure
210.18 and 264.30 m². The largest differences include lower open
platforms, areas with vegetation or exposed ground, and a projection
at the rear of the second house. The wall rings do not assert
enclosure on those uncertain portions. Unseen materials, joinery,
supports and railings are approximate or omitted.

### Distinguishing a canopy from an enclosed room

At 3744333 a low, nearly level 2024 roof covers an outdoor flight
between two decks. The wall retreats to the tall return seen in
frame 283 in 2020. This removes 17.53 m² from the enclosed plan.
The low roof and the full 272.65 m² projected roof area remain in
the walking and distant models. The older view does not establish
the age, material or light transmission of the present cover.

For this check, keep GPS time, scanner channel and point source
identifier when reading the LAZ file. In each roof rectangle,
remove a 22.5 cm rim, then test class 6 returns within 12 cm of
the recorded surface. Look for a later echo from the same laser
shot, inside the same rectangle and at least 70 cm below the sheet.
Count each shot once. The candidate has 62 matching shots among
436 surface returns. The neighbouring enclosed wing has three
among 316. The paired echoes include 28 on the deck plane. The
returns support two levels at +1.662 and +2.554 m relative to 17.8 m
NZVD2016. The fitted stair follows the rising band between them.
The individual tread count, soffit, post sections and screen finish
are estimates. The outer screen and closed house remain obstacles.

These echo tests are candidate checks. They can respond to an eave,
tree canopy, balcony or partial overlap with another sheet. The
separate landing heights, screen, neighbouring solid wing and
photographed return are required to interpret this example.

`test/side-survey.mjs` checks the side openings in the inspector,
prevents an inferred entrance on those walls and walks both approaches
in both directions with lateral offsets. Its 12 tracks have 3,558
floor samples, maximum rise 12.8 cm and minimum clearance 2.35 m below
the measured ledges. An additional eight tracks across the private
platforms test 1,448 floor positions with a maximum step of 17.84 cm.
The tests also check grade transitions, the screen, the wall under
the roof and the previous behaviour of unrelated garden steps.

## Replay

Use the dependencies from [house-frontages.md](house-frontages.md), a
read-only prior checkout at `dd206123` with its original sheets, the
BA31_3533 LAZ file and a local cache of the permitted processed frames
from [street-cladding.md](street-cladding.md). The photo option checks
the paired lights and curves. Keep the comparison output out of the
repository.

```sh
python3 scripts/auckland/house-frontages.py --wings scripts/auckland/covered-rows.json \
  --photos "$cache" "$work" "$tile"
node scripts/auckland/register-frontages.mjs "$prior" "$work" "$work/covered.js"
cmp "$work/covered.js" src/auckland/architecture-covered-row-data.js
node test/architecture-frontages.mjs "$work/frontage-checks.json" "$prior"
node test/street-cladding.mjs
node test/covered-rows.mjs
node test/balcony-rows.mjs
node test/slope-front.mjs
node test/side-survey.mjs
node test/house-rooms.mjs
node test/survey-evidence.mjs
```

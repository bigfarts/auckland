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
[frames 439–452](https://kartaview.org/details/3590517/445) in the
same sequence on the same date. The pairs below share lighting and
sometimes a frame. They sample several views of one scene. They do
not demonstrate that the finishes survived unchanged to 2024. The
five areas of wallboard and four of pale render use approximate
colour balance based on a shaded white blind and brighter trim.
The calibration names `overcast` and `evening` describe light on
those samples. They do not record weather or time of day.

| Outline | Frames | Datum in m | Interior roof probes | Median / p95 error in cm |
| --- | --- | --- | --- | --- |
| 3744360 | [442–445](https://kartaview.org/details/3590517/443) | 20.10 | 390 | 3.1 / 9.0 |
| 3744361 | [444–446](https://kartaview.org/details/3590517/446) | 20.00 | 384 | 3.0 / 10.2 |
| 3744362 | [446–448](https://kartaview.org/details/3590517/447) | 20.00 | 391 | 2.8 / 8.8 |
| 3744363 | [448–450](https://kartaview.org/details/3590517/449) | 19.90 | 384 | 3.1 / 10.0 |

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

* [Frames 443 and 444](https://kartaview.org/details/3590517/444)
  show a pale roller across the visible top of the first high opening
  and a short valance over the sheer below. The model extends the
  roller to the hidden sill. The valance drop is about 12% of the
  lower glazing height.
* [Frames 445 and 446](https://kartaview.org/details/3590517/446)
  show folds across the exposed part of the second upper window and
  a narrow gathering on the right at ground level.
* [Frames 447 and 448](https://kartaview.org/details/3590517/448)
  show a light pleated curtain across the third lower window.
  [Frames 449 and 450](https://kartaview.org/details/3590517/450)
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
node test/house-rooms.mjs
node test/survey-evidence.mjs
```

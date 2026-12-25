# Kerbs, paths and missing verge trees

The first attached profile covers [Tuscany Way](https://www.openstreetmap.org/way/44673207)
on sheet `-8_-2`. The narrower lane opens out around three parking
pockets. The prior 6.88 m symmetric seal displaced one side of the
grass strip into the road. See the [covered row](covered-rows.md) and
`?here=-8546.8114,-1583.3262,-1.9133,.159`.

## What was measured

The Auckland 2024 classified point cloud, tile BA31_3533, is from
[Regional Software Holdings Limited and LINZ](https://doi.org/10.5069/G9HH6H8T),
CC BY 4.0. The reference frame is NZTM metres east and south from
1756000 E, 5919600 N, with NZVD2016 height. Street and path geometry
© OpenStreetMap contributors, ODbL 1.0. The derived profile database in
`src/auckland/streetscape-berm-survey.js` is available under ODbL 1.0.

Short transects across both sides of the existing route combine an
outward step in the class 2 ground heights with the local change in
laser intensity. The search subtracts the broader cross slope. Each
accepted transect must have enough returns, a distinct response on
both sides and a clear through-lane or parking signature.

* 51 through sections give a median width of 5.10 m. The 57 wider
  sections inside the three pockets give 7.65 m. Keep the pockets in
  the seal polygon so through traffic follows the narrower alignment.
* Across these 216 kerb observations, median distance to the line fell
  from 1.083 m to 0.051 m. The 90th percentile fell from 1.806 to 0.186 m.
  These are fit residuals on the same scan. The short transitions,
  junction curves and gaps behind parked vehicles are interpolated.
* 26 transverse intensity strips locate the dark walking surface between
  two grass verges. Median centre error fell from 0.488 m to 0.072 m.
  The 1.56 m mapped width remains approximate. The four household paths
  connect to the adjusted walk. The crossing endpoints remain fixed.
* Six separate groups have 85–185 class 5 returns each within 1.97 m.
  Use their horizontal medians for the estimated roots, nearby class 2
  median for the base, 99th percentile for the top, and 95th percentile
  radial extent for each approximate crown. Keep the surveyed tip when
  the walking grade and measured base differ. Crown forms, lower limbs
  and species are estimates.

**Same-day photo checks.** KartaView contributor 40982 and Grab,
[sequence 3590517](https://kartaview.org/details/3590517/130),
22 August 2020. The adapted image observations in `berm-profiles.py`
are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Registered frames 130–131, 134–137 and 136–139 show three of the
slender street trees. The distance of their visible stem bases from
the projected survey positions, converted to transverse metres at
the model depth, is 0.128 m median and 0.316 m maximum over ten views.
This is an image-plane check. The street camera alone gives weak depth
for a trunk almost directly ahead. No photos ship with the viewer.

## Registration and replay

The usual turning-kerb registration verifies all eleven road and
path stamps and both original seal rings before changing anything.
Grouped offsets use metres in the tests, 5 cm for lane or walk splices
and 2 cm for polygon splices in the sheet. Each inserted lane knot
preserves every pre-existing node. The street trees require the same
accepted registration in the walking mesh. For the packed skyline
the survey matches the neighbouring block geometry and skips stems
that are already in the page.

Using the Python dependencies in [house-frontages.md](house-frontages.md)
and the local cache layout in [street-cladding.md](street-cladding.md),
run the following from the repository root. The optional photo argument
checks the ten projected bases using the archived camera calibrations.

```sh
python3 scripts/auckland/berm-profiles.py "$tile" --photos "$cache"
node test/berm-profiles.mjs
node test/covered-rows.mjs
node test/turning-heads.mjs
```

The tests corrupt every ring and way separately and verify that the
changes fail together. They compare both walking decoders and the
packed skyline, the shared street graph, the kerb mesh, clearance
from each trunk to paving and the four approaches in both directions.

## A lane and its continuation across two sheets

[Vin Santo Lane](https://www.openstreetmap.org/way/88605589) crosses
the border of `-8_-2` and `-7_-2` in Te Atatū Peninsula. Compare
`?here=-8378.139,-1580.440,-2.23186,.0605` and
`?here=-8364.993,-1573.911,-2.17145,.0498`.
The archived seal was a 9.78 m ribbon, wide enough for the parking
pass to place cars over the narrow verges. The matched edge profiles
in `src/auckland/streetscape-lane-survey.js` restore the two kerbs.
The existing pavement and junction nodes stay in place. Additional
centre points follow the surveyed white line without changing turns.

The same 2024 BA31_3533 cloud and coordinate system apply. Local
along and across distances use the basis of the corner wall at
3743973 in `covered-rows.json`. A half-metre run of cross sections
along the original way tests both banks for a local grade change and
intensity contrast. The accepted through sections exclude flared
junctions and the wider bay. Strongly occluded gaps use interpolated
kerbs, including beneath the trees along the southern bank.

* 63 through profiles give a median 5.65 m width. A further 19
  sections measure the 8.20 m pocket on the northern side. For those
  164 bank observations, the median residual is 0.066 m and the
  90th percentile is 0.251 m. Previously these were 2.092 m and
  2.502 m. These are fit errors on the original scan.
* 34 reflective points near the white centre line and 38 near the
  transverse bar are 0.053 m and 0.055 m from the fitted lines at
  the median. The outlined triangle and short yellow broken line
  are photo observations. Their paint thickness and dash intervals
  use the usual street defaults.
* Seven missing crowns each have 423–550 class 5 points within
  2.33 m of the estimated root. The base uses the local median of
  3–34 class 2 returns inside 0.85 m. The constrained radial extent
  uses the 95th percentile within this sampling radius. It can
  understate wider crowns or include a neighbouring branch. Species,
  growth habit and the bases of partly hidden trees remain estimates.
* The road and footpath splices use 5 cm sheet units and the kerbs
  use 2 cm units. The overlap controls agree where the survey clips
  meet. The independently stamped lane and earlier Tuscany Way
  profiles can coexist on the western sheet.

**Same-day image checks.** KartaView contributor 40982 and Grab,
sequence 3590517, frames 281–287, 22 August 2020. Adapted post,
paint and stem observations use
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The public processed images are kept out of the viewer. The four
visible tree bases in 11 calibrated views of those trunks give median
and maximum transverse discrepancies of 0.146 m and 0.249 m. These
are same-day checks on the fit, with several years between the images
and the scan. The mounted sign is largely hidden behind the last tree.
Its visible white post in frames 282–284 triangulates to approximately
(−8344.210, −1568.841) on the regional grid. The existing sign pass
places the board within 0.2 m, so no additional post is needed.
The road and path data derived from © OpenStreetMap contributors
are available under ODbL 1.0.

```sh
python3 scripts/auckland/lane-profiles.py "$tile" --photos "$cache"
node test/lane-profiles.mjs
node test/berm-profiles.mjs
node test/side-survey.mjs
```

The lane test checks both street decoders and the packed vegetation,
perturbs each road and ring, checks that paint stays on the seal,
then walks the lane and the mapped footpath in both directions.
The two independent house approaches are exercised by the last test.

## Street-side beds and suspended lights

The lane also has two dark green columns. Frames 281 and 282 show
the curved arms, disc and pendant housing. Frames 283–287 show the
second lantern almost end-on beyond the white bar. The 2024 scan has
six and seven elevated shaft returns near the two posts and three
and two further returns near the outer ends of the brackets. The
fitted posts sit on opposite verges. The estimated 5.9 m mounting
height and 1.45–1.49 m projections drive the geometry and the actual
light source. A later lamp or pole survey supersedes either site.
The opposite verge had an inferred bulge into the grass at the
junction. Its corrected line follows the intensity and height change
beside the shore post.

Two sides of the houses are registered to the same wall and lane
stamps in `src/auckland/streetscape-side-beds.js`. The signed sides
leave the entrances on Provence Esplanade independent. Neither
hedge is interpreted as a door, a drive or a drop in the kerb.

* The low reddish hedge and green hedge return median upper foliage
  heights of 1.446 and 1.625 m in six and twenty usable sections. The
  southern planting in the scan is taller than in the 2020 frames.
  The strip of pale stone beneath it and the warmer northern colour
  are taken from the older photographs. Density, tone and exact
  spacing of the clipped plants are estimates.
* The southern screen has a narrow grid above close vertical boards.
  The view changes between frames 282, 283 and 284 constrain six
  post heads. The 2024 scan contributes 61 upper returns near that
  line with median lateral fit error 0.081 m. The screen uses seven
  bays over 13.25 m. At the obscured western end the short join,
  low retaining timbers and dense taller foliage continue the
  photographed treatment to the mapped side divider. The exact
  fence return and height behind the tree are estimates.
* The ringed trunk and arching foliage in frames 282 and 283
  correspond to 413 high returns within 2.9 m of the estimated
  palm base. The 99th percentile reaches 27.56 m NZVD2016, about
  9.23 m above the local ground median. The measured crown is
  offset from the trunk and approximately 2.66 m in radius.
  Its feather-like form is a visual classification.

These adapted observations use the same KartaView contributor 40982
and Grab, sequence 3590517, frames 281–287, 22 August 2020, CC BY-SA
4.0. All scan measurements use the Auckland 2024 tile cited above.
Run the lane checks above and `node test/lane-gardens.mjs`. The
latter checks 69 hedge centres and the actual foliage vertices,
fence length, both streetlight lenses, near and block placements,
and whether the registered gravel strip reaches the paving pass.

## Shelduck Way return

The clipped garden on the Shelduck Way side of 3747001 appears
under the narrow stair window in KartaView 3595337 frames 64–66.
The 2024 laser coverage shows taller foliage than the 17 May 2020
views. The signed return uses edge 6 of the original building ring
and the public footpath 1230448574. The main entrance, crossing and
steps still use Wallace Road.

On BA31_2735, measure along the directed wall and 0.2 to 2.7 m
outward. Keep classes 3–5 at 0.6 to 3 m above the 11.8 m datum.
Class 2 points at −0.40 to 0.35 m supply the ground comparison.

| Along wall in m | Foliage hits | Ground hits | Median distance out in m | Median foliage above datum in m | Median ground above datum in m |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.05–3.15 | 46 | 29 | 1.773 | 1.937 | 0.029 |
| 3.15–9.70 | 91 | 59 | 1.672 | 1.725 | 0.004 |
| 9.70–13.20 | 40 | 30 | 1.453 | 1.492 | −0.106 |

The longest gap between projected foliage hits is 25 cm or less.
The planted line steps down with the measured heights and slopes
between the section centres. A shared profile follows the fall of
the terrain. The section widths approximate the middle 90% of the
foliage returns. Species, individual plant spacing and trim shape
are estimates. The lower window sill remains obscured.

Run `node test/side-hedge.mjs` to check the whole strip and split
blocks, the leaf tips against the public paving and wall, the ring
and path stamps and a walk in both directions at three offsets.
`node test/lane-gardens.mjs` checks the earlier registrations.

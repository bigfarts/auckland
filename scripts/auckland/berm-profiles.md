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

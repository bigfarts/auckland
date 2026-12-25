# Riverhead School, School Road

The large western plan 3773507 crossed a parking bay, three four-square
games and a netball court. The older 2664934 plan on the east stopped
short of a teaching block on the southern bank. The corrections preserve
both identities and the roads. They distinguish the occupied walls, the
open ground under a first-floor gallery and the edges of the roof above.

## Sources

* Auckland Council [2024–25 urban aerial survey, 7.5 cm](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_2122.json),
  BA31_1000_2122. The large white school roof has a charcoal western end.
  The southern wing is still under construction here. The surface colours
  and paving extents come from this view, with position checked against
  laser heights because elevated objects lean in the image.
* Auckland 2024 laser survey by Woolpert, BA31_1000_2122, via LINZ and
  OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9), © RSHL and Auckland Council.
  Imagery © Auckland Council. Older NZ Building Outlines and parcel
  alignments © Toitū Te Whenua LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Western building](https://www.openstreetmap.org/way/635942839),
  [older classroom wing](https://www.openstreetmap.org/way/339068505)
  and the [drive](https://www.openstreetmap.org/way/602721160)
  © OpenStreetMap contributors. Site data in
  `src/auckland/architecture-riverhead-plan.js` is available under
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
* [Pacific Environments](https://www.pacificenvironments.co.nz/portfolio/riverhead-school)
  shows the open two-level gallery, light metal posts and vertical rails,
  horizontal siding and classroom joinery beside the play area.
  [MPM](https://www.mpm.co.nz/projects/riverhead-school/) describes the
  earlier redevelopment, with the old buildings removed for play space.
  The principal's account in the
  [September 2024 Kumeū Courier, p. 8](https://www.kumeucourier.co.nz/uploads/issues/Kumeu%20Courier%20September%202024.pdf#page=8)
  describes how the new classrooms link the two buildings.
  [Riverhead School](https://www.riverhead.school.nz/about-us) confirms
  the additional two-storey building. No reference photos are distributed.

## Interpreting the surveys

Survey coordinates are NZTM2000, with local east measured from E 1756000
and local south from N 5919600. The frame starts at (−13660.8, −11646.6)
and follows a baseline of (22.6, 7.4) m. Heights use NZVD2016.

The two LiDAR dates are decisive. Source 2331 recorded the site on 19 May
2024 local time. The later strip 2531 on 27 June fills the gap between the
hipped return and the new south wing. In the interior of the joining roof
none of 260 first-date single building returns fit the later plane within
20 cm. On the second date all 392 do. The model uses the later connected
surface. The low independent link to the west remains open underneath.
Scaffolding, cranes and construction materials are excluded.

The exposed core of the old western plan, after allowing for roof edges
and retained neighbours, spans 904 m². It includes 14,896 ground returns
and 155 single class 6 returns. The latter include small clusters near
the canopy edges. Neither the aerial nor the points show a continuing
building across the painted courts. On the east the new roof extends
676 m² beyond the old plan, including the overhangs and link.

The two-level gallery returns around the corner. On that short return
196 measurements are near grade and 115 near the deck at 21.85 m.
The two flights turn at a diagonal landing with a median elevation of
20.374 m. The top landing measures 21.850 m. The switchback is a visual
reconstruction and an obstacle at grade. Walking upstairs is unsupported.
The exposed base on the southern slope, materials, post spacing and
window layout are estimates. The laser survey locates nine small
upstands on the long western roof. Their function is unknown. The very
bright sunlit sheets in the aerial cannot give an exact albedo. The
model keeps the dark end roof separate and lowers the diffuse white of
the sheets to retain shading at the folds.

Three unmeasured parcel divisions cross the court or stair. They are
excluded only at their exact original endpoints under a valid building
registration. Separately mapped fences, the other bank and the existing
basketball and netball equipment remain independent.

## Reproduction

From the project root run the following checks. The optional point replay
uses NumPy, laspy with lazrs, SciPy, rasterio and Shapely 2. A class 6 cache
without flight IDs cannot distinguish the construction phases.

```sh
node test/riverhead.mjs
python3 scripts/auckland/riverhead.py /path/to/BA31_2122.laz /tmp/riverhead.json
node test/riverhead.mjs /tmp/riverhead.json
```

Nine plane fits with spatially held-out 2 m cells have median errors
between 0.9 and 1.8 cm. The separate mesh comparison casts rays through
the highest single class 6 sample in each occupied half-metre square
on strip 2531, excluding 63 cm at the exterior boundary. This includes
upstands and stray returns. Across 8,340 positions the absolute vertical
error is 1.6 cm median and 6.8 cm at the 95th percentile at close range.
The packed skyline measures 1.8 and 6.9 cm. Mean absolute error is
about 8 cm. These values describe roof heights at the sampled positions.
Wall accuracy still needs independent post-construction measurements.

The test also checks all three walking levels, the map, both original
packed ranges, a changed point in each packed axis and the index jumps
between ranges. Of 1,212 path samples, 949 used to intersect the former
outlines. All tested positions now clear walls, posts and inferred fences.
At the 505 under-cover points the minimum ray clearance is 2.27 m across
all four levels.

## Five open shelters

The 2024 aerial resolves five separate shade covers that were rendered
as solid buildings. 3657124 and 3657156 have short raised spines and
bowed green fabric edges. Two smaller fabric sails, 3657153 and 3657154,
share poles. For both, the measured heights fit a sagging quadratic
surface. The straight-sided white structure 3657155 corresponds to
[OSM 339068557](https://www.openstreetmap.org/way/339068557). Its
four planes meet at a point. The aerial shows separate narrow corner
shadows bridging the gap to the roof shadow. The survey shows 167 ground
returns under its old footprint and no points in the wall band between
19.55 and 20.39 m. The shadow pattern and absence of walls support
an open pavilion. Furnishings underneath remain uncertain.

The five old footprints contain 1,246 ground returns and just two
intermediate-height returns in that band. Use both LiDAR strips and
retain multiple returns on the small sails. Some cloth points were
classified as foliage. At the pool, a nearby tree overlaps the cover
so use single class 6 returns there. Two blue shades in the pool area
appear in the aerial but have no high returns in the LiDAR. Those
seasonal covers remain unmodelled.

From the project root run the additional surface check after generating
the main samples. The geometry checks do not require the original LAZ.

```sh
python3 scripts/auckland/riverhead-shades.py /path/to/BA31_2122.laz /tmp/shades.json
node test/riverhead.mjs /tmp/riverhead.json /tmp/shades.json
```

Of 550 high-surface samples across the five covers, the largest
per-cover 95th percentile height residual is 11.1 cm across walking
and packed representations. Two crossing paths per shelter test 1,010
positions per level. The tests check all five archived spans, the
preserved identities, shared supports and the separate roof and ground
surfaces. The playground equipment has a separate check.

## Play frame

The photograph from Pacific Environments shows timber posts, white
bars with suspended handholds, a green slide, diagonal climbing rails
and blue rope work. Two of the visible platforms are hexagonal in the
aerial. Returns from both flights place them at 20.047 and 20.558 m.
The two lower landings at the ends of the hanging run measure 19.244
and 19.642 m. The ground below is roughly 18.66 m. The pole tops,
handholds, rope connections and rounded moulding are estimates.
This is a walking obstacle. Climbing and moving the equipment are
outside the simulation.

```sh
node test/riverhead-play.mjs
python3 scripts/auckland/riverhead-play.py /path/to/BA31_2122.laz /tmp/frame.json
node test/riverhead-play.mjs /tmp/frame.json
```

The optional check uses the same flight sections as the reconstruction.
It checks agreement with the survey, without measuring construction
accuracy independently. Across 42 and 38 returns on the large decks
the respective median vertical discrepancies are 1.0 and 1.6 cm.
On the smaller landings, 8 and 18 returns give 5.4 and 7.3 cm.
The slide has 11 surface returns, with a median discrepancy of 3.9 cm
at close range. The 44 elevated measurements between the small landings
give a median elevation of 20.971 m. They do not resolve individual
handle positions, so the test compares only the bar elevation there.
Seven walking lines check 567 positions at each walking level, including
clearance under the suspended handles and the nearby shade. A single
chunk owns the geometry and contacts. It leaves the school and shade
records and the distant building silhouettes unchanged.

# School entrances and terrain contacts

The generic campus builder uses the existing school classification, footprint edges, entrance estimates, mapped road and path geometry, and local terrain. It also consults the [school entrance hints](../../src/auckland/school-grounds-data.js) where available. These are part of the same OSM, LINZ and Auckland survey archives credited by the viewer. The daylight room work has its own [glazing replay](survey-glazing.md).

## Physical contacts

A short canopy follows the door bay. Its supports leave the jambs and narrow notice cases clear. A knee brace bears on the post or on solid wall. The fit reserves space for the steps first, including where a canopy on a perpendicular wall could otherwise obstruct a flight.

At a road edge the fit checks both the [sealed surface](../../src/auckland/road-footprint.js) and the nearest mapped ground road. An estimated canopy and its walking surface can shorten or lose a corner bay. A shallow cover can project without footpath posts. Where even a short cover would stand in a lane, the door keeps only the room available for a threshold. When the carriageway reaches the wall, the fit omits the concrete and its walking profile. The underlying road and wall geometry can still conflict.

The threshold keeps the original centre and doorway width. Its elevation depends on the uphill end, the available headroom and the actual triangles of the sloping walk. The walk can cross a corner of the sill even when the terrain clears it. The fit checks the points where the edges of the sill cross the diagonals of the paving panels.

When a level slab or a single downhill tread cannot reach the ground, a [short flight](../../src/auckland/architecture-campus-steps.js) can step down to the exposed edges. Each of up to four additional treads uses a 190 mm rise. A tight fit can shorten the going from 266 to 241 mm. The walk only counts as support where a landing is well inside its measured panel edges. The sides can extend independently in response to the measured slope. A tight return can shorten the covered end of a step. The fit checks nearby walls, paths, trees, available height and the first ground contact beyond the rim. Severe slopes, tight corners or a low lintel can still leave a partly buried doorway or an unregistered step. The data does not survey these individual flights.

The [covered walk](../../src/auckland/architecture-campus-landing.js) follows the terrain beneath the canopy. The surface and its walking profile share panel endpoints and triangle diagonals, including a possible crossfall at both ends. The solver samples the panel corners and edge midpoints and can subdivide again at a grade break. The maximum step and terrain checks in the replay are sampled fit checks in the viewer. These estimates are unsuitable for accessibility or construction assessments.

A short connection needs an existing path across the frontage or a mapped path or driveway ending towards the entrance. The fitted strip reaches just inside the seal across its full width. The grade, surrounding buildings, tree stems and adjacent roads can veto the fit. The strip is a reconstruction from the two endpoints. The data does not show whether missing pavement actually exists in the gap.

Some mapped bridges and outdoor stairs run into a covered school walk. Near ground level the camera follows the higher of the mapped pedestrian deck and the actual campus concrete. A short transition preserves the paving grade at the edge when a deck ends below ground. This only uses loaded school surfaces. Road decks and separate elevated spans keep their own floors.

The [turf index](../../src/auckland/vegetation-mulch.js) uses the worker's walking profiles to exclude grass under the concrete and taper the last blade fans towards the edge. This also covers modeled stairs and garage aprons. The independently streamed ground keeps its original surface mask. Disposal of the owning geometry removes the matching footprint.

## Signage

A campus name often occurs on many related buildings. Repeated signs now require a plausible public approach, a matching entrance hint or a separately identified hall. A generic notice case needs a named school or hall, space beside the doorway, and either a mapped entrance at that door or an aligned pedestrian approach. The papers are illustrative colour, type and drawing patterns without real schedules or personal information. The viewer does not establish the existence or current location of a sign, poster or entrance from a business or school name.

## Replay

Run these tests from the project root.

* `node test/campus-landings.mjs` sends rays through concrete triangles at Pomaria Road School, Massey High School, the Zea Buccat Gymnasium and Balmoral School. It checks the approach to ways 599024459 and 1482960978, the uphill threshold, camera surfaces and turf cover.
* `node test/campus-thresholds.mjs` checks eleven further entrances including Richmond Road School, Green Bay Primary, Shelly Park School, McAuley High and Auckland Grammar. It measures top clearance, matches tread triangles to the walking profiles, checks the post and wall positions and repeats a real slope with obstructions. It walks the camera towards each door on three tracks.
* `node test/campus-bridges.mjs` checks pedestrian deck contacts at 15 campus buildings. The test samples points clear of building footprints, checks the higher of overlapping surfaces and verifies that nearby domestic profiles stay separate.
* `node test/campus-kerbs.mjs` checks the concrete and posts at 12 road frontages, including the shallow returns on Great South Road and three camera tracks at Fermi Lane.
* `node test/vegetation-steps.mjs` checks disposal, late arrival, overlapping chunks and wind clearance at both plant quality settings.
* `node test/campus-notices.mjs` checks the three print variants, their material and unlit atlas faces, post positions and suppressed signs.
* `node --single-threaded test/campus-glazing.mjs --contacts` runs the general campus inventory and the [contact checks](../../test/campus-coverage.mjs) together. The inventory uses the existing glazing prefilter and excludes the separately measured roof-facet inventory.

## December 2026 replay

At street detail the 4,223 pages contained 6,318 modeled campus buildings in the glazing sample. Of these, 5,828 received 10,474 covered walks and 162 received 169 short links. The contacts replay sampled the walking surface at 1,839,315 points across the panel strips. The lowest sampled point was about 4.9 mm below supporting ground. The greatest upstand was about 204 mm. Each link reached the mapped surface by at least 82 mm at the tested points.

The street replay has 22,348 registered thresholds and 3,863 extra downhill treads. The largest sampled drop over a tread edge remains about 209 mm. The comparison matched each original threshold by building, rear centre, width and orientation. Of 21,848 original thresholds, 21,843 retained their position. Of these, 1,451 rose and none became more deeply covered at the sampled points. Another 505 gained walking profiles.

Before fitting the kerbs, a separate probe found 13 covered walks across the seal at 12 sites, including 19 posts. It also found eight sill edges on the seal. Three on Great South Road could still fit with less depth. Five projections were omitted because even the rear edge crossed a road. These were at McNaughton Way and the hospital link over Link Road and North Shore Hospital Road.

Each registered sill is sampled at 55 points. The replay counts a conflict when the supporting terrain including the paving offset, or another walking surface, rises more than 10 mm above the sill. The counts overlap because the same sill can meet both the ground and the covered walk.

| Sampled condition | Before | After |
| --- | ---: | ---: |
| Terrain above the sill | 244 | 39 |
| Other walking surface above the sill | 506 | 32 |
| Either condition | 626 | 59 |

Of the 505 newly registered sills, seven still meet a higher walking surface. The replay cannot check omitted or unregistered thresholds, and samples can miss local extremes between probes. The direct ray comparisons check a smaller selection of actual mesh triangles.

The pedestrian bridge comparison sampled 11,371 contacts on 19 ways. Before the change 6,157 samples placed the camera floor more than 8 mm below the concrete, by up to 351 mm. The repeated test found none. This checks height at the meeting surfaces. A step off an elevated deck onto a lower path can still have a large drop.

The replay counted 1,110 name faces and 155 notice cases, including 12 junior patterns and 5 hall patterns. All 155 had a clear space directly in front of the notice at canopy-post depth. Before these controls, the equivalent sample contained 3,325 name faces and 4,455 generic noticeboards.

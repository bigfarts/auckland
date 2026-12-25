# School entrances and terrain contacts

The generic campus builder uses the existing school classification, footprint edges, entrance estimates, mapped road and path geometry, and local terrain. It also consults the [school entrance hints](../../src/auckland/school-grounds-data.js) where available. These are part of the same OSM, LINZ and Auckland survey archives credited by the viewer. The daylight room work has its own [glazing replay](survey-glazing.md).

## Physical contacts

A short canopy now follows the actual door bay. Its supports leave the jambs and narrow notice cases clear. A knee brace bears on the post or on solid wall. Where a door crosses a slope, the uphill end sets the level of the threshold within the available headroom. A second tread can support the exposed low side. A steep or constrained approach can still leave a part-buried sill. An unresolved high edge does not acquire a new walking step.

The [covered walk](../../src/auckland/architecture-campus-landing.js) follows the terrain beneath the canopy. The surface and its walking profile share panel endpoints and triangle diagonals, including a possible crossfall at both ends. The solver samples the panel corners and edge midpoints and can subdivide again at a grade break. The maximum step and terrain checks in the replay are sampled fit checks in the viewer. These estimates are unsuitable for accessibility or construction assessments.

A short connection needs an existing path across the frontage or a mapped path or driveway ending towards the entrance. The fitted strip reaches just inside the seal across its full width. The grade, surrounding buildings, tree stems and adjacent roads can veto the fit. The strip is a reconstruction from the two endpoints. The data does not show whether missing pavement actually exists in the gap.

The [turf index](../../src/auckland/vegetation-mulch.js) uses the worker's walking profiles to exclude grass under the concrete and taper the last blade fans towards the edge. This also covers modeled stairs and garage aprons. The independently streamed ground keeps its original surface mask. Disposal of the owning geometry removes the matching footprint.

## Signage

A campus name often occurs on many related buildings. Repeated signs now require a plausible public approach, a matching entrance hint or a separately identified hall. A generic notice case needs a named school or hall, space beside the doorway, and either a mapped entrance at that door or an aligned pedestrian approach. The papers are illustrative colour, type and drawing patterns without real schedules or personal information. The viewer does not establish the existence or current location of a sign, poster or entrance from a business or school name.

## Replay

Run these tests from the project root.

* `node test/campus-landings.mjs` sends rays through concrete triangles at Pomaria Road School, Massey High School, the Zea Buccat Gymnasium and Balmoral School. It checks the approach to ways 599024459 and 1482960978, the uphill threshold, camera surfaces and turf cover.
* `node test/vegetation-steps.mjs` checks disposal, late arrival, overlapping chunks and wind clearance at both plant quality settings.
* `node test/campus-notices.mjs` checks the three print variants, their material and unlit atlas faces, post positions and suppressed signs.
* `node --single-threaded test/campus-glazing.mjs --contacts` runs the general campus inventory and the [contact checks](../../test/campus-coverage.mjs) together. The inventory uses the existing glazing prefilter and excludes the separately measured roof-facet inventory.

## December 2026 replay

At street detail the 4,223 pages contained 6,318 modeled campus buildings in the glazing sample. Of these, 5,829 received 10,477 covered walks and 162 received 169 short links. The contacts replay sampled the walking surface at 1,839,825 points across the panel strips. The lowest sampled point was about 4.9 mm below supporting ground. The greatest upstand was about 204 mm. Each link reached the mapped surface by at least 82 mm at the tested points.

There were 21,848 registered thresholds and 2,170 extra downhill treads. The largest sampled drop over a tread edge was about 209 mm. At 244 registered thresholds the continuous terrain still covered part of a level sill by more than 10 mm. The replay cannot check omitted or unregistered thresholds, and samples can miss local extremes between probes. The four-building ray comparison is a separate check of the actual mesh triangles.

The replay counted 1,110 name faces and 155 notice cases, including 12 junior patterns and 5 hall patterns. All 155 had a clear space directly in front of the notice at canopy-post depth. Before these controls, the equivalent sample contained 3,325 name faces and 4,455 generic noticeboards.

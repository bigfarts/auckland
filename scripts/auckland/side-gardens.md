# Side parking strips over garden

A standalone home without a garage can have a generated parking strip
past the front wall. The strip ends 5.23 m behind that wall. A survey
check of the whole strip removed 111 such guesses on 79 sheets, including
nine at two-storey homes. The original thresholds and walking paths stay
in place. The strips had extended about 1.86 km in total from the road
edge. The fence planner now covers 44 of their centre lines.

The [primary crossing survey](vehicle_crossings.py) looks for crossing
locations at the road. This pass considers the entire private side yard
as well. It leaves previously registered crossings alone, including
outdated observations. It also keeps approaches beside detached garages,
street-facing garage doors, identified walks and mapped drives. The
[separate garage check](drive-sides.md) handles unsupported openings.

## Evidence and limits

1. The [scanner](side-drive-rows.mjs) uses the worker's house and street
   planners. It skips attributed entrances, calibrated sites, uncertain
   outlines and the edges of the loaded sheet. Of 25,675 candidate
   side drives, 19,148 remained for the [survey check](side_gardens.py).
   Paired coverage was available at 19,146 of these.
2. Sample Auckland Council's 2024–25 imagery at 60 cm and the Auckland
   2024 LiDAR surface and terrain grids at 1 m. Set aside a fifth of
   each grid before calculating the colour and height fractions.
   Require at least 85% grass-like cover and at most 8% probable paving
   inside the yard. Look on both wheel tracks and outside the strip.
   A grassy centre between concrete tracks is insufficient. Also require
   grass at the street end, low elevations along at least 72% of the
   strip and no tall tree canopy in the sampled cells.
3. The [secondary record](../../src/auckland/streetscape-side-gardens.js)
   stores the prior crossing checksum and sheet key against the house
   identifier. A change to the original floor, footprint, driveway,
   road or parcel limits invalidates the fit. The existing crossing
   planner still checks for priority uses and registered gaps.

In the reserved cells, 1,634 of 1,717 private-side samples had a grass
response and five resembled paving. At the street end, 34 of 841 samples
resembled paving. These regions overlap near the boundary. Low returns
accounted for 745 of 840 height samples. These are consistency checks on
the same acquisitions. They cannot rule out driving on grass or tell us
the exact fence, legal access, or changes since capture.

## Reproduction

Reuse the [outline audit](outline-audit.md) output directory as
`OUTLINES` and the [street surveys](street-surveys.md) cache as
`SURVEY`. Use an empty working directory for `WORK`. The checks use
Node.js and the same Python dependencies as the garage check.

```sh
node scripts/auckland/side-drive-rows.mjs "$OUTLINES" > "$WORK/side.jsonl"
python3 scripts/auckland/side_gardens.py "$WORK/side.jsonl" "$SURVEY" "$WORK/side.js"
cmp "$WORK/side.js" src/auckland/streetscape-side-gardens.js
node test/side-gardens.mjs
node test/vehicle-crossings.mjs
```

The first test compares every door, footpath, fence clearance and kerb
crossing with the original automatic layout. The second replays the
primary survey. The [credits](../../public/credits.txt) cover the source
surveys and OpenStreetMap contributors. The derived table is available
under ODbL 1.0.

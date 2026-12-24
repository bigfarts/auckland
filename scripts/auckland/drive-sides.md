# Garden frontages

At homes without a mapped drive, the viewer can guess an integral garage
and choose its side from a seed. This creates a shutter, a slab right
across a lawn, a vehicle gap in a fence and a kerb opening. The 2024
surface and 2024–25 aerial surveys support changing 899 guesses on 293
sheets. For 893 the approach is garden, so the unsupported shutter and
car path are omitted. Six have a strong paved alternative at the other
end of the same wall. The original door, steps and public path stay
in place. The normal fence planner can fill the redundant opening where
the frontage supports fencing. The test finds that physical boundary runs now cover 448 previously
open drive centre lines.

## Evidence

* Start with ordinary detached homes with positive NZ Building Outline
  IDs. Skip the [outline audit](outline-audit.md) discrepancy and
  weak-height lists, named buildings, recorded doors, mapped drives,
  known façade surveys, registered garage approaches, unit blocks,
  service yards, schools, shops and the reserved sheet. Stay 53 m inside
  loaded sheets. This left 336,522 candidates, 57,859 with a possible
  guessed garage. These are counts for the source snapshot.
* Test the opposite side using the live entrance, slope, tree and
  streetscape planners. Compare only two plausible unrecorded drive
  alignments at a named street, with room for the pedestrian path.
  8,938 pairs qualified. 8,918 had enough samples for both vehicle
  and pedestrian strips. An additional 5,423 original drives were
  considered separately where that paired test was unavailable, for
  example on narrow walls or skew frontages. For this second group
  the existing drive and footpath both need a clear physical run.
  5,398 had enough survey coverage.
* Use Auckland Council's 2024–25 urban orthophotos, sampled from the
  viewer's 60 cm pages, plus Auckland 2024 LiDAR terrain and surface
  grids from [the regional survey](street-surveys.md). Work in NZTM.
  Leave out a fifth of cell centres on each grid before fitting. Look
  for broad low green surfaces rather than a narrow grass median or
  a shadow. Exclude the last metre into the street. Check paving close
  to the wall, at the garden edge and across the approach. Require
  elevated roof returns behind the door. Do not infer a new opening
  from a vehicle or a driveway terminating at an unrelated wall.
* For the garden cases require more than 87% private-side vegetation
  and less than 11% mineral cover near the wall and 22% by the gate.
  Require more than 72% low laser returns in the strip and reject tall
  objects above 2.32 m. Defer to a plausible paved alternative. Move
  a bay only at its prior width where a continuous mineral approach,
  crossing and low surface coincide with the opposite end of the wall
  and the existing door and stairs remain clear.
* When the paired trial is unavailable, require at least a 7 m run,
  over 93% vegetation on the private part, over 45% on the shoulders,
  at most 8% near-wall mineral cover and over 84% low laser returns.
  Reject crossings under tall cover or across existing recorded gaps.
  This found 213 further possible gardens. Five had changes to walking
  access, leaving 208 additional retirements. A single trial can never
  justify adding or relocating a door.
* Replay both layouts. Across both groups 70 corrections are on two-storey
  buildings and 157 concern previously double-width openings. The runtime
  checks the footprint, floor and roof
  dimensions, original openings, front wall, road geometry and existing
  registrations. Measured approaches take priority. A moved opening
  must still fit the wall, sill, neighbours and original entrance. No
  extra side drive is generated when the front is left as garden.

Of the withheld cells, 309 of 9,762 over retired drives in the paired
group had a grey paving response and 3,285 of 3,498 were close to ground.
For the second group those counts are 46 of 2,837 and 963 of 999.
At the moved bays, the paving count rose from 9 of 83 cells to 74 of 80 cells. Low
returns rose from 19 of 28 to 26 of 27. These are spatial checks on
the same acquisitions. They cannot verify a door or its precise width,
exclude a grass vehicle track, identify current ownership or establish
legal access. The remaining pedestrian paths and wall
openings are estimates. No additional photographs are shipped.

## Replay

Use Node.js and a Python environment with NumPy, OpenCV, Rasterio,
Pillow, SciPy and Shapely 2. Set `OUTLINES` to the directory holding `bad.json`
and `empty.json` and `SURVEY` to the shared rasters. Use a temporary
directory for `WORK`. Compare both outputs before accepting an update.

```sh
node scripts/auckland/drive-side-rows.mjs "$OUTLINES" > "$WORK/fronts.jsonl"
python3 scripts/auckland/drive_sides.py "$WORK/fronts.jsonl" "$SURVEY" "$WORK/strips.jsonl"
node scripts/auckland/register-drive-sides.mjs "$WORK/strips.jsonl" "$WORK/gardens.js" "$WORK/index.json"
cmp "$WORK/gardens.js" src/auckland/architecture-garden-data.js
cmp "$WORK/index.json" test/drive-side-pages.json
node test/drive-sides.mjs
```

The test reads the shipped plans without raw imagery. It compares
entrances, exact stair layout, walk geometry and physical fence
clearance, casts twelve rays into each old opening and each moved
opening at two levels of detail, and checks that later changes
invalidate the fit. The [credits](../../public/credits.txt) cover the
source surveys and OpenStreetMap contributors. The converted database
is available under ODbL 1.0.

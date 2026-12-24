# Garage openings on mapped driveways

The survey fits likely openings to 76 individual buildings on 35 walking
sheets. It adds 49 openings where the house previously had none, moves
25 and narrows two. Of the 76, 39 have enough space and visible paving for
a broad opening. The normal-width estimate is 2.64 m, with up to 4.89 m
for two vehicles. Both are limited by the wall, structural margin, house
entrance and grade. These are estimated classes. A top-down photograph
cannot establish the exact door width, enclosure, style or recess.

Of 43,661 unshared driveway ends, 7,600 met a wall at a suitable angle.
1,300 already aligned to within 75 cm of a bay, 2,732 pointed elsewhere
and 3,568 had no bay. That comparison includes outbuildings. A drive
can end beside the building, under an open carport or on a parking pad.
The counts do not measure citywide error.

## Selection

1. Read actual driveway use and endpoints from the [Geofabrik NZ
   extract](renewed-sites.md). Require an unshared OSM node, one clearly
   closest wall, an unambiguous approach and the same archived way at
   the threshold. Project the final direction onto the wall. Check an
   unobstructed, car-width passage and a connection to the existing lane.
   Protect recorded entrances, approaches and service uses.
2. Compare the surface and terrain grids from the [regional LiDAR
   cache](street-surveys.md) and the 60 cm aerial tiles on both approaches.
   Test ground clearance, slope, paving and foliage. Require the roof to
   start near the wall, with continuous high returns behind it. A 4.86 m
   long vehicle rectangle must fit the plan. New openings also require
   either substantial height or a pitched roof with clear apron evidence.
   A double opening needs both paved shoulders and a broad roof.
3. Use [the native photographs](entry_images.py) to inspect alignment,
   pavement edges, vehicle positions and eave setbacks. This is the same
   Auckland Council acquisition at 7.5 cm sampling, so it provides a
   finer visual check rather than an independent survey date. Leave
   uncertain parking courts, deep shadows, trees, offsets, suspected
   shelters and competing driveways unchanged. The retained observations
   in [entry-review.json](entry-review.json) bind the building ID, plan
   stamp, way ID, lane stamp, edge and aperture width and station in cm.
4. Replay the actual meshes at both detail levels. Check the finished
   shutter with twelve rays, the grade, apron lip, foot connection, door
   and stair clearance. Broad approaches have a tapered private slab
   clipped to the mapped driveway. No public crossing is added. The
   runtime also requires an unchanged original garage estimate and the
   same original wall and stamped footprint and driveway.

At the 25 relocated openings, mean support from unobstructed, low,
pavement-coloured samples rises from 7.7% to 96.8%. The mean shift is
6.34 m. These are selection statistics. Neighbouring samples can share a
pixel. They are not accuracy estimates. The [check table](entry-bay-references.json)
stores the ID and change, building centre, target centre, approach
direction, former bay and door centres, prior foot link, current and
former hardstanding fractions, roof support, high returns at the inside
and outside edges, and left and right verge fractions.

## Replay

Use the same Python packages and 23 December 2026 PBF as the
[footprint review](renewed-sites.md). Run from the application root, with
a fresh local directory for WORK. SURVEY contains the DEM and DSM grids.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/entry_ends.py "$PBF" "$WORK"
node scripts/auckland/entry-walls.mjs "$WORK"
python3 scripts/auckland/survey_bays.py "$WORK" "$SURVEY"
node scripts/auckland/register-entry-bays.mjs "$WORK"
cmp "$WORK/architecture-entry-bays.js" src/auckland/architecture-entry-bays.js
cmp "$WORK/entry-bay-references.json" scripts/auckland/entry-bay-references.json
node test/entry-bays.mjs
```

To inspect native windows, run
`python3 scripts/auckland/entry_images.py "$WORK"`. Each local image
is centred on the proposed wall station and rotated to face the house
from the lane. The cyan overlay follows the tested driveway direction.
Use `--discover` on the registration command to examine the larger pool
of mesh-compatible placements before visual review. This mode is for
inspection only. Neither script writes into the application.

Contains © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The review, reference and converted bay tables use [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The LiDAR and aerial observations use Auckland Council and Toitū Te
Whenua LINZ sources, CC BY 4.0. See the [source credits](../../public/credits.txt).

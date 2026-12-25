# Inferred driveways through standing garden boundaries

A speculative garage can cut a driveway across a measured fence. At some
homes the only part remaining is a short screen carrying the letterbox.
This survey retires the inferred shutter and its strip at 79 addresses
on 65 sheets. The standard house frontage and garden planners form the
new wall, with no texture, fence height, post or window overrides.

## Evidence

Use the [outline audit](outline-audit.md) and
[regional elevation grids](street-surveys.md). The inputs are the LINZ
NZ Building Outlines and NZ Primary Parcels, Auckland 2024 terrain and
surface models at 1 m, Auckland Council urban orthophotos 2024–25 at 60 cm
and the road and private access data credited in
[credits](../../public/credits.txt). Coordinates use NZTM2000. Elevations
use NZVD2016.

* Recreate the actual approaches for ordinary houses and exclude disputed
  outlines, registered entrances, protected buildings, conflicts with
  measured drives or walks, uncertain road alignments and the reserved
  sheet. Work at least 35 m inside each sheet. Recheck candidates with
  neighbouring sheets loaded.
* Intersect the speculative vehicle strip with its measured straight
  boundary. Use the observed run or opening where present. Require a
  height of at least 0.8 m, a clear title crossing and sufficient room
  in front of the house. At an ordinary home keep a distinct walk and
  put the drive centre at least 65 cm inside the occupied interval.
  Where a separate mapped lane serves the door, allow 32 cm of
  registration tolerance at the end of a measured run.
* Reserve one in five cells on each grid. In the remaining cells require
  an elevated roof behind the proposed door, low ground in front, and
  elevated returns over 53 cm in at least half of the boundary band.
  Across the approach between the house and the boundary, require at
  least 14 photo samples, at least 88% vegetation colour and at most
  8% mineral paving. Test the near end, middle and crossing separately.
  Check excess green against local brightness to reduce errors where
  grass colour bleeds over narrow paving in the compressed orthophoto.
* The resulting 83 proposals go through the street and building workers.
  Reject a change to the doorstep, stair geometry or original walk.
  Require the walk clear of barriers and fixtures, the same mapped
  lane and mailbox where used, at least 1.05 m of actual extra boundary
  on this owner's guide, and no remaining garage on either walking mesh.
  One proposal changed a step and three did not recover enough panel.

The 79 accepted corrections include five two-storey houses and 16
double-width openings. The existing fence planner restores 311.4 m along
the corresponding guides. The original 147 treads are retained.
Of 811 reserved approach samples, 799 have vegetation colour and nine
look mineral. Of 103 reserved cells in the narrow band across the former
driveways, 54 have returns above 53 cm. A thin fence may occupy just part
of that band. These are held-out checks within the same properties and
the same surveys. They do not establish the actual room use or the
existence, material or colour of a door. Other entrances, changed
surveys, ambiguous gardens and measured crossings are left alone.

### Mapped central access

At 8 Sydney Street the driveway mapped as OpenStreetMap way 1362574104
meets the front door. The old planner also generated a garage and paved
strip nearly five metres to one side. In the [native 7.5 cm orthophoto](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_2905.tiff)
around E 1758243, N 5925655 the central approach is paved and the adjacent
strip crosses garden. All 26 approach samples are vegetated. Four of
five grid cells in the outer band have elevated returns. Preserve the
central route, door, steps, letterbox and 1.56 m crest. After retaining
clearance to the real drive and trees, 2.99 m of the 4.5 m observed run
renders in place of 1.48 m. The planner still includes this frontage
when the only access is the mapped lane.

## Replay

Use Node and Python with NumPy, Rasterio, Pillow, Shapely and OpenCV.
Set OUTLINES to the review directory containing bad.json and empty.json
and SURVEY to the directory with the paired dsm and dem grids. Keep the
measurements and source imagery in an ignored working directory.

```sh
D=scripts/auckland
W=screens/closed-drives
mkdir -p "$W"
node "$D/edge-rows.mjs" "$OUTLINES" > "$W/rows.jsonl"
python3 "$D/cross-wall.py" "$W/rows.jsonl" "$SURVEY" > "$W/measure.jsonl"
node "$D/register-closed-drives.mjs" "$W/measure.jsonl" "$W/drives.js" "$W/pages.json"
cmp "$W/drives.js" src/auckland/architecture-closed-drives.js
cmp "$W/pages.json" test/closed-drive-pages.json
node test/closed-drives.mjs
node test/roof-entry-facets.mjs
```

The frontage stamp binds the plan, house type, height, public road,
frontage orientation and both openings. The additional private lane, if
used, has its own ID and polyline stamp. No building footprint, road,
roof or observed crossing is edited.

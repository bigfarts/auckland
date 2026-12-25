# Entrances on shared drives

The old wall choice favoured the nearest public street, with a preference
for an enclosed civic address. A rear house may have no direct frontage
there. Another house or a high fence can lie between them. The [garage
endpoint check](entry-bays.md) covers vehicle openings. The [unserved
shutter check](unserved-doors.md) removes some guesses and deliberately
keeps the pedestrian door. Neither follows a driveway running parallel
to the side of an ordinary house all the way back to its named street.

This pass moves an inferred entrance at 99 houses in 44 suburbs. Each
new entrance faces one of 96 existing private drives. Five unsupported
garage shutters also faced an obstruction. Their old positions now use
the normal wall generator. A narrow branch uses a nominal 1.096 m
width. At 62 homes the visible paving extends to one or both sides.
Each connection continues 18 cm into the drive to close the seam.
The door position, steps, exact paving, wall finish and windows remain
estimates. The model indicates a physical connection only. It cannot establish legal access.

## Selection

* [Inventory](lane-entry-rows.mjs) 357,999 uncomplicated positive-ID
  dwelling outlines on 1,235 aerial sheets. Omit known outline issues,
  sheet margins, special structures and separate review areas. Of 57,385
  homes near a mapped private drive, 9,459 passed the further checks for
  one enclosed civic point and an unserved, unrecorded entrance. A first
  4.5 m centre-line probe flagged 1,436 footprints and 2,939 possible
  barriers, with 3,916 in the union. It flagged 411 of the 885 speculative
  shutters here. These are screening counts. A narrow gate or a walk
  turning sideways can be usable. The sample cannot establish a citywide
  rate of misplaced doors. Two of seven comparable recorded entrances
  also had an apparent obstruction. The selector excludes all recorded
  cases regardless of their score.
* Require another wall along a drive with an endpoint within 27.5 cm of
  the centre line of the same named street. The wall has to point into
  the drive and be roughly parallel. This left 809 possible obstructions
  with an alternative. Keep existing paths, bays, recorded entrances,
  measured walls, public approaches and specialist layouts.
* [Probe](lane_entries.py) the 2024 laser surface above local terrain
  and the 2024–25 aerial at 60 cm. Check for a roof behind the wall.
  Look for low, light, neutral paving at the centre, then at offsets up
  to 2.25 m in 45 cm steps. The alternative must have level support
  from the wall towards the drive, including the part nearest the door.
  330 candidates had some optical and low-height support.
* [Check](lane-entry-clearance.mjs) the old corridor for elevated
  returns and a conflicting footprint, vegetation or poor paving support.
  The alternative needs no sampled greenery, a mean brightness of at
  least 98 on a 0–255 scale, at least 86% neutral paving and all fitting
  heights within 65 cm of ground. Require an obstruction across three
  rays on the old door and any speculative garage. Check actual rendered
  boundary runs, other footprints, measured trees, lot divisions and
  clear space along the mapped driveway. Of 156 candidates, 121 passed
  the old and new opening checks and 103 survived the route checks.
* [Register and replay](register-lane-entries.mjs) all the accepted
  positions together. Three protected overhangs and one blocked route
  were excluded. Repeat after exclusions. At the 99 retained houses,
  40 old centre rays hit another building and 59 hit a rendered barrier.
  A signature binds each to the prior opening, owner, nearby plans,
  barriers, parcel lines and civic points, the driveway and the street.
  Reordering independent building rows does not affect the match.

## Existing doors on the correct wall

At 19 more homes, an existing door already faced the drive. The new
walks preserve each door’s exact station, width and threshold. The
check excludes all buildings with a garage.
It adds no separate gate or public kerb cut.

Of 159 potential links from the original door to a parallel drive, 27
passed the initial ground and image tests. For these openings the scan
allows no high or green reserved samples. It keeps the same lateral
station throughout, with no search along this wall. Twenty passed
the route and aperture checks, and 19 passed the final replay.
The combined set covers 118 houses on 71 sheets in 47 suburbs.

## Paved shoulders

The entry point stays fixed. Wider paving uses overlapping strips along
the wall, out to 4.02 m either side of the door. The strip must connect
to the same straight segment of drive. The survey stops at any likely
building, boundary, tree or other path. Require three or more fitting
image cells and low laser support in each strip. Keep only neutral, light
surfaces with a similar brightness to the entry. Leave a 15–17 cm margin
inside the supported edge. A high return or vegetation on a reserved cell
also vetoes that strip and any more distant extension on that side.

This gives 62 wider pads across 29 suburbs, from 1.68 to 6.58 m wide.
The ground mask uses the measured angle of the drive across the full
apron, with softened outer corners. The increase is about 346 m² before
the corner rounding, measured from the wall to the drive edge. The same
door, step, lane and public connection remain active in each case.
There are 163 overlapping bands with 296 low fitting returns and 850
neutral samples out of 855 fitting pixels. The additional reserved
cells serve as exclusions for the shoulders and cannot independently
validate their outer edges.

## Checks and limits

The paired collision test made 144,690 floor probes in both directions
from the door to the named street centre via every bend of the drive.
The largest height increment was 19.0 cm. The test uses the live tread,
obstacle and parking generators. Tests also check room glazing, path
reservations, barriers against stale records and priority for newly
measured doors.

For the 99 changed doors the survey excluded one in five grid positions
in each proposed corridor from alignment and scoring. Of the 124
reserved height samples, 114 were within 65 cm of terrain. Of the 348
reserved image pixels, 338 met the paving rule. Three reserved heights exceeded 1.43 m. Parked vehicles, planting,
eaves and changes between surveys can affect these readings. Adjacent
pixels are correlated. These checks test consistency of the ground
estimate and cannot verify the exact door, presence of a garage, or
extent of the hardstand.

[Auckland 2024–25 aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
© Auckland Council, [Auckland 2024 laser models](street-surveys.md)
© Regional Software Holdings Limited, building outlines and addresses
© Toitū Te Whenua LINZ, via LINZ under CC BY 4.0. Roads and driveways
© OpenStreetMap contributors under ODbL 1.0. See the
[viewer credits](../../public/credits.txt).

## Replay

Run from the checkout root with Node and Python 3, NumPy, OpenCV and
Rasterio. Use the [outline comparison](outline-audit.md) directory
containing `bad.json` and `empty.json` as `$OUTLINES`, plus the paired
[laser rasters](street-surveys.md) as `$SURVEY`. Missing blocks cannot
supply evidence. The viewer needs no new imagery, laser files or build step.

```sh
work=screens/lane-entries
mkdir -p "$work"
node scripts/auckland/lane-entry-rows.mjs "$OUTLINES" > "$work/rows.jsonl"
python3 scripts/auckland/lane_entries.py "$work/rows.jsonl" "$SURVEY" > "$work/paving.jsonl"
node scripts/auckland/lane-entry-clearance.mjs "$work/paving.jsonl" > "$work/clear.jsonl"
python3 scripts/auckland/lane_entries.py "$work/clear.jsonl" "$SURVEY" --widths > "$work/widths.jsonl"
node --max-old-space-size=650 scripts/auckland/register-lane-entries.mjs \
  "$work/widths.jsonl" "$work/entries.js" "$work/accepted.jsonl" "$work/pages.json"
cmp "$work/entries.js" src/auckland/architecture-lane-entry-data.js
cmp "$work/pages.json" test/lane-entry-pages.json
node test/lane-entries.mjs
```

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
the normal wall generator. The short walks use a nominal 1.096 m width
and extend 18 cm into the drive to close the seam. The door position,
steps, exact paving, wall finish and windows remain estimates. The model
indicates a physical connection only. It cannot establish legal access.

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

## Checks and limits

The paired collision test made 121,958 floor probes in both directions
from the door to the named street centre via every bend of the drive.
The largest height increment was 19.0 cm. The test uses the live tread,
obstacle and parking generators. Tests also check room glazing, path
reservations, barriers against stale records and priority for newly
measured doors.

One in five grid positions in the proposed corridor was excluded from
the alignment and scoring. 114 of 124 reserved height samples were within
65 cm of terrain and 338 of 348 reserved image pixels met the paving
rule. Three reserved heights exceeded 1.43 m. Parked vehicles, planting,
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
node --max-old-space-size=650 scripts/auckland/register-lane-entries.mjs \
  "$work/clear.jsonl" "$work/entries.js" "$work/accepted.jsonl" "$work/pages.json"
cmp "$work/entries.js" src/auckland/architecture-lane-entry-data.js
cmp "$work/pages.json" test/lane-entry-pages.json
node test/lane-entries.mjs
```

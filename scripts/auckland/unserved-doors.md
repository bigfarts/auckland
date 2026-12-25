# House shutters without a vehicle approach

The [garden frontage survey](drive-sides.md) followed existing driveways.
Some homes had an inferred roller shutter even though the street and lot
planner had found no way to reach it by car. Across 205 urban sheets, this
pass restores a normal residential wall at 331 such openings. These include
68 double-width openings and 31 two-storey houses. The existing wall style
and window spacing determine the replacement façade. No new door location
is inferred.

## Evidence

The [layout scan](unserved-rows.mjs) examines one and two-storey dwellings
on positive New Zealand Building Outline IDs. It skips named sites, shops,
other occupancies, multipart and reviewed buildings, [outline discrepancies
and weak-height cases](outline-audit.md) and the reserved sheet. Keep a
54 m margin inside each sheet. The scan encounters 325,202 housing plans
and 67,993 garage layouts. After excluding registered openings and checking
the existing planner, 19,775 guessed shutters have no vehicle path.
Drop buildings with a mapped approach, kerb apron, signed crossing or
private lane nearby. In the absence of a nearby street require other
close homes in a residential area.

15,227 of the 15,233 remaining sites have sufficient overlapping samples.
[Measure the existing opening](unserved_survey.py) in NZTM using the
[2024 Auckland LiDAR terrain and surface models](street-surveys.md) and
Auckland Council 2024–25 urban orthophotos at 60 cm. Reserve one fifth
of the pixels in each grid before computing the evidence. Require a
standing roof immediately behind the shutter.

* **258 garden exposures** have low returns and continuous vegetation
  colour across the aperture and along the first 6 m. Limit grey paving,
  examine the near and far sections separately and require green
  shoulders. Narrow grey paths may take on the surrounding green tint
  in compressed imagery. Require excess green divided by luminance
  plus one of at least 0.23 at the centre and 0.17 at the lower quartile
  across the apron.
* **73 obstructed openings** face a second residential footprint occupying
  every plausible vehicle centre across the bay within 2.64 m. Require
  elevated returns inside that neighbour. Check the exposed gap for
  paving and vegetation after masking its roof. At 51 sites fewer than
  four usable photo cells remain in the gap. These require a physical
  obstruction within 1.61 m. The two registered plans must still match
  at runtime.

The [registration pass](register-unserved.mjs) tests 400 proposals using
the original and revised layouts. Exclusions include 60 blocked pedestrian
thresholds, four changed routes or screens and five failed wall checks.
It compares the pedestrian door, steps, walkable heights, paths, garage
cuts, vehicle approaches and surrounding fence runs. It projects rays into
the original shutter and checks low wall coverage in both near mesh levels.
A change to the original opening, footprint, selected street or registered
approach invalidates the estimate. Previously mapped access takes priority.

## Checks and limits

None of 636 house controls with registered, measured or lane-aligned
features passed the selection rules. A separate sample held out from the
house calibration contains 130 detached outbuildings with access evidence.
One would pass the garden rule. The layout scan excludes both groups.

At garden sites, 2,263 of 2,281 reserved photo cells register as vegetation
and 12 as grey paving. 762 of 804 height cells are close to the ground.
At blocked sites, 143 of 145 reserved returns under the obstructing plan
are elevated. Only two of 206 in the wider approach are near ground.
17 of 65 unmasked photo cells respond as grey paving in those short gaps.
The physical obstruction is important here. A pale path between homes
can run alongside the blocked elevation.

These are spatial checks on the same surveys. They cannot confirm wall
details, doors behind vegetation, covered parking or the use of grass for
vehicle access. The height observations support a roof over a plan, with
some uncertainty about its walls. The rendered window layout is an
estimate. See [source credits](../../public/credits.txt). No raw imagery
is included in the derived records.

## Reproduce

Use Node.js and Python with NumPy, OpenCV, Rasterio, Pillow and Shapely 2.
Set `OUTLINES` to the audit directory containing `bad.json` and
`empty.json`, `SURVEY` to the regional rasters and `WORK` to a scratch
directory. Compare the outputs before accepting a revised survey.

```sh
node scripts/auckland/unserved-rows.mjs "$OUTLINES" > "$WORK/sites.jsonl"
python3 scripts/auckland/unserved_survey.py "$WORK/sites.jsonl" "$SURVEY" "$WORK/checks.jsonl"
node scripts/auckland/register-unserved.mjs "$WORK/checks.jsonl" \
  "$WORK/architecture-unserved-data.js" "$WORK/unserved-pages.json" "$WORK/review.json"
cmp "$WORK/architecture-unserved-data.js" src/auckland/architecture-unserved-data.js
cmp "$WORK/unserved-pages.json" test/unserved-pages.json
python3 test/unserved-survey.py
node test/unserved-doors.mjs --all
```

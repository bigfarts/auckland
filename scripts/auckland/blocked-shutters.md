# Vegetation across inferred garage openings

The house generator can assign a garage by frontage width alone, even
when neither a driver nor a driveway could reach that side of the house.
This pass removes **41** such guesses on **26** sheets. The
ordinary residential facade fills the wall. The entrance, landing,
walk, boundary runs and registered drives stay in place.

## Evidence and limits

The [classified 2024 laser surveys](roof-primary.md#inputs) locate low
vegetation in NZTM2000, relative to the 2024 1 m terrain grid in NZVD2016.
Auckland Council's 2024–25 orthophoto at 60 cm per pixel provides a separate
check for green ground cover. The [outline audit](outline-audit.md) excludes
weak and incompatible footprints. See the [source credits](../../public/credits.txt)
for LINZ building outlines, Auckland surveys and OpenStreetMap roads.

A shutter hidden by mature vegetation, overgrown driveway or green
parking surface remains possible. The evidence describes the approach.
It cannot determine the use of the room or the number, style and position
of any actual windows. These records add no new measured doors or walls.

* Use the 91 [laser tiles](eave-lines.md#reproduce-the-91-tiles) with
  the loaded district and its neighbouring sheets. Restrict the fit to
  ordinary one- and two-storey houses where the current provisional
  opening has no mapped lane, existing driveway or alternate access.
  Exclude entrances from photos, treated sites and registered crossings.
  Leave at least 10 m inside the point cloud and 12 m inside the image.
* Reserve one in five 0.5 m laser squares before scoring, with all
  returns falling in the same square kept together. Reserve one in five
  image samples separately. The omitted index has
  `(column + 3 * row) % 5 == 4` on each grid.
* Require at least 17 points behind the aperture, with 69% or more
  classified as buildings over 1.77 m above the building base. Look
  1.08–4.5 m outwards from the opening, with a lateral margin of 18 cm.
  Demand at least 12
  vegetation returns 0.42–2.14 m above the ground, including at least
  four below 1.47 m and five within 2.87 m of the wall. Reject a nearly
  clear ground strip or a substantial building return in front of it.
* Fit a 1.82 m deep band, optionally oblique, with at least nine of these
  low returns across the width of the opening. Include both jambs in
  the gap test. No gap may reach 1.05 m. Dropping any single return
  must still leave every gap below 1.30 m.
* Independently sample the approach between 1.02 and 4.98 m out from
  the shutter. Require over 83% vegetation colour and at most 10%
  plausible pale paving. Check the shoulders, central strip, near
  edge, exposure and lower quartile of green excess too.
* Verify that both detailed meshes actually draw the original shutter
  and both revised meshes close its low wall. Require the existing
  threshold, stair, walk and all nearby path and fence segments to
  match. The runtime signature binds the proposal to the original
  plan, opening sizes, positions and nearby road. A later mapped drive,
  observed entrance or altered signature takes priority.

## Review

84 of the 91 tiles contained at least one eligible opening or comparison
site. Of 1,317 unserved house shutters with usable evidence, 57 passed
the laser and colour tests. Nine had an existing obstruction at the
pedestrian threshold and seven changed a collision volume when the
facade was rebuilt. Those 16 remain unchanged. The 41 accepted openings
include ten double-width bays and six two-storey houses. The median
fitted band contains 38 vegetation returns and its median widest gap
is 36 cm.

The test compares the doorway and steps, nearby fixtures, all 152
collision volumes in the detailed meshes and every position and index
in the distant geometry. All match the prior house. The two near meshes
also pass the shutter and low-wall ray checks.

The four exploratory windows were AZ31_4836, BA31_3432, BA32_2302 and
BB32_1420. Every accepted site had vegetation in the 0.42–2.14 m height
range in the reserved part of the fitted band. At 37 sites this included
returns below 1.47 m. These observations share the same surveys and
classification as the fit.

| Reserved samples | Pilot, 4 homes | Other tiles, 37 homes |
| --- | ---: | ---: |
| Elevated building returns behind wall | 52 / 54 | 891 / 975 |
| Vegetation returns 0.42–2.14 m above ground across the opening | 27 / 81 | 378 / 1,165 |
| Of these, below 1.47 m | 8 | 200 |
| Vegetation-coloured pixels | 22 / 22 | 252 / 254 |

None of 55 house controls with a mapped lane or a registered vehicle
approach passed the laser and colour rules. One of 49 detached-building
controls did pass. The comparison flags a possible conflict with
a mapped lane. It cannot determine the state of the actual door. The
selector excludes all controls and leaves detached garages and sheds
unchanged.

## Reproduce

Use Node.js and Python 3.11 with NumPy, SciPy, Pillow, Shapely 2,
Rasterio, laspy and lazrs. From the project root, prepare `OUTLINES`
with the `bad.json` and `empty.json` files, `SURVEY` with the
[regional height grids](street-surveys.md) under `dem`, and a scratch
directory `WORK`. Set `"$@"` to the local paths of the 91 LAZ files
as in [the tile list](eave-lines.md#reproduce-the-91-tiles), using
the same abbreviated filenames. The following commands use local data
only. No raw imagery or laser returns ship in the new records.

```sh
python3 scripts/auckland/shutter_points.py "$@" > "$WORK/tiles.json"
node scripts/auckland/blocked-shutters.mjs "$OUTLINES" "$WORK/tiles.json" > "$WORK/sites.jsonl"
python3 scripts/auckland/shutter_points.py --survey "$SURVEY" --rows "$WORK/sites.jsonl" \
  "$@" > "$WORK/shutters.jsonl"
node scripts/auckland/register-shutters.mjs "$WORK/shutters.jsonl" \
  "$WORK/blocked.js" "$WORK/blocked.json" "$WORK/review.json"
cmp "$WORK/blocked.js" src/auckland/architecture-blocked-shutters.js
cmp "$WORK/blocked.json" test/blocked-shutter-pages.json
python3 test/shutter-points.py
node test/blocked-shutters.mjs
```

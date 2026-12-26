# Garden strips across provisional vehicle entrances

When the viewer guesses an integral garage, it can also paint a driveway
from that shutter across a garden. Earlier [garden checks](drive-sides.md)
looked for open ground. The [direct laser check](blocked-shutters.md)
protected every active driveway. Here the question is whether a raised
strip crosses an otherwise unsupported drive.

At 101 houses on 98 streets, the viewer now omits the guessed shutter
and its private vehicle strip. These strips total 1,272.5 m on 80 survey
sheets. The former guesses included 15 double-width shutters and 13
two-storey homes. The pedestrian paths, their 171 steps and the nearby
barriers and fixtures keep their earlier geometry.

## Evidence

Use NZ Building Outlines from LINZ, [2024 ground and surface grids](street-surveys.md)
from Regional Software Holdings Limited via LINZ, Auckland Council
2024–25 urban imagery sampled at 60 cm per pixel and road and access
data from OpenStreetMap. See the [credits](../../public/credits.txt).
The grids are in NZTM2000 with NZVD2016 elevations.

* Start with the current frontage and the actual strip selected by the
  viewer. Exclude named structures, disputed [outlines](outline-audit.md),
  photo registrations, mapped access, known openings, shared approaches,
  recorded traces and crossing observations. Require a single straight
  vehicle strip beginning at the guessed shutter on a one- or two-storey
  home. Check the full length for mapped lanes. Keep the opening and
  walls on their original plan.
* Reserve a fifth of each grid before fitting. In each case a reserved
  cell has `(column + 3 * row) % 5 == 4`. Measure the roof just inside
  the wall. At least four out of five samples must exceed the building
  base by 1.83 m, with at least five usable cells.
* Between 1.31 and 4.95 m in front of the opening, look for a band of
  objects 0.52–2.19 m above grade. Allow the band to run at an angle.
  Require at least three occupied 1 m centres for single shutters, five
  for doubles, and two heights below 1.59 m. Leave under 1.53 m between
  occupied centres, including the two sides of the opening. Even with a
  single centre missing the gap must stay below 2.38 m. Limit overhead
  cover to one high return in the band and three in the wider area.
* Independently inspect the orthophoto in front of the shutter and along
  the actual drive. Require over 84% vegetation colour, at most 11%
  plausible pale paving and positive excess green on the aperture.
  Check the shoulders and the central corridor separately. Along the
  private strip require over 78% vegetation colour and at most 17%
  pale paving. Sample the outer run separately and end 1.21 m short
  of the road.
* Of 18,116 usable strips, 444 passed these tests. The worker then
  rejected 286 for a change to boundary segments, 24 for fixtures, 10
  for collision geometry, 12 for the walk or nearby paths and 11 for
  recorded access or a changed signature. Only the generated vehicle
  strip may disappear. Compare the stair, door, walking heights and
  surrounding paths. Probe the old and new walls at both close levels
  of detail. Require identical collision volumes, fixtures and distant
  mesh positions and indices. Sign the original plan, street and both
  openings. Store the strip vector and half-width to veto any later
  mapped lane along it.

## Controls and limits

Of the reserved cells at the final sites, 188 of 188 show an elevated
roof and 108 of 148 are over 52 cm above grade in the fitted band.
98 of those are below 2.19 m. Of 1,581 reserved image samples, 1,520
have vegetation colour and 44 resemble mineral paving.

Two of 550 lane-aligned controls and none of 137 controls with signed
openings or approaches passed the colour and height checks. The control
uses an 8 m strip normal to the opening. No control is eligible for
registration. A green driveway or overgrown yard can remain accessible.
A hedge can hide parked vehicles. These surveys do not identify the use
of the room, the actual windows or the material of a low obstruction.

For a separate check, the [91 existing laser tiles](eave-lines.md#reproduce-the-91-tiles)
cover 26 proposals with the required margin. Across the fitted band,
24 of these proposals have a largest gap below 1.55 m between individual
non-ground returns 0.40–2.35 m above the terrain. The five that also
passed the layout tests have 366 such returns, 257 below 1.60 m and
a largest gap of 31.3 cm. Four show classified vegetation. The fifth
shows a low obstruction of uncertain type. This checks the original
point spacing from the same flights as the grids. The other 96 sites
have grid and colour evidence only.

## Reproduction

Use Node.js and Python 3.11 with NumPy, Pillow, Shapely 2 and Rasterio.
Prepare `OUTLINES` with `bad.json` and `empty.json`, `SURVEY` with
the regional `dem` and `dsm` folders and a scratch directory `WORK`.
The optional point check uses laspy and lazrs with SciPy. Set `"$@"`
to the local LAZ paths from the linked tile list. The scripts read
local data and do not redistribute the aerials or the point cloud.

```sh
node scripts/auckland/planted-drives.mjs "$OUTLINES" > "$WORK/strips.jsonl"
python3 scripts/auckland/planted_drives.py "$WORK/strips.jsonl" "$SURVEY" > "$WORK/sites.json"
node scripts/auckland/register-planted.mjs "$WORK/sites.json" \
  "$WORK/planted.js" "$WORK/pages.json" "$WORK/accepted.json"
cmp "$WORK/planted.js" src/auckland/architecture-planted-drives.js
cmp "$WORK/pages.json" test/planted-pages.json
python3 scripts/auckland/planted_pulses.py "$WORK/sites.json" "$SURVEY" "$@" > "$WORK/pulses.jsonl"
python3 test/planted-drives.py
node test/planted-drives.mjs
```

The pulse file records tile, ID and a vector of counts for all hits,
low objects, classified vegetation, near-ground hits, objects below
1.6 m, and high cover, followed by the widest gap in metres.

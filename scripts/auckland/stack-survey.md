# Where a guessed chimney conflicts with a continuous roof

The walking model sometimes adds a brick shaft, pots and a TV aerial by
house style and random seed. The shaft is 84 by 65 cm, with a 96 by 75 cm
cap at least a metre above the roof. This review checks the location
where the model would put it. A clear result applies only at that point
on that version of the building.

On 1,238 urban sheets with the detailed aerial layer, 94,550 of 516,022
house-type plans carry rooftop fixture records and 876 have linked solar
arrays. The sample excludes a reference sheet, negative IDs, outline
exceptions, terraces with dedicated geometry, campus land, named plans,
solar arrays, upper setbacks, wing and tier fits, measured façades and
several other survey passes. This leaves 46,053 proposed masonry stacks,
28,232 with aerials, and 72,293 recorded fixture positions for comparison.
The [existing detector](architecture-plant.py) estimates a local summit.
A recorded summit can be a flue, vent, antenna or masonry chimney.

## Tests on each roof

1. Require 2.07 m of clearance from the outline. A 1 m DSM cell centre
   must land inside a 77 by 58 cm inset of the rotated shaft. A roof
   without that alignment receives no exclusion.
2. Estimate the local plane from at least five surface cells 1.09 to
   2.07 m away. The slope must be below 0.70, the fitted central
   elevation within 35 cm of the model roof, the absolute residuals
   below 27 cm in that ring and below 19 cm inside it. No central
   fitting sample may exceed the model support elevation by 46 cm.
3. Check the viewer's 60 cm Auckland Council aerial layer within 1.58 m.
   Reject very dark or bright patches, likely foliage and a luminance
   span of 22 or more on the 8-bit scale. In the central 81 cm, each
   channel must lie within 14 of the corresponding outer mean.
4. Reserve every fifth cell outside 80 cm on each grid before fitting.
   Require a reserved observation on each grid and veto any absolute
   plane residual of 36 cm or colour departure of 24 or more. These
   checks are part of selection.

Of 16,088 proposed positions with suitable clearance, sample alignment
and grid coverage, 2,776 pass the first three tests. The reserved cells
have a median maximum absolute height residual of 6.5 cm and a median
maximum channel departure of 5.4. 2,500 positions on 580 sheets pass
all four tests, including 1,521 with modelled aerials. None of the
29,551 similarly eligible recorded fixture positions pass the first
three tests. Those records originally came from the same DSM, so the
comparison checks consistency with existing work.

## Check against classified returns

The optional point-cloud comparison uses 20 locally available tiles from
the same 2024 flights. It does not contribute to selection. A second
plane fit uses classified building points from 1.06 to 2.07 m away.
It requires 17 returns and retains at least 12 within 22 cm after the
first fit. The central measurement includes all non-ground, non-noise
classes within a 96 by 75 cm rectangle.

* 50 accepted caps had at least three returns, 590 points in
  total. Their maximum excesses over the local plane had a median of
  5.45 cm and a 95th percentile of 21 cm. The largest was 29.1 cm.
* 1,048 of 1,224 recorded fixture controls exceeded 56 cm under
  that same test. 92 of 698 other inferred stacks also
  had a peak exceeding that threshold.

A 1 m surface model can interpolate across a small structure. The
photography can miss low-contrast features and taller objects can lean
in the image. The test cannot rule out thin pipes, a TV aerial itself,
a stack elsewhere on the same roof or later alterations. The viewer
omits the guessed supports and their accessories together. All surveyed
fixtures remain in place. There is no change to the distant atlas, which
already omits guessed stacks.

A before/after mesh replay of all 2,500 plans removes 570,060 near,
283,692 middle-distance and 30,000 far street triangles across the city.
The replay checks the number and positions of the original shafts,
checks the attached TV aerials where visible and compares collision
shapes and labels at each distance.

The per-sheet registry stores little-endian pairs of unsigned 32-bit
building IDs and signatures, encoded in base64. Each signature checks
the site, roof, wall, fixture records and centre of the proposed shaft
to the centimetre. Changing a signature disables that exclusion.

## Reproduce

Use the survey state at commit `7a923c8a` for an exact replay of this first review. Subsequent changes to plans and registrations can affect which roofs are eligible.

Run from the repository root with Node and the project dependencies.
Use Python with NumPy, Rasterio, Pillow, Shapely 2 and OpenCV. Set
`SURVEY` to the [street rasters](street-surveys.md) and `OUTLINES` to
the directory containing `bad.json` and `empty.json` from the
[outline audit](outline-audit.md). Keep intermediate files outside the
published site. See the [source credits](../../public/credits.txt).

```sh
work=screens/chimney-review
mkdir -p "$work"
node scripts/auckland/stack-sites.mjs "$OUTLINES" >"$work/sites.jsonl"
python3 scripts/auckland/stack_surface.py "$work/sites.jsonl" "$SURVEY" \
  "$work/survey.js" --audit "$work/pass.json"
cmp "$work/survey.js" src/auckland/architecture-stack-data.js
python3 test/stack-survey.py
node test/stack-survey.mjs --mesh
```

For the optional raw check, install SciPy and laspy with lazrs. Set
`CLOUD` to a directory holding the following Auckland 2024 1:1,000
LAZ tiles from [both published point clouds](roof-primary.md#inputs).
For example, `CL2_BA31_2024_1000_3649.laz` corresponds to BA31 3649.

| Sheet | Tiles |
| --- | --- |
| AZ31 | 1736, 4942 |
| BA31 | 3049, 3548, 3632, 3649, 3742, 3750, 4238, 4433, 4750 |
| BA32 | 2202, 4301, 4303, 4333, 4335, 4532 |
| BB32 | 0531, 0627, 2141 |

```sh
python3 scripts/auckland/stack_points.py "$work/sites.jsonl" \
  "$work/dense.jsonl" "$CLOUD"/*.laz --audit "$work/pass.json"
```

## Signed plans and additional laser coverage

The [supplement](stack_more.py) omits 318 more inferred stacks and
204 associated TV aerials on 185 sheets. This includes 196 signed
OpenStreetMap plans, with the original ID preserved even when it needs
more than 32 bits. A shifted plan uses its previous centre for the
random draw and its active footprint for the proposed stack location.
The signature checks the active roof and position. The existing 2,500
exclusions remain separate. No fixture observation, roof geometry or
atlas entry changes. Replaying the three distances on all 2,818 plans
checks the original shaft centres, attached aerials and unchanged
collision and label data. The additional 318 exclusions remove 73,574
near, 36,014 middle-distance and 3,816 far street triangles.

**Original grid method.** Apply the four tests above to negative IDs.
Of 1,064 eligible proposals, 219 passed the initial tests and 192 also
passed both sets of reserved pixels. None of 430 comparable recorded
fixtures passed. Where a point cloud covers the proposed position,
require the direct check below. Three grid successes were withheld and
nine were verified by both methods. This leaves 180 grid-only additions.

**Direct observations.** The modelled cap is 96 by 75 cm. Fit a plane
using the same classified ring and second fit as the original dense
comparison. Require a median absolute residual under 9 cm on the retained
ring points. Keep slopes below 0.70 and support within 35 cm of the
modelled roof elevation. Require at least five first returns classified
as building within the cap and within 16 cm of the plane. At least two
must be in the smaller 77 by 58 cm inset, with returns on both sides
of each axis across the cap. Reject any non-ground, non-noise return
23 cm or more above the plane under the cap, or 30 cm or more within a
radius of 84 cm. Lower echoes through the roof cannot supply support.

Direct returns replace the grid-centre and middle-brightness requirements.
Keep the same height, colour variation, foliage and reserved-cell vetoes
on both grids. Twenty-eight of the additional dense sites were outside
the middle brightness range. The aerial alone is weak evidence on
these roofs. The photos, DSM and classified cloud have overlapping
sources, so the comparison measures consistency on surveyed roofs.

| LAZ checks | Proposed | Recorded fixtures | Direct and grid tests passed | Of these already covered | New |
|---|---:|---:|---:|---:|---:|
| Previous 20 tiles | 777 | 1,236 | 115 | 46 | 69 |
| 46 other tiles | 678 | 1,050 | 102 | 33 | 69 |

These counts include sites with both enough ring points and at least
three returns under the cap. The previous 20 tiles were kept aside while
choosing the new tests. Two recorded fixtures there and one in the other
group passed the direct test alone. All three failed the grid checks.
The 138 new dense sites have 1,533 total cap returns and 1,508 supporting
first returns. The 95th percentile of the maximum excess by cap was
16.2 cm. A small fitting, a later alteration or a stack elsewhere on the
building can still be missed.

### Repeat the supplement

Use the same inputs as above, including both 2024 Auckland LiDAR products
via LINZ and the existing aerial archive. Supply the previous 20 LAZ files
and these additional 1:1,000 tiles in `CLOUD`. Five had no sites
sufficiently far inside the tile. Omitting them has no effect on this
version of the survey.

| Sheet | Additional tiles |
| --- | --- |
| AY30 | 4850 |
| AZ31 | 0110, 4936, 4941, 5033 |
| BA31 | 2734, 2735, 2832, 3119, 3250, 3350, 3525, 3631, 3722, 4326, 4931 |
| BA32 | 3007, 3504, 3604, 3615, 3711, 3806, 4218, 4221, 4248, 4249, 4336, 4406, 4407, 4435, 4918 |
| BB31 | 3442, 4840, 4945, 4946, 4947 |
| BB32 | 0313, 0408, 0615, 0631, 0726, 1327, 1527, 2231, 2637 |
| BB33 | 0903 |

```sh
node scripts/auckland/stack-sites.mjs "$OUTLINES" --mapped >"$work/mapped.jsonl"
python3 scripts/auckland/stack_more.py "$work/mapped.jsonl" "$SURVEY" \
  "$work/extra.js" "$CLOUD"/*.laz --audit "$work/extra.json"
git show d1eda7c3:src/auckland/architecture-stack-extra.js > "$work/earlier.js"
cmp "$work/extra.js" "$work/earlier.js"
python3 test/stack-survey.py
python3 test/stack-probes.py
node test/stack-survey.mjs --mesh
```

## Extending the checks with the 91 roof-edge tiles

Use the same [91 laser tiles](eave-lines.md#reproduce-the-91-tiles)
and registration as the wall and gutter survey. The supplemental pass
only considers a proposed masonry stack if the original renderer can
build one there. A roof that gained a fitted pitch can retain the flat
source shell used for its façade. Six proposed sites in the initial
screen already had no stack for that reason. All six are omitted.

Of 2,980 candidate stacks in the strips, 2,869 yielded a cap and a ring
of sufficient density to test. Of 4,840 recorded fittings, 4,783 had
enough samples. Eleven of those controls would have passed the cap test
alone. All eleven failed the joint test with the surface and colour
grids. The generator stops if any recorded fitting passes.

The 476 accepted points include 184 previously registered ones. The
additional 292 suppress inferred stacks on 82 map sheets, including
182 attached aerials. Five use signed OSM feature IDs. The cap tests at
the additional sites use 3,435 supporting first building returns out of
3,500 returns in the cap across 71 laser tiles. The 95th percentile of
the maximum height above the local fitted surface is 16.3 cm. These
observations support continuity under the proposed shaft. Small vents,
thin aerials or a fitting elsewhere on a roof may remain unresolved.

To reproduce this increment, use the outline audit, raster cache and
source archive at `d1eda7c3`. Run the 91-tile shell loop from the linked
survey to set the positional parameters. Use the current scripts.

```sh
git show d1eda7c3:src/auckland/architecture-stack-extra.js > "$work/earlier.js"
node scripts/auckland/stack-sites.mjs "$OUTLINES" --mapped > "$work/proposals.jsonl"
python3 scripts/auckland/stack_more.py "$work/proposals.jsonl" "$SURVEY" \
  "$work/extra.js" "$@" --previous "$work/earlier.js" --audit "$work/check.json"
cmp "$work/extra.js" src/auckland/architecture-stack-extra.js
python3 test/stack-survey.py
python3 test/stack-probes.py
node test/stack-survey.mjs --all --mesh
```

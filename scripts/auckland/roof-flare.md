# Shallow outer pitches

Some gables and hips change slope partway down. Continuing the steep
upper plane all the way to the wall can leave a low, horizontal shelf
across much of a veranda or a projecting room.

The [surface check](roof-flare.py) added an outer pitch to **56 homes on
49 walking sheets**. The median slope of the upper planes is 46.5 percent
and that of the outer planes is 18.5 percent. Both the walking mesh and
the packed skyline take the higher of the two profiles at each point.
The original ridge, hip endpoints, orientation, footprint, wall height
and storey count stay in place. The [table](../../src/auckland/architecture-flare-data.js)
uses 3,673 bytes before compression and 2,521 bytes with gzip.

## Selection and checks

1. Start with the [primary survey](roof-primary.md) outlines, omitting
   prior corrections, outlines with little height support, holes and
   mapped roof fixtures. Check single ridges 30 to 92 percent in slope
   with enough width to distinguish the two pitches. The 2024 LINZ
   one-metre surface grid gave 63,201 usable plans after coverage, area
   and edge checks. Inset each plan by 48 cm.
2. Group cells by `(column + 3 * row) % 5`. Fit on groups 0 through 2.
   Compare the old upper pitch with shallower planes that share its
   centreline and endpoints. The join must occur at least 1.25 m from
   the ridge with a further 1.59 m of sampled run. The lower slope must
   have direct support clear of the minimum eave height.
3. Require improvement on both the fitting cells and group 3. Challenge
   each proposed bend with a refitted straight roof and an independent
   plane free to turn and shift on the face showing the bend. Veto
   large unsupported rises, poor coverage on the outer section and
   substantial opposing changes on other faces. The test returned
   96 proposals. None of 856 controls with an already close surface
   produced a proposal. These controls had mean vertical error of at
   most 8 cm in each group of fitting and checking observations, with
   all individual errors below 36 cm.
4. The [packer](roof-primary-pack.mjs) withheld 31 plans on registration
   and prior use checks, then another nine on access checks. Both archives
   must match the complete prior survey. The packer checks entrance,
   garage and stair geometry. The [mesh test](../../test/architecture-primary.mjs)
   also checks that wall headroom cannot decrease and that the skyline
   and walking meshes agree within their coordinate quantisation.

## Accuracy on registered homes

Group 4 did not influence fitting, checks or acceptance. Every accepted
roof had lower mean absolute vertical error on these cells. The second
row includes only locations where the new surface rose more than 5.2 cm.

| Area | Reserved cells | Old error | New error |
| --- | ---: | ---: | ---: |
| Whole plans | 1,532 | 15.87 cm | 8.35 cm |
| Changed outer sections | 573 | 24.76 cm | 4.81 cm |

On the one registered home covered by cached classified laser points,
mean error across 749 single building returns fell from 35.86 cm to
29.96 cm. This sample is small, leaves appreciable error and shares an
acquisition with the surface grid. Nearby cells can be correlated and
the earlier survey could use measurements from the same grid. These
checks measure the proposed improvement on accepted plans. No roof
material or use of the space beneath the extension is inferred.

## Replay

Set `SURVEY` to the [shared surface grids](street-surveys.md) and
`OUTLINES` to the directory containing `empty.json` and `bad.json`
from the [outline audit](outline-audit.md). The optional dense check
uses BA31 4238 from the 2024 point survey listed in [the primary
inputs](roof-primary.md). Use Node.js and Python with NumPy, Rasterio,
Shapely 2, SciPy and laspy with lazrs.

```sh
work=$(mktemp -d)
node scripts/auckland/roof-primary-rows.mjs --refine > "$work/rows.jsonl"
python3 -B scripts/auckland/roof-flare.py "$work/rows.jsonl" "$SURVEY/dsm" "$OUTLINES" "$work/proposals.jsonl"
node scripts/auckland/roof-primary-pack.mjs "$work/proposals.jsonl" "$work/profiles.js" "$work/report.json" --flare
cmp "$work/profiles.js" src/auckland/architecture-flare-data.js
python3 -B test/architecture-flare.py
node test/architecture-primary.mjs --mesh --flare
python3 -B test/architecture-primary.py "$work/rows.jsonl" "$work/report.json" "$CONTROL/BA31_4238.laz"
```

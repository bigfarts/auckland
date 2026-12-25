# Ground returns at the edge of a crown

A 4 m canopy pixel blends the upper canopy with clear ground. In
`vegetation-understory.js`, the incidental planting pass offsets each
candidate by up to 1.72 m along both axes, but used the cell average
for height. This could produce a shoulder-high ball of foliage on a
lawn, next to a tree which was already drawn in full.

## Evidence

Use [the 1 m survey pairs](street-surveys.py) from the Auckland 2024
Part 1 and Part 2 DSM and DEM, Toitū Te Whenua Land Information
New Zealand, CC BY 4.0. Retain the elevations in NZVD2016. Calculate
differences at the same NZTM2000 pixel centres, without interpolating
under a canopy or across a missing sample.

[Replay](vegetation-bank-shrubs.py) the dry, off-motorway shrub candidate
positions from each archived page, including the separate draw used by
reduced detail. Test only candidates at least 1.4 m tall. The 1 m pixel
containing the root must show less than 25 cm of relief. Every pixel
centre within 1 m of the root and at least five of the surrounding 3×3
pixels including the centre must show less than 29 cm. Discard missing
data, neighbourhoods crossing a page edge and residuals below −18 cm.
This test accepts bare ground and very low growth. It cannot identify
species, plants below an overhang or landscaping since the survey.

The sorted, little-endian 24-bit controls identify the exact pixel,
quality phase and centre relief in four 8 cm bands. The least two bits
give the band, the third bit marks reduced quality, and the remaining
bits hold the row-major metre pixel. The 2,572 pages contain 51,676
normal and 34,787 reduced-quality **candidate** positions. Many never
pass the ordinary slope, hardscape, proximity and overlap tests.

Only a successfully placed anonymous shrub from this pass can use the
control. Retain its original planting reserve until all nearby beds have
been generated. Keep the root and contact, using the existing small
grass tuft as an approximation of 12–24 cm growth in the same slot. The
contact, shadows and level transitions follow that lower plant. Named,
measured and intentionally clipped plants, water margins, attached beds,
roadside banks and any crown with a fitted transform stay unchanged.
This pass is local to the walking blocks. It changes no packed tree,
skyline or seasonal survey.

## Verification

Run these from the repository root with the 198 paired TIFFs assembled
using the street survey manifest in a folder named `survey`.

```sh
python3 scripts/auckland/vegetation-bank-shrubs.py survey --check
node test/vegetation-bank-shrubs.mjs
```

Omit `--check` to refresh the records. Recheck the quality phases if
the order of random draws or the archive cover changes.

The test checks every record, neighbouring and protected positions,
actual mesh size, growth height and active placements on both quality
paths. At the Western Springs example the normal-quality seed at viewer
(−1963.59, 1169.14) formerly grew 1.71 m high. Its centre pixel showed
2 mm of relief, with 7 cm or less at all sample centres within 1 m. The
measured 3.6 m shrub facing the other side of the building remains.
Independent controls include Picasso Drive, East Tāmaki Road and Hapori
Whānui Lane.

In a development comparison over 825 walking blocks, the full-quality
pass retained all 4,968 shrub positions, with 30 low grass replacements
and 4,938 unchanged records, including 612 resolved crown records. The
reduced-quality pass matched 13 low tufts. At the three levels the
replacement uses 828, 182 and 60 base vertices instead of 2,285, 300
and 64, without additional materials or a new draw type.

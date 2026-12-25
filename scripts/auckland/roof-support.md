# Upper decks carrying measured installations

When a deck in the archive is set to the top of a rooftop enclosure,
the renderer places that enclosure another storey too high. The height
of its centre alone cannot distinguish duplicate equipment from a
real room over a lower slab. The [equipment screen](roof-plant-check.md)
retains these structures. This follow-up measures both surfaces.

Use the 2024 Auckland 1 m LiDAR DSM and DEM and NZ Building Outlines
from LINZ, CC BY 4.0, and building tags from © OpenStreetMap
contributors, ODbL. See the [mesh audit](mesh-heights.md) for the
survey cache, projection and limitations.

## Measurement and safeguards

- Start from the same flat roof plans and earlier fixtures as the
  equipment check. Reserve conflicting contours, assigned covers,
  prior plate measurements, blocked centres and units intersecting
  another fixture or the edge of an upper floor.
- Reserve one in every four 1 m cells by coordinate before fitting.
  Require a common lower elevation on at least 74% of the remaining
  open deck. Check the outer margin separately and reject slopes over
  1.8%. Keep at least 3.1 m above the previous level.
- Check the measured rise of every fixture on the proposed deck.
  A change of more than 35 cm requires 15 or more interior observations
  with at least 83% agreeing within 48 cm. The original upper-level
  and equipment outlines stay fixed. Additional rectangles require
  the unpacked skyline, clearance from registered equipment and 20
  or more separate samples inside each rectangle.
- Require a training error of at most 90 cm, below 46% of the previous
  mean and a reduction of at least 64 cm. Require the same complete plan
  in both views. For AKV2 require unchanged horizontal coordinates,
  colours, material modes and triangle indices. Check the complete
  historical position sequence and that every change in elevation maps
  unambiguously. Only update the elevations and vertical facade UVs.
  The browser checks the page sizes and position hash again, reserving
  earlier replacement ranges.

## Checking additions against classified returns

On direct tiers requiring new geometry the raster can join separate
units. Check those proposals with first returns classified as buildings,
still withholding the same square metres. A 20 cm grid scores the support
for each rectangle and penalizes covering lower points. Keep an inset
of at least 25 cm. Require at least 34 supporting returns, 4 per square
metre and 88% of the interior sample. An adjusted original must overlap
at least 55% of both plans. Fit its fall only if the 90th percentile
of absolute error after rounding is at most 21 cm. The plinth stays on
the deck. Smaller additions retain a level lid.

At Shortland Chambers, the main deck sits 5.9 m below the archived
height. The original enclosure shifts 1.9 m and rises 5.9 m at its
centre, with a 5.7% fall across its width. The 11.1 m strip apparent
in the 1 m DSM separates into two enclosures about 3 m wide and
2.7 m high in the point cloud. Lower services between them remain
unmodelled. The main enclosure clears the edge of the support by 38 cm.
A [registered aerial sample](roof-plates.md) yields RGB (89, 94, 93)
for its top. The 33 reserved pixels give (92, 97, 96). Colours of
the smaller lids and all vertical sides remain estimates.

The 4040618 distribution centre retains its earlier model. The roof
varies by several metres and does not support one lower plane.

## Reproduce

First build `plans.jsonl` as in [the equipment screen](roof-plant-check.md).
Use Node, Python, NumPy, OpenCV, rasterio, Shapely 2, laspy and lazrs.
Set `CLOUD` to `CL2_BA32_2024_1000_3604.laz` from the [Auckland 2024
Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T), NZTM2000 and
NZVD2016. Use the local 60 cm pages of [Auckland Council 2024–25
urban imagery via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
CC BY 4.0. The baseline disables only these corrections in its own process.

```sh
work=screens/support-review
mkdir -p "$work"
node scripts/auckland/roof-plant-check.mjs > "$work/plans.jsonl"
python3 scripts/auckland/roof-support.py fit "$work/plans.jsonl" "$ELEVATION" "$work/fits.jsonl" --cloud "$CLOUD" --cloud-rays "$work/returns.jsonl"
node scripts/auckland/roof-support.mjs "$work/fits.jsonl" "$work/table.js" "$work/rays.jsonl"
cmp "$work/table.js" src/auckland/architecture-support-data.js
node scripts/auckland/roof-support.mjs before "$work/rays.jsonl" > "$work/before.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/rays.jsonl" > "$work/after.jsonl"
python3 scripts/auckland/roof-support.py score "$work/rays.jsonl" "$work/before.jsonl" "$work/after.jsonl"
node scripts/auckland/roof-support.mjs before "$work/returns.jsonl" > "$work/raw-before.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/returns.jsonl" > "$work/raw-after.jsonl"
python3 scripts/auckland/roof-support.py score "$work/returns.jsonl" "$work/raw-before.jsonl" "$work/raw-after.jsonl"
node test/roof-support.mjs
node test/roof-plant-check.mjs --all
node test/roof-plates.mjs --all
```

## Reserved cells

Ten plans qualified for verification. The old positions could not be
matched at 3922235 and 4679308 did not support an unambiguous vertex
update. Eight remain, two in the direct skyline and six on packed pages.
The 1,389-byte table retains mapped floor metadata, the lower walls,
entries and street footprint. Upper window rows may change with the
measured height. Forty-four rays on overlapping plans were excluded.

| View | Prior MAE (m) | Current MAE (m) | Prior p90 (m) | Current p90 (m) | Improved >25 cm | Worse >25 cm |
|---|---:|---:|---:|---:|---:|---:|
| Walking | 2.012 | 0.219 | 3.877 | 0.472 | 919 | 10 |
| Block detail 2 | 1.995 | 0.208 | 3.876 | 0.429 | 917 | 12 |
| Skyline | 1.997 | 0.206 | 3.865 | 0.424 | 917 | 12 |

These 955 rays test the actual emitted triangles against unused samples
of the same acquisition. All eight buildings improved on average.
Individual rays can worsen, particularly near the edges of the recovered
volumes. At Shortland Chambers three of 75 rays worsened by over 25 cm.
Mean disagreement between walking and distant views across all eight
decreased from 2.79 cm to 2.53 cm.

Across 641 classified first returns in the reserved square metres of
that deck, MAE fell from 5.246 to 0.377 m walking and from 5.201 to
0.377 m distant. Fifteen rays worsened by more than 25 cm in each view.
These returns describe the same acquisition as the 1 m grid. Count them
separately from the 955 raster rays.

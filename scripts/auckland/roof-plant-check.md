# Rechecking older roof equipment

A return higher than its surroundings can be a whole roof or an
upper floor. The earlier detector sometimes added that height to the
very deck which already included it. The resulting second rise could
place a large air handling unit or a fan grille over a smooth roof.

## Scope and evidence

The offline survey reads both active plans and the archived fixture
order. It uses the [2024 Auckland 1 m DSM and DEM](mesh-heights.md)
and the 60 cm pages of [Auckland Council 2024–25 urban imagery
via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
CC BY 4.0. Uses NZ Building Outlines, LINZ, and © OpenStreetMap
contributors, ODbL. See [credits](../../public/credits.txt).

* Consider only broad returns on horizontal roofs. Require at least
  3.1 × 4.8 m and an existing rise of 0.8 m or more. Exclude assigned
  cover types, holes, roof folds, landmarks, overlapping installations,
  ambiguous centres and boxes crossing a tier. The more recent
  [raised volumes](roof-plates.md) take precedence and keep their
  registered tones.
* Withhold one lattice in every 2 × 2 group of 1 m cells. Compare the
  training heights at least 0.75 m inside each unit to the height of
  the **supporting surface**. Require at least eight usable samples
  and 80% coverage.
* Reject a duplicate only where the middle 90% of measured heights
  span at most 78 cm and lie between 71 cm below and 52 cm above
  that surface. Less than 10% can reach 45% of the presumed rise.
  Require a continuous surrounding roof at the same level on at least
  two sides. Reserve any unit where the median on even one side with
  three or more samples drops by 55 cm or more. An existing upper
  contour alone cannot justify removing a real installation. Keep the
  tier occupied so a procedural installation cannot fill the vacancy.
* For a genuine raised volume, require at least 72% of the interior
  training heights within 48 cm of its predicted top, then separately
  check the photograph. Match the perimeter with displacement scaled
  by height and exclude the reserved photographic lattice as in the
  [surface survey](roof-plates.md). Only substitute a closed finish
  when two inset measurements agree and tightly clustered brightness
  supports a continuous top. This evidence can reject large, high
  contrast graphics. It cannot distinguish small openings or identify
  the equipment. Cladding and flashing are estimates.

## Runtime protection

Walking, block and direct skyline records match the complete plan,
datum, levels and ordered fixtures. Only a level surface at the expected
height supports a change. If a historical packed page lacks an isolated
match for the cabinet, both views keep it unchanged.

For AKV2, the packer verifies 20 positions, material mode and 30
indices belonging exclusively to one cabinet. The browser checks the
original stream sizes and position hash, and defers to any earlier
replacement of those vertices. Remove all five faces of a duplicate
together. A supported top changes tint while keeping its packed
geometry and lower detail. Repacked sheets with different sizes
or positions automatically bypass the historical ranges.

## Reproduce

Use Node, Python, NumPy, Shapely 2, OpenCV and rasterio from the project
root. Set `ELEVATION` to the local DSM and DEM cache. The baseline
command disables only these additions in a separate process.

```sh
work=screens/plant-review
mkdir -p "$work"
node scripts/auckland/roof-plant-check.mjs > "$work/plans.jsonl"
python3 scripts/auckland/roof-plant-check.py fit "$work/plans.jsonl" "$ELEVATION" "$work/fits.jsonl"
node scripts/auckland/roof-plant-check.mjs pack "$work/fits.jsonl" "$work/table.js" "$work/rays.jsonl"
cmp "$work/table.js" src/auckland/architecture-plant-check-data.js
node scripts/auckland/roof-plant-check.mjs before "$work/rays.jsonl" > "$work/before.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/rays.jsonl" > "$work/after.jsonl"
python3 scripts/auckland/roof-plant-check.py score "$work/rays.jsonl" "$work/before.jsonl" "$work/after.jsonl"
node test/roof-plant-check.mjs --all
node test/roof-plates.mjs --all
```

The 50 buildings include 44 returns repeating a continuous roof and six
retaining their measured height with a closed top in place of inferred
ventilation. The 3,890-byte table includes 46 packed matches across 38
sheets. The 43 reserved rays across the retained tops had zero change
in height.

| Mesh | Prior MAE (m) | Current MAE (m) | Prior p90 (m) | Current p90 (m) |
|---|---:|---:|---:|---:|
| Walking | 2.0585 | 0.1454 | 2.8547 | 0.3125 |
| Block detail 2 | 2.0585 | 0.1454 | 2.8547 | 0.3125 |
| Skyline | 2.0584 | 0.1471 | 2.8487 | 0.3148 |

Across 692 reserved interior rays on removed duplicates, none worsened
by more than 25 cm. Mean walking to skyline disagreement stayed at
0.75 cm. Walking triangles on affected buildings fell from 188,854
to 186,394. These are reserved samples of the same LiDAR acquisition.
The scores describe only these selected buildings.

## Counterexamples

The first screen used only core heights on upper tiers and combined
the outer samples on lower decks. Inspection of the orthophoto and
the four sides separately found real elevated structures where the
building model places the entire deck at the top of those structures.
The revised screen reserves all 11 former upper-tier matches and 11
lower sites with ambiguous edges. At Shortland Chambers (3973060) the
edge on one side drops by 3.82 m. At the Foodstuffs distribution centre
(4040618) both raised rectangles have a drop on all four sides. Only
changing the centre heights there would flatten a genuine step. This
pass leaves the original structures and their supporting roofs in place.

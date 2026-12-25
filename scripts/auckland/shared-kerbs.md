# Walmsley Road shared path and kerbs

The nominal 16.18 m asphalt width on one four-lane way covered both the concrete shared path and much of the opposite footway. The 2024–25 survey supports 12.15 m over the straight portion. This changes one 173.6 m road segment in 6_8. Other ways with the same name keep their widths pending separate measurements.

## Measurements

Use the packed OpenStreetMap road axis in its stored direction. Positive offsets point to the shared path. Sample the 7.5 cm orthophoto in 5 m strips. Exclude intersections before estimating the width. Look for a strong, narrow central stripe, the transition to pale concrete on one side and the kerb shadow on the other side. Reject an edge if the 1 m terrain grid has no drainage trough within 96 cm of it. Reserve every third strip before measuring medians. Bare asphalt, vehicles, trees and paint obscure some edges. Require separate support on both sides even where the centre is clear.

| Feature | Offset | Fit strips | Held strips | Held mean absolute difference |
| --- | ---: | ---: | ---: | ---: |
| White centre stripe | −0.60 m | 17 | 10 | 0.015 m |
| Shared path kerb | +5.40 m | 15 | 9 | 0.056 m |
| Opposite kerb | −6.75 m | 10 | 6 | 0.025 m |

The checks describe consistency within a single raster. The survey resolution, registration, shadows and position of the paint limit absolute accuracy. A kerb return or an obscured edge is not resolved to the precision of the table.

Keep the three original graph nodes, the lane count and both mapped paths. Shift the interior road chords toward the stripe. Blend the seal back to its original shape at the ends and retain the side road fillets. Check the road, four adjoining ways, two paths and three affected rings before applying any edits. This removes about 620 m² of excess asphalt. The nearest-edge query can prefer a wider neighbouring continuation at a corner. Only if its projection runs off the road, the adjacent way has the same name and an interior projection succeeds can the stamped continuation take over a frontage.

The public paths were sampled at 20 cm intervals. Of 1,499 centreline samples, 1,445 fell on the old seal. That falls to 63 near the transitions back into unmeasured adjoining roads. The test walks both ways. The worst height change is 0.137 m at a kerb transition. It also verifies five vehicle crossings and the corner approach. Refit the [rear garage approach](long-drives.md) on the revised road. The 2.94 m strip remains aligned with its shutter and extends farther to the new kerb. Of the held samples, 46 of 51 aerial cells are neutral and 17 of 19 surface cells are near grade.

## Data and checks

[Walmsley Road](https://www.openstreetmap.org/way/617285217), [shared path](https://www.openstreetmap.org/way/1561486578), [footway](https://www.openstreetmap.org/way/1561486595) and connecting roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. [Auckland 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) and [Auckland 2024 terrain heights](street-surveys.md), Auckland Council and Toitū Te Whenua Land Information New Zealand, CC BY 4.0. Use tile BB32_1000_0216 or its local [native block cache](architecture-native.md). No source raster is needed at runtime.

```sh
work=$(mktemp -d)
python3 scripts/auckland/shared-kerbs.py "$SURVEY" "$NATIVE" > "$work/kerbs.js"
cmp "$work/kerbs.js" src/auckland/streetscape-shared-kerbs.js
for page in -11_3 -8_-2 6_8
do
  node --single-threaded scripts/auckland/long-drive-rows.mjs "$OUTLINE" "$page"
done > "$work/garage-runs"
python3 scripts/auckland/long-drives.py "$SURVEY" "$NATIVE" --check < "$work/garage-runs"
node test/shared-kerbs.mjs
node test/long-drives.mjs
node test/street-width-walks.mjs
```

Rebuild the canopy and night lamp inventories for 6_8 after a kerb change. Measured trees, road junctions and walls stay in the source survey. Inferred roadside offsets and lighting infill depend on the revised width.

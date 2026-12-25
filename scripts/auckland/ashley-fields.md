# Te Papa Rāhui o Ashley Park

Two adjoining synthetic football pitches share one continuous ground
surface, a yellow circle and a lighter batting strip. OpenStreetMap
ways 313324041 and 313324042 identify the use. The measurements come
from the [7.5 cm Auckland urban imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
The grass field immediately to the north is outside this registration.

## Method

1. Start at the centre of the four western outline corners in NZTM2000.
   In the viewer this is about (−882.85, −18621.00), where east is
   relative to 1756000 m and south is relative to northing 5919600 m.
   Estimate the short axis from both end lines.
2. Locate the painted pitch boundaries in that frame. Every 20 cm
   along the markings, scan a 2 m transect across them at 4 cm
   intervals. Use the darkest RGB component minus its transverse
   median minus 12, limited to 0–80, as the weight for a centroid.
   Reject transects with total weight below 32. Jointly fit one
   rotation and translation, common length and width and a separation
   of the centres. Use a smooth L1 loss with scale 4 cm, repeating
   with 55 and 35 cm half windows. The median residual of these
   centroids is 2 cm. This is fit precision on the source image.
3. Measure the box sides, circle radii and the sections of one-metre
   dashes in the rotated image. Trace the stepped turf rim against
   the paved apron. Stroke widths near 11 cm are estimates from
   markings only one or two aerial pixels wide. Preserve both changes
   in brightness at the batting strip. The photograph has different
   goal positions from the laser survey and shows only covers at
   the two central mast sites. Keep those positions open.
4. Mask bright paint, concrete, the cricket strip and deep shadows
   by chromatic differences. Hold out one square metre in every
   4 m × 4 m block, then smooth the remaining green values at
   sigma 2.55 m. Sample every 7 m. Store 357 values as one digit
   each, using fixed red and blue differences representative of this
   turf. For this smooth field, mean absolute RGB error on 39,872
   held-out probes falls from 5.73 levels with one median colour
   to 3.74 out of 255. This checks variation in one aerial image,
   before texture, shading and the viewer's tone mapping. The paving
   worker uses 35 overlapping gradients in the existing nap slot.

## Checks

The [laser source and cache instructions](field-frames.md#replay)
apply. Read BA31_1149.laz and previously cached 2024–25 imagery, or
supply an explicit byte allowance with `--download`.

```sh
node test/ashley-fields.mjs
node test/vegetation-lifts.mjs
python3 scripts/auckland/ashley-fields.py "$LAS" "$NATIVE"
```

The source check replays the final strokes, aspect, RGB grid and
stepped apron. It compares the stripe centre with two flanks
27–45 cm away. The cricket check uses red for the yellow paint.
The laser column is a second observation from 2024, using first
returns classified as ground. Compare median intensity within 16 cm
of the modelled line to 32–58 cm away, with no adjustment to the
line position or angle. These are group statistics.

| Strokes | Aerial probes | At least 15 levels brighter | Laser gain |
| --- | ---: | ---: | ---: |
| Pitch rectangles and halfway lines | 5,224 | 98.6% | 6.3% |
| Boxes and circles | 4,020 | 99.7% | 5.9% |
| Cricket circle | 2,091 | 98.0% | 7.2% |
| Technical area dashes | 252 | 98.0% | 6.0% |

The two false trees have different causes. The 19.8 m return is
a cluster of 63 upper samples where the northern of the two centre
masts stood. The 4 m return behind the western goal has a vegetation
classification. All nine observations above 27 m elevation there span
5.25 m within 15 cm of the straight rail visible in the photograph.
Keep the shrub outside the south-east corner, which has 225 upper
foliage returns with depth in both directions. Both viewing ranges
match only the original stem addresses and quantized heights.

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR ©
Regional Software Holdings Ltd. CC BY 4.0. Geography © OpenStreetMap
contributors, ODbL. See [credits](../../public/credits.txt).

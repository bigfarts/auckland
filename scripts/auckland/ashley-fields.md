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
   in brightness at the batting strip. One goal has moved and the
   photograph shows only covers at the two central mast sites. Keep
   those positions open.
4. Mask bright paint, concrete, the cricket strip and deep shadows
   by chromatic differences. Hold out one square metre in every
   4 m × 4 m block, then smooth the remaining green values at
   sigma 1.35 m. Sample every 3.5 m. Store 1,353 values as
   hexadecimal digits. The red difference is close to 20 and the
   blue difference varies from about 13 to 22 across this range.
   Use these measured trends and distribute the rounding error across
   a 173 × 141 mask. Compute it once per active worker. The two-axis
   interpolation avoids bands along the rows. This adds no fragment
   shader work or external image requests.
5. Read the actual mask bytes back in the CPU test. Under bilinear
   interpolation, mean absolute RGB error on 39,872 held-out probes
   falls from 5.73 levels with one median colour to 3.71 out of 255.
   The same holdout was used to compare grid sizes. This checks
   variation in one aerial image before texture, shading and tone
   mapping. It cannot establish colour under different illumination.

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

## Floodlights, crossbars and ball stops

The [2024 laser positions](field-frames.md#replay) bracket the white
frames at three of the four ends. Along the western field south end
46 elevated samples also form a bar, but its counterpart in the image
is about 14 m to the west. That end stays clear. At the other three
ends the 168 measured samples and photographic rail centres agree to
within 0.7 m. One is a little off the line in the laser survey. Keep
the photographed positions and laser elevations. At least 98% of each
central transect has white returns. A parallel bar shadow contrasts
with both sides by 19–21 levels. The rear ground rails extend about
1.94 m from the mouth. The exact net fit and day-to-day frame
movements are unknown. Leave the goal mouths open.

The east side has two five-head masts matching 82 and 87 elevated
laser returns, with the same [shadow and head checks](field-banks.md)
as the west side. Preserve the open area between pitches even though
the lasers show a further two light clusters. The urban orthophoto
shows flush covers at these positions, with no mast shadows.

Measure the projected shadows of the ball-stop uprights against
parallel samples 25 cm to either side. All 39 supports show a median
drop of at least 8 levels, while probes moved 1 m east and south in
the pitch frame give at most zero. In the 36 supported spans, 1,711
elevated laser observations fall within 38 cm of the alignment.
One short part of the western sideline has no returns above 3.3 m.
Both adjoining tall supports cast strong shadows for their full
height. Keep the common top cable there. Exclude the eastern bank
where terrain and mesh cannot be separated, and leave the northern
approaches accessible. Cord spacing, colours, post diameters and cable
heights within each span are estimates. Retain the open mesh in the
two closest views and just the poles and cable at distance.

```sh
node test/ball-stops.mjs
python3 scripts/auckland/ball-stops.py "$LAS" "$NATIVE"
```

This uses the same tile and cache. The four streamed districts add
3,744, 2,200 and 1,468 triangles at the three detail levels. The test
walks the open approaches, through each mouth and between the fields,
checks all 1,476 probes on the barrier lines and both ends of each
frame, and checks that moving a road or changing grade drops
conflicting equipment.

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR ©
Regional Software Holdings Ltd. CC BY 4.0. Geography © OpenStreetMap
contributors, ODbL. See [credits](../../public/credits.txt).

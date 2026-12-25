# National Hockey Centre enclosures

[North Harbour Hockey’s Cello 1 photograph](https://www.sporty.co.nz/harbourhockey/newsarticle/102730?newsfeedId=1235627)
shows silver uprights, a lower mesh panel, a cable-supported upper
net and a short run of low rebound boards opposite the Village Green.
The [club’s venue overview](https://www.harbourhockey.co.nz/our-facilities)
also shows low, open sides on the other three main pitches. The
application contains no photo assets from these references.

The 2024 LINZ scan catches the posts, boards and lower panels more
often than the high netting. Count points 0.44–4.22 m above playing
level along 58 m of each end, using a 1.4 m collar on either side of
the original path. A wider search can mix in another security fence
or service lane. Six fitted planes now follow the observed uprights.
The other two remain up to a metre inside them to protect the existing
1.56 m apron walks. Median horizontal residual over all 412 returns
falls from 0.71 to 0.08 m. The 90th percentile falls from 1.00 to
0.73 m. These are registration residuals on the same survey.

| Pitch | Returns, both ends | Shadow estimates (m) | Model (m) |
| --- | ---: | ---: | ---: |
| Cello 1 | 131 | 6.78, 7.04 | 7 |
| TigerTurf 2 | 134 | 7.25, 6.82 | 7 |
| Miller 3 | 74 | 5.84, 6.11 | 6 |
| Harbour 4 | 73 | 5.85, 6.21 | 6 |

Estimate the upper post height from the 2024–25 ortho using five
[goal shadows](hockey-goals.md) in the same image. The median pitch-axis
projection is 1.29 m per metre of height. Measure the row of diagonal
shadows along that direction in 60 cm bands and compare against the
mirrored direction. Correct for the elevation of the receiving ground.
The two shorter shadows onto the rising verge end on ground 0.85 and
1.22 m above the pitch. These are approximate, rounded heights. The
four-metre lower rail follows the photo and laser returns at five ends.
Use about 2.4 m between posts, as observed in the repeated shadows.
The number and section of the boards, the 1.08 m side rail height,
net weave, wire tension and colours are estimates. Omit advertising.

At the south end of TigerTurf 2 the original mapped terminal
post crossed the later registered stand. The 68 local returns
give a median U of 50.77 m. Keep that vertical plane and shorten
the free end to V = −31.02 m, close to the opposite +31.08 m
margin. The new centre is 0.35 m clear of the canopy in plan.
The aerial is obscured by the overhang here, so the terminal
offset is an inferred fit. The 7 m height, adjacent post count
and end-plane mesh remain consistent across all three levels.

The raw signed lines remain unchanged in the archive. The worker
recognises full unqualified paths, including both local origins at the
sheet seam. It moves joined corners together and keeps existing openings
and path trims. Sparse far cells still display their share of the high
frames. The district test checks all 212 posts at three tiers and tests
the two paths, the collision boundaries and passable walkway centres.

Use [LINZ 2024](field-frames.md#replay) BA31_2043.laz in `LAS` and
the [native cache](open-pitches.md) in `NATIVE`. The optional
`--download` budget for any missing aerial blocks is in bytes.

```sh
node test/hockey-stops.mjs
python3 scripts/auckland/hockey-stops.py "$LAS" "$NATIVE"
```

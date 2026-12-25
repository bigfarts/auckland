# Lloyd Elsmore Park team shelters

Six LINZ rectangles on `11_4` were enclosed sheds with a garage door
on one short end. [The local club’s training photograph](https://www.hphockey.org.nz/news)
and [presentation photograph](https://www.hphockey.org.nz/) show
the open bays on the blue pitch, separate low barriers, rolled sheet
edges and dark frames. The [turf supplier’s aerial](https://poligras.squarespace.com/news/hockey-zero-comes-to-auckland)
shows the same arrangement behind a continuous sideline. No photos,
text or advertising artwork are included.

Each [pitch](field-turfs.md) has a small centre cover and two longer
covers. The same rounded rear edge appears in the 2024 height samples
on both rows, and the 7.5 cm ortho shows the six metal tops. The end
bays are 6.20–6.42 m wide and the middle bays about 3.36 m. Use the
median interior RGB of each roof for its sheet tint, measured at
least 34 cm in from the sides and 43 cm back from the front. The
crest is about 12.9 m NZVD2016 and the back drops by about 40 cm.

There are also 100 ground returns within those six canopies, with
at least ten in each. The model uses the club views for frame type
and approximate panel proportions. We lack another clear field-level
view of the west fronts. Their low panels and open sides are an
inference from similar roof sections, ground returns and observed
low obstructions. The exact back supports, framing sections and
colour beneath all six roofs remain approximate. Leave the sides
open and omit unverified seating, branding and gates. The rear
overhang on the west side clears the original footway centreline.

## Registration and checks

The walking and overview sheets require full original records. The
AKV2 pass separately checks the position signature for each original
22-vertex block. Preserve the old rows for provenance. The six
updated atlas outlines retain their original IDs and use the open
shelter class. The emitted side panels and rear supports carry
walking obstructions.

Use BA32_4528.laz from the [2024 point cloud](field-frames.md#replay)
and a [native air photo cache](open-pitches.md). The optional
`--download` limit for missing aerial blocks is in bytes.

```sh
node test/dugouts.mjs
python3 scripts/auckland/dugouts.py "$LAS" "$NATIVE"
```

The JS test checks signed replacement, the three local tiers, the
indexed packed mesh, atlas, clear path centres and 378 usable positions
beneath the six roofs. The laser check casts vertical rays onto actual
triangles. Medians use covered samples. The 15 cm test counts uncovered
samples as misses.

| Surface | Covered of 840 | Median height error | Within 15 cm |
| --- | ---: | ---: | ---: |
| Walking, before | 741 | 9.0 cm | 504 |
| Walking, after | 827 | 2.2 cm | 814 |
| Packed, before | 584 | 5.9 cm | 475 |
| Packed, after | 827 | 2.2 cm | 813 |

Refitting the relative section with one complete cover held out each
time gives a median error of 2.2 cm and a 90th percentile of 7.1 cm.
Only the horizontal extent and central height of each held-out cover
are used for alignment. This is a check of shape repeatability within
one survey. The released fit uses all observations.

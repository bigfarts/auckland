# South service gable, National Hockey Centre

The [North Harbour Hockey venue overview](https://www.harbourhockey.co.nz/our-facilities)
shows a pale gable facing the south end of the clubhouse, with one
darker strip across the roof. Both surfaces are visible in the
2024–25 urban orthophoto. The 2024 laser survey places the roof
between the end parking lane and the corner mast for Cello 1.
The former 5.8 × 2.4 m plan occupied only part of the south end.
In its exposed strip beyond the new roof, 33 returns have a median
elevation of 32.24 m and none reaches 34 m.

Retain source ID 3788162, kind 9 and the original record in
`architecture-hockey-shed-plan.js`. The earlier ring and the
corresponding AKV2 span each need an exact match before replacement.
The new roof measures 11.14 × 7.90 m. A robust fit gives a ridge
at 36.630 m and slopes of 0.2643. Its axis differs from
[TigerTurf 2](hockey-centre.md) by −0.0047 radians.
The north strip is clear on the west roof face. Median RGB falls
from 251/254/252 to 195/194/196. On the brighter east face the
drop is only about ten points. The finish, wall offsets and verge
widths are visual approximations. No openings or particular use
were inferred from the roof.

## Replay

Supply [BA31_2043.laz](field-frames.md#replay) and the
[native cache](open-pitches.md). The check reads local inputs only.

```sh
node test/hockey-shed.mjs
node test/hockey-centre.mjs
python3 scripts/auckland/hockey-shed.py "$LAS" "$NATIVE"
```

Keep all 792 hits between 34.8 and 37.4 m in the site window,
including the ends of the gable. All are class 6. Exclude every
fifth return from the numerical fit and extent estimates. The
following vertical ray results use that same-survey subset.
The total includes misses. Median error is over covered hits.
The physical interpretation used the entire area.

| Mesh | Covered of 159 | Within 15 cm | Median error |
| --- | ---: | ---: | ---: |
| Previous walk | 17 | 3 | 0.392 m |
| New walk | 158 | 154 | 0.014 m |
| Previous skyline | 13 | 3 | 0.392 m |
| New skyline | 157 | 153 | 0.015 m |

The old skyline uses the original 30 vertices. The test mutates
their first byte and rejects the replacement. Restore the exact
bytes to check the final packed geometry and disappearance of
the earlier triangles. The atlas should show a single pitched
surface for this record.

## Service yard

The same aerial shows the continuation of the pale concrete from the
southern stair to the service shed. Two open windows there have
median RGB 244/242/237 and 237/234/228. Stop the concrete at the
parking surface. Keep the original turn and fence positions. Verify
both adjacent access roads and the winding path before adding this
mask or its mast.

There are 125 high laser returns beside the shed in two separated
groups at 49–50 m and 56–58 m. Their principal horizontal axis has
angle −0.7801 radians and the top sample reaches 57.734 m. The
project photographs and [venue overview](hockey-centre.md) locate
the bank at the corner facing into Cello 1. Use the measured spans
of the four rows with the existing stadium lamp dimensions. The
individual head counts and aim are estimates. Leave night output
unassigned. The collision test includes the new shaft base, walks
through the old wall position and 2,018 samples across nearby roads
and paths.

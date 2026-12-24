# Contrasting roof finishes at a step

A low, pale roof can meet a higher charcoal surface on the same building.
One whole-building median made both roofs a similar grey. This pass keeps
the original roof geometry, palette conversion and material shaders.
It changes colour only on the two measured roof surfaces.

The [inventory](warehouse-tone-rows.mjs) covers 315 ordinary flat
commercial and industrial plans with a single raised volume. Of these,
83 have registered upper contours and the rest come from earlier survey
pages. Exclusions include landmarks, prior façade or roof finishes,
photovoltaic sites, parking decks, courtyards, weak height evidence and
flagged outline mismatches. It uses the [outline audit](outline-audit.md)
and [stepped roofs](warehouse-steps.md) plus earlier registered roof
levels. The 2024–25 Auckland Council aerial images via LINZ, resampled to
60 cm, are credited in [the project sources](../../public/credits.txt).
Building classes include © OpenStreetMap contributors. The
[derived data](../../src/auckland/architecture-step-colour-data.js)
is available under ODbL 1.0.

[Each estimate](warehouse-tones.py) uses the exposed part of a roof plane.
Exclude the raised volume from the lower surface. Sample at least 75 pixels
1.3 m or more from every wall and 40 at 2.2 m, on **both** planes. Check
again at 3.2 m where 20 pixels remain. Reject a median shift over seven
levels per channel across these insets, large hue or brightness spreads,
clipping, vegetation and dark lower surfaces that could be shaded by
the upper level. Require the lower roof to be at least 21 levels brighter
on all three channels after the normal roof palette adjustment. Keep
the previous whole-building colour within 22 levels of the bracket
defined by both estimates.

Nine of the 315 plans passed. Seven are new [warehouse steps](warehouse-steps.md),
one was an earlier fitted roof and one was already stepped in the packed
archive. The [registration](warehouse-tones.mjs) checks both contours,
height, use and the original base colour. It also checks the complete
position sequence for an unchanged packed building and guards the two
roof spans by position, colour and material. A replacement span, revised
colour or different survey takes priority.

At the 2.2 m inset, 1,844 pixels in group 4 of
`(column + 3 * row) % 5` were withheld from estimation. Mean absolute
RGB channel difference to these pixels after the palette adjustment fell
from 21.90 to 8.52 on the 0–255 scale. All nine pairs improved. This
measures agreement with sampled aerial colours in the source image.
It cannot identify the paint, correct the camera exposure, remove all
shadows or determine how the finish has weathered since the flight.

## Reproduce

Use the same inputs as for [stepped roofs](warehouse-steps.md), plus
OpenCV. The generator reuses [the existing palette](roof-interior.py).

```sh
work=screens/warehouse-check
mkdir -p "$work"
node scripts/auckland/warehouse-tone-rows.mjs "$OUTLINES" > "$work/tones.jsonl"
python3 -B scripts/auckland/warehouse-tones.py "$work/tones.jsonl" "$work/pairs.json"
node scripts/auckland/warehouse-tones.mjs "$work/pairs.json" "$work/colours.js"
cmp "$work/colours.js" src/auckland/architecture-step-colour-data.js
python3 -B test/warehouse-tones.py
node test/warehouse-tones.mjs
```

The node test checks all nine pairs at three walking levels, in the direct
skyline and on the original packed pages. It also changes contours, roof
heights and source swatches and simulates a competing packed span.

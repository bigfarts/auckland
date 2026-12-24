# Residential roof colour

The walking, street-lighting and skyline renderers use the same measured
roof tone when both building representations can be identified. The current
table covers 21,796 dwellings across 1,215 sheets. The normal local palette
draw still happens before the roof correction, preserving doors, wall
finishes and trim. This layer changes no building geometry.

The measurements use Auckland Council 2024–25 urban aerial photographs
[via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
and LINZ NZ Building Outlines under CC BY 4.0. The use and exclusion checks
include map features from © OpenStreetMap contributors, ODbL. See
[credits](../../public/credits.txt). One acquisition supplies the original,
refined and reference pixels. Shading, glare and capture date affect them all.

## Reproduce the observations

These offline steps use the local survey cache and the checked-in
Auckland-data files. GitHub Pages serves the small table directly.

```sh
python3 scripts/auckland/architecture-colour.py CITY /tmp/tones.jsonl
node scripts/auckland/architecture-colour.mjs /tmp/tones.jsonl /tmp/tones.js /tmp/tone-report.json
cmp /tmp/tones.js src/auckland/architecture-colour-data.js
python3 test/architecture-colour.py
node test/architecture-colour.mjs --report=/tmp/tone-report.json
```

Use the survey Python environment with NumPy, Shapely 2 and OpenCV.
CITY contains the 60 cm ortho60 WebP files. The JSONL and diagnostic
report stay offline. For a quick check without imagery or the report,
run `node test/architecture-colour.mjs`. Add `--all` to check every page.

1. Select compact residential outlines with an existing survey colour.
   Estimate the dominant colour more than 2 m in from projecting eaves.
   Keep the established 12–42 level difference, 73% coverage and less
   than 68 levels of brightness spread.
2. Confirm the estimate separately using every observed pixel whose
   centre is inside the footprint inset by 2.8 m. Include dark, bright and
   green pixels. Only the all-zero missing-data sentinel is excluded.
   Require at least 32 pixels and a median within ten levels per channel.
3. Preserve existing measurements and specialised architecture. Require
   current geometry, every archived wall, the owner cell, the old swatch,
   a complete set of roof triangles and agreement on projected area.
   Skip changes of less than eight levels after the renderer's colour
   adjustment. Keep separate geometry checks for the plan and the packed
   page so a replacement never inherits an obsolete vertex range.
4. Verify that only roof RGB changes on the packed page. The report check
   tests every changed vertex, plus stale pages and altered footprints.

## Reconstructed skyline roofs

Later pitch measurements replace some original AKV2 roof spans. The
replacement builder reads the ring back from the packed walls. This can
reverse the order of the walking polygon. Only the skyline loader accepts
that exact reversal. The same ID, full ring and base must still match, and
a courtyard prevents the alternate comparison.

The full replay (`node test/architecture-colour.mjs --all`) checks 2,025
of these homes and 104,827 replacement roof vertices within the original
21,796 matches. It rebuilds each replacement separately, checks the
old and new RGB on its complete packed face range and verifies the result
against the direct skyline. A one-decimetre plan edit must fail.

## Compare with the original imagery

Pass the same local TIFF files and block caches as the
[native roof measurement](architecture-native.md) survey, including the
original 34 appearance blocks. A missing image for a requested comparison
causes the check to fail.

```sh
python3 test/architecture-colour-reference.py /tmp/tone-report.json CACHE1 CACHE2 IMAGE.tiff
```

The check takes an unfiltered median at 7.5 cm inside the same 2.8 m inset.
It requires at least 12 m² of observations and 85% coverage. Each qualifying
building counts once. The current comparison covers 51 of the final roofs on
32 sheets. Mean absolute error per 8-bit channel dropped from 16.32 to 3.80
before rendering. Of these 51 roofs, 49 moved closer to the reference.
This checks consistency within the imagery. It cannot establish the true
paint colour or accuracy across the other roofs.

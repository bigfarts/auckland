# Roof geometry from the Auckland one metre survey

This pass fits 16,653 intersecting planes to 3,595 roofs on 610 sheets. It leaves the building footprints, entrances and storey counts in place. A sheet spans 1,200 m. Each entry covers a specific plan. It is not a template copied to similar houses.

## Evidence and limits

The source grids are the 2024 Auckland first surface and terrain models. [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) also provide the individual classified laser returns. The colour check uses [2024–25 urban photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at the archive's 60 cm sampling. See [street surveys](street-surveys.md) for credits.

* [The inventory](roof-wing-rows.mjs) starts from the current decoded plans and removes these registrations before replay. The first screen used 298,512 candidates on 2,933 sheets. The later photo survey of 3946887 removes one candidate that never passed the fit. Earlier individual [point fits](roof-facets.md) retain priority.
* [The fit](roof-cell-planes.py) compares the existing mesh with the survey inside each plan. Neighbourhoods whose survey values behave like the highest point in a cell are unsuitable for a centre-based fit. Group membership is the cell column plus three times the row, modulo five. Groups 0–2 fit the planes, group 3 checks them on real geometry and group 4 screens the initial selection.
* [The solver](roof-cell-planes.cpp) can retain different bearings on adjoining wings. Of 132,173 plans tried in the first run, 14,789 passed the surface checks. [Outline support](roof-connected-check.py), which requires two nonparallel visible edges and screens for foliage and exterior heights, left 8,186 with enough comparison points.
* [The packer](roof-facets-pack.mjs) checks source stamps and rejects occupied skyline ranges, altered entries, insufficient headroom, displaced roof fixtures and weak changes in the emitted surfaces. It checks three walking levels and the independently stored skyline. This left 3,609 first-pass profiles.
* [Follow-up](roof-cell-review.py) uses dense single-return building points wherever any detail level got worse. Sixteen roofs triggered it. Four yielded another fit and two of those passed the mesh checks. The other 14 keep their original roofs. Of the final 3,595 profiles, 3,593 use the raster fit and two use this refit. The [compact table](roof-cell-table.mjs) checks that every coefficient, outline, signature, material and fixture survives the encoding.
* Measurements of a roof do not determine wall finishes, interior partitions, concealed returns, true wall thickness or window spacing. Aerial imagery and the survey may also predate an alteration.

## Mesh checks

Vertical rays strike the viewer's emitted triangles, including flashing and roof fixtures. These are mean absolute errors in centimetres. Counts are points, with each point weighted equally. The first table is **review data** because the final decision used the first screen.

| Mesh | Cells compared | Prior | Updated | Updated median | Updated 90th percentile |
|---|---:|---:|---:|---:|---:|
| Walking | 101,905 | 19.57 | 8.18 | 2.27 | 15.35 |
| Medium | 101,905 | 19.56 | 8.06 | 2.26 | 15.02 |
| Coarse | 101,905 | 19.46 | 8.14 | 2.32 | 15.20 |
| Skyline | 101,899 | 18.93 | 7.96 | 2.30 | 14.79 |

For 4241932 the mean walking error grew by 6 mm over 19 cells. It fell by 94 mm over 182 individual laser returns in the corresponding group. The second refit, 3732958, improved both. The two together fell from 16.93 to 6.34 cm over 966 individual returns.

The 99 fixed tiles from the earlier [point survey](roof-facets.json) contain 101 eligible final plans. These raw controls were not used for refitting those plans. They share a flight with the source grids and are not independent ground truth. No plan in this subset had higher mean error at any of the four distances. Individual rays can still get worse. At walking distance 534 rays got worse by over 25 cm and 3,838 improved by over 25 cm.

| Mesh | Laser returns compared | Prior | Updated | Updated median | Updated 90th percentile |
|---|---:|---:|---:|---:|---:|
| Walking | 37,855 | 21.78 | 11.47 | 2.86 | 16.71 |
| Medium | 37,855 | 21.78 | 11.38 | 2.83 | 16.42 |
| Coarse | 37,855 | 21.66 | 11.44 | 2.91 | 16.61 |
| Skyline | 37,853 | 21.01 | 11.14 | 2.88 | 16.08 |

The earlier skyline missed six raster rays and two raw returns. All eight hit the replacement. They remain listed in the reports and are omitted only from the two paired skyline statistics. The walking comparisons retain them.

## Replay

Use the [outline audit](outline-audit.md) outputs in `$OUTLINES` from the same archive. The inventory reads `bad.json` and `empty.json`. The controls also read `pages.jsonl`. Use paired Auckland 2024 source grids in `$SURVEY/dsm` and `$SURVEY/dem`, plus the existing `Auckland-data/detail` aerial sheets. Run from the project root with a current Node release, C++17, Python, Rasterio, NumPy, SciPy, Shapely 2, Pillow, laspy and lazrs. The measurement tools run offline. Publishing or opening the viewer does not require them.

For the 16 follow-ups, `$LAS` contains these tiles from the Auckland 2024 collections, each named by its NZTopo key with a `.laz` extension. For example, `CL2_BA31_2024_1000_4536.laz` becomes `BA31_4536.laz`. The last comparison also needs the 99 earlier tiles. Use a fresh work directory for each survey vintage. Reuse it within a run because the review loads the first screen, inventory and extraction cache.

```
BA31_0438 BA31_3531 BA31_3921 BA31_3949 BA31_4032 BA31_4141 BA31_4343
BA31_4533 BA31_4536 BA31_4645 BA32_4015 BA32_4330 BA32_4627 BA32_4727
BA32_4732 BB32_0721 BB32_4024
```

```sh
mkdir -p "$work"
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --facets | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-cell-planes.py "$work/plans.gz" "$SURVEY/dsm" "$SURVEY/dem" "$work"
node scripts/auckland/roof-facets-pack.mjs "$work/accepted.jsonl" "$work/guard.gz" "$work/pilot.mjs" "$work/pilot.json" --cells
node scripts/auckland/roof-facets-report.mjs "$work/held.gz" "$work/screen.json" --cells "$work/pilot.mjs"
python3 -B scripts/auckland/roof-cell-review.py "$work" "$LAS"
node scripts/auckland/roof-facets-pack.mjs "$work/final.jsonl" "$work/review.gz" "$work/table.js" "$work/selection.json" --cells
cmp "$work/table.js" src/auckland/architecture-cell-facets-data.js
node test/roof-facets.mjs --cells --all
node test/roof-facets.mjs --all
python3 -B scripts/auckland/roof-cell-review.py "$work" "$LAS" --controls "$OUTLINES/pages.jsonl" "$work/plans.gz"
node scripts/auckland/roof-facets-report.mjs "$work/held.gz" "$work/results.json" --cells
node scripts/auckland/roof-facets-report.mjs "$work/control.gz" "$work/las.json" --cells
node scripts/auckland/roof-facets-report.mjs "$work/follow-up.gz" "$work/follow.json" --cells
```

The street decoder matches the original footprint and pitch stamp. The skyline decoder separately matches the archived position range and digest. Each table entry stores a local outline and material description so a distant page can be drawn without loading the street. [The test](../../test/roof-facets.mjs) checks lossless re-encoding, changed source stamps, altered packed triangles, eave continuity and non-overlap with the direct measurements.

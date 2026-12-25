# Pitched houses with matching measurements across two surveys

This pass changes 2,152 previously estimated roofs on 618 Auckland sheets.
It replaces 1,713 with measured gables and 439 with single falls. It retains
the footprint, ground level, storey count, front wall and entrances. The
[packed table](../../src/auckland/architecture-paired-data.js) occupies
181,930 bytes before HTTP compression. Each street or skyline request
reads only the records for its sheet.

## Evidence and review

The [house inventory](roof-wing-rows.mjs) found 32,747 eligible four-sided
plans. Sites with an existing measured roof, registered building changes,
custom entries, terraces and independently surveyed rooftop objects are
excluded. Of these candidates, 28,004 had both sets of source files.
Availability does not guarantee useful measurements inside a given ring.

* Compare the Auckland 2024 terrain and surface with the Auckland North
  2016–18 and Auckland South 2016–17 surfaces using the same NZTM2000
  pixel centres and NZVD2016 elevations. The [source list and licences](garage-roofs.md#sources)
  cover the grids, classified point clouds, building outlines and Auckland
  Council photography. Grid cells measure 1 m. The orthophoto check uses
  the existing 60 cm overview.
* Work on near-rectangular plans of 28–270 m² with room for the complete
  outline in the local sample window. Use the pixel centres 38 cm or more
  inside the plan. Screen for visible vegetation, terrain steps, missing
  data and returns inconsistent with the number of floors. At least 76.3%
  of the sample must have plausible heights on both dates with a difference
  under 23.5 cm. These checks see the whole sample.
* Divide the cells by column plus three times row modulo five. Groups
  0 to 2 fit the shape. The [plane solver](garage_surfaces.py) compares
  a level roof and a single fall with paired slopes on either axis. An
  accepted gable needs agreement on each side of its ridge. Group 3
  checks height residuals and supplies the first [mesh review](roof-facets-pack.mjs).
  Keep the wall openings, steps, landing allowance and lintels clear,
  reject a conflicting skyline range, and trace the emitted surfaces.
  Of 5,154 proposed profiles, 2,155 survived.
* Group 4 contributes 29,254 reserved comparisons on those 2,155 sites.
  The mean absolute error at the nearest level fell from 17.45 to 4.53 cm.
  [Review each site](roof-paired-review.mjs) at all four distances. Retain
  the previous model if any mean worsens. This excludes 3733283, 3910573
  and 4178530. The released group of 2,152 has 29,224 comparisons and a
  mean absolute error of 4.52 cm, previously 17.46 cm. These samples are
  part of selection.
* A roof height can change the modelled level of a proposed first-floor
  landing. Seven sites overlap the [balcony survey](balcony-ground.md).
  Their horizontal position, orientation and width stayed fixed. Rerun
  the terrain clearance test at the new heights. The four grid decisions
  still pass with 16 inner cells. BA31 4237, 4238 and 4536 support the
  other three with 140 low returns and no contradictory slab hits. The
  stored decisions use the revised building and landing signatures.

## Additional laser checks

The [64 tile manifest](roof-paired-points.json) records the 2024 point
files and 169 covered plans with a half-metre margin inside each tile.
Use non-noise last returns 40 cm inside each footprint, from 1.85 times
the number of floors to 4.25 times the number of floors plus 3 metres
above the base. These limits are independent of the fitted slopes.
The 165,840 samples share the original survey campaign with the 2024
grid. They test interpolation and emitted geometry. They do not establish
current alterations, paint, room layouts or a particular window design.

| Level | Mean error before | Mean after | Median after | 90th percentile after |
| --- | ---: | ---: | ---: | ---: |
| Walk | 17.49 cm | 4.73 cm | 3.00 cm | 8.30 cm |
| Middle | 17.48 cm | 4.71 cm | 2.99 cm | 8.25 cm |
| Coarse | 17.46 cm | 4.78 cm | 3.05 cm | 8.46 cm |
| Skyline | 17.48 cm | 4.69 cm | 3.01 cm | 8.27 cm |

All 169 improved in the mean at every distance. In the walk, 28,341
individual samples improved by over 25 cm and 136 worsened by over 25 cm.

## Reproduce

Use the [outline audit](outline-audit.md) for OUTLINES and the
[terrain and historical caches](recent-roofs.md) for SURVEY and PRIOR.
WORK is a new scratch directory. CLOUDS contains the short names
in the manifest with a `.laz` extension. The optional final check
accepts these original files and caches a cropped sample with its
file digest. Python needs NumPy, Shapely 2 and Rasterio, with laspy
and lazrs for the additional laser comparison.

```sh
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --paired >"$WORK/plans.jsonl"
python3 scripts/auckland/roof-paired.py "$WORK/plans.jsonl" "$SURVEY" "$PRIOR" "$WORK"
node scripts/auckland/roof-facets-pack.mjs "$WORK/fits.jsonl" "$WORK/review.gz" "$WORK/trial.mjs" "$WORK/trial.json" --paired
node scripts/auckland/roof-facets-report.mjs "$WORK/spare.gz" "$WORK/report.json" --paired "$WORK/trial.mjs"
node scripts/auckland/roof-paired-review.mjs "$WORK/trial.mjs" "$WORK/report.json" "$WORK/released.mjs"
cmp "$WORK/released.mjs" src/auckland/architecture-paired-data.js
node test/roof-facets.mjs --paired --all
node test/balcony-ground.mjs --all
python3 scripts/auckland/roof-paired.py "$WORK/plans.jsonl" "$SURVEY" "$PRIOR" "$WORK" --clouds "$CLOUDS"
node scripts/auckland/roof-facets-report.mjs "$WORK/dense.gz" "$WORK/points.json" --paired
```

# Twin-pitched dormers

The survey finds small raised gables on a steep, measured residential roof.
It adds 36 projections on 20 homes in 13 local pages. The browser receives
the short dimensions in [architecture-dormer-data.js](../../src/auckland/architecture-dormer-data.js).
The material follows the surrounding roof. The trim, wall finish, fascia,
small overhangs and recessed sash are estimates. The laser measures the cover.
It cannot establish whether an opening serves a bedroom or even has glass.

## Evidence

The point clouds come from the 2024 Auckland [Part 1](https://doi.org/10.5069/G9HH6H8T)
and [Part 2](https://doi.org/10.5069/G9M906V9) collections distributed by
OpenTopography and Toitū Te Whenua Land Information New Zealand. Horizontal
coordinates are NZTM2000, heights NZVD2016. Copyright in the underlying point
datasets from which this work has been derived belongs to Regional Software
Holdings Ltd for Part 1 and Auckland Council for Part 2. Data are available
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Plans also use
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
See [credits](../../public/credits.txt).

The repeated-section survey and visual checks use the [LINZ and Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
Examples at 7.5 cm include Palomino Drive in BA31_1000_4125 (three projections),
Ranfurly Road in BA32_1000_4205 (four), Masefield Street in BA32_1000_4435
(two on the eastern pitch) and Tomlinson Street in BB32_1000_1127 (both).
Perspective and tree cover limit optical comparisons. Additional dormers are
visible in the imagery where the laser fit remains inconclusive. In particular,
only two of the three on the northern face in Limeburners Close qualified.

## Reproducing the survey

The [initial tile list](dormer-tiles.json) and [three selected tiles](dormer-selected.json)
give the abbreviated filenames and original point counts of all 78 LAZ tiles. Use the `NZ24_Auckland`
and `NZ24_Auckland2` collections. For example, save
[CL2_BA31_2024_1000_4125.laz](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_4125.laz)
as `BA31_4125.laz`. Keep the files in `POINTS` outside the published tree.
Use a fresh `WORK` directory when the source plans change. The extractor
reuses existing compressed caches by tile name. The optional survey uses
Node.js, Python 3.11, NumPy 2, SciPy, Shapely 2 and laspy with lazrs.
For repeats use the [existing native image reader](architecture-native.md)
with Rasterio, TIFFFile, Requests and OpenCV. Put the three 7.5 cm GeoTIFFs
`BA31_1000_2832.tiff`, `BA32_1000_4301.tiff` and `BB32_1000_1127.tiff`
in `RGB`, or provide the corresponding cached headers and full-resolution
512-pixel blocks 174, 111 and 131 respectively. The code skips candidates
without local imagery.

```sh
mkdir -p "$WORK"
node scripts/auckland/dormer-sites.mjs > "$WORK/sites.jsonl"
python3 scripts/auckland/dormer-clouds.py "$WORK/sites.jsonl" "$POINTS" "$WORK/clouds"
python3 scripts/auckland/dormer-profiles.py "$WORK/sites.jsonl" "$WORK/clouds" "$WORK/initial.jsonl"
python3 scripts/auckland/dormer-repeats.py "$WORK/sites.jsonl" "$WORK/clouds" "$WORK/initial.jsonl" "$WORK/fits.jsonl" "$RGB"
python3 scripts/auckland/dormer-check.py "$WORK/sites.jsonl" "$WORK/clouds" "$WORK/fits.jsonl" --pilot 3749600
python3 scripts/auckland/dormer-pack.py "$WORK/fits.jsonl" "$WORK/dormers.js"
cmp "$WORK/dormers.js" src/auckland/architecture-dormer-data.js
python3 test/dormer-profiles.py
node test/architecture-dormers.mjs
```

The first step can also take a list of abbreviated filenames to survey a
different region. Each record requires a complete footprint within one point
tile. The combined pass examined 3,629 plans. Of these, 1,731 had enough raised
single returns classified as buildings to justify fitting. The survey omits
registered plant, solar panels, courtyards, terraces and competing volume
surveys. It does not infer a projection for unmeasured roof shapes.

## Choosing point tiles

The first 75 tiles came from previous surveys and a pilot in Henderson.
To reproduce the choice of three further tiles, use the 198 full or masked
1 m DSM sheets in the [shared survey manifest](street-surveys.md).

```sh
node scripts/auckland/dormer-sites.mjs --priority > "$WORK/steep.jsonl"
python3 scripts/auckland/dormer-priority.py "$WORK/steep.jsonl" "$SURVEY/dsm"
```

This step examined 8,532 eligible plans with a rise of at least 3 m and
a grade of at least 80%. It scored 8,064 outside the original sample with
sufficient raster support. On each roof, look for small groups of raised
cells with lower levels on either side. Prefer repeated groups at similar
elevations, then prioritise tiles with several plausible sites. This ranking
is solely a guide to data collection. Rerun the point-level survey on all
eligible homes in each selected tile, including shallower roofs. A missing
raster cell gives no evidence either way.

The three selected tiles BB32_1028, BA32_0303 and BA32_4630 yielded
seven, three and zero confirmed projections respectively. Inspect the
7.5 cm aerial tiles BB32_1000_1028 (Tōtara Heights) and BA32_1000_0303
(Manly) for optical examples. Some additional projections remain visible
where the physical and registration checks were inconclusive.

## Fitting and controls

Group points by local square decimetre. Use three partitions of five for
the fit, a fourth for verification, and the last for reporting. Find
connected high residuals on each active roof plane. Jointly fit two slopes
with a common horizontal peak. Each flank must independently agree in fall
and ridge direction. Estimate discontinuities at the sides and front on
that parent pitch. The far side of the main ridge cannot constrain this edge.
A median section needs at least three independent fits on the same pitch.
Where connected returns miss a peak, intersect opposing falls in vertical
cross section and reapply the same checks to each candidate.
Require a lower supporting roof in front and on both sides, interior and
whole-footprint support on both flanks, and clear valleys inside the ring.
The synthetic tests include an oblique pitched roof, flat and inclined
panels, a stack, a box, a rising ridge, missing samples and a partial flank.

Thirty-three projections passed that search. Three more on the same roofs
have independent support in both LiDAR and photography. These use the
width, pitch and crest height of a measured neighbour on the same plane.
Only the two horizontal offsets vary. Both real gradients must be present,
with at least five matching returns per side and a clear lower roof around
the projection. Require at least 16 points across fitting and confirmation,
a combined mean error within 21 cm and confirmation on the inner faces
within 10 cm. The smallest example in Hillpark has just three confirmation
returns. The image check also requires a distinct high-contrast outline at
the measured spacing. Its normalised correlation must reach 0.85 and exceed
the best nearby displaced control by 0.14. Matches on Limeburners Close,
Peary Road and Tomlinson Street scored 0.977, 0.974 and 0.952. Controls
scored 0.414, 0.739 and 0.458. The synthetic tests also reject constant
images, repetitive stripes and a missing second gable.

The reserved comparison measures absolute vertical error against the
previous measured roof on the same points. A changed point rises by over
1 mm under a released projection. The Henderson pilot is reported separately.
The fitting and acceptance code never consults the report partition. These
are within-survey checks. The earlier parent roof can draw on the same campaign.
We inspected the first run's report before a synthetic control exposed the
opposite-pitch error in width refinement. The following figures use the same
partition after the geometry correction, so this is a repeat check.

| Site group | Reserved points | Previous mean | Updated mean |
| --- | ---: | ---: | ---: |
| 19 other homes, affected area | 572 | 91.09 cm | 12.63 cm |
| 19 other homes, full plans | 10,376 | 40.65 cm | 36.33 cm |
| Henderson pilot, affected area | 57 | 103.26 cm | 16.24 cm |
| Henderson pilot, full plan | 516 | 42.87 cm | 33.25 cm |
| All 20 homes, full plans | 10,892 | 40.76 cm | 36.18 cm |

All 20 plans improved. Across the 81 affected points added by the
cross-section and repeat searches, mean error fell from 83.47 to 15.01 cm.
The Hillpark repeat contributes seven of those points. On the separate
three-tile trial, the mean fell from 91.30 to 13.98 cm across the 161
affected reserved points. A few individual returns
still disagree and the largest affected-area mean is 27.16 cm. No survey
coverage or accuracy is implied elsewhere. The walking and skyline tests
exercise registered plans, reversed or missing faces, new equipment,
wrong parent heights and missing support. At distance the fixture uses
the same cell and sampled roof tint as the host. Its nine triangles
retain the crest with the valley edges seated in the quantised roof.

# Twin-pitched dormers

The survey finds small raised gables on a steep, measured residential roof.
It adds 22 projections on 14 homes in nine local pages. The browser receives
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

For visual checks use the [LINZ and Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
Examples at 7.5 cm include Palomino Drive in BA31_1000_4125 (three projections),
Ranfurly Road in BA32_1000_4205 (four), Masefield Street in BA32_1000_4435
(two on the eastern pitch) and Tomlinson Street in BB32_1000_1127 (one of two).
Perspective and tree cover limit optical comparisons. Additional dormers are
visible in the imagery where the laser fit remains inconclusive.

## Reproducing the survey

The [tile list](dormer-tiles.json) gives the abbreviated filenames and original
point counts of the 75 LAZ tiles with eligible plans. Use the `NZ24_Auckland`
and `NZ24_Auckland2` collections. For example, save
[CL2_BA31_2024_1000_4125.laz](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_4125.laz)
as `BA31_4125.laz`. Keep the files in `POINTS` outside the published tree.
Use a fresh `WORK` directory when the source plans change. The extractor
reuses existing compressed caches by tile name. The optional survey uses
Node.js, Python 3.11, NumPy 2, SciPy, Shapely 2 and laspy with lazrs.

```sh
mkdir -p "$WORK"
node scripts/auckland/dormer-sites.mjs > "$WORK/sites.jsonl"
python3 scripts/auckland/dormer-clouds.py "$WORK/sites.jsonl" "$POINTS" "$WORK/clouds"
python3 scripts/auckland/dormer-profiles.py "$WORK/sites.jsonl" "$WORK/clouds" "$WORK/fits.jsonl"
python3 scripts/auckland/dormer-check.py "$WORK/sites.jsonl" "$WORK/clouds" "$WORK/fits.jsonl" --pilot 3749600
python3 scripts/auckland/dormer-pack.py "$WORK/fits.jsonl" "$WORK/dormers.js"
cmp "$WORK/dormers.js" src/auckland/architecture-dormer-data.js
python3 test/dormer-profiles.py
node test/architecture-dormers.mjs
```

The first step can also take a list of abbreviated filenames to survey a
different region. Each record requires a complete footprint within one point
tile. The first pass examined 3,388 plans. Of these, 1,601 had enough raised
single returns classified as buildings to justify fitting. The survey omits
registered plant, solar panels, courtyards, terraces and competing volume
surveys. It does not infer a projection for unmeasured roof shapes.

## Fitting and controls

Group points by local square decimetre. Use three partitions of five for
the fit, a fourth for verification, and the last for reporting. Find
connected high residuals on each active roof plane. Jointly fit two slopes
with a common horizontal peak. Each flank must independently agree in fall
and ridge direction. Estimate discontinuities at the sides and front on
that parent pitch. The far side of the main ridge cannot constrain this edge.
A shared section needs at least three independent fits on the same pitch.
Require a lower supporting roof in front and on both sides, interior and
whole-footprint support on both flanks, and clear valleys inside the ring.
The synthetic tests include an oblique pitched roof, flat and inclined
panels, a stack, a box, a rising ridge and a partial flank.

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
| 13 other homes, affected area | 330 | 92.86 cm | 11.38 cm |
| 13 other homes, full plans | 7,160 | 39.01 cm | 35.25 cm |
| Henderson pilot, affected area | 57 | 103.26 cm | 16.24 cm |
| Henderson pilot, full plan | 516 | 42.87 cm | 33.25 cm |
| All 14 homes, full plans | 7,676 | 39.27 cm | 35.12 cm |

Every selected plan improved in this comparison. A few individual returns
still disagree and the largest affected-area mean is 37.84 cm. No survey
coverage or accuracy is implied elsewhere. The walking and skyline tests
exercise registered plans, reversed or missing faces, new equipment,
wrong parent heights and missing support. At distance the fixture uses
the same cell and sampled roof tint as the host. Its nine triangles
retain the crest with the valley edges seated in the quantised roof.

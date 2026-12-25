# Shallow roofs on commercial and public buildings

The 2024 measurements support 32 corrections across 31 sheets, covering about 11,802 m². Seventeen are workshops, eight are commercial buildings and seven are school or public buildings. Of the originally flat roofs, 23 have a single measurable fall and seven have opposing slopes. Two existing gables have unequal eaves and a displaced crest.

For example, one Kohimarama School block (3978375) had a flat 3.50 m roof. It has a 3.53 m crest between 3.23 m and 2.79 m eaves. At Whenuapai Mini Mart (2576193) the sheet falls from 4.30 to 3.75 m behind the original 4.20 m wall. These are heights above each building's archived datum.

## Selection

1. The [export](roof-halls-rows.mjs) with `--falls` starts from 3,156 unclaimed [modelled](outline-audit.md) records with close LINZ outline agreement and elevated interior samples. Use positive IDs, kinds 4–8, areas from 86 to 3,500 m² and initial rises up to 1.9 m. Keep the [larger hall surveys](roof-halls.md) active, along with existing façades, plant, skylights, solar, terraces, steps and special structures. Reject circular plans and poorly defined structural axes.
2. The [fit](roof-falls.py) uses the 1 m DSM and DEM on the NZTM2000 lattice, with elevations in NZVD2016. Split cells by `(column + 3 × row) mod 5`. Groups 0–2 fit the surface, group 3 checks it and group 4 is reserved for the final report. Require every eligible cell at least 72 cm inside the plan to be at least 1.72 m above the terrain.
3. Fit one plane with a free direction close to a structural axis, or use the [hall partitioner](roof-halls.py) to find two opposing planes with a continuous join. A pair costs an extra 1.8 cm in mean error when choosing the model. Require relief of at least 28 cm and no slope above 14%. A second fit on the check cells must agree within 12.1 cm at corners and panel ends. Test both ends and both sides of every panel. The fitted profile must improve mean absolute height error on both sets by at least 7.8 cm and 44%. It must also improve shape after removing the median offset.
4. Require an external drop of at least 1.12 m on 54% of the surrounding 0.91–2.03 m band. Check the edge for raised strips before lowering exposed eaves. The eight retained shop parapets have at least two elevated edge returns. The inner liner and flashing follow the measured fall, including each crossing of the ridge. The existing outer wall, trim and openings stay at their old levels. The parapet thickness and exact coping height remain estimates.
5. Of 210 candidates passing the interior fit, 100 passed the edge checks. The [60 cm aerial checks](roof_wing_edges.py) rejected eleven for weak boundaries or obscuration. The [registration](roof-halls-pack.mjs) matches the whole original skyline position stream and excludes overlaps. Reject conflicts with adjoining plans, terraces, floors, doors, walking obstructions or storefronts. Test actual street and skyline triangles on group 3 before committing to the result.

The [published file](../../src/auckland/architecture-fall-data.js) uses the [section format](roof-halls.md) with the original skyline vertices' digest and an independent building stamp. It is 5,824 bytes, about 2.9 kB gzipped. These 32 buildings changed from 137,431 to 139,354 close vertices and from 967 to 2,146 skyline vertices. Their outline stamps stayed unchanged. Reclassify the 32 roof records from modelled to fitted in the outline audit.

## Held-out geometry

Mean absolute vertical error in centimetres on 2,006 reserved cells follows. The [mesh test](../../test/architecture-bay-roof.mjs) intersects each vertical ray with all submitted triangles at the three walking detail levels and with the packed skyline, including its 1/32 m quantization.

| Surface | Walk 0 | Walk 1 | Walk 2 | Skyline |
| --- | ---: | ---: | ---: | ---: |
| Before | 15.43 | 15.43 | 15.43 | 14.31 |
| With measured falls | 2.30 | 2.30 | 2.28 | 2.43 |

All 32 improved at all four levels and no rays missed. The median building error at walk level 0 fell from 14.56 to 1.60 cm. The tests retained 111 opening markers and 57 collision solids. They also checked the lower storefront vertex streams and the liner at intermediate points between corners.

These are different cells of the same 2024 survey. Neighbouring cells can share laser pulses. The earlier archive and regional outline audit predate this split. The checks measure agreement with this survey and cannot establish present-day condition, actual sheet gauge, exact trim, door construction or façade colour. Fine service equipment and roof features narrower than a metre may be unresolved.

## Reproduction

Use checkpoint `33c118a2` with these changes. Later archive, geometry or survey updates can change eligibility. Run from the project root with Node and Python 3.11, NumPy, SciPy, Shapely 2, Rasterio and Pillow. Set `WORK` to a scratch directory and `SURVEYS` to the local folder containing the 198 survey pairs under `dsm` and `dem` from [street-surveys.py](street-surveys.py) and [its manifest](street-surveys.json).

```sh
mkdir -p "$WORK"
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1 GDAL_NUM_THREADS=1
python3 -B test/architecture-fall.py
node scripts/auckland/roof-halls-rows.mjs --falls | gzip -1 > "$WORK/plans.gz"
python3 -B scripts/auckland/roof-falls.py "$WORK/plans.gz" "$SURVEYS" "$WORK/fits.jsonl"
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/fits.jsonl" "$WORK/guard.gz"
node scripts/auckland/roof-halls-pack.mjs --falls "$WORK/fits.jsonl" "$WORK/guard.gz" "$WORK/falls.js" "$WORK/selection.json"
cmp "$WORK/falls.js" src/auckland/architecture-fall-data.js
python3 -B scripts/auckland/roof-halls-cells.py "$WORK/plans.gz" "$SURVEYS/dsm" "$WORK/selection.json" "$WORK/held.gz" --report
node test/architecture-bay-roof.mjs --falls "$WORK/held.gz" "$WORK/report.json"
node test/architecture-bay-roof.mjs
```

## Credits

The [2024 Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) surface survey was captured by Woolpert and supplied by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand, via LINZ and OpenTopography. Elevations © RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ. [Urban aerial photography 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ. These sources use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Building classes and context © OpenStreetMap contributors. The derived records are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).

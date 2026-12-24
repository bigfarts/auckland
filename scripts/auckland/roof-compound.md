# Intersecting hip and gable roofs

A second roof can change the silhouette over a kitchen return, garage wing or front gable. The 2024 1 m Auckland surface grid supports **2,995** additional profiles across **638** walking sheets. Of these, 1,261 had only a footprint-based roof. There are 528 profiles with one ridge, 1,335 with two, 803 with three and 329 with four.

## What changes

The [published data](../../src/auckland/architecture-compound-data.js) uses the standard decimetre ridge format. The existing pitch decoder reads each occupied page when needed. The download is 168,269 bytes of JavaScript, 115,919 bytes gzipped. The two old height quantiles, ground datum, wall coordinates, storeys, material and usage fields remain intact. As with earlier surveys, the fitted peak can differ from the upper height quantile. The renderer combines the wings and clips their surfaces to the surveyed ring.

The reader applies the [projecting-wing inventory](roof-wing.md) filters to 204,816 one- and two-storey dwelling plans, including rectangular footprints. Of the accepted roofs, 447 cover four-sided plans. It excludes weak outlines and existing corrections including measured coverings, roof equipment, registered eaves and observed walls. Each replacement requires a matching street plan and prior pitches and a separate match to the complete packed skyline position range. A newer or changed profile takes precedence.

## Measurement and rejection

1. Work in NZTM2000 and NZVD2016. Use complete 2024 survey windows and exclude the outer 58 cm of each outline. As in the [primary roof survey](roof-primary.md), split grid cells by `(column + 3 * row) % 5`. Groups 0–2 fit the planes, group 3 checks support and group 4 measures the initially proposed changes.
2. Estimate the dominant pair of perpendicular wall directions. Project the vertices onto those axes and collect maximal rectangles between wall returns. Merge stations less than 28 cm apart for this calculation. Ignore narrow spans and reject strongly tilted outlines. Consider a gable only on a supported exterior face. Fit a common pitch and eave to heights above the original datum using robust regression. Add intersecting wings while the reduction in error justifies them.
3. Fit directly on the renderer's integer grid. Adjust peak height, axis offset and ends within each wing. Remove redundant intersections. Require samples on both sides of each retained ridge, a supported crest and improvement in both fitting and check groups. The [offline solver](roof-compound.cpp) emits at most four wings. It keeps the same eave clearance rule as the viewer.
4. Compare with classified single building returns where available, omitting grid group 4. The [dense check](roof-compound-check.py) measures error by point and by occupied half-metre cell. Reject a proposal if either measure fails to improve. Also remove any home with increased or unchanged error in the initial group 4 comparison.
5. Retain only unchanged entrance layouts, stairs, garage positions and house periods. Reject low openings, compromised wall clearance and conflicting skyline records. The [mesh comparison](roof-compound-surface.mjs) checks group 4 again, requiring improvement after centring the residuals and no loss under either sign of a 10 cm vertical offset. For a previously surveyed roof, the mean vertical change cannot exceed 14.5 cm. These checks were added after finding local offsets between the surface model and laser returns. Finally cast vertical rays against the close walking geometry including its fittings, and against both the existing skyline and the quantised replacement. Each mesh must improve by at least 1.5 cm in mean absolute error at that home.

## Results and limits

| Comparison | Homes | Samples | Previous mean absolute error | Updated |
|---|---:|---:|---:|---:|
| Initial proposals, group 4 | 9,840 | 266,062 | 17.09 cm | 6.80 cm |
| Initial proposals, individual returns | 149 | 243,463 | 20.47 cm | 11.63 cm |
| Registered close walking meshes | 2,995 | 82,559 | 18.67 cm | 6.93 cm |
| Registered skyline meshes | 2,995 | 82,559 | 18.36 cm | 6.56 cm |
| Registered homes with dense controls | 46 | 87,591 | 23.44 cm | 11.88 cm |

Seven initial proposals had greater error on group 4. Thirteen failed the dense check. The registration and mesh checks then removed 6,825 more. The final rows describe selected homes and use the same cells that screened the meshes. The grid and individual returns come from the same survey campaign. They cannot establish wall colour, occupied floor area or changes since the flight.

## Offline replay

Use the [shared surface grids](street-surveys.md) under `SURVEY/dsm`, the [outline audit](outline-audit.md) results under `OUTLINES` and the source files from [Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) under `LAS` with the local names used by the [eave survey](eave-lines.md). The code reads one laser file at a time. It needs Node.js, a C++17 compiler and Python with NumPy, SciPy, Shapely 2, Rasterio, laspy and lazrs.

```sh
work=$(mktemp -d)
set --
for tile in AZ31_0110 AZ31_1736 AZ31_4936 AZ31_4941 AZ31_4942 \
            BA31_2832 BA31_3049 BA31_3631 BA31_3632 BA31_3649 BA31_3742 BA31_4238 BA31_4433 BA31_4750 \
            BA32_2202 BA32_4248 BA32_4249 BA32_4301 BA32_4303 BA32_4333 BA32_4335 BA32_4435 \
            BB31_4945 \
            BB32_0531 BB32_0627 BB32_0631 BB32_1327 BB32_2231 \
            BB33_0903
do
  set -- "$@" "$LAS/$tile.laz"
done
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --compound | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-compound.py "$work/plans.gz" "$SURVEY/dsm" "$work/fits.jsonl"
python3 -B scripts/auckland/roof-compound-check.py "$work/plans.gz" "$work/fits.jsonl" "$work/checked.jsonl" "$@" > "$work/laser.log"
python3 -B scripts/auckland/roof-compound-grid.py "$work/checked.jsonl" "$SURVEY/dsm" "$work/cells.gz"
node scripts/auckland/roof-primary-pack.mjs "$work/checked.jsonl" "$work/compound.js" "$work/sites.json" --compound "$work/cells.gz"
cmp "$work/compound.js" src/auckland/architecture-compound-data.js
python3 -B test/architecture-compound.py "$work/fits.jsonl" "$work/laser.log" "$work/sites.json"
node test/architecture-primary.mjs --compound --mesh
```

The mesh test checks every active span, vertex heights, triangle centres, projected area, stale data rejection, three walking levels per house and 3,651 entrance and garage openings.

The Auckland 2024 datasets were provided by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand. Captured by Woolpert, published by LINZ and OpenTopography under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Copyright in the underlying datasets from which this work has been derived is owned by RSHL for Part 1 and Auckland Council for Part 2. See [credits](../../public/credits.txt). No raw survey files accompany the viewer.

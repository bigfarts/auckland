# Heights and intersections of adjoining pitched roofs

The Auckland 2024 laser survey supports **2,372 additional houses across 560 sheets**. On many L and T plans the old single hip or gable crossed both wings, even when their heights and directions differed. The new [profiles](../../src/auckland/architecture-connected-data.js) represent 2,275 multi-ridge roofs. 219 buildings previously relied on their outline and height alone. The remainder already had some ridge data.

There are 97 roofs with one ridge, 1,000 with two, 766 with three and 509 with four. 1,269 old single ridges now have intersecting wings. The roof height changes on 2,340 buildings and the eave height on 503. The sample includes 2,346 plans with more than four corners, 193 two-storey buildings and 3 three-storey buildings.

## Fitting each wing

The [inventory](roof-wing-rows.mjs) retained 301,219 positive-ID building records after checking existing house, garage, roof, entrance and survey registrations. The [198 survey sheets](street-surveys.json) provided a matching raster page for 301,170 of those sites. It excludes the empty and poorly matched outlines from the [outline audit](outline-audit.md), unusual services, registered placements, plans with courtyards, mapped terraces with dedicated pitch data, solar panels, multiple rooftop stacks and plans with earlier roof corrections. It tests one to three storeys. The published results use the ordinary house renderer. Dedicated apartment and attached-row façades retain their original envelopes and doors.

* The [fitter](roof-connected.cpp) reads paired 2024 DSM and DEM cells. Training uses groups 0–2 of `(column + 3 × row) mod 5`. Group 3 checks new shapes and their actual rendered geometry. The heights in group 4 are reserved for the final report. The original archive and the audit that identifies poor outlines predate this split.
* Inside the wall ring, omit the outer 58 cm. Reject plans that contain too many near-ground cells, have little existing height error or show strong evidence of a separate storey. The footprint must have 79–722 m² in plan and span at most 53 m on either axis. Transform it to the main building axes and find maximal rectangles bounded by the walls. Only exposed ends can support a gable.
* Test both common slopes and a model in which every ridge can have its own slope, ends and height. A low quantile of the estimated intercepts limits the effect of taller intersecting wings. Add a wing only when the upper surface improves on a substantial area. Refine the integer pitch, offsets and crest in the format used for drawing. Remove redundant wings. The pitch of each wing needs measured support near its crest and on both slopes. The wall height can move by at most 80 cm on one or two storeys. The new ridge height stays within 1.2 m of the archived height. Pointwise differences between the two roof surfaces can be larger.
* The [aerial check](roof-connected-check.py) uses Auckland Council 2024–25 photography at 60 cm. It requires colour changes at 48% or more of the paired stations across the perimeter, and evidence on two nonparallel walls. At most 9.5% of the roof samples can look like vegetation. Check elevations 34–131 cm inside the walls for empty or obstructed edges. At most 6.1% of these cells may be below 1.94 m above terrain. At least 41% of the usable inside/outside pairs need a fall of more than 95 cm across the outline.
* Of 7,649 fitted candidates, 5,253 met the perimeter and imagery checks. The [registration](roof-connected-pack.mjs) then looks for the original packed skyline span, checks the exact wall ring, and builds a walking mesh. It rejects overlaps and changes to the principal façade, style period, door, garage, service opening or entrance stair. It samples lintel and ground clearances. The original position and rise of an isolated roof stack stay intact. A change of flashing elevation exceeding 11.5 cm requires local height evidence and cannot exceed 43 cm.
* In the guard sample the improvement in mean absolute height error must reach 4.1 cm in **both** walking and skyline geometry. Each new mesh must have at most 24.4 cm error there. The underlying roof also has to improve in shape after removing the mean bias, and stay at least as accurate with either sign of a 10 cm vertical discrepancy.

The 144,702-byte overlay compresses to 99,870 bytes with gzip. It uses existing page-local pitch records. The viewer verifies the prior outline, heights, kind, storeys and existing pitch and stack arrays before applying a correction. Skyline records separately check the packed position stream. The wall ring, terrain datum, storey count, colours and other building attributes stay intact. The original record still guides façade selection. No additional texture or point cloud is downloaded at runtime.

## Reserved measurements

The [report](roof-connected-report.mjs) compares actual walking triangles, including ridge caps and fittings, and the skyline quantised to 1/32 m. The old skyline comes directly from the unmodified packed stream. The new one uses the same regenerated geometry as the viewer. Measurements below are mean absolute vertical errors in centimetres. The final sample has **no further selection by error**.

| Sample | Houses | Samples | Walk before | Walk after | Skyline before | Skyline after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved 1 m cells | 2,372 | 74,859 | 22.25 | 8.36 | 21.42 | 8.07 |
| Direct building returns | 49 | 21,744 | 23.55 | 15.14 | 22.85 | 14.68 |
| Occupied 50 cm cells | 49 | 6,647 | 23.49 | 15.50 | 22.90 | 15.06 |

The paired means include every building and use the same point locations for all four meshes. Both walking meshes cover all measured locations. At the 1/32 m skyline precision, 12 grid centres (5 prior, 7 revised) and 3 direct returns (2 prior, 1 revised) missed a triangle and are omitted from all four paired totals. At every missed point the test verifies a hit on each skyline within 1/32 m. Those probes only check coverage and contribute no heights.

Walking errors decreased on every house in the grid check. One house had a higher skyline error, rising from 11.3 cm to 14.6 cm. In the direct comparison, 10 houses had higher mean error on at least one mesh for individual returns, and 10 for occupied half-metre cells. The [direct measurements](roof-connected-returns.py) use single building returns in group 4, 58 cm or further inside the plan, with at least 70 returns in at least ten metre cells per building. The last row gives equal weight to each occupied 50 cm cell so that denser strips cannot dominate. All comparisons are within the same 2024 acquisition. Nearby samples are correlated, and the dense checks cover only part of Auckland. They cannot verify changes after the survey, room use, exact fascia positions, joinery or roof finishes.

### Why the individual returns differ

All ten houses where the direct check worsened are on BA32_4248, BA32_4249, BB31_4945 or BB33_0903. A follow-up diagnostic compared the grid height with the highest single building return and with the centre of a least-squares plane fitted in each cell. It required at least five of the reserved returns, a full-rank fit, at most 4.4 cm RMS error and a gradient no greater than 0.8.

On those four tiles, the grid agreed much more closely with the maximum (0.6 cm mean absolute difference across 394 cells) than with the centre (20.1 cm). On the other 19 tiles, the centre matched better (1.6 cm across 684 cells, versus 19.6 cm for the maximum). A sloping roof can therefore appear too high if the largest measurement is assigned to the centre of a metre square. This diagnostic did not alter any published registration or comparison.

## Replay

Use the [outline audit](outline-audit.md) outputs under `OUTLINES`, the [2024 surface and terrain files](street-surveys.md) under `SURVEY/dsm` and `SURVEY/dem`, and the laser files under `LAS` with the local names used by the [eave survey](eave-lines.md). Run from the repository root with Node.js, a C++17 compiler, Python, NumPy, SciPy, Shapely 2, Rasterio, Pillow, laspy and lazrs.

```sh
work=$(mktemp -d)
set --
for tile in AZ31_0110 AZ31_1736 AZ31_4936 AZ31_4942 BA31_2735 BA31_3049 \
            BA31_3631 BA31_3632 BA31_3742 BA31_4238 BA31_4433 BA31_4750 \
            BA32_4218 BA32_4248 BA32_4249 BA32_4301 BA32_4303 BA32_4333 \
            BB31_4945 BB32_0531 BB32_0627 BB32_2231 BB33_0903
do
  set -- "$@" "$LAS/$tile.laz"
done
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --connected | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-connected.py "$work/plans.gz" "$SURVEY/dsm" "$SURVEY/dem" "$work/fit.jsonl"
python3 -B scripts/auckland/roof-connected-check.py "$work/fit.jsonl" "$SURVEY/dsm" "$SURVEY/dem" "$work/checked.jsonl" "$work/control.gz" "$work/final.gz"
node scripts/auckland/roof-connected-pack.mjs "$work/checked.jsonl" "$work/control.gz" "$work/page.js" "$work/selection.json"
cmp "$work/page.js" src/auckland/architecture-connected-data.js
node test/architecture-primary.mjs --connected --mesh
python3 -B scripts/auckland/roof-connected-returns.py "$work/plans.gz" "$work/selection.json" "$work/laser.gz" "$@"
node scripts/auckland/roof-connected-report.mjs "$work/checked.jsonl" "$work/final.gz" "$work/laser.gz" "$work/blind.json"
python3 -B test/architecture-connected.py "$work"
```

The [mesh test](../../test/architecture-primary.mjs) checks all three walking detail levels, stale records, the occupied skyline span, coverage, intersections, entrance headroom and stack placement. Running [the synthetic test](../../test/architecture-connected.py) without arguments verifies an intersecting L roof, rejection of empty footprints and insensitivity of the fit and guard observations to changes in held-out heights.

## Sources

The [Auckland 2024 Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) datasets were provided by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand. Captured by Woolpert, published by LINZ and OpenTopography. Copyright in the underlying elevation datasets belongs to RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ. [Auckland Council 2024–25 urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via LINZ. These sources are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Building classes and contextual features © OpenStreetMap contributors. The derived registrations are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).

# Checking plan position against roof edges

[Open the building atlas](https://bigfarts.github.io/auckland/survey.html) and
select **LINZ outlines**. A dashed shape on a translated house is the source
position. The solid ring is used in the walk and skyline. Both positions
are estimates of the footprint. The data do not establish a property boundary.

## Observations

| Check | Plans remaining |
| --- | ---: |
| Simple candidate plans with ground and surface grids | 725,610 |
| Four or more usable edges, consistent shift on alternate samples | 3,975 |
| Residential, suitable local imagery and stronger edges in the proposed direction | 399 |
| Includes a separate dense check where available | 385 |
| Roof heights and entering and leaving strips agree | 194 |
| Clearance from surrounding buildings, paths, roads, parcels and mapped objects | 162 |
| Active plan and skyline registration agree, no conflicting observations | 115 |

The accepted plans are all from [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/).
They occupy 98 sheets. The median move is 1.005 m, with a range from
0.67 to 1.99 m. Each move preserves every edge direction and length. Ten
locations use the dense laser fit directly. The other 105 use the one-metre
grids with a positive match in the aerial photographs.

The 2024 [surface and terrain grids](../../public/credits.txt) are from
Regional Software Holdings Limited via LINZ. Roof colour edges use the
[Auckland Council urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
of 2024–25, sampled at 60 cm. Point returns are from the 2024 Auckland
[Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) collections distributed by
OpenTopography. See the full acknowledgements and CC BY 4.0 sources in the
[credits](../../public/credits.txt). Building types and nearby features
also use © OpenStreetMap contributors. The derived registration data in
`src/auckland/architecture-offset-data.js` are available under ODbL 1.0.

## Retaining observations

At 21 of the 115 translated houses, an existing roof colour was still
used on the walking house but missing from the distant roof and bounced
light. Both consumers now check the same registered translation before
testing the original colour stamp. The checks include the owning sheet,
identifier, base height, use, heights, storeys, shape and every vertex
displacement. A changed outline or courtyard remains ineligible. This
restores existing observations without making a new colour estimate.

## Measuring a shift

* At stations spaced about a metre along straight edges, look for one
  continuous height transition across the plan. Omit corners, breaks with
  a second rise and cases with little evidence of open ground outside.
  Solve for one horizontal translation and a common eave allowance with
  iterative downweighting of large residuals. The two interleaved groups
  must agree to within 29 cm of translation and 27 cm of eave allowance.
  A one-sided extension is weak evidence of a move.
* Infer relief displacement in the aerial image from **other** nearby
  roof edges in a 90 m patch. Exclude the union of both candidate roof
  locations plus 4.8 m. Project the estimated eave heights using the
  local displacement per metre of elevation. Compare across-edge colour
  contrast against texture inside the roof on both sides of the move.
  Weak registration, a single improved side or a contrast peak away
  from the proposed location is insufficient.
* On 36 tiles, check 195 candidate positions against the original
  classified points. Repeat the photo comparison at the fitted location.
  Exclude inconsistent votes and moves that disagree with the grid by over
  41 cm. A tile selected for this pass must be present for a replay.
* Compare strips on either side of the moved outline using the same eave
  allowance. Each strip must cover at least five grid samples. At least
  74% of newly included samples must be raised by 1.83 m or more, and at
  most 32% of those left behind. Repeat the interior test without an eave
  allowance. Reject a loss of coverage, an invalid ring and anything
  already subject to conflicting ground, façade or neighbouring controls.
* Keep original colours, architectural choices and source-plane origins
  separate from the new wall coordinates. The viewer checks the outline
  revision and roof geometry before accepting changes. A new baseline
  also requires checking nearby additions whose guard covers an entire
  sheet. The 30 additions on 14 such registrations are unchanged.
  Even their bounding boxes are over 139 m from the translated plans.

## Tests and limits

Using the [atlas measurement rules](outline-audit.md), 17,746 of 19,059
interior grid samples were raised originally (93.1%). The new fraction is
18,992 of 19,121 (99.3%). No individual fraction fell. Exterior probe
pairs showing a height step rose from 3,058 to 3,553 of 4,466. There
were 98 improvements, nine ties and eight declines. Eight extra point
cloud tiles were checked **after** selection. For those eight plans, the
new positions lie 0.10 to 0.28 m from the dense fits and are all closer
than their former positions. These checks use the same survey flight as
the surface grid. The distances measure agreement between methods.

A roof overhang can differ on either side. Vegetation, shadows, changes
between flights and camera lean can all bias an edge. The method cannot
confirm wall depths, house identity from an address, windows or paint.
Unchanged outlines have no new guarantee of accuracy.

## Offline replay

Use the `db3d3e7b` source tree as `BASE`, with its `Auckland-data` directory
and the checked-in detail and outlook sheets available. Run the current
scripts from the repository root with Node 24 or later, C++17 and Python 3
with NumPy, Shapely 2, OpenCV, Rasterio, laspy and lazrs. Use an empty
`WORK` directory. `ELEVATION` contains matching 1 m NZTM `dem` and `dsm`
TIFFs (for example `BA32_10000_0401.tiff`). Use the same 198 tile pairs
as the atlas. `POINTS` contains the 44 files in [the manifest](offset-controls.json)
named by sheet, for example `BA31_2734.laz`. The corresponding full file
name in the OpenTopography bucket is `CL2_BA31_2024_1000_2734.laz`.
Use the files listed as `rasters` for the grids and `fit` and `check` for the point clouds.
The two collections use the `NZ24_Auckland` and `NZ24_Auckland2` prefixes.
Keep the downloaded data and working directories outside the published site.

```sh
mkdir -p "$WORK"
node "$BASE/scripts/auckland/outline-rows.mjs" > "$WORK/plans.jsonl"
python3 -B scripts/auckland/offset-survey.py "$WORK/plans.jsonl" "$ELEVATION" "$POINTS" "$WORK"
python3 -B scripts/auckland/infill_clearance.py "$WORK"
node scripts/auckland/architecture-infill.mjs --baseline="$BASE" --work="$WORK" --offset=1
cmp "$WORK/architecture-offset-data.js" src/auckland/architecture-offset-data.js
node scripts/auckland/offset-inventory.mjs --baseline="$BASE" --work="$WORK"
for layer in renewed neighbours residual
do
  cmp "$WORK/architecture-$layer-data.js" "src/auckland/architecture-$layer-data.js"
done
node test/architecture-infill.mjs --offsets
python3 scripts/auckland/outline-laser.py "$WORK/plans.jsonl" "$ELEVATION" "$WORK/before.jsonl"
node scripts/auckland/outline-rows.mjs > "$WORK/active.jsonl"
python3 scripts/auckland/outline-laser.py "$WORK/active.jsonl" "$ELEVATION" "$WORK/after.jsonl"
python3 test/offset-survey.py "$WORK" "$WORK/before.jsonl" "$WORK/after.jsonl"
```

The optional `--reuse` switch on the first Python pass is for interrupted
runs with unchanged inputs. The inventory script reads the pre-move loader
from the frozen source tree and the reviewed offsets from the current
tree. Both scripts write only to the working directory.

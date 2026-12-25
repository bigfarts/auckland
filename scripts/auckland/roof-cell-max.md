# Pitched roofs on maximum-sampled surfaces

Some Auckland surface cells agree closely with the highest building return in the metre square. Interpreting that height as a point measurement at the centre of the square can lift a steep roof by 20 cm. The [earlier roof check](roof-connected.md#why-the-individual-returns-differ) found this discrepancy on four laser tiles. Those 2,372 registrations are unchanged.

The [additional profiles](../../src/auckland/architecture-cell-data.js) cover **160 other houses on 43 walking sheets**. There are 135 nonrectangular plans and 23 two-storey houses. Of the 160 profiles, 43 have one ridge, 51 have two, 39 have three and 27 have four. The overlay is 9,216 bytes, 6,477 with gzip. It requires no additional texture, worker or live survey request.

## Which surfaces qualify

The [inventory](roof-wing-rows.mjs) retains the existing exclusions for earlier roofs, entrances, placements and other survey records. It also reserves the earlier intersecting roofs. The [sampling check](roof-cell-max.py) uses only the first three spatial groups of the 2024 DSM and DEM. The [fraction](roof-cell-max.cpp) of heights at even millimetres provides an empirical indicator of how the DSM was generated in this survey. On ordinary centre-sampled surfaces this fraction averages close to one half across a neighbourhood. It can vary widely on one roof. A single high fraction is insufficient.

* Group plans in the 480 m by 720 m survey tiles. Give each eligible roof equal weight. Require at least 22 plans, an average fraction above 0.66 and a lower quartile above 0.40. The candidate must lie wholly inside the tile. This test is specific to the 2024 Auckland data. Its thresholds cannot establish the sampling method elsewhere.
* The check found 98 supported tiles across 6,937 inhabited survey tiles with usable plans. The [roof fitter](roof-connected.cpp) tested 5,457 unclaimed plans within those tiles. It estimated the upper observed height at an effective radius of 43.5 cm towards each ridge, capped by that ridge’s actual height. This is an approximation for a finite set of returns in a 1 m square. Changing the observation model leaves terrain heights and the browser’s roof evaluator alone.
* The fitter also tries refining the earlier slopes if the axes agree within 1.5 degrees. Of 412 proposed profiles, 297 met the existing [aerial and height checks](roof-connected-check.py). The [registration](roof-connected-pack.mjs) rechecks entrances, garage openings, steps and clearances and rejects shifts of a chimney boot exceeding 11.5 cm.
* Before accepting a profile, compare actual walking and skyline triangles against the fourth spatial group. The [renderer check](roof-cell-probes.mjs) samples the highest intersection over the centre and 12 surrounding rays. Both meshes must improve by at least 4.1 cm at 43.5 cm radius. Each revised mean error must remain below 19 cm. Repeating the check with radii of 33.5 and 49.5 cm must still improve both meshes by more than 1 cm.

## Independent checks within the same survey

Only the final spatial group is used for the report. The grid comparison samples local maxima. The direct comparison uses single class 6 returns at their exact horizontal locations, with no radius adjustment. Houses with IDs divisible by five were used for development and are excluded from the direct report. All results below use mean absolute vertical errors in centimetres.

| Measurement | Houses | Points | Walk before | Walk after | Skyline before | Skyline after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved metre cells | 160 | 5,491 | 16.53 | 9.13 | 15.30 | 8.22 |
| Direct returns | 22 | 12,871 | 16.63 | 8.54 | 16.97 | 8.40 |
| Equal weight per occupied half-metre cell | 22 | 3,695 | 17.05 | 8.81 | 17.50 | 8.65 |

Every direct control improved on both meshes. One grid control worsened, from 14.0 to 14.9 cm at walking distance and 13.8 to 14.9 cm on the skyline. No ray missed either mesh. The measurements all come from the same survey campaign. Neighbouring returns can be correlated and the raw controls sample only five of the supported tiles. The other roofs have no independent point-cloud confirmation in this pass.

### Sampling controls

The [sampling diagnostic](../../test/architecture-cell-sampling.py) compares eligible houses on the five classified tiles and six comparison tiles. It uses the same spatial and ID holdout rules. Each measured cell needs at least five single building returns 74 cm or further inside the outline. A plane fitted in the cell must have gradient 0.14–0.80 and RMS error at most 4.4 cm.

| Grid group | Houses | Cells | Error against centre | Error against highest return | Error against centre plus 0.435 × gradient |
| --- | ---: | ---: | ---: | ---: | ---: |
| Five classified tiles | 446 | 10,131 | 20.3 cm | 2.3 cm | 5.4 cm |
| Six comparison tiles | 853 | 15,066 | 2.5 cm | 19.2 cm | 17.8 cm |

All five classified tiles agreed more closely with the highest return. Each comparison tile agreed more closely with the centre. The sample includes houses that did not qualify for a geometry change. The classification is conservative. A tile with too few plans or mixed evidence receives no adjustment from this pass.

## Replay

Use the [outline audit](outline-audit.md) under `OUTLINES`, the [2024 grids](street-surveys.md) under `SURVEY` and laser files under `LAS` with the [short tile names](eave-lines.md). The dependencies are the same as the [earlier roof survey](roof-connected.md#replay).

```sh
work=$(mktemp -d)
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --maxima | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-cell-max.py "$work/plans.gz" "$SURVEY/dsm" "$SURVEY/dem" "$work/fits.jsonl" "$work/areas.json"
python3 -B scripts/auckland/roof-connected-check.py "$work/fits.jsonl" "$SURVEY/dsm" "$SURVEY/dem" "$work/checked.jsonl" "$work/control.gz" "$work/final.gz"
node scripts/auckland/roof-connected-pack.mjs "$work/checked.jsonl" "$work/control.gz" "$work/data.js" "$work/selection.json" --maxima
cmp "$work/data.js" src/auckland/architecture-cell-data.js
node test/architecture-primary.mjs --maxima --mesh
node test/architecture-primary.mjs --connected --mesh
set -- "$LAS/BA32_4247.laz" "$LAS/BA32_4248.laz" "$LAS/BA32_4249.laz" "$LAS/BB31_4945.laz" "$LAS/BB33_0903.laz"
python3 -B scripts/auckland/roof-connected-returns.py "$work/plans.gz" "$work/selection.json" "$work/laser.gz" "$@" --maxima
node scripts/auckland/roof-connected-report.mjs "$work/checked.jsonl" "$work/final.gz" "$work/laser.gz" "$work/blind.json" --maxima
python3 -B test/architecture-connected.py "$work"
python3 -B test/architecture-cell-sampling.py "$work/plans.gz" "$SURVEY/dsm" "$work/areas.json" "$@" \
  "$LAS/BA31_3525.laz" "$LAS/BA32_3007.laz" "$LAS/BA32_4301.laz" "$LAS/BB31_3442.laz" "$LAS/BB31_4946.laz" "$LAS/BB31_4947.laz"
```

## Sources

The [2024 Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) laser surveys were provided by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand. Captured by Woolpert, published by LINZ and OpenTopography. Copyright in the underlying elevation data belongs to RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ and [2024–25 urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council. These sources are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Building classes and context © OpenStreetMap contributors. Derived registrations are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [viewer credits](../../public/credits.txt).

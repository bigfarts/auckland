# Red Beach roof sections

These profiles use the same [translated outlines and laser tiles](alignment-returns.md) as the [driveway checks](laser-approaches.md). The [angled photo registration](oblique-fronts.md) adds measured elevations on five buildings. See [Couldrey Crescent](couldrey-elevations.md) and [two neighbouring houses](couldrey-neighbours.md) for their calibration and limitations. Each roof is a set of surveyed slopes in metres. U follows the selected outer edge in the normalised outline, W goes inward, and heights are relative to the archived building datum. First take the lower of the competing planes within each rectangular section. Where multiple sections overlap, keep their upper envelope. Side junctions close the steps between storeys.

| OSM way | Basis edge | Datum | Shape supported by 2024 elevations and 2024–25 imagery |
|---|---|---|---|
| [886342452](https://www.openstreetmap.org/way/886342452) | 0 | 13.2 m | Lower wings either side of an upper span from U 4.12 to 15.99 m. The upper eaves are about 5.2 m above datum and the main ridge reaches 7.4 m. Two offset cross gables interrupt the main slopes. |
| [1106729308](https://www.openstreetmap.org/way/1106729308) | 3 | 13.7 m | A low garage plane rises about 7 cm per metre inward. Its upper neighbour rises from roughly 5.4 m to a 6.9 m ridge with a return hip. |
| [1106771052](https://www.openstreetmap.org/way/1106771052) | 1 | 14.1 m | A shallow single plane falls 8.7 cm per metre along U, with a separate lower side cover at about 2.68 m. |
| [886342453](https://www.openstreetmap.org/way/886342453) | 2 | 12.4 m | Central intersecting gables, a hip over the garage, a small hip at the entrance and a separate low rear return. |
| [1106772409](https://www.openstreetmap.org/way/1106772409) | 4 | 12.2 m | Two adjacent upper sheets with the same fall. The garage and rear projection sit under independent lower slopes. |
| [886342454](https://www.openstreetmap.org/way/886342454) | 2 | 12.1 m | A main hip with an offset high return above the entrance. The low left wing, entry roof and right garage have separate eaves. |
| [1106772411](https://www.openstreetmap.org/way/1106772411) | 8 | 13.0 m | A street gable intersects the hipped upper volume over a lower garage. The rear patio canopy sits outside the occupied outline. |

Initial plane groups came from repeated three-point fits to classified building returns, checked against the aerial ridges. Robust least squares then refined the slopes. Group boundaries were chosen from changes in measured elevation and orientation. A spatial holdout of about one in five 70 cm squares of first returns checks the final fit. Using the same acquisition to select the sections makes this a consistency test. Vertical wall hits, eave overhang and sharp changes between levels can still produce large individual residuals, particularly at the first house. Retaining the mapped ground rings also means that two short rear returns over partly open ground at Onekura and Kuparu are approximate.

Data © Regional Software Holdings Ltd, Auckland Council and Toitū Te Whenua Land Information New Zealand under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) via OpenTopography. [Auckland 7.5 cm aerial photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via LINZ. Outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

## How the renderer uses the evidence

The [control file](roof-sections.json) includes fitted rectangles and plane estimates, normalised wall coordinates, the section indices reaching each edge and directed joints. Joint coordinates run so that the normal `(dw, -du)` points toward the lower cover. The angled survey can update a continuous wall and its garage and entry coordinates. Changes in eave height affect only the wall above that course. The method clips away hidden pitches, splits shared edges before skyline quantisation and carries the same exposed slopes through to the roof heights used to fit openings. A change to the source outline, ground level, roof, type or storey count invalidates the section record.

The regular tiling on three Couldrey roofs and the long ridges on four other roofs suggest tile and sheet respectively. These materials and the visible colours remain interpretations. Doors and windows outside the photographed walls remain estimates. The lower slab and threshold locations use the separate [driveway survey](laser-approaches.md).

## Reproduction

From the project root, provide the original NZTM2000 / NZVD2016 point tiles under `LAS`. Use Python with NumPy, SciPy, laspy, lazrs and Shapely 2. No survey tiles are required in the browser.

```sh
work=$(mktemp -d)
python3 -B scripts/auckland/house-frontages.py --wings scripts/auckland/roof-sections.json \
  "$work" "$LAS/AZ31_4941.laz" "$LAS/AZ31_4942.laz"
node scripts/auckland/register-sections.mjs "$work/frontages.json" "$work/sections.js"
cmp "$work/sections.js" src/auckland/architecture-section-data.js
node test/roof-sections.mjs "$work/frontage-checks.json"
node test/laser-approaches.mjs
node test/couldrey-elevations.mjs
node test/architecture-infill.mjs --alignment
```

Pass an optional project root with the source from commit `33d3d070` after the checks file to replay the earlier geometry. The original three profiles gave these absolute height errors across 808 reserved first returns. The later houses have separate comparisons for [13 and 16](couldrey-elevations.md) and [11 and 18](couldrey-neighbours.md).

| Model | Median | Mean | 95th percentile | Within 15 cm |
|---|---:|---:|---:|---:|
| Prior walking | 13.0 cm | 28.8 cm | 108.3 cm | 455 |
| Sectioned walking | 1.6 cm | 9.2 cm | 10.5 cm | 782 |
| Sectioned direct skyline | 1.6 cm | 9.2 cm | 10.5 cm | 782 |
| Packed skyline | 1.7 cm | 9.3 cm | 10.5 cm | 781 |

The first house has a 95th percentile error of 1.55 m. The aggregate conceals that tail. The revised front wall follows the two photographed views. The roof fit uses the original coordinates. All three houses were selected for this comparison. Results do not estimate accuracy across the suburb.

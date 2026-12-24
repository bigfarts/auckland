# Verifying four building positions in Red Beach and Wainui

The positions below are translations of existing OpenStreetMap outlines. Each change preserves the original ID, vertex order, wall lengths and ground datum. Unless a separate roof fit is available, the viewer rebases its local reference so the measured ridge stays at its original world coordinates.

| OSM way | East / south (m) | 1 m surface fit, before → after | Projected eave contrast, before → after |
|---|---|---|---|
| [886342452](https://www.openstreetmap.org/way/886342452) | +1.8 / +0.7 | .858 → .980 | .142 → .537 |
| [1106729308](https://www.openstreetmap.org/way/1106729308) | −0.2 / +1.0 | .919 → .974 | .289 → .496 |
| [1106771052](https://www.openstreetmap.org/way/1106771052) | −0.1 / +1.1 | .928 → .967 | .121 → .739 |
| [1424563938](https://www.openstreetmap.org/way/1424563938) | −0.9 / +0.6 | .949 → .997 | .274 → .576 |

A 1 m surface scan proposed misplaced roofs. The final fit uses classified laser returns directly. First roof hits above the local terrain favour the interior. Low ground hits favour the exterior. A shared eave margin is a nuisance parameter and never enlarges the outline. Scoring on a 10 cm grid gives the exact stored translation. Holding out each of five interleaved groups of 2.3 m ground squares kept the alternative estimates within 23 cm, 10 cm, 20 cm and 10 cm of the chosen positions respectively. The table’s surface scores use area-weighted roof occupancy. They share the 2024 laser acquisition with the raw returns.

At Ora Nui Street in Wainui, assuming that the walls and gutters coincide left the optimum on the 1 m raster 50 cm away from the raw point fit. Fitting the gutter instead, with the same margin on all sides, gave a 30 cm overhang. In five checks using margins of 20, 25, 30, 35 and 40 cm the raster agreed with the raw translation within 20 cm, including positive gains on every held-out set. The table still reports the scores without the margin.

For the photo check, the target and proposed plan were masked while fitting the apparent displacement of nearby roofs per metre of height. Each target edge was then projected using heights from its own nearby laser returns. Directional contrast was measured along the projected edges and compared with the unchanged plan using the same projection. Five of seven, seven of eight, nine of nine and eleven of fourteen sufficiently sampled edges had strong contrast at the new locations. These numbers measure roof alignment. Overhang, partial coverage and the single dominant laser pass limit claims about the underlying wall planes. A 10 cm storage increment does not establish 10 cm survey accuracy.

## Rebuilding the Wainui hips

The [registered pitches](alignment-ridges.json) for Ora Nui Street use the normal ridge format and their own earlier profile, translated outline stamp and edge number. The archival wall height and upper height quantile remain unchanged. The fitted main ridge reaches 5.1 m above the 29.7 m building datum. A lower gable faces the street between two hips. At the rear, returns on three sides meet a shorter connecting ridge.

The outline and 7.5 cm photograph identify the returns. Directional clusters of building points indicate a common pitch close to 27°. Use the axis of edge 17 for local distances along the garage and measure the second coordinate inward. Exclude the outer 15 cm of the footprint. For each first building hit use group `(floor(1.4 U) + 2 floor(1.4 W)) mod 5`. Set aside groups 2 and 4 for the final fit check. A robust least-squares fit of common slopes on the other 337 points gave about 0.517 m per metre. The stored pitch is 0.50 so that shared planes coincide on the decimetre grid. The eight ridge records use one axis of −119.75°, turning through 90° for negative pitches. A ridge start or end beyond the ring means there is no hip on that end. Each wing uses its lowest plane. The roof uses the highest of those wings, clipped to the translated outline.

The test checks that every triangle corner and centre in the generated roof is on the combined surface and that the projected area is 232.30 m². Downward rays at 231 reserved first returns measure the actual walking mesh. Mean absolute error changed from 29.49 to 5.85 cm at the closest level. The other two walking levels and distant skyline were within 0.1 cm of this result. Both versions used the same translated outline. These are consistency checks on the same acquisition used to infer the arrangement of wings. No separate flight validated the roof or walls.

## Reproduction

[alignment-returns.json](alignment-returns.json) rows hold the sheet name, signed viewer ID, original structure stamp and east/south translation in decimetres. Use a local cache containing the three point files and both DEM sheets below. The offline Python check needs NumPy, OpenCV, Shapely, rasterio, laspy and lazrs. Use the original unadjusted checkout as BASE for registration. The merged table preserves existing entries.

```sh
mkdir -p WORK
python3 scripts/auckland/alignment-returns.py CACHE --checks WORK/checks.json
node scripts/auckland/refit-shifts.mjs --baseline=BASE --moves=scripts/auckland/alignment-returns.json --ridges=scripts/auckland/alignment-ridges.json --work=WORK
cmp WORK/merged/architecture-alignment-data.js src/auckland/architecture-alignment-data.js
node test/architecture-infill.mjs --alignment
node test/alignment-ridges.mjs WORK/checks.json
```

The 2024 [Auckland Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) files [AZ31 4941](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_AZ31_2024_1000_4941.laz), [AZ31 4942](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_AZ31_2024_1000_4942.laz) and [AZ31 5033](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_AZ31_2024_1000_5033.laz) are from OpenTopography. Copyright in the underlying dataset from which this work has been derived is owned by Regional Software Holdings Ltd (RSHL). The Ministry for the Environment, RSHL and Toitū Te Whenua Land Information New Zealand provided the dataset under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use [2024 DEM](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dem_1m/2193/collection.json) and DSM sheets AZ31_10000_0505 and AZ31_10000_0504. The [2024–25 urban photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) are from Auckland Council via LINZ, CC BY 4.0. Outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. No photographs or point files are bundled with the viewer.

# Michael Joseph Savage Memorial, Takaparawhau / Bastion Point

The 1940s memorial and garden occupy one connected hillside. The [Ministry for Culture and Heritage](https://nzhistory.govt.nz/memorial/savage-memorial) identifies architects Tibor Donner and Anthony Bartlett and describes the concrete, Ōamaru stone and Dunedin quartz construction. The [Te Ara photograph](https://teara.govt.nz/mi/photograph/32556/savage-memorial-auckland) and [Wikimedia Commons views](https://commons.wikimedia.org/wiki/Category:Michael_Joseph_Savage_Memorial) informed the appearance of the shaft, trellis, benches and planting. In particular see the [harbour face](https://commons.wikimedia.org/wiki/File:Micheal_Joseph_Savage_Memorial_in_2011_01.jpg), [court](https://commons.wikimedia.org/wiki/File:Micheal_Joseph_Savage_Memorial_in_2011_06.jpg) and [garden](https://commons.wikimedia.org/wiki/File:Micheal_Joseph_Savage_Memorial_in_2011_03.jpg). No photographs ship in the model. Plain metal panels stand in for portrait and figurative work.

## Measurements and attribution

* Plan measurements derive from the Auckland Council [2024–25 urban orthophotography via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), [75 mm BA32_1000_3615](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3615.tiff), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* Elevations derive from the [2024 Auckland Part 1 survey via OpenTopography](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.042025.2193.1), [DOI 10.5069/G9HH6H8T](https://doi.org/10.5069/G9HH6H8T), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Copyright in the underlying dataset from which this work has been derived is owned by Regional Software Holdings Ltd (RSHL). The Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua Land Information New Zealand provided the dataset. Use the [point returns](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3615.laz) together with the BA32_10000_0402 DEM and DSM.
* The surrounding mapped paths, water outline, barriers and garden rings come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Building 4034989 is the local LINZ record. Its original hipped roof and cross-shaped collision mask covered the access stairs.

To repeat the fit, use NZTM2000 eastings and northings in metres. Subtract 1,762,812.045 from easting and subtract northing from 5,920,694.75. Rotate the resulting east and south displacement by −0.175 radians. Positive local v points towards the pool. Trace the long pool lips and the two stair aprons in the orthophoto. Check the results against cross-sections of the returns, keeping the upper and lower landings separate from the masonry and foliage. The 1 m terrain model alone merges the retaining walls into slopes.

| Control | Local plan in metres | NZVD2016 in metres |
| --- | --- | --- |
| Upper seaward court | v from −10.51 to −4.36 | 34.46 |
| Lantern axis | u near 0 and v near 2.63 | 51.848 highest return |
| Front terrace | v from 5.83 to 8.49 | 30.93 |
| Pool court | v from 10.49 to 43.05 | 30.33 |
| Water | u ±3.80 and v from 14.75 to 38.51 | 30.215 estimated |
| Upper southern path | v near 54 | 32.86 |

The placement is an architectural approximation. The model regularises paired staircases and curved beds. Risers, masonry joints, tier widths, seats and trellis divisions are inferred between survey controls. Garden varieties and flowering colours are estimates. The water uses the same animated reflection probe as other urban basins. It cannot reproduce every nearby reflection from every viewpoint.

Run `node test/savage-memorial.mjs` to check both approach routes, the generic roof replacement, terrain clearance at all detail levels and the packed panorama. For a visual check use local x 6804.948 and z −1054.613 with survey yaw −0.175 and pitch 0.158 radians.

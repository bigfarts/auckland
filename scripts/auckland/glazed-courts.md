# Glazed corners at 73 Church Street, Onehunga

The four measured [main roof pitches](roof-halls.md) describe LINZ building 3957460 well away from the eaves. The original ring mixes wall and canopy edges. Treating the entire building as a workshop generated loading doors at a medical centre and sealed a public walkway.

## Observation and placement

[The Doctors](https://www.thedoctors.co.nz/medical-centres/auckland/the-doctors-onehunga) and [Healthpoint](https://www.healthpoint.co.nz/73-church-street-onehunga-auckland/) identify the complex and address. The archive records the site title and five tenants. Corner angles, tenant order and adjacent streets agree with these views.

* [Healthpoint, centre pharmacy](https://www.healthpoint.co.nz/pharmacy/pharmacy/unichem-onehunga-centre-pharmacy/) shows the paired glazed doors on a chamfer, dark sidelights, contrasting transom, splayed overhead glazing, horizontal intermediate bars and white channel.
* [Street view published on 13 February 2024](https://sura1010.tistory.com/entry/뉴질랜드-병원-약국-찾기-한국병원-차이점-한국인GP) resolves four divided privacy lights, the recess and hanging sign beside the laboratory entrance. The verge separates the upper end from the roadside path.
* [BusinessMe, clinic](https://businessme.co.nz/places/the-doctors-onehunga-2/) shows the acute canopy ridge over the internal return, paired entry, adjoining doors, four large frosted panels and the slope of the common canopy. Parked cars obscure the lower edges.
* [Onehunga Dental Centre](https://www.odc.co.nz/) shows [three aluminium-framed panes](https://www.odc.co.nz/images/slide-1.3.jpg), a privacy band above a dark lower stripe and paved frontage.

Only exterior observations were used. The application does not include these images, their artwork, lettering or portraits. Signs use plain type and existing names. Photo dates, opening hours, interior layout and current occupancy cannot be inferred from the model.

## Trace and uncertainty

The [paired contours](../../src/auckland/architecture-glazed-plan.js) use local sheet decimetres. Add 2,400 m and 7,200 m for the world X and Z axes, then use E = 1,756,000 + X and N = 5,919,600 − Z. Source elevations use NZVD2016 metres.

Trace the outer white gutter and the inner edge of the darker strip against the main roof. Use the [7.5 cm urban orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at native resolution. Five TIFF blocks cover the front and court. Coordinates are zero-based column and row of 512 px blocks.

| BA32 1,000 sheet | Blocks |
| --- | --- |
| 4706 | (12, 18) |
| 4707 | (0, 18) |
| 4806 | (11, 0), (12, 0) |
| 4807 | (0, 0) |

A third chamfer at the Selwyn Street end is visible in the raster. The outer edge turns outside the recorded wall on this side. Check 1 m surface grid BA32_10000_0501 in strips normal to each traced line. The court lip is near 13 m, rising to about 13.6 m at Lower Municipal Place. The parapet reaches about 14.9 m. A distinct high return near X 2864.5, Z 7450.5 and the clinic photograph support the raised central ridge. Keep the four measured planes inside the wall ring and join the rings with sloping sections. The court, paving and walking limit share those corners. The ring, sheet, height, class, levels, roof and title must still match. New plant and additional levels disable the reconstruction.

Window and sign proportions are estimates from oblique views, scaled to each traced face. Canopy bars and concealed sills include inferred repeats. Plain recessed panels extend the rhythm on partly hidden returns. The west wall, rear and finishes remain uncertain. The atlas only marks visible portions of the five photographed faces. The 2024 laser surface cannot establish the precise position of glass beneath an overhang.

## Checks

Run from the project root.

```sh
node test/architecture-glazed-court.mjs
node test/architecture-bay-roof.mjs
node test/shop-aprons.mjs
node scripts/auckland/survey-photos.mjs --check
node test/survey-evidence.mjs
```

The [test](../../test/architecture-glazed-court.mjs) checks five doorway positions and 84 walking, wall and paving samples on seven covered spans. It probes the 18 canopy cells among this plan's 278 earlier reporting cells. The walking meshes at levels 0 and 1 reduce mean absolute vertical error on the canopy cells from 51.56 to 16.97 cm. Level 2 and skyline errors are 31.49 and 31.40 cm. Compact distant geometry omits the projecting sign boxes. Across the 278 positions the nearest mesh changed from 8.82 to 6.56 cm and the skyline from 8.92 to 7.71 cm. These are regression measurements using the survey consulted for this trace. They are not an independent estimate of survey accuracy.

For the full comparison, replay the [earlier reporting grid](roof-halls.md) on the pre-court version and the revised viewer and compare the active meshes of 3957460. Retain the original baseline for regenerating those roof candidates. Its exclusion of registered shopfronts will now protect this court.

NZ Building Outlines © LINZ and Auckland Council 2024–25 urban photography via Toitū Te Whenua Land Information New Zealand. Auckland 2024 LiDAR by Woolpert, RSHL and Auckland Council, via LINZ. [Survey credits and licensing](roof-halls.md#credits) apply. Names and associated context © OpenStreetMap contributors. The derived data is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

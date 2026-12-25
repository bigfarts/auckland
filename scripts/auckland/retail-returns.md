# Shop entrances and service sides

A small paved court can survive changes to the shops facing it. The viewer keeps eight measured pours at three buildings whose current named entrances are on different walls. It also fills confirmed gaps by two sets of shops and a pair of courts off Walmsley Road beneath the existing street and walkway layers. These are estimates from aerials and elevation, with no new parking, road or access rules.

## Evidence

The [Auckland 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) are © Auckland Council, supplied by Aerial Surveys via LINZ. The paired [2024 surface and terrain heights](street-surveys.md) are © Regional Software Holdings Limited and the building outlines © LINZ, CC BY 4.0. Places, ways and additional outlines © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt). No image crops are included.

* In Long Bay, the east awning on building −775440810 lines up with the street and the row of shop points. The [Long Bay Fisheries address](https://www.longbayfisheries.co.nz/) is 88 Te Oneroa Way. The 7.5 cm images [BA31_1000_1149](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_1149.json) and [BA31_1000_1150](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_1150.json) show paving at the return between two shop rows. The pale surface joins the adjacent crossing, stopping before the planting.
* On Karangahape Road, the 7.5 cm [BA32_1000_3702 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3702.json) shows a continuous verandah on the road frontage of LINZ outlines 3922378 and 3922379. The [local business directory](https://www.karangahaperoad.com/eat-and-drink) lists Saloon on Karangahape Road. [A 2025 venue report](https://gayexpress.co.nz/2025/11/pics-ghouls-just-wanna-have-fun-family/) places Secret Garden behind Saloon. [An earlier account](https://gayexpress.co.nz/2020/05/new-zealand-lgbt-bars-clubs-reopening-tonight/) describes an open-air venue. The aerial shows an inner courtyard and a narrow service way against the west wall. There is no evidence of a second signed public shopfront on that way. The original location and name stay in the place data. Only the exterior display is suppressed when the plan, host and inner venue all match.
* West of the service way the aerial shows a continuous pale parking surface with boundary paint and an accessible bay. A hedge separates it from the narrow drive. South of the bar, a darker sealed area continues to the roof return. The extension stops before the high returns between the next buildings, where there is insufficient evidence of the ground underneath.
* On Walmsley Road the 15 cm overview blocks 32, 33, 39 and 40 of the [BB32_1000_0209 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0209.json) show light service paving around the small outbuilding 4161614 and up to shop 4161770. It narrows at the planted corner and joins footway 1513922694. The other court, between the narrow planted island and shops 4161766 and 4161768, is darker with a pale rectangular inset. The edges follow the island and its splay to the footway. Behind the west shop the drive turns along the back wall. The east parking aisle curves around both shops and continues alongside their eastern walls. The unsealed storage yard, outer hedge and planting directly behind the shed are outside the fit. The two surfaces are brightness classes. The image cannot establish the exact mix or condition of the pavement.

## Ground checks

The outlines use sheet-local x and z in metres, with [plan and base checks](../../src/auckland/streetscape-shop-returns.js) against the buildings on either side. The table samples 1 m cell centres in the full fitted shapes, including overlap with existing paving. Heights are surface minus bare terrain. Vehicles, roof lips and shade structures can account for higher returns at the edges. The survey does not establish any right of public access.

| Location | Area | Cells under 42 cm | Median height |
| --- | ---: | ---: | ---: |
| Te Oneroa Way return | 54.2 m² | 41 / 52 | 2 cm |
| West parking court | 291.0 m² | 240 / 287 | 0 cm |
| Southern service way | 40.0 m² | 34 / 37 | 0 cm |
| Walmsley west court, including the shed | 609.0 m² | 547 / 610 | <1 cm |
| Walmsley east court | 337.9 m² | 292 / 339 | <1 cm |
| Lighter inset within the east court | 130.1 m² | 105 / 131 | <1 cm |
| Behind the west shop | 767.0 m² | 667 / 770 | <1 cm |
| East parking aisle | 585.5 m² | 367 / 589 | 2 cm |

The [photo check](../../test/retail-returns.py) samples the 60 cm viewer image, another scale of the same flight. The [neutral surface classifier](loading_surfaces.py) accepts 1,651 of 1,691 west court pixels, 910 of 939 east court pixels and 358 of 360 inset pixels. Their median brightness values are 145, 128 and 155. The west return has 2,085 of 2,132 neutral pixels. In the east aisle, vehicles along the perimeter obscure the surface. At the 1,020 pixel centres over low laser returns, 1,003 are neutral and none classify as planting. The shared boundary overlaps bring the combined ground area to about 2,295 m² including the shed.

Use the same optional terrain and surface directory as [the loading yard fit](loading-yards.md) to repeat the laser checks. The [loading yard test](../../test/loading-yards.mjs) checks both paint layers at each distance, clearance of the two lawns and island, and 7,770 walking probes covering 17 segments in both directions.

## Clear approach

An estimated lamp from road 616747871 stood in the east drive at viewer coordinates (4224.02, 10731.79). The 15 cm aerial shows a clear approach alongside the tall sign on the planted corner. Both the pole and its shadow are absent. Require the registered forecourt, adjoining walls and original road to match before excluding an inferred support. Mapped masts and power lines remain independent. Rebuild the light table with `node scripts/auckland/night-lamps.mjs --cells=3_8` after editing these records. The [night test](../../test/night-lamps.mjs) verifies that the old head is gone and the adjoining lights remain.

The [court test](../../test/customer-courts.mjs) verifies the position and normal of every original wall, all 1,241 poured areas, and the original 15,780 doorway samples. At the three reviewed properties it separately checks the active named entrances against the public street and 468 points on the approaches to those 13 doors. Door centres remain estimates beneath awnings. The shop test also verifies that moving or renaming a place or altering the plan releases the interior association.

```sh
node test/customer-courts.mjs
node test/shop-streets.mjs
node test/loading-yards.mjs
node test/night-lamps.mjs
python3 test/retail-returns.py "$SURVEY"
```

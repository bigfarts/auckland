# Shop entrances and service sides

A small paved court can survive changes to the shops facing it. The viewer keeps eight measured pours at three buildings whose current named entrances are on different walls. It also fills three confirmed gaps beneath the existing street and walkway layers. These are estimates from aerials and elevation, with no new parking, road or access rules.

## Evidence

The [Auckland 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) are © Auckland Council, supplied by Aerial Surveys via LINZ. The paired [2024 surface and terrain heights](street-surveys.md) are © Regional Software Holdings Limited and the building outlines © LINZ, CC BY 4.0. Places, ways and additional outlines © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt). No image crops are included.

* In Long Bay, the east awning on building −775440810 lines up with the street and the row of shop points. The [Long Bay Fisheries address](https://www.longbayfisheries.co.nz/) is 88 Te Oneroa Way. The 7.5 cm images [BA31_1000_1149](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_1149.json) and [BA31_1000_1150](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_1150.json) show paving at the return between two shop rows. The pale surface joins the adjacent crossing, stopping before the planting.
* On Karangahape Road, the 7.5 cm [BA32_1000_3702 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3702.json) shows a continuous verandah on the road frontage of LINZ outlines 3922378 and 3922379. The [local business directory](https://www.karangahaperoad.com/eat-and-drink) lists Saloon on Karangahape Road. [A 2025 venue report](https://gayexpress.co.nz/2025/11/pics-ghouls-just-wanna-have-fun-family/) places Secret Garden behind Saloon. [An earlier account](https://gayexpress.co.nz/2020/05/new-zealand-lgbt-bars-clubs-reopening-tonight/) describes an open-air venue. The aerial shows an inner courtyard and a narrow service way against the west wall. There is no evidence of a second signed public shopfront on that way. The original location and name stay in the place data. Only the exterior display is suppressed when the plan, host and inner venue all match.
* West of the service way the aerial shows a continuous pale parking surface with boundary paint and an accessible bay. A hedge separates it from the narrow drive. South of the bar, a darker sealed area continues to the roof return. The extension stops before the high returns between the next buildings, where there is insufficient evidence of the ground underneath.

## Ground checks

The outlines use sheet-local x and z in metres, with [plan and base checks](../../src/auckland/streetscape-shop-returns.js) against the buildings on either side. The table samples 1 m cell centres in the full fitted shapes, including overlap with existing paving. Heights are surface minus bare terrain. Vehicles, roof lips and shade structures can account for higher returns at the edges. The survey does not establish any right of public access.

| Location | Area | Cells under 42 cm | Median height |
| --- | ---: | ---: | ---: |
| Te Oneroa Way return | 54.2 m² | 41 / 52 | 2 cm |
| West parking court | 291.0 m² | 240 / 287 | 0 cm |
| Southern service way | 40.0 m² | 34 / 37 | 0 cm |

The [court test](../../test/customer-courts.mjs) verifies the position and normal of every original wall, all 1,241 poured areas, and the original 15,780 doorway samples. At the three reviewed properties it separately checks the active named entrances against the public street and 468 points on the approaches to those 13 doors. Door centres remain estimates beneath awnings. The shop test also verifies that moving or renaming a place or altering the plan releases the interior association.

```sh
node test/customer-courts.mjs
node test/shop-streets.mjs
node test/loading-yards.mjs
```

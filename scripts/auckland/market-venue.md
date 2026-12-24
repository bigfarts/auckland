# Market Square restaurant

[Headquarters](https://hqviaduct.co.nz/contact/) gives its address as 103 Customs Street West. The older photographs showing O’Hagan’s, a timber gateway, a bicycle above the door and peaked canvas shelters predate the change of operator. [Heart of the City archived O’Hagan’s](https://heartofthecity.co.nz/dining/ohagans-irish-pub) in December 2022 and [identifies HQ as its replacement](https://heartofthecity.co.nz/explore/waterside-dining). Its [current listing](https://heartofthecity.co.nz/dining/dinner-auckland/headquarters) gives the same Market Square address. The former temporary Headquarters venue [stood at 115 Customs Street West](https://www.bayleys.co.nz/news/commercial/headquarters-premises-in-viaduct-go-up-for-sale-in-unique-offering).

The 2017 LINZ outline 4034183 is the single-storey building behind the [retractable canopy](pavilion-survey.md). Its Customs Street frontage carries the street number 103 and Headquarters in the local archive. The 18.73 m terrace edge runs between viewer coordinates (1130.7, −1464.8) and (1113.1, −1471.2). The [Viaduct Harbour directory](https://www.viaduct.co.nz/eat-and-drink/headquarters) and its [terrace photograph](https://cdn.prod.website-files.com/638f1d4699226a92629ed23e/645c84c2cc019a80c1d6a9d3_6.2%20%281%29-p-500.jpg) show a dark parapet above a glazed clerestory, pale fascia, dark open room, timber trim and large metal letters on a horizontal support. The two letters use simple solid shapes drawn for this model. No logo files or photography are included.

The terrace spans, positions of the folding leaves, rear and side returns, and the support and dimensions of the letters are estimates. Interior depth, fittings and lights suggest the observed open restaurant. They do not reproduce a surveyed interior. The building footprint still controls walking and the covered approach remains open. See also the [paving and parcel review](market-paving.md).

## Terrace

The [current outdoor photograph](https://cdn.prod.website-files.com/638f1d4699226a92629ed23e/645c842391174e40493e0c54_4.1%20%281%29-p-500.jpg) shows pale masonry piers with timber caps, loosely hung rope, slatted green chairs and a light umbrella. The model places nine wooden tables under the measured cover, with a central aisle and a second opening on the east. These positions, individual furnishings and the sag of each rope are estimates. The supports and seats follow the rendered terrain independently. The collision boxes cover the piers, ropes, occupied table footprints and pots.

Use the window in [Market Square paving](market-paving.md) with the **canopy** bearing of 19.35°. Restrict the image to −12.5 < u < 11 and 2 < v < 10.5. Group green pixels where green exceeds red and exceeds blue by more than 10 units, joining samples within two pixels of the same patch. Four isolated crowns have median (u, v) in metres near (−9.38, 6.50), (−3.81, 5.92), (−0.49, 5.45) and (9.15, 9.94). Trees overhanging the western edge stay separate. The pot centres, offset up to 0.43 m to allow for leaning foliage, and the approximate heights use the observed spread and nearby 1 m surface returns. The young palm form represents the crown shape. The imagery cannot resolve species or exact stem positions under the leaves.

## Roof

Use Auckland Council’s [2024 surface survey](street-surveys.md) on BA32_10000_0401 with the 7.5 cm [2024–25 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) on BA32_1000_3503. The aerial shows a raised central strip, a small group of roof fittings on the east wing and substantial tree cover over the western edge. In this frame u increases along the terrace wall towards the west and d measures depth into the building, both in metres. A curved central roof rises 1.01 m from the 8.21 m NZVD2016 deck. It follows a parabolic cross-section centred at u = 9.25 with half span 3.16 m. The simplified outer deck omits small changes in slope. The last 0.65 m at the rear lies below the curve. The precise end treatment and equipment shapes are inferred.

The comparison covers 185 grid cells at 0.05 ≤ u < 16.35 and 0.15 ≤ d < 11.47, including equipment and excluding the tree-covered western edge. Median absolute height difference drops from 1.35 m for the earlier 11.90 m hip to 3.3 cm for the coarsest eight-chord profile. The maximum remaining discrepancy is 1.32 m. Refitting to four fifths of the cells puts the centre at 9.25 m, half span at 3.20 m and crown at 9.22 m. Across the other 38 cells the median error for that refit is 2.5 cm. The manually interpreted profile used the full image and survey. The subset check measures internal consistency only.

The original host record and independent skyline range are retained as guards. Reproducing the old range with `architecture-registration.mjs` and roof selector `{"0_-2":[4034183]}` gives start vertex 32768, count 131 and geometry hash 1517057069. An edited record or a claimed span bypasses the matching correction. Tests cover the registered skyline, all three walking distances, absence of shop stock, the letters and the passage. Source terms are in [credits](../../public/credits.txt).

```sh
python3 scripts/auckland/market_venue.py "$SURVEY"
node test/market-venue.mjs
node test/market-terrace.mjs
node test/market-paving.mjs
node test/public-pavilions.mjs
```

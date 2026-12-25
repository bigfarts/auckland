# Industrial yard surfaces

The survey adds 2,024 wall-aligned pieces of hardstanding beside 1,404 industrial buildings on 149 Auckland sheets. At the 1 m sampling resolution they cover 877,826 previously uncovered cells, counted once each. These are estimates of the exposed ground between existing features. A seal does not imply parking permission, vehicle access or a public right of way.

## Sources and method

* The source [Auckland 2024–25 aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) are © Auckland Council. The fit uses the viewer’s 60 cm pages and [2024 paired terrain and surface models](street-surveys.md) © Regional Software Holdings Limited, via LINZ. Building outlines © Toitū Te Whenua LINZ. These sources are CC BY 4.0. Roads and land use © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt). No image or elevation tiles are added.
* The [work list](loading-pages.json) freezes 219 sheets with industrial land, several candidate buildings and available paired survey blocks. It omits the separate silo yards and central waterfront. Each entry lists additional tank and reservoir exclusions in sheet-local metres as `[x,z,radius]`, including a 24 m margin. Some sheets have no accepted areas. Missing heights cannot verify a seal.
* [Extract](loading-survey.mjs) active outlines, road layers, berms, shopfronts, loading bays and mapped parking with their original outer boundaries. Keep the full area including planted holes out of the fit. Reserve other land uses, neighbouring roofs, footpaths, parkland, dunes, grass and gravel drives, and the public street and its margins.
* [Fit](loading_surfaces.py) from positive industrial plan IDs only. Require a footprint of at least 222 m², a wall height of at least 3 m and recent elevated returns over at least 70% of the sampled plan. Check industrial zoning and survey validity. Find connected ground beside the wall with support from a drive, service aisle or existing loading pad. Look for neutral, nearly level ground under 42 cm above terrain. Bridge only short interruptions such as vehicle shadows, staying clear of established planting and overhead obstructions. Fit straight bands in the building’s coordinate system so a parked car cannot cut a jagged island into a yard.
* Each band must add at least 135 previously uncovered 1 m cell centres. At least 91% must connect to supported ground, at least 71.5% must pass the neutral ground check and no more than 0.8% may show green. Reject warm earth, rough or steep surfaces, substantial tall returns and ambiguous tones. Compare the brightness distribution with the median of local road samples. The 1,410 darker bands use the asphalt material and the 614 pale ones use the lighter concrete material. This distinction is inferred. Pale gravel, aggregate and concrete can look alike, while parked vehicles, awnings and shadows can hide the actual limits of the surface.
* Each 25-byte record holds a LINZ ID, a stamp of the source plan and base, a material and four corners in local decimetres. Workers decode only requested sheets. A changed, absent or duplicated industrial anchor suppresses its pieces. Both the terrain and the distant road texture draw them beneath existing surveys. No new structures, roads, bays, vehicle routes, obstacles, terrain levels or entrances are generated.

## Checks

737,719 of the added metre samples pass the combined low, neutral and smooth test, and 360 show green. The fit uses one pixel nearest each metre centre. A separate colour check of the other 1,560,512 pixels in those cells found 1,472,639 neutral and 748 green. These are spatial checks from the same flights, with different resolution and dates from the height measurements. They cannot verify present-day occupation or detailed material composition.

A visual review used existing higher resolution windows from the [same aerial collection](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json). The coordinates below identify the centre of a fitted piece in viewer metres. Some image windows only cover part of the yard. Two construction and storage areas with recent OSM outlines showed the risk of interpreting exposed gravel as concrete. Restricting anchors to positive IDs and screening the roughness and warmth of the ground excludes both.

| LINZ plan | Viewer x, z | Aerial sheet | Check |
| --- | --- | --- | --- |
| 4113964 | 12888.1, 9943.5 | BB32_1000_0127 | 15 cm. Dark parking strip clear of the planted berm |
| 3932466 | 2742.8, 7799.2 | BA32_1000_4806 | 15 cm. Pale area facing Gloucester Park Road |
| 3854361 | −1035.6, −8862.5 | BA31_1000_2548 | 7.5 cm. Dark aisle with stalls on the opposite side |
| 4178123 | 14761.1, 21216.3 | BB32_1000_1731 | 15 cm. Dark bays between building and verge |
| 3743111 | −7153.0, 2538.9 | BA31_1000_4136 | 7.5 cm. Delivery lane with trailers |
| 3903150 | −2077.7, −56242.9 | AZ31_1000_0946 | 7.5 cm. Dark surfaced access behind roadside trees |

## Replay

Use the survey checkout (`8016ec77` with these additions), its unpacked street surveys and an empty scratch folder. The extraction uses the live worker layout, so later plan edits can change the result. The recorded versions were Node 26, NumPy 2.4.6, OpenCV 5.1 and Rasterio 1.4.4. Set `SURVEY` and `CACHE` to separate local directories. No network requests or build steps are required to serve the viewer.

```sh
python3 scripts/auckland/loading_surfaces.py "$SURVEY" "$CACHE" --check
node test/loading-yards.mjs
node test/parking-cutouts.mjs
node test/forecourts.mjs
```

The cache includes the extracted sheet masks and a JSONL audit of accepted areas, classifications and sample counts. Omit `--check` to regenerate `src/auckland/streetscape-loading-data.js` after reviewing changes. Use `--reuse` only when the source checkout and sheet data are unchanged.

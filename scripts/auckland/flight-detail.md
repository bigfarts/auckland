# Local roof and ground detail from the urban aerial survey

[Grey Lynn](https://bigfarts.github.io/auckland/?q=2&here=-226.285,675.107,-0.6516,-0.8492,85.386,51) and [Onehunga](https://bigfarts.github.io/auckland/?q=2&here=5092.15,7926.13,-0.6516,-0.845,38.24,51) show the effect from above. Try the same link with `&native=0`. Aerial photographs record a date, a viewing angle and illumination. Matching a red patch does not establish its material, cause or condition today.

## Network use

On HTTP and HTTPS, High and Ultra can request small parts of the [Auckland Council 2024–25 survey via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) from the public NZ Imagery bucket. This happens after opening a location, when the camera has settled below 104 m above terrain and a candidate roof is nearby. The browser sends the sheet identifier and byte ranges, which can reveal the approximate part of the map being viewed to the imagery host. These requests omit credentials and the referring URL.

Opt out with `?native=0`. The Light preset, file viewer and browsers advertising Save Data skip this transfer by default. An explicit `?native=1` enables requests on a supported browser. Disabling the aerial or surface layers also disables this detail. Browser availability checks, missing tiles, CORS failures, unsupported encodings and absent coverage leave the original roof materials and walk surfaces in place.

The loaded window contains four blocks on High or nine on Ultra. Each is at most 512 pixels across. A full window covers up to 76.8 or 115.2 m per side. One High test visit transferred 1.28 MB and another 0.65 MB after moving one block. Twelve Ultra sites transferred 34.0 MB in total including headers in the TIFF files. Actual transfer varies with scene complexity, coverage and reuse. In-memory limits are 24 compressed image blocks, 36 small directories, one installed image and a projection texture sampled at 30 cm. A pending replacement can coexist briefly with that pair. Switching areas disposes of the old textures. A photograph can wait up to three seconds for a pending image, then holds the same material through all its tiles.

## Projection

The [reader](../../src/auckland/flight-raster.js) verifies size, scale and tie point in NZTM2000 before accepting any single-range HTTP 206 response for imagery. It reads the first 8 KiB of the TIFF and merges adjacent payloads along the same row. Only the original 75 mm lossless WebP blocks are decoded. Edge blocks are cropped to their valid extents before joining sheets. A request returning a whole TIFF is cancelled.

The [visibility mask](../../src/auckland/flight-projection.js) rasterises the outlines and courtyards already used by the scene. A shared [local estimate](flight-slope.md) predicts how far an elevated roof leans in the orthophoto. The [individual check](../../src/auckland/flight-fit.js) measures normal colour contrast along each long side, in two interleaved sets. It searches in 15 cm steps and then refines in 7.5 cm steps. The change needs support in both sets, at least four edges and two distinct directions. Tall buildings and large offsets receive less photographic influence. The position, height, shadows and collisions of the building remain unchanged.

The near WGSL material uses the roof height over its own datum and filters the texture according to projected pixel size. It suppresses greenery, deep shade and missing coverage. The photographic correction accounts for the lower-resolution pigment already present. Paint, stains, wide panels and local differences can affect the result without freezing the sun or replacing the slope normals. A warm local stain can soften a metal glint. It is an estimate of the finish. Shadows, rooftop objects, foliage, sun glare, displaced imagery and changes between surveys can still affect the appearance.

## Detail at ground level

[This Maraetai lawn](https://bigfarts.github.io/auckland/?q=2&here=25326.4174,3281.6221,3.1151,-0.499,59.8,48) shares the roof photograph already in memory. The ground shader samples it in map coordinates without the roof offset. The added detail causes no further network requests. Texture fades out near the edge of the loaded area and as the view pulls away.

On mapped mown grass, plain and aggregate driveways and concrete paths, the shader compares each sample with averages at roughly 68 cm and 1.74 m. Local contrast can suggest worn patches, mowing and stains. Colour changes on grass respond to the existing seasonal cycle. The shader keeps the terrain, surface labels, physical texture, highlights and live shadows. It rejects dark shadows and strong colour changes and looks for neutral paving or the yellow-green response of cut grass. This is a conservative estimate. Tree canopy, a parked car or survey misalignment can still mask or distort a patch. The raw photograph does not establish current ground condition.

## Checks

The 3,253 cached blocks used in development are a convenience sample, mostly from prior roof and street inspections. Across 2,769 distinct adjusted roofs outside the initial twelve examples, an additional luminance check rose on 2,735. It compared samples 15 cm apart across each boundary at intervals of about 28 cm. Mean clipped contrast rose from 0.135 to 0.310. This is a consistency check on the same imagery used to choose the method. It does not establish absolute spatial accuracy or façade colours.

The deterministic tests need no network. The last test requires the dev viewer and downloads a small number of real imagery blocks. It then simulates a proxy ignoring byte ranges.

```sh
node test/flight-raster.mjs
node test/flight-slope.mjs
node test/flight-fit.mjs
node test/roof-pigment.mjs
node test/ground-imprint.mjs
node test/webgpu-validation.mjs
node test/flight-live.mjs
```

To reproduce the 17,739 sheet availability mask, save the [public collection catalogue](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) and run the following comparison.

```sh
node scripts/auckland/flight-coverage.mjs collection.json > /tmp/auckland-flight-area.js
cmp /tmp/auckland-flight-area.js src/auckland/flight-area-data.js
```

Auckland 0.075 m Urban Aerial Photos © Auckland Council, produced by Aerial Surveys and supplied via LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [project credits](../../public/credits.txt) for the elevation and building data.

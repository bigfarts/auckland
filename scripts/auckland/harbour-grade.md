# Auckland Harbour Bridge northern approach

The grade follows the NZVD2016 wearing course. The truss centre and southern road profile retain their original positions. Station distances run north from the Westhaven end in the local NZTM frame used by `src/auckland/crossing.js`.

## Survey

* The 2024 LINZ Auckland LiDAR tile BA31_1000_3250 uses NZTM2000 and NZVD2016 (EPSG 2193 and 7839). Use class 17 single returns at stations 1110–1345 m. Select absolute offsets 1.17–5.49 m and 9.52–15.72 m, leaving out the central barrier, lane separators, parapets and shoulders.
* Against the original straight grade both flight lines, 2240 and 2241, gave a median residual of +0.635 m. The central 80% of the combined 49,877 returns lay between +0.579 and +0.694 m. Local class 2 ground at three independent Alma Street centreline controls differed by 0.036–0.039 m. The flight line agreement and ground controls support a change to the northern deck profile.
* The LINZ 1 m digital surface model in BA31_10000_0405 and BA32_10000_0401 covers the full curve and abutment. Sample at pixel centres using the local perpendicular, including the bend. The cached heights encode the surface relative to bilinear 2 m terrain, with 0.16 m subtracted before compression. Restore that offset for positive rises and use the separate decimetre height table above 40 m. The two products draw on the same survey.
* Fit a smooth longitudinal correction and linear bank on alternate 10 m strips. Omit returns outside −1.30 to +1.50 m of the previous deck for the fit to reduce interference from traffic and steelwork. The old model diverged most on the eastern shoulder near the northern landfall. At the three ribbon centres, terrain interpolation at the abutment gave approximately 8.33, 9.44 and 10.45 m west to east.

## Section and joins

The deck fit rises smoothly through the northern half of the crest curve to +0.635 m. The terminal 147 m relax that uplift to +0.370 m. The additional bank reaches 3.7 percentage points on the north bend. The terminal section is 9.435 m on centre with an 8.1% crossfall. The wing seats at the north viaduct follow both bottom flanges. Existing cap widths, support centres and finishes are retained. The precise seat details are a geometric fit because the aerial survey occludes the underside.

`terrain-harbour.js` sets the same elevation and tangent on 183732426, 623894429 and 119983816. Their station heights are 52 mm below the finished road. Use the first 45 m to merge the vertical profile and 80 m to unwind the measured crossfall. Both the collision sampler and renderer consume these corrected stations before other motorway adjustments. The existing motorway archive stays compatible. The WGSL lighting reference in `harbour-functions.wgsl.js` tracks the centreline profile.

## Checks and transport

On 6,306 held-out lane pixels from stations 910–1597 m, median absolute error dropped from 0.642 to 0.131 m. With the vehicle exclusion removed, 7,361 pixels gave 0.688 to 0.159 m. The raw class 17 median absolute residual dropped to 0.029 m. The app tests verify fitted lane levels, actual terrain and road triangles at three detail settings, walking transitions, bearing contacts, and the deck-lip projection.

Rebuild the light field from the exact final geometry. Use a dedicated staging tree and an empty work directory. With the existing Embree 4 solver compiled from `scripts/light/span.cpp`, run these commands at the project root. Set `WORK` and `SPAN` to the workspace and solver paths.

```sh
node scripts/light/span.mjs "$WORK"
LIGHT_THREADS=4 "$SPAN" "$WORK/span.bin" "$WORK/transport.rgba" 512
node scripts/light/span.mjs "$WORK" pack
node test/harbour-lip.mjs
node test/harbour-grade.mjs
node test/harbour.mjs
node test/motorways.mjs
node test/motorway-flow.mjs
node test/night-lamps.mjs
```

The first export and packing step must agree on the span signature and vertex count. Ship `Auckland-data/iron.js` with the corresponding geometry.

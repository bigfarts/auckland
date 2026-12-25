# Observed priority markings on a measured road

The revised [Walmsley Road kerbs](shared-kerbs.md) exposed another mismatch. The normal four-lane pattern repeats the same dashes down all three dividers. In this survey the centre stripe is continuous, the outer lines have different solid and broken portions, and the priority lane text has three rows.

The registration is for one contiguous, undivided section. It uses the same verified road at walking distance and on the distant road page. Keep the original centreline vertices as a reference spine for all measurements. Distances run along that spine, with positive offsets to its left. The extra transition vertices in the traffic path are required in the signature. A different path, lane count, width, speed or flag leaves the normal markings in place.

## Evidence and fit

Use the [Auckland Council 2024–25 urban aerial](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), tile BB32_1000_0216, and the [Auckland 2024 terrain survey](street-surveys.md) via Toitū Te Whenua Land Information New Zealand, CC BY 4.0. Stop identifiers come from the existing [Auckland Transport](https://at.govt.nz/about-us/at-data-sources/) bus inventory, CC BY 4.0. [Road axis and tags](https://www.openstreetmap.org/way/617285217) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. No photo is distributed in this registration.

- The 7.5 cm aerial supports five green panels, one with a taper at Lippiatt Road. Four show the full **T3 HV LANE** sequence. Only **HV LANE** is visible on this side of the final way boundary. The letters are about 2.4 m tall with roughly 3.6 m longitudinal spacing. The viewer uses the existing road lettering and turn arrow shapes scaled to the observed dimensions.
- The measured transverse ends for the yellow boxes span 16.94 m at stop 2013 and 14.94 m at stop 2014. Keep the boarding sites, signs and passenger geometry unchanged. Replace an inferred box only for the matching road, direction and stop code. The observed positions of both labels differ from their box centres.
- Extract 31 white intervals and 80 yellow dashes in reviewed bands. Sample at 5 cm intervals and reserve every fifth station before estimating line offsets or locating dashes. Of the withheld stations inside the resulting intervals, 1,481 of 1,633 have nearby white support and 263 of 267 have nearby yellow support. These are correlated samples of one photo. The figures measure local agreement. They cannot establish independent survey accuracy or coverage of every worn or hidden dash.
- The measured centres of some yellow marks would be hidden under the raised concrete gutter. Preserve both longitudinal ends and store a separate lateral display offset where needed, up to 38 cm inward. The physical kerb and pedestrian route stay fixed. The lower-resolution distant mask carries the linework and arrow. Its two channels leave green panel colour and text to the aerial layer.

The markings represent a dated observation. Paint thickness, lettering and any sections hidden by vehicles remain estimates. Current traffic rules and operating hours are outside the scope of this visual survey.

## Reproduction

Supply the same [native block cache](architecture-native.md) and terrain root as for the kerb fit.

```sh
work=$(mktemp -d)
python3 scripts/auckland/priority-paint.py "$SURVEY" "$NATIVE" > "$work/priority-data.js"
cmp "$work/priority-data.js" src/auckland/priority-data.js
node test/priority-paint.mjs
node test/bus-markings.mjs
node test/shared-kerbs.mjs
node test/long-drives.mjs
```

The test exercises both measured and stale road states. It checks the actual drawing commands for the three street detail levels, moving pavement patch and distant page. Across 5,706 probes it checks seal containment, gutter clearance for the yellow kerb dashes, label direction, bay deduplication and matching line endpoints.

To register another measured road, choose its retained vertices and review the visible lane bands, panel corners, arrow tips and stop pairs in their station frame. Store the lane signature with those observations. Fit and check its own bands before activating it. A road name, sign or matching lane count alone never transfers the surveyed paint.

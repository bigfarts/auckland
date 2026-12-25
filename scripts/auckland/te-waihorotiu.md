# Victoria Street West at Te Waihorotiu

## The former footprint over the street

[LINZ NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
3972700 is a roughly 31 by 12 m outline from Auckland 0.075 m urban aerial
photography ending 6 May 2017. Its record changed on 28 March 2019.
The viewer's plan on page `1_-1` agrees with that historical source to
5 cm and 0.9949 area overlap. Its old shape crosses Victoria Street West
and the Victoria Street Cycleway immediately above the lower station walk.

The [LINZ Auckland 2024 orthophoto](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json)
shows a public street, a new cut and paving in that position.
Use BA32_1000_3603 at 15 cm, overview tile column 3 row 4 counting from zero.
The 512 px WebP block has SHA-256
`99bc7153e564fc024fa1c380de54229c45d29686002cedfed93d00538057c730`.
The 2024 laser comparison has no valid height coverage for this outline.
The case depends on the imagery, mapped routes and later site evidence.

[City Rail Link's 2025 progress photos](https://www.cityraillink.co.nz/aotea-newsletter)
show the eastward ramp and its stone lining. The [November 2025 site views](https://www.cityraillink.co.nz/aotea-newsletter-new)
identify the ramp between the footpath and cycleway.
[Auckland Council's May 2026 update](https://ourauckland.aucklandcouncil.govt.nz/news/2026/05/midtown-becomes-the-city-centre-s-fastest-changing-neighbourhood/)
documents the public route connecting to the station. No replacement
building was identified on the street. These references inform the model.
No photographs are included in the viewer.

The removal requires the original plan, use, heights and unchanged nearby
routes, addresses and buildings. The optional packet carried a 0.9 by
0.7 m object over the roadway. Only that exact attachment is accepted.
There is no associated address, measured building identity or substitute
building. Updated records retain the plan. The full source sheet stays intact.

Run `node test/victoria-road.mjs` and `node test/architecture-clearance.mjs`.
The corresponding AKV2 span follows the single null edit below against the
previous export with `scripts/auckland/architecture-registration.mjs`.

```json
{"1_-1":[[3972700,[388,3150,678,3264,632,3371,344,3262],null]]}
```

The [survey atlas](outline-audit.md) removes one unsampled historical plan.
The omissions check retains the source ID with the reason `station`.

## The Victoria Street entrance grade

OpenStreetMap ways 1099299063 and 1209038681 meet at the western end of
the mapped retaining wall. In the station frame its returns are about
6.35 m apart and extend 28 m east towards Queen Street. The public
photos above show a smooth tiled ramp, continuous handrails, stone walls
and glazed upper edges. [Auckland Transport identifies the entrance on
Victoria Street](https://at.govt.nz/projects-initiatives/city-centre-projects-and-initiatives/city-rail-link-auckland-s-new-network-in-2026/about-the-city-rail-link-stations/te-waihorotiu-station).
The 2024 imagery above, including the adjacent block to the east,
also locates the paved corner and the footway beside the car park.

The archived bare terrain interpolates across the portal. On the
centreline at station v = −19.19 m it gives 19.16 m NZVD2016, between
the two walks. Samples 4.13 m to either side give 21.70 m and 21.31 m.
Further east, centre samples at v = −23, −32, −38 and −47.2 m give
17.27, 17.69, 18.18 and 18.49 m before adding the footway surface.
The model fits these with a lower walk rising from about 17.0 m to
18.68 m, joining the upper footway beyond the two returns. Under the
plaza the same grade continues down to the 16.09 m northern landing.
Above it, the model joins the crest to the intact pavement 7.59 m west,
where bare terrain measures 22.70 to 23.03 m across the width of the
opening. This avoids inheriting a hollow from samples between floors.
The mapped bollard at v = −47.80 m remains between the exit walks.

A single set of endpoints in `station-victoria-grade.js` guides the
terrain cut, the visible ramp and the walking route. The heights,
portal dimensions, tile pattern and entrance furnishings are estimates.
There is no as-built interior survey in these inputs.

Run `node test/station-victoria.mjs` for the floor and doorway clearances
at each detail level and `node test/station-footing.mjs` for actual walks
out to the footpath and back. `node test/station-balconies.mjs` checks
the opening and rising floor at the north landing.

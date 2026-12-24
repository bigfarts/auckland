# Freestanding memorials

## Inventory

Run from the project root with Python, osmium, pyproj and shapely.

```sh
OSMIUM_POOL_THREADS=1 python3 scripts/auckland/monument_inventory.py /path/to/nz.osm.pbf inventory.csv
```

The review list is geographic data © OpenStreetMap contributors under the [Open Database License 1.0](https://www.openstreetmap.org/copyright). It uses [Geofabrik New Zealand](https://download.geofabrik.de/australia-oceania/new-zealand.html) and the actual hosted sheet keys. The 2026-12-23 21:21 UTC snapshot yielded 1,078 candidates. Overlapping tags include 215 historic memorials, 32 monuments, 716 artworks (305 sculptures, 83 statues, 41 pouwhenua), and fountains. Several rows may identify a single place. The Grammar memorial, for instance, is both node 2671082107 and way 1339700876.

Use the list to locate candidates for review. A tag can describe a plaque, a mural, a historic site, indoor art or an entire building. A way centre may be metres away from the actual shaft. Restrict geometry to items with a distinct surveyed footprint, a verified form in ground photographs, an elevation check, no existing model and a supported walk plan. The six sites below meet those tests. No runtime code scatters models from open-ended point tags.

## Survey

Auckland 2024, NZTM2000, NZVD2016. The model uses x = easting − 1756000 and z = 5919600 − northing in metres. OpenTopography distributes the [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) point clouds under CC BY 4.0. See public/credits.txt for rights holders. Use the following source patterns with the grid and tile columns below. Clevedon uses NZ24_Auckland2. The other five use NZ24_Auckland.

```
https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_{grid}_2024_1000_{tile}.laz
https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/{grid}_1000_{tile}.tiff
```

Single-worker section check with NumPy and laspy[lazrs], followed by the viewer test.

```sh
python3 scripts/auckland/measure_monuments.py /path/to/laz
node test/street-monuments.mjs
```

| Site | Grid | Tile | OSM n=node, w=way | Highest central return above local ground (m) | Fitted top above local pavement (m) |
|---|---|---|---|---:|---:|
| Quay Street beacon | BA32 | 3504 | n8886497250 | 5.805 | 5.87 |
| Howick, Stockade Hill | BA32 | 4333 | n7286960255 | 5.912 flagged | 6.04 |
| Manurewa | BB32 | 1327 | w809880082 | 4.648 | 4.78 |
| Clevedon | BB33 | 0903 | n6313709579, n7821482188 | 5.274 | 5.34 |
| Drury-Runciman | BB32 | 2637 | n10129314308 | 3.560 | 3.602 |
| Waiuku | BB31 | 4945 | n7189931349 | 5.635 | 5.775 |

Orient the local frame along the outer steps in the Auckland Council 7.5 cm ortho and check that the high returns cluster above the shaft. Infer the step sequence from changes in median height and ground views. Compare the maximum central return to the median class 2 ground elevation within four metres. Small tips often lie between laser samples. At Howick the last ordinary return is 2.753 m. Three isolated high returns just over the shaft were classified as noise. Their grouping, the aerial shadow and the photographed proportions support an approximate 6 m obelisk. These fitted heights and interpolated mouldings are visual estimates, especially at Howick. The pavement datums include small local adjustments to match the viewer's triangulated street surface.

The stepped slabs, octagonal faces and elliptical-ended platform share their plan with the collision and stair sampler. The high blocks at Manurewa and Clevedon are solid obstacles. Clevedon's smaller stone has an independent position and collision. Each 60 m cell owns its complete object when it loads. The same profile is appended to the corresponding packed AKV2 panorama page, without changing source data. The test casts rays through each walking mesh, checks clearance at the perimeter and verifies the indexed, quantised distant silhouettes.

## Ground views

[Manatū Taonga](https://nzhistory.govt.nz/memorials) and the contemporary photographs linked below establish the appearance. The viewer contains hand-modelled architectural shapes and omits inscriptions, relief artwork and portraits. Geometry and finishes are estimates. No photographs are redistributed.

* [Auckland Harbour Board](https://nzhistory.govt.nz/memorial/auckland-harbour-board-war-memorial), [DPA Architects](https://dpaarchitects.co.nz/projects/ww1-memorial-beacon), [restored beacon](https://commons.wikimedia.org/wiki/File:NZ_AK_First_World_War_Memorial_Beacon.jpg). The [Council account](https://ourauckland.aucklandcouncil.govt.nz/news/2022/11/glorious-1915-orb-returns-to-quay-street-a-beacon-for-safe-journeys-home/) confirms the 500 mm red orb and replacement ironwork.
* [Howick and Pakuranga](https://nzhistory.govt.nz/memorial/howick-first-world-war-memorial), [east elevation](https://commons.wikimedia.org/wiki/File:Howick_and_Pakuranga_WWI_Memorial_from_ENE.jpg), [west elevation](https://commons.wikimedia.org/wiki/File:Howick_and_Pakuranga_WWI_Memorial_from_WSW.jpg).
* [Manurewa](https://nzhistory.govt.nz/memorial/manurewa-war-memorial), [front view](https://commons.wikimedia.org/wiki/File:Manurewa_First_World_War_memorial_340.JPG).
* [Clevedon](https://nzhistory.govt.nz/memorial/clevedon-war-memorial), [shaft and urn](https://commons.wikimedia.org/wiki/File:Clevedon_War_Memorial_from_N.jpg), [basalt plinth](https://commons.wikimedia.org/wiki/File:Clevedon_War_Memorial_from_NE.jpg).
* [Drury-Runciman](https://nzhistory.govt.nz/memorial/drury-first-world-war-memorial), [corner columns and stone ball](https://commons.wikimedia.org/wiki/File:Drury-Runciman_War_Memorial_from_SE.jpg). A simple obelisk would miss the distinctive silhouette here.
* [Waiuku](https://nzhistory.govt.nz/memorial/waiuku-first-world-war-memorial), [stepped base and shaft](https://commons.wikimedia.org/wiki/File:Waiuku_War_Memorial_from_W.jpg).

## Ponsonby, Three Lamps

The junction standard is a separate architectural light. [OSM node 630951303](https://www.openstreetmap.org/node/630951303) already contributes a street light at this point. Its generic outreach arm is suppressed, preserving local spacing for infill. The [ground view](https://commons.wikimedia.org/wiki/File:Three_Lamps_in_Ponsonby.jpg) and [close view of the brackets](https://www.holidify.com/places/auckland/ponsonby-sightseeing-1255073.html) show three suspended tapered lanterns, a high finial and curled stays. The model approximates the scrolls. No photographs are bundled.

The 7.5 cm BA31_1000_3649 aerial resolves the footprint. In CL2_BA31_2024_1000_3649.laz use the ground within four metres of the mapped point (53.831 m) and isolate returns within two metres horizontally and 8 to 10 m above that datum. Four class 18 points form two pairs near (−504.89, −1032.61) and (−502.99, −1032.58) at 8.84–9.16 m above ground. A regular three-arm plan gives an arm radius of 1.90 / √3 m and a mast just south of their midpoint. The aerial and the low returns at the shaft agree with this solution. The third head, lens height and 10.93 m tip are inferred from that spacing and the photographed proportions. No isolated return is interpreted as a post elsewhere.

```sh
node scripts/auckland/night-lamps.mjs --cells=-1_-1
node test/street-monuments.mjs
node test/night-lamps.mjs
```

This removes the former generic arterial head from the packed table. Three permanent lantern sources share the positions used for the geometry.

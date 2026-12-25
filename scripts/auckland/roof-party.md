# Staggered house rows

Some Auckland terraces are one closed building outline. Each home can have its own gable, set back from its neighbours and several metres lower than the uphill end of the row. Fitting one roof to that envelope can make the fall of the land appear to be the roof pitch.

The first matching set contains **43 roof sections on seven blocks**, six near Greenwich Place and one near Kaihu Street. This changes the top of each wall and follows the ground level under each section when placing estimated upper windows. The building remains a single footprint. The registration adds no addresses, unobserved entrances or new wall material claims. Current landing positions, stair geometry, door and garage locations and the three measured stack positions are retained. The camera can still see an estimated window layout and some homes can still share a single entrance in the model.

## Evidence and limits

The source plans are [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) and the surface and terrain inputs are the [Auckland 2024 LiDAR grids](street-surveys.md), © Toitū Te Whenua Land Information New Zealand, CC BY 4.0. Coordinates use NZTM2000 and heights use NZVD2016.

The optional comparison uses the same [New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html) as [the building wall audit](house-wall-tags.md), dated 23 December 2026, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. It finds 40 unique overlapping home polygons with two storeys, gabled roofs and `roof:orientation=across`. Among those, minimum intersection over union is 0.829 and the largest angle between the measured gradient and the long axis of the mapped home is 2.40°. The other three sections have grid evidence alone. No OSM tag, street name or way ID controls the fit.

1. Find plain, two-storey domestic buildings with two opposing end walls and between three and ten repeated front and back faces. Each face has a matching return in the existing plan. Keep elevations, eave corrections, entrances, extensions, active overlays and special buildings reserved. The coarse inventory returned 121 blocks.
2. Connect the two inward corners of each pair of notches. Require valid polygons, complete coverage, consistent depth and aligned faces. The shared boundaries are estimated party lines. The exterior edges retain every original vertex.
3. Sample the 1 m surface grid at least 56 cm inside each unit. Set aside a quarter of points ordered by depth, then estimate the two flanks from the remainder, excluding the central 64 cm on either side. Reject sparse, flat, asymmetric, over-steep or noisy profiles. Check eave clearance against the terrain model and the actual walking surface. A single failed unit excludes the entire block.
4. Require matching walking geometry and a complete match to the earlier AKV2 skyline. Compare both original meshes and replacements with held points, including caps and other roof fixtures. Require at least 8.5 cm block mean improvement and at most 16.5 cm mean absolute error in each view. An individual home may lose at most 2.4 cm in either view. All 43 sections actually improved in both.
5. Store the unmodified directed ring in decimetres, end indices for each exterior run, the two plane intercepts in millimetres, the opposing gradient in units of 0.0001 and the median local terrain relative to the building datum in centimetres. Split the vertical return at the two ridges and any crossover. Emit only the exposed face on either side. Clip measured stack flashing at the party step.

| Rendered surfaces | Held grid points | Previous mean absolute error | Updated mean absolute error |
| --- | ---: | ---: | ---: |
| Walking detail | 355 | 0.300 m | 0.027 m |
| Quantised skyline | 355 | 0.300 m | 0.028 m |

The check measures shape against an existing surface model. The held samples come from the same acquisition, are spatially correlated and are used to screen candidates. The figures describe the retained set only. They do not measure ground-truth accuracy, eave projection, actual party wall construction or conditions after 2024.

## Linked homes with a straight rear wall

One separate screen recovers **17 sections on three additional outlines** near Scowns Way and Oates Road. Ten taller volumes alternate with seven low roofs. Some pairs of homes have one continuous upper hip. The number of sections is not a dwelling count. The two Oates Road outlines were previously represented as one storey with a single long roof on each. All three plans, access positions and ground walls stay fixed. The upper wall now follows each observed eave, and shared returns above the low links are closed and flashed without speculative party windows. Exterior windows and wall finishes remain estimates.

The same LINZ plans and grids drive this fit. The separate OSM check matches 18 mapped building parts to 11 of the 17 sections at a minimum intersection over union of 0.617 after grouping overlapping parts per roof. All 12 two-storey and six one-storey parts agree on height class. These are approximate associations. The gable labels suggest separate homes. At the middle pairs, the surface samples support four slopes with a shared ridge, so the renderer follows those slopes. No mapped unit polygon, wall or tag is copied into the inventory.

1. Keep the earlier seven-block selection independent. Exclude prior registrations, stacks and nonresidential plans. Test one to five fully inset links on one or both elevations. Project inside corners onto an uninterrupted opposite wall when present, keeping their stations in 1/65535 fractions of the existing wall. This only divides the roof and upper returns. Reject gaps, overlaps, skewed sections and incomplete returns.
2. Keep cell centres 73 cm inside each upper volume and 97 cm inside a link to reduce mixed edge returns from the higher walls. Require at least 12 cells per section. Hold out every fourth sample along the depth. Verify alternating heights on training data. Test both gable orientations, then allow a hip only with support for all four faces and an improvement of over 2.2 cm in median training error over any accepted gable. Each face needs four training inliers and at least 28 cm of measured rise in the fit.
3. Reject a single failed section. Each section needs at least 75% within 20.8 cm and a median absolute error no greater than 10.4 cm on the training and held sets separately. Its complete, untrimmed mean absolute error must stay below 13.8 cm. Verify eave heights, unchanged access and the previous skyline. Use the same two rendered mesh checks and minimum gains as for the first set. All 17 sections improved by over 45 cm on each mesh.
4. The registration adds a floor count after each local grade and, where measured, another pair of planes for a hip. The final list contains the optional roof stations on the straight wall. The original outline and its AKV2 check are independent of these extra vertices.

| Linked surfaces | Held grid points | Previous mean absolute error | Updated mean absolute error |
| --- | ---: | ---: | ---: |
| Walking detail | 184 | 1.013 m | 0.035 m |
| Quantised skyline | 184 | 1.011 m | 0.035 m |

These comparisons have the same sampling and selection limits as the first set. The method skips ambiguous, partially changed and poorly supported sections. It does not identify the use of each low volume, infer a new door at a link or split the address record.

## Uninterrupted elevations

A third fit addresses plain rectangular domestic outlines with two-storey gables. At some sites the archive follows the hill with a sloped ridge. The surface grid instead shows abrupt drops in both roof slopes. Five further rows have enough support to place **13 gable sections**, including one five-level sequence near Burton Street. A section can cover several adjoining homes.

1. Search for unclaimed long rectangular plans, keeping measured structures and prior fits reserved. Reserve one in four cells ordered by depth before estimating any step. Difference out 1 m transverse strip means, then estimate the common pitch and ridge offset without the centre 64 cm of each flank.
2. Find a penalised sequence of flat levels along the ridge using a 20 cm search interval and 3.7 m minimum span. Test each step on **both** unsmoothed flanks. Require at least a 17.4 cm jump on each side with matching sign, no more than 12 cm disagreement in height and 61 cm disagreement in position. Reject ambiguous or slanted transitions.
3. Refit each gable independently using training samples. Exclude 68 cm around the outside perimeter and 33 cm each side of estimated breaks. On training and held samples separately, bound median error at 9.6 cm, the 80th percentile at 18.1 cm and the mean at 12.2 cm. Use the same walking and skyline checks as before. A sixth fit failed the required gain.
4. Put matched roof stations on both long walls while preserving the lower wall, door and garage coordinates, access route and stairs. Split the upstairs window estimates under their own eaves. The test checks for upper panes below the local roof on every exposed wall section at each of the two walking levels with windows.

| Straight rows | Held grid points | Previous mean absolute error | Updated mean absolute error |
| --- | ---: | ---: | ---: |
| Walking detail | 276 | 0.157 m | 0.021 m |
| Quantised skyline | 276 | 0.162 m | 0.021 m |

The separate OpenStreetMap check finds two groups of five and eight tagged two-storey homes. Their combined outline overlaps the corresponding surveyed block at an intersection over union above 0.91 in each case. All four measured steps in the first group land within 47 cm of mapped unit boundaries. Only one step is supported for the eight-home group, within 17 cm of the nearest boundary. The three other rows have grid evidence alone. Station spacing describes the search resolution and does not imply centimetre accuracy for the break location. The method does not reconstruct individual interiors, doors or addresses.

## Replay

Use Node, Python 3, NumPy, Shapely 2, SciPy, rasterio and the dependencies for [the replacement-site helper](replacement_sites.py). The survey directory contains the matching GeoTIFFs in `dsm` and `dem`. Run from the project root.

```sh
work=$(mktemp -d)
node --single-threaded scripts/auckland/roof-party-rows.mjs > "$work/rows"
python3 scripts/auckland/roof-party.py "$SURVEY" < "$work/rows" > "$work/fits"
node --single-threaded scripts/auckland/roof-party-pack.mjs --check < "$work/fits"
node --single-threaded scripts/auckland/roof-party-rows.mjs --linked > "$work/linked"
python3 scripts/auckland/roof-links.py "$SURVEY" < "$work/linked" > "$work/links"
node --single-threaded scripts/auckland/roof-party-pack.mjs --linked --check < "$work/links"
node --single-threaded scripts/auckland/roof-party-rows.mjs --straight > "$work/straight"
python3 scripts/auckland/roof-straight.py "$SURVEY" < "$work/straight" > "$work/levels"
node --single-threaded scripts/auckland/roof-party-pack.mjs --straight --check < "$work/levels"
python3 scripts/auckland/roof-party-check.py "$CACHE/ways.gz"
node test/architecture-party.mjs
node test/architecture-stepped.mjs
```

Omit `--check` when writing a replacement inventory. The separate OSM comparison only needs `ways.gz` from [building_ways.py](building_ways.py). The mesh test checks all fifteen blocks at three walking detail levels, complete exterior coverage, positive roof winding, party walls, stack contact, unchanged access, the survey height, packed visibility, duplicate geometry and changed-record exclusions.

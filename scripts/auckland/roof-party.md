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

## Replay

Use Node, Python 3, NumPy, Shapely 2, rasterio and the dependencies for [the replacement-site helper](replacement_sites.py). The survey directory contains the matching GeoTIFFs in `dsm` and `dem`. Run from the project root.

```sh
work=$(mktemp -d)
node --single-threaded scripts/auckland/roof-party-rows.mjs > "$work/rows"
python3 scripts/auckland/roof-party.py "$SURVEY" < "$work/rows" > "$work/fits"
node --single-threaded scripts/auckland/roof-party-pack.mjs --check < "$work/fits"
python3 scripts/auckland/roof-party-check.py "$CACHE/ways.gz"
node test/architecture-party.mjs
node test/architecture-stepped.mjs
```

Omit `--check` when writing a replacement inventory. The separate OSM comparison only needs `ways.gz` from [building_ways.py](building_ways.py). The mesh test checks all seven blocks at three walking detail levels, complete exterior coverage, positive roof winding, party walls, stack contact, unchanged access, the survey height, packed visibility, duplicate geometry and changed-record exclusions.

# Tall industrial halls

In a multi-height plan the contour heights record the envelope.
Treating the bands as occupied floors added lit apartment and office
windows above the loading bays of these warehouses and process halls.

## Evidence

Use the [Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html)
dated 23 December 2026, 21:21:27 UTC, © OpenStreetMap contributors,
[ODbL](https://www.openstreetmap.org/copyright). Require a named closed
`man_made=works` or `building=warehouse` polygon covering at least 90%
of the plan. The candidate has an existing industrial base, one nominal
level, 1,500 m² or more of ground plan, a flat roof in the archive, and
a raised contour at least 18 m above datum. It must have the same plate
signature on the street and skyline. A nearby company or industrial zone
alone cannot trigger a correction. This matters because the same archive
category contains offices, hospitals, apartments and other mixed uses.

Confirm at least 300 m² of raised footprint and 270 measured cells.
Inside the raised footprint and main plan, inset 1.35 m, at least 94% of
1 m cells must be 1.4 m or more above the podium. Count no-data cells
against that threshold. Over all 12 plans, 151,628 of 151,804 cells
pass. Use [Auckland Part 1 LiDAR 1 m DSM (2024)](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json)
by Woolpert, © Regional Software Holdings Ltd, from Toitū Te Whenua
LINZ under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Elevations are in metres NZVD2016, horizontal CRS NZTM2000.

| Site | Map way | Plan | DSM tile | Passing cells |
|---|---:|---:|---|---:|
| Visy Glass Recycling | [903131638](https://www.openstreetmap.org/way/903131638) | 3990512 | BA32 0502 | 11,529 / 11,626 |
| Coca-Cola | [305366562](https://www.openstreetmap.org/way/305366562) | 4013926 | BA32 0502 | 26,835 / 26,835 |
| Danone | [221975255](https://www.openstreetmap.org/way/221975255) | 4067514 | BB32 0101 | 338 / 338 |
| Farmers Distribution Centre | [333027257](https://www.openstreetmap.org/way/333027257) | 4102561 | BB32 0103 | 24,405 / 24,405 |
| Bluebird Foods | [903174075](https://www.openstreetmap.org/way/903174075) | 4136693 | BB32 0103 | 2,398 / 2,398 |
| MainFeeds | [849161197](https://www.openstreetmap.org/way/849161197) | 4079174 | BB32 0203 | 803 / 803 |
| Cardinal Logistics | [1134679022](https://www.openstreetmap.org/way/1134679022) | −1134679022 | BB32 0304, 0305 | 20,720 / 20,720 |
| Glenbrook Steel Mill | [75966009](https://www.openstreetmap.org/way/75966009) | 5212627 | BB31 0505 | 26,031 / 26,031 |
| Glenbrook Steel Mill | 75966009 | 5212630 | BB31 0505 | 13,319 / 13,319 |
| Glenbrook Steel Mill | 75966009 | 5215593 | BB31 0505 | 18,549 / 18,574 |
| Glenbrook Steel Mill | 75966009 | 5215595 | BB31 0505 | 681 / 681 |
| Glenbrook Steel Mill | 75966009 | 5215597 | BB31 0505 | 6,020 / 6,074 |

The signed records control only the upper facade and its distant
counterpart. They leave all measured roofs, equipment, ground entrances,
yard obstacles, mapped names and travel routes in place. Metal sheets,
joint positions and finishes are estimates. Use a conservative grey
derived from the existing roof swatch. Occupancy and elevation data cannot
establish individual window locations or the presence of a particular
paint finish. The names in this table identify mapped sources only.

## Reproduce

Use Python 3.11 with numpy, shapely 2, osmium, pyproj and rasterio. The
DSM folder contains files such as `BB32_10000_0103.tiff`. An optional
additional folder fills sparse raster gaps. The scripts do not download
any data.

```sh
node test/high-bays.mjs --survey candidates.json
python scripts/auckland/high-bays.py candidates.json new-zealand.osm.pbf dsm
```

The output prints plan ID, signature, survey title, estimated sRGB
swatch, OSM way and name, coverage fraction, elevated and total counts.
`node test/high-bays.mjs` alone checks signed source rows, every edge
of 46 contours on all three streamed walking meshes and direct skyline,
all ground-level triangles, obstacles and stale-record fallbacks. The
previous material assignment occupied about 130,761 m² of panel geometry
before occlusion. This area includes returns hidden by neighbouring roofs.

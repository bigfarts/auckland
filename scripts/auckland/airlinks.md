# Covered bridges between buildings

Nine [mapped bridges](../../src/auckland/architecture-airlink-data.js) crossed a mapped road or footpath but reached the ground as houses, a school or other solid buildings. One incorrectly filled the entire space over Link Road and North Shore Hospital Road with classroom windows, doors and an entrance canopy. The new model uses one suspended floor and soffit per structure. The two crossed streets and the covered upper walk now remain separate.

## Evidence

Each building has `man_made=bridge`, `layer=1` and `building=yes` in the December 2026 New Zealand OpenStreetMap extract. The ID in the viewer is the negative of the linked way number. Both open-air levels keep the original plan, owner cell and datum. The 2024 surface model provides roof samples. Ground and roof medians are NZVD2016 metres at the same metre cells, at least 290 mm inside the original plan.

| Bridge way | Location | Valid cells | Terrain | Surface | Modelled top | Estimated underside |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [836948851](https://www.openstreetmap.org/way/836948851) | Bridge 34, North Shore Hospital | 558 | 15.79 | 24.73 | 24.73 | 20.47 |
| [391682502](https://www.openstreetmap.org/way/391682502) | Cross Street | 32 | 58.46 | 67.28 | 67.33 | 63.75 |
| [391682974](https://www.openstreetmap.org/way/391682974) | Cross Street | 37 | 57.95 | 66.60 | 66.65 | 63.44 |
| [448059597](https://www.openstreetmap.org/way/448059597) | Cross Street | 36 | 59.60 | 67.35 | 67.38 | 65.01 |
| [867897492](https://www.openstreetmap.org/way/867897492) | Hobson Street | 7 | 32.80 | 48.64 | 48.61 | 43.89 |
| [867897500](https://www.openstreetmap.org/way/867897500) | Horizon Hotel and convention centre | 22 | 32.90 | 47.95 | 48.01 | 43.67 |
| [878087448](https://www.openstreetmap.org/way/878087448) | Galway Street | 50 | 3.50 | 11.42 | 11.46 | 8.43 |
| [878087449](https://www.openstreetmap.org/way/878087449) | High beam over Galway Street | 22 | 3.43 | 30.48 | 30.47 | 26.03 |
| [1040698704](https://www.openstreetmap.org/way/1040698704) | Auckland City Hospital and LabPlus | 26 | 61.66 | 70.25 | 70.26 | 66.47 |

Eight roofs have valid elevations across the interior sample. At Hobson Street a void in the cached raster leaves only seven of 118 samples. Six agree between 48.61 and 48.70 at the western abutment. The OSM building has a minimum height of 11 m and a total height of 13 m. [Hobson Street](https://www.openstreetmap.org/way/620727510) also has an 11 m vehicle limit. The model uses the sampled upper return and leaves the roof in the modelled class of the [plans atlas](outline-audit.md). The centre and east end heights remain uncertain.

The raw 2024 laser data at Galway Street show separate returns near street and roof level within both plans. The BA32 3504 replay retains 75 low and 331 roof returns at the lower span and 70 low and 311 roof returns at the higher one. The median heights of these upper groups are 11.43 and 30.47. The second bridge used to have an inferred roof over 15 m lower than the survey.

The three Cross Street ways have minimum height 5.5 m and total height 9 m in OSM. The surface heights, slope and width of the roadway give somewhat different local gaps. The first two also specify glass and have registered upper footways. The third has a mapped inscription, but no verified current retail artwork or pedestrian route. It keeps an opaque enclosure. The four beam structures use the OSM structural classification. The other façades, support spacing, lights, ceiling heights, colours, glass divisions and joints are approximations. At the hospital the eleven pier locations were fitted in the clear spaces between mapped roads, paths and neighbouring volumes. The surface survey does not establish the pier locations or the floor level inside a covered walkway.

The two existing [Federal Street spans](../../src/auckland/architecture-public-federal-plan.js) and the ferry walkway at Pier 4 already have other models. A further building tagged as a bridge had neither a clear mapped way beneath it nor independent evidence for the opening. These remain unchanged.

## Geometry and access

The [plan guard](../../src/auckland/architecture-airlink-plan.js) checks the original sheet record, including any supplementary roof. The coarse map can omit the three generated ridge records. A revised outline, use or height keeps the new source. The previous packed mesh is replaced only when the AKV2 vertex count, buffer length and position digest agree and no other correction already occupies the range. The walking model, map, skylight occupancy and [distance mesh](../../src/auckland/outlook-build.js) use the same ring. The map draws the road above the projected roof. Estimated returns span the small joints to separately surveyed hosts.

At North Shore Hospital, covered ways [745467325](https://www.openstreetmap.org/way/745467325), [1269236796](https://www.openstreetmap.org/way/1269236796) and [1368994171](https://www.openstreetmap.org/way/1368994171) share a continuous upper floor. Two more footways, [1167697219](https://www.openstreetmap.org/way/1167697219) and [1167697220](https://www.openstreetmap.org/way/1167697220), cross above Cross Street. The projected way must match the archived points and bridge flags. The walk follows the upper floor at the existing way and turns. The shell supplies side barriers and terminal doors. No approach ramps descend to the street. The host interiors are closed and the viewer does not establish public access, operating hours or real-world transport clearances.

## Replay

Run `node test/airlinks.mjs` with the shipped data. This checks all nine street and coarse records, source changes, all three walking detail levels, camera motion at both grades, the live road graph, the five footways and nine actual compressed skyline replacements. The initial run had 387 lower camera checks, 1,422 upper checks, 175 moving-lane samples and 219 ray tests. The nearby service drives and pedestrian paths do not carry moving traffic in the viewer. The lowest simulated gap on an active traffic lane was about 4.88 m.

The nearby Wilson Parking and three hospital structures have wall, balcony or roof triangles projecting through these corridors. The [junction fit](../../src/auckland/architecture-airlink-joints.js) subtracts only the gallery interior from the host faces between the walking floor and ceiling. It preserves the original host footprint, roof outline, collision profiles and other geometry in the same worker batch. Updated host or gallery outlines bypass this fit.

Run `node test/airlink-joints.mjs` for a paired replay of the four neighbouring structures. Of 90 rays from inside the gallery towards a terminal door, 70 previously met host geometry before reaching the door. The revised geometry cleared all 90. The sample found 152 host triangle centres in walking space before and none after. Cutting the four local meshes added 370 triangles overall. The probes and centre counts are sample checks and do not guarantee full clearance at all points.

For an independent height check, use `python3 scripts/auckland/airlinks.py ELEVATION` with NumPy, rasterio and Shapely 2. The folders `ELEVATION/dem` and `ELEVATION/dsm` contain the two 2024 metre tiles BA32_10000_0301.tiff and BA32_10000_0401.tiff. Pass `--osm nz.osm.pbf` with osmium to check the tags. Pass `--laser BA32_3504.laz` with laspy and lazrs to replay the Galway Street returns. The script reads local files and writes no viewer or atlas data.

© OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), including the derived way and plan records. Elevations from Woolpert's 2024 Auckland survey via Toitū Te Whenua LINZ, Auckland Council and the [OpenTopography Auckland dataset](https://doi.org/10.5069/G9HH6H8T) under CC BY 4.0. See [credits and source catalogues](../../public/credits.txt).

# Grass and planting inside parking areas

A parked car can stand on a marked surface lot above a different garage. A parking outline can surround a planted island or reach under a lawn. The street sheets keep these overlapping uses. The pavement worker now cuts openings in selected fills, so the underlying natural cover shows through. Vehicle lanes, white lines, mapped walks, terrain, buildings and collision geometry remain independent.

## Evidence

* The review matched 11 underground parking ways to class 7 outlines on the street sheets. A low layer alone did not justify removing pavement. Two sites had clear lawns above the garage. The [2024–25 Auckland urban aerial photographs](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) at 7.5 cm show three lawn panels divided by walks at Aotea Square and a grass margin behind Auckland Museum. The estimates leave the curved openings in the square and the marked semicircular upper car park at the museum intact. The four lawn openings occupy about 4,198 m² before the separate path layer. The square uses a light scored finish. Joint spacing, material and lawn edges remain estimates.
* The ordinary parking survey started with 9,220 mapped surface polygons, including duplicate sheets. It found 493 candidates with a park, garden or grass outline from 5 to 8,000 m² apparently enclosed by a larger paved area. The screen required a gap to the outer ring and excluded building footprints, other hard surfaces and vehicle routes. The [23 December 2026 Geofabrik extract](renewed-sites.md#replay) confirmed the precise geometry and grass or garden tag of each retained way. Review also excluded ambiguous edges, obscured views and incomplete source coverage.
* The [review table](parking-cutouts.json) retains 24 grass and 11 garden polygons totalling 4,913 m² inside 24 ordinary lots. Of 4,918 one-metre centres on those polygons, 3,405 had 2024 LiDAR surface heights within 55 cm above the ground. Some gardens had taller shrubs or trees. The 60 cm aerials from the viewer supplied the colour and edge checks. An interior pixel had to be at least 31 cm from the edge. Exterior controls were 71–210 cm beyond it. The green criterion uses twice the green value minus red and blue, with extra channel and brightness limits in the [checker](parking_cutouts.py). It matched 8,355 of 9,232 interior pixels, 2,088 of 2,325 spatial check pixels and 3,769 of 10,665 exterior pixels. The check set participated in selection. These figures describe the accepted examples only.
* The estimates apply to the survey dates. They cannot establish current access, parking availability, plant species or pavement detail. The two underground cases use a separate photo test with an inner margin of 40 cm and a control band 40–133 cm outside the lawn. Mapped surface parking still takes precedence. The code leaves other sites alone.

## Records and worker checks

An island row stores the OSM way, type, copies, area in square metres, colour counts and elevation counts. Each copy records a sheet, lot index and stamp, then planting index and stamp. Counts are grouped by interior, spatial check and outer band, each giving sample count, green support and median colour score. Heights give total cells, cells at most 55 cm above ground and cells over 2.1 m.

A deck row stores the underground way, aerial sheet, lot copies, material estimate, optional upper lot and stamp, lawn paths, aerial window and colour counts. Paths use decimetres in the viewer frame, with east positive and south positive from NZTM (1756000, 5919600). Windows use metres in the same frame. Only measurements are shipped.

All 28 sheet registrations check area class and original vertices before applying the holes. Near and medium blocks share the same fill and clips. The distant map uses the same rings for its car park mask and checks the centres of its 4 m land cells. The application never downloads survey grids or reads an OSM extract.

For offline replay use the [shared survey directory](street-surveys.md), the dated PBF above and the same Python environment as the [residential review](renewed-sites.md#replay) with OpenCV. The optional `--photos` check retrieves two temporary image windows from LINZ. Omit the switch to use the recorded deck colour measurements offline. Removing `--check` writes the compact worker table.

```sh
work=$(mktemp -d)
python3 scripts/auckland/parking_cutouts.py "$SURVEY" "$PBF" --photos "$work" --check
node test/parking-cutouts.mjs
node test/parking-surface.mjs
node test/museum-court.mjs
```

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [worker data](../../src/auckland/parking-cutout-data.js) and review table are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Auckland Council and LINZ survey credits are in [credits.txt](../../public/credits.txt).

# Buildings at mapped street crossings

The [reviewed sites](street-replacements.json) cover 44 street and path
crossings on 24 walking sheets. Forty-six 2017 LINZ plans and three
inferred shapes formerly occupied these sites. Thirty-two sites retain
49 separately mapped buildings. The remaining twelve have paved access,
parking or open verges in place of the older structures.

## Evidence and limits

Screening began with named, ground-level routes less than 36 cm from the
active buildings. A centreline can allow a point through and still clip
the pedestrian collision radius. At Orona Way the gap was only 14 cm.
The hipped house now has 2.71 m of clearance to that line. The four
addresses on Hapori Whānui Lane have distinct terrace units with common
party walls. On the Northern Pathway only the south part of the warehouse
survives. The shallow central valley of its roof is approximated with a
flat envelope at the measured median elevation.

Each site was inspected against the 15 cm overview of the Auckland
2024–25 urban aerial survey. Additional 7.5 cm crops were checked on the
three sites above. The original unnamed LINZ outlines are compared with
the archived decimetre rings. The maximum allowed boundary disagreement
is 75 mm, measured after replaying the original exterior simplification
for two curved outlines. An inferred shape can only be retired as part of a reviewed
group with overlapping current buildings. The checks protect address
points, existing measured roofs, entrances, servicing information,
previous registrations and adjacent structures. An open site requires
no address on the source sheet within 80 cm of it, a through route and
independent laser confirmation. Nine require an 80 cm buffer to all OSM
buildings. The other three use the stricter lane transect and neighbouring
building checks described below. No bridge, tunnel, covered route or address record was removed.

The replacement rings use closed, mapped building ways. Translations use a
decimetre grid within 2.4 m of the original geometry, except at the
independently checked gable on Gordon Alexander Lane. Fit was measured by
comparing the proposed union with 2024 surface heights above terrain, excluding every fifth grid cell. The
selected translation and its source IDs are retained in the review.
Adjoining units move together. Where separately rounded party walls
overlap by a sliver, the common return corner is included on both
outlines within a half grid diagonal. The resulting plans cannot overlap.

Checks on the changed area at replacement sites found 1,488 disagreement
cells in the previous plans and 227 after fitting. The fitted roof
envelopes have 0.212 m mean absolute error over 772 separate height
checks. These are screening results for accepted sites. Control cells
participated in selection and the figures cannot be extrapolated to
unreviewed buildings. The surfaces, photography and mapping have
different dates. Roof pitches, floor counts and wall finishes are
approximations.

The [test](../../test/street-replacements.mjs) exercises the original
walking and panorama meshes. It traces every checked route with a 22 cm
walking margin, compares the first and last detail levels with the
measured roof samples, tests front doors, and simulates both directions
across through routes with parking, planting and street obstacles loaded.
It also changes a road layer, a prior building, an address, a neighbour
and the skyline data separately to check that stale registrations fail
as whole groups.

## Bridge approach and curved outlines

At Northern Pathway and Parish Drive the source rings have curved returns.
The earlier export [simplified](buildings.py) exteriors by 14 cm before
decimetre quantisation. Replaying this step brings the discrepancy down
from 141 to 50 mm at the former warehouse and from 119 to 58 mm at the
former house. Both sites were also reviewed at the native 7.5 cm scale.

The old hall at Northern Pathway crosses 75.09 m of ground path and
5.15 m of the bridge. All 151 cells in the path transect lie within
47 mm of the terrain. The raised returns at the north end join the
elevated approach. The address point inside the former site lies on the
adjacent sheet, over 30 m from the old centroid. The aerial image shows
open hardstand there. All sampled heights within three metres of the
point agree with the ground within ten centimetres. The address remains
in its original position. The test verifies the duplicated road clips,
address, surveyed deck and lower terrain independently, then walks across
the abutment. The correction leaves the bridge and adjoining busway intact.

For these additional sites the LINZ check also stores the unsimplified
ring error. The final field records the SHA-256 of the native blocks
in the [estate survey](estate_grounds.py) order. On a bridge approach
it includes the adjacent sheet, duplicate clip stamp, raised way and
stamp, and a digest of the adjoining address records. The cached
outlines.json must contain all 46 historical IDs.

## Through lanes

After reviewing individual crossings, the follow-up traced both directions
to the end of each signed road clip on Whakaute Lane, Orona Way, Ngakau
Aroha Lane, Mioweka Lane and Hapori Whānui Lane. The full-length tests
use the centreline. The other tracks remain local to former walls.
The two Ngakau Aroha clips overlap. The home straddling their sheet edge
is emitted once, on its centroid sheet. The offline survey checks plans,
addresses, access and the duplicate road on the adjoining sheet.

Whakaute Lane has returns above parked vehicles and trees on the north
side. Across two old lots just 24 of 45 cells within one metre of the
centreline are at ground level. The native aerial shows the passage on
the south side. A 1.3 m strip offset 1.5 m inside the same carriageway
has 30 of 31 cells within 35 cm of ground and none above two metres.
Both sites require replacement roofs and the original transect statistics.
The eastern elbow has a very tight clearance by a different building.
The test only certifies a 22 cm radius along that line.

The [roof fit](street_roofs.py) reuses the tier survey to check both
orientations for a gable or slope. A height discontinuity above 1.25 m
can also divide the footprint into two adjoining roofs. The wall must
span the footprint with at least 1.1 m vertical separation along its
sampled length. Two lower returns are represented this way. A single
cut approximates an irregular step around an attached garage. No extra
building or address is created. All roof profiles are checked against
the same samples at walking and skyline distances.

Native 7.5 cm images show asphalt through the former shed on Hapori
Whānui Lane and a concrete junction on Ngakau Aroha Lane. All 25 route
cells are within four centimetres of terrain. Both sites must pass the
[open lane](street_openings.py) laser and nearby-way checks. The latter
junction has two bordering residential ways, occupying under 3% of the
historical outline in total.

For these lanes the optional last field is an object. Its native entry
is the hash of the native photo blocks. The strip entry preserves the
original central count, ground-level count and peak in mm. The ground
and owners entries use the [street openings](street-openings.md) laser
statistics and neighbouring building IDs. The adjacent entry gives the
adjoining key and route stamp. The roof and full flags request the
measured pitch fit and full-clip walk respectively.

## Local image displacement and isolated returns

The gable beside Gordon Alexander Lane illustrates a limit of aerial
evidence. All four mapped eaves agree with lines in the native photo,
but just 39 of the 73 surface cells in that position are high enough to
be a building. A common displacement of 3.7 m east and 20 cm south
fits the laser heights of nine surrounding mapped dwellings. On those
controls the fraction above 2.15 m rises from 463 of 653 to 648 of 649
cells. All nine improve independently. None of the control houses move
in the viewer. The signed shift applies only to the missing gable,
where the new height model differs from eight withheld laser cells by
41 mm on average. Colour uses the photographed location. The adjacent
address remains inside the registered plan. The cause of the local
difference between photography and measured heights is uncertain.

The `controls` field gives the OSM IDs and total and elevated cell
counts before and after translation. The `edges` field records the native edge
strength and offset in metres multiplied by 10,000, in polygon order.
The check requires the same native image blocks for the historical
site and proposed roof.

The old house on Mirahau Way partly occupied a concrete parking court.
All eight centre strip cells are within 17 mm of ground. The only two
isolated tall samples match an upright and shadow visible in the native
photography. The `post` entry preserves their cell indices and heights
above terrain in millimetres. The remaining tall return connects to the
adjacent roof. The correction leaves street furniture and parking to
the existing street survey. Both reviewed lane clips are walked in
full in the regression test.

## Sources

- NZ Building Outlines and NZ Addresses © LINZ, CC BY 4.0.
- Auckland 2024 ground and surface heights © Regional Software Holdings
  Limited, CC BY 4.0. See the [survey manifest](street-surveys.md).
- [Auckland 2024–25 urban imagery](https://data.linz.govt.nz/layer/121752/)
  © LINZ and Auckland Council, CC BY 4.0.
- Closed ways © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
  Use the [dated Geofabrik extract](renewed-sites.md#replay). The
  review and [derived building database](../../src/auckland/architecture-passage-data.js)
  are distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See also the [viewer credits](../../public/credits.txt).

## Reproduction

Each reference lists the sheet, old IDs, OSM way IDs, translation in dm,
route ID and geometry stamp, elevation tile, SHA-256 of compressed aerial
blocks, visual observation, occupancy errors on fit and control cells,
route evidence, per-roof evidence, ray probes, LINZ modification dates
and boundary errors in mm, then a digest of the source, replacement
and neighbourhood. Route evidence gives the new gap in metres (zero
when vacant), fraction of open elevation samples and total samples.
Roof observations and probes follow the [residential survey](renewed-sites.md).
A digest mismatch requires a new review.

The app serves the checked data directly. For offline verification use
the environment from that survey plus OpenCV, tifffile and requests.
Set BASELINE to the viewer before the street replacements, including
its original Auckland-data and vendor directories. SURVEY contains the
one-metre dem and dsm files. WORK is a separate writable cache. The
Python command expects cached outlines.json and native TIFF blocks.
On first use pass --download-bytes 20000000 to allow one LINZ outline
query and up to 20 MB of missing public aerial blocks. A later revision
of either source can fail the evidence checks.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
python3 scripts/auckland/street_replacements.py "$WORK" "$SURVEY" "$WORK/ways.gz"
node scripts/auckland/register-renewed.mjs --baseline="$BASELINE" --work="$WORK" --passages=1
cmp "$WORK/architecture-passage-data.js" src/auckland/architecture-passage-data.js
node test/street-replacements.mjs
node test/architecture-clearance.mjs
node test/architecture-renewed.mjs
node test/architecture-residual.mjs
```

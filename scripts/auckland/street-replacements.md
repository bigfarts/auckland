# Buildings at mapped street crossings

The [reviewed sites](street-replacements.json) cover 30 street and path
crossings on 21 walking sheets. Thirty-two 2017 LINZ plans and three
inferred shapes formerly occupied these sites. Twenty-three sites retain
34 separately mapped buildings. The remaining seven have paved access,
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
is 75 mm. An inferred shape can only be retired as part of a reviewed
group with overlapping current buildings. The checks protect address
points, existing measured roofs, entrances, servicing information,
previous registrations and adjacent structures. An open site also
requires no OSM building near the archive shape, no address within 80 cm
of it, a through route and independent laser confirmation. No bridge,
tunnel, covered route or address record was removed.

The replacement rings use closed, mapped building ways. Each site's
translation was selected on a decimetre grid within 2.4 m of the original
geometry. Fit was measured by comparing the proposed union with 2024
surface heights above terrain, excluding every fifth grid cell. The
selected translation and its source IDs are retained in the review.
Adjoining units move together. Where separately rounded party walls
overlap by a sliver, the common return corner is included on both
outlines within a half grid diagonal. The resulting plans cannot overlap.

Checks on the changed area at replacement sites found 1,177 disagreement
cells in the previous plans and 177 after fitting. The fitted roof
envelopes have 0.199 m mean absolute error over 615 separate height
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
On first use pass --download-bytes 12000000 to allow one LINZ outline
query and up to 12 MB of missing public aerial blocks. A later revision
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

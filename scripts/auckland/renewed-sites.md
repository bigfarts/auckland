# Residential footprint review

The walking archive and packed city now share 655 mapped outlines on
227 sheets. The review compared the active footprints and all available
nearby building ways against the [regional ground and surface grids](street-surveys.md)
and the 60 cm urban aerial tiles already used by the viewer.

* At 315 sites, 359 older footprints gave way to 403 mapped outlines.
  58 sites contain several new outlines. A group can replace several
  records at once. The old outlines included both LINZ surveys and
  earlier inferred buildings.
* A further 252 homes have no overlapping footprint in the archive.
  Each has a mapped address inside it and space around the new outline.
  Examples include groups on Jane Maree Road in Kumeū, Couldrey Crescent
  in Red Beach and Otaimako Place in Māngere.
* The final 567 sites add about 70,756 m² of previously uncovered plan
  area and release about 15,517 m² of former footprints. These figures
  refer to the model. They cannot establish construction or demolition dates.

## Evidence and selection

The [way reader](building_ways.py) uses a Geofabrik New Zealand extract.
It projects closed ways into NZTM2000. The [archive reader](replacement-source.mjs)
preserves the original active plan, physical attributes, address points
and mapped roads. The [survey](replacement_sites.py) groups connected
new and former plans before testing them. An unresolvable conflict
excludes the group. It protects existing named geometry, measured ridges,
tiered buildings, solar equipment, entrances, fitted garages, earlier plan
repairs and other reviewed records. It checks nearby walls, footpaths,
drives and carriageways. Only complete raster windows can contribute.

The roof model fits a flat, hip, gable or single-slope envelope using the
same weighted longest wall and winding as the worker. It checks footprint
occupancy at several surface thresholds as well as interior height,
terrain slope and surrounding clearance. The aerial tests require a
consistent roof tone, little interior vegetation and contrast across
the outer edge. The added homes in previously empty spaces require
stronger interior support, a clearer ground collar and a stronger
optical edge. A review of aerial crops compared the candidate outlines
with the old plans on all selected sites.

One in five grid cells, selected spatially, is excluded from coefficient
fitting. The check set participates in screening. The statistics below
describe accepted sites and should not be extrapolated across the city.

* On changed cells, the old plans disagreed with the 2.15 m surface mask
  at 16,468 check points. The new plans disagree at 843.
* Mean absolute height error is 0.219 m at 14,292 roof check points.
  The worker test retains up to five of those points per roof. It checks
  the walking meshes at three distances and the packed panorama, including
  the removed triangle ranges, correct plan ownership and clear thresholds.
* Survey dates differ, particularly for developments in progress.
  Roof planes, base grade, storey counts, openings and wall finishes are
  estimates. A large plan displacement against a former LINZ building
  supports a contemporary housing style for a group or multi-storey
  replacement. A minor re-trace alone leaves local style estimates intact.

The [reference file](renewed-references.json) stores one array per site.
Fields in order are sheet key, former IDs, mapped OSM way IDs, areas
(common, gain and loss in square metres), mismatched mask counts
(previous fit cells, new fit cells, previous check cells, new check cells),
edge hits and eligible samples, per-roof observations, then ray probes.
A roof observation gives core cell count, surface and colour support in
thousandths, check count, total absolute height error in mm and interior
address count. Each probe gives local pixel column and row plus NZVD2016
height in mm. Add half a metre to each pixel index to reach its centre.
A sheet spans 1,200 m on each axis.

## Replay

The app can be served directly. These commands are for offline survey
reproduction only. Use Node.js with ES module support, a clean working
directory outside version control and the unmodified source revision
`65e25bad` for registration. That revision must include the same
`Auckland-data` and `vendor` directories as the viewer. Use the
[shared raster manifest](street-surveys.md) for `SURVEY`.

The PBF was the [Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html)
with replication timestamp 2026-12-23T21:21:27Z. Its SHA-256 is
`07bc554f89a259d53e848dd7ed82f16d3c388823fcc927ccb4b2e25f795bd721`.
Use the dated copy if still available. A current extract can produce
different selections. The database of accepted footprints in
[architecture-renewed-data.js](../../src/auckland/architecture-renewed-data.js)
and the corresponding way list are distributed under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
See [credits](../../public/credits.txt) for the LINZ, Regional Software
Holdings Limited and Auckland Council survey sources.

The Python environment used NumPy 2.4.6, osmium 4.4.0, pyproj 3.7.2,
Rasterio 1.4.4, Shapely 2.2.0 and Pillow 13.0.0. Set `WORK`,
`BASELINE`, `PBF` and `SURVEY` before running these commands from the
project root.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
node scripts/auckland/replacement-source.mjs --baseline="$BASELINE" --work="$WORK"
python3 scripts/auckland/replacement_sites.py "$WORK" "$SURVEY" "$WORK/ways.gz" \
  --review scripts/auckland/renewed-references.json
node scripts/auckland/register-renewed.mjs --baseline="$BASELINE" --work="$WORK"
cmp "$WORK/architecture-renewed-data.js" src/auckland/architecture-renewed-data.js
cmp "$WORK/renewed-references.json" scripts/auckland/renewed-references.json
node test/architecture-renewed.mjs
node test/architecture-clearance.mjs
```

Use a fresh directory for each source revision. Omit `--review` and
pass `--discover=1` to the registration script to audit the broader
candidate pool. Discovery writes candidates only to the working
directory. It requires renewed aerial, walking, tree and packed-geometry
checks before acceptance.

The registration step pairs each retired plan with its original
AKV2 position bytes. A changed archived building keeps the dependent
group intact. Standalone additions require an unchanged local inventory
of plans or the matching complete AKV2 position checksum. Changes to
roof heights elsewhere on the walking sheet can coexist. Layout and
ground corrections are independent of the precomputed canopy. Recheck
the affected tree pages if any plans move.

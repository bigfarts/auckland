# Old residential outlines on open streets and courts

A 2017 building outline can still look like a house or garage in the old
survey even when a later housing development has a street there. The review
covers 35 unchanged defaults on 24 sheets. Twelve had been drawn as houses
and 23 as outbuildings. Their 32 neighbours remain in the model. The same
edits remove the old walking solids and the exact historical triangles in
the distant city. No garden, road, address or property right is inferred
from clearance of a former plan.

## Evidence

The regional [outline comparison](outline-report.py) at revision
`7120cae7` flagged 19,468 active footprints with low surface support.
The search considered old house and outbuilding defaults alongside
occupied residential plans, including an adjoining plot found by walking
a path. Named sites, special uses, previous corrections, recorded
approaches, entries and surveyed roof details were reserved. The published
selection is a manually reviewed subset. A low surface alone rejects some
real roofs. For example, plan 4033267 showed very little relief, but a red
roof remained visible in the later aerial image. That structure stays.

* Compare the full old ring with its named ID in
  [NZ Building Outlines](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0).
  Require an unnamed, unclassified, single exterior with Auckland urban
  source photography ending on 6 May 2017. The maximum plan difference
  is 75 mm. Reject address points in the plan or within 79 cm.
* Check a separate nearby dwelling on the same sheet against the
  [December 2026 building ways](renewed-sites.md#replay), within 8 cm.
  Thirty-three records use a retained OSM plan. Two use a LINZ plan
  independently traced by a mapped house way. Another closed building
  way or shelter within 70 cm of the old footprint vetoes the edit.
* Compare the original [2024 DEM and DSM](street-surveys.md), including
  both regional survey parts. Reject incomplete windows. Require at least
  89% of the retained home's inset samples to exceed 2.15 m above ground.
  Test both the former outline and a 46 cm outer strip. A sliver can be
  occupied by a confirmed terrace or its roof edge. The check reserves
  that building and a half-pixel collar, retaining at least 80% of the
  former plan. Out of 2,076 old cell centres, 2,069 are outside that
  collar. Of these, 1,936 are within 35 cm of ground. All are within
  2.15 m, allowing for vehicles and planting seen in the photographs.
  The 319 inset check cells are a spatial subset of this same survey.
* The outer strip can contain at most one higher sample, at least 40 cm
  outside the old plan, and only with a confirmed through route and at
  least 19 other outer samples within 35 cm of ground. This occurred
  beside the Pūkeko Road path, where a single exterior point 42 cm away
  was 3.77 m high. The entire former interior and the continuous path
  were checked separately.
* Inspect native [7.5 cm Auckland imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from 2024–25. Observations include numbered parking spaces, kerb returns,
  painted lines and crossing drives. The measurements describe conditions
  at survey time. They cannot establish present occupancy or removal dates.
* Verify 16 signed route clips against the pedestrian worker in both
  directions on three tracks. These cover about 126 m of former plans
  and include Whakamua Parade, Porowhita Road and Pūkeko Road. The highest
  step, 12.5 cm, is at a kerb on a footpath crossing a side road.

Survey data © LINZ, Auckland Council and Regional Software Holdings
Limited under CC BY 4.0. Contains © OpenStreetMap contributors under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The
[review table](estate-grounds.json) and compact viewer database are
available under ODbL 1.0. See [credits](../../public/credits.txt).
No aerial crops are included.

## Replay

The live viewer uses the compact table directly. For audit, use the
pre-review checkout as `BASE` with the same Auckland data, dependency
and vendor directories. Use a new scratch path `WORK` and the same
raster folder `SURVEY` and closed building `WAYS` archive described
above. The Python check uses NumPy, Rasterio, Shapely 2 and the
dependencies of [plan-alignment.py](plan-alignment.py). The source
outlines are queried in one batch if absent. Native byte ranges are
read from the scratch cache, with an optional cap on missing downloads.

```sh
mkdir -p "$WORK"
node "$BASE/scripts/auckland/outline-rows.mjs" > "$WORK/pages.jsonl"
python3 scripts/auckland/estate_grounds.py "$WORK/pages.jsonl" "$SURVEY" "$WAYS" "$WORK" --download-bytes 48000000
node scripts/auckland/register-open-paving.mjs "$BASE" "$WORK/register" --estate
node test/estate-grounds.mjs
node test/architecture-clearance.mjs
node test/open-paving.mjs
```

Review rows contain the sheet key, old LINZ ID, plan stamp, previous
class, retained building ID and stamp, LINZ modification date, maximum
ring difference in mm, elevation tile, SHA-256 of the ordered native
compressed image blocks, total old samples, inset samples outside and
inside the spatial check set, elevated neighbour samples, maximum tested
interior height in mm, visual observation, neighbour class, maximum
outer height in mm, low samples, neighbour sample count, OSM building way,
tested former samples and pairs of route ID and polyline stamp. The
registration rejects any previously claimed or ambiguous historical span.

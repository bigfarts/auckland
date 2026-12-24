# Streets through former building footprints

The regional search found 1,016 possible route crossings through 780
older outlines in the audit at `7120cae7`. This review accepts 161 plans
on 70 sheets. It covers 109 road or lane crossings, 41 walking or cycling
paths and 11 access aisles. The 131 old house models and 30 outbuildings
had default roofs and unclassified source records. The application uses a
14 kB lookup table. It does no height inference or imagery analysis while
walking.

## Evidence and limits

* Start from the actual walking plans and the [regional audit](outline-report.py).
  Look for low surface support and a crossing by a ground-level road or path.
  Include small outbuildings with as few as ten complete laser cells. Exclude
  named or measured plans, earlier changes, registered entrances, drives and
  garages, and any address within 79 cm. Each edit requires the same source
  ring, attributes and dated street clip, including its width and layer flags.
* Confirm the original ID, exterior, date and unknown use in
  [NZ Building Outlines](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0).
  These plans use 2017 Auckland photography. The largest ring difference
  in this review is 72 mm. Compare [closed building ways](renewed-sites.md#replay)
  within 70 cm. Keep the nearby buildings. A newer house can cross an old
  lot edge. Only ordinary residential or unclassified building ways over
  30 m² are allowed there, at least a metre from the travel line and
  covering at most 23% of the old plan in total.
* Check the [2024 metre ground and surface grids](street-surveys.md).
  Of 24,002 samples inside old plans, 21,882 are within 35 cm of ground.
  A 2 m strip centred on the route contains 3,391 of the samples.
  Of these, 3,371 are within 35 cm of ground and all are within 1.94 m.
  Higher returns elsewhere can include nearby roofs, vehicles and trees.
  At most 21% of an old plan can exceed 2.15 m. Limit isolated high
  cells separately from clusters extending at least eight cells outside.
  One car park contains a van and a tree along the edge. Its ten route
  samples are within 35 mm of ground.
* Inspect [native Auckland 7.5 cm aerial windows](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from 2024–25. A specific visible passage is required. At Matatiki
  Street, parked vehicles and kerb markings cross the former shed and
  bungalow sites. At Te Rito Road and Ringa Matau Road, the marked
  intersection cuts through two old house models. The AMETI cycleway
  has directional symbols and planted margins through a former row.
* A mapped road and low returns alone are insufficient. Plans 4171406
  and 4171409 still show roofs in the aerial images despite flat height
  grids. Both stay. Survey dates differ. Other possible crossings,
  including sites with ambiguous shadows, graded earth or conflicting
  use or survey data, remain outside this review.

The street tests check 47,206 points within the former outlines.
Forty-three points still lie in other occupied dwellings. They retain
their collisions. The walking worker tests the longest crossing of each
plan in both directions on three tracks, for a combined 1,676 m of
crossings counted once. The standard approach here extends 10 cm past
each old wall. The seven initial regression cases also have 1.4 m
approaches. Unrelated barriers can persist beyond these passages. The
[street replacement survey](street-replacements.md) later resolved the
former warehouse on Northern Pathway and the terrace site on Hapori
Whānui Lane. These tests do not certify entire routes.

There are 158 matching, unclaimed historical meshes. Three small sheds
were absent from the original distant export. Verify the signatures of
each old mesh and the absence of its indices separately from the walking
sheet. Check for changes to the distant canopy using the existing grove
regeneration procedure whenever updating the reviewed set.

## Replay

Use the [estate review inputs](estate-grounds.md#replay) and read the
active pages from the checkout immediately before this change. The
optional regional search reads the same `pages.jsonl`, `laser.jsonl` and
`matched.jsonl` files as the outline audit. Its output lists candidate
crossings only. Rejection and manual verification follow separately.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/street-conflicts.py "$AUDIT" > "$WORK/candidates.jsonl"
node "$BASE/scripts/auckland/outline-rows.mjs" > "$WORK/pages.jsonl"
python3 scripts/auckland/street_openings.py "$WORK/pages.jsonl" "$SURVEY" "$WAYS" "$WORK" --download-bytes 100000000
node scripts/auckland/register-open-paving.mjs "$BASE" "$WORK/register" --streets
node test/street-openings.mjs
node test/architecture-clearance.mjs
node test/estate-grounds.mjs
node test/open-paving.mjs
```

The Python verifier queries outline batches of up to 70 IDs when absent,
checks native compressed image hashes and writes the raw local windows
for inspection. No photos are shipped. The [review table](street-openings.json)
stores the sheet, LINZ ID, plan stamp and class, route ID and stamp, LINZ
update date, maximum ring error in mm, survey tile, SHA-256 of the
ordered native blocks, total, low and high cells in the plan, total and
low cells on the route, visible evidence, former roof type, maximum
absolute route height in mm, isolated high cells, route class, length
in mm through a 45 cm inset, coverage in thousandths and nearby building
way IDs. Regeneration refuses any prior claim on a historical span.

Survey data © LINZ, Auckland Council and Regional Software Holdings
Limited under CC BY 4.0. Contains © OpenStreetMap contributors under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The review
and compact viewer tables are available under ODbL 1.0. See the
[project credits](../../public/credits.txt).

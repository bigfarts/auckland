# Surveyed paths through old outbuildings

Thirteen unmeasured outbuilding boxes obstructed seven footways, four
driveways, one parking aisle and one service lane. This review removes
the old solids and their matching distant meshes. It leaves the routes,
ground, parking, planting and addresses in place. A visible route in the
model does not imply permission to use it.

## Evidence

The search began with small outbuilding plans on current walking sheets.
A preliminary crossing screen found 120 candidates. Of these, 111 had
local elevation coverage with room for a surrounding check. The route,
roof and mapping checks shortlisted 41 for visual inspection against
the [native aerials](open-paving.md#sources-and-selection). Keep the
following restrictions when adding a site.

* The [NZ Building Outlines service](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0)
  must still have a single unnamed, unknown-use outline traced from the
  2017 Auckland survey, within 75 mm Hausdorff distance of the complete
  original plan. Require the original class 9 fallback, without a
  separately measured roof, registered use, entrance, garage or drive.
  Exclude nearby address points within 0.79 m and mapped building ways
  within 0.61 m.
* Check the crossing against the street archive and the Geofabrik New
  Zealand extract of 23 December 2026. Require a footway, service lane,
  driveway or parking aisle through at least 1.8 m of the plan inset
  0.53 m, continuing at both ends beyond 1.33 m. Reject private,
  covered, bridge, tunnel, building and indoor flags. Dates refer to
  the way revision, which can be later than construction.
* Use the [2024 ground and surface survey](street-surveys.md), with
  at least 14 samples over 2.23 m above ground in the surrounding
  2.4–22 m band. Test all 1 m centres in the old footprint. At most
  one edge cell may exceed 35 cm absolute height and none may exceed
  2.23 m. Require every centre inset 0.49 m to be within 17.5 cm of
  the ground. Check the route separately within 0.82 m of its axis
  through and 1.92 m beyond the outline. The maximum departure
  there must be at most 10 cm.
* Confirm the entire site and route visually at 7.5 cm. Keep ambiguous
  sites, named school structures, pools, construction, nearby mapped
  replacements and cases with another blocker. Leave a plan in place
  if the old AKV2 mesh cannot be matched. One otherwise clear crossing
  failed that last test.

Of 364 old footprint samples, 360 lie within 35 cm of ground. The four
higher edge samples are outside the core and the route strip. The
largest, 2.203 m, is at the fenced edge of a footway. The 228 core
samples reach 16.3 cm. The 45 control cells with east index plus three
times south index divisible by five reach 13.8 cm. They are a spatial
cross-check from the same survey. The 224 route samples reach 9.4 cm.
The evidence supports these omissions only. No new geometry is inferred
for work after the survey.

## Replay

Use the published [survey cache](street-surveys.md), the New Zealand
OSM PBF and the matching closed ways from [building_ways.py](building_ways.py).
Use a checkout immediately before this change as `BASELINE`. From the
project root, the Python check retrieves the outline metadata and
temporary aerial crops for review. Only the registration step writes
the compact viewer table.

```sh
work=$(mktemp -d)
python3 scripts/auckland/open_paths.py "$work/review" "$SURVEY" "$WAYS" "$PBF"
node scripts/auckland/register-open-paving.mjs "$BASELINE" "$work/spans" --routes
node test/open-paths.mjs
node test/open-fields.mjs
node test/open-paving.mjs
node test/architecture-through-lanes.mjs
```

Each row of `open-paths.json` starts with the [open paving](open-paving.md)
fields through the image description. The remaining fields are zero
for a route, maximum core height, archive road class, way version,
revision date, use, inset crossing length, low footprint count,
maximum control height, route sample count, maximum route height and
crop radius in pixels. Lengths and height differences use millimetres.

The viewer requires unchanged wall and route signatures plus a 3 m
vicinity check on plans, paths and addresses. The distant reader checks
page dimensions and the exact vertex span. The tests compare collision
and light occupancy against the old solid. Three parallel traversals
in both directions cover 81.7 m of previously blocked routes with
4,176 walking probes across the 13 sites.

## Attribution

NZ Building Outlines © Toitū Te Whenua Land Information New Zealand,
2024 elevation data © Regional Software Holdings Limited, 2024–25
urban aerial imagery © Auckland Council, CC BY 4.0. Route and building
data © OpenStreetMap contributors. The derived tables are available
under ODbL 1.0. See [credits](../../public/credits.txt).

# Shared pavement at rebuilt homes

Thirty-one of the 78 [replacement sites](rebuilt.md) in this review had
clearly identifiable shared drives, courts or entrance walks missing from
the ground layer. They contain 121 mapped building ways and two inferred
plans at Ayr Road. Some represent several dwellings. The 59 measured
quadrilaterals cover 2,043 m² on 27 sheets, including about 1,987 m²
outside existing approaches and mapped routes. Area is the union on
each site, subtracting those routes at their modelled widths. It is an
estimate of additional surface.

At the time of measurement 21 modelled stair ends fell inside those
surfaces. This count depends on inferred door positions and does not
establish independent access to every dwelling. Current steps, footways,
fences, gates, kerbs, driveways and vehicles keep their own placement and
priority. The added ground follows the terrain. Nothing here grants
access or creates an entrance. The pale concrete finish and joints are
estimates. Short grass or a parked vehicle can obscure the true material.

## Evidence

* [Urban aerial photos 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  © Auckland Council via LINZ, sampled at 60 cm. The [2024 elevation and
  surface models](street-surveys.md) at 1 m and the [classified point
  cloud](roof-primary.md#inputs) are © Regional Software
  Holdings Limited via LINZ. Parcel guides and NZ Building Outlines are
  © Toitū Te Whenua LINZ. These inputs are under CC BY 4.0.
* Building ways, roads, routes and land use © OpenStreetMap contributors.
  The [measurements](rebuilt-courts.json) and
  [derived table](../../src/auckland/streetscape-rebuilt-court-data.js)
  are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [credits](../../public/credits.txt).

## Review and registration

1. [Extract](scan-rebuilt-ground.mjs) the actual plans, paths, parcel
   guides, fences, trees, garden edges, fixtures and existing hard surfaces
   around each development. Review plan, aerial and surface heights
   together in NZTM2000. The source JSON is a manual trace of visible
   pavement in sheet-local decimetres, in perimeter order. Stop short of
   uncertain edges. The top part of the Don Oliver Lane path has elevated
   returns. The grass in its central court remains unchanged. At Guys Road
   two small breaks in the exposed pavement follow elevated objects. At
   Clevedon Road mixed green and tall returns preclude a confident fit.
2. [Validate](rebuilt_courts.py) every rounded shape. Exclude registered
   yards, structures, known obstacles, parcel crossings and other pavement
   registrations. Check the original 60 cm cells for low colour spread,
   sufficient brightness and green contamination. Require at least 90%
   neutral samples, no strong green, mean brightness at least 130 and a
   90th percentile over 155. There were 5,661 distinct colour cells in the
   retained shapes. The same imagery was used to select and check them.
3. The 1 m height checks count 2,040 of 2,042 cells within −28 to +42 cm
   of the ground. The other two lie at opposite edges of the Orchard Street
   drive, within 28 cm of the boundary and below 68 cm. The limit for such
   mixed cells is 4% per shape within 30 cm of the edge and below 75 cm.
   Reject adjacent ground cells differing by 30 cm or more.
4. [Check](register-rebuilt-courts.mjs) 39,141 terrain samples including
   all sides and corners against active buildings, cut banks, grades,
   mapped zones, bridges and the actual kerb footprint. Trace each strip
   in both directions through live pedestrian collision and floor queries.
   The accepted courses contain 14,628 samples with a maximum rise of
   15 cm between points. One walk at Don Oliver Lane uses the clear side
   of existing stair rails. The other checks follow the long centreline.
   A clear strip does not guarantee an unbroken walk to a public street.
5. [Register](../../src/auckland/streetscape-rebuilt-courts.js) the whole
   site against the unique set of owner IDs, plans, classes and base
   elevations, plus nearby buildings, mapped ways, barriers and addresses.
   The canvas underlay and inferred border-plant clearance both read the
   same vertices. Registration is cached once on each affected sheet.

At 88 and 90 Sylvan Crescent, the pale surface between the buildings
spans 5.24–5.33 m across the middle 36 m. The two shoulders follow the
successive rows of homes, overlapping the 2.87 m mapped driveway
1424760524. They contribute 88 m² beyond the existing drive. The 299
colour samples and 112 ground samples on these shoulders show no green
or elevated areas. No additional crossing or route is implied.

## Replay

Use the [shared survey cache](street-surveys.md), Python with NumPy,
OpenCV, Rasterio and Shapely 2, and Node. Run from the project root.
The viewer uses the checked-in data directly.

```sh
python3 scripts/auckland/rebuilt_courts.py "$SURVEY" "$CACHE" --check
node test/rebuilt-courts.mjs
node test/court-plants.mjs
node test/house-courts.mjs
node test/rebuilt.mjs
```

The scratch directory receives `ground.jsonl` and `measurements.jsonl`.
Use `--reuse` only if the other surveys and geometry have not changed.
Omit `--check` to rewrite the table after reviewing any differences.

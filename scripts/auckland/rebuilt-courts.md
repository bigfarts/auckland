# Shared pavement at rebuilt homes

Thirty-two of the 79 [replacement sites](rebuilt.md) in this review had
clearly identifiable shared drives, courts or entrance walks missing from
the ground layer. They contain 121 mapped building ways and seven
inferred plans at Ayr and Rogers Roads. Some represent several dwellings.
The 69 measured quadrilaterals cover 2,175 m² on 28 sheets, about 2,077 m²
outside existing approaches and mapped routes. Area is the union on
each site, subtracting those routes at their modelled widths. It is an
estimate of additional surface.

At the time of measurement 26 modelled stair ends fell inside those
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
   90th percentile over 155. There were 6,029 distinct colour cells in the
   retained shapes. The same imagery was used to select and check them.
3. On the 31 sites using the 1 m surface raster alone, 2,040 of 2,042
   cells lie within −28 to +42 cm of the terrain. The two remaining
   cells lie at opposite edges of the Orchard Street
   drive, within 28 cm of the boundary and below 68 cm. The limit for such
   mixed cells is 4% per shape within 30 cm of the edge and below 75 cm.
   Reject adjacent ground cells differing by 30 cm or more.
4. [Check](register-rebuilt-courts.mjs) 42,352 terrain samples including
   all sides and corners against active buildings, cut banks, grades,
   mapped zones, bridges and the actual kerb footprint. Trace each strip
   in both directions through live pedestrian collision and floor queries.
   The accepted courses contain 16,230 samples with a maximum rise of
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

## The shared drive at 16 Rogers Road

Ten quadrilaterals at the [five rebuilt homes](rebuilt.md#five-homes-facing-the-shared-drive-at-16-rogers-road)
follow the pale pavement on both sides of way 1567833441. They add
90.2 m² beyond the mapped 2.87 m lane. At the street end the 75 mm
aerial shows a small green notch before the first entrance. The surface
stops there and widens at the stair. The viewer test checks this gap
and a continuous strip from all five modelled stairs to the lane. The
image shows grass on the public berm at the photographed date. This
pass leaves the existing OSM crossing and modelled street footpath in
place. The latter runs about 1.9 m closer to the road than the visible
path. Shade under the eaves and a vehicle limit confidence in the exact
surface edges and finish.

All 368 sampled colour cells at this site pass the same checks as the
other sites. The 1 m surface raster has 50 elevated cells among the 135
ground positions, including cells where a roof covers the pavement.
The `pulses` entry uses the [2024 classified points](https://doi.org/10.5069/G9HH6H8T)
from [tile BB32_1427](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1427.laz)
to check the ground separately. Every cell has a classified ground
return within 72 cm, three within 98 cm, and a median height across
the nearest three within 6 cm of the terrain. These observations
verify the presence of ground under higher returns. They cannot
determine the paving material or a right of passage.

For each quadrilateral the stored values give the cell count, elevated
count, number of ground returns inside, maximum first and third ground
distances and maximum absolute median height error. The last three
are rounded up to centimetres. Require at least three ground returns
per square metre on average and limits of 80, 100 and 15 cm respectively.
The check binds the measurements to the point cloud digest, local terrain
and surface cells, sheet, owners and exact paving. The 31 other sites
still use the surface raster limits above. To remeasure from the original
tile install laspy with lazrs and append `--laz "$LAZ"` to the replay
command below. Without this option, replay checks the stored observations
against the current geometry and rasters.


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

# Pavement beside shared drives

On 38 shared drives, residential land remained green where the aerial
shows continuous hard surface beside an existing mapped alignment.
There are 44 measured strips by 121 building plans on 30 sheets. They
cover 1,182 m², including about 992 m² beyond existing approach and
route widths. Several plans can share one site.

The [review list](drive-courts.json) gives way IDs by sheet. A positive
number selects the left side in the direction of the archived polyline,
a negative number selects the right. The [registration](../../src/auckland/streetscape-drive-court-data.js)
keeps the adjacent plans, their shared context signature, sheet-local
decimetre corners and positive way ID. The ground uses the same finish
and joint spacing as the existing drive. Material, pour lengths and
precise edges are estimates. The surveyed shapes follow the existing
terrain without adding a vehicle route, parking space or kerb cut.

## Sources

* [Urban orthophotography 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  © Auckland Council via LINZ, sampled at 60 cm. The 1 m [2024 terrain
  and surface grids](street-surveys.md) are © Regional Software
  Holdings Limited via LINZ. Addresses, parcels and NZ Building
  Outlines are © Toitū Te Whenua LINZ. These inputs are CC BY 4.0.
* Mapped ways, buildings and land use © OpenStreetMap contributors.
  The review list and derived registration are available under
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [viewer credits](../../public/credits.txt).

## Screening and checks

1. [Sample](drive_courts.py) straight, residential segments of existing
   2.87 m service drives. Prefer clusters of three or more addresses
   along the same side. Require at least two on one side and a 10 m span
   in the street group. Skip bridges, tunnels and nonstandard surfaces.
   On this edition, 5,843 drives met the initial conditions.
2. Set aside one in five pixel centres on each grid before choosing a
   strip. On each side, try outer offsets of 2.30–3.55 m from the centre
   in 25 cm increments. Split on shadows, green, other strong colour or
   surface returns beyond −15 to +21.9 cm of laser ground. Leave over 3 m
   before a turn or endpoint for the full-width section. Require 9 m
   of continuous, mostly bright
   neutral paving, plane grade at most 14% and cross-slope below 7.3%.
   Keep the run with the greatest additional area. A failed held-out
   check vetoes it. No second attempt uses those cells.
   At 16 ends an additional wedge reaches toward the mapped drive on
   clear, low ground, with at least two edge observations outside it.
   The inner edge stops at least 1.5 m short of the segment endpoint.
   The exact taper is an estimate. Intersect each control joint with
   the actual edges, including the two slanted ends.
3. Check the full central lane for dividers or a material change and
   recheck the rounded polygon. At Patons Road, way 1012638118, a raised
   band in the source trace rules out extending the adjacent strip.
   Across 127 remaining sides, [check active conditions](scan-rebuilt-ground.mjs).
   Exclude parking aisles, other routes, observed gardens, walls, lot
   lines, protected planting, earlier court surveys and nearby
   [replacement terraces](rebuilt-courts.md). Require roof-height returns
   above 1.97 m on at least 80% of the grid centres in every adjacent
   dwelling plan. Require at least 6 m² and 56% newly covered surface after
   subtracting existing approaches. A drive with homes on only one side
   can bind both shoulders if they face each other over at least 8 m and
   both pass the physical checks. This includes the lane serving 2 Cawley
   Street and 193 Main Highway.
4. Inspect the surviving 49 sides against the aerial and
   [trace both directions](register-rebuilt-courts.mjs) through the
   viewer's actual floor and obstacle queries. Reject four with local
   grades above 20% on the initial rectangular grid and one with an
   uncertain material boundary at Admiralty Rise. A different sampling
   direction on the tapered grid would miss the grade limit at Boundary
   Road, so the initial rejection stands. The 44 retained shapes passed
   32,729 terrain probes and 14,512 walking samples with at most 1.52 cm vertical change
   between successive walking points. This tests the visible part of
   each strip. It does not verify access beyond the strip.
5. Of 3,287 aerial and 1,176 laser centres inside the final polygons,
   654 and 241 were withheld during fitting respectively. Of those, 640
   aerial cells were both bright and neutral. The other 14 were neutral
   and a little darker. All 241 laser cells were within the ground limits.
   These are spatial checks on the same acquisitions used in selection.
   Partial tree cover, standing vehicles and uncertain grades still
   leave many drives unmeasured.

The browser [checks](../../src/auckland/streetscape-rebuilt-courts.js)
each site against its current plans, mapped lanes, nearby barriers and
addresses. Existing path, driveway and parking layers draw after these
strips. The plant clearance uses the same polygons. A mismatch drops
the registration for the entire drive.

## Replay

Use the [shared survey cache](street-surveys.md), Python with NumPy,
OpenCV, Rasterio and Shapely 2, and Node. From the repository root run

```sh
python3 scripts/auckland/drive_courts.py "$SURVEY" "$CACHE" --check
python3 test/drive-courts.py
node test/drive-courts.mjs
node test/house-courts.mjs
node test/driveway-finish.mjs
node test/rebuilt-courts.mjs
```

Use `--discover` in place of `--check` for a new full scan. It writes
proposals in `$CACHE` for inspection and leaves the registration alone.
Use `node scripts/auckland/register-rebuilt-courts.mjs "$CACHE/sites.json" --check drives`
to exercise a set of proposals without writing to the project. This
reports failed courses or a difference from the published registration.
After review, update the signed way list and omit both Python switches
to regenerate the table. The viewer reads it directly.

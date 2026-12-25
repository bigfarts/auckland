# Survey controls for steep path edges

The metre grid can blend a concrete footway with the top of a sloping
berm. Some paths still had more than 19% crossfall after grading. The
2024 Auckland LiDAR ground model supports a more gradual slope along
963 short intervals on 777 OpenStreetMap ways, totalling 6,026.57 m.
The update changes 22,745 interior grid heights on 342 pages. It keeps
the path, its width, paving, kerb and property entrances in place.

The browser and the worker read the same existing signed footway
packets. The 84 updated groups together add 37,688 bytes to the encoded
files. The survey controls and the following tools are offline only.
See [source acknowledgements](../../public/credits.txt) for © OpenStreetMap
contributors, ODbL, the Auckland 2024 terrain, surface and point surveys
via LINZ, CC BY 4.0, and the 2024–25 Auckland Council aerial photography.
The photos here are the 60 cm derivatives in `Auckland-data/detail`.

## What the controls capture

* Measure across each current pedestrian strip at intervals up to 31 cm.
  Reject short or isolated slopes, sheet edges and discontinuities. Compare
  each candidate with the native 1 m ground and surface rasters. Keep
  runs whose observed crossfall stays below 12.7%, with a clear surface
  at over 87% of the stations.
* Require a continuous pale, neutral aerial signature for the 736 runs
  implied by a road tag. A further 221 runs follow separately mapped
  footways with neutral paving visible. Six follow previously measured
  offsets. The colour check helps distinguish a grass bank from paving,
  though shadows and coarse image resolution can hide narrow paths.
* Reconstruct integer grid posts from the four surrounding pixel centres
  in NZTM2000 and NZVD2016. Reject missing ground, excessive relief,
  elevated objects, seals, railways, walls, cuts, trunks, main road
  structures, uncertain ground and prior relief controls. Blend towards
  the measurements over both shoulders and approaches. Bound each
  vertical correction to 8/64 m. Retain a candidate only after checking
  cross slope, longitudinal rise and curvature along the path, including
  3.21 m either side of the run.
* Preserve each older correction. The fit defers 13 pages where
  regenerating an earlier path layout would change unrelated grid posts.
  A road or lane shape change, a changed source elevation or a new
  prior control invalidates the affected interval on regeneration.

Each row in `walk-grade-data.js` contains a signed way ID, a checksum of
the road, lane endpoints and half width, the first and one-past-last
station, then triples of grid index, original elevation and increment.
The elevations and increments use signed 1/64 m units. Grid index zero
is the north-west corner. The stride is 1,201 posts. The route checks
in `test/walk-heights.mjs` only use the published viewer data.

## Replay

From the repository root, use the checked-in measurements to reproduce
the packet groups in a clean temporary folder. Unchanged groups produce
no output files.

```sh
work=$(mktemp -d)
keys=$(node --input-type=module -e 'import d from "./scripts/auckland/walk-grade-data.js";console.log(Object.keys(d).join(","))')
node scripts/auckland/terrain-footways.mjs --keys="$keys" --out="$work/groups"
node test/walk-heights.mjs
node test/terrain-footways.mjs --all
node test/footway-requests.mjs
```

To repeat the measurements, prepare both layers of the [shared survey
rasters](street-surveys.md) in `$SURVEY`. Use Python with NumPy, Rasterio,
OpenCV and Shapely. The survey command removes these controls in memory
before measuring again. Write the fitted output to a separate file to
keep the previous controls available during the scan and fit.

```sh
python3 scripts/auckland/walk-heights.py --pages > "$work/pages.json"
node scripts/auckland/walk-heights.mjs scan "$work/pages.json" > "$work/stations.jsonl"
python3 scripts/auckland/walk-heights.py "$SURVEY" "$work/stations.jsonl" > "$work/posts.jsonl"
node scripts/auckland/walk-heights.mjs fit "$work/posts.jsonl" > "$work/observed.js"
cmp "$work/observed.js" scripts/auckland/walk-grade-data.js
```

## Checks

Across 65,256 additional sections, mean absolute crossfall changed
from 17.76% to 10.93%. Peak crossfall after correction was 17.38%.
Sixteen routes through complete street obstacles passed 4,030 walking
steps in both directions. The largest change in walking height was
1.95 cm per step. A real path may still slope significantly. These
figures describe the rendered approximation and give no assurance
about physical accessibility.

An optional comparison uses the corresponding 2024 point clouds with
laspy and lazrs. Supply local copies of AZ31 5033, 4941, 4942, BA31 4433,
BA32 4218, 4532, 4335, 4435, 4248, and BB32 0627, 0531, 1327, 2231, 2141.
Only classified ground returns inside the path strips are used. A
one-metre crossfall check fits a plane to at least six points spanning
both sides of the path. The raw points were withheld from selection
but come from the same acquisition as the terrain rasters.

Across 1,947 ground points in 22 overlapping runs, mean absolute
vertical error fell from 7.86 cm to 3.17 cm. All 22 runs improved.
Across 120 sections with sufficient points on both sides, mean absolute
crossfall error fell from 12.28 to 4.29 percentage points. This small
overlap sample cannot establish the accuracy of the remaining runs.

```sh
node test/walk-heights.mjs --profiles > "$work/profiles.jsonl"
python3 test/walk-heights.py "$work/profiles.jsonl" "$GROUND"/*.laz
```

# Outdoor bowling greens

This supplement measures 69 uncovered greens on 52 survey sheets. Their
packed footprints occupy 82,082 m². Every record retains a pitch way ID,
the measured rectangle, a surface colour, a coarse texture class, and
four separate decisions about modelling a perimeter. It shares the
court ground mask, planting clearance and driveway checks. It contributes
no basketball goals, nets, rink numbers or collision walls.

The original 65 greens cover 76,875 m². The four additional
[registered open pitches](open-pitches.md) use reviewed native traces
and the same site clearance, colour encoding and terrain checks.
Their 16 edges increase the number of modelled banks to 246.

## Replay

Use the [23 December 2026 Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html),
© OpenStreetMap contributors, ODbL. Run at the repository root with
the 60 cm `Auckland-data/detail` orthophotos and the `dem` and `dsm`
directories assembled by [street-surveys.py](street-surveys.py). The
2024–25 imagery and 2024 Auckland LiDAR are from Toitū Te Whenua LINZ,
CC BY 4.0. The NZTM2000 axes and the RGB image gutter are the same as
in the roof survey. The replay works offline with Python 3.11, osmium,
pyproj, NumPy, OpenCV, rasterio, Shapely 2, Pillow and Node 26.

```sh
python scripts/auckland/bowling_greens.py /path/to/nz.osm.pbf /path/to/survey \
  --output /tmp/greens.js --audit /tmp/greens.json
cmp /tmp/greens.js src/auckland/streetscape-green-survey.js
node test/bowling-greens.mjs
node test/sport-courts.mjs --all
```

The JSON is an optional inspection report. Check it and the active
worker meshes again after updating footprints, streets, heights or the
orthophoto archive. A surface can be omitted at runtime when the centre
is later covered or an ordinary road arrives.

## Evidence and limits for the original survey

* The extract has 219 bowls and 24 croquet pitch ways on the local
  pages. We considered only single, closed, nearly rectangular ways.
  Leave covered, ambiguous, non-level, vegetated or poorly observed
  areas alone. No croquet pitch met the perimeter tests. Only bowls
  pitches can receive the bank model.
* Keep at least 98.5% valid laser coverage inside the 1.3 m margin,
  5th–95th percentile terrain relief under 25 cm, and fewer than 1%
  of samples more than 1.5 m above ground. Match a uniform green or
  tawny playing surface in a 21 by 19 grid. Retain a site-specific RGB
  median. The 21 sites with an 80th-percentile colour deviation above
  seven use a stronger mottled finish. Neither synthetic construction
  nor natural grass is inferred from colour alone.
* Fit each edge on 13 transects of the same orthophoto, sampled
  every 15 cm along the normal. A bright path by itself is insufficient.
  The inward side should look like the playing field. Penalise changes
  from the mapped edge, cap movement at 2.55 m, prohibit expansion at
  weak edges and require at least 0.834 intersection-over-union with
  the oriented frame before clearance. Check all 74 candidates against
  the actual buildings, street segments, playing areas and terrain in
  the worker, including coordinate quantisation. Nine failed in the
  original run. One was subsequently registered from native imagery
  and now goes through the separate trace replay. For 13
  of the retained pitches, move only the affected edges inwards,
  up to 62.5 cm. This preserves adjacent paths and pavilions.
* Use 13 interleaved transects per side only to report the median
  90 cm colour jump at the mapped edge and at the nearest offset
  after clearance. Over 260 sides, median RGB distance rose from
  33.5 to 43.0. It rose on 151 sides, tied on 22 and fell on 87.
  This is a same-image registration diagnostic. It shares the central
  swatch and neighbouring pixels with the fit. A strong edge can be
  a path or shadow, and low contrast and conservative trims can make
  individual fits worse.
* Where at least seven of 13 fitting transects support a side and
  its contrast reaches 24, give it a dark ditch and a low bank. The
  photograph supports 230 such sides. Three broad cap colours reflect
  the outer strip. The 24 cm shaded strip and 23 cm rise follow
  [World Bowls performance standards](https://worldbowls.com/wp-content/uploads/2024/07/WB-Performance-Standards-booklet-FINAL.pdf#page=17).
  The board section, inferred colour groups and turf grain approximate
  the real materials. Terrain stays intact underneath, so the ditch is
  shaded without excavation. Gaps, individual pegs and finer divisions
  cannot be recovered reliably from a 60 cm image.

The 18-byte little-endian records share the first 15 bytes of the
ordinary court layout. Kind 64 reserves byte 15 for strip codes
(+u, +v, −u, −v, two bits each). The last two bytes hold a 6-bit
green-minus-red value, 5-bit green lightness, 4-bit green-minus-blue
value and a texture bit. The mask uses the final sports material slot.
Grain is continuous in scene coordinates through all worker boundaries.

## Native apron traces

The ground beyond some banks at Hobsonville and Kohimarama also carries
a distinct finish. The [traces](bowling-aprons.json) describe 19 strips
covering about 910 m² in the same 2024–25 LINZ aerials as the
[open pitches](open-pitches.md). Each row lists the side in the order
used above, two endpoints along the other local axis, two outward
offsets from the traced bank in centimetres, and a colour group.

Sample the strip at 7.5 cm intervals inside an 8.5 cm margin. A station
qualifies if at least one third of the sampled width matches the specified
colour group. Require at least 60 stations, 16% of the length, evidence
in all three thirds, and no unsupported span over 8.1 m. These are
same-image checks. A row of shelters can hide much of a path. On the
eastern green at Kohimarama, for example, just 78 of 360 stations
support the northern green lip and 101 support the adjoining red path.
Continuity under those structures is inferred from repeated visible
segments. Leave gaps where an outer boundary cannot be located. The
Kohimarama offsets refer to the [measured bank](open-pitches.md)
in the point cloud after correcting the shadow boundaries.

Green strips use the median exposed colour with the regular turf palette.
The ten pale, grey and reddish paved strips have their own medians.
The red mask byte 8 marks the paving end of the turf palette. Its green
byte records brightness in six-level steps from 100. Its blue byte records
warmth in steps of 3.5 channel levels from neutral. On the ten paths the
decoded triplets differ from the exposed source medians by 1.67 channel
values on average and 4.5 at most, before conversion to reflectance and
scene lighting. Substrate, hidden portions, individual joints and repairs
are uncertain.

Two touching masks can each cover half of a pixel, leaving a quarter
of the previous material visible. Paint across 25 shared edges first,
extending up to 32 cm beneath the two adjoining rectangles. Keep the
extra paint entirely inside the union. The test inspects the canvas
operations and 33 blends per edge. Both end colours and their blends
stay in the final court slot. The original playing fields begin at
red byte 10. Between bytes 8 and 10 blend colour, grain strength, slope
and roughness into the paving finish. The ground shader reuses the
same grain and relief samples.

These rectangles only change the paint and require the exact registered
green pose. They occupy the existing 33 m court query margin and precede
the playing surface, public road and mapped access passes. The test
samples 48,950 locations at 14 cm intervals against nearby courts, active
walls and roads. No terrain, collision or planting changes are made by
the apron paint.

Use the same native cache as the open pitch and shelter replays. Pass
`--download 8000000` to allow up to eight MB of missing public blocks.

```sh
python scripts/auckland/bowling_aprons.py "$NATIVE" --output "$WORK/aprons.js"
cmp "$WORK/aprons.js" src/auckland/streetscape-green-aprons.js
node test/bowling-greens.mjs
node test/bowling-shades.mjs
node test/open-pitches.mjs
node test/sport-courts.mjs --all
```

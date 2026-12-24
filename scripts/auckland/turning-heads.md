# Measured local kerb returns

A tagged turning circle at a road endpoint can be much wider than half the
mapped lane width. The same issue affects the inside of a small roundabout.
This pass works on measured kerb polygons. It keeps vehicle routes, widths,
turns, crossing nodes and driveway connections. The archive, terrain mask,
kerb mesh, frontage clearance and distant road mask read the same edits.

## Coverage

| Site | NZTM tile | Fitted radius | Held rays | Median distance before | After |
| --- | --- | ---: | ---: | ---: | ---: |
| Glenvil Lane | BA31_3632 | 11.02 m | 14 | 7.06 m | 0.14 m |
| Parkvale Grove | BA31_3632 | 10.95 m | 19 | 7.19 m | 0.08 m |
| Toru Street | BA31_3631 | 7.54 m | 17 | 4.37 m | 0.08 m |
| Celsmere Lane | BA31_3631 | 11.11 m | 20 | 7.76 m | 0.08 m |
| Blakewell Place | BA32_4248 | 9.78 m | 18 | 6.94 m | 0.15 m |
| Titoki Street roundabout island | BA31_3632 | 3.05 m | 16 | 1.82 m | 0.11 m |

Each distance is measured from a supported laser edge to the actual 2 cm
polygon before and after editing. Every third ray was omitted from the circle
fit. Adjacent rays can share returns, so this is a consistency check within one
survey. It does not establish absolute positional accuracy. The tapered mouths,
kerb blends, inferred walk clearances, height and paver finish are estimates.

## Method and replay

Use `python scripts/auckland/turning_heads.py` to compile reviewed controls
from `turning-heads.json` against the original local sheets. The compiler uses
the same Python packages as `local_roads.py` and Shapely 2.
Run `node test/turning-heads.mjs` for source guards, route continuity,
clearance, worker and distant copies, real kerb builds, drainage and paving.

The optional `python scripts/auckland/turning_survey.py DIRECTORY ...` check
requires laspy with lazrs, SciPy and the classified 2024 Auckland NZTM point
clouds in the table. It reads the original `CL2_BA31_2024_1000_3631.laz` naming
scheme or short names such as `BA31_3631.laz`. It uses local files only.

1. Start from an isolated tagged node on a named two-way street with
   explicit footpaths. Reject through junctions, bridges, implied parallel
   walks and cuts near sheet boundaries.
2. Scan 59 outward profiles through 225 degrees at the back of the bulb.
   Class 2 elevations and intensities locate the change from dark gutter to
   raised kerb or paved verge. For a raised island scan inward along 48 rays.
   Fit a circle to the supported calibration samples with a robust loss.
3. Require a radius of 5.5–11.5 m for turning heads and a centre within
   2.4 m of the marker. At least 25 calibration and 13 held rays must agree
   within 38 cm. Review the entry in transverse 1 m sections. Exclude
   elongated parking areas even if the outer arc fits.
4. Each `mouth` row gives the angle at the end of the circular arc, the
   station along the road from the tagged endpoint, and two bank offsets
   from the road axis. The two cubic transitions meet the arc tangentially.
   The `support` pairs give inlier counts and median residuals in metres.
5. Each `ring` identifies a polygon, ring, first vertex and replacement
   count. Junction anchors use an origin and unit axis in viewer metres.
   Two numbers give a bank point. Seven give a subdivision count, two
   Bézier controls and an endpoint. On western Toru the north bank stays
   near −7.75 m in this frame, the south bank near zero until the returns.
   Controls were reviewed against the 2024–25 aerial and the ground profiles.
6. Snap paths beside corrected edges to allow the concrete width and
   kerb back. Preserve shared footway junctions as a group and fix all
   motor vehicle and crossing nodes. Confirm closed rings, building
   clearance, every participating lane signature and the original markers.
   New source geometry disables the whole dependent edit on that sheet.

## Registered markings

The priority lines, hatching and give-way triangles in
`src/auckland/streetscape-turn-paint-data.js` follow the 15 cm urban
aerial sample at the three-way junction. High-intensity ground returns
confirm the painted splitter positions. Each triangle records its tip
and the midpoint of its base. Broken yellow runs use curves offset
44–55 cm into the seal along the two southern returns and around the
western bulb. Stroke weights, lengths and dash phases are estimates.
The same data drives the near and distant surfaces. The identified
incoming approaches skip their generic markings only on an exact
match to the verified paved centre.

The six ramp anchors intersect OSM crossing ways 1220423615–1220423617
with the new kerbs. The model uses the standard local tactile width.
The marking and crossing control data is also available under ODbL 1.0.

## Sources

© OpenStreetMap contributors, ODbL 1.0, for roads, footways and tagged
turning nodes. The derived plans and controls are available under ODbL 1.0.
Auckland 2024 LiDAR [part 1](https://doi.org/10.5069/G9HH6H8T) and
[part 2](https://doi.org/10.5069/G9M906V9), Woolpert, Ministry for the
Environment, Regional Software Holdings Limited, Auckland Council and
Toitū Te Whenua LINZ, CC BY 4.0. Auckland Council 2024–25 urban aerials
via LINZ, sampled at 15 cm. See the project credits for attribution.
The [street-level comparison](https://kartaview.org/details/3592545/59)
uses KartaView contributor 40982 and Grab, 17 November 2019, CC BY-SA 4.0.
No street images or point clouds are redistributed.

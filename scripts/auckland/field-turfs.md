# Surveyed hockey and football fields

The 19 hockey, four football and two short pitches total about 14.59 ha
including their outer strips. They share the existing ground pass, in
both the moving patch and the surrounding tiles. The paint creates no
new mesh, collision surface, navigation impediment or worker texture.

## Selection and registration

The starting catalogue was the 23 December 2026 New Zealand
OpenStreetMap extract (© OpenStreetMap contributors, ODbL). Keep closed
`leisure=pitch` ways over 1,700 m² on the Auckland sheets with a hockey
sport or a turf surface and a football, soccer, rugby or multi sport.
Inspect the long-axis images in the [2024–25 Auckland urban survey](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
The survey is 7.5 cm at source. These traces use its first 15 cm
overview. The identifiers refer to use and location. The measured
dimensions come from the paint in the image.

Keep full layouts with clear continuous end and side lines. Leave out
partial school games, tennis overlays, work sites, bare ground and
the [Ashley Park pair](ashley-fields.md) measured separately. One more
way, 1059995099 near Shore Road, has an unmistakable hockey layout.
Its surface stands over 1.2 m above the bare earth in 4,796 of 4,860
samples. A ground mask would put it at the wrong level.

A second inspection of the continuous turf at Seddon Fields picked
up two smaller football pitches beside the two full-sized games.
Ways 997824537 and 997824538 are 1,564 m² each, below the initial
search limit. Their complete outlines have measured 7 m end arcs and
2 m centre circles. Both frames fit independently. Overlap their
narrow margins where the photograph shows one continuous surface.

For each candidate, centre a frame on the polygon centroid and orient
it to the longer side of the minimum rectangle. Viewer coordinates are
metres east of 1756000 and south of 5919600 in NZTM2000.

1. Search ±0.049 radians at 0.0035 radian intervals. Find bright,
   continuous lines near the mapped sides, halfway mark and any
   quarter marks. For hockey use 45.7 and 27.5 m as the initial
   half-dimensions. The extra perimeter at way 60260760 forms a
   second bright boundary. Use the inner full layout there.
2. Measure line centres every 22.5 cm along the candidate lines.
   Use 70% of the minimum RGB component plus 30% of the mean. Compare
   with the brighter flank 36 cm away. Discard peaks below nine units
   and compute the local contrast centroid within 12 cm. Jointly fit
   position, angle, half-dimensions and hockey quarter distance by
   smooth L1 with scale 3.5 cm. Shrink the sampling window from 70 to
   36 to 28 cm. Skip the metre starting at 3 in every 5 m during
   refinement for an image check. The coarse search, visual review and
   final traces use the same photograph.
3. Trace repeated arcs and boxes by the local maxima across the
   painted curves. The hockey inner curves fit approximately 14.55 m
   radii. The second sequence follows the 19.6 m curve at 3.3 m
   intervals. Football centre circles are about 9.1 m in radius.
   Stroke widths and dash lengths are approximate below image
   resolution. Secondary colour overlays and temporary equipment
   are outside this mask.
4. Trace the four run-off depths independently towards the inside of
   clear outer edges. Use a common rectangular extent per side and
   omit local expansions or cut-outs. The tint comes from median RGB
   per surface, with one square metre held out in every 4 × 4 m on
   the body and every fourth metre along the strips. Shadow and
   transient objects are present in the validation samples.

## Checks

The command checks the actual canvas strokes and the two mask fills.
It uses the local [imagery cache](field-frames.md#replay) and
[one-metre DEM/DSM cache](street-surveys.md). `--download 9000000`
allows bounded public aerial ranges if those blocks are absent.
Omit `--laser` to skip only the two original classified point clouds.

```sh
node test/field-turfs.mjs
node test/sport-courts.mjs
node test/bowling-greens.mjs
node test/ashley-fields.mjs
python3 scripts/auckland/field-turfs.py "$NATIVE" "$SURVEY" --laser "$LAS"
```

The 15 cm check samples along the emitted paths. A match is a local
peak over nine units brighter than both flanks 42 cm away. Search
within 18 cm of the line. Repeat the same search displaced 1.02 m in
both directions. The dash probe is at its centre. Only the first row
uses the withheld sections, the rest are checks on the source image.

| Mark | Matched / probes | Offset matches / probes |
| --- | ---: | ---: |
| Long lines | 11,652 / 11,779 | 544 / 23,558 |
| Inner straight lines | 5,072 / 5,076 | 78 / 10,152 |
| Arcs | 12,202 / 12,322 | 295 / 24,644 |
| Short dashes | 708 / 722 | 6 / 1,444 |

Way 999818137 has the largest residuals. Only 26 of its 38 dashes
pass the close test. Several nearby lines also bow in the aerial
image. The renderer keeps the common arc model. There is no separate
observation there establishing whether the apparent distortion is in
the pitch or the photograph.

The independent 2024 elevation grid has full coverage of the 117,351
interior probes. 166 stand more than 1.2 m above ground. Separately,
the Node check found no blocking structure, mapped road or other sport
court at 119,725 interior points.

Two cached 2024 laser tiles independently test paint position.
Compare first ground returns within 9 cm of the main lines or inner
circle with returns 48–68 cm away, clipping to the pitch plus 20 cm.
Divide intensity by the median for its flight strip before comparing
group medians. Nothing shifts to maximise contrast. BA31_4128 covers
way 268526339, with 1,008 centre and 1,548 flank returns, 16.73%
higher at centre. BA31_3845 only covers part of way 128952745 with
93 and 112 returns and a 24.22% gain. These two checks cannot
establish that every smaller marking persists today.

## Two false tree peaks at Seddon

The high peak matches the white floodlight bank in the native
orthophoto and the 21 elevated returns 20.95–21.18 m above datum.
There are no returns between 8 and 19 m above datum within 2.8 m
of the peak. The low peak lies on a portable goal. The image shows
the two long rails, shaded ground beneath and adjacent white stripes.
The 128 returns at 7.01–7.68 m match the rear and front of that goal.
The laser classifier labels some of these hits as vegetation.
Matching the surveyed position and measured height protects adjacent
trees. A new observation or tagged tree takes precedence.

Use `python3 scripts/auckland/field-peaks.py "$LAS" "$NATIVE"` with
BA31_3744.laz and the original 7.5 cm photo cache. The script checks
the heights and bright, nearly neutral pixels around both locations.
`node test/vegetation-lifts.mjs` checks the walking and packed stems.

## Filtering

R encodes luma, G the blue–red difference and B the remaining green
difference. B235–240 fits between ordinary courts and bowling
surfaces. Back the entire rectangle first, then paint the body and
then the white strokes. This keeps mixed samples on the same affine
decode and the same surface roughness. The CPU check covers 14,025
mixtures of these three colours. Before 8-bit rounding the decoded
colour equals the linear interpolation of decoded endpoints. One
rounded mask write differs by at most nine units in any channel.

Before grain, lighting and tone mapping the decoded centre colours
give a mean absolute RGB error of 5.71 units across 81,959 held
samples. The outer strips give 12.74 across 76,181, including shadow
from stands. These numbers compare to a single exposure.

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR © Auckland
Council and Toitū Te Whenua LINZ, CC BY 4.0.

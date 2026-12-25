# Painted turf

Use 144 observed straight segments on three fields. The widths around
10–12 cm are appearance estimates because the stripes are only one or
two aerial pixels wide. Each line has its own slope, endpoints and
interruptions. Keep the painted boxes out of the unmarked gap between
two transverse games on the Williams Park turf, despite the tall
fixed posts at opposite ends. No lines are inferred from a sport tag
or a goal width. Additional curved traces at the short soccer field,
some superimposed paint and the adjacent Williams Park field are
left out. Current matches may use different
markings.

## Registration

Use the two [goal centres](field-frames.md) as a common axis for the
[2024–25 orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
and 2024 LiDAR. The [short goals](field-soccer.md) have their own
survey. Coordinates are metres east of 1756000 and south of 5919600
in NZTM2000. Use the left-to-right perpendicular defined by
`(deltaSouth, -deltaEast)`, normalized to unit length. No perspective
scaling is applied to the ground.

Trace the bright line in 1 m windows. Subtract a 3.8-pixel Gaussian
blur from a 0.45-pixel blur of mean RGB and take the strongest local
peak. Use the adjacent two samples for a subpixel centre. Fit an
initial slope by the median pair slope, then refit by least squares
within 12 cm, weighting by the peak signal. Read the ends of each
painted interval where the local response falls below roughly 40%
of the line response, inspecting intersections and occlusions on the
original. Trim dashes where another, fainter game overlaps. Terminate
continuous sides at the observed line intersections. Store intercepts
in centimetres and endpoints in decimetres. The axes come from the
posts, so the first painted line can lie some distance from the posts.

Replay the final strokes every 15 cm. Compare peak brightness within
9.5 cm of the line with the mean of two strips 27–45 cm away. The
table shows the fraction at least 15 levels brighter on an 8-bit
scale. Median lateral errors on those probes are about 4 cm. These
measurements check the trace against the same image used to fit it.

## Separate laser check

Use first returns classified as ground. Divide intensity by the
median for each flight strip over the field and limit outliers to
0.74–1.26 of that median. In roughly 2.4 m windows measure the
difference between a centre band, weighted to zero at 19.5 cm, and
two flanking bands centred 38.1 cm away. Use alternate windows to fit
one common offset within 20 cm along each axis. Evaluate the fixed
offset on the other windows. No individual line moves from the aerial
fit. The column pairs below follow the goals and then cross them.

| OSM way | Laser tile | Aerial probes | Bright | Held windows | Laser gain, percentage points |
|---|---|---:|---:|---:|---:|
| 56060377 | BA31_4148 | 7,100 | 93.9% | 87 / 131 | 3.11 / 3.76 |
| 53544116 | BB32_0408 | 6,471 | 99.1% | 147 / 56 | 1.25 / 2.16 |
| 714628367 | BA31_2735 | 2,914 | 99.2% | 43 / 47 | 2.17 / 1.68 |
| 53544119, omitted | BB32_0408 | 6,121 | 98.3% | 138 / 58 | −0.07 / −0.14 |

Require at least 72% bright probes and median alignment within 8 cm.
Require both directions to have at least 35 held windows, more than
one percentage point gain and a mean at least 2.5 sample standard
errors above zero. It must also beat the strongest alternative gain
at offsets of 32–60 cm. This checks the layout in aggregate. Closely
spaced returns and intersecting traces are correlated. A single short
dash can be too small for direct verification by laser alone.

## Replay

Use the [source instructions and credits](field-frames.md#replay).
Supply the three named `.laz` tiles and a native cache, optionally
allowing a bounded `--download` byte count for missing aerial blocks.

```sh
node test/field-lines.mjs
python3 scripts/auckland/field-lines.py "$LAS" "$NATIVE"
```

The CPU test follows 11,598 positions along the 2,502 m of markings.
The walkable footpath at the corner of the short field has priority
over paint. The same strokes run through all four pavement masks.
RGB 4,32,10 keeps both the mower mask and the short-grass roughness.
The fragment shader reads coverage from the existing mask and uses
local turf brightness beneath the pigment. No painted mesh, extra
terrain sample, collision or opaque slab is needed.

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR ©
Regional Software Holdings Ltd. CC BY 4.0. Geography © OpenStreetMap
contributors, ODbL. See [credits](../../public/credits.txt).

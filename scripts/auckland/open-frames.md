# Open nursery frames near Wedgwood Road

Survey inputs are the [Auckland Part 1 2024 point cloud](https://doi.org/10.5069/G9HH6H8T),
tile BB32_0415, Ministry for the Environment, Regional Software Holdings Limited
and Toitū Te Whenua Land Information New Zealand, captured by Woolpert and
distributed via OpenTopography and LINZ, and the
[Auckland 7.5 cm urban aerial imagery 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
BB32_1000_0415, © Auckland Council, Aerial Surveys via LINZ.
Building outlines © LINZ. All three sources are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The measurements here are derived from those sources.

## Evidence

The aerial shows a narrow opaque spine, regularly spaced pale bars and
exposed vegetation. A few rectangular patches may still contain glass or
shade cloth. Their materials and attachment are uncertain, so the model
retains the continuous structure and leaves the bays open. Under the power
lines, returns tens of metres above the roof were excluded. The previous
4102116 record assigned a peak 13.1 m above the site.

| Sheet 5_10 ID | Run × width (m) | Centre ridge NZVD2016 (m) | Bays | Pitch (m) | Photo period (m) | Held-out laser period (m) | Median inlier error (m) | Growth groups |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 4102112 | 29.89 × 11.54 | 19.38 | 47 | 0.636 | 0.636 | 0.6370 | 0.051 | 33 |
| 4102115 | 31.90 × 13.44 | 20.33 | 41 | 0.778 | 0.780 | 0.7795 | 0.046 | 40 |
| 4102116 | 66.04 × 11.04 | 19.83 | 104 | 0.635 | 0.636 | 0.6360 | 0.063 | 66 |

The local frame begins at one ridge end. Its angle is measured from east
toward south. The laser axes are east minus 1756000 and 5919600 minus
north in NZTM2000. Fit the two roof slopes, ridge offset, azimuth and
longitudinal grade to 16–22 m returns in flight strips 2489 and 2490.
Reduce the vertical residual gate iteratively from 0.75 to 0.12 m with
a soft L1 fit. Merge the two nearly equal slopes, then project the fitted
plane hits along the ridge to find repeated peaks and the terminal bars.
Ridge height at distance u and transverse offset v follows
`y + u * grade - abs(v) * slope`.

The independent check in strip 2390 excludes a 20 cm perimeter, counts
8,671 returns within 18 cm of these planes and 6,679 classified ground
returns. Errors above describe only these near-plane hits. The period
check excludes the central 1.3 m, then searches the Fourier amplitude
from 0.54 to 0.90 m at 0.5 mm intervals. The photograph check uses
rectified 4 cm samples, subtracting a 13 cm along-axis Gaussian blur
before averaging the outer faces and finding the dominant spatial period.
The purlin rows are visible across those faces. Brightness and ridge
hue guide approximate weathering. Bar sections, bracing, shoe dimensions,
post spacing and individual finishes are estimates.

## Coverage and replay

Each vegetation tuple gives along-axis position, lateral position, two
radii and height in decimetres. Classes 4 and 5 include misclassified
rafters. Require grouped returns distinctly above or below the planes,
away from the posts, with separation in all three axes and support from
all three strips. Also retain compact lower growth along the outer gutter
edges using classes 3–5. The result represents scrub coverage. Species,
individual stems and growth after the survey are unknown. Use ordinary
vegetation instances and their distance limits. The frame continues
into the packed skyline. Open soil takes the terrain surface in place of
the inferred shop apron.

The long field edge has three parcel chords at a common nominal 1.5125 m.
Within 19 cm of those lines, only 7/25, 0/25 and 5/25 one-metre bins
contain a return 0.42–2.2 m above grade. The isolated hits coincide with
edge vegetation. There is no continuous barrier visible in the photograph.
The two retained cross fences have returns in all 14 and 7 bins. The
correction requires matching endpoints, parcel record type and height
code plus the host footprint, base and open structure class.

Run from the repository root with NumPy, laspy and lazrs and a local LAZ file.

```sh
python3 scripts/auckland/open_frames.py /path/to/BB32_0415.laz
node test/open-frames.mjs
```

The first command rechecks the strip, fence evidence and every grouped
instance. The second uses the archived plans, coarse map, packed and
direct skylines, collision stream and roof rays. It also tests altered
records, missing apron, old vertex ownership and measurable gaps between
bars. Walk probes are model checks and imply no public access to the site.

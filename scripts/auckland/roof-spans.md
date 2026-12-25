# Long-span office roofs

The elevated ends of a long shed-like footprint can be real earth banks.
On the office at 35 Landing Drive, Māngere the digitised roof drops from
15.66 m over its base datum to under 8 m at the ends. The terrain rises
more than six metres over much of the same distance. The previous flat
warehouse made the end walls much taller than the visible building.

## Evidence

* The [New Zealand Green Building Council project description](https://nzgbc.org.nz/case-studies/foodstuffs-landing-drive)
  identifies a three-storey office and a continuous arc between mounds.
  The [design case study](https://nzgbc.org.nz/case-studies/foodstuffs-north-island-head-office)
  describes a concrete panel end treatment, curtain glazing on the long
  elevations, steel roof and a central atrium.
* OpenStreetMap way 755813734, 23 December 2026 New Zealand extract,
  © OpenStreetMap contributors ODbL, overlaps the archived footprint
  by 99.81% intersection over union. Approach ways 755813729,
  1089394335 and 1089394337 meet the long sides near the centre.
* LINZ Auckland 2024 1 m DSM and DEM and Auckland 2024–25 aerials,
  CC BY 4.0. The 60 cm view in `detail/1_12` shows a dark cross-strip
  about 3 by 25 m at the crest. It supports a rooflight at the documented
  atrium. Panel sizes, trim, doors, colours and floor spacing remain
  estimates. No reference photos are redistributed.

## Reproducing the fit

Use Python with NumPy, rasterio, Shapely 2.1 or newer and GEOS supporting
constrained triangulation. Inputs follow the
[matched-plan replay](counted-floors.md).

```sh
node test/roof-spans.mjs
python3 scripts/auckland/roof-spans.py /path/to/ways.gz /path/to/surveys
```

Rotate into the longest edge of the signed footprint. Use all grid
centres at least 65 cm inside it. Before fitting, hold out one of three
groups of 7 m grid squares. Iterated least squares with a tightening
residual cutoff fits one quadratic across the remaining groups. At
1,424 withheld centres the median absolute error is 4.2 cm and the
95th percentile 12.9 cm. These samples are from the same survey.

The roof chords use 4 m spacing with a maximum interpolation sag of
6 mm before coordinate rounding. Vertices carry millimetre plan
coordinates and absolute NZVD2016 centimetres. Both meshes use the
same end returns, steel sheet direction, curtain heads and fascia.
Facade UVs express real floor elevations continuously across the arc.

The replay also casts paired rays through the actual meshes. Across
4,260 interior cells the mean absolute vertical errors in metres
are 1.383 to 0.047 walking, 1.383 to 0.047 at block distance and
1.387 to 0.047 packed. The fit only applies to the original source
record and packet. A changed contour or additional equipment keeps
the replacement inactive. Circulation and the ground remain untouched.

# Upper storeys above projecting wings

A roof survey can see the low eave over a garage and the high ridge
behind it. Fitting one roof to both can turn the upper windows into a
steep roof. A single straight cut also misses rooms that wrap around
the house on several sides. [Flat Bush School Road](https://bigfarts.github.io/auckland/?here=14698.2,13331.9,2.859,.106,40.31,56)
is one example. The same procedure runs on all eligible walking sheets.

## Geometry

Start from the 2024 Auckland [LINZ surface grids](roof-primary.md).
The original ground footprint and all entrance positions are retained.
Of 84,975 potentially affected dwellings, 53,047 have sufficient samples
at both levels and evidence of a step. The grid is divided into five
interleaved groups. The first three supply opposing boundaries for the
high area, using the dominant axes of the plan. Abrupt changes at the
perimeter must face the high area. Clip the high shape to the surveyed
footprint, guard against very narrow slivers and quantise the result
before comparing the models.

Fit the upper roof and up to three lower ridges in the same survey
frame. Reject a continuous pitch misread as a level change. Require
a median jump of at least 1.473 m along the observed step. Against the
previous rendered roof, mean absolute error must fall by at least
11.7 cm and 23.4% on both the fitting group and the separate fourth
group. The geometric checks leave 8,358 proposals.

The registration program checks both the original walking record and
the packed skyline span. It protects previous registrations and
independently measured coverings. It checks the complete approach,
including landing, stairs, driveway, clearance and space for upper wall
openings. The 2.262 m door clearance check uses the same minimum as the
residential room calculation. The last group of cells vetoes any fit
that increases the mean height error at that house. This eliminated 105
additional proposals. The remaining 5,683 houses on 835 sheets average
27.75 cm error over 189,489 final-group cells, down from 61.16 cm.
This group influenced selection and cannot serve as a blind accuracy
estimate.

The viewer decodes a page on demand. It issues two roof surfaces using
the same measured frame at walking and skyline distances. The lower skin
continues under the upper floor to seal its valleys. Only the exposed
upper walls have visible joinery. The inferred upper ring, setback,
window arrangement and occupied storeys remain uncertain. The geometry
describes roof elevations on the date of the flight.

## Dense return check

Use the eight 2024 [point cloud tiles](../../public/credits.txt) listed
under the upper-storey check. These come from
[Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9), distributed by OpenTopography
under CC BY 4.0. The sample includes Flat Bush and concentrations in
other parts of the region. It favours places with many accepted proposals.
Select single-return points classified as buildings at least 49 cm
inside each footprint, with at least 150 points per house. There were
379,230 points across 197 houses. Mean absolute height error fell from
63.33 cm to 34.05 cm. All 197 improved. No individual point returns
were used for selection or fitting, though both datasets are from the
same survey. These measurements say nothing about the accuracy of wall
colour or window locations.

## Reproduction

This optional offline procedure uses the viewer's walking archive,
Node, Python, NumPy, Shapely 2, Rasterio, SciPy and laspy with lazrs.
Set `SURVEY` to the directory of 198 full or masked 1 m DSM sheets from
[the pitched roof pass](roof-primary.md). Put the eight LAZ tiles in
`CLOUDS`. Keep the controls and intermediate files outside the published
viewer. The viewer reads the checked-in result directly.

```sh
OUT=screens/upper-storeys
mkdir -p "$OUT"
node scripts/auckland/roof-setback-rows.mjs > "$OUT"/houses.jsonl
python3 -B scripts/auckland/roof-setback.py "$OUT"/houses.jsonl "$SURVEY" "$OUT"/profiles.jsonl
node scripts/auckland/roof-setback-pack.mjs "$OUT"/profiles.jsonl "$OUT"/data.js "$OUT"/report.json
cmp "$OUT"/data.js src/auckland/architecture-setback-data.js
python3 -B scripts/auckland/roof-setback-control.py "$OUT"/houses.jsonl \
  "$OUT"/profiles.jsonl "$OUT"/report.json "$OUT"/check.json "$CLOUDS"/*.laz
python3 -B test/architecture-setbacks.py
node test/architecture-setbacks.mjs --all
```

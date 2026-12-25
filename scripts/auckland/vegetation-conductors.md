# Distinguishing overhead wires from tall pines

A laser can hit the same conductor along hundreds of metres. Extracting
local high points from the 2024 surface model produced rows of apparent
trees above roofs, streets, paddocks and real woodland. The correction
uses the measured height and direction of the suspended return. It does
not clear all vegetation beside utility lines.

## Reproduce

Use the local [aligned survey](street-surveys.md), NumPy, Rasterio and
OpenCV. Inputs are the packed viewer sheets and AKV2 pages, the
OpenStreetMap overhead spans already in those sheets and the LINZ DSM
and DEM. See the credits for [OpenStreetMap contributors and Auckland
elevation surveys](../../public/credits.txt). The coordinates describe
scenery only and are unsuitable for locating infrastructure.

```sh
python3 scripts/auckland/vegetation-conductors.py "$SURVEY" "$WORK"
```

Inspect `sections.csv` and `supports.csv` against the surface model, especially the widest
and most weakly supported cases. Compare `vegetation-conductor-data.js`
with the file in `src/auckland`. After review, install the regenerated
table there and run `node test/vegetation-conductors.mjs --all`.
`conductors.pages` lists pages for refreshing the horizon and season
layers. No TIFFs, scripts or network requests are used in the viewer.

## Selection

* Consider only narrow, unnamed pine-class returns at least 17 m tall
  within ten metres of a mapped major span. Require a strong height jump
  above the surrounding surface and reject a full or branching upper crown.
* Measure the highest points at 3 m intervals parallel to the mapped
  span. Fit a quadratic in absolute elevation. The central peak must
  match within 1.25 m. At least 14 other intervals must support the
  fit with five or more in each direction.
* Require clear shoulders on both sides and either an adjacent parallel
  band at similar elevation or an especially smooth, well-supported fit.
  Missing pixels provide no support.
* Check the structures at the ends of spans separately. Require a
  mapped tower precisely on the line endpoint within 2.6 m of the peak.
  The surface must show the high centre, an arm reaching at least 3 m
  on each side, clear outer edges and high returns continuing beyond
  the frame in at least 11 more metre intervals along the span.
* Match a unique resolved AKV2 base of the same encoded height and
  compatible form. Store both positions when the verge solver moved
  the base. The worker checks the original cell, height and pine class
  and protects named, inferred and referenced trees. The old horizon
  checks the resolved base in the original 2 cm grid, height and form.

The current table has 5,482 wire and 234 support returns on 197 pages.
For the wires, median support is
23 of 24 intervals. Median absolute error at the peak is 6 cm, with
28 cm mean absolute transverse spread in the median section. These are
fits to the gridded data. They do not imply survey precision of 6 cm.

## Independent checks on raw returns

The four cached Auckland point-cloud tiles covering 73 accepted wire samples
were BA31_2122 (3), BA31_3119 (20), BA31_3631 (19) and BB32_1731 (31).
Sources are the [Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) 2024 surveys, CC BY 4.0.
In each section keep non-withheld points within 6.3 m along and 3.4 m
across the span from the sample cell centre and above 70% of the
recorded tree height relative to local ground.

All 4,921 point observations across those sections were unclassified.
At each sample, 17 to 53 points follow the fitted wire height within
1.7 m. Median transverse standard deviation is 22 cm, with median
absolute height error of 13 cm. Sections can overlap. Classification
alone did not select the records.

The 234 supports have a median centre offset of 1.13 m and a median
continuation of 32 intervals. On Rangitata Place, a 36.4 m pine stood
1.3 m from the surveyed tower centre inside its steel frame. Tests
preserve the actual tower here and at a second site on BA31_3119.

The tests preserve measured conifers, nearby branching trees and
mapped whorled crowns. Coverage remains partial where the raster is
sparse, profiles are broken or the location is ambiguous. This mask
cannot supply a missing lower tree or survey an obscured garden.

# Grain storage at the MainFeeds mill

The six NZ Building Outlines on page `8_14` lie in the
[MainFeeds works](https://www.openstreetmap.org/way/849161197).
OpenStreetMap records six separate `man_made=silo`, `crop=grain` plans dated
5 June 2023. Match those to vertical walls from the
[2024 Auckland survey](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1221.laz)
and inspect [Auckland urban photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
tile BB32_1000_1221, native 512 px blocks in columns 2–4 and rows 6–7
(zero based). The elevated conveyors, cone seams and sealed apron are
visible. Perspective displaces the photographed roof centres relative
to the ground. The point cloud supplies plan positions.

| LINZ | OSM way | Measured disc / OSM intersection over union | Radius m | Rim m | Cone apex m |
| --- | --- | ---: | ---: | ---: | ---: |
| 4080412 | [832824896](https://www.openstreetmap.org/way/832824896) | 0.907 | 7.52 | 44.03 | 48.33 |
| 4079978 | [832824897](https://www.openstreetmap.org/way/832824897) | 0.821 | 7.53 | 44.00 | 48.31 |
| 4080414 | [832824898](https://www.openstreetmap.org/way/832824898) | 0.822 | 5.00 | 38.04 | 40.91 |
| 4079976 | [832824899](https://www.openstreetmap.org/way/832824899) | 0.864 | 5.02 | 38.02 | 40.89 |
| 4079972 | [832824900](https://www.openstreetmap.org/way/832824900) | 0.765 | 5.02 | 38.02 | 40.92 |
| 4079974 | [832824901](https://www.openstreetmap.org/way/832824901) | 0.775 | 5.01 | 38.03 | 40.91 |

## Measurement and assumptions

All elevations are NZVD2016. Local coordinates start at NZTM
(1765730, 5901808), with z positive south. The [wall and cone fit](silo-survey.py)
uses flight strip 2390, excluding noise classes 7 and 18. The final side bands
contain 118–538 points in 15–20 of 24 angular sectors with median radial errors
of 2.5–3.7 cm. Robust fits of roof elevation against radius yield slopes of
0.57–0.58. Low side returns, the aerial photograph and the proximity
of the measured apron support a closed barrel at grade. The bins retain the
original six IDs and datums. Each revised map outline has 24 vertices.
Five skyline records are direct and one (4080414) is a signed packed span.
The paved apron extends to the southern shed, leaving the grassy western
strip visible in the 60 cm mosaic on 8_14. The 7.5 cm photo shows a
lighter patch of about 168 m² to the east. The relative tones follow
the observations, while the materials are approximate. The loading yard
adds no road, public route, parking stall, signs or access rights.

The larger caps define a 40 m axis at about −23.34° in the viewer's x,z
coordinates. A transverse conveyor branches towards 4079174. Horizontal and
vertical strips of laser points place the platform near 48.3 m and the two
conveyor crowns at about 49.4 m and 50.5 m. Side concentrations indicate
three braced frames. The steel beam sections, individual posts and braces,
chute routes, joint spacing, colour, and obscured lower surfaces are
approximations. The sloping roofs have roughly 30 and 60 radial seams.
The large roof centres sample pale grey metal near RGB 185,196,198 in
the available photography. The imagery and source point cloud are not
distributed by the viewer.

The gallery crosses a lower roof at the south face of the mill.
In the local gallery frame the passage is 7.96–11 m along and −21.7 to
−13 m across. Strip 2390 has 144 returns at 31–34 m, none at 34–47 m,
169 at 47–51 m and none at 51–54 m. Trim the old pointed upper projection,
align the east returns to the vertical samples and carry the east corner
through the supporting deck. The registered podium, two tier heights,
original western junction with 4079176, names and ground openings are
unchanged. The former upper area of 341.5 m² becomes 302.68 m². The
envelope requires the full existing mill signature in both mesh and light.
The transfer plant is separate from the reported cone and mill heights.

## Checks

The fit uses strip 2390. The tests use separate strip 2490 from the same
survey. Both strips were inspected during site review. Wall belts include
samples up to 62 cm from each fitted radius.
The roof controls retain all cap-band elevations up to 60 cm above the
fitted apex and more than 35 cm inside the rim. Point visibility and
association are limited by the overhead equipment. A vertical ray tests
the highest drawn surface, so an actual conveyor above a lower cap can
produce a large residual.

| Mean absolute error | Controls | Common hits | Previous m | Revised m on common hits | Revised m on all hits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bin side radius | 1820 | 1820 | 0.370 | 0.056 | 0.056 |
| Walking detail | 5610 | 5610 | 4.229 | 0.271 | 0.271 |
| Intermediate | 5610 | 5609 | 4.227 | 0.271 | 0.271 |
| Coarse | 5610 | 5609 | 4.225 | 0.256 | 0.256 |
| Direct and packed skyline | 5610 | 5566 | 4.053 | 0.250 | 0.251 |
| Mill front and east upper wall | 439 | 439 | 0.585 | 0.075 | 0.075 |

The independent passage has 141, 0, 167 and 0 returns in the same height
bands. The geometry tests cover four mesh tiers, 67 reopened daylight
columns at two scales, all six blocked bin centres, twelve support contacts,
2,415 unblocked road and path probes, neighbouring wall clearance and
stale records. Original raised silos retain their own access rules.

## Sheet profiles

The [angular check](grain-seams.py) reads six native blocks of
BB32_1000_1221. Take a circle at the rim in the photographed position
and another at ground level in the surveyed position. Interpolate their
centres and radii to sample the curved wall. The measured arcs are just
the exposed sides. Remove broad illumination changes, then compare the
strength of 10 to 84 repeats around a full circle. Use separate high
and low bands, at 10–37% and 40–66% of the way down.

| Plan | Upper band | Lower band | Uprights in the model | Roof seams |
| --- | ---: | ---: | ---: | ---: |
| 4080412 | 46 | 46 | 45 | 60 |
| 4079978 | 45 | 44 | 45 | 60 |
| 4080414 | 20 | 38 | 20 | 30 |
| 4079976 | 41 | 20 | 20 | 30 |
| 4079972 | 39 | 40 | 20 | 30 |
| 4079974 | 25 | 31 | 20 | 30 |

Frequencies are rounded to integer cycles. A rib and its shadow can
give a strong second harmonic. Treat 38–41 as a possible second
harmonic of 20, based on the visible spacing on the other small
drums. One wall has neither signal and uses the same inferred framing
as the other small bins. For the caps, sample between 30% and 66%
of the distance from the apex to the rim, with limited weight for
deep shadows. The strongest roof frequencies were 60 and 30. The
phase, hidden supports, joints and cross sections are estimates.

At walking distance, align barrel vertices to the uprights. Use a
nominal horizontal corrugation of 76.2 mm pitch with 12.4 mm between
trough and crest, and a lap every twelve repeats. The shader integrates
the slope across a pixel, fades away unresolved waves and increases
roughness to retain the spread of the reflection. These dimensions,
the patina and the variation in zinc reflectance are illustrative.
The source cannot resolve the narrow folds. The sheet profile uses
the existing environment and daylight textures. The distant mesh
retains the measured radius and heights.

## Reproduction

Use Node with the project dependencies, Python with NumPy, SciPy, laspy,
lazrs, pyproj, Shapely 2 and osmium, the linked LAZ file, and the project's
23 December 2026 OpenStreetMap New Zealand PBF snapshot. Set `WORK` to an
empty directory and run from the repository root.

```sh
python3 scripts/auckland/grain-bins.py "$LAZ" "$PBF" "$WORK/bins.json" "$WORK/controls.json" "$WORK/wall.json"
node scripts/auckland/silo-register.mjs "$WORK/bins.json" "$WORK/bins.js"
cmp "$WORK/bins.js" src/auckland/architecture-grain-data.js
node test/architecture-silos.mjs - "$WORK/controls.json"
node test/grain-mill.mjs "$WORK/wall.json"
node test/high-bays.mjs
```

For the optical check use the project's native image dependencies,
including OpenCV and tifffile, and a local copy of the urban TIFF.
The WebGPU test checks the profile at 128 phases and 90 pixel widths.

```sh
python3 scripts/auckland/grain-seams.py "$WORK/bins.json" "$NATIVE/BB32_1000_1221.tiff"
node test/webgpu-validation.mjs
```

The first two mesh tests also run offline with no arguments. The first
optional argument of `architecture-silos.mjs` remains available for the
[other silo sites](silo-site.md).

The [2024 Auckland laser surveys](https://doi.org/10.5069/G9HH6H8T) by
Woolpert, supplied through LINZ by Regional Software Holdings Ltd and
Auckland Council, Auckland Council aerial photography from Aerial Surveys,
and NZ Building Outlines © Toitū Te Whenua LINZ are used under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
© OpenStreetMap contributors. Derived records in
[architecture-grain-data.js](../../src/auckland/architecture-grain-data.js)
are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

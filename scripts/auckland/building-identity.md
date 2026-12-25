# Building names and heights on adjacent plans

The old transfer looked for a building containing the integer centre of each raster bounding box. The centre of an L or a horseshoe often sits in the gap. It even sits in a different building on some corners. A second route to the same problem was to treat an original OSM way like a separate survey polygon.

[BuildingIndex](building_identity.py) keeps the original way identity when filling an uncovered plot with an OSM plan. When crossing layers it requires at least 60% overlap of **each** plan, accounting for inner rings. Two plausible candidates must differ by at least 0.12 in intersection over union. It rejects ambiguous records. The day-to-day viewer reads already published sheets, so the nine supported historical changes are recorded separately in [architecture-identity-data.js](../../src/auckland/architecture-identity-data.js).

## Evidence

The December 2026 check covered 728,666 outlines on 4,223 pages and 693,208 building and building-part ways. Of 11,444 outline IDs from OSM, 11,443 still had an original building way in this extract. The plan test passed 11,359 at 0.93 intersection over union and 0.39 m maximum Hausdorff distance. The audit also checks LINZ outlines and surfaces recovered from laser returns.

We looked for the same name, floor count or exact flat height on a different way near the historical centre. In the nine findings below, the two plans share less than 0.6% of the smaller outline. Another visible building already covers 80–100% of the source way. No smaller houses met this test. A shared count by itself proves little. The intended host, 2024 roof measurements, plan shape, way type and covered paths provide additional checks.

All heights in the last two columns are metres **above NZVD2016**. The median uses 1 m cells at least 0.43 m inside the affected plan. The model lists the height at the plan's bounding-box centre. The first two sloped verandas use a least-squares fit rejecting residuals over 3, 1.2, 0.5, 0.35 and 0.25 m in successive passes. The initial roof candidates were 1.98–7 m above ground.

| Affected outline | Source way in the wrong place | Actual host | Interior cells | Surface median | Model |
|---:|---|---:|---:|---:|---:|
| 3919398 | [894759671](https://www.openstreetmap.org/way/894759671) An An | 3919959 | 295 | 48.58 | 48.6 |
| −1097140887 | [162091772](https://www.openstreetmap.org/way/162091772) two floors | 3922250 | 365 | 70.18 | 69.8 |
| −448579563 | [162154525](https://www.openstreetmap.org/way/162154525) Naval and Family | 3922639 | 145 | 69.42 | 69.5 |
| −450283392 | [154089909](https://www.openstreetmap.org/way/154089909) Tower Centre | 3973249 | 260 | 7.54 | 9.0 |
| −871538577 | [260083816](https://www.openstreetmap.org/way/260083816) Fiore | 4985259 | 93 | 51.13 | 51.1 |
| −1323814065 | [867897491](https://www.openstreetmap.org/way/867897491) Horizon Hotel | −867897491 | 435 | 38.83 | 38.8 |
| 3797282 | [613508184](https://www.openstreetmap.org/way/613508184) The Circle | 3797280 | 399 | 26.21 | 26.3 |
| −906100281 | [264868160](https://www.openstreetmap.org/way/264868160) UniLodge | 3919906 | 123 | 64.95 | 65.0 |
| −1087118391 | [170798686](https://www.openstreetmap.org/way/170798686) ACS House | 3919587 | 337 | 53.54 | 53.5 |

The first four are open roofs over footways. For 3919398 the whole plan follows the pavement beside twenty neighbouring structures. Its measured slope rises about 8.5 m along Queen Street. The other three have explicit `building=roof` tags. The difficult case is Customs Street West. The neighbouring tower is present in the 66.2 m upper tier of 3973249. Its 62.8 m tag had also been applied to the entire thin canopy. Some 2024 terrain cells and surface cells on that path agree at an implausible 7–8 m absolute height, about four metres above the road. A separate point check found a straight edge of 30 returns at a median 8.97 m, with the middle 80% between 8.91 and 9.07 m. This supports a common 9 m top as an estimate for the open canopy. It does not measure the complete surface.

BA32_3504 has an occluded strip between the uphill and downhill footpath returns. A line fitted to 71 class-2 sidewalk returns gives a fall of 40 mm per metre. A separate 318 carriageway returns give 38 mm per metre. The [grade adjustment](../../src/auckland/terrain-customs.js) lowers only high ground across the gap and blends into the terrace behind. The mean difference from the fitted profile on three lines along the footpath falls from 1.04 m to about 1 cm. This is a fit measure. The 90th percentile residual among the 71 observations is 6.9 cm. The original way and outline must still match. Test the native, worker, 2 m and coarse terrain paths with `node test/customs-levels.mjs` and replay the cloud with `python3 scripts/auckland/customs-grade.py BA32_3504.laz` using laspy and lazrs.

[Thomas Doo Building](https://www.openstreetmap.org/way/871538577) has its own two-storey retail tag. The last four plans are low service or podium volumes. Upper contours on the narrow returns beside the ACS and UniLodge towers sampled the tower walls across their shared edges. Their measured slab surfaces remain, as does the ACS equipment unit at NZTM 1757586.6, 5919331.1. The perimeter of The Circle is level and meets the rising terrain near its south end. Its original outer profile is retained. The arrangement of rooms, individual finishes, slab supports, commercial tenant locations and underground access remain uncertain.

## Recheck

These checks are local. They do not rebuild the archive or the atlas. Use Node, Python 3 with NumPy and Shapely 2, and the dependencies of [building_ways.py](building_ways.py). The optional metre samples require rasterio and paired `dem` and `dsm` folders with the BA32_10000_0301 and BA32_10000_0401 TIFFs.

```sh
python3 scripts/auckland/building_ways.py nz.osm.pbf ways.gz
node scripts/auckland/identity-rows.mjs --before | gzip > original.jsonl.gz
python3 scripts/auckland/identity-audit.py original.jsonl.gz ways.gz --survey ELEVATION > original.json
node scripts/auckland/identity-rows.mjs | gzip > corrected.jsonl.gz
python3 scripts/auckland/identity-audit.py corrected.jsonl.gz ways.gz > corrected.json
python3 test/building-identity.py
node test/building-identities.mjs
```

The December snapshot goes from nine disjoint associations to zero. The remaining same-plan checks are review candidates, including punctuation differences and deliberate use overrides. This audit cannot rule out errors on partly overlapping plans or under name changes between survey dates. The JS test also checks the original and current metadata, rejection of changed outlines and roofs, 2,074 footway samples, walking clearance, geometry at three street detail settings and the actual skyline paths. Direct skyline copies use their original swatch. The three packed ranges for the first group can be isolated with [architecture-registration.mjs](architecture-registration.mjs) against the unmodified archive. The registry requires the original page dimensions, vertex range hash and a clear slot.

© OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), including the derived way associations. NZ Building Outlines from Toitū Te Whenua LINZ, 2024 Auckland DEM and DSM produced by Woolpert via LINZ, [2024 Auckland LiDAR points](https://doi.org/10.5069/G9HH6H8T) and Auckland Council aerial imagery under CC BY 4.0. See [credits and catalogues](../../public/credits.txt).

## Customs Street West podium

Two lower wings adjoining LINZ 3973249 occupy the gaps between the tower base and [the street canopy](https://www.openstreetmap.org/way/450283392). Their IDs −300003973249 and −301003973249 identify inferred additions in the viewer. Neither has an independent source building ID. They add one modelled and one stepped record on page `1_-2`. The existing tower footprint, height, upper contours and canopy remain separate. The joint facing the tower omits its wall. The original east canopy corner differs by 10 cm along z from the tower corner. Tracing the canopy keeps this joint within 5 cm of the tower face along its full length.

The 2024 cloud constrains the levels below. The test uses points between 1 and 18 m NZVD2016 and erodes each polygon by 15 cm to reduce edge mixing.

* West, 168.14 m². Of 475 points, 335 are class 2 with a median of 9.145 m. The terrain model treats the elevated terrace as ground. A 9.6 m top clears the uphill terrain. The covered strip behind the street canopy is partly occluded. The extent of the retail space below that slab is uncertain.
* East, 139.68 m². Of 952 points, 870 are class 6. Their 10th and 90th percentiles are 16.524 and 17.610 m. The main slab is at 16.6 m. A 58.56 m² raised area contains 420 class 6 returns with a median of 17.476 m, modelled at 17.6 m. The step boundary is approximate.

Openings, slab edges, use of interior space and glazing are estimates. No occupant or business is assigned. The new plans only register when the host and neighbour match and the expected gaps are clear. `node test/podium-additions.mjs` checks street and skyline geometry, clearance of the ground, collisions and the shared face. The point check above also validates the joints and tests intersection areas against the complete active page using Shapely 2. It requires this checkout and Node.

## Compact terrace houses

The same-plan check also finds individual two-storey homes recoded as sheds. The archive used a 32 m² cutoff before rounding the outlines to decimetres. At rebuild time, an explicitly matched house or terrace with two or three floors and at least 24 m² now keeps its use. This rule never adds a floor to an untagged plan.

Five existing plans on page `-9_5` pass additional checks. Each is a `building=terrace` with `building:levels=2` in the OSM extract, matches the source way at over 0.97 intersection over union and has one LINZ address inside. Each shares at least 7 m of wall with another home to within 15 cm. The 2024 DSM and DEM at cell centres 44 cm or more inside the archived plan give the following measurements.

| Address | OSM way | Samples | Median height above ground | Profile error before → after |
|---|---:|---:|---:|---:|
| 102D Rosier Road | 1153641151 | 20 | 6.72 m | 0.675 → 0.187 m |
| 24 Morihana Close | 1153641166 | 23 | 6.52 m | 0.110 → 0.110 m |
| 13 Morihana Close | 1153641168 | 22 | 7.34 m | 0.140 → 0.140 m |
| 5 Morihana Close | 1153641172 | 23 | 7.04 m | 0.096 → 0.096 m |
| 23 Morihana Close | 1153641178 | 20 | 7.52 m | 0.561 → 0.109 m |

At the three intermediate sites the existing pitch descriptors already place the roof correctly. Raising the original 5.2 m wall datum while reducing relative ridge rise keeps the same roof surface. At 102D a level top at 76.4 m approximates the shallow, irregular roof. At 23 a single plane slopes 21% across the short dimension, subject to edge mixing next to the taller adjoining plan. The figures are mean absolute errors against the same 108 DSM cells used for interpretation. They describe fit at those cells only. Entry positions, wall finishes and interior divisions are estimates. Nearby 86 Morihana Close stays unresolved because tree returns obscure the transition to a taller neighbour.

Use `node test/compact-terraces.mjs` to check the registered skyline, walking and overview rows, individual addresses, accessible approaches, upper glazing and preservation of the three fitted surfaces. Run `python3 scripts/auckland/compact-terraces.py ways.gz ELEVATION` with the same way extract as above and `BA31_10000_0503.tiff` in each elevation folder to replay the table. The five active plans retain their original IDs, rings and grades. One roof moves from modelled to fitted.

## Covered paths and the missing Long Bay building

Five further OSM ways have `building=roof`, `layer=1` and mapped paths below. The stored classifications include a two-storey house beside the Faculty of Arts and a one-storey house directly over a footway on Te Oneroa Way. Only the canopy projects onto those paths. No point tenants or entry records are attached to these five roof outlines. Neighbouring shop names remain with their own walls.

| OSM way | 2024 DSM cells | P10, median and P90 elevation (m NZVD2016) | Estimated top (m) |
|---|---:|---:|---:|
| [1585467823](https://www.openstreetmap.org/way/1585467823) | 77 | 19.547, 20.649, 20.688 | 19.55 / 20.66 |
| [1585467826](https://www.openstreetmap.org/way/1585467826) | 248 | 20.104, 20.177, 20.694 | 20.2 |
| [1247940237](https://www.openstreetmap.org/way/1247940237) | 107 | 23.641, 24.313, 24.976 | 24.3 |
| [437261897](https://www.openstreetmap.org/way/437261897) | 31 | 71.893, 71.963, 73.049 | 72.0 |
| [434946798](https://www.openstreetmap.org/way/434946798) | 144 | 34.763, 34.943, 35.019 | 34.9 |

A 43 cm inset reduces mixing with taller walls. Each median gives a representative elevation. Two groups of cells on the first canopy resolve a step, also visible from the street. The individual falls, supports, fittings and construction depth are uncertain. Local overlap with an adjacent building remains where the original plans meet. At ways 434946941 and 1247940244 the recorded centreline reaches the neighbouring wall. Walking tests use a parallel line 35 cm within the same 1.56 m wide path, leaving room for the player on either side.

At 89 Te Oneroa Way, the block behind the first canopy was absent from the walking and skyline meshes. [OSM way 944458570](https://www.openstreetmap.org/way/944458570) covers 529 m² and abuts the canopy for 52 m. Eight LINZ address points share the same street number. The original way identifies a building without a more specific use. [Two street photographs](retail-elevations.md) establish three floors, the brick finishes and opening pattern on three sides. The back, occupancy, shop doors and glazing details are estimates. No business name has been assigned.

A 65 cm inset leaves 461 top and ground cells. The median ground is 15.71 m above NZVD2016. A two-ridge fit aligned with the long side uses 370 surface cells. It predicts the other 91 cells with 5.7 cm median absolute error and 18.7 cm at the 90th percentile. The central equipment area is unresolved. Roof colour comes from the median of the aerial image inside a 90 cm inset. The two street views are separate from this roof-height test.

The original page inventory, canopy and skyline position stream are guarded separately. At the twenty-one interior probes, the number of near roofs, distant roofs and occupied ground locations each rises from zero to twenty-one. The four pages affected are `-1_-16`, `-1_-6`, `0_0` and `1_-1`. The added fitted roof offsets the conversion of one house roof to a level canopy.

Run `node test/building-identities.mjs` and `node test/covered-fronts.mjs` for the integrated walk, skyline, duplicate-shade and sign checks. Use `python3 scripts/auckland/covered-fronts.py ways.gz ELEVATION` with the way extract above, Pillow and SciPy. The 2024 DEM and DSM folders must contain BA31_10000_0205, BA31_10000_0305 and BA32_10000_0401 TIFFs.

## Covered paths at ground level

The source for each solid house below is a mapped `building=roof` way on layer 1. Each retains its original ID, outline, ground datum, roof swatch and packed ownership. No LINZ address points fall inside. The minimum overlap with the original OSM way is 0.975 by intersection over union. The 2024 aerial image shows a continuous thin roof in each case. Surface samples are metre cells with centres at least 43 cm inside the outline. Elevations are NZVD2016.

| Site and OSM way | Page | Cells | P10, median and P90 elevation (m) | Representation |
|---|---|---:|---|---|
| [Blockhouse Bay](https://www.openstreetmap.org/way/1379647532) | `-4_4` | 63 | 20.242, 20.313, 20.374 | Level canopy at 20.3 m along the two school buildings 1379647530 and 1379647531 |
| [Wiri](https://www.openstreetmap.org/way/1095282051) | `9_13` | 104 | 34.221, 34.319, 34.402 | Level canopy at 34.3 m adjoining hotel 812725929 |
| [Māngere](https://www.openstreetmap.org/way/1069510309) | `2_13` | 676 | 10.757, 11.611, 12.001 | Cambered airport walkway with two mapped crossings |

At the airport the curved, sloping canopy turns toward the terminal. The previous straight gable projected across the first arm and flattened the second. Seven cross-sections anchored to the mapped edges use 542 surface samples. Each specifies the elevation at either end and the rise of a parabola between them. The roof faces are triangulated in twelve strips across the width. The model keeps edge elevations above 10.23 m because extrapolation across mixed cells near the elbow would obstruct the walk. The turning end remains less certain than the straight section. The former equipment record remains on the new surface.

At 134 withheld centres the median and 90th percentile absolute differences between the old model and the 2024 DSM are 0.248 m and 0.686 m. For the new triangulated surface they are 0.065 m and 0.385 m. The grid is not independent street photography. Construction depth, visible finishes, post sizes, count and spacing remain estimates. No tenant or access right has been inferred. The first two site checks use interior probes only, without adding paths to the map.

`node test/covered-walks.mjs` compares the original 145 airport vertices with the historical owner after isolating it from the surrounding airport scenery. It checks the complete plan area, standing clearance and through movement with the actual column collision index. `node test/building-identities.mjs` also checks the packed and street surfaces. Run `python3 scripts/auckland/walkway-roofs.py ways.gz ELEVATION` as above with BA31_10000_0505, BB32_10000_0101 and BB32_10000_0103 TIFFs in the DEM and DSM folders.

### Low airport shelters on the eastern approach

OSM roof ways [868208470](https://www.openstreetmap.org/way/868208470) and [868208473](https://www.openstreetmap.org/way/868208473) align with [846618648](https://www.openstreetmap.org/way/846618648) and [846618650](https://www.openstreetmap.org/way/846618650), both tagged as covered concrete footways. The decimetre archive and OSM rings overlap at 0.9816 and 0.9696 IoU. Maximum plan separation is 7.1 cm. The original registered forms are both one-storey houses, with upper returns from a nearby tree apparently giving the latter a 5.3 m peak above grade. A third shelter, 846618642, is excluded because of a later mapped service road.

For these narrow shelters the inset is 23 cm. A robust fit measures the fall across each pair of long sides, including the change in direction at the elbow. The inferred low edge stays at least 2.05 m above the highest sampled terrain to leave headroom over the raised in-game footway. This limits the first fall more strongly than the unconstrained data suggest. The 68 mm skin, one-sided supports and knee braces are illustrative.

| Way | Fit and withheld cells | Low and high edges (m NZVD2016) | Median absolute error on withheld cells (m), before → after | P90 after (m) |
|---|---|---|---|---|
| 868208470 | 48 and 11 | 7.77 and 7.90 | 0.084 → 0.056 | 0.073 |
| 868208473 | 47 and 7 | 7.64 and 7.98 | 1.687 → 0.030 | 0.663 |

These are small samples and the second includes tree cover. The inset, measurement and comparison replay in `walkway-roofs.py`. `node test/airport-shelters.mjs` checks the historical packed positions and traces the near mesh with its installed obstacles. All 777 centreline samples pass with at least 1.97 m of clearance. A further 13,028 walkable samples across the full plan retain 1.85 m or more, including beneath the low edge. This exceeds the viewer's standing eye height of 1.67 m. These figures describe the model only. These two roofs change from modelled to fitted on page `2_13`.

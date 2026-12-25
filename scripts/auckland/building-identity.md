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

# Round storage tanks and covered reservoirs

Auckland's active outlines include water storage and process tanks drawn with ordinary shed, commercial or residential facades. This pass changes 143 existing records on 80 sheets. It adds no building IDs. Each accepted plan has an independent facility classification in OpenStreetMap, overhead colour evidence and compatible elevation samples. No runtime search for tanks runs on other buildings.

## Selection and evidence

* Fit circles to 7–110 vertices of simple, near-round outlines. Check radial deviations, angular gaps, plan aspect and area. Join by overlap to a unique closed facility way in the [23 December 2026 Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html), using projected metres in EPSG 2193. A minimum intersection-over-union of 0.56 applies. For former kinds 1 to 4 require at least 0.66 and a radius of at least 3.6 m. The 143 matches are 135 storage tanks, five covered reservoirs and three water towers. Some storage tanks have unspecified contents.
* Reject plans with conflicting names, marked entrances, garage and service records, solar equipment, other reviewed heights, broken or occupied skyline ranges or uncertain neighbouring clearances. Elevated industrial silos, Daldy and sheet 12_11 remain independent. Open water, incomplete crowns and variable-height floating roofs are outside this model. The ordinary plan still blocks movement through the tank at grade.
* Use the 2024 [Auckland Part 1](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json) and [Part 2](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-2_2024/dsm_1m/2193/collection.json) 1 m surface and corresponding terrain grids. Reserve the same interleaved fifth of the raster for all roof fitting and edge tests. For larger tanks, locate changes of height across adjacent fitting cells. Fit a robust circle using the edge midpoints and require distributed evidence in at least seven of twelve angular sectors. A high return near a cell edge often expands the apparent rooftop. Retain the source radius and move only the centre where supported by at least 35 cm displacement. The exception is the published diameter of the St Heliers tower. Smaller tanks retain their original footprint. Thirty-one centres shift and 34 large rings are regularized to the measured circles.
* Compare a level roof with a straight or quadratic radial fall, penalizing complexity and checking residuals inside and outside the lip. The inventory has 115 level roofs, 24 cones and four shallow domes. Small roofs use a median level because few cells remain clear of the rim. Diameter ranges from 3.30 to 80.36 m. The procedure estimates roof surface heights. Caps and thin rims can project slightly above these values.
* Use the 60 cm sheet mosaic derived from [Auckland urban aerial imagery 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) to exclude shadow, vegetation and mixed or indistinct surfaces. Median interior RGB informs roof colour. Side colours, material finish, the number of joints and seam widths are estimates. No source imagery is embedded. No new access rights or route connections are inferred.

## Cross-checks and limitations

| Existing plan | Independent evidence and model |
| --- | --- |
| 3940644, Waimarie Street, 8_-1 | [Auckland Libraries, Ōrākei Sites of Significance, p. 101](https://kura.aucklandlibraries.govt.nz/digital/api/collection/localhistory/id/8970/download#page=1) documents the 1936 St Heliers tower, plastered reinforced concrete, a flat lid, 11.6 m top diameter and 16.5 m nominal height. The 2024 surface is at 72.29 m NZVD2016. The retained base datum gives 15.69 m above grade. The 38 edge transitions in 12 sectors place its centre 1.90 m east and 1.97 m north of the prior centre. The ledge and side tone are approximate. |
| 3857361, Pine Hill, -1_-12 | [Cassidy Construction's 2016 upgrade](https://www.cassidy.co.nz/portfolio/pinehill-reservoir-upgrade) replaced an earlier concrete dome with a steel-framed roof. The modern survey supports a shallow cone about 1.5 m above its lip on this approximately 30 m diameter tank. |
| 3911893, Pupuke Road, -2_-6 and 3726169, Waitakere View Road, -9_4 | The roughly 57 m diameter roofs have about 3 m of curvature. The separate dome fits have median absolute deviations of 2 and 3 cm on 1,997 and 1,963 training cells respectively. The survey supports curvature on both sites. |
| 4159850, 4159852, 4159854, 4159856 and 4159858, Wiri, 6_14 and 7_14 | Five fixed roofs rise about 2.5 m above the lip. The [2024 terminal aerial view](https://www.wosl.co.nz/wp-content/uploads/2025/01/M-836-Self-Pickup-Customers-v2.0.pdf#page=7) provides context for the pale finish. The project mosaic and training returns on each cap show two separated raised fittings. On 4159858, a previous 8.4 m square block covered much of the cone. Of 38 fitting cells within 4 m of the peak, 33 follow the cone and the other five form two small groups. Replace that single block only after checking its full source stamp. The observed elevations and offsets set the smaller fittings. Their outlines and widths are estimates. |
| 5359774, Runciman Road, 14_30 | The 80 m roof has a fall of less than a metre. The 193 edge transitions cover all 12 angular sectors. Only the portion covered by the sheet photo informs its colour. |

The [review table](tank-references.json) lists the sheet, plan ID, OSM way ID, intersection-over-union, number of interior fitting cells, median absolute residual in metres, fraction of clear exterior cells, median colour spread and fraction of distinct edge pixels. For larger roofs the last four values are apparent edge expansion in metres, edge transitions, occupied angular sectors and median edge deviation in metres. The [runtime table](../../src/auckland/architecture-tank-data.js) stores only source and replacement checks, local centres, radii and roof elevations in centimetres, profile, colour, fitted exceptions and packed skyline registration.

## Reproduction

Use the unmodified archive, the matching OpenStreetMap extract and the [2024 terrain and surface cache](street-surveys.md) with paired TIFF names under `dem` and `dsm`. The Python environment needs NumPy, SciPy, rasterio, Shapely 2, pyproj, osmium and Pillow, plus the imports of `roof-wing.py` and `replacement_sites.py`. Run at repository root. Outputs stay under `WORK`. The script disables existing tank pages while reading their predecessors.

```sh
mkdir -p "$WORK"
node scripts/auckland/tank-register.mjs inventory "$WORK"
PYTHONPATH=scripts/auckland python3 scripts/auckland/tank-survey.py "$WORK" "$SURVEY" --pbf "$PBF"
node scripts/auckland/tank-register.mjs register "$WORK"
cmp "$WORK/architecture-tank-data.js" src/auckland/architecture-tank-data.js
cmp "$WORK/tank-references.json" scripts/auckland/tank-references.json
node test/architecture-tanks.mjs
node test/architecture-tanks.mjs "$WORK/tank-fits.json" --training
node test/architecture-tanks.mjs "$WORK/tank-fits.json"
node test/architecture-silos.mjs
```

The normal replay starts from the frozen IDs. To investigate additional cases, use `all` in place of `inventory` and `discover` in place of `register`. These broader modes produce candidates that require review of neighbouring footprints, walking clearance, existing registration and training rays before use. Five plans in the initial trial were reserved by prior work or guards. Eight failed the neighbouring wall check. Regenerate the [outline atlas](outline-audit.md) with updated geometry.

## Held cells

These checks measure agreement with withheld returns from the same survey acquisition. The grids also informed the original models and the initial inventory. They are not independent site visits. Rays target cells inside both the old and new roofs, set back 40 cm from the closest circumference. The test uses the actual walking meshes and the decoded, quantized AKV2 replacements. It checks every revised ray for a finite hit and compares mean absolute errors on common hits.

| Mesh | Common rays | Earlier | Revised |
| --- | ---: | ---: | ---: |
| Walking level 0 | 4,093 | 28.31 cm | 5.06 cm |
| Walking level 1 | 4,092 | 28.12 cm | 4.86 cm |
| Walking level 2 | 4,092 | 28.12 cm | 5.62 cm |
| Skyline | 3,961 | 27.85 cm | 5.61 cm |

The 42 existing skyline replacements require exact vertex counts, range lengths, position checksums and no intervening registrations. The 101 small tanks keep the original omission from the distant layer. In a separate edge check on 2,369 reserved cells near either circumference, the number of high/low disagreements falls from 473 to 366 at the nominal radii and from 442 to 225 with a common half-cell expansion. The geometry test also checks ground contact, blocked centres, 96 samples against neighbouring plans per tank, 876 road samples and stale-record rejection.

## Visible services and paved ground

The following geometric refinements use 7.5 cm [Auckland urban imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) and the surface grid. The table identifies individual 512 px blocks as zero-based column and row in [Native.chip](architecture-appearance.py). The wider yard traces use the 60 cm mosaic. These observations give a visible outline. They do not establish the current operation or public accessibility of any site.

| Site | Native imagery | Measured evidence and approximations |
| --- | --- | --- |
| [Sunhill Road, Glen Eden, designation 9325](https://unitaryplan.aucklandcouncil.govt.nz/images/Auckland%20Unitary%20Plan%20Operative/Chapter%20K%20Designations/Watercare%20Services%20Ltd.pdf#page=2) | BA31_1000_4430 columns 9–10 rows 7–8 and 9,9 | The western edge faces Waitakere View Road. Its fence line, pale boulders and darker apron curve toward the northwest corner. The photo and raised returns support a small hatch and ladder on this face. The previous warehouse doors and three forecourt drives have no corresponding marks on the image. |
| [Pupuke Road, Hillcrest, designation 9302](https://unitaryplan.aucklandcouncil.govt.nz/images/Auckland%20Unitary%20Plan%20Operative/Chapter%20K%20Designations/Watercare%20Services%20Ltd.pdf#page=15) | BA31_1000_2948 blocks 5,0 and 5,1 and 6,1 | Radial dark strips have twice the frequency beyond a pale ring at roughly 15 m. Their angular spacing gives about 54 inner and 108 outer strips. The eastern concrete apron and roadside cabinets are also visible. The wire fence stops short of the adjacent mapped footpath and drive. |
| St Heliers | BA32_1000_3622 blocks 11,14 and 11,15 | A flat cover carries a raised hatch, perimeter guard and clusters of light panels. Returns at the west rim reach about 1.7 m above the lid. The narrow paths and east apron follow the visible paved ground. |
| Pine Hill | BA31_1000_1848 columns 8–9 row 8 | Eight metal planes converge above the cylindrical body. The model follows the measured corners, with the first about 16 degrees clockwise from east. A raised west-side hatch and short sections of paving follow independent height and photo evidence. |
| Wiri | BB32_1000_1118 columns 6–8 row 3 and blocks 7,4 and 8,2 | A continuous sealed surface surrounds the tanks, with light linear strips and raised edges. The two sheet masks meet at x = 8400 m. The service stairs follow the rise in the 1 m exterior height samples over arcs of roughly 82 degrees, with opposite handedness on the two eastern cylinders. The top guards, concentric roof seams and raised fittings use the aerial patterns. |

The fence, hatch and service hardware heights and the individual stair treads, clips, joint patterns, bracket sizes, rock shapes and finishes are approximations. Stairs and roof furniture are visual details. Ground obstacles cover only the relevant footprints at walking height. The ground masks introduce neither parking bays nor routes. The source units, reservations, titles and published outline IDs are unchanged.

`node test/architecture-tank-works.mjs` checks the thirteen masks for the nine structures in the walking layer and the distant road painter. It checks the three local detail levels for finite geometry, obstacle consistency and clearance at 7,065 samples along surrounding roads and mapped paths. The original table above records the volume fit before the detail review. On the same ray samples with the added geometry, walking errors are 5.01, 4.81 and 5.49 cm and the skyline error is 5.61 cm. This second run is a regression check, since the detail pass also inspected the surrounding surface grid.

## Attribution

NZ Building Outlines © Toitū Te Whenua Land Information New Zealand. Auckland Council urban photography by Aerial Surveys via LINZ. Auckland Part 1 and Part 2 LiDAR by Woolpert via LINZ, © Regional Software Holdings Limited and Auckland Council. These sources are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). OpenStreetMap data © OpenStreetMap contributors. The derived records are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

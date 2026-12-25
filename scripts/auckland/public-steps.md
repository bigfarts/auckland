# Public concrete stairs

The viewer places 31 flights on 19 sheets, plus the broad stepped court at Long Bay. The walking surface, concrete treads and rails use the same offsets. The rest of the footway stays in place. The fitting tools run offline and the viewer loads only the small [table of heights and dimensions](../../src/auckland/streetscape-public-step-data.js).

## Straight flights

The [New Zealand extract](renewed-sites.md) from Geofabrik supplies the public step ways and surface tags, © OpenStreetMap contributors, ODbL. The [2024 Auckland ground and surface models](street-surveys.md) are © Regional Software Holdings Limited via LINZ, CC BY 4.0.

* The [first pass](public-steps.py) accepts straight concrete step ways inside one sheet with ordinary ground access. It rejects mapped ramps, elevated passages, tunnels, conflicting inclines and restricted access. Three samples across the way at intervals of at most 29 cm test the grade and surface clearance. These samples interpolate the 1 m grids and cannot resolve individual risers.
* Of 176 candidates with a rising run, 31 fit the [second pass](public-steps.mjs). It tests both resolutions of the supporting ground mesh, excluding buildings, nearby road conflicts, measured tree trunks and retaining cuts. It checks the underside of each tread at five offsets across the flight and along its run, using intervals of at most 8.7 cm. Both ends must meet the approach grade. The fit can retain up to 35 cm of adjacent flat paving at either end.
* [Way 861215273](https://www.openstreetmap.org/way/861215273) has six mapped steps. The other 30 counts are estimates from the measured rise and run. The 158 fitted treads include six flights tagged with handrails. Those tags omit the layout, so the model places rails at the sides and keeps the middle clear. Finishes, widths, profile details and rail dimensions are approximate.
* A changed way type, width, flags or polyline, or a duplicate way in the sheet, releases the profile. There is no change to the measured ground on these 31 flights. The first tread height is in millimetres above NZVD2016 before the standard 132 mm paving offset. The sign of the count selects the uphill direction along the archived line.

## Te Oneroa Way

[Way 775440809](https://www.openstreetmap.org/way/775440809) runs along the passage between shops at Long Bay Village Centre. The [Architectus plan](https://architectus.co.nz/wp-content/uploads/2021/05/Long-Bay-Plans2-2400x1352.jpg) and [street photograph](https://architectus.co.nz/wp-content/uploads/2021/05/AP8119_20_21-1-1536x1129.jpg) on the [project page](https://architectus.co.nz/work/long-bay-village-centre-2/) show the inset arcade, handrails, window return, seating and planting. They are visual references only. The [shop survey](retail-returns.md) covers the adjoining paving and the Auckland Council aerials.

The Auckland 2024 [point cloud BA31 1149](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_1149.laz) from Woolpert via LINZ and OpenTopography, CC BY 4.0, supplies the ground levels. Take the lower end of the way at NZTM2000 E1755518.35 N5938661.40 as the origin. Let `u` follow the unit vector along the way towards the upper court, given by the displacement (−13.55, −1.10) in easting and northing. Let `v` increase perpendicularly towards the seats. All distances and elevations below are metres.

| Region | Range of u | Range of v | Height band | Returns | Fitted elevation |
| --- | --- | --- | --- | ---: | --- |
| Street crossing | −0.95 to 0 | −4.10 to 2 | 13 to 16 | 35 | 14.341 + 0.08165 v |
| Walking flight | 0.10 to 4.13 | −4.30 to −0.38 | 14.39 to 17 | 58 | 14.002 + 0.47652 u |
| Landing | 4.75 to 9 | −4.10 to 2 | 15 to 16.25 | 61 | 16.121 mean |

The measured rise covers just the first part of the 13.59 m passage. The model fits 15 parallel treads at 302 mm spacing and 145 mm rise. Street crossfall covers some lower nosings towards the seats. Five higher tiers are seats and block walking. The northern ground floor is set back 3.93 m beneath the retained upper outline. Only this site adjusts the supporting mesh, with the correction tapering out at the edge of the court. Ground returns under the upper wall, the plan and the photograph guide the arcade opening. Exact tread count, soffit level, cladding, lighting, tactile strips and small plants are reconstructed. The [court guard](../../src/auckland/architecture-court-flight.js) checks both buildings and the footway before applying the change.

## Verification

Use the dated PBF linked above and the shared survey directory. The Python pass uses osmium, NumPy, Rasterio, Pillow and Shapely. Set `WORK` to an existing scratch directory. Run from the project root.

```sh
OSMIUM_POOL_THREADS=1 python3 scripts/auckland/public-steps.py "$PBF" "$SURVEY" "$WORK/measured.json"
node scripts/auckland/public-steps.mjs "$WORK/measured.json" "$WORK/steps.js"
cmp "$WORK/steps.js" src/auckland/streetscape-public-step-data.js
node test/public-steps.mjs
node test/customer-courts.mjs
```

The [walking test](../../test/public-steps.mjs) samples three routes per straight flight and eight through the shop court, uphill and downhill. It checks 18,046 positions against the streamed collision and floor queries including approaches. The largest vertical change between consecutive samples 5 cm apart was 19.75 cm. The test also verifies both mesh resolutions, stale profiles, rail and seat collisions and clearance beneath the arcade. The simulation does not establish actual accessibility or current public access.

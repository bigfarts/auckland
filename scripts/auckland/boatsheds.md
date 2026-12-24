# Ngāpipi Road boatsheds at Ōrākei

## What was observed

Each of the 17 LINZ plans retains its original identifier, boundary and collision footprint. The corresponding OSM polygons all record `building=boathouse` and a cream wall colour (`#e8ded1`). The prior viewer put domestic façades across the water, including two flat roofs and an 8.5 m hip at the southern end. The viewer uses the mapped use and roof survey for the short gable ends, closed doors, timber supports and roof profile. The public shared path remains on the road side.

The table uses north-to-south order on the ground. It does **not** give property or door numbers. Skylight stations, contrasting panels, shutters, guards and piling types are visual estimates. A grey strip may be translucent sheeting, replacement iron or weathering. Exact paint, dimensions under the roof edge and the state of individual doors vary between observations.

| Order | Bay and street appearance | Water access |
| --- | --- | --- |
| 1–3 | Light walls, olive and deeper green doors. The first two have dark lights in short and long groups. The third has a plain roof. | The transverse landing at 3 joins a trussed gangway and a pale pontoon with dark, white-capped piles. |
| 4–6 | Pale aqua roof bands, narrow skylights at 4. Wider pale strips at 5 and 6. The sixth has dark divided green doors over a slatted apron. | Slips, a railed timber finger between 4 and 5, then the long narrow pontoon near 6. |
| 7–9 | Rust stripes and an apex vent at 7. Pale panels, king post and finial at 8, offset paired street doors and a meter. Charcoal roller door and dark roof bands at 9. | Narrow descending timber finger by 7 with pairs of weathered posts. Short platform at 8. |
| 10–11 | Oxidised side panels, darker vent and green door at 10. A shorter, lower structure with silver alternating sheet panels and a lower threshold at 11. | Metal triangular bracing and paired mooring posts on the floating pad at 10. Slip at 11. |
| 12–14 | White trim, gable braces, offset road doors and small divided window at 12. Roller and narrow person door beside it at 13. Plain darker pitch at 14. | A timber landing with a long railed finger, shorter returns and slips. |
| 15–17 | Wider, shallow pitch over weathered grey boards at 15. Narrow light panels at 16. Two small dark rooflight groups over the last gate. | Short loading platform at 15. The 2024 view shows an outer floating pad and gangway beyond the old ramp at 16. The last deck has a rail. |

The sheet carries five private slipways as service roads leading to the water. Their old pavement is suppressed only on a complete, matching group of buildings and exact road records. Four are rendered as sloping slipways and one as the newer southern landing. Dock placement separately checks the five old pier rings, elevations, prior use and absence of competing structures. Four pier locations remain. The former pier opposite the fourth gable is absent in the aerial and the recent views. Relative deck elevations are estimated for the viewer's fixed 0.271 m tide. Weathering, individual fasteners, truss proportions, shutter widths, unobserved street gates and parts of the landing layout are illustrative. No ownership, public right of access or current navigability is inferred.

## Sources

* [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) © Toitū Te Whenua Land Information New Zealand, CC BY 4.0. The application stores the original plans in decimetres relative to walking page `4_-1`.
* [Auckland Part 1, 2024 DSM](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json) © Regional Software Holdings Limited, CC BY 4.0. Woolpert via LINZ, tile `BA32_10000_0402`, EPSG 2193 and NZVD2016.
* [Auckland 7.5 cm Urban Aerial Photos 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council, CC BY 4.0, Aerial Surveys via LINZ, tile `BA32_1000_3711`. Roof strips, pontoon outlines, pier positions and associated ramps are interpreted from the image.
* [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, New Zealand Geofabrik extract 2026-12-23. Converted rows, way IDs and checks in `src/auckland/coastal-boatshed-data.js`, `coastal-boatshed-plan.js` and `coastal-boatshed-piers.js` are available under ODbL 1.0. The public path is way 1208003096.
* Opposing views in New Zealand Sotheby's International Realty listings [REM10467](https://www.nzsothebysrealty.com/property/listing/REM10467/boatshed-81-ngapipi-road-orakei), [REM10107](https://www.nzsothebysrealty.com/property/listing/REM10107/boatshed-14-1-ngapipi-road-orakei), [REM10112](https://www.nzsothebysrealty.com/property/listing/REM10112/boatshed-18-ngapipi-road-orakei) and [NZE11315](https://www.nzsothebysrealty.com/property/listing/NZE11315/boatshed-191-ngapipi-road-orakei). Specific street and bay details in [Drawphoto](https://www.drawphoto.co.nz/projects/boat-shed-ngapipi-road-orakei/) and [Bayleys via OneRoof](https://www.oneroof.co.nz/property/auckland/orakei/11-1-ngapipi-road/ptuOX), including the [Spotlight Studio street view](https://images.squarespace-cdn.com/content/v1/677aea6c168fdc564aac76da/ce6ed857-9de3-4815-ae59-4bc87ec15c12/SP25061_Shed%2B11-1%2BNgapipi%2BRoad_Bayleys%2BPoint%2BChev-31.jpg?format=1000w). Consulted for visual facts only. These third-party photographs remain copyright their owners and are not included or used as textures.

The road views show sealed aprons between the sheds and the shared path. Each road-facing threshold extends to the nearest segment of the recorded path, including the extra short return at the bend. The eleventh shed is recessed. On its centreline the 2024 surface grid at 0.9, 2.1, 3.3 and 4.5 m from the road-facing wall reads 1.92, 2.12, 2.44 and 2.72 m above datum. The bare-earth grid agrees to within 12 cm and the 7.5 cm photo shows a continuous dark strip joining the path. The longer sealed approach follows this slope. The short threshold lip, finish and exact join under the eave remain inferred. Changes to the path or building outline invalidate the corresponding fit.

## Reproduction

Run from the project root with Node, NumPy and Rasterio. The DSM filename is the local copy of the 1 m surface tile.

```sh
python3 scripts/auckland/boatshed-roofs.py /cache/BA32_10000_0402.tiff --check
node test/boatsheds.mjs
node test/boatshed-landings.mjs
node test/house-wall-tags.mjs
node test/harbour.mjs
node test/terrain-wharves.mjs
```

The fit reserves one in five projected cells before estimating the ridge offsets, eave and crest of each roof. It searches 10 cm intervals for the two ridge stations, rejects outliers and uses a small centre bias. The eaves lie between 4.25 and 6.04 m and the ridges between 5.49 and 6.76 m above datum. The independent check samples the rendered triangle heights after centimetre rounding and cutting the sheets around rooflights. Across 329 withheld cells the median absolute vertical error is 4.4 cm and the 90th percentile is 14 cm. These are comparisons with the same survey at held-out locations. They do not measure absolute building accuracy. Without `--check` the helper updates the fitted roof parameters.

The tests replay the original archived skyline and confirm that every replaced triangle is inactive, every replacement vertex has the same position, cell, colour and texture coordinates as the direct model, and neither obsolete nor conflicting sources override a changed registration. Tests also check projected roof coverage at all walking detail levels, the shared path in three tracks, sloping landing heights from rendered vertices, and separation of decks from each other and the buildings.

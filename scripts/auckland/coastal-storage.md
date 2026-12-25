# Low boat storage on land

Three low waterfront blocks at Queens Parade and Old Lake Road received the default single-storey house shell in the original archive. Keep their exact ground plan and replace the inferred 5 m roofs, residential frontage and domestic openings. Two roofs have one fall. The bent block has three connected sheets with two visible diagonal junctions. The five planes come from the surveyed surface and the roof tint comes from the aerial. Wall finish and trim are estimates. The aerial does not establish the number, position or type of doors. No new yard, route, gate or address is assumed.

## Evidence and selection

The source plans are [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/). The [2024 surface and ground grids](street-surveys.md) and [2024 urban orthophotography](https://data.linz.govt.nz/layer/121752/) are from Auckland Council and Toitū Te Whenua Land Information New Zealand, CC BY 4.0. Coordinates are NZTM2000 and elevations are NZVD2016. The separate building-use attribution is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, via the [Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html) dated 23 December 2026. Use associations are listed here and in the open check script. No names or personal data enter the fit.

| Plan | OpenStreetMap amenity | Plan overlap by intersection over union | Interior grid returns used | Held | Roof rise per metre |
| --- | --- | ---: | ---: | ---: | ---: |
| 3900859 | [way 610567313](https://www.openstreetmap.org/way/610567313) | 0.853 | 125 of 125 | 31 | 7.4 cm |
| 3832049 | [way 339848956](https://www.openstreetmap.org/way/339848956) | 0.941 | 289 of 289 | 74 | 3.8 to 4.1 cm |
| 3832053 | [way 339848709](https://www.openstreetmap.org/way/339848709) | 0.889 | 159 of 168 | 40 | 3.9 cm |

The search started with 8,767 positive class 1 or 2 outlines carrying the 3.2 m / 5 m pair. Of the 8,602 with matching laser records, 263 had a surface median more than 1.40 m and less than 2.64 m above the archive datum. A low median alone is insufficient. Mixed developments, changes in ground level, pools, vegetation and stale outlines can have the same signature. This small reviewed set has a direct `amenity=boat_storage` match on the individual mapped building and a continuous low roof visible in the orthophoto. The three registrations require an exact unmodified class 1 row without any independent entrance survey, address on the site, named shell, fitted roof, vehicle access assignment or prior skyline correction. The association is specific to those templates.

Use 1 m cell centres at least 68 cm inside the plan. Nine high returns on 3832053 lie under tree cover. Exclude returns over 3 m and require over 85% continuous low support. Sample native colour at the matching centres, using a median after shadow rejection and the normal roof calibration. Native cells used are within tiles BA32_1000_3308 and BA32_1000_3110. The bent block's mitres follow the visible re-entrant corners. Constrain each group of four vertices to a plane and fit all its vertex heights jointly so adjoining edges agree. Round the result to millimetres for storage and retain an integer decimetre envelope for survey interchange. Reject weak support, high residuals or any failed plane.

Hold one in four cells out of fitting. On those 145 cells, mean absolute height discrepancy fell from 2.478 m to 0.016 m on the walking mesh and 2.481 m to 0.016 m on the packed skyline. The checks cast vertical rays into the drawn geometry at the same cell centres. These samples share the same gridded acquisition and enter the acceptance thresholds. Error here describes agreement with that surface in this selected set. It does not imply centimetre accuracy in the real world.

## Offline replay

Use Node and Python 3 with NumPy, Shapely 2, pyosmium, pyproj, rasterio, tifffile, OpenCV and the [appearance dependencies](architecture-native.md). Supply the local survey root containing `dsm` and `dem`, the New Zealand PBF and one or more directories containing the two native TIFFs or their cached byte ranges. Default commands check the installed registration without writing to application files.

```sh
work=$(mktemp -d)
node --single-threaded scripts/auckland/outline-rows.mjs > "$work/pages.jsonl"
python3 scripts/auckland/coastal-storage.py "$work" "$SURVEY" "$PBF" "$NATIVE" > "$work/fit"
node --single-threaded scripts/auckland/coastal-storage.mjs --check < "$work/fit"
node test/coastal-storage.mjs
node test/boatsheds.mjs
```

The generator without `--check` writes the compact inventory. Before integrating a changed plan, repeat the separate review of footprint, use, surroundings, tree returns, addresses and visible roof seams. Any conflicting source evidence requires a new decision.

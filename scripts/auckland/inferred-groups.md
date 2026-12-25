# Roofs meeting at a single grid point

The original 1 m infill pass can follow a roof out along a fence, tree or carport and continue onto a different roof. This review started with repeated interior vertices on otherwise unsupported inferred plans. A neck in a raster mask does not establish either a party wall or a separation.

Using the [Auckland 2024–25 aerial survey](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at the viewer's 60 cm resolution, the [2024 elevation grids](outline-audit.md) and the mapped addresses, 35 joined or self-touching plans on 23 sheets now describe 116 building envelopes. An envelope can contain a pair of attached dwellings or a continuous terrace. The plan remains an inference. Shadow, overhangs and gaps narrower than a metre limit these traces. Occupancy, door and window positions, cladding, fences and small attached shelters are not established by this evidence.

The first 28 are self-touching contours. Seven neighbouring contours at Takanini and Whenuapai were topologically valid but ran across visible building separations. For example Nganui Avenue had a single commercial model spanning eleven houses and another spanning the houses on both sides of a series of rear gardens. The break between roof masses, address spacing and the aerial image support the revised groups. A continuous roof containing multiple addresses remains one volume where a shared wall is likely.

## Reading the controls

The JSON file records the original inferred ID and sheet, a local origin in metres, a clockwise angle from east and roof displacement per metre above terrain for sampling the photo. A zero displacement is used where the flight direction is unclear. The homes list contains storeys, use (1 house or 2 attached) and a rectangle or a polygon in local metres. Boundaries are visually traced just inside visible roof edges and checked against neighbouring outlines, mapped approaches and the surface grid. An original survey signature includes the old base and ring, full and bare pitch signatures, original roof colour and nearby inventory within 3 m of the complete edit.

The fitter uses the median DEM elevation and compares flat, hip, gable and single-plane forms against absolute DSM elevations. A steep ridge can meet a lower, flatter apron. Unverified secondary structures are left out. One-metre cell centres inset by 65 cm supply height samples. The fit uses local integer cells where (x + 3z) mod 5 is less than four. Group four checks the final renderer at different cells of the same survey. The roof choices and traces were reviewed on the same imagery and DSM. These checks cannot estimate accuracy on unseen properties.

* 18,064 of 18,156 interior cell centres rise at least 1.75 m above terrain. That includes all interior cells before the inset. Height alone would also admit trees.
* At 2,644 check cells shared by the old and new interiors, mean absolute surface height error falls from 0.749 to 0.183 m. Across all 2,885 new check cells the error is 0.192 m. The check evaluates the renderer's wall and pitch function before small hardware or trim.
* Archive slots stay fixed. A group replaces one verified historical ID in place, then appends the remaining children. Their IDs are the signed source ID minus one trillion times the sibling number. Both live contours and neighbouring buildings, addresses and streets are checked. The separate AKV2 archive receives the whole group under one exact historical span. It rejects prior occupants and changed vertex coordinates.

## Reproduction

Run from the repository root with the Auckland 1 m DSM and DEM tile cache used for the atlas. The two output JSON files and generated JavaScript can be written to any working directory. No runtime raster library or build step is needed.

```sh
WORK=screens/check-groups
mkdir -p "$WORK"
python3 scripts/auckland/inferred-groups.py screens/survey25 scripts/auckland/inferred-groups.json "$WORK/fit.json" "$WORK/check.json"
node scripts/auckland/inferred-groups.mjs "$WORK/fit.json" "$WORK/generated.js"
cmp "$WORK/generated.js" src/auckland/architecture-inferred-groups-data.js
node test/inferred-groups.mjs "$WORK/check.json"
```

The test runs without the optional JSON for the ordinary geometry checks. It checks changed survey guards, missing roof input, overlapping AKV2 spans, owner and vertex agreement between direct and packed models, original slot order, neighbouring approaches, near and packed tree stems, collisions and finite geometry at all three walking detail levels.

Derived from Auckland Council survey imagery and elevation via LINZ under CC BY 4.0 and © OpenStreetMap contributors under ODbL. See [credits](../../public/credits.txt).

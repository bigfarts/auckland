# Roofs meeting at a single grid point

The original 1 m infill pass can follow a roof out along a fence, tree or carport and continue onto a different roof. This review started with repeated interior vertices on otherwise unsupported inferred plans. A neck in a raster mask does not establish either a party wall or a separation.

Using the [Auckland 2024–25 aerial survey](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at the viewer's 60 cm resolution, the [2024 elevation grids](outline-audit.md) and the mapped addresses, 68 joined or self-touching plans on 32 sheets now describe 490 building envelopes. An envelope can contain a pair of attached dwellings or a continuous terrace. The plan remains an inference. Shadow, overhangs and gaps narrower than a metre limit these traces. Occupancy, door and window positions, cladding, fences and small attached shelters are not established by this evidence.

The first 28 are self-touching contours. Seven neighbouring contours at Takanini and Whenuapai were topologically valid but ran across visible building separations. For example Nganui Avenue had a single commercial model spanning eleven houses and another spanning the houses on both sides of a series of rear gardens. The break between roof masses, address spacing and the aerial image support the revised groups. A continuous roof containing multiple addresses remains one volume where a shared wall is likely.

A second review looked for long inferred buildings with at least six street addresses. Eight former commercial blocks in Takanini and Kumeū now describe 111 residential envelopes. The 137 address points inside those original contours remain covered, and two more sit inside a measured corner roof. Each of these 139 points belongs to exactly one new envelope. This is a check against the same address data used during tracing. It does not establish a dwelling count.

At Babina Avenue the three parallel roof crests over a terrace of four addresses have a continuous lower roof between them. They use the measured multi-ridge representation. At some sites, single-storey additions or ongoing construction appear more extensive in the photograph than the height grid supports. The model follows the supported main mass. This is visible at the small roofs near the ends of the Adlam Lane and Babina Avenue groups.

Eleven further commercial blocks around Earlywood Road and Kuaka Drive at Takanini became 119 residential envelopes. On Kuaka Drive and Kapowai Boulevard there are broad hipped roofs, pairs of repeated narrow ridges and single end houses. The traces preserve likely duplexes. A dark valley between parallel ridges alone does not establish a passage between buildings. All 147 address points inside the revised groups have a single owner.

A review of eleven long residential rows in Flat Bush, Ōpaheke and Takanini found 108 distinct main roofs. These include the sloping site on Koromeke Street, the opposite Uru Drive houses, and the single-storey rows on Archibald Lane and Farranfore Road. The original contours held 108 address points. Each of the 109 covered after tracing falls in one envelope. At Paripari Street the survey supports a main roof missed at number 3. Two addresses on the Matahae Drive corner fall on the same roof, which remains a single envelope. The outlines follow the principal storeys where lower additions are ambiguous.

## Existing solar arrays

Three further groups around Tarras Road, Vinistra Road and Dida Park Drive in Kumeū have 36 residential envelopes and four mapped photovoltaic arrays. The house carrying the panels retains the original ID. The panel positions, directions, dimensions and module counts stay fixed. As with other groups, a small part of a house can show up in the photograph but lack height support. This affects the outer wing near the end of Tarras Road.

The optional arrays field contains a base64 copy of the [solar packet](architecture-solar.mjs) after its ID delta, starting with the old solar signature and count. The fitter uses training cells inside or up to 40 cm beyond those rectangle edges to estimate the common cross-roof gradient. There must be at least ten cells and the average absolute residual must be under 10 cm. It tries combinations of eave height, ridge offset and hip length that keep every module on a single plane. The generator verifies the old signature and decoded placements before recording expected support heights over the new base.

The viewer checks the sheet, ID, exact original packet and replacement solar signature. An unchanged old building still uses its original packet. A mismatched handoff receives no array. The solar test checks both versions against the actual street and packed roof surfaces, including changed source stamps, changed panel coordinates, changed outlines and the original and replacement owners.

## Gaps in survey coverage

In a review of 107 large, unlabelled candidate groups with at least six addresses, nine had incomplete or absent 1 m elevation coverage. A continuous outline and street numbers alone are insufficient to reconstruct those buildings. They are outside the corrections above. Counts below describe only the reviewed groups.

| Area | Sheet | Groups | Address points | Elevation coverage |
| --- | --- | ---: | ---: | --- |
| Ramarama, around John Main Drive, Waharau Lane, Pekepeke Lane, Sierra Way and Talus Drive | 15_26 | 6 | 82 | No valid cells at these groups |
| Wainui, Paparahi Place | -7_-26 | 1 | 12 | No valid cells at this group |
| Takanini, Sapwood Crescent | 14_17 | 2 | 32 | 2,400 of 4,497 and 1,580 of 3,243 original interior cell centres |

## Reading the controls

The JSON file records the original inferred ID and sheet, a local origin in metres, a clockwise angle from east and roof displacement per metre above terrain for sampling the photo. A zero displacement is used where the flight direction is unclear. The homes list contains storeys, use (1 house or 2 attached) and a rectangle or a polygon in local metres. Boundaries are visually traced just inside visible roof edges and checked against neighbouring outlines, mapped approaches and the surface grid. An original survey signature includes the old base and ring, full and bare pitch signatures, original roof colour and nearby inventory within 3 m of the complete edit.

The fitter uses the median DEM elevation and compares flat, hip, gable and single-plane forms against absolute DSM elevations. A steep ridge can meet a lower, flatter apron. An optional gables list by zero-based home index supplies the local U positions of multiple transverse crests. Each needs at least eight training samples within 1.25 m. The fitter tries a shared eave level, pitch and rise across the list. Unverified secondary structures are left out. One-metre cell centres inset by 65 cm supply height samples. The fit uses local integer cells where (x + 3z) mod 5 is less than four. Group four checks the final renderer at different cells of the same survey. The roof choices and traces were reviewed on the same imagery and DSM. These checks cannot estimate accuracy on unseen properties.

* 83,993 of 84,914 interior cell centres rise at least 1.75 m above terrain. That includes all interior cells before the inset. Height alone would also admit trees.
* At 12,895 check cells shared by the old and new interiors, mean absolute surface height error falls from 1.003 to 0.246 m. Across all 13,617 new check cells the error is 0.257 m. The check evaluates the renderer's wall and pitch function before small hardware or trim.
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
node test/architecture-solar.mjs
```

The test runs without the optional JSON for the ordinary geometry checks. It checks changed survey guards, missing roof input, overlapping AKV2 spans, owner and vertex agreement between direct and packed models, original slot order, neighbouring approaches, near and packed tree stems, collisions and finite geometry at all three walking detail levels.

Derived from Auckland Council survey imagery and elevation via LINZ under CC BY 4.0 and © OpenStreetMap contributors under ODbL. See [credits](../../public/credits.txt).

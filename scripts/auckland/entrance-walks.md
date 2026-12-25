# Private walks and entrance paving

The camera can show a large patch of paving. It rarely sees the door under the eaves. This pass uses the existing entrance, stair and gate solver to locate the walking line, then tests the surrounding surface. It does not identify a door, exact material, individual paving joint or legal access right.

## Result

From 204,828 possible street-to-house alignments, 1,326 had strong photographic and height support. After checking the current parcel, driveway, obstacles, gate and stair geometry, 895 survived across 320 sheets. There are three cases.

* **596 broad walks.** Several adjacent offsets have low, neutral, consistently lit surfaces. The width is a conservative interior span in 22.5 cm increments, up to 4.05 m. The median is 2.70 m. Where the paving continues beyond the measured strip this leaves its unknown outer edge unmodelled.
* **292 joined surfaces.** Continuous paving fills the area between the private walk and an existing vehicle approach. The shape follows the drive's near shoulder and the skew of the house. Its median width at half length is 2.40 m.
* **7 short returns.** Grass crossed the old inferred straight path. The street opening of an existing driveway leads to a short paved turn at the house. Each turn also needed finer 15 cm support. A separate straight leg faces the stair so the turn clears the rail ends. Existing driveway openings and stair plans keep their geometry.

The [current registration](approach-identity.md) uses the signed six-byte source building ID, a 32-bit check on the original house and approach, and a 16-bit reading. Bits 0–1 select the case, bit 2 selects the brighter or more muted concrete finish, bits 3–9 and 10–15 give the two lateral extents. For a return, bits 3–9 store the station back from the stair in 5 cm units. These are storage intervals. Position uncertainty includes image resolution, vertical objects, survey registration and inferred frontages. Mapped driveways, garage doors and separately recorded pedestrian gates take precedence.

## Evidence and checks

The survey projects cross sections onto the existing 60 cm detail imagery using the one-pixel collar. It compares nearby brightness and vegetation colour and checks that the 1 m surface model is close to the terrain model. The last half metre in the porch shadow is a continuation towards the existing tread. Outer corners are eased inside the accepted footprint. The material, joins, shoulder overlap and stair clearance are modelling choices.

[entrance-control.json](entrance-control.json) records the 301 proposals fully visible in available 15 cm overview blocks. Each row contains a building ID, source tile, block index and shares per thousand of neutral and green samples on a 17 × 23 interior grid. The registration rejects 780 or fewer neutral samples per thousand, or 40 or more green. Of the final 895 cases, 205 had this extra check. These are finer samples of the same acquisition. They cannot establish accuracy against a separate ground survey.

[The archive test](../../test/entrance-walks.mjs) restores every plan, checks the full resolved width against neighbouring approaches, structures, fences, posts and ways and traces the walk to the public opening. It checks each existing step height, both rail ends and route clearance past measured stems. It excludes overlapping garden flights and returns across inferred grass wheel strips. The ground texture, grass mask and garden placement share one plan without a new texture or mesh per house.

## Reproduction

Use the pre-observation viewer at commit `65207eef` as `BASELINE`, including its data links. Run in a scratch checkout containing these scripts. Keep the same paired DSM/DEM cache as [street-surveys.py](street-surveys.py). The Python tools require NumPy, OpenCV, Rasterio and Pillow. None of the following steps require a network connection. The registration writes the runtime packet, so run the full sequence before using it.

```sh
for n in $(seq 0 70 1238)
do
  node scripts/auckland/approach-lines.mjs "$BASELINE" 70 "$n"
done > frames.jsonl
python scripts/auckland/entrance_walks.py frames.jsonl "$CACHE" > readings.jsonl
file=src/auckland/streetscape-entrance-data.js
node scripts/auckland/register-approaches.mjs readings.jsonl "$file" > provisional.jsonl
node test/entrance-walks.mjs --filter > rejected.jsonl
node scripts/auckland/register-approaches.mjs readings.jsonl "$file" rejected.jsonl > admitted.jsonl
node test/entrance-walks.mjs
node test/frontage-gates.mjs
node test/vehicle-crossings.mjs
node test/terrace-courts.mjs
```

The frozen control readings keep regeneration independent of which imagery blocks happen to be cached locally. To check the readings in a local [berm paths](berm-paths.md) cache, run `python scripts/auckland/entrance-controls.py readings.jsonl "$OVERVIEW_CACHE"` with any additional cache folders as subsequent arguments. Compare by building ID. Missing or partially covered blocks are skipped. New footprints, driveway positions, paths or obstructions can change which observations are admissible.

## Sources

[Auckland 7.5 cm Urban Aerial Photos 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 2024 DEM and DSM, © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. NZ Building Outlines and NZ Primary Parcels sourced from LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped buildings and roads © OpenStreetMap contributors. The combined derived approach table is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [project credits](../../public/credits.txt).

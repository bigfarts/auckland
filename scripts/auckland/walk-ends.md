# Closing small gaps between a house walk and a public footpath

Where the public footpath bends, a gate can line up with its old tangent and leave the end of a private walk in grass. At 25 houses on 19 sheets, the 2024–25 aerial shows continuous hard ground and the 2024 surface heights are clear. This pass extends the same surface 32.69 m in total. 9 meet separately mapped paths and 16 meet a sidewalk derived from the road tags and the viewer’s verge model.

The correction affects only the finish drawn at near and middle distances, where the private walk already exists. The extension keeps the existing axis, width, material, joints, door, gate station, stair run and modelling of public access. It neither modifies driving routes nor adds kerb cuts. The material, width and public path offsets remain estimates, especially at cul-de-sacs. Some measured surfaces may be part of a wider driveway.

## Evidence

1. [Locate](scan-walk-ends.mjs) existing private walks with an ordinary dwelling and a public footpath. Reserve revised or observed entrances, gardens, pedestrian gates and approaches. Test the full end across the current surface, including its 16 cm cap, against mapped and road-tagged sidewalks, including kerb corrections. Require at least 12 cm of clear separation across the tip. Seek a continuation straight ahead where the full width reaches a single sidewalk segment, allowing for an oblique approach.
2. [Check](walk_ends.py) the full width from 1.12 m before the old endpoint to 18 cm beyond the new one at 8 cm intervals. Exclude gaps in the surface and ground models and any sample outside −26 to +36 cm of ground. Restrict grade by the distance between each pair of ground cells. Across 209 ground cells at retained sites, the maximum return was 3.8 cm above ground.
3. Check the visible connection at the original 60 cm colour cell centres, including the approach and a short overlap into the public walk. Reserve one pixel in five by grid coordinates. Require neutral colour on the visible gap, at least 91% neutral and 63% daylight across the transition, no green and no deep shadow. Recheck the narrower central strip to catch partial planting. All 172 fitted and 41 withheld colour samples in the retained set were neutral. Nearby colour pixels are correlated. The source cannot locate joints or resolve a hard edge precisely.
4. [Check the active scene](register-walk-ends.mjs) for conflicts with lots, kerbs, walls, garden fittings, trees, other approaches and the carriageway. Test the route from the porch to the end of the new join in both directions using the viewer's streamed obstacles, floor and steps. The retained sites passed 6,760 samples with a maximum rise of 18.5 cm.
5. [Register the length](../../src/auckland/streetscape-walk-ends.js) by unique house ID and the existing approach signature. Include the destination way and the exact offset segment. Require the same full-width overlap after decoding. The 12-byte records use the existing approach reader. No new surface mesh or extra rendering pass is needed.

## Replay

At the project root use Python with NumPy, Rasterio and OpenCV, Node and the [shared survey cache](street-surveys.md). Use a separate empty scratch directory for CACHE. The script emits ends.jsonl, proposals.jsonl, accepted.jsonl and rejected.jsonl with house and way IDs, geometry and evidence. Omit `--check` to replace the derived table after review.

```sh
python3 scripts/auckland/walk_ends.py "$SURVEY" "$CACHE" --check
node test/walk-ends.mjs
node test/entrance-walks.mjs
node test/lawn-links.mjs
node test/entrance-lawns.mjs
node test/vehicle-crossings.mjs
node test/street-width-walks.mjs
```

## Sources

[Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ. [Auckland 2024 elevation and surface models](street-surveys.md) © Regional Software Holdings Limited via LINZ. NZ Building Outlines and parcels © Toitū Te Whenua LINZ. These sources are CC BY 4.0. Roads and footpaths © OpenStreetMap contributors under ODbL 1.0. The [derived observations](../../src/auckland/streetscape-walk-end-data.js) are shared under ODbL 1.0. See the [project credits](../../public/credits.txt).

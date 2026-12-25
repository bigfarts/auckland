# Hard ground between existing entrances

The aerial can show one continuous surface where the model draws a footpath,
a strip of lawn, then a driveway. On 41 sheets, 54 such gaps join a walk to
the same home's driveway. Two join pairs of walks serving separate houses.
The [table](../../src/auckland/streetscape-shared-apron-data.js) covers 58
dwellings. A 20 cm grid check estimates 286 m² of new surface after allowing
for existing private approaches and nearby public footpaths.

These measurements only change ground finish. The evidence cannot establish
rights of way, access to a garage, the location of a dropped kerb, or a
particular surface product. Finish shades and joints are estimates. Existing
footpaths, driveways and road layers have priority. No route, gate, car,
building, grade, surveyed tree or address is moved.

## Selection

1. [Find approach pairs](scan-apron-pairs.mjs) on the same road and sheet,
   away from sheet margins. Reserve registered yards, private gardens,
   measured vehicle and gate work, prior courts and changes to entrance
   walks. An existing measured walk may bound the opposite edge without
   changing its position, extent or finish. Exclude complex entries and
   high-speed roads. The search started with 32,888 possible pairs.
2. [Check the aerial and survey](shared_aprons.py). Require elevated returns
   over at least 21 of the 25 one-metre cells around each house centre.
   Fit several depths between the actual path margins. Use the same rounded
   decimetre vertices in testing and rendering. Each shape must extend
   at least 2.47 m so the sidewalk alone cannot establish a shared surface.
   Check the interior and edges for elevated objects, missing heights and
   plants. Reject a return over 14.5 cm above ground or a change in ground
   height exceeding 15.5% of the separation plus 4.3 cm. The retained
   shapes include 512 ground cell centres. The samples between centres are
   checks on intersected cells, not extra survey observations.
3. Reserve one in five colour pixels by grid coordinates throughout the
   search. Count separate support in the gap outside both approaches.
   Require at least ten 60 cm pixel centres there, all neutral in the fit,
   plus a minimum daylight fraction. Check both sides and both ends. After
   choosing a shape, reject strong tint or shadow, green leakage in a
   32 cm fringe and surfaces less than 19 brightness levels lighter than
   the patch 2.9–6.3 m farther out. This last check avoids painting over
   apparent street continuations at turning heads. Require all withheld
   gap samples to be neutral too. The retained 915 fit and 241 withheld
   samples met these tests. These are correlated samples from one source,
   not an estimate of classification accuracy.
4. [Register against the scene](register-apron-pairs.mjs). Require contact
   with both original approaches. Exclude parcel lines, fences, fixtures,
   trees, shrubs, other parking, access, buildings, cuts, kerbs, roads
   and bridge conflicts. Subtract existing access and sidewalk strips
   with an extra 8 cm margin. Require at least 2.52 m² remaining. Test the
   porch and each foot approach in both directions using streamed obstacles,
   stairs and floor heights. All 14,136 probes passed. The largest rise
   was 19.56 cm. A failed walking or final colour check vetoes the pair.
5. [Decode](../../src/auckland/streetscape-house-courts.js) once per sheet.
   Each 32-byte entry uses the existing court layout plus the other house
   ID. The signature verifies both house outlines and classes along with
   the specific archived street geometry. A missing, moved or ambiguous
   anchor invalidates the finish. Both atlas paths use the same polygon.
   No extra render pass or runtime raster download is needed.

## Controls and limits

Mountain Beech Rise 3802166 and the pair at Brosna Place 4053445 / 4053450
expose different gaps at bends. Kirby Street 3746139 / 3746138 has two
almost parallel walks. The area's 60 cm imagery cannot reliably separate
a narrow grass strip from adjacent paving. Checks against locally cached
7.5 and 15 cm copies from the same LINZ series helped reject turf and
shallow sidewalk-only candidates such as 3710634, 3853959 and 3670977.
A retained site at Medallion Drive 3855588 has 15 cm support.
No finer image is claimed for the other retained sites. Coloured paving,
shared access under trees, dark driveways and many short joins remain out
of scope. The height and colour controls are intentionally conservative.

## Replay

Use the project root, Python with NumPy, Rasterio and OpenCV, Node and the
[shared 2024 survey cache](street-surveys.md). CACHE should be a separate
scratch directory. The scripts write pairs.jsonl, proposals.jsonl,
accepted.jsonl and rejected.jsonl with geometry and checks. After review
omit `--check` to replace the derived table.

```sh
python3 scripts/auckland/shared_aprons.py "$SURVEY" "$CACHE" --check
node test/shared-aprons.mjs --walk
node test/house-courts.mjs
node test/walk-ends.mjs
node test/inner-steps.mjs --links
node test/entrance-walks.mjs
node test/vehicle-crossings.mjs
node test/street-width-walks.mjs
```

## Sources

[Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ. [Auckland 2024 elevation and surface models](street-surveys.md) © Regional Software Holdings Limited via LINZ. NZ Building Outlines and parcels © Toitū Te Whenua LINZ. These sources are CC BY 4.0. Roads and footpaths © OpenStreetMap contributors under ODbL 1.0. The [derived observations](../../src/auckland/streetscape-shared-apron-data.js) are shared under ODbL 1.0. See the [project credits](../../public/credits.txt).

# Short front fence fragments on observed open ground

A mailbox can end up mounted on a single short screen in an access lane.
A length cutoff would damage genuine corner returns, low walls and gate
posts. Compare the actual proposed segments with the survey individually.
This pass removes 34 unsupported fragments, together about 45.1 m, on
30 urban sheets. Ten were the only remaining panel on the frontage.
Twenty-two occupied paving or a walking route. Fourteen of these carried
a generated letterbox, which is omitted to keep the crossing clear.
Twelve occupy open grass. Five of those retain their original letterbox
position on a single narrow post. The presence of these letterboxes
remains an estimate.

## Checks

1. Recreate each front using the original gate cuts. Only consider
   entirely inferred timber, picket, slat and metal screens up to
   2.32 m long. Keep calibrated yards, masonry and piers, measured
   profiles, crests, coping, units, corners, steep sites and paired
   gate returns. For a panel among multiple spans, require open gaps
   of at least 1.34 m on either side. Work at least 54 m inside a sheet
   and use the neighbouring pages for the final checks.
2. Compare the segment and its immediate surroundings with 2024 LINZ
   Auckland terrain and surface models in NZTM2000. Within 1.14 m across
   the segment and 66 cm beyond its ends, require at least five source
   cells and all returns within −22 to +32 cm of the ground model.
   Reject slopes rising over 36 cm. Use Auckland Council's 2024–25
   orthophoto at 60 cm to reject abrupt changes in brightness, heavy
   shadow and incompatible surface colours across the centre and flanks.
3. Review eligible locations individually in the [native 7.5 cm imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json).
   Of 61 candidates, retain 27 uncertain cases. A shadow, tree, parked
   vehicle, active construction, visible post or nearby wall can make
   low raster readings inconclusive. One location lacks a complete
   source window. At Falstaff Place, for instance, a genuine series
   of fence posts is visible in the native image. The laser grid alone
   did not resolve it. Recheck any existing mailbox against a 7 × 7
   pixel colour sample at its station. The approved grass positions
   have median excess green relative to brightness above 0.12. The
   removed paved positions are below 0.11. The photo review and these
   readings use the same campaign as the lower resolution imagery.
4. Rebuild each street from its signed owner and span. Verify unchanged
   gate cuts, tree clearances and unrelated fittings. A stale signature
   must leave the original screen in place. On both street mesh levels
   verify the original panel collision, its removal and the new post
   collision where appropriate. The visible sky mask follows the
   corrected panel. The dry tree reservation remains in place to avoid
   planting a hedge in a newly clear opening.

The [review ledger](panel-review.json) contains the owner ID, original
span signature, owner centre, two panel endpoints, imagery tile, review
class, whether a mailbox was mounted, two sample offsets in pixels,
median excess green in thousandths and a short observation. Local X and
Z convert to NZTM E = 1756000 + X, N = 5919600 − Z. The image window
is centred on the panel midpoint. Positive pixel offsets run right and
down. See [source attribution](../../public/credits.txt). No photographs
are distributed with the viewer.

## Replay

Use Node with the project dependencies, Python with NumPy, OpenCV,
Rasterio, Pillow, Shapely and SciPy, and the paired regional grids from
[the street survey](street-surveys.md) under SURVEY.

```sh
D=scripts/auckland
W=screens/panel-gaps
mkdir -p "$W"
node "$D/panel-rows.mjs" > "$W/rows.jsonl"
python3 "$D/panel-ground.py" "$W/rows.jsonl" "$SURVEY" > "$W/ground.jsonl"
node "$D/register-panel-gaps.mjs" "$W/ground.jsonl" "$W/panels.js"
cmp "$W/panels.js" src/auckland/streetscape-panel-gap-data.js
node test/frontage-panel-gaps.mjs
```

To check the native photo samples, use a local directory of original
TIFFs with the tile names in the ledger. The optional `--online` switch
in place of `--source` reads only missing windows from the public imagery.
Keep crops outside the published site.

```sh
python3 "$D/panel-native.py" "$W/inspection" --source "$IMAGERY"
```

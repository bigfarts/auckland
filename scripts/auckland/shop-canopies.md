# Commercial shop canopies

The renderer estimates a 2.318 or 2.58 m cover over each ordinary shop bay, subject to kerb clearance. A low projection can also occur inside a plan. The separate [pavement fit](architecture-awnings.py) handles wall setbacks. This check measures the space outside a wall that remains on its original line.

## Evidence

[The wall scan](shop-canopies.mjs) runs the viewer's local shop assignment, grade and wall calculations on ordinary single-outline commercial buildings. A row qualifies when a street-level tenant has a mapped public street and a matching civic address in this outline, or two mapped tenants face their stated street. The scan checks the row and its unsigned side and rear walls. It excludes moved walls, surveyed pavements, civic and landmark facades, apartment blocks, stepped roofs and large shopping centres. No business names are added.

[The elevation check](shop-canopies.py) samples native 1 m Auckland 2024 cells. It requires roof returns just inside the wall and compares surface height against bare ground outside. A contiguous ground strip 0.78–2.29 m out, with all returns below 2.21 m and a median below 0.72 m, rules out the default full-length cover. Trees, partial roofs and cars can prevent a match. A low step inside the footprint can indicate a setback. Low street fronts and possible setbacks are left for separate review.

A replacement projection needs a consistent lower plane followed by open pavement, with a higher roof behind each third of the frontage. The fit minimises disagreements across the sampled strip. It needs at least three fewer disagreements and a reach difference of at least 0.35 m. A fitted height is used only when there is headroom between the door and the first floor. Decimetre storage does not establish decimetre accuracy.

The viewer checks the original outline and eave signature, the segment and its midpoint and width. A new measured setback takes precedence. The original walls, displays, business labels, entry ramps and walking positions remain in place. A short fascia can still carry the existing shop name. The scan cannot resolve small hoods or establish whether a return contains a window, or how recently a tenant changed.

## Baseline

Of 1,648 checked walls on 714 buildings, 136 walls have clear ground under 254 proposed shop covers. This accounts for 3,183 sampled cells and approximately 5,483 m² of projected cover. Another six walls over 16 bays have a different measured projection, reducing discrepancies from 74 to 25 sampled cells. The 115 affected buildings include 54 known suburbs. Other cases retain the prior geometry. The comparison describes agreement with the fitting grid. It does not independently validate the facade against street photography.

## Recheck

Use the shipped viewer, the [Auckland 2024 survey cache](street-surveys.md), Python with NumPy, Rasterio and Pillow, and Node. The first command can also take a list of sheet names for a partial check. Keep partial results separate from the shipped data.

```sh
node scripts/auckland/shop-canopies.mjs > "$TMPDIR/shop-walls.jsonl"
python3 scripts/auckland/shop-canopies.py "$TMPDIR/shop-walls.jsonl" "$SURVEY" \
  --review "$TMPDIR/shop-check.json" --out "$TMPDIR/shop-canopy-data.js"
cmp "$TMPDIR/shop-canopy-data.js" src/auckland/architecture-shop-canopy-data.js
node test/shop-canopies.mjs
node test/shop-streets.mjs
node test/neighbourhood-shops.mjs
```

Terrain and surface heights © Regional Software Holdings Limited, Auckland 2024, via LINZ. NZ Building Outlines and NZ Addresses © Toitū Te Whenua Land Information New Zealand. These sources use CC BY 4.0. Public shop locations and street tags © OpenStreetMap contributors, ODbL 1.0. See the [viewer credits](../../public/credits.txt) for sources and licences.

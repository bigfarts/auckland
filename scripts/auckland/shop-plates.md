# Dairy and street shop checks

The shop name and type come from the registered OpenStreetMap point. [Street tags](shop-streets.py) apply only to the original point at its original coordinates. A ground-floor civic number also needs a matching [New Zealand Address](https://data.linz.govt.nz/layer/105689-nz-addresses/) inside the active outline, on the same named street and within the same shop bay. Both projections must be within 74 cm of the lateral extent of the bay and between 3 m outside and 22 m behind the wall. The short outside allowance accounts for a canopy or a recessed arcade. An upper-level directory, ambiguous operator, conflicting point, blocked entrance or competing signed shop prevents a new plate. A number on an adjacent **unsigned** bay of the same wall may move to the matching shop.

The citywide test checks the number actually printed near the walking approach. The December 2026 replay covered 4,223 pages. Of 801 visible matches it found 208 additional plates, nine moves, and 52 existing assignments that had been hidden at low transoms. These changes span 232 buildings in 50 suburbs. The check also counted 459 named small convenience bays with readable fascia text. The counts overlap. It leaves 46 candidate routes without a corresponding fascia and four plates without a close mesh match out of the visible results. These counts describe the archived assignments and meshes. They cannot establish current trading status or the exact lettering on a real door.

Physical cases fit entirely between the walking display glass and the original half-metre shop recess. A flat door beneath a short lintel can retain both window displays. A high sill, a coarse tile or a low-detail device keeps the existing virtual interior. Five columns from the grocery image are permuted independently per shop, preserving the direction of the label and continuity through recessed doors. At close range separate row crops fill chilled cabinets or shorter racks. Taped paper prints carry only product categories. Contents, fixtures, tile finishes, wear and trim are illustrative unless documented by a separate observation. The viewer uses the original shared atlas, material batches and quality limits.

## Recheck

```sh
node test/shop-plates.mjs
node --single-threaded test/shop-plates.mjs --all
node test/dairy-windows.mjs
node test/shop-windows.mjs --districts
node test/shop-print.mjs
node test/shop-streets.mjs
```

The door and bay checks need only the shipped survey pages. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0 provide commercial identities, categories and street tags. NZ Addresses and NZ Building Outlines © Toitū Te Whenua Land Information New Zealand, CC BY 4.0. See the [viewer credits](../../public/credits.txt) for dates and underlying licences.

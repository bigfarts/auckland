# Local carriageway alignment

The viewer applies a small set of measured corrections to the packed OpenStreetMap ways and their associated asphalt polygons. A single archive step feeds the walking and driving graph, street mesh, distant atlas, kerbs, gutters, masks, clearances and frontage queries. No image processing is performed in the browser.

The measurements use the existing 60 cm detail pages derived from [LINZ Auckland 0.075 m Urban Aerial Photos (2024–2025)](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), CC BY 4.0, and © OpenStreetMap contributors. The effective image resolution is coarser than the source photography. Aerial shadows, vegetation, worn concrete and parked cars can hide one or both edges.

## Method

* Sample one transverse strip per metre on named urban two-way local roads with an entire path at least 34 m inside the source sheet. Skip bridges, private or divided lanes, explicit widths, loops and short approaches. Both offsets use the directed OSM line. Positive is outward on each side.
* Require a narrow pale crest between neutral asphalt and a warmer grass berm. Estimate the turn of the brightness curve with a three-point fit. The crest-to-seal allowance is 14 cm, approximately half the pooled width bias on the previously fitted non-default widths. The allowance is approximate.
* Three of every five 3 m intervals vote for positions. The fourth checks them. The fifth is reserved for the summary below. A local displacement requires two adjacent, disjoint 24 m sections with both sides visible. Use a whole-way width only when the error persists across spaced sections without a conflicting observation. Allow a larger change to the 8.54 m default.
* Pin the endpoints, shared nodes, traffic controls and sharp turns. Ease the measured displacement back to zero on the approaches and limit the lateral change to 87 cm before 5 cm coordinate rounding. Deform the existing 2 cm seal, preserving round returns, holes and the sheet boundary. Reject invalid polygons and conflicts with adjacent surfaces.
* Exercise the resulting records under the viewer's terrain, road, sidewalk, centre paint, utility and frontage queries. Reject a road if a measured walk or driveway would lose its source identity, a sign or stem would be covered, or a frontage would lose access. Keep the existing terrain scaffold. The optional walking-surface correction pages are regenerated from the same one-metre earth grid. No vegetation, signals, night lighting or junctions are independently resurveyed.
* The output stores original road and polygon signatures. Several streets may touch the same ring. Merge disjoint edits, reject colliding ranges, validate the complete sheet plan before applying anything and splice from the end. A changed owner invalidates the entire sheet plan.

## Extent and verification

The offline survey screened 6,770 ways and proposed 322 before clearance checks. 105 ways on 89 sheets passed. These ways total 29.42 km, of which 7.72 km change width or move by more than 5 cm and 5.79 km move laterally by more than 30 cm. Most changes are local sections within longer roads. Only four ways change width. The 28.45 km of associated inferred footpaths were checked against the existing grade. Maximum single elevation step over a sample interval of at most 42 cm was 10.4 cm. Maximum shift in centre elevation was 4.5 cm. The pass checked 2,004 frontages including 807 drives.

The reserved strips provided 1,128 one-metre samples in 94 sections on 88 ways where both kerbs could be read. Mean absolute displacement from the inferred kerbs, averaging the two sides of each section equally, dropped from 57.2 to 17.8 cm. The left/right mean improved in 87 of 94 sections. This compares the quantized road position and width with an image-derived estimate on the same flight. Actual survey accuracy and the extent of errors on unmeasured streets remain unknown.

| Street | Suburb | Width, m | Example walking pose for `?here=` |
|---|---|---:|---|
| MacLennan Farm Lane | Kaukapakapa | 8.54 → 6.04 | `-21966.7428,-25869.3151,-0.048,0.0044` |
| Lilburn Street | Warkworth | 8.54 → 5.79 | `-6407.0461,-50801.5031,2.4539,0.068` |
| Baltimore Place | Forrest Hill | 8.54 → 6.84 | `-628.325,-10261.1641,-2.1537,0.132` |
| Terry Place | Ōtara | 5.44 → 5.94 | `10638.7733,12187.1787,-0.6144,-0.0374` |
| Langana Avenue | Browns Bay | 7.57 | `-1984.4215,-14819.5586,3.14,0.1183` |
| Marybeth Place | Rosehill | 6.84 | `16118.1344,25271.6281,-1.1468,0.0122` |
| Tarata Crescent | Māngere Bridge | 8.54 | `3081.6157,11175.2186,-3.0271,0.0198` |

## Reproduction

Use Python with NumPy, SciPy, Pillow with WebP, Shapely 2 and the existing viewer dependencies. No remote data is required.

```sh
work=$(mktemp -d)
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 scripts/auckland/local_roads.py "$work/draft.json"
node scripts/auckland/local-roads.mjs "$work/draft.json" --check
node test/local-roads.mjs
node test/kerb-contact.mjs
node test/vehicle-crossings.mjs
node test/street-width-walks.mjs
node test/terrain-footways.mjs
```

Omit `--check` to write the new table. To inspect related walking-surface changes without writing the published survey folder, use the selected sheets as follows. Compare the output to an otherwise identical run with the previous road plan. Keep only the packets changed by this revision.

```sh
cells=$(node --input-type=module -e 'import d from "./src/auckland/streetscape-road-fit-data.js";console.log(Object.keys(d).join(","))')
node scripts/auckland/terrain-footways.mjs --keys="$cells" --out="$work/relief"
```

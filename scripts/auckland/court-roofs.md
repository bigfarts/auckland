# Surveyed roofs over courtyard openings

The 2024 surface survey and the aerial photographs support seven small
overhead planes on six buildings, covering 483.08 m². Each follows a
complete inner ring of an existing outline. The walls and ground plan
stay in place, including access below the roof. Whether the space below
was open-sided, glazed or enclosed cannot be determined from above.

## Review of the outline exceptions

The [November 2026 outline comparison](outline-audit.md) had 134 different
plans and three malformed source records. All 137 walking polygons were
valid. The comparison uses an intersection-over-union threshold as well
as a distance threshold, which matters on small buildings.

* 112 small ancillary outlines had maximum sampled edge differences of
  5–19 cm. These are below the spacing of the 1 m laser grid. There was
  insufficient evidence to move or remove them. For two intersecting
  cached point clouds, 3743216 and 4106370, the small slivers outside the
  walking polygon had six of six and 15 of 29 returns classed as ground.
* Two tiny triangular holes, on 3782823 and 4067278, measured less than
  0.008 m² each. The three invalid source geometries were 3877452,
  4088083 and 5215664.
* Twenty differences reflected existing surveys and splits. Twelve occur
  in `architecture-reconcile-data.js`. The others are two frontage surveys,
  two pavilions, the Henderson civic wing, Campbell, Sky World and Atkin.
  At 3964782, 922 of 922 one-metre cell centres added by the walking plan
  stood more than 1.6 m above ground, versus eight of 248 found only in
  the original outline. At Atkin, 6,256 of 6,295 laser returns inside the
  walking plan were building returns. The area covered only by the source
  outline was lower, with a median elevation of 6.05 m versus 9.16 m for
  the walking plan. Preserve the separated structures.

Consequently the changes here leave the direct outline comparison
unchanged. The second pass looks for coverage *above* existing openings.

## Reproduce

Use the [outline audit](outline-audit.md) files `pages.jsonl`, `bad.json`
and `empty.json`, the matching 2024 Auckland DSM and DEM GeoTIFFs, the
checked-in imagery and the packed city. Dependencies are Python 3.11,
numpy, Shapely 2.1+, rasterio, Pillow with WebP support and Node.
Run these commands in the repository root.

```sh
work=screens/outline-check
python3 scripts/auckland/court-roofs.py "$work" "$ELEVATION" "$work/planes.json"
node scripts/auckland/court-roofs.mjs "$work/planes.json" "$work/courts.js"
cmp "$work/courts.js" src/auckland/architecture-court-roof-data.js
node test/court-roofs.mjs "$work/planes.json"
node test/roof-survey.mjs
node test/light-sheets.mjs
node test/architecture-roofs.mjs
```

1. Exclude named landmarks, stepped or already fitted roofs, low-support
   plans and outline exceptions. Require at least 18 elevated DSM cell
   centres 48 cm inside each opening, with complete paired ground data.
   Compare robust constant, planar and folded fits on two thirds of the
   grid. Reject constant fits, large residuals, partial coverage, short
   edges, vegetation, glare and unstable colours. The 60 cm orthophoto
   swatch uses a 51 cm inset. Very bright, well-supported swatches retain
   half their highlight difference above the normal palette cap.
2. Split along the inferred fold before triangulation. Pack millimetre
   coordinates relative to the sheet and absolute centimetres in NZVD2016.
   Check the current opening and height record, surrounding buildings, tree
   crowns and mapped paths. One of eight candidates crossed a mapped path
   and was excluded. The other seven retained at least 2.30 m below the
   lining on an 18 cm grid. A revised plan or a changed packed vertex
   span disables that representation. Existing packed replacements take
   precedence.
3. The walking and distant meshes use the same facets, returning the
   exposed edges to the host walls. The light volume receives only one
   overhead cell per column. The sheet finish and 9 cm lining are visual
   estimates. These samples establish elevation and apparent colour more
   reliably than material, transparency or construction detail.

| Nearest street | Roof surfaces | Area (m²) | Check cells | Mean absolute walking error (cm) |
| --- | ---: | ---: | ---: | ---: |
| Don McKinnon Drive | 1 | 89.46 | 23 | 1.2 |
| East Coast Road | 1 | 186.18 | 52 | 11.2 |
| Gatman Street | 1 | 59.68 | 15 | 1.5 |
| Eastview Road | 1 | 37.89 | 9 | 9.7 |
| Lunn Avenue | 2 | 71.18 | 20 | 2.9 |
| Fisher Parade | 1 | 38.69 | 9 | 7.3 |

Across 241 fit cells and 128 check cells, the check cells did not enter
the regression but did participate in rejection. These are consistency
checks on accepted sites. They cannot predict accuracy elsewhere. All
128 previously missed both the walking and packed skyline roofs. Both
meshes now intersect all 128 with mean absolute height error 6.6 cm.
The maximum difference between those meshes was 1.8 cm. The lighting
test changed 707 columns, one elevated voxel each. Without `planes.json`
the same test uses every facet centroid instead of the measured checks.

Sources include [LINZ building outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/),
Auckland 2024 LiDAR and [Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
via LINZ, CC BY 4.0. Streets and paths include © OpenStreetMap contributors,
ODbL. See the [project credits](../../public/credits.txt).

# Reviewing open walking and parking surfaces

A street sheet can still contain an outline traced in 2017 even where the 2024 survey found no raised surface. These corrections cover 43 individual fallback footprints in 34 sheets. They include 17 mapped route crossings and 26 hardstands or paved courts. The scene keeps neighbouring buildings and the original source sheets. An open yard in this reconstruction does not imply a public right of access.

## Sources and selection

1. A scan of all 4,223 walking sheets looked for unchanged, unmeasured house and outbuilding defaults. It excluded known shelters, protected sites, measured roof shapes or material, direct building addresses and recorded entrances. A route had to cross and leave the polygon. A hardstand had to contain its centre. The scan used the existing OpenStreetMap extract.
2. A preliminary screen used available tiles from the 2024 Auckland Part 1 surface model against the viewer's coarser ground grid, plus 60 cm colour checks. Candidates without full coverage stayed in the scene. The initial pass also covered many sealed areas with ambiguous geometry. The review used only a subset of the city's survey tiles.
3. For each retained building ID the [New Zealand Building Outlines service](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0) gives an unnamed, unclassified ring from Auckland Urban Aerial Photos ending 6 May 2017. Compare the full ring in NZTM2000 to the stored decimetre plan within 75 mm Hausdorff distance. An edit date alone does not date the aerial capture.
4. Sample every 1 m cell centre in the old outline in the original, independently retrieved [ground](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dem_1m/2193/collection.json) and [surface](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json) models. Reject missing values, an absolute height difference above 35 cm anywhere, or fewer than 14 returns over 2.23 m high in a 2.4–9 m surrounding band. Count interior and boundary samples separately. The entire set of 1,614 cells passed, with a maximum difference of 28.9 cm. The control cells use a spatial subset of this same survey.
5. Visually inspect the full native [2024–25 Auckland urban imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json). The saved observations include parking stripes, a zebra crossing, arrows, driveways and open footpaths. Omit ambiguous structures, incomplete coverage and access conflicts. Each paved polygon covers at least three quarters of the old footprint. Each route crosses the interior by at least 1.79 m, outside any tunnel, deck or private road flag.
6. Require a unique original AKV2 span, no overlap with a later roof recovery and tests of the walking scene. The route probe follows every crossing on three parallel lines in both directions with actual worker geometry, obstacles, parked vehicles, tree trunks and walking heights. The parking check verifies that no building still fills the removed interior. It permits parked cars in actual parking spaces.

See `public/credits.txt` for attribution. Aerial imagery © Auckland Council, elevations © Regional Software Holdings Limited and outlines © LINZ, CC BY 4.0. Road and area geometry © OpenStreetMap contributors, ODbL. No image windows are shipped.

## Replay

The viewer reads only `architecture-paving-data.js`. The source list `open-paving.json` stores one row per reviewed building in this order.

- Sheet, LINZ ID, structure stamp and original class.
- OSM way ID or zero for an area, then the lane or polygon stamp.
- LINZ modification date and maximum plan discrepancy in millimetres.
- 1 m elevation tile, 7.5 cm aerial tile, total footprint samples, interior samples outside the control subset, control samples and elevated surrounding cells.
- Largest absolute surface minus ground in millimetres and the visual observation.

Run from the root. The tests use only local files. The optional Python check needs Rasterio with HTTPS support, Shapely 2, NumPy and Pillow. It downloads the original rings and small windows from the public COGs into a scratch directory. Set `BASELINE` to a checkout immediately before these omissions, with the same shipped data. Keep that checkout read-only.

```sh
node test/open-paving.mjs
node test/architecture-through-lanes.mjs
node test/architecture-clearance.mjs
work=$(mktemp -d)
python3 scripts/auckland/open_paving.py "$work/windows"
node scripts/auckland/register-open-paving.mjs "$BASELINE" "$work/spans"
```

The register rebuilds the compact data after validating the baseline records. The street reader checks the exact class, plan, base, fallback fields and matching road or paved polygon after roof recovery. A changed street record is retained. The independent AKV2 reader skips a historical span only when the original page size and all its position bytes still match.

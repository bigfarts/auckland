# Inferred houses on paths beneath trees

The [32 reviewed plans](path-crowns.json) cover 2,547 m² on 28 sheets.
All were automatic building inferences. No LINZ building outline, mapped
building or address is removed. High returns alone can be misleading here.
Of 2,956 one-metre cells inside these rectangles, 2,930 exceeded the
building atlas threshold of 1.6 m. The photographs show tree crowns
extending across the plan edges and routes continuing beneath them.

The regional screen started with 728,503 active plans. It found 4,827
potential through crossings by checking the ground-level lines on the
same sheet against the plan, including courtyards. It required over
2 m of intersection, over 1 m through a 49 cm inset, and both line ends
clear by more than 33 cm. These are candidates, including covered walks,
legitimate buildings and multiple lines on one plan. Separate overlap
checks included the page seams. A smaller plan nested under a larger
one can represent a real different roof level and was not sufficient
evidence for this correction.

## Verification

* Use only the inferred range below −100 billion and the nine-field
  untitled house record. Require the same active ID, ring, elevation,
  class and building attributes. Check separately loaded roof planes
  when present. Reject a later address, roof unit or changed local
  building or route. For these sites the 3 m context fits within one
  sheet. No address or closed mapped building way lies within 1.25 m.
* Verify the exact lane including width and flags. Require a crossing
  of over 1.1 m inside the inset in both the archive and the 23 December
  2026 OpenStreetMap extract. Exclude mapped tunnels, bridges, indoor,
  covered and separately layered ways. The matches are 26 footways,
  one cycleway and five service drives. A drive does not establish
  public access.
* Use the Auckland 2024 one-metre DSM and DEM and the archived 60 cm
  photography. Check the centre, relief and two principal curvatures
  of the upper surface using the [existing tree fit](tree_recovery.py).
  Require a rough surface even after fitting a quadratic dome, with
  over 19 cm residual standard deviation, substantial curvature on
  both axes and no connected smooth region covering 24% of the core.
  An elevated road, wall or simple ridge will not establish a crown.
* Review the 15 cm overview of the [Auckland 2024–25 orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
  Require complete inner coverage, texture with no dominant straight
  edges, and green exceeding red and blue in at least 68% of the inner
  pixels. Check continuity across the outline against the broader
  photograph. Exclude ambiguous adjoining crowns, roofs through foliage
  and low plantings. For example, BA32_1000_4402 shows a spreading crown
  spanning the path at −164263094591. The native photography and archived
  image have the same source. The laser survey is independent.
* Estimate the top, centre and two radii using the metre grids. Retain
  the crown over the path. On eight sites the placement solver shifts
  the stem to nearby clear ground within the original outline. All shifts
  are below 1.39 m. Check the walking floor, nearby walls, pavement and
  measured tree clearances. Root location and tree species are estimates.
  A canopy can also obscure lower objects.
* Require an exact unclaimed historical mesh and guard its positions
  separately. Keep a revised mesh. The replacement tree must occur once
  at each of three walking detail levels, once in the original skyline
  fallback and once after regional tree updates. 1,197 centreline samples changed from blocked to clear. Test the worker floor,
  solids, trees and parked cars in both directions on three tracks. The
  centre traces cover 236.08 m counted once. The 10,038 samples include
  38 cm lateral offsets. The largest adjacent step was below 44 mm.
  Two further crossings with unresolved collisions and a different
  historical mesh at −167282418917 remain unchanged.

## Replay

Use the preceding checkout for BASELINE and its [active outline atlas](outline-audit.md)
for ATLAS. SURVEY is the [Auckland 2024 metre grid cache](street-surveys.md).
WAYS and PBF are the matching [national building ways and OSM extract](renewed-sites.md#replay).
Use pyosmium, pyproj and the existing tree survey dependencies. NATIVE
contains first-overview TIFF blocks as `sheet-offset-length.bin` and 16 KiB
headers from Auckland Council via LINZ. The default is offline. With an
empty cache, `--fetch 3500000` explicitly enables the required public
ranges for the reviewed sites within that byte limit.

```sh
python3 scripts/auckland/path_crowns.py "$ATLAS" "$SURVEY" "$WAYS" "$PBF" "$NATIVE" "$WORK"
node scripts/auckland/register-path-crowns.mjs "$BASELINE" "$WORK"
diff "$WORK/architecture-path-crown-data.js" src/auckland/architecture-path-crown-data.js
node test/path-crowns.mjs
node test/architecture-crown-recovery.mjs
node test/architecture-clearance.mjs
node test/open-fields.mjs
```

Each review row stores sheet, inferred ID, current way ID, way version,
last edit date, highway tag, archived and current inset crossing lengths
in cm, survey tile, core sample count, weaker curvature coefficient in
ten-thousandths per metre, residual in mm, green fraction in ten-thousandths,
median local gradient in hundredths, line orientation score in ten-thousandths
and a digest of the archived record, both height windows and the photographs.
The outline audit labels these inferred records `canopy` when queried.
They are outside the positive-ID LINZ omissions report. Refresh the
canopy, season and night-light tables for the reviewed sheets.

# Reading the building atlas

[Open the map](https://bigfarts.github.io/auckland/survey.html). A record refers to an active plan. A terrace can have several homes on one plan. A large building can include several plans. Outlines here are neither property boundaries nor a count of households.

## What the colours mean

The map uses the walking viewer's decoded exterior rings and internal courtyards. It loads measurements for the visible area in groups of 5 × 5 archive sheets. There is no extra request from the 3D walk. Building IDs and footprint revisions are checked again in the browser. A missing or stale result has no evidence colour.

* **Laser survey** samples the 2024 first-surface height above the ground grid at 1 m cell centres inside the shape. A grid cell at least 1.6 m high counts as elevated. The display reports the median relative height. The model height beside it is the nominal peak above its base. Those numbers can differ on pitched roofs, slopes and stepped buildings.
* **Height and edges** requires at least 80% elevated cells. At least 12 valid pairs of readings must straddle the exterior and at least 80% of attempted pairs must be valid. Of those pairs, at least 60% need elevated ground-relative height inside, less than 1.3 m outside and an absolute surface drop of at least 1.1 m. The probes are 1.3 m either side of the line. They skip courtyards and returns where that displacement would cross the building twice. Consecutive probes can sample the same grid cell.
* **Height detected** meets the interior test alone. **Mixed readings** cover 22% to under 80%. **Little height** means under 22%. Fewer than 15 cell centres or less than 90% coverage leaves the plan unassessed. A tree can obscure a demolition, an attached home can hide the edge and a building crossing a raster boundary can lack samples. These categories never trigger a demolition in the viewer.
* **LINZ outlines** links polygons by building ID to the [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) layer. The year is the end of the source survey period. Overlap is the area of intersection divided by the area of union, including recesses and holes. The maximum sampled gap is the bidirectional discrete Hausdorff distance in NZTM metres. The comparison starts at polygon vertices and adds quarter-edge samples when the initial gap exceeds 19 cm or the overlap with either outline is under 98%. A close match requires at least 0.95 overlap and at most 30 cm gap after rounding to 0.0001 and 1 cm respectively. An **Invalid source** badge means the model footprint is valid but the original polygon cannot be compared. The November snapshot includes a folded corner on 5215664, a centimetre-long reversal on 4088083 and a self-touching loop on 3877452. A malformed model in a matched pair stops the offline check with its building ID. The comparison checks fidelity to the published plan. It cannot verify today's exterior walls. Eaves, image parallax and survey dates can produce visible offsets.
  On [repositioned houses](offset-survey.md), the dashed outline shows the old ring. The solid shape is the one the viewer uses for walls and walking.
* **Roof treatment** distinguishes stepped model geometry and fitted roof planes from simpler forms. The 2024 elevations also inform the model, so the laser test is a consistency check. It does not supply independent precision for every house.
* **Façade evidence** distinguishes observed windows, walls documented in photos, whole-building finishes and outlines with no linked record. The colour represents the most specific evidence available. An observation can cover just one wall or one storey.

On the façade layer, green lines trace the photographed walls of buildings
with measured windows. Blue lines mark walls with surface evidence alone.
White strokes show window spans in plan. Several storeys can coincide.
Select a building for the source credit. The atlas shows sequence and
frame numbers for [KartaView](street-cladding.md) as text. The Rose Road
spans use David Straight’s photographs for HMOA. Other sources include
[angled views](oblique-fronts.md) and [museum photographs](https://bigfarts.github.io/auckland/survey.html?here=-1970,1179&id=3965685&layer=street&scale=11).
The atlas fetches no street imagery. Trims, paint, hidden openings and
repeated bays can still be estimates.

The highest tier is the tallest recorded mass above the building datum,
including a setback above a lower podium. The survey record gives the
height of the main outline in that case. Antennas, spires and other
landmark details can project above the mapped tiers.

The finish records join closed OpenStreetMap building polygons to the
current archive by overlap. A single candidate must share more than 78%
of each shape and more than 72% of their union. The test rejects competing
matches and checks the sheet, class, ID and footprint revision. Additional
[residential records](house-wall-tags.md) include paired halves with
matching attributes. The inspector displays a tagged finish for the whole
building. It cannot tell which returns were painted or whether the paint
has changed. A named colour uses a representative swatch.

[See an example in Te Atatū Peninsula](https://bigfarts.github.io/auckland/survey.html?here=-9084,-551&id=-156254832326&layer=street&scale=11).

## Reproduce the checks

For the finish check, prepare the [same building ways extract](house-wall-tags.md) in `$CACHE`. Use a recent Node installation with the project dependencies, a C++17 compiler, Python 3.11 with requests, numpy, rasterio and Shapely 2. The inputs are the checked-in archive, the Auckland portion of the public [outlines service](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0), and the Auckland 2024 1 m DSM and DEM in NZTM2000. Place corresponding TIFFs in `$ELEVATION/dsm` and `$ELEVATION/dem` using the same basename, as in the [credits](../../public/credits.txt). The snapshot used here is the 18 November 2026 layer revision with 694,127 source IDs. Later service updates can change results. Keep a snapshot intact to rerun comparisons.

```sh
work=screens/outline-check
mkdir -p "$work"
python3 scripts/auckland/outline-snapshot.py "$work/source"
node scripts/auckland/outline-rows.mjs > "$work/pages.jsonl"
python3 scripts/auckland/outline-match.py "$work/pages.jsonl" "$work/source" "$work/matched.jsonl"
python3 scripts/auckland/outline-laser.py "$work/pages.jsonl" "$ELEVATION" "$work/laser.jsonl"
python3 scripts/auckland/outline-omissions.py "$work/pages.jsonl" "$work/matched.jsonl" "$work/source" "$ELEVATION" "$work/omissions.jsonl"
python3 scripts/auckland/outline-report.py "$work" survey-data
python3 test/outline-controls.py
node scripts/auckland/survey-photos.mjs --check
python3 scripts/auckland/survey-finishes.py "$CACHE/ways.gz" --check
node test/survey-evidence.mjs --all
node test/survey-browser.mjs
```

The snapshot reader checks both the layer revision and the record count. The omissions report records every source ID without an active counterpart, the archive rule, overlap with retained polygons and any available 2024 height evidence. It remains separate from observations about active buildings. The two local review lists `bad.json` and `empty.json` contain outline discrepancies and weak interior signals respectively. Keep raw imagery, point clouds and downloaded snapshots out of the site. See [current totals](../../survey-data/coverage.json) and [source licences](../../public/credits.txt).

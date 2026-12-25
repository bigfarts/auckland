# Whole-building wall evidence

The offline join uses the [New Zealand Geofabrik extract](https://download.geofabrik.de/australia-oceania/new-zealand.html) dated 2026-12-23 21:21:27 UTC. The wall observations and way IDs in `architecture-house-wall-data.js` are derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. The walking plans include [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) © Toitū Te Whenua Land Information New Zealand, CC BY 4.0. See the [viewer credits](../../public/credits.txt).

A closed whole-building polygon between 24 and 1,200 m² must cover more than 78% of each plan with intersection over union above 72%. A second overlap above 18% of the smaller area disqualifies the match. Buildings with internal rings, multiple tiers, a registered landmark, bridge clearance or street photographs are excluded. Multiple qualifying ways on a single plan are rejected unless they pass the paired-house checks below. New observations require compatible storey counts where recorded. The generic `material` key is accepted only on explicitly residential uses without a more specific `building:material`.

Two explicitly residential halves can supply one material reading if they name the same material, use, storey count and any colour. Each must be between 30% and 70% of the current footprint area. The two polygons must touch along at least 3 m without overlapping, have no other substantial match and form one polygon without holes. Their union must reach more than 92% intersection over union with a single active building of that storey count, with no prior wall observation or third qualifying source. This recovers one two-storey brick building. Ways [215337506](https://www.openstreetmap.org/way/215337506) and [942424102](https://www.openstreetmap.org/way/942424102) cover 44.7% and 52.0% of the building separately, meet along 8.88 m and give a combined score of 92.8%. Both way IDs accompany the same viewer record. The door, roof and footprint are unchanged.

The registered inventory covers 91 domestic-form shells across 25 sheets. The type of shell describes the viewer's geometry. It does not establish that the building is a residence. The 66 material records include 45 previously known walls and 21 additional residential matches, eight timber, seven brick and six concrete block. Twelve of the additional matches replace a different primary material. The new material observations are concentrated along Sainsbury Road. The 25 colour records comprise 24 existing `building:colour` readings that lost their colour in the skyline palette and one additional recorded yellow building. All 197 exterior edges of these 25 structures now retain the recorded colour. One of the 786 input edges across all records is subdivided by a roof fold and retains its existing timber treatment. Sixteen other paint records belong to [the Ngāpipi Road boatsheds](boatsheds.md) and now inform their dedicated geometry.

Timber uses horizontal weatherboards as a representative finish. Brick veneer and concrete masonry use nominal 240 × 86 and 400 × 200 mm modules respectively. These choices are estimates. A material tag cannot establish the joint pattern, precise texture, or current paint. A colour name selects a representative swatch. Unrecorded colours still come from the local palette. The viewer preserves wall-specific photographic evidence in preference to the whole-building tag. No wall colours are inferred from LiDAR intensity or roof pixels.

## Reproduction

Run from the repository root with the same OSM extract, the Python dependencies for `building_ways.py` and `architecture-appearance.py`, and Node.

```sh
python3 scripts/auckland/building_ways.py /cache/new-zealand.osm.pbf /cache/ways.gz
python3 scripts/auckland/house-wall-tags.py /cache/ways.gz --check
python3 test/house-wall-tags.py
node test/house-wall-tags.mjs
node test/street-cladding.mjs
node test/residential-fronts.mjs
```

Omit `--check` to write a fresh inventory. The offline helper reads the same current walking sheets as the viewer. The test checks all registered materials, colours, directed edges and changed-plan guards, plus both walking detail levels for the newly observed buildings. The skyline checks cover both absolute coordinates and the packed 1/32 m geometry. The sheet archives are unchanged.

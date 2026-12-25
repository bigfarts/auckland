# Continuous concrete at paved gates

The [private entrance survey](entrance-walks.md) keeps broad paving at least 38 cm behind the front boundary. In 53 of the 292 joined approaches a small rectangle of turf remained between an existing concrete margin, driveway, footway and private slab. The surface now overlaps both sides by 95 mm and covers each end. This only joins existing paved surfaces. Walking lines, gates, vehicle crossings, kerb drops and planting clearances are unchanged.

The fit requires a current signed building ID and approach stamp. The gap must be less than 50 cm deep and no wider than 2.15 m. Each of 13 cross sections must touch the public margin and pass through an open gate clear of other paths, fixtures, walls and measured trunks. The 60 cm orthophoto must show at least three distinct source cells, at least 87% neutral and none green. Each 1 m digital surface cell must be within −24 to +39 cm of the ground model. At this resolution a small inset planter or paint seam is below reliable detection. Continuity is inferred from the four supporting surfaces and the survey. The other 239 private slabs keep their setbacks.

Use the same local survey cache and Python environment as [entrance walks](entrance-walks.md). Omit `--check` to write a replacement table. The extraction is independent of the current join paint.

```sh
node scripts/auckland/entrance-joins.mjs > "$CACHE/joins.json"
python scripts/auckland/entrance_joins.py "$CACHE" "$CACHE/joins.json" --check
node test/entrance-joins.mjs
node test/entrance-walks.mjs
```

## Sources

[Auckland 7.5 cm Urban Aerial Photos 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 2024 DEM and DSM, © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. NZ Building Outlines and NZ Primary Parcels sourced from LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped buildings and roads © OpenStreetMap contributors. The combined derived approach table is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [project credits](../../public/credits.txt).

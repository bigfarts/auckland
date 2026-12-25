# Paths across a lawn to a drive

A [grass strip between the stair and street](entrance-lawns.md) can still have a side path. This survey adds four observed side paths, totalling 31.5 m. It preserves the inferred direct walking lines, gates, stairs, doors and primary drive axes. The model uses the same path list for the terrain paint, kerbs, fence gaps and planting clearance. It changes no vehicle routes.

The search looked for narrow lines of contrast across the 1,009 registered lawn frontages. It checked 290 sufficiently long lines towards existing approaches in the 60 cm orthophoto and reviewed 77 frontages with nearby 15 cm coverage. A parked car, roof edge, hedge or strip of bare soil can also produce a strong line. The retained traces were fitted by hand to the finer images and screened against actual terrain, other paths, houses, measured stems and gate clearances. The fit and image check use the same survey. Neither verifies the site today.

| Outline | Street | 15 cm tile and block | Walk pixels | Median light above adjacent ground | Maximum surface height above terrain |
|---|---|---|---:|---:|---:|
| 3909991 | Arkles Strand | BA32_1000_0401, 17 | 262 | 47 | 0.010 m |
| 4053661 | Linda Place | BB32_1000_0223, 45 | 213 | 25 | 0.011 m |
| 4131408 | Sandbrook Avenue | BB32_1000_0524, 38 | 201 | 80 | 0.062 m |
| 4161408 | Piako Street | BB32_1000_0625, 22 | 146 | 57 | 0.022 m |

At Piako Street a second visible vehicle strip runs across the public footway down the other side of the same building. Its width is about 2.3 m. Two separate neutral patches line up on either side of a parked vehicle and the height residual is between −3.3 and +3.0 cm along the lane. The original drive also has continuous paving down its centre. Preserve its axis and omit the inferred central turf. The co-located address points do not establish two distinct door positions. No door has been added. This describes visible surfaces and implies no legal access.

A short connection to each existing stair is inferred, including about 1.3 m at Piako Street and 2 m at Linda Place. The Sandbrook Avenue ribbon bends slightly in front of the lowest handrail for clearance. The warm red finish on the curved Arkles Strand path uses the existing oxide material. Over 98% of its interior samples have red at least 15 levels above green. The image cannot resolve individual joints or distinguish brick from tinted concrete. The existing Arkles Strand driveway runs towards a hedge near its outer edge and retains its previous geometry and finish.

## Checks

The [registration](../../src/auckland/streetscape-lawn-links.js) requires the original lawn survey and an unchanged approach stamp. Distances are local metres from the outer footpath endpoint along the frontage and towards the building. The test restores both near and middle detail, samples all new strips and verifies six kerb lip heights at the new opening. It also checks stale and blocked cases.

Use the Python tools and local survey and overview caches from the [private walk survey](entrance-walks.md). The [source check](lawn_links.py) counts distinct original pixel centres in the central 70% of each ribbon, including the short ties. Light uses 0.34 R + 0.46 G + 0.20 B on the 0–255 scale. The adjacent band lies 0.36 to 0.76 m outside each edge. Surface heights are the differences between the paired 1 m elevation grids.

```sh
node test/lawn-links.mjs
node test/lawn-links.mjs --survey > "$CACHE/traces.json"
python scripts/auckland/lawn_links.py "$CACHE" "$CACHE/traces.json" "$OVERVIEW_CACHE"
node test/entrance-lawns.mjs
node test/entrance-lawn-borders.mjs
node test/vehicle-crossings.mjs
```

## Sources

[Auckland urban aerial imagery 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 DSM and DEM (2024) © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. NZ Building Outlines and NZ Primary Parcels via LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped streets and buildings © OpenStreetMap contributors. The combined table is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).

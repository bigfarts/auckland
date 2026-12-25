# Inferred walls on vegetation

Five shapes traced from one-metre surface imagery contain repeated, self-touching vertices. The 2024–25 [Auckland aerial survey](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) shows a row of vegetation, hedge or tree crowns in each location. All are inferred plans without a nearby point address. The viewer keeps existing trees and roads. Removing a wall cannot identify individual trunks below the canopy.

| Inferred ID | Sheet | Nearby way | Interior area m² | Elevated cells | Median relative height m |
| --- | --- | --- | ---: | ---: | ---: |
| −164228813950 | 0_-14 | Sharon Road | 83 | 72/72 | 4.03 |
| −164160128080 | 0_-48 | 946191804 | 69 | 55/55 | 4.46 |
| −178307035512 | 14_25 | Great South Road | 98.5 | 90/90 | 4.51 |
| −185245246941 | 21_-6 | Wilma Road | 109.5 | 95/95 | 13.82 |
| −166317734831 | 2_30 | Sherwood Drive | 114.5 | 108/108 | 6.36 |

The old rings describe multiple areas touching at a single point. Count strict interior 1 m cell centres across these areas after polygonization. Elevation uses Auckland 2024 DSM minus DEM at the same centre and the [atlas threshold](outline-audit.md) of 1.6 m. Every interior sample exceeds this threshold. The tree crowns illustrate why height alone cannot validate a building.

To verify, use the unedited sheet rows, the matching 1 m grids and the Auckland-data/detail sheets described in [the atlas](outline-audit.md). Each local image pixel centre lies at (column − 0.5, row − 0.5) × 0.6 m including the one-pixel apron. Use the original IDs in the architecture registration generator as the --roof selection with an empty changes object. Require one unchanged AKV2 range per plan with no prior owner. Run `node test/inferred-review.mjs` to check both street decoders, altered neighbours and roof surveys, skyline coordinates, previous occupants and collision. A future signed street or skyline revision retains its replacement.

Derived from Auckland Council survey imagery and elevation via LINZ under CC BY 4.0 and © OpenStreetMap contributors under ODbL. See [credits](../../public/credits.txt).

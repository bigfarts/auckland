# Road widths alongside surveyed footways

The road polygons and concrete footways share a metric frame. Where an assumed two-way seal crossed a mapped footway, compare the ground profile, colour boundaries, drainage estimates and distance to the real path. Use the upper quartile of observed widths with 125 mm allowance and a 5.45 m minimum. Reject inconsistent stations, evidence of a wider through lane, a displaced centreline and incomplete pedestrian coverage. Retain an extra approach strip at the Scenic Drive fork from the 2024–25 orthophoto. Widths are estimates along the selected corridors. The source does not give construction tolerances.

The five accepted directed OpenStreetMap ways cover 1,461.237 m. Positive signed IDs mean left of the original way, negative right.

| ID | Street | Earlier seal (m) | Fitted seal (m) |
|---:|---|---:|---:|
| 7639009 | Keppell Street | 8.54 | 6.08 |
| 11023324 | Coroglen Avenue | 8.54 | 7.43 |
| 31513315 | Treetops Way | 8.54 | 5.45 |
| 149988939 | Scenic Drive | 9.30 | 5.58 |
| 819224504 | Scenic Drive, short adjoining section | 9.30 | 5.58 |

Inputs are the same OpenStreetMap roads, Auckland elevation grid and 60 cm orthophoto composites as the main roadwidth survey. The [LINZ Auckland urban imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at 7.5 cm informed the approach strip at BA31_1000_5032, the Keppell wall offset at BA31_1000_3950 and the grassy gap on the Coroglen bend at BA31_1000_2946. Retain the independent paths without inferred duplicates on verified full sides. Only replace the overlapping runs on partial sides. Keep four signed full sides and three partial sides in streetscape-widths.js. The sidewalk tag pass includes the full sides on subsequent builds.

## Reproduction

Start from the regional width pass and use a fresh working directory for the review. Run from the project root in the roadwidth Python environment. The following steps only create a patch, staged copies and backups.

```sh
cache=/path/to/city
work=$(mktemp -d)
ways=7639009,11023324,31513315,149988939,819224504
sheets=-1_0,-2_-5,-2_-6,-3_-9,-8_7,0_0
OPENBLAS_NUM_THREADS=1 python3 scripts/auckland/roadwidth_walks.py "$cache" "$work/walks.npz" --ways="$ways" --report "$work/fit.csv"
OPENBLAS_NUM_THREADS=1 python3 scripts/auckland/roadwidth_patch.py stage "$cache" "$work/review" --patch "$work/walks.npz" --packed Auckland-data
```

For a repeat measurement on an installed set, pass the saved pre-change widths as `--baseline "$work/review/before/widths.npy"` to roadwidth_walks.py. The original width patch helper verifies earlier hashes before any installation. After installing the reviewed width archive in a working copy, regenerate the projected join stream against the new kerbs before regenerating the one-metre pedestrian relief. The partial stream supersedes the same signed IDs in the ordinary overlap stream. Keep the full-sheet neighbours available on both sides of each seam.

```sh
node scripts/auckland/walk_sections.mjs src/auckland/streetscape-width-joins.js "$work/width-joins.json" --width-sheets="$sheets"
node scripts/auckland/terrain-footways.mjs --keys="$sheets"
node test/walk-sections.mjs "$work/width-joins.json"
node test/street-width-walks.mjs
node test/sidewalk-contact.mjs
node test/terrain-footways.mjs
node test/house-paths.mjs
node test/footways.mjs
```

The six sheet keys above also cover a 45 m collar for refreshing canopy and lamp placement. The five grouped relief packets have keys `-1_-2,-1_-3,-1_0,-2_1,0_0`. Other sheets in those packets retain their previous data. Rerun the existing sidewalk and entrance tests if extending the survey. Verify grade, door approaches, junction widths and both ends of the active walk before accepting new corridors.

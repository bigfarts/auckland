# Mapped housing on redeveloped lots

A dated footprint can cover one side of a new building while the surface infill picks up only the other side. This can leave a gap through a terrace and a wall across the actual driveway. A continuous strip of high laser returns alone cannot tell us whether there is a building between two roofs. Narrow alleys, overhangs and trees also produce that signal.

On 96 sheets with substantial infill, 651 pairs of nearby inferred buildings had enough cells for a gap check. Only 33 had broadly elevated returns across gaps of 1.2–5 m. The photographs showed many distinct roofs. Among 4,594 usable pairs of one inferred and one mapped outline, 1,439 had broadly elevated returns. This prompted a separate check for redevelopment using [closed building ways](renewed-sites.md), [the outline comparison](outline-audit.md), the [2024 Auckland surface and terrain grids](street-surveys.md) and [2024–25 aerial imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at 60 cm.

## Initial paired review

The first nine entries in the [site list](rebuilt.json) pair 14 LINZ outlines from 2017 and ten associated inferred fragments with 47 building ways. Each site is checked as a whole. The old positive IDs and synthetic fragments leave the active inventory together. All 35 previously enclosed address points remain inside a single outline each, and 20 more now fall within one. Some ways cover more than one dwelling. The way count and number of mapped addresses do not establish occupancy.

| Street and suburb | Former outlines | New ways | Address points before | After |
| --- | ---: | ---: | ---: | ---: |
| Walter Merton Road, Hobsonville | 4 | 11 | 9 | 11 |
| Alexander Avenue, Papatoetoe | 3 | 3 | 2 | 7 |
| Reeves Road, Pakuranga, two sites | 7 | 13 | 9 | 13 |
| Yeovil Road, Te Atatū Peninsula | 2 | 6 | 2 | 6 |
| Alabaster Drive, Papatoetoe | 2 | 3 | 4 | 6 |
| Beach Road, Campbells Bay | 2 | 4 | 4 | 4 |
| Playfair Road, Mount Roskill | 2 | 2 | 1 | 3 |
| Tōanga Place, Mount Wellington | 2 | 5 | 4 | 5 |

One translation per group, in decimetres, preserves each mapped party wall and alley. The search compares occupied and open ground with a threshold of 2.21 m above local terrain. Five interleaved groups are numbered by `(column + 3 * row) % 5`. The first four guide alignment and roof fitting. The last checks both. Across the ground that changes status, the number of disagreements with the check cells falls from 383 to 58. New ways must preserve a shared boundary of at least 3.2 m or leave at least 85 cm of separation. Mapped ground routes, including their full width, retain at least 50 cm of clearance. The process excluded a proposed group on Mataroa Road where a mapped driveway lay against an eave.

The height model compares the available roof forms in the [inferred roof fitter](inferred-groups.py) against returns at least 65 cm inside the walls. Each retained way supports a two-storey model. Using the walking height function, mean absolute error at 283 shared check cells fell from 0.274 m to 0.140 m. Each site improved. Across all 438 new check cells, the mean error is 0.144 m. On the photographs, 1,358 of 1,613 eligible samples showed a contrast above 17 levels of mean absolute RGB difference across the outer eaves. The optical check excludes party walls. Roof colour comes from the median interior colour after correcting for apparent building lean.

The check cells helped screen the final sites and belong to the same acquisition. These comparisons describe the retained sample only. Door and garage positions, wall colours, windows, exact party-wall construction, eave depth and construction dates remain estimates.

## Region-wide search

The additional 66 sites on 56 sheets start from a different question. Which older plans have lost support beneath their roofs or along their outer walls? This can find a redevelopment even if the old building has no inferred fragment beside it. The [search](rebuilt-search.py) flags an old plan with fewer than 91% elevated returns or fewer than 48% clear edge drops on the [outline audit](outline-audit.md). Trees and small yards can also trigger that test.

The search expands from each eligible plan to overlapping ways, the next old outlines and any touching terrace units. It also lists nearby standalone ways for separate review. Its 5,721 proposed groups require further checks. Only sites on the [reviewed list](rebuilt.json) marked `block` enter the new series. Each keeps its actual way ID and must contain an address point. The entire group must retain every previously covered address, measured separation and route clearance, unchanged owner records, and at least 12 shared test cells where the mean height error improves. The imagery and the laser readings must support the new outlines. A larger group must also clear all known trunk positions. Neighbouring properties, older sheds and new construction outside the reviewed group can remain incomplete.

| Measure on the additional sites | Earlier | Revised |
| --- | ---: | ---: |
| Footprints | 85 from 2017 plus 40 inferred | 224 mapped ways |
| Address points enclosed | 185 | 300 |
| Held cell disagreements, surface at least 1.60 m above ground | 2,715 | 526 |
| Held cell disagreements, 2.21 m | 2,797 | 444 |
| Held cell disagreements, 4.45 m | 2,887 | 354 |
| Mean absolute roof error, 1,698 shared test cells | 0.282 m | 0.119 m |

The height check also covers 2,859 cells in the new roofs, with mean absolute error 0.130 m. Across the new groups 8,546 of 10,547 exposed eave samples have optical contrast. The changed-cell counts in the table use only positions where one inventory contains a footprint and the other leaves the ground open. To test position separately, move the whole revised group 2 m north, south, east or west. At 4.45 m the actual placement wins on held cells against all 264 shifted groups. These checks helped select the sites. All height thresholds come from the same survey. The method does not infer title boundaries or verify paving and entrance locations.

Of the additional groups, 41 gain outlines and 25 keep the same count with a different arrangement. At Don Oliver Lane in Glen Eden one older outline gives way to 13 traced homes. In Avondale the Orchard Street group replaces two shapes with nine ways, including one separate unit. The campaigns together cover 75 groups, 149 earlier outlines and 271 current ways.

An optional discovery replay uses the pre-expansion audit (revision `98fd9b4a`) and the same `sources/` and `ways/` directories as the [original mapped search](renewed-sites.md#replay). If absent, generate the source directory as described there and create the way index with `replacement_sites.bucket`. Use the old audit rather than the revised atlas because the proposed ways are already occupied after installation.

```sh
PYTHONPATH=scripts/auckland python3 -c 'from pathlib import Path; import sys; from replacement_sites import bucket; bucket(*map(Path,sys.argv[1:]))' "$WORK" "$WORK/ways.gz"
python3 scripts/auckland/rebuilt-search.py "$AUDIT" "$WORK" "$WORK/groups.jsonl" --verify
```

Each proposal contains the sheet, former IDs, directly connected ways and adjacent candidates. The optional check verifies that all 66 reviewed groups can be recovered from this search. Candidate discovery is separate from the signed registration below.

## Replay

Use Node.js, Python with NumPy, Rasterio, Pillow and Shapely 2.1 or later. The same Geofabrik extract and building way format as the [residential review](renewed-sites.md) apply. Run from the repository root. The viewer uses the committed data directly.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
python3 scripts/auckland/rebuilt.py "$WORK/ways.gz" "$SURVEY" "$WORK/fit.json" "$WORK/check.json"
node scripts/auckland/rebuilt.mjs "$WORK/fit.json" "$WORK/data.js"
cmp "$WORK/data.js" src/auckland/architecture-rebuilt-data.js
node test/rebuilt.mjs "$WORK/check.json"
```

Optionally supply the original pre-pilot (revision `fd97d9ab`) [outline audit](outline-audit.md) folder as the final argument to `rebuilt.py`. The audit checks that each original ID occurred once, no new way occupied an old slot elsewhere, all positive IDs match their 2017 LINZ source and the old plan signatures agree. The walking guard checks the old shape, both roof signatures, colour, nearby inventory, mapped addresses and routes. The packed skyline checks every old span before applying any part of a site. The test also runs without the check file to exercise changed inputs, owner positions, mapped and generated access, vegetation clearance, collisions and all three walking detail levels.

Derived from Auckland Council surveying via LINZ under CC BY 4.0 and © OpenStreetMap contributors. The [replacement inventory](../../src/auckland/architecture-rebuilt-data.js) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [viewer credits](../../public/credits.txt).

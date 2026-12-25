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

## Homes beside mapped access

At 93 Reeves Road, 88 Sylvan Crescent and 348 Swanson Road, three old envelopes crossed five mapped service lanes or footpaths. Each site includes one old LINZ footprint and one inferred roof. The three sites together replace those six shapes with 14 OSM ways. The revised shapes contain 14 address points, including all 12 covered before. The access sites are separate from the regional discovery run above.

The same tests on changed cells give 94 disagreements before and 15 after at 2.21 m. At 1.60 m the counts are 93 and 16. At 4.45 m they are 98 and 11. Across 69 shared test cells mean roof-height error decreases from 0.205 to 0.064 m. A normal one-fifth holdout left only ten shared cells at the small Swanson pair. Refitting its roof on three fifths left 20 shared test cells. The other sites retain the original split. Optical contrast supports 318 of 363 samples along the exposed edges.

The two disconnected rows at Reeves are fitted separately. A single translation would occupy a mapped footpath. Each row uses a rigid translation on a 10 cm grid, considering only placements that clear the complete width of that path by more than 60 cm. Registration checks the exact route. The narrowest side gap at Sylvan is 81 cm between two OSM polygons. The check preserves that specific gap and both passage centrelines. Actual eave overhangs and title boundaries may differ.

Here the earlier street-facing entrance model put some steps directly against another home or into a fenced rear garden. Nine modelled doors instead face the surveyed shared access. Only the source footprint, wall choice and available clearance are constrained. Door position within that wall, glazing and finish are inferred. The mapped access does not establish paving across the entire setback. The check in `node test/court-facing.mjs` walks the paths in both directions with the normal obstacles, checks both Sylvan side gaps and checks the generated glass against the door openings.

## Two continuous roofs at 5 Ayr Road

This development shares a single registration with the six mapped ways at number 3. Number 5 has no current way in the source extract. The two synthetic IDs identify inferred outlines, each corresponding to one continuous roof, with no individual cadastral boundaries or invented unit suffixes. Four earlier shapes at number 5 (two LINZ and two infill) enclosed five of the eight address points. The revised pair encloses all eight. Both halves of the court must pass the original plan, nearby inventory, address and route guards together.

The surface and aerial image show two approximately 25.8 m runs with a level change of 50 cm, repeated recesses along the rear, and a continuous wall on the court side. The outlines in `adjoining.plans` were traced by hand against those sources. A common 10 cm eastward shift fits the survey grid. Each roof has one fitted plane with a 7% slope. Of 509 surface cells in the new outlines, 508 exceed 2.21 m above terrain. Optical contrast supports 188 of 210 exposed edge samples.

On changed cells held out of the shift fit, disagreements decrease from 42 to 10 at both 1.60 and 2.21 m, and from 45 to 7 at 4.45 m. The revised position beats four independent 2 m translations at 4.45 m. Mean absolute height errors for the 37 and 42 held interior cells on the two planes are 0.024 and 0.116 m. These checks use the same survey as the hand tracing.

The four regularly spaced address points on each roof suggest four dwellings. Entrance positions, steps and finishes are estimates. The viewer keeps each roof intact and omits projecting dividers at inferred boundaries. `node test/court-facing.mjs` checks all eight entrances, room glazing, stair extents and two-way walking clearance to the street. Passing the clearance test does not verify paving or public access.

## Five homes facing the shared drive at 16 Rogers Road

Two 2017 footprints and two inferred fragments occupied this site in Manurewa. Two of those shapes blocked 19.44 m of the mapped service lane, way 1567833441. The registration checks the exact lane and the surrounding inventory. The new eaves leave at least 60 cm beyond its modelled width. The walls leave at least 1.3 m.

One building way, 1087098257, gives a rough outline. The laser and 75 mm aerial record a row about 40 m long with alternating recesses, four narrow seams across the roof, and a change in pitch near the back. The five registered plans each enclose one address point, 16A through 16E. These are synthetic identifiers. The seams fall within 23 cm of the proposed divisions after correcting the image for lean. Interior boundaries, wall finishes, windows and steps remain estimates. The model places a door on each recessed wall facing the lane. A ground photograph would be needed to confirm the openings. The colour estimate for the whole metal roof uses the median RGB of two less reflective patches on the rear sheet (192, 134, 123). Glare washes out much of the shallow front pitch.

On changed cells withheld from the fit the footprint disagreements fall from 45 to 10 at 2.21 m, 43 to 12 at 1.60 m and 48 to 7 at 4.45 m. The 4.45 m check favours the registration over all four 2 m shifts. Of 202 exposed eave samples, 168 have contrast on the 60 cm image.

A [point check](rebuilt-court.py) separately refits the two pitches and checks the original returns in withheld square metres. Of 244 lower building returns along the front, 234 fall within 22 cm of the modelled wall. Ground returns inside the changed plans fall from 1,622 to 281. At a 2 m inset they fall from 279 to zero. Ground under the edges means the exact wall positions are uncertain. At 1,317 held roof returns, median absolute error is 12 mm and the 90th percentile is 31 mm. On the rear 157, median error falls from 396 mm extrapolating the shallow pitch to 14 mm with the steeper fold. These are checks against the same acquisition used for tracing.

For the optional point check use NumPy, Shapely 2, Pillow and laspy with lazrs. Supply [tile BB32_1427](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1427.laz) from the [Auckland 2024 classified cloud](https://doi.org/10.5069/G9HH6H8T) via OpenTopography, Woolpert, Regional Software Holdings Limited, Ministry for the Environment and Toitū Te Whenua LINZ. Use tile BB32_1000_1427 of the [Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via LINZ. Both are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The aerial input can be the original WebP-compressed TIFF or a directory of the four byte ranges listed in the script, each named `BB32_1000_1427-<offset>.webp`.

```sh
python3 scripts/auckland/rebuilt-court.py "$LAZ" "$ORTHO"
node test/court-facing.mjs
node test/manurewa-central.mjs
```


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

# Paired residential crossings

Some surveyed houses have a private drive from each street. A single inferred gate on the address road can send a driveway through the middle of a lawn. A second pattern is two parallel drives on one frontage. This pass corrects three examples using six observed approaches. Both street edges remain independent, even where the approach to a rear yard is almost perpendicular to the front walk.

* At 17 Cobham Crescent (4132434), one strip runs to the end of the house and the other comes from Nola Crescent. Remove the unsupported inferred front garage and its wide drive. Keep the original front door, stair and lawn. The coloured vehicles in the aerial image help identify the parking areas. They do not establish which doors were vehicle doors.
* At 2 Greenridge Court (3846183), the former side strip falls on grass beside the wide entrance. Shift its centre by about three metres at the street, widen at the street and flare again near the house and add the lane from Greenvalley Rise. Clip the private apron between the lane and the rear wall. The corner at the uphill bank is deliberately conservative. The roof projects over part of the apron and the shadow at the front obscures any garage opening.
* At 12 Cobham Crescent (4132390), two distinct strips reach the same street. Preserve the narrow verge and garden between the two crossings. The existing setback and letterbox planner uses both strips. The aerial evidence stops short of resolving the far end of the second parking area under the foliage.

The [trace records](../../src/auckland/streetscape-multiple-drive-data.js) use metres along the front and inward from the outer endpoint of the existing pedestrian path. Each lane stores a road ID and signature, an inner and outer point, the internal half-width and the width at the seal expressed as a half-width. The fitted approach ends at the first matching sealed edge with the usual 54 cm overlap. Both runs must pass the private access, court, tree, wall and grade checks. The apron is internal and creates no gate or kerb cut. The terrain, street polygons, measured doors, parcel geometry and vehicle simulation are unchanged.

The inferred shutter has a separate full wall signature. Each pair needs a unique outline row on the correct sheet, the unmodified approach signature and the rechecked lawn record for the same stable ID. The [archive replay](approach-identity.md) changes three checksums in the lawn table. All three pedestrian frames, stair counts and endpoints are preserved. No owner IDs move between tables.

## Source checks

The [image check](multiple_drives.py) uses distinct pixel centres in the central 70% of each approach. It excludes 1.02 m at the house and 1.97 m at the street, and leaves 38 cm around the inside of the apron. The first two percentages measure colour using the same green and mineral thresholds as [the lawn survey](entrance_lawns.py). The last percentage measures how often the paired 1 m elevation models differ by less than 20 cm. Ground cover is interpreted from the aerial shape and context as well as colour. Shadows, roof overhangs, cars and vegetation limit the precision of these estimates. Elevated pixels on a parking space do not imply an unobstructed laser survey.

| Plan and strip | 15 cm block | Pixels | Green | Mineral | Within 20 cm |
|---|---|---:|---:|---:|---:|
| 3846183 old line | BA31_1000_2746 / 18 | 1,095 | 83.3% | 5.2% | 100% |
| 3846183 front | same | 1,126 | 0% | 99.5% | 100% |
| 3846183 rear | same | 2,149 | 0% | 99.8% | 98.4% |
| 3846183 front flare | same | 87 | 0% | 100% | 98.9% |
| 3846183 rear apron | same | 1,132 | 0% | 99.9% | 61.1% |
| 4132390 first | BB32_1000_0424 / 32 | 902 | 0% | 97.7% | 64.4% |
| 4132390 second | same | 871 | 0% | 98.7% | 100% |
| 4132434 old line | BB32_1000_0424 / 29 | 2,260 | 73.5% | 20.6% | 99.0% |
| 4132434 Cobham | same | 1,272 | 0% | 79.3% | 69.1% |
| 4132434 Nola | same | 1,437 | 0.1% | 93.9% | 100% |

## The banks at Greenridge Court

At 2 Greenridge Court both entries have curved dark edges along the high side of white or grey paving. Above and below each edge, the elevation models indicate distinctly different levels. The unbroken metre grid spreads this rise onto both lanes. Split the terrain triangles at the observed line and fit a narrow, tapered shelf on each side. Keep the pavement below it, including the short front flare that disappears into the house shadow. The front drive narrows around the inside bend. Its updated alignment changes only this owner's approach checksum. The threshold, original lawn, stair, public street outline and road grades remain fixed. The kerb ramps follow the measured strips.

[Profiles](../../src/auckland/terrain-apron-banks.js) use the same plan frame with estimated upper and lower levels in NZVD2016. The image resolves a dark narrow edge but cannot reliably distinguish construction materials. The dark timber appearance is an estimate. The line near the obscured inner ends is interpolated and fades into the original survey. No railing has been inferred.

Each [control pair](apron-banks.json) contains the station in local u,v, a transverse direction toward the high side and two references as column, row and DEM elevation in the 1,200 m viewer sheet. Each source cell is at least 59 cm from the line in that direction with a DSM minus DEM difference smaller than 19 cm. The test compares these nearby references with the substrate 22 cm either side of the break at both detail levels. The mean absolute difference for the eight pairs is about 40 cm on the unsplit grid and 6 cm with the profiles. This is a check against the same survey used to estimate the two levels. It does not establish centimetre accuracy. The walking test checks the actual triangulated grade in both directions along both strips and the clearance to all new retaining obstacles.

## Replay

Use the local DEM, DSM and overview caches from [the entrance survey](entrance-walks.md). The Python check accepts multiple overview directories and reports fractions per thousand. The geometry test also checks the actual kerb triangles in both detail levels, adjacent approaches, posts, fences, ground contact and the unmodified pedestrian entries.

```sh
node test/multiple-drives.mjs
node test/apron-banks.mjs
node test/multiple-drives.mjs --survey > "$CACHE/pairs.json"
python scripts/auckland/multiple_drives.py "$CACHE" "$CACHE/pairs.json" "$OVERVIEW_CACHE"
node test/lawn-links.mjs
node test/entrance-lawns.mjs
node test/vehicle-crossings.mjs
node test/drive-sides.mjs
node test/yard-survey.mjs
```

[Auckland urban aerial imagery 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 DSM and DEM (2024) © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. NZ Building Outlines and NZ Primary Parcels via LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped streets and buildings © OpenStreetMap contributors. The combined table is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).

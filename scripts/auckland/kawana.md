# 18 Kawana Street, Northcote

[Slab coverage screening](nathan-residences.md) found long pieces
of two roofs on the southern side of Kawana Street. Four previous
NZ Building Outlines plans share source 1014 ending 6 May 2017.
3824571, 3860733 and 3824609 cross a later driveway and 3824570
spans the eastern wing and part of its paved forecourt.

[The project description](https://www.oneroof.co.nz/news/brand-new-multi-unit-tenancies-for-lease-in-northcote-40422)
identifies seven warehouses with loading canopies and a café with
a terrace at 14–18 Kawana Street. The mapped [eastern](https://www.openstreetmap.org/way/1184924022/history)
and [western](https://www.openstreetmap.org/way/1184924023/history)
rows date to 26 June 2023. [Driveway](https://www.openstreetmap.org/way/1184924021/history)
version 2 dates to 14 February 2024. All nine [NZ Addresses](https://data.linz.govt.nz/layer/105689-nz-addresses/)
points for number 18 fall inside the fitted wall outlines. Five
are in the east row and four in the west.

The [2024–25 aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_3049.json)
shows the seven separate loading roofs, rooflights, staff parking
and the open drive. Its tall roof edges lean in the image. The
2024 class 6 single returns in BA31_1000_3049 therefore define
the heights, major wall positions and the diagonal rear cut.
The two [Colliers](https://www.colliers.co.nz/en-nz/properties/absolute-a-grade-warehouse/nzl-unit-218-kawana-street-northcote-north-shore-city-auckland/nzl67037482)
[views](https://www.colliers.co.nz/en-nz/properties/near-new-super-high-warehouse/nzl-unit-7-14-18-kawana-street-northcote-north-shore-city-auckland/nzl67037735)
of the shared approach show dark panels, steel canopies, recessed
white office surrounds and the glass returns. [Barfoot & Thompson](https://www.barfoot.co.nz/property/commercial/north-shore-city/northcote/retail/90336)
shows the raised terrace and folding shopfront. Opening positions,
less visible returns, wall finishes and the parking layout are
estimates. The private elevated deck and stair volumes are solid.
The drive, bays and approaches remain open. No tenancy assumptions,
graphics or photographs are distributed.

The aerial and leasing photographs show a single concrete surface
through the court. Limit the driveway paint to the first segment
across the street edge, retaining both segments for movement.
The front planting strip includes three young crowns. In the raw
LAZ, class 3–5 returns in local windows of 2.62 × 1.88 m,
2.56 × 1.90 m and 2.60 × 2.28 m centred on (42.1, 3.4),
(47.15, 3.42) and (59.06, 3.7) respectively have median positions
(42.03, 3.39), (47.09, 3.50) and (59.14, 4.01). The 94th-percentile
heights above local median class 2 ground are 2.27, 2.54 and 2.87 m.
Only three low returns near (52.1, 3.58) support planting there,
so no additional tree is assumed. A further 107 class 3–5 points at
U 40–49 m and V 6.41–9.30 m and the street view support a raised
bed below the glass. Species and low spreads are estimates. The
office entrance faces the clear space beside the terrace steps.

## Survey comparisons

The local origin is NZTM2000 (1755367.5, 5925114.02). U runs clockwise
from east by `atan2(0.69,20.7) + 0.001` radians. V continues clockwise
by one quarter turn. All elevations use NZVD2016. The two long
roof systems have distinct slopes toward the shared drive, with
a rise of approximately one metre at V = 52.6 m. The office roofs
and the seven loading covers have separate planes.

| Area | m² |
| --- | ---: |
| Four earlier outlines | 3,686.1 |
| Retired ground area | 1,572.4 |
| Added ground area | 1,625.0 |
| Revised enclosed walls | 3,738.6 |
| Revised roof with projections | 4,217.7 |

The nearest retained plan is 3824424, 1.28 m from either revised
outline or roof. 3861477 behind the western row is retained too.
More than 63 cm inside the old-only footprint there are zero
single building returns above 12 m elevation across 1,014.9 m².
Within the same margin of the added roof there are 24,082 such
returns across 1,484.8 m². Point counts are survey evidence,
not independent measurements of each wall.

The old roof fixture near U = 45.79, V = 51.38 lies by the step.
Within a 1.21 m radius the median of 78 class 6 returns is 18.58 m.
Only one return reaches 21.47 m, with no support for the former
2.4 m square box. The isolated 11 m apparent tree at world
(−575.5, −5439.5) falls on the eastern high roof. Within 1 m
in both axes there are 79 class 6 points and no class 3–5 points.
Remove only that unsigned vegetation sample and matching packed stem.

## Replay

From the repository root, using the [Te Tiki](te-tiki.md) survey
dependencies, run

```sh
python3 scripts/auckland/kawana.py BA31_1000_3049.laz /tmp/kawana.json
node test/kawana.mjs /tmp/kawana.json
```

The Python command also accepts a single-return cache. It refits
the planes withholding one fifth of two-metre cells. Median and
90th-percentile absolute residuals across seven warehouse fits
were 1.12–1.21 cm and 2.89–3.10 cm. The seven loading covers
gave 0.84–1.43 cm and 2.62–3.17 cm. At the smaller office front
and terrace there are outliers reaching 23.16 cm at P90.

The second check uses the highest return per half-metre square
at least 63 cm inside the roof, including the earlier fit samples.
All 15,215 probes hit every level. Near median, mean and P95 errors
were 1.65, 5.93 and 10.30 cm. In the packed geometry these were
1.60, 5.89 and 10.12 cm. These checks reuse the same survey.

The Node test can also run without the JSON. It checks 19 fixed
heights, all four signed ranges including deliberately changed
inputs, both vegetation representations, 51 bays and 1,053 paved
yard samples. The six mapped routes have 6,873 clear probes, including
all 1,473 on the driveway. Previously 861 driveway probes lay
inside three obsolete plans.

Survey by Woolpert, © RSHL and Auckland Council via LINZ and
OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9). Aerial imagery
© Auckland Council and outlines and addresses © LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Mapped structures and access © OpenStreetMap contributors.
The derived site records in `src/auckland/architecture-kawana-plan.js`
are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

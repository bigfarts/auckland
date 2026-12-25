# 5–7 Byron Avenue, Takapuna

## Evidence and interpretation

Plan 3788511 includes the projections over the footway. The wall and
roof offsets come from the two flights of the Auckland 2024 laser survey
on 18 May, [tile BA32_1000_2705](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2705.laz).
[Auckland 2024 Part 1](https://doi.org/10.5069/G9HH6H8T) © RSHL and
Auckland Council via Toitū Te Whenua LINZ and OpenTopography.
[Aerial tile](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_2705.json),
Auckland Council imagery and NZ Building Outlines © Toitū Te Whenua
LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The roof image shows the four hips over the pavement, plant, two
terraces and the smaller sunshade. Its upper walls lean several metres
to the south-west. Use the measured vertical returns for the wall planes.

The OpenStreetMap extract © OpenStreetMap contributors, ODbL 1.0, has
one level on [324695466](https://www.openstreetmap.org/way/324695466)
and fourteen on [1058445581](https://www.openstreetmap.org/way/1058445581).
The latter is offset from the measured tower, and neither count describes
the complete combination of below-ground parking, podium and offices.
The [2005 Multiplex New Zealand Property Fund report](https://au.brookfield.com/wp-content/uploads/2019/03/New-Zealand-pds-052005.pdf)
records this address as AIA House, completed in 1989 with 13 office
floors and four parking levels, two shared with retail. The tower and
terrace heights support those thirteen office intervals at about
3.55 m each. The basement is outside the walkable model.

The [Bayleys ground-level listing and exterior](https://www.bayleys.co.nz/listings/commercial/auckland/north-shore/level-part-ground-floor-5-7-byron-avenue-takapuna-1507326)
and the [adjacent project](https://www.symonite.co.nz/project/spencer-on-byron/)
[photographs](https://unex.co.nz/blog/2023/02/23/unexs-balustrade-transformation-in-the-extensive-remediation-of-the-spencer-on-byron-hotel/)
show dark glass, pale curved returns, stepped balconies, white posts
and a steel cantilever above the pavement. No project or listing images
are distributed. The west core, both return strips and the two narrower
east strips also have strong vertical laser returns. Opening divisions,
opaque materials, optical strengths, ornaments and room details are
estimates. The dark coating applies to the marked form 1 glass. A signed
seed preserves the previous tenancy sequence. Solar glints and grazing
reflections remain, with lower normal reflectance and reduced transmission.
No signs, trademarks or trading claims are inferred.

## Registration

The same plate signature gates the skyline, street mesh, covered access
and light grid. Keep the original row and plant checks unchanged. The
1 m surface contours previously combined office walls and roof structures
into three jagged glass towers and a box on the top. The plate at
47.47 m carries the area of former slot 0. A separate screen at 74.67 m
and the roof core at 78.59 m account for upper returns. The inspector
reports the high edge at 78.986 m, 60.186 m above the survey datum.
Heights are NZVD2016 metres.

Slots 2–4 overlap three of the four folded canopy bays. The class 6 cloud
and aerial show 9.8 m spans across the front, with glazed front hips.
The old checked slot 4 lid treated this as a single horizontal surface at
24.7 m. Its five registration probes now check the fitted heights at the
original coordinates, and the survey replay separately checks their
local return medians. The [mapped footway](https://www.openstreetmap.org/way/1257632208)
crosses under the cantilever. The arcade is open for walking along and
beneath it, with the rear wall, doors and steel uprights retained as
obstacles. The mapped plan continues to cover the projected roof.

The listed entrance photograph shows a pale stone portal, paired glazed
doors, grey unit paving, a low timber-framed partition and planting boxes.
Low oblique returns on the forecourt support four clusters near 2, 7,
17 and 28 m along the street. Their heights include both the edges and
the plants. Returns from the latter two are sparse and from only one
flight. The fifth feature, a narrow partition, is from the photo alone.
Portal dimensions, shrub forms, planting depths, paving pattern and
individual opening widths are inferred. No claim is made about the
current moveable furniture or the interior. The planted boxes are solid
in the detailed and map-based tests, clear of the four main approaches.

## Reproduce

From the project root with the LAZ above and the Python dependencies
listed in [takapuna.md](takapuna.md), run the following.

```sh
python scripts/auckland/byron-house.py CL2_BA32_2024_1000_2705.laz byron.json
node test/byron-house.mjs byron.json
node test/roof-plant-check.mjs
```

Both flights contribute to the fit. The replay checks each high step
separately by flight, both slopes of every bay and the front hip, plus
the extent of vertical wall returns and the five former slot 4 positions.
The 7,024 upper-envelope controls are the highest single building returns
per occupied half-metre cell, 0.63 m inside the original plan. No height
threshold is applied to this comparison. The initial walking mesh reduced
the median absolute elevation residual from 1.470 to 0.124 m and the
90th percentile from 4.322 to 0.747 m. The 95th percentile is still
3.100 m. Edges, under-canopy points, parapets and equipment are included.
This is a fit check against the original survey. It cannot independently
establish the internal layout or the current appearance.

Without the JSON argument the viewer test still checks every rendered
level, the loaded city skyline, controls on every roof, the existing
registration, the opening in both light grids, dated row identity,
walkway clearance and floor heights.

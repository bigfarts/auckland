# Missing parts of urban buildings

## Screening the 2024 survey

Use the full set of active pages from [outline-rows.mjs](outline-rows.mjs).
For each Auckland 1:1,000 tile, [slab-coverage.py](slab-coverage.py)
counts class 6 single returns by metre. It rasterises all plans including
holes and adjoining pages, expands their mask by a cell and looks for
connected groups beyond it. Each occupied cell needs at least two roof
returns. A 3 by 3 closing can connect adjacent strips, but hole fills
never count toward area. Require 60 cells, 5 m spans on both axes
and an occupied patch with a distance transform of at least 2.5 m.

The group must have a large neighbour (over 160 m², excluding single
houses, compact homes and sheds) within 24 m of its bounding rectangle.
Median return height must exceed this neighbour's ground datum by 2.5 m.
Each output row lists tile, nearest ID, use, plan area, distance, cells,
height over that datum, P90 minus P10, mean X and Z of cell origins,
and X and Z spans. A class-6 observation alone cannot identify a wall,
tenancy or demolition. Check adjacent plans, date, current use, internal
courtyards, terrain, vertical returns and street approaches individually.

The pre-edit scan used 99 local point files and the 4,223-page outline
inventory. It found 212 groups including rows of houses, canopies and
partial structures at tile edges. This is a search sample concentrated
on developed sites, with incomplete regional point coverage. No page is
edited automatically. Inputs may be LAZ files or cached NPZ files with
an integer `xyz` array of the same class-6 single returns in millimetres
in X,Z,Y order. X is NZTM easting minus 1,756,000, Z is 5,919,600 minus
northing and Y is NZVD2016 height.

## Nathan Residences, Parnell

* On page 2_0 the scan found 891 occupied exterior cells near 3961180.
  Both LINZ plans 3961178 and 3961180 dated to May 2017 (source 1014).
  The earlier renderer also had a small inferred box −166256534247.
  Together they covered 662.8 m² of the measured 1,847.2 m² footprint.
* [Kalmar](https://kalmar.co.nz/project/the-foundation-the-nathan-residences/)
  lists completion in November 2023. [Peddlethorp](https://peddlethorp.co.nz/projects/the-foundation-precinct/)
  gives December 2023, five levels and commercial space at ground level.
  The [opening report](https://www.thefoundationvillage.co.nz/journal/prime-minister-opens-the-foundation-in-historic-parnell-precinct)
  appeared in March 2024. The 2024–25 ortho shows the L-shaped roof
  complete, with construction activity on the adjacent site.
* [OpenStreetMap way 1226630109 v2](https://www.openstreetmap.org/way/1226630109/history/2)
  supplies the unified identity, orientation, use and confirming storey
  count. LINZ address points along the two streets are preserved.
  The signed group replaces exactly three shells and their matching
  packed positions. Changed neighbours, footprints, attributes or
  approaches prevent the local change. One revised or claimed span
  keeps all three original distant shapes. The building has no
  additional owner in the regional skyline.
* [Auckland 2024 BA32_1000_3806](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3806.laz)
  resolves six sides on each plate. The lower terrace is at 74.5 m,
  upper roof at 81.3 m and two inset equipment screens reach 83.2 m.
  The measured porches at 66.79 and 67.02 m are outside those walls.
  Ground datum is 63.3 m. Alternating 2 m stretches of each edge give
  95th percentile outward distances within 22 cm of the interpreted
  lines on both groups. This estimates consistency of the visible roof
  edge. It does not determine the precise survey line of every wall.
* The architect's [Parnell Road view](https://peddlethorp.co.nz/wp-content/uploads/2021/05/JP1_4309-800x534.jpg),
  [Maunsell Road elevation](https://peddlethorp.co.nz/wp-content/uploads/2024/08/1a-800x576.jpg)
  and [garden-side view](https://peddlethorp.co.nz/wp-content/uploads/2021/05/JP1_6343-800x534.jpg)
  informed the bays, bronze upper storey, loggias, approach and planting.
  The roof tint uses the median over main roof hits in the ortho.
  Ground openings, sill heights, unphotographed returns, interior
  scenes and finish colours are estimates. The neighbouring 3961182
  is outside this registration. The end of a private drive running
  beneath that old footprint remains obstructed there.

## Street lamps

The regular spacing rule had inserted two masts in front of the building.
The [7.5 cm urban ortho BA32_1000_3806](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3806.json)
and the published views above show no matching lamp on either frontage.
Within 2.8 m of (2746.576, 752.732) and (2755.838, 728.25), the 2024
survey has 412 and 414 points excluding classes 7 and 18. Their maxima
are 64.258 and 64.435 m NZVD2016. The simulated lamp heads were at 72.91
and 71.09 m. Thin poles can be missed in a laser survey. These are the
only two inferred positions excluded by the combined evidence.

Require the current building, original approach, same side and unchanged
solved kerb position. Surveyed fittings and road signs remain eligible.
Rebuild with `node scripts/auckland/night-lamps.mjs --cells=2_0`, then run
`node test/nathan-lights.mjs` and `node test/night-lamps.mjs` to check
the walking columns, light field and unaffected adjacent lamp.

## Replay

```sh
node scripts/auckland/outline-rows.mjs > "$WORK/pages.jsonl"
python3 scripts/auckland/slab-coverage.py "$WORK/pages.jsonl" "$TILES"
python3 scripts/auckland/nathan-residences.py "$BA32_3806" "$WORK/nathan.json"
node test/nathan-residences.mjs "$WORK/nathan.json"
```

The scan result above uses pages preceding the replacement. For the
mesh comparison, take the highest laser return per half-metre square
among points at least 65 cm inside the survey ring. This gives 6,505
height rays, of which 4,021 fell outside the old outlines. Absolute error
at all three walking levels is 10.2 cm median and 24.2 cm mean. The
packed combined view gives 10.55 cm median and 24.46 cm mean. These
residuals compare to the fitting survey. The test also runs without
the optional file to check 13 heights at each level, revision guards,
collision and 4,026 samples on approaches, paths and their shoulders.

Survey via LINZ and OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T)
and [Part 2](https://doi.org/10.5069/G9M906V9), captured by Woolpert.
Elevations © RSHL and Auckland Council, 2024–25 urban aerial © Auckland
Council, NZ Building Outlines and addresses © LINZ, all [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Mapped plan and approaches © OpenStreetMap contributors. Derived site
records are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
No reference photographs or graphics are redistributed.

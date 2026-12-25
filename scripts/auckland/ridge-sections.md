# Parallel ridges at Western Springs

Two measured buildings in the Museum of Transport and Technology village
exercise the same roof and opening builder. This is a building registration
within the connected world. There is no camera, lighting or street preset.

|Building|LINZ outline|OSM way|Front facing along the path|
|---|---:|---:|---|
|Engineer's Cottage|3965685|[221133816](https://www.openstreetmap.org/way/221133816)|Southeast|
|Willow Cottage|3965681|[221133810](https://www.openstreetmap.org/way/221133810)|Northwest|

## Evidence

The starting plans are NZ Building Outlines © LINZ. Names and site positions use
© OpenStreetMap contributors, ODbL 1.0. The derived plan data are offered under
ODbL 1.0. We corrected the two outlines and roofs using [Woolpert's Auckland 2024 classified laser survey](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.042025.2193.1)
and [Auckland Council's 7.5 cm urban imagery from 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) on sheet BA31_1000_3946.
Both sources are available through Toitū Te Whenua Land Information New Zealand under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Four photographs by Bojan Jankuloski (Bjankuloski06) on Wikimedia Commons,
CC BY 4.0, show the frontage, pitches, stacks and the treatment of the two
verandas. The viewer contains measurements and original geometry. It does
not embed the photographs.

- [Front of Engineer's Cottage](https://commons.wikimedia.org/wiki/File:Front,_Engineer%27s_Cottage,_MOTAT.jpg)
- [Side and rear of Engineer's Cottage](https://commons.wikimedia.org/wiki/File:Side_view,_Engineer%27s_Cottage,_MOTAT.jpg)
- [Front of Willow Cottage](https://commons.wikimedia.org/wiki/File:Willow_Cottage,_MOTAT,_frontal.jpg)
- [Willow Cottage from the right](https://commons.wikimedia.org/wiki/File:Willow_Cottage,_MOTAT,_from_right.jpg)

## Reproduction

Download [the original 2024 LAZ](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3946.laz).
Run from the repository root with NumPy, SciPy, laspy and lazrs available.

```sh
python3 scripts/auckland/ridge-sections.py CL2_BA31_2024_1000_3946.laz /tmp/ridge-points.json
node test/ridge-sections.mjs /tmp/ridge-points.json
```

The first script projects NZTM coordinates into the original plan axes.
Every fifth diagonal band of half-metre cells stays out of both plane fits.
A robust 3D fit to each slope gives the common direction. A second fit in
this frame finds the intersections of the pitches. The plane windows and
the usable area were chosen after inspecting the whole cloud. This is
a check on the fit within one survey, not independent validation of the
choice of intervals or the date of the buildings.

The main breaks on the engineer's house occur 5.587, 9.159, 11.516 and
14.019 m along the depth axis. The rear porch is a separate lower surface.
The corresponding breaks at Willow are 3.380, 5.197 and 6.998 m. The
shallower veranda canopies are measured separately. The horizontal reach
of each slope, wall setbacks, chimneys, finials, stair counts and window
positions are estimated using the photographs and survey extents. The
published arrays in `architecture-ridge-plan.js` include these decisions.
The script recovers the sections and controls. It cannot regenerate the
architectural interpretation from the laser cloud alone.

The near geometry retains both verandas, the eastern lean-to entrance and
narrow corner boards. Walking levels use the same risers and avoid the
132 mm lift used on the pavement layer. The regional stream checks the
original packed range and all three position components before substituting
an outline. The walking stream checks the complete source row with or
without the optional roof observations. A later survey can invalidate
either registration without removing the underlying building.

## What the height check measures

All measurements are absolute vertical distances in millimetres to the
highest triangle at the same horizontal coordinate, using class 6 points
over the interior test areas above 15.5 m NZVD2016. Missing rays are counted
separately. The table shows the closest representation.

|Building|Returns|Misses before → after|Mean before → after|Median before → after|95th percentile before → after|
|---|---:|---:|---:|---:|---:|
|Engineer's Cottage|1,232|0 → 0|1,343 → 127|1,214 → 25|2,787 → 306|
|Willow Cottage|503|7 → 0|428 → 363|95 → 33|3,917 → 3,906|
|Engineer, fit checks only|251|0 → 0|1,322 → 122|1,195 → 26|2,735 → 703|
|Willow, fit checks only|103|1 → 0|361 → 284|99 → 31|1,633 → 1,670|

The upper tail remains large at Willow. A front corner contains 30 class 6
returns over 19.4 m, higher than the observed roof. Nineteen produced
a later return more than 2 m below the first from the same pulse and
flight strip. Eleven of the later returns were also labelled building.
The photographs and adjacent returns support an overhanging tree.
This is an interpretation. All high observations remain in the metrics,
including the slightly larger check-set 95th percentile.

Without a LAZ file, `node test/ridge-sections.mjs` checks both versions
of the source sheet, changed records, packed range rejection, crest and
slope heights at the three walking detail levels and the skyline, solid
facades, porch rails and 1,818 samples in both directions along the steps.
It does not establish the interior layout, materials on concealed walls,
the exact colour of paint or the current garden. Window views, rail and
timber profiles, garden plants and weathering are estimates.

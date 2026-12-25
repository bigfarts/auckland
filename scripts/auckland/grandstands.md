# Raked stands and suspended roofs

The [regional mesh audit](mesh-heights.md) identified three large
walking-to-distance changes among mapped shelters. The walking shelter
cap used the lowest perimeter level with a 13.8 m maximum. The distant
mesh used the full contour stack or a solid, multi-storey block. Checking
the other overlapping OpenStreetMap grandstand polygons found the same
problem on the west side of Mount Smart and large omissions at its south
end and at Avondale. Eden Park already has its own geometry.

## Evidence

Each registration checks the source sheet, outline, datum, level, class
and remaining feature fields including all the original height contours.
The separate skyline swatch can be pre-shaded. These registrations leave
the published LINZ outline and source heights intact. The atlas uses the
same plan helper to report the nominal upper structure, including the
structural cable masts, and the stepped profile. The edge of a spectator
bank, the projection of the canopy and the outline in the atlas can all
differ.

The positions use Auckland 2024 surface and ground grids at 1 m centres,
the checked-in Auckland urban orthophoto sheets and the published
outlines. See [data credits](../../public/credits.txt). Each origin is
in project metres. Project onto the normalized `along` vector for the
long axis and its perpendicular for depth from the field. Subtract the
archive base from surface height. Trace the persistent height bands and
check their limits, slopes, breaks and repeated peaks against the aerial
image before drawing sections. These are surveyed approximations. Small
members, wall returns, colours in shade and seating detail below a roof
remain inferred. The model represents the survey period. External links
provide context and observations, with no external photos in the viewer.

* **Ellerslie Racecourse**, sheet `3_3`, OSM ways
  [32342501](https://www.openstreetmap.org/way/32342501) and
  [32342507](https://www.openstreetmap.org/way/32342507). The first
  canopy changes from the 22 m leading strip to a higher rear roof. The
  second falls from 23.1 m to 22.7 m before a barrel vault peaking near
  28 m. The [Ascot rooms and trackside stand](https://www.aucklandracing.co.nz/precincts/ascot-stand/),
  [Ellerslie general admission](https://www.aucklandracing.co.nz/precincts/general-admission/)
  and [racecourse aerial reference](https://www.aucklandracing.co.nz/wp-content/uploads/2023/11/ATR-Annual-Report-2023-compressed.pdf#page=17)
  establish the arrangement of the two public fronts. The covered
  service lane through the eastern end of Ascot remains open.
* **Mount Smart**, sheet `4_5`, OSM ways
  [92543593](https://www.openstreetmap.org/way/92543593),
  [92543596](https://www.openstreetmap.org/way/92543596) and
  [92543598](https://www.openstreetmap.org/way/92543598).
  The east canopy slopes down around 7.5 cm per metre from the leading
  edge. Five sets of high returns near depths 16–20 m align with the
  repeating roof ties. The Colin Kay canopy turns out at both ends and
  has a second, shallower pitch. The South Stand surface climbs roughly
  0.35 m per metre, including the uncovered front section. Model the
  bank as stepped seating. The [Auckland Stadiums venue guide](https://www.aucklandstadiums.co.nz/our-venues/go-media-stadium-mt-smart),
  [seating plan](https://cdn.aucklandunlimited.com/stadiums/assets/media/mt-smart-seating-layout-sport.pdf)
  and [Tūpuna Maunga aerial reference](https://maunga.nz/the-ancestral-mountains-of-auckland)
  inform the covered sides, major seating bays and lounge bands. Rows,
  openings, intermediate sections and capacity are approximate.
* **Avondale Racecourse**, sheet `-5_3`, OSM way
  [507512494](https://www.openstreetmap.org/way/507512494).
  Distinct high bands at roughly 14–16 m, with a low appendage and
  a passage between the eastern and central wings, are visible in the
  survey and aerial. The [club site](https://www.ajc.co.nz/) and
  [heritage images](https://heritageetal.blogspot.com/2026/10/the-public-stand-ode-to-avondale.html)
  document the site. The present-day use of each wing is unverified.

All four existing direct skyline records call the walking section builder
at reduced detail. Avondale and the South Stand were absent from the
panorama. The two additions check the vertex and index counts and the
hash of the entire packed position stream before appending geometry.
The collision strips follow occupied returns and banks. Public route
checks exercise the same district obstacles and the lowest triangle
above the ground at the lane centre and both margins. The seating
itself has no walkable interior.

## Replay

Use the inputs and environment from [the mesh audit](mesh-heights.md).
The 90 regression probes are equally spaced scanline indices from the
5th to the 95th percentile of each stand's interior grid. The full review
uses every 1 m grid centre at least 65 cm inside the original ring.

```sh
node test/grandstands.mjs
work=screens/stand-review
mkdir -p "$work"
python3 scripts/auckland/stand-review.py sites "$ATLAS" "$ELEVATION" "$work/sites.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/sites.jsonl" > "$work/levels.jsonl"
python3 scripts/auckland/stand-review.py report "$work/sites.jsonl" "$work/levels.jsonl"
```

The table is a same-survey geometry check. Columns give grid centres,
near misses, mean absolute vertical residual on available hits, and mean
absolute change near to far on common hits. All distances are metres.
The former walking shelter filled the whole mapped polygon. The new
mesh leaves gaps at some projections and service margins, especially
around open walkways and outer returns. Errors at misses are unobserved.

| Plan | Centres | Near misses | Former near | Near | Far | Change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3757167 Avondale | 4,583 | 118 | 7.901 | 1.014 | 1.017 | 0.013 |
| 3997405 Ascot | 3,326 | 141 | 16.421 | 0.777 | 0.761 | 0.050 |
| 3997407 Ellerslie | 3,437 | 34 | 10.175 | 0.441 | 0.471 | 0.032 |
| 3994873 South | 2,296 | 0 | 3.220 | 0.254 | 0.207 | 0.139 |
| 3994889 Colin Kay | 5,801 | 239 | 11.621 | 0.747 | 0.730 | 0.021 |
| 3994890 East | 3,075 | 152 | 8.934 | 1.089 | 1.051 | 0.021 |

Of the 22,518 positions, 21,294 had a surface at least 3.5 m above the
terrain. Of these, 295 lacked a walking hit. The 684 total walking misses
include low or open ground. As a sensitivity check, using the ground grid
for every miss gives near errors of 1.162, 1.018, 0.608, 0.254, 0.821 and
1.135 m respectively. Cable returns are spread over multiple cells in
the 1 m surface. Thin members in the mesh cross far fewer rays. These
measurements cannot independently validate individual seats, glazing,
today's roof fixtures or the underside clearances in the real building.

# 35 Landing Drive, Māngere

The large two-sided office uses the surveyed span in [roof-spans.md](roof-spans.md).
Its public-facing side has a planted berm sloping towards both ends. A concrete
walk crosses the parking aisle to the middle of the long glazed wall. The
ordinary commercial access rule previously projected a 152 by 15 metre pad of
asphalt across both banks. The renderer also treated the two mapped walls
at the inner edges of the berm as a 1.12 metre high garden fence with piers.

## Evidence and coordinates

* [Auckland Council via LINZ, Auckland 0.075 m urban aerial photos 2024–25](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0703.json)
  under CC BY 4.0, plus the adjoining BB32_1000_0704, 0803 and 0804 chips.
  The visible bay ends, orientation, paired dividers, short motorcycle spaces,
  transfer stripes, central crossing, narrow islands, grassy slopes, curb
  lines and small crowns were read from the orthophoto.
* [Foodstuffs North Island head office case study](https://environment.govt.nz/assets/what-government-is-doing/fast-track/Dominion-Road/17.12-foodstuffs_north_island_head_office-case_study.pdf)
  and [NZ Green Building Council](https://nzgbc.org.nz/case-studies/foodstuffs-landing-drive)
  provide design context for the earth banks and dedicated parking.
* © [OpenStreetMap contributors](https://www.openstreetmap.org/way/755813734),
  ODbL 1.0. Keep the mapped building, service way 755813728, through walk
  755813729, returns and perimeter paths 1089394335–36, and aisles
  817820372–77 and 1089394334. The exact two parking polygons and two
  interior wall polylines also have to match. The source sheet is 1_12.
  A future set of individual parking polygons inside the court cancels the fit.
* Ground height and vehicle support come from the published Auckland
  2024 elevation grid via LINZ, RSHL and Auckland Council, CC BY 4.0.
  No change to the elevation grid, flight operations or the office footprint.

For independent registration use EPSG:2193 origin E 1757467.51, N 5904901.083.
In scene metres (east, south) the first axis follows the front edge, in
the direction (0.951535, -0.3075403), normalised to unit length. The next
axis points into the building. In [landing-bays.json](landing-bays.json),
each row is [first stripe midpoint U,V, last stripe midpoint U,V, roof codes].
Each character is one bay. The codes w,s,d,b,r mean an apparently white,
light grey, dark, blue or red roof. x is apparent occupancy with uncertain
paint. A period means clear or insufficient evidence. These are coarse
aerial observations. No identifiable vehicle details are used. The vehicle
model, hue, orientation and offsets within a bay remain approximations.
Short-stay paint and the two loading boxes are indicated without text.
The special bays have no simulated vehicles. The observed rows cover the
main front court. Uncertain sections along the perimeter and unrelated
employee lots are outside this fit. It supplies no live occupancy information.

The interior walls follow the two mapped polylines. Their concrete finish,
thickness and low coping above the adjoining earth are inferred. Aerial
photography shows a narrow strip in each location, with no evidence for
separate masonry piers. The exposed face follows the slope rather than a
repeated constant height. Plant species, close tuft distribution and heights
are estimates. The narrow median finish is represented on the same surface
mask as the aisle. The existing route graph and walking contacts are retained.

## Replay

Run `node scripts/auckland/landing-bays.mjs` to compare the packed result
with a fresh fit. Add `--write` after editing the row controls. This uses
the regular city parking rules. Of 509 ordinary stalls in 31 traced rows,
389 had possible occupants. Two drawing levels, existing routes, body
envelopes, planted roots and wheel contacts left 344 placements. The 22
grade rejections and 23 tree conflicts retain their empty markings.

Run `node test/landing-bays.mjs` to verify ownership across 60 m streamed
blocks, full replay against the surrounding mesh, both directions of
travel, the central footpath, the two mapped walls, the planted strips
and rejection of changed evidence. The survey does not fix luminaire
heights or exact operating states.

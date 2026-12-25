# Coincident tower walls

The Auckland skyline stores several exterior contours per building. Each cut
can contain most or all of a higher one. Historically the builder associated
a higher cut with an earlier roof if at least half its corners passed a
point-in-polygon test. On a shared plane a corner on the boundary could fail
that test. This could create two differently spaced window grids occupying
the same wall between a podium and a setback.

`upperFloors` in `architecture-towerlines.js` first makes the usual
corner assignment. For a non-special skyline profile over 22 metres it
then checks higher possible supports, requiring all of the following.

* At least 2.61 m of collinear wall facing the same direction.
* At least 1.86 m of remaining rise on the upper tier.
* No point sampled at intervals up to 0.37 m along any upper wall
  extends over 0.81 m beyond the support. The exterior length must
  account for less than 42% of the perimeter. This allowance covers
  small disagreements between simplified metre-grid contours.

The upper wall starts at the highest qualifying deck. Its floor spacing
uses the existing profile. Each newly seated volume has a downward
soffit at the bottom of the 47 mm wall return, so a projecting chord cannot
expose an open gap. Each ring, roof elevation and ground outline stays in
place. Independent wings, large projections and the packed lower buildings
keep the previous treatment. This is a geometric continuity correction.
Individual storey counts and façade types remain estimates.

Run `node test/tower-setbacks.mjs --all` to compare against the corner
test, resample each wall at 87 mm, check coverage inside each upper cut
and locate the actual soffits in the skyline and all three walking meshes.
The initial direct skyline had 27 affected cuts in 24 plans. The Elliott Hotel
uses a separate walking shell. There were 152,985 covered positions out of
154,018 at 313 mm spacing, with over 93% covered on each cut. Within these
24 plans, pairwise overlap of same-facing coplanar wall intervals between
different roof heights fell from 14,733 m² to 479 m². This metric counts
each overlapping pair separately. It excludes physical trim, the small
wall returns and all unchanged buildings.

# Shared private driveways

A measured driveway can connect several plans even when the road
archive contains no driveway centreline. The [lane records](../../src/auckland/streetscape-back-lanes.js)
use the existing approach materials and follow the terrain. Only the
runs marked as mouths can lower a kerb. They continue to the first
seal on the named road, with the same overlap as other observed
driveways. This adds no mapped route, traffic or public right of way.

## Meliora Place, Avondale

The first record covers two garages, 3704152 and 3705725, and the
approaches between house plans 3705291 and 3705726. The public road is
[way 29171583](https://www.openstreetmap.org/way/29171583). The old
drive was missing and the inferred back shutter faced a fence. The
road-facing stretch widens into adjoining concrete pours. Two separate
parked cars, a canopy and building shadows obscure parts of the paving.

The measured frame has its origin at viewer XY (−6433.25, 3319.80).
W points across the driveway along the unit vector proportional to
(.900, .435). T points towards the street along (−.435, .900) after
the same normalisation. All distances below are metres.

* The private lane runs between W ≈ 0 and W ≈ 3. The rear apron
  reaches the short east wall of 3704152 at W ≈ −2.09, T ≈ −7.32.
  The position of the parked car, low returns and closing diagonal
  boundary favour this end over the former south-facing opening.
  The shutter side is inferred, and the existing estimated width
  survives only when the wall and crossfall allow it. The other
  garage keeps its opening at W ≈ 6.22, T ≈ 14.48.
* The two long parcel guides have summary heights over multiple
  segments. The west divider reaches T ≈ 18 and the east divider
  T ≈ 6.3. The strip of grass beside the green roof remains. Only
  the three measured open intervals on the matching guides are
  cut. Both supported returns at the rear stay in place.
* For a check on open ground, use the last return of each pulse.
  Subtract the median elevation of the nearest four class 2 points.
  In the lane core, .32 < W < 2.60 and .10 < T < 36.60, there were
  no last returns between .21 and 2.30 above ground. Within .37 of
  the three open boundary intervals, 973 returns were below .18
  and only one between .45 and 2.10. The two retained longitudinal
  sections had 159 returns between .45 and 2.10. The aerial and
  intensity changes are important too. Bare lawn alone can give
  equally good ground clearance.
* The three pours meet one continuous crossing. Laser intensity and
  ground transects along T − .43W place the existing gutter just
  beyond the public path. The lateral strips between about W −2.3
  and 5.6 remain low there. The road and path stay on the viewer's
  current alignments. Hidden slab corners, concrete finish, joints
  and the precise limit of the driveway are estimates.

## Controls

The registration includes owners and a local context window in
decimetres on sheet `-6_2`. The context matches footprints, bases,
classes, roads, paths, barriers and address records. A revised roof
angle does not change the match. A replacement garage, new mapped
drive or moved road invalidates it. The side cuts also require the
same centre key, direction, parcel type and stored height. The
[checks](../../test/back-lanes.mjs) exercise both detailed tiers,
the lowered kerb, surviving fences, both shutters, planted setback,
changed inputs and two-way pedestrian travel. Run `node test/back-lanes.mjs`.

## Sources

* [Auckland 2024 Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T),
  tile BA31_4237, © Regional Software Holdings Limited via LINZ.
  Subtract 1756000 from NZTM easting and subtract northing from
  5919600. Elevations use NZVD2016.
* [Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  tile BA31_1000_4237, © Auckland Council via LINZ. Two contiguous
  native 512 px blocks start at (−6451.2, 3273.6) and (−6451.2, 3312)
  on the viewer grid, 7.5 cm per pixel. The 60 cm overview extends the
  comparison to the road. NZ Building Outlines and parcel guides
  © Toitū Te Whenua LINZ. These sources are CC BY 4.0.
* Road and path geometry © OpenStreetMap contributors. The derived
  registration is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [viewer credits](../../public/credits.txt).

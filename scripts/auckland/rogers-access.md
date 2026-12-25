# Rogers Road rear access

The garage at plan 4174433 faces Toro Lane but exits to Rogers Road.
The branch passes through a gate into the wider turning space by
4174434. A distinct lighter driveway on the northern side, OSM way
1567833441, already serves the adjoining site. Preserve that geometry.
The [viewer registration](../../src/auckland/streetscape-back-lanes.js)
applies only with matching parcel, address, structure, barrier and
way records. Run `node test/rogers-access.mjs` to check both detail
tiers, the garage threshold, the lane, the kerb and walking clearance.

## Measurements

* Use viewer metres from the middle of the shutter at (12731.75,
  19053). Axis W is (.9369802048, −.3493824492), T is (−.3493824492,
  −.9369802048), positive toward Toro Lane. The stored frame uses
  W and −T. The width of the shutter and position beneath the eave
  are approximate.
* The aerial shows a driveway between two parallel boundaries. Set
  D to T − .0334 W. The older strip is centred near D 17.2, and the
  brighter strip near 20.9. In the laser survey the median intensity
  rises from about 1,230 at D 18.8 to 2,540 at 19.4. Across the other
  edge, tree overhangs obscure parts of a longitudinal strip of
  brighter paving. Keep a 2.67 m strip clear of both boundaries.
* For a ground check use the last return of each pulse, excluding
  classes 7 and 18. Subtract the median elevation of the nearest
  four class 2 returns. Between W −48 and −4.5, within 1.37 of D
  17.2, there were 1,777 points. None stood between .24 and 2.25 m
  above the ground. Aerial shadows around W −5.4 are consistent
  with a narrow gate. The model keeps its aperture open. The style
  and position of any moving leaves cannot be established.
* The surface widens beside parked vehicles and reaches the west
  side of the house. Use the continuous strip on the garage axis,
  the corners of the apron and the darker ground returns to trace
  this area beneath vehicles and vegetation. Between T 13 and 18.5
  median ground intensity rises from about 1,740 at W 8.1 to 3,670
  at W 9. The apron stops near W 8.5. Its other edge near T 19
  abuts grass and a band of elevated returns before Toro Lane.
  No crossing is made there. Exact hidden edges, the slab finish
  and individual joints remain estimates.

## Entrance at 4174434

The aerial shows a broad flight perpendicular to the north side of
the house. Its outer edge is at W 4.7 and its foot near T 10.6.
The landing extends back to the recessed part of the wall. The
former procedural door faced a planting bed to the east, several
metres beyond these stairs.

The flight in [the registration](../../src/auckland/architecture-court-stair.js)
is measured outward from the wall between W 6.84 and 9.31. Set V
to T − 8.7814 − .016078 (W − 8.0771). Select last returns of class
below 7 between W 5.2 and 9.4 in the laser tile cited below.

| V (m) | Returns | Median height (m NZVD2016) |
| --- | ---: | ---: |
| −.44 to .64 | 74 | 31.438 |
| .69 to .98 | 24 | 31.323 |
| 1.00 to 1.30 | 22 | 31.146 |
| 1.33 to 1.58 | 21 | 30.939 |
| 1.62 to 1.824 | 18 | 30.766 |
| 1.91 to 2.14 | 19 | 30.637 |

Keep the measured landing at 31.436 and distribute the drop over
four exposed treads and the last step onto the loaded apron. This
makes the steps a little shallower than the point profile where
the loaded ground is high. Elevated returns near W 4.7 follow the
western edge of the landing and descend with the flight. The type
of railing, the door position along the landing and the exact
number and depths of treads are inferred. The measured paving
continues to W 10.3, past a projecting wing in the loaded outline.
Keep 4.41 m of stair clear of that wing and preserve the wall.

The entrance follows this fit only while the same unobserved wall,
the garage court, the landing clearance and the ground profile
agree. The test checks the uphill and downhill approach, the
returned landing, the walking surface and the mesh of every tread.

## Adjacent parking at 4173994

Two lighter tyre strips end on the grass near W −27.4, with a parked
car spanning them in the aerial. A second car is parked diagonally
on a trapezoidal area closer to the wall of the house. Keep the
pedestrian entry separate. No shutter is identified here.

In the unoccupied interval from W −44.2 to −35, select the last laser
return of class below 7. Median intensity on the strips was 2,473
at D 12.81–13.60 (64 returns) and 2,385 at D 14.15–14.82 (59). The
strip between them, at D 13.72–14.02, had a median of 3,229 (29).
Median elevations were all within 8 mm, in agreement with a narrow
flush grass centre. Use this distinction locally. Return intensity
varies between surfaces and flights.

The crossing through the front boundary follows these strips.
The adjacent lane's divider at D 15.36 stays in place. Outside
the property the aerial and surface returns show unbroken hard
ground to the neighbouring drive. The two lowered kerb sections
abut here. Concealed edges of the parking pad remain approximate.

## Sources

* [Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  © Auckland Council via LINZ, native 7.5 cm. For
  [BB32 1427](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_1427.json)
  use tile columns 5–6 in row 1 and 4–6 in row 2, zero based.
  The metadata gives the collection interval of 31 January 2024
  through 5 March 2025 UTC. The exact flight date is unspecified.
* [Auckland 2024 Part 1](https://doi.org/10.5069/G9HH6H8T),
  [BB32 1427 laser points](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1427.laz),
  4 June 2024 by GPS time, © Regional Software Holdings Limited
  via LINZ and OpenTopography. Subtract 1756000 from NZTM easting
  and subtract northing from 5919600. Heights use NZVD2016.
* NZ Building Outlines, addresses and primary parcels © Toitū Te
  Whenua LINZ. These sources are CC BY 4.0.
* Mapped ways © OpenStreetMap contributors. The derived
  registration is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [viewer credits](../../public/credits.txt).

# Driveways offset from the garage centre

An unbroken straight route to the road can still cut through a front
garden. Check the entry, turning area and crossing separately. Here
the evidence is the [2024–25 urban orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
the [2024 one metre surface and terrain grids](street-surveys.md),
mapped ways and the active survey plans. The registration describes
visible pavement, including approximate connections through short
obscured areas. It does not establish garage openings, paving
materials or the extent of vehicle access under cover.

Use W across each garage face and T outwards, in metres from the
existing shutter centre. The [data](../../src/auckland/streetscape-back-lanes.js)
gives x, z and the unit vector (c, s) of W. The T vector is (−s, c).
Subtract 1756000 from NZTM easting and subtract northing from
5919600 to obtain viewer x and z.

## Golf Road

The light crescent around a grass island serves 3719386 and
3719387. At W −8 the turn crosses T 1.4. At T 7 the visible
limbs are near W −15.7 and W 0. The western run meets Golf Road
at W −16.1. Retain the full-width sidewalk on way 1213496292
and the existing narrower driveway on 1034316247 to the east.
Where the eastern arm disappears into a tree shadow, end it at
that mapped access. Do not add a second road crossing. No claim
is made about the adjoining gravel strip outside the parcel.
The house and garage retain their existing entrances, including
the inferred orientation of the shutter.

## Hall Avenue

At plan 4121023 the driveway is centred 2.5 m to the side of
the inferred shutter. It crosses mapped footway 1513924335
before reaching the kerb. The 7.5 cm aerial shows a parking
bay beside 4121025, a low cover between T .4 and 8, a vehicle
and trees. Ground returns are visible down the middle of the
drive beyond the cover. The shape under it and the merge into
the bay are inferred from their respective ends. The registration
adds paving only. The clearance and support positions of the
overhead structure are uncertain.

## Verification and sources

Run `node test/offset-lanes.mjs`. Check both detail tiers, surviving
fences, original shutters, kerb cuts, guards and two-way pedestrian
traversals of the approaches. The two fitted areas cover about 160
and 176 m² before overlap with public paving.

* © Auckland Council via LINZ, 7.5 cm orthophotos at native resolution.
  Use zero-based columns 9–10 and rows 2–3 on
  [BA31 4834](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_4834.json)
  and columns 7–8 and rows 17–18 on
  [BB32 0208](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0208.json).
  The metadata gives the collection interval 31 January 2024 to
  5 March 2025 UTC. Individual flight dates are unspecified.
* Auckland elevations © Regional Software Holdings Limited via LINZ.
  NZ Building Outlines, parcels and addresses © Toitū Te Whenua LINZ.
  These sources use CC BY 4.0.
* Mapped ways © OpenStreetMap contributors. Derived registration
  data use [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [viewer credits](../../public/credits.txt).

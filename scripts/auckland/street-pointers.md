# Surveyed yellow road pointers

The records in `src/auckland/streetscape-pointers.js` cover nine triangles
in the carriageway, each accompanied by a small blue raised stud. They
represent visible road paint. These observations do not establish the
locations or working condition of any underground service.

## Sources and checks

The [Auckland Council 2024–25 urban aerial survey via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
is licensed under CC BY 4.0. Locations are in the viewer's NZTM-derived
metres. Subtract 1,756,000 from easting and subtract northing from
5,919,600. OpenStreetMap ways constrain the matching road. The nominal
way centre can differ from the painted stripe by almost a metre.

KartaView contributor 40982 and Grab supplied
[Flat Bush School Road, 6 October 2020](https://kartaview.org/details/3587601/58)
and [Selwyn Road, 23 May 2021](https://kartaview.org/details/3644289/128).
The observations adapted from these views here and in the pointer module
are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Original photos are not embedded.

| Sequence | Frames | 7.5 cm image | Stripe station x, z | Stud |
|---|---|---|---|---|
| 3587601 | 28–29 | BB32 0632 | 14900.61, 13378.44 | Across |
| 3587601 | 30–31 | BB32 0632 | 14882.55, 13374.06 | Across |
| 3587601 | 50–51 | BB32 0631 | 14706.30, 13331.15 | Across |
| 3587601 | 53–54 | BB32 0631 | 14676.38, 13323.88 | Across |
| 3587601 | 57–58 | BB32 0631 | 14638.74, 13314.61 | Across |
| 3587601 | 87–88 | BB32 0630 | 14354.38, 13244.70 | Across |
| 3644289 | 93–94 | BA32 4335 | 16679.14, 4496.45 | Beside |
| 3644289 | 115, 118 | BA32 4336 | 16836.48, 4479.92 | Beside |
| 3644289 | 126–128 | BA32 4336 | 16895.00, 4437.68 | Beside |

First find a triangular mark and blue stud in the lower part of a street
view. Confirm the direction of the triangle in a second view. Intersect
rays through the base and point using the camera fits described in
[the street cladding survey](street-cladding.md). At 4000 px width,
the stud centres for the final row are approximately (2157, 1617),
(2251, 1704), (2634, 2015). These give a street-frame estimate near
16894.40, 4438.20. Check the newer image for the stripe and a triangle
on the same side. On the native tile BA32_1000_4336 the stripe crosses
near column 1266 and row 7969, about 0.7 m along the street from the
camera estimate. Use the aerial position. An earlier pointer in frames
18–19 of 3587601 lacks a clear 2024 match and is omitted.

The two observed arrangements place the blue stud on opposite sides of
the centre stripe relative to the triangle. The body is about 45 cm wide
and 52–54 cm long, with the closest edge about 10 cm or 17 cm from the
stripe. These dimensions and the stud offsets are estimates from the
perspective views. A few of the later aerial marks are visibly worn.
No inference across unobserved streets is made.

Run `node test/street-pointers.mjs` for road identity, direction,
pavement clearance, duplicate suppression, stud offset and ownership.

# Bandstands and park stages

Four registered park structures have open sides. They formerly inherited
solid domestic envelopes. Albert Park has its own earlier bandstand survey
and remains separate.

The controls use the [2024 Auckland laser survey](https://doi.org/10.5069/G9HH6H8T)
and [Auckland 2024–25 urban orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
Regional Software Holdings Ltd, Ministry for the Environment, LINZ and
Auckland Council, surveyed by Woolpert, CC BY 4.0. LINZ building outlines
and OpenStreetMap contributors supplied plan and pedestrian records.
No source photographs or point clouds ship with the models.

## Survey controls

Use NZTM east minus 1756000 and 5919600 minus north for x and z, and
NZVD2016 metres for y. A positive plan angle takes the local u axis
toward positive z. Rotating the orthogonal v axis by the same angle
puts v on the entry flight. For an octagonal roof let r be the maximum
of |u|, |v| and (|u| + |v|)/(1 + k). Fit centre, bearing and roof height
to class 6 returns within 7.5 metres of the initial archive centre. Use
a soft L1 loss at 5 cm scale, refit to residuals below 12 cm and exclude
the finials. The reported errors are medians on that trimmed roof fit.
They do not measure the accuracy of the railings, walkable steps or trim.

* Pukekawa, Auckland Domain, 4014983. Tile BA32_3805, 623 roof returns,
  21 mm. A quartic captured the bell profile. The model samples its
  varying slope at intervals down to 25 cm. Deck 65.29 m. Low returns
  across the public approach confirm a second pair of shallow steps
  beyond the circular court, along OSM way 586404605. Native 7.5 cm
  aerial transects at 55 cm intervals along way 586404604 show a red
  approach about 4 m across between the lower step and the flare onto
  the transverse footway. Use 3.92 m clear of the grass fringe and
  2.75 m between the lower cheek walls. A penultimate centre point
  keeps the surveyed walk from cutting across the western lawn.
  The [heritage entry](https://www.heritage.org.nz/list-details/2615/2615)
  and [restoration photographs](https://www.resene.com.au/blackwhitemag/10-banding-together.htm)
  inform the moulded plinth, ironwork and roof finish.
* Auckland Zoo, Western Springs, −658696299. Tile BA31_3845, 720 returns,
  22 mm. The survey centre lies 1.17 m south of the outline centre.
  The copper roof follows 15.7004 − 0.332385 r up to the raised vent.
  Deck 10.11 m. [Auckland Zoo, 100 Years, 100 Stories, pp. 100–101](https://shop.aucklandzoo.co.nz/cdn/shop/products/AZ_100Years_Book_1080x1080_1Rotunda.jpg?v=1669753366)
  shows the basalt base and crossed rails. The photographs predate the
  renewal, so the present rail details are uncertain.
* Cornwall Park, 3984982. Tile BA32_4308, 2,379 returns, 18 mm. The
  fitted k is 0.571706, giving alternating broad and short faces. The
  roof follows 98.20084 − 0.53854 r. Low returns show eight separate
  approaches and higher intermediate landings. Deck 91.57 m. The
  [park history](https://cornwallpark.co.nz/history/war-and-hospitals-in-cornwall-park)
  and [photographs from opposite sides](https://commons.wikimedia.org/wiki/Category:Band_Rotunda,_Cornwall_Park)
  inform the exposed trusswork, shingles, benches and vane.
* Papakura Central Park, −829966951. Tile BB32_2036. Fit a plane to roof
  returns within 9 m, then centre it on the median residual to separate
  the glazing from the higher portal beams. Underside and ground returns
  locate the west ramp, east steps and deck at 21.84 m. The [Auckland
  Public Art photographs](https://www.aucklandpublicart.com/artworks/3435)
  show the supports and metalwork of Sara Hughes's Cumulus Pavilion.
  Only the structure is represented. The decorative glass pattern and
  applied artwork are omitted.

## Checks

Run `node test/bandstands.mjs`. The test checks current footprint
signatures, surface heights against the fine and coarse ground meshes,
absence of planted shrubs on the courts, access in both directions,
blocked rails and the height and position of the four packed silhouettes.
Old skyline ranges must match exactly and yield to existing claims.
The terrain adjustments are local transitions beneath the two circular
courts and the bottom of the ramp. The existing path connections stay in place.

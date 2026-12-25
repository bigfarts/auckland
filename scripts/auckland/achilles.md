# Achilles House, 8 Commerce Street

The model follows the present six-storey building on the south-east corner
of Customs Street East and Commerce Street. [Heritage New Zealand's study
of the former Isaacs' Bonded Stores](https://www.heritage.org.nz/list-details/7819/7819)
dates the L.D. Nathan free and bonded stores at this junction to 1904.
Its discussion of the Customs Street Historic Area distinguishes the A.H.
Nathan warehouse further along the street. [Commons](https://commons.wikimedia.org/wiki/Category:Achilles_House)
lists John Currie and 1903. Treat 1903–04 as approximate for dating the
fabric. [Henry Winkelmann's 1920 exposures beside Brian Donovan's 2023 view](https://donovanimages.co.nz/media/then-and-now/heritage-images/Achilles-House-1-W1725-1920/Achilles-House-1920-2023.html)
show the same bay rhythms. The 1920 views are Auckland Libraries Heritage
Collections 1-W1725 and 1-W1725A.

[Krukziener Properties](https://www.krukziener.co.nz/achilles-house/)
describes the 2009 refurbishment, the operable steel windows, nine ground
floor shops and Commerce Street lobby with marble flooring and lift.
Street controls are Paora's photographs on Wikimedia Commons, CC0,
[PA01](https://commons.wikimedia.org/wiki/File:Achilles_House,_Auckland_PA01.jpg)
and [PA02](https://commons.wikimedia.org/wiki/File:Achilles_House,_Auckland_PA02.jpg)
of 21 December 2025 and
[PA03](https://commons.wikimedia.org/wiki/File:Achilles_House,_Auckland_PA03.jpg)
of 25 December 2025. No photographs or business logos are packaged.

## Survey and limits

* [LINZ Auckland 2024 Part 1 laser points](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3504.laz)
  and the [7.5 cm 2024 orthophoto](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3504.tiff)
  cover the site on sheet BA32 3504. Use NZTM2000 east minus 1,756,000
  for X and 5,919,600 minus north for Z. Survey heights are metres
  NZVD2016. The local origin is (1632.7, −1244.4). Rotate local U towards
  positive Z by 0.351 radians. V is perpendicular towards the rear.
  Roof edges in the ortho lean away from the laser wall lines. Use it
  to identify hips, valleys, roof lights and plant layout. Fit position
  and height from the laser points.
* The archive associates LINZ 3972880 with [OSM way 154089902](https://www.openstreetmap.org/way/154089902).
  Its outline includes a rear cut and fits the six-storey plan. Its old
  64 m relative roof height includes isolated, much higher returns
  along the eastern side. No continuous tower is present in the photos,
  aerial or laser roof profiles. Preserve the rear cut. Fit the two
  street-facing wall planes separately near V = 0.055 − 0.015(U − 0.451)
  and U = 0.451 + 0.037(V − 0.055). The new plan, including the lobby
  inset, supplies the walking wall. Both original and updated records
  are checked against their footprint, datum, use, height and name.
* Cross sections from west to east have three pairs of opposite slopes.
  Robust fits in the central portions give gradients +0.630/−0.639,
  +0.646/−0.628, +0.574/−0.625 along U. The two longer ridges reach
  about 27.2 m and the short eastern one reaches 27.6 m. The plant
  enclosure reaches 28.2 m above datum, or 24.7 m above archive grade.
  The street parapets are at 26.0 m with two shallow pediments.
  Hidden walls, condensed service plant and individual caps are approximate.
* Street elevations use separate projective fits from the facade ends
  and sill bands. Peak sill return bands from Commerce are near 8.48,
  11.92, 15.08, 18.45 and 21.85 m. Corresponding Customs bands are near
  8.45, 11.90, 15.03, 18.46 and 21.85 m. The seven Customs and eight
  Commerce bays each have four segmental heads and a half-round head.
  The steel divisions, letters, render, fixtures and shop widths are
  visual estimates. The suspended roof extends about 4.55 m on Customs
  and 2.97 m on Commerce. Its soffit is at 6.61 m. The grille at 8
  Commerce is about 14.2 m from the corner, inset about 0.30 m.
  The walk stops at closed doors. Interior finishes, including the
  position of the lift behind the grille, are illustrative.
* The existing mapped shop points supply the tenant names and uses.
  The corner cafe occupies multiple bays. The pale piers separate
  window openings independently of leases. The lettering combines
  photographic and directory evidence from different dates. It does
  not claim simultaneous or current tenancy. Cross-checks include
  [the Coffee Club at shop 6](https://www.alcoholnotices.co.nz/viewNotice.asp?aid=58034),
  [Mr Katsu](https://www.mrkatsu.co.nz/),
  [Petal at shop 3](https://www.ubereats.com/nz/store/petal-cupcakes-commerce-street/m01_1LbYVRyODYnx11nqcA),
  [Seven Mart on Customs Street East](https://www.cylex.co.nz/company/seven%2Bmart-18202650.html),
  [Downlow](https://www.downlow.co.nz/downlow-burgers-commerce-street-auckland-cbd),
  [Snax at shop 8](https://snax.co.nz/locations/auckland-cbd/) and
  [Smart Hair at shop 9](https://smarthair.co.nz/contact/).
  The Snax bay carries a different sign in PA03. The unverified end
  bays retain mapped retail uses without naming the tenants.

## Checks

Run `node test/achilles.mjs`. It loads the published skyline row and
the actual walking sheet, checks the ten measured peaks, 75 upper windows,
finite geometry, shadow heights, owner cell, changed-record guards and
both directions of both covered pavements and the lobby approach.

The following comparison measures fit to the source, using the same
survey that informed the geometry. It is an in-sample diagnostic.
Take class 6 points with 22 < Y < 95, U > 0.451 + 0.037V, U < 25.87,
V > 0.05 − 0.015U, V < 31.31, and either V < 26.18 or U < 17.44.
Group by floor(2U), floor(2V). In each bin with at least two returns,
cast a vertical ray through its highest return at that point's X,Z
and compare Y with the top triangle of the isolated skyline mesh.
Repeat with Y < 30 before binning to show the influence of the high
returns. The original mesh used the archived row at 6bcc79da.

| Returns | Bins | Original median absolute error | Fitted median absolute error | Original within 1 m | Fitted within 1 m |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full interval | 843 | 40.43 m | 0.10 m | 19 | 642 |
| Lower interval | 742 | 40.57 m | 0.08 m | 0 | 667 |

Useful preview poses as X, Z, yaw and pitch in radians are
`1647.5532, -1267.5012, 3.0459, .3123` from Customs,
`1613.5850, -1218.3870, -.9947, .4280` from Commerce and
`1626.3276, -1231.4582, -1.8850, .0250` at the lobby door.

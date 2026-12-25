# Albany War Memorial Library

At 21 Library Lane the public-building survey originally gave the
[OSM library](https://www.openstreetmap.org/way/538432813) three floors
and an 11 m roof. The public name was right. Much of the height came
from the tree crown and the footprint extended several metres across
the rear lawn. The [Ministry for Culture and Heritage](https://nzhistory.govt.nz/memorial/albany-war-memorial-library)
records the small brick and stucco building designed by Sholto Smith
and opened in December 1922. [Auckland Council](https://ourauckland.aucklandcouncil.govt.nz/news/2024/03/we-will-remember-them-four-war-memorials-across-auckland/)
reports that its use as a public library ended in 2004. The historic
name on the entrance beam identifies the building.

## Measured controls

* Use the [2024 Auckland Part 1 laser survey](https://doi.org/10.5069/G9HH6H8T),
  Regional Software Holdings Ltd, Ministry for the Environment and
  LINZ, surveyed by Woolpert, CC BY 4.0. Run
  `python3 scripts/auckland/measure_albany_library.py CL2_BA31_2024_1000_1741.laz`
  with NumPy and laspy with LAZ support. The assumed local frame uses
  NZTM2000 E 1751528.881, N 5934134.488, NZVD2016 heights and angle
  2.5433 radians from east towards south. The positive v axis points to
  the entrance along the concrete path. The [Auckland Council urban air
  photo, via LINZ](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_1741.json)
  confirms the west gable and porch, although canopy obscures the back.
* Above the original main room the 672 class 5 samples have median
  height 33.684 m, close to the old 33.5 m roof. The 83 class 6
  building samples have median height 27.179 m. The 57 ground samples
  on the back lawn and seven near-wall returns at median v −0.403 m
  resolve the misplaced rear wall. The centred roof rises to 27.986 m.
  Median absolute error against 42 samples on its front slope away from
  the porch is 42 mm. The 95th percentile is 135 mm. The small porch
  gable includes mixed vegetation returns. Its 33 checks have median
  error 70 mm and a 1.135 m tail at the 95th percentile. The back slope,
  window geometry, stack, end walls and finishes depend on photographs.
* Four vestibule returns at 22.950–22.98 m and seven on the steps support
  the 22.952 m landing with three descending treads. The actual test
  walk from the sloping path peaks at 0.162 m rise. The arch centre
  lies at v 17.06 m, its stonework at about 24.45 m, from 35 returns.
  The original path endpoints on way 1481242713 stay fixed. The short
  bend moves inside the opening only if both the original library plan
  and the source path signature agree.

## Photographic controls

[Bojan Jankuloski's photographs on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Albany_Memorial_Library),
24 September 2024, CC BY 4.0, show the cream roughcast gables, three-sided
projecting windows, dark battens, tiled roof, paired doors, handrail and
rubble arch. The gate tablet dates and entrance name are the only lettering
included. Both labels sit upright on their actual faces. Letterforms and
glazing are approximate. Ten lines of tiles are visible on the wider
front pitch. The narrow entrance pitch uses seven estimated courses.
The folded lips, stone projections and smaller mortar spacing at the
edges of this arch approximate the profile in the photographs. The stained-glass imagery
and interior tablets are omitted. The model assumes the hinged gate stands
open for access, though the photograph shows it closed. The library doors
remain shut. The nearby low wall uses the extent of the visible stones
and low returns. The taller fixtures near the parking lot are unresolved.

Run `node test/albany-library.mjs` for the plan guard, three levels of
detail, signed skyline page, two-way walk and clearance checks. The
new roof replaces the 160-vertex original only if its full position
signature still matches.

# Lower forks of avenue trees

The six measured avenue crowns can share the same lower shell even
when neighbouring trunks divide at different heights. The lower fit
uses [Auckland Part 1, New Zealand 2024](https://doi.org/10.5069/G9HH6H8T),
Ministry for the Environment, Regional Software Holdings Limited and
Toitū Te Whenua Land Information New Zealand. Captured by Woolpert and
distributed via OpenTopography and LINZ under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The photos of Franklin Road from [Pippa Coom](https://pippacoom.co.nz/tag/street-trees/)
and [Greater Auckland](https://www.greaterauckland.org.nz/2014/10/16/franklin-rd-upgrade-options/)
were visual references for bark, form and the attachment of the branches.
[Auckland Council's notable trees schedule, entry 1023](https://unitaryplan.aucklandcouncil.govt.nz/Images/Auckland%20Unitary%20Plan%20Operative/Chapter%20L%20Schedules/Schedule%2010%20Notable%20Trees%20Schedule.pdf#page=57)
identifies a group of 17 London planes on Alma Street. Branch fits use
geometry alone. Bark colour, shedding and individual limbs are estimates.

## Reproduce

The existing stem and bough survey is the input. After changing those
surveys or the fork meshes, export the new lower shells and rerun the fit
from the repository root with Node 22.15 or later, NumPy, SciPy, laspy
and lazrs. Supply all three raw files together. The input tiles are
[BA31 3250](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3250.laz),
[BA31 3750](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3750.laz)
and [BB32 2141](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_2141.laz).

```sh
node scripts/auckland/vegetation-lower-forks.mjs WORK
python3 scripts/auckland/vegetation-lower-forks.py WORK src/auckland/vegetation-stem-survey.js BA31_3250.laz BA31_3750.laz BB32_2141.laz
node test/vegetation-lower-forks.mjs
node test/vegetation-boughs.mjs
node test/vegetation-roots.mjs
```

Class 5 returns around a measured stem are compared with the walking
mesh in its fitted orientation and at rest. Each candidate can raise and
narrow the first branch point or bend it slightly along the measured axis.
The two training groups must both favour the change. A separate set of
33 cm cells is kept aside to report error. Adjustments that would make
a low road incursion worse at any of the three detail levels are rejected.

The three tiles supplied 67 eligible samples and 25 accepted fits.
On the reserved cells, average radial error in the two fork bands fell
from 40.0 to 30.0 cm. The mean capped distance to the nearest sampled
wood vertex changed from 27.2 to 27.4 cm. The weighted fit improved
on 18 of the 25 trees. These tests describe the lower silhouette.
Airborne returns cannot resolve the wood hidden beneath every canopy.

The optional last field after the bough rotation selects the profile.
Zero retains the old shell. Depth and colour use the same displacement,
which vanishes below the collar and before the lowest leaf. The ground
mask, crown orientation, seasonal sprays and distant canopy are unchanged.

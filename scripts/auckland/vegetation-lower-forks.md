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

## Directional crowns and clearance

The crown survey uses the same three classified Auckland 2024 LAZ tiles,
attribution and licence above. A stem needs at least five of eight
bearings with enough returns in **both** training groups. The two groups
prefer separate flight lines where available. They share the same 12.5 cm
voxel thinning and held-out 33 cm cells as the fork survey.

The original lower-profile selection used the grid-coordinate phase.
For the crown and clearance stages, the fine, medium and coarse
scaffolds use the streamed block's actual viewer-frame phase. Bearings
are read back in the survey grid after placement. Each accepted stem
has eight independent directions in two 24-bit words. Each direction
uses two bits apiece for width, lower height and shoulder height. The
ranges come from the local canopy envelope. The two independent groups
must both support an adjustment to branch spread. Where connected crowns
overlap there may be no evidence for changing width. A point return
alone cannot establish which branch belongs to which tree.

The clearance pass first raises low arms, then shortens the offending
side at mapped obstacles. It checks all three levels against footprints
through roof height with 10 cm horizontal and 18 cm vertical margins,
mapped walks, verge paths, driveway paths and the existing curb limits.
The walk test excludes the inner 73 cm occupied by the trunk and allows
9 cm at a path edge. A lower-only conflict can step up an existing
profile without displacing a trunk. Six profiles needed this clearance
step in the original bake. These are vertex tests at rest. Wind gusts
and the exact surfaces between points are outside their scope.

After preparing the lower survey above, use a separate working directory
for the crown export. The Python command calls the Node clearance pass
and writes both vegetation-lobe-survey.js and vegetation-stem-survey.js.
The optional lower-fork index in the latter incorporates any additional
walk or building clearance.

```sh
node scripts/auckland/vegetation-lobes.mjs CROWN_WORK
python3 scripts/auckland/vegetation-lobes.py CROWN_WORK src/auckland BA31_3250.laz BA31_3750.laz BB32_2141.laz
node test/vegetation-lobes.mjs
node test/vegetation-lower-forks.mjs
node test/vegetation-boughs.mjs
node test/vegetation-roots.mjs
node test/vegetation-view.mjs
```

The three sheets provided 81 clouds, with sufficient directional
coverage for 70 individual profiles across all six templates. On
reserved cells the mean symmetric 3D nearest distance fell from 1.053 m
to 0.938 m. This is the average of the two directed distances, each
capped at 3 m and averaged equally across trees. It uses every fifteenth
walking foliage vertex and high-vegetation returns in a fixed region
around the original crown. The same extent is used for both shapes.
All 70 improved on this sample. The highest point moved by less than
9 cm at every fitted site. This measures agreement with surface samples,
which cannot resolve every hidden limb or confirm individual species.

# Houses missing from both outline and infill passes

The first pass used the 2024 Auckland surface survey and aerial photography on
ten previously empty sites around Hikuawa Road, Carrickdawson Drive,
Ballyholey Drive and Broadhurst Road. The model uses those observations
for the main wall plan, storeys, base height, principal roof and roof tone.
No source imagery is distributed. This survey does not locate windows
or establish wall finishes, roof hardware or exact entrance positions.

## Evidence

* [2024 Auckland Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T),
  BB32_0630 via OpenTopography. Woolpert, Regional Software Holdings
  Limited, Ministry for the Environment and Toitū Te Whenua LINZ.
* [Auckland Council 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  BB32_1000_0630 at 75 mm and the 60 cm viewer image. LINZ NZ Building
  Outlines, NZ Addresses, Auckland 1 m terrain and surface models.
  These sources use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  The road and approach checks also use © OpenStreetMap contributors,
  ODbL 1.0. See [credits](../../public/credits.txt).

The ten addresses are outside every active plan. In the
[outline snapshot](outline-audit.md) the nearest outline is at least
44 m from each of these points. Numbers alone do not distinguish a new
house from a vacant lot. Inspect each laser return cluster against the
photograph before attempting a roof fit. Hold back unfinished areas and
sites with inadequate coverage.

For this group, project class 6 first returns into the
[Hikuawa Road frame](inferred-groups.md#hikuawa-road-flat-bush).
Use class 2 for the local ground check. The two-storey roofs have
broad masses at least 4.5 m above that ground, separated by open
strips or much lower adjoining roofs. The single-storey courtyard
house has a continuous low rear section and two higher projections
visible above 2.4 m. Its address point sits 44 cm outside the wall
in the open courtyard. The cutout follows the roof edges. Each of the
other nine address points lies inside its own envelope.

Trace just inside the upper eaves. One roof on the curved street has
its own axes rotated 10° from the others. Position and orientation
are recorded per trace in [the source file](survey-additions.json).
The hip and gable fits simplify intersecting pitches, low patios
and rear additions. Aerials and elevations can differ in date.

The signed IDs use the existing residual-house convention with the
sheet indices and rounded local address coordinates. The survey
signature binds the surrounding streets, addresses and plans in a 3 m
margin, the original skyline vertex and index counts, the position CRC
and the horizontal distance between the address and the plan in cm.
A second set of houses on the same sheet comes from a
[split outline](inferred-groups.md). Both changes check the same
pre-edit inventory. Pending split IDs are reserved before adding
a site. No archived slot moves and no historical triangles are
removed for these additions.

## Hikuawa crossing checks

Ten public vehicle crossings align with short private pads that meet
the [separated homes](inferred-groups.md#hikuawa-road-flat-bush).
Use BB32_1000_0630 in the same frame. On the west side the centres along
the street are approximately 19.4, 34.3, 50.0, 64.0, 82.4, 97.0, 112.0
and 130.3 m. On the east they are 90.5 and 104.5 m. Read the concrete
width where it crosses the public footpath. The crossing flares and the
shadow beneath a parked car are unreliable measures of shutter width.
A few pads extend sideways across the entrance. Retain a narrow lawn
margin elsewhere where it shows clearly in the photo.

The fitted records in `architecture-apron-sites.js` retain an estimate
for both the shutter and the pedestrian opening. Eight use a separate
wall for the garage. A signed replacement requires the original
road, plan and provisional entry positions. A newer driveway, survey
of the wall or opening, unsuitable grade, obstruction or failed fit
leaves the original layout in place. Only the public leg cuts the kerb.

Run `node test/connected-aprons.mjs` to check the two rendered shutter
levels, independent doorway and vehicle links and both travel directions
through all ten sites. The initial replay checked 3,462 walking positions
with no blocked samples and a maximum rise of 19.0 cm. The ground survey
does not establish the material, size or setback of each opening.

## Hikuawa boarding point

Auckland Transport's Broadhurst Road service point (6901, routes 352 and
355) retains its published coordinates and ownership. The northbound
flag sits 13.34 m further north along Hikuawa Road. Seven 2024 returns
between 2.40 and 2.80 m above the terrain place the head near NZTM
1770212.74 E, 5906118.64 N. The model uses the mean horizontal
position as a mast estimate. The flag fittings and tactile tiles use
the ordinary stop design.

In the local Hikuawa frame, inspect the strip from 13.1 to 18.24 m
across and −54.4 to −39.4 m along. Excluding high noise (class 18),
1,333 of 1,372 first returns have heights at most 26 cm above the
terrain. Only the seven sign returns exceed 2 m. The orthophoto shows
the pole, an open boarding strip and a yellow broken outline about
14.85 m by 2.27 m. It shows no shelter or lettering within that
outline. The former shelter was generated while the homes were absent.
A new recorded shelter or a change to the road or service location
retires this open-stop placement. A failed mast clearance check keeps
the safe search around the observed head.

The private hardstanding visible behind the flag spans almost the
entire frontage. Its narrower public crossing meets the south end of
the boarding strip. The previous inferred side drive occupied the mast
position. The new crossing and hardstanding follow the photo. The
garage opening, door and paving finish are inferred. The parking pass
retains the existing service-point exclusion and checks the final flag
against otherwise viable ordinary spaces on the same side.

Auckland Transport GIS and GTFS, CC BY 4.0. Road geometry © OpenStreetMap
contributors, ODbL 1.0. The aerial and point cloud credits above apply
to these derived positions too.

## Flat Bush checks

1,771 of 1,772 one-metre cell centres under the plans rise at least
1.75 m above the terrain. At the 278 inset cells withheld from roof
fitting, the mean absolute surface error is 0.195 m. These cells are
from the same survey used to interpret the plans. The 1,112 rays
through three walking meshes and the packed skyline differ from the
active roof height function by at most 1.5 cm. All 18 approach paths
are clear of neighbouring buildings at 887 sample positions. The
boarding test walks both sides of each trip through the stop, adjoining
entrances and drive. It checks 1,736 positions in the walking index
and both scales of parked traffic.

## 65 Heybridge Street, Manurewa

The building beside garage 4235585 is present in the photography but
absent from both the active plans and the November 2026 outline check.
The single-storey house and its transverse wing are one roof group. The
address is 30 cm beyond its wall. The garage remains independent. This is
an omission with no evidence of redevelopment, so both near and distant
finishes use the usual neighbourhood period estimate.

The sources above also cover BB32_1000_1324. The 75 mm aerial shows the
main hip and eastern edge. Canopy obscures much of the return. Even
within the inset plan the median absolute difference between the DSM and
the roof is 6.55 m. Use [the raw laser tile](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1324.laz)
from the same Part 1 survey to distinguish building (class 6), foliage and
ground (class 2).

The tracing frame starts at the garage opening. Its first axis runs
39.5° clockwise from east. Trace inside the roof outline guided by the
furthest ground returns under each lip. No ground returns fall inside the
resulting wall plan. All 99 one-metre cells rise more than 1.75 m above
ground. The median terrain elevation is 33.53 m NZVD2016 under the inset
plan. The base rounds to 33.5 m, with a 36.8 m eave datum and ridges at
37.7 m and 38.1 m. The exact wall inset, entries and visible finish remain
estimates.

The `hips` rows give initial ridge starts, ends and transverse offsets in
the tracing frame, first along the frame and then across. Fit both hips
to 720 class-6 first returns from strip 2491. The mean absolute height
error on all 1,041 class-6 returns of strip 2391 is 6.1 cm. Both strips
informed the footprint. The second strip is held out of the height fit.
After rounding, the 497 returns on that strip at least 65 cm inside the
walls give a 5.1 cm mean absolute height error. Only the 27 interior
one-metre surface cells agreeing with the roof within 25 cm contribute
to the photo tone. The test also walks from the threshold to the public
footway in both directions.

## Reproduction

From the project root with the [elevation cache](inferred-groups.md#reproduction)
and viewer data present, run the following to re-fit and check the plans.
The short test needs no external files and samples five points per house.
For the full check install `laspy[lazrs]` and SciPy in addition to the
grid fitter dependencies. Supply the laser tile as `BB32_1324.laz`
in the directory named by the last argument.

```sh
WORK=screens/check-additions
mkdir -p "$WORK"
node test/survey-additions.mjs
python3 scripts/auckland/inferred-groups.py screens/survey25 scripts/auckland/survey-additions.json "$WORK/fit.json" "$WORK/check.json" screens/survey25/laser
node scripts/auckland/survey-additions.mjs "$WORK/fit.json" "$WORK/new.js"
cmp "$WORK/new.js" src/auckland/architecture-survey-additions.js
node test/survey-additions.mjs "$WORK/check.json"
node test/inferred-groups.mjs
node test/boarding-approach.mjs
node test/bus-markings.mjs
node test/bus-stops.mjs
```

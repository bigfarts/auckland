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

## First ten Flat Bush homes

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

## Detached rows in Flat Bush

The second pass adds 43 homes. Two are immediately south of Hughs Way
on Hikuawa Road. Eighteen are on Ksenia Drive, Raumaota Road, Puruatanga
Drive and Repehina Road. Thirteen more follow the opposite block as far
as Castlebane Drive. Ten cover further gaps on Hikuawa Road, Carrickdawson
Drive, Castlebane Drive, Downpatrick Drive and Broadhurst Road.

Use the same BB32_0630 point tile and BB32_1000_0630 photograph. In the
unmodified active inventory each of the 43 address points lies at least
6.93 m from an existing plan. Check them against the independent NZ
Building Outlines snapshot too. The closest outline to any of the new
wall plans is 2.72 m away. To qualify, a lot needed a continuous roof
in the aerial and laser survey, a separate address and a gap to every
other wall. The least separation between these new plans is 1.71 m.
Retain the vacant sites where the survey shows a slab, interrupted
construction or a vehicle court. In particular, the two exposed pads on
Castlebane Drive beside Ksenia Drive are outside this fit.

Mark the high eaves in the first class 6 returns, after subtracting the
1 m terrain model. Around each address inspect the connected area above
4.58 m. Rotate the points into the recorded axes. The western rows run at
about 13.65° clockwise from east. The neighbouring block turns towards
5.9°. The repeated plans on Raumaota and Puruatanga have a short,
recessed wall beside a projecting room. The distance between these
planes varies from one site to the next. Retain that step where visible
on the upper plan. Trace just inside the eave, allowing approximately
0.3–0.5 m for projection on ordinary edges. Lower verandas, side canopies
and rear bays remain simplified. Ground returns are present under some
roof edges. The exact ground-storey insets there are unresolved.

All 5,712 one-metre cells inside the 43 new plans rise at least 1.75 m
above ground. At the 890 inset cells reserved from pitch fitting, the
mean absolute roof height error is 0.131 m. For an additional check,
compare the walking height function with the 39,209 first class 6
returns at least 65 cm inside the new walls. Their mean absolute
difference is 0.150 m. The largest single-house mean error is 0.286 m.
The grid and echoes derive from the same acquisition. These figures
measure height agreement only. They do not establish the positions of
apertures, individual walls, or finishes. Some low returns on projecting
edges differ by metres. No first class 2 returns reach the core 2 m
inside any of these plans.

The original packed canopy has two 5.5 m stems overlapping the roofs.
In local sheet metres these are (809.10, 494.26) on Puruatanga Drive
and (1014.16, 527.04) on Carrickdawson Drive. Within a metre the survey
has 22 and 70 class 6 returns respectively, and no class 3–5 returns.
The packed exclusion checks centimetre position and height. Neither
point has a walking stem to remove.

### Measured aerial registration

The regional field has no vectors for these roofs. Estimate the image
displacement for neighbouring roofs together, in ten local groups of two
to seven plans. These are the two groups on Raumaota and Puruatanga,
two groups at Ksenia Drive, north and south Castlebane Drive, Repehina,
the Carrickdawson corner, Broadhurst and the pair by Hughs Way. A small
part of the western support window crosses into BB32_1000_0629. The
same aerial credits apply to both sheets.

Resample the 75 mm aerial on a 10 cm grid, extending 20 m beyond the
outer plan centres. Calculate the oriented gradients with 23 cm spread
as in `offset_lean.py`. For each wall station project out 36 cm towards
the eave. Shift this point by the signed east and south slopes times
the fitted wall height. Search −0.58 to +0.68 m/m on each axis at 0.03
spacing. Maximise mean perpendicular edge contrast over the group.

Repeat with each plan left out. On that plan require both solutions to
improve the score by over 4% against the closest sample to (0, +0.26),
the original colour sampling prior. Reject a change in the slope greater
than or equal to 0.111 m/m between solutions. For the 42 accepted plans
the smallest held-out improvement was 10.6%. Maximum movement of the
optimum was 0.043 m/m rounded up. This measures relative image agreement.
It does not measure the accuracy of the surveyed footprint. Use the
combined solution only for accepted plans. Keep the original sampling
on the remaining Castlebane Drive plan.

The quality index uses the fractional advantage over the best competing
slope more than 0.115 m/m away and the held-out improvement. Store
`round(47 + 58 × advantage + 21 × min(improvement, 0.55))` clipped to
52 through 78. At 22 separate 30 m windows, the central 42 × 42 pixels
of the 60 cm image matched best at zero integer-pixel offset in the
downsampled 50 × 50 version of the same photograph. Normalised
correlations ranged from 0.916 to 0.991. The 60 cm image is a derivative
of the source and cannot independently validate the roof alignment.

This changes 38 of the 42 median roof colours. It leaves all wall and
roof geometry unchanged. The projection register checks the active
structure and signed roof data, the source collection and sheet and
the byte offsets and sizes of the source tiles. A changed directory
invalidates the measurement. This check cannot recognise pixel edits
that preserve all directory values. Regional evidence still takes
precedence. No extra aerial request is required. To replay the directory
check, supply a file named for BB32_1000_0630 containing the first
8,192 bytes of that COG to `node test/survey-projection.mjs`.

### Driveway joins

At 34 of these 43 houses the pale apron, the crossing towards the road
and the corresponding garage wall can be identified together. Trace the
centre and half-width at the kerb and measure the apron in the along-wall
frame. Test the approach against the source heights and the active street
grade. Keep a secondary link where the pedestrian entrance is on a
distinct plane. The wall assignment and width of a shutter are estimates
from the hard surface. The door centre, shutter finish, reveal and any
covered part of the walkway are inferred. The other nine layouts retain
the ordinary entrance solver.

As in the first ten crossing checks, the registered plan includes the road
geometry, the earlier generated openings and the signed building ring.
A different wall or a measured opening takes priority. The combined 44
crossings pass 14,884 sampled walk positions with maximum rise under
0.190 m. Thirty-four use a separate wing for the shutter. The walking
test checks both the garage and the pedestrian route.

## Castlebane and Repehina bend

Seven complete roof plans are visible between Repehina Road, Castlebane
Drive and Hikuawa Road. Use the same BB32_0630 photo and laser evidence
as above. Each plan has its own address and at least 2.1 m separation
from the adjoining plans in this group. All 1,111 cells on these plans
rise 1.75 m or more above the terrain. The two neighbouring roofs with
large gaps in the surface grid are treated separately below.

The first four plans have a local aerial displacement of (+0.26, −0.01)
and the other three (+0.23, +0.02) metres east and south per metre above
ground. The same omission test as above gives a largest change of 0.03 m/m
and a minimum held-out contrast gain of 88%. The seven 60 cm registration
windows peaked at zero offset with correlations of 0.988 to 0.992.
Use the directory and plan guards on all seven.

### Compound hip roofs

The angled Hikuawa corner roof has four distinct ridge segments. A single
hip missed the 35 withheld interior height samples by 0.394 m on average.
With a compound hip the difference is 0.038 m. At 1,490 class 6 first
returns inside the same walls the mean absolute error after quantisation
is 0.050 m. The grid and ungridded returns come from the same survey.

For a compound roof, `ridgeSegments` gives a direction (+1 for the first
axis or −1 for its perpendicular), approximate peak height above the
building datum, start, end and transverse offset in metres. Trace the
crest positions in the roof's own quarter-degree frame. Use a common
pitch and robust least squares on the upper envelope of the clipped
ridges. Keep hidden ends near the traced positions. Each crest must be
supported by at least nine fit cells and two held-out cells after packing
the signed lengths and heights. Walking and skyline meshes share the
ordinary angled planes. The separate five-value step record is unchanged.

### Low garage wings

Two of these high roof groups end over a lower garage. The signed
low and high rectangles in `lowerWing` partition the occupied wall
footprint. They include the step in the shared wall. The four numbers
of each rectangle are the two opposite corners in the tracing frame.
Verify their union against the rounded plan to within 9 cm. Fit each
hip independently to the 1 m cells 57 cm or more inside its own group.
The upper tier receives the same roof colour projection as before,
registered against the new ring and pitch. Keep the actual upper and
lower roof in all walking and skyline views. The nominal 29 cm drip is
an estimate. The evidence does not resolve garage wall details.

These additions cover 42.5 m² and 41.4 m² beside the original upper plans.
All 317 1 m cells on the two footprints remain above the terrain.
At the first garage 25 cells support the low hip and the remaining four
give a mean absolute difference of 0.040 m. At the second 21 support it
and the remaining five give 0.034 m. The first corner is addressed on
Castlebane Drive but its paths and vehicle court meet Repehina Road.
Preserve the civic street and require both mapped road signatures
before moving either entrance.

Across the seven homes, 172 withheld 1 m cells and 7,194 ungridded
interior first returns give mean absolute differences of 0.107 m and
0.126 m. The largest single-house mean difference on returns is 0.182 m.
There are occasional much larger differences near low roofs and openings.
Low canopies, inset doorways, balconies, wall finishes and fences still
require separate evidence. The surface fit alone cannot identify them.

### Kerb flares at the bend

Six private pads can be followed to their road in the 75 mm photo.
At the two low returns the visible concrete widths near the footway
are about 3.1 m and 3.3 m, increasing to 6.3 m and 6.2 m by the kerb.
The other four crossings begin about 3.2–3.7 m wide. Two mouths on
Hikuawa join side by side. Estimate the seam through that pale area.
All six records keep the original road signature. The two coordinates
in `mouth` are the along-wall station at the end of the crossing and
the half-width perpendicular to its direction at the kerb.

At the diagonal Hikuawa drive the pale concrete ends along a straight
lawn edge. Clip the broad pad to the narrow throat measured 7.2 m
outward. The full width against the building is approximate because
the roof and a parked car hide part of the edge. The garage opening
and right-hand entry remain estimates based on that pad. Leave the
seventh approach out of the registration because the evidence suggests
a separate low return beside the upper floor.

The fifty approaches together have 100 shutter checks at two detail
levels. The replay checks the actual kerb cuts, both shoulders and
the paving masks for these six flares, and both visible corners of
the tapered private pad. The 18,472 walk samples include the middle
and two outer tracks of the six public crossings. No step exceeds
0.190 m.

### Repehina Road where the surface grid is incomplete

In BB32_0630 the two roofs continuing around the bend are visible in
the aerial despite 24 of 142 and 14 of 159 surface cells rising less
than 1.75 m above the terrain. Each has one address and a clear interval
to its neighbours. The raw cloud confirms that these gaps do not reach
the ground. No class 2 returns, including later echoes, land inside the
walls. No usable first returns reach within 1.75 m of the building datum.
Retain the gaps in the source grid. Use only interior cells agreeing
with the measured surface within 25 cm when estimating roof colour.

Trace the principal drip lines separately from the walls, guided by
the 75 mm aerial and strip 2195 of the same laser survey. The line
centres in `pulseHips.ridges` follow the compound roof convention above.
The roof outlines, initial crests and eave levels are approximate.
Estimate one common pitch within each group, fitting one crest on
the two-storey house and four on its single-storey neighbour. Clip
each set of planes at the nominal eave, 5.40 m and 2.85 m above the
respective base. Use the outer surface of the overlapping hips. Their
horizontal projections cover 202.21 and 229.81 m². The ratios of
intersection to union with the traced main roofs are 0.976 and 0.940.
The enclosed plans occupy 143.05 and 158.25 m². The difference includes
sheltered space along the walls and under the drips. The exterior
probes check the overhead roof and clear space below in all four meshes.

Only one strip crosses these two plans. Hold back whole square metres
where the floor of local east plus three times the floor of local south
is divisible by four. Of 298 and 257 classified building first returns
in the walls, 77 and 61 are held out this way. The mean absolute height
differences on those checks are 4.7 and 7.8 cm. The 95th percentiles
are 11.7 and 23.3 cm. Each ridge requires at least ten training samples
and four withheld samples. Check the packed geometry again at 59 and 49
of the withheld points inset at least 65 cm, and separately at all 427
inset building first returns. The latter differ by 5.0 cm on average.
These comparisons use the same source as the plans and the grid.

Use the fitted drip line directly for the aerial registration, allowing
no further 36 cm projection. Combine both plans with the preceding
three at the bend. At (+0.23, −0.01) m/m the contrast improves by
98.7% and 12.8% over the starting slope. The solution stays at that
grid location when either new roof is omitted. Both 60 cm image checks
peak at zero offset with correlations of 0.994 and 0.992. Keep the
first three registrations as originally fitted. The aerial does not
resolve the exact positions of windows, doors or lower patio fittings.

### Repehina Road front paths and cover

The same aerial shows two open gardens and concrete aprons under the
right-hand returns. Use the narrower ends of the crossings at the
footpath, and register the angled flares independently at the mapped
kerb. The near edges are 3.38 m and 3.18 m across, widening to 6.08 and
5.52 m. The drive extends slightly under the road surface to meet the
existing street geometry. The first concrete path turns along the house
in front of the entrance. Keep that turn clear of the treads. The door
locations and 4.50 m and 2.71 m shutter widths are estimates consistent
with the pads and available wall widths. The photos do not establish
the door, shutter or timber colours.

Check the entrance surfaces directly in the laser tile. Use the first
edge of each wall plan, with U along the edge from the first corner,
D outward and H above the house base. At the first house the region
U −0.18 to 2.95 m and D 0 to 2.1 m has 30 returns between H 2.80 and
3.16 m, median 3.015 m, and 20 ground returns. Keep a projecting
cover over the left bay only. There is no reliable evidence for the
previous railing, sliding doors or full-width projection.

At the second house the reddish surface beside the entrance spans
roughly U 0 to 4.2 m. In the exposed strip from D 1.6 to 3.21 m,
40 returns lie between H 0.055 and 0.173 m, median 0.104 m. Immediately
beyond the edge the grass falls to roughly H −0.5 m. Use a flat
landing at H 0.30 m to clear the interpolated ground and verge by at
least 3 cm. That raises the observed median by about 20 cm. Both levels
are checked over 1,353 samples including the edge at the wall. At
U 4.20 the landing stops 26 mm shy of the approach stairs and more
than 28 cm short of the door leaf. Elevation is 27 mm below the sill.
The portion against the house, retaining finish, weather edge and
horizontal board divisions are inferred. The physical step index and both walking
meshes use the same top surface. Omit the landing if the wall, setback,
ground clearance or entry plan changes enough to cause a conflict.

The two approaches add four shutter checks and 1,602 walking positions
including both sides of the flare, the stair return and the terrace.
The largest rise recorded on these two approaches is 0.132 m. The
52-home set in `test/connected-aprons.mjs` covers 20,074 positions.

### Covered return at the Repehina bend

At plan `-709709521766`, the BB32_0630 class 6 returns and 75 mm
photograph show a second continuous roof beside and behind the upper
hip. The exposed concrete and low returns continue under the front
edge. Trace each roof independently of the enclosed space beneath it.

Use a 59.5° frame around (14051.2, 13765.8). `lowerWing.upper` and
`low` give occupied rectangles in metres. `drips` gives a separate
cover rectangle in the same order for each. The upper pair covers
163.54 m², the low pair 86.82 m², with 19.55 m² of overlap, giving
230.80 m² overhead. A separate outside trace `outline` of the same
survey spans 231.80 m². Intersection over union is 0.973. The roof
profiles simplify the short returns at the front. The model uses the
same inferred wall finish class as before. Exact colours, the upper
wall setback, any support posts and the form of the porch are unknown.

Of 240 class 2 returns below that roof projection, 164 are first
returns. The former enclosed footprint covered 64 of those. Keep all
of them clear. The stepped footprint retains 107.50 m² of the old
141.64 m² plan. It leaves 34.14 m² of that open at grade and adds
56.74 m² beneath the low return containing 454 building first returns.
There are no ground returns inside the revised 164.24 m² plan. The
footprint is an estimate based on access, wall evidence and clear
ground. It is possible that further covered areas remain open.

All 164 surface cells over the revised occupied plan are at least
2.84 m above terrain. Fit both tiers using the previous 57 cm inward
margin. For the low roof, omit any centre within 71 cm of the upper
roof to avoid mixing planes within a 1 m cell. The upper fit uses 63
cells and the remaining 15 average 6.3 cm absolute error. The low fit
uses 20 cells and the remaining four average 4.4 cm. The 1,062
building first returns at least 65 cm inside the new plan average
9.6 cm absolute error against the realised upper envelope. Keep the
previous (+0.23, +0.02) m/m image displacement. At the traced upper
drip, the three-plan fit gives the same optimum when omitting this
house. The contrast score on its 70 stations improves by 435% over
the initial prior in both cases. These checks share survey inputs.

The first wall has a continuous shutter below two eave heights. Align
it with the roughly 5.3 m wide pad and the 3.56 m throat widening to
6.06 m at the kerb. Continue the shorter extension under the entry.
The 4.51 m shutter and door centre are estimates. Clear the previous
balcony exclusion because its wall moved. The revised span falls
inside the roof projection and has insufficient clear returns to
exclude it. No balcony observation is claimed.

Check the slant of the rays before interpreting points under this
eave. Of the first echoes in the 45–137 cm band, omitting 18 cm at
each end of the 5.29 m width, 38 reach the roof and 13 reach ground.
All 13 ground shots use strip 2195. For each, match the ten closest
pulses in GPS time on the same strip within 38 m on each axis. Use
pairs of first and last returns with more than 2 m vertical separation
whose first echo is within 12 m of the landing. The median outward
shift towards the scanner is about 36 cm per metre of height. At the
planned landing height of 39.72 m NZVD2016 the nearest traced shot
passes about 1.68 m from the wall, beyond the proposed 1.164 m deck.
Two returns about 2.13 m out and 33–45 cm above that level have
second returns on the same pulses at grade about 0.83–0.88 m out.
The projection remains an estimate.

Continue the fascia on the low wing through the 52 cm overlap beneath
the taller eave and turn it back to the wall. The 1.08 m return closes
the end of the lower sheet. Leave the shared joint free of trim.

The replay checks 21 open stations beneath the traced cover in the
skyline and all three walking meshes. The approach adds 648 walk
positions with maximum rise 0.147 m. The full 53-home crossing test
checks 106 shutter meshes and 20,722 positions.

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

### Golden Avenue, Ako Road and Te Kura Road

Twenty-four addresses on sheet `12_11` had neither an active wall plan
nor a distant building. The 60 cm viewer image and overlapping strips
2196 and 2197 of [BB32_0632](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_0632.laz)
show separate completed high roofs. The 2024 Auckland Part 1 and urban
aerial credits above apply. Retain the two existing houses between the
long rows and the southern corner.

Use the common tracing frame at local (920.30, 399.80) rotated 13.65°
clockwise from east. Trace the drip returns as unions of rectangles,
including the short projecting gables. Estimate walls independently
from the inboard edge of the ground returns and the lines of vertical
building returns. As a guide, measure the 88th percentile of inward
distance for first ground echoes nearest each long edge and use at
least 62 cm setback on poorly sampled sides. Allow for recessed sides
at the street and uncertain corner returns. The high roof projection
covers 4,641 m² over about 3,581 m² of estimated occupied ground.
No classified first ground return falls more than 1.25 m inside any
wall plan. Individual echoes reach beneath some estimated wall edges.
Low adjoining covers and rear patios are unresolved. The data does
not locate exact foundations, wall finishes, openings or drives.

For each `pulsePlan`, use the surveyed shapes and initial ridge guesses
from both strips. Fit heights and slopes to class 6 first echoes from
2196 between 4.65 and 9.75 m above the local datum. The 22 folded roofs
have 63 ridge sets in total. Apply the highest of the intersecting
hips within each drip rectangle. The two remaining buildings have
a visible step between opposed shed roofs. Fit those slopes separately
and close the vertical face where the two sections touch. Each address
has one collision polygon. The upper canopy edges remain open at grade.

The fit uses 36,363 training echoes. For the 34,398 high roof echoes
from 2197, mean absolute height difference is 4.9 cm and the largest
mean difference for one house is 6.8 cm. Both strips informed the
choice of shape, so this checks consistency within one survey.
The mesh check uses 20,665 of these held-out returns at least 65 cm
inside the walls. Within 23 mm of a real step, the packed comparison
also checks the adjacent 1/32 m skyline position. All 42,415 building
first returns from either strip at this inset differ by 4.3 cm on
average. The archive preserves the measured high cover and supports
a separate walk at ground level.

Estimate roof tone in the 60 cm aerial after shifting by 20 cm east
per metre above ground. This is the approximate common displacement
of the visible outer edges. Use only interior 1 m cells agreeing with
the measured surface within 25 cm. The image shift applies to the
colour estimate only. It does not move the occupied wall or roof.

Ten legacy packed tree roots overlap the new walls. At each position
there are 38–68 building echoes and no class 3–5 vegetation echoes
within 1 m. Match each archived stem by position and quarter-metre
height. No active walking stem overlaps a new wall.

### Crossings on Golden Avenue and Ako Road

Read the Auckland Council 75 mm urban aerials BB32_1000_0632 and
BB32_1000_0633 in the same local frame. The two long sides have
20 legible individual driveway crossings. These serve 3, 5, the odd
numbers from 9 to 21 and 25 on Golden Avenue, and the even numbers
from 4 to 22 on Ako Road. Keep the mapped drive at 7 Golden Avenue.
The paired aprons below cover the remaining three houses.

For each crossing, use the two grass edges to locate the drive at the
footpath, then follow the concrete splays separately to the kerb.
Measure the wider private pad and its return towards the entrance.
Store positions normal to and along the garage wall, in metres.
The active court overlaps the road seal slightly to close the cut
underneath the dropped kerb. Leave the original seal, mapped walk
and solid house boundary intact. Check the previous position of
each opening and exact road and house outlines before applying the
pair together. In 19 of the 20 cases a different wall carries the
pedestrian entrance.

Only the visible paving positions support these alignments.
The garage leaf sizes, door locations, windows and their finishes
remain estimates. Upper ledges, any railings and possible balconies
remain estimates too. Low laser returns overlap some of the potential
decks and the other positions had too few clear oblique sight lines
to establish their presence or absence.

The connected apron test checks both shutter meshes, each door route,
the path to the kerb, the flared corners and the kerb cuts. Old lane
or plan signatures, verified door observations and mapped drives
take precedence over the inferred positions.

### Paths around the Golden Avenue block

Use the same 75 mm aerials and tracing frame as for the crossings.
Sample transverse sections every 25 cm and look for continuous concrete
between two darker grass edges. Sample every 4 cm across the verge and
smooth the minimum RGB channel over five samples by three sections.
Require a median brightness above 182 on the 0–255 scale, a drop of
at least 35 on each side and edge separations from 1.19 to 2.34 m.
Take each edge halfway through the brightness transition. Parked
vehicles, shadows and driveway joins can make a single section
unreliable. Follow the continuous pale strip through adjacent sections.

| Measured side | Clear sections | Median width | Mean centre error before | After |
| --- | ---: | ---: | ---: | ---: |
| Golden Avenue east | 485 | 1.78 m | 0.06 m | 0.06 m |
| Ako Road west | 419 | 1.76 m | 0.16 m | 0.06 m |
| Te Kura Road north | 111 | 1.59 m | 0.23 m | 0.07 m |

The table covers only the three mapped runs beside these houses.
Errors compare each fitted centreline with the same source used to
trace the bends. For the width on
Te Kura Road include the 11 additional clear sections on the adjoining
north verge, giving a median of 1.65 m. Retain all original path vertices, intersections and
road widths. Apply corrections after checking house outlines against
the original nearby roads and addresses.

On the other side of the seal, omit a 61.5 m inferred strip over
the grass on Golden Avenue and the south verge along this 109.9 m
section of Te Kura Road. On Ako Road east a separate mapped park walk
already takes the remaining 60.4 m. Leave the crossing connections
and the adjoining streets intact. The path test follows the complete
residential loop and park walk in both directions, including the
turns, driveways and every join between the strips.

### Paired concrete aprons on Te Kura Road

Continue in the same tracing frame on BB32_1000_0632. Let U increase
towards Ako Road and V towards Te Kura Road. Near the kerb, the
11.1 m opening at 25 Te Kura Road extends from U −35.05 to −23.97.
Keep the parking strip and garage approach together. Their positions
diverge on the way back to the house. The adjoining pair at 27 Te Kura
and 26 Ako spans about 13.2 m from U −7.65 to +5.50, with an estimated
division near U −0.2. Each crossing must independently reach the
existing seal. Keep the pedestrian entrance of 26 Ako on Ako Road
and put its garage on the perpendicular wall facing Te Kura Road.

Trace the fence shadow on the same verticals, including the diagonal
returns at 25 Golden and 26 Ako. Use the repeated elevated echoes
near V 99.4 to set a height of about 1.2 m and bays of about 2.35 m
along the west side. Near U −20.22 an opening interrupts the line
at V 99.31. The two eastern pedestrian openings are estimates from
the path positions at (−8.01, 99.49) and (14.91, 90.72). Model the
compact elevated group near (15.14, 91.93) as a possible letterbox.
The shadow and six returns around Y 48.02–48.25 m support a small
object beside the approach. Its purpose, materials and dimensions,
the fence finish, gate motion and exact door and shutter sizes remain
estimates. Keep vehicle routes open.

Check BB32_0632 within 1.7 m of (−16.2, 98.5) and (0.2, 98.5).
The raised groups between the paved areas include 86 and 81 returns
from the two strips in the first case, 38 and 33 in the second.
Of those points 107 and 15 respectively are class 5. The narrower
strip also has unclassified echoes and overlaps a fence shadow.
Fit a modest rounded crown to each grass island. Use Y 51.11 m and
50.14 m as top controls. Actual stem, spread and evergreen habit
are estimates. The paired apron test checks the gates against their
walks and both seasonal plateaus against the complete leaf envelope,
including the close mesh and both walking levels.

### Stepped detached houses on Kuku Avenue

Four further addresses at 18, 22, 24 and 26 Kuku Avenue in Red Beach
have completed roofs on the 2024 Auckland Part 1 point survey
[AZ31_4941](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_AZ31_2024_1000_4941.laz)
and Auckland Council 75 mm urban aerial AZ31_1000_4941. The survey and
licences above apply. The neighbouring plan at number 20 is unchanged.

The `pulseProfile` controls separate the drip outlines, the estimated
occupied walls and the contact where a low roof meets an upper room.
Use the local axes and origins of each source row, with positive V
towards the south at zero rotation. Estimate the axes from the common
directions of local roof gradients. Trace the edges in the first returns
and check each elevation change in the vertical photograph. Use the
lines of low wall echoes and the limits of the ground echoes on each side
to estimate the footprint. The occupied polygons cover about 423 m²
and the combined projection of all roofs covers 606 m². Behind the
projecting upper rooms the precise entry recesses remain uncertain.
No first ground echo falls over 62 cm inside a wall.

Use class 6 first echoes on flight line 2244. The high tier starts at
4.68 m above the local datum. Fit each lower surface separately from
its exposed portion between 2.05 and 4.52 m above that datum. Reserve
all echoes in cells where the local east metre index plus three times
the south index is a multiple of four. Use a robust fit for the common
pitch and the ridge heights, extents and offsets on each hip group.
An east gable on 22 and 24 accompanies a low plane falling about 7 cm
per metre. The corner at 18 has a short lower hip and 26 has two
distinct low projections. Split the vertical return wherever a different
upper or lower pitch becomes visible. Extend the lower sheet underneath
the higher roof to meet that return.

The initial shape selection used the whole survey. The final fit excludes
the reserved cells, which test height consistency within that same strip.
The 649 reserved returns at least 65 cm inside the footprint and 5 cm
from tier edges differ by 1.9 cm on average from the realised surface.
All 2,695 class 6 first echoes at this wall inset, including those beside
a height change or on vertical surfaces, differ by 6.8 cm on average.
Compare the high eaves against the aerial with an approximate image
shift of 28 cm west and 18 cm south per metre above grade for the
60 cm roof tone sample. This offset only affects the sampled colour.
Windows, doors, cladding and precise room boundaries remain estimates.

### Swanson single-storey houses and a shared drive

Use the Auckland Part 1 laser survey, flight line 2527 in
[BA31_3721](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3721.laz)
and [BA31_3722](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3722.laz),
and 75 mm Auckland Council urban photographs BA31_1000_3721 and
BA31_1000_3722. The same CC BY 4.0 credits apply. Check 8D, 8C, 8A,
6E and 6C Crows Road and 2, 4 and 6 Patrick Rice Drive. All eight
separate plans are outside the existing inventory. The nearest outline
in the LINZ snapshot is 3.40 m away. Preserve the plans at 8B and 6B.
The roof at 6D is visible in the photograph, but its classified returns
leave part of one plane over 4 m from support. Hold back that site.

The single-storey case of `pulseProfile` uses one continuous wall plan.
Fit its common pitch and up to five intersecting ridge lines to first
class 6 returns between 2.05 and 5.95 m above the local datum. A ridge
may run beyond a drip at a gable. At 8A and 6E the high gable ends
at the lower hip. A single ridge fit loses this step. Tie the lower
ridge to the pitch and intercept of the adjoining slope and measure
its offset on the rear returns. Fit the opposite pitch independently
of the gable position. The joint opens from zero to about 1.4 and
1.3 m respectively. Check the actual closing wall at three positions
as well as the measured slopes on both sides.

Inspect both adjacent laser crops
where a section crosses the tile join. Require the return hull over
85% of each projected roof and a roof echo within 1.85 m of every
1 m cell centre at least 65 cm inside the wall plan. These eight
hulls cover 91.0–99.2%. The estimated walls cover 1,285 m² after
quantisation. The traced roofs cover 1,752 m² including overhangs and
open returns. Use the roof edges to estimate the local offset of the
photo as on Kuku Avenue. For colour sampling the estimated shift per
metre of height ranges from 17 to 31 cm west and 2 cm north to 7 cm
south on Crows and the first two Patrick Rice roofs. At the angled rear
house the shift is about 27 cm west and 7 cm north.

The same reserved-cell rule as on Kuku yields 1,548 check points with
a 4.74 cm mean absolute height difference. On all 5,922 first class 6
returns over 65 cm inside the walls, including the training points,
the difference is 4.49 cm. There are no first terrain echoes in the
cores 2 m inside the plans. Check that the four roof representations
cover the open returns and that the addresses, nearby trees and
walking approaches survive registration.

For seven direct driveways, use the concrete margins and flares in
the same photographs. The street mouth widths range from 5.98 to
6.54 m. Preserve the open front of each lot and the kerb and path
junctions. Fitted link positions, gate absence, thresholds and opening
widths remain estimates. Check with `test/connected-aprons.mjs`.

Number 6 Patrick Rice Drive uses the concrete arm visible beside number 4.
Its straight portion is about 3.0 m wide. Keep the turn into a broader
court, leaving the ground returns beneath the recessed entrance clear.
The primary street belongs to the signed address and vehicle crossing.
Check the original entry wall and address position, road and footpath
signatures, seal transition, shutter and entry before connecting them.
The garage, pedestrian aperture, precise wall insets, materials and the
shape of the paving under parked vehicles remain estimates. The walking
test covers six routes in both directions from the crossing to the
two openings, including the bend, threshold and actual kerb geometry.

At number 6 the drive-side `eave` is a lower gable over the shutter.
The return reaches V 6.62 m, adding 7.80 m² outside the main drip.
Continue the left pitch from the adjoining roof. Use 18 first class 6
echoes on the projection to fit the opposite intercept. It is 98 cm
below the upper pitch. Ten echoes in the withheld grid cells show a
mean absolute difference of 5.94 cm. A few unclassified first echoes
agree with the continuation at the narrow gutter. Check their position
against the fit and keep them out of the regression. The inner limit
of the flashing and the precise eave thickness are inferred. Check all
four roof meshes across the outer run and keep the approach open below.
The aerial cannot establish the paint or brick colours under the gable.

### Open patio roofs at Swanson

Use the same flight line, aerials, frame and local projection as for
the main pitches. A visible grid or broad translucent sheet can hide
paving and other structures. Match first building returns and later
returns with the same GPS time inside the same source strip. Require
at least 1.8 m vertical separation, up to 1.45 m horizontal separation,
a later return within 82 cm of the house datum and a broad distribution
of these pairs. Reject noise. Fit only first building returns. Reserve
one in four square metre cells as for the main roof.

| Site | Fit echoes | Check echoes | Check MAE in cm | Pulse pairs |
| --- | ---: | ---: | ---: | ---: |
| 8C Crows Road | 138 | 68 | 3.32 | 168 |
| 6E Crows Road | 169 | 38 | 2.21 | 91 |
| 6C Crows Road | 52 | 22 | 2.88 | 60 |
| 2 Patrick Rice Drive | 76 | 33 | 3.16 | 106 |
| 6 Patrick Rice Drive | 135 | 42 | 5.54 | 142 |

The five fitted screens cover about 113 m², of which 103 m² are
outside the roof drips. They do not extend the room walls. For
a corner that lacks classified building returns, also require an
echo within 9 cm of the fitted plane paired with a low echo. It
can corroborate the span but does not influence the fit. Check
the transverse bars in the aerial where visible. The measured
intervals lie between 64 and 90 cm. The number of bars at partly
hidden edges, exact finish, transmission, intermediate posts and
flashing details remain estimates. Preserve the openings underneath.
The detached grid behind 8A is outside the attached-cover survey.

Check the five screens at 21 positions on each of four meshes.
Also check the two close meshes for post collisions and walk ten
runs in both directions. The registration stores derived dimensions
only. The source survey and imagery credits above apply.

Under the sheets at 6E and 6C Crows Road and 2 and 6 Patrick Rice
Drive, 95, 70, 148 and 200 near-ground echoes respectively support
low surfaces. Their convex hulls cover 68.5%, 75.3%, 86.3% and
88.1% of the projected pads. Require the majority of the paired
rays on each sheet to lie within the proposed surface. Draw the
enclosed pads with the existing grade-following finish. They have
no street connection. Their colour, precise limits and hardscape
type are estimates in shadow. Keep the support tests and signed
wall and address checks on the same records.

At 8C Crows Road a level deck abuts the rear return. Within its
main rectangle, 151 paired low echoes have a median elevation of
+0.37 m relative to the house datum. Keep the modelled surface at
+0.36 m above that datum and clear of the falling terrain. On its
outer edge, 13 echoes agree within 11.5 cm of a flight from −0.49 m
at V 2.61 to the deck at V 3.84. Fit five equal rises of 17 cm
over four treads. Nine returns follow the guard near U 5.39 m.
The rail top is about a metre above the deck. The precise stair
count, decking, edge trim, balusters and brace positions remain
estimates. Keep a gap at the landing and draw the posts with their
feet on the support surface.

Run `node test/covered-landing.mjs`. It compares all tread heights
against both close meshes and the walk index. It then traverses
the footpath, the passage beside the house, stairs and top turn
at three lateral offsets in both directions.

### Swanson rooftop arrays

The same 75 mm photographs show pale frame lines and darker modules
on the street pitches of 8A Crows Road and 2 Patrick Rice Drive.
In the measured roof frame, use U parallel to the first base vector
and V opposite W. Reproject onto the fitted pitch plus the standard
13.2 cm mounting height with the offsets above. Trace the boundaries
of the bright bands and check the spacing on both axes. Measurements
are horizontal metres to the nearest few pixels.

| Site | U interval | V interval | Columns | Rows |
| --- | --- | --- | ---: | ---: |
| 8A Crows Road | 0.76 to 4.27 | −7.91 to −0.49 | 2 | 7 |
| 2 Patrick Rice Drive | 2.09 to 3.73 | −7.20 to −0.11 | 1 | 7 |

Seven transverse intervals measure about 1.06 m and 1.01 m respectively.
At 8A the stronger central join lies at U 2.51 m. Treat the weaker
longitudinal bands halfway along each module as internal divisions.
Module construction and standoff are inferred. The rectangular frames
cover about 37.7 m² in plan. Keep each on one pitch, with at least
28 cm margin to the measured drips, including the parts beyond the
estimated exterior wall. A changed plan, roof or equipment survey
invalidates the placement. No photograph or laser returns are needed
at runtime. The original solar catalogue remains independently guarded.

## Reproduction

From the project root with the [elevation cache](inferred-groups.md#reproduction)
and viewer data present, run the following to re-fit and check the plans.
The short test needs no external files and samples five points per house.
For the full check install `laspy[lazrs]` and SciPy in addition to the
grid fitter dependencies. Place `BB32_1324.laz`, `BB32_0630.laz`
`BB32_0632.laz`, `AZ31_4941.laz`, `BA31_3721.laz` and `BA31_3722.laz` in the
directory named by the last argument. The support file contains
derived test coordinates. Keep it local.

```sh
WORK=screens/check-additions
mkdir -p "$WORK"
node test/survey-additions.mjs
python3 scripts/auckland/inferred-groups.py screens/survey25 scripts/auckland/survey-additions.json "$WORK/fit.json" "$WORK/check.json" screens/survey25/laser
node scripts/auckland/survey-additions.mjs "$WORK/fit.json" "$WORK/new.js"
cmp "$WORK/new.js" src/auckland/architecture-survey-additions.js
python3 scripts/auckland/survey-support.py 11_11 screens/survey25/laser/BB32_0630.laz "$WORK/fit.json" "$WORK/support.json"
node test/survey-additions.mjs "$WORK/check.json" "$WORK/support.json"
python3 scripts/auckland/survey-support.py 12_11 screens/survey25/laser/BB32_0632.laz "$WORK/fit.json" "$WORK/ako-support.json"
node test/survey-additions.mjs "$WORK/check.json" "$WORK/ako-support.json"
python3 scripts/auckland/survey-support.py -4_-23 screens/survey25/laser/AZ31_4941.laz "$WORK/fit.json" "$WORK/kuku-support.json"
node test/survey-additions.mjs "$WORK/check.json" "$WORK/kuku-support.json"
python3 scripts/auckland/survey-support.py -12_-1 screens/survey25/laser/BA31_3721.laz "$WORK/fit.json" "$WORK/swanson-support.json" screens/survey25/laser/BA31_3722.laz
node test/survey-additions.mjs "$WORK/check.json" "$WORK/swanson-support.json"
node test/turning-court.mjs
node test/architecture-solar.mjs
node test/inferred-groups.mjs
node test/connected-aprons.mjs
node test/ako-walk.mjs
node test/paired-fans.mjs
node test/boarding-approach.mjs
node test/bus-markings.mjs
node test/bus-stops.mjs
```

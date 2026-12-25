# Public roofs under trees

The [2024 Auckland Part 1 laser survey](https://doi.org/10.5069/G9HH6H8T)
provides the heights and wall controls. Regional Software Holdings Ltd,
Ministry for the Environment and LINZ, surveyed by Woolpert, CC BY 4.0.
The imagery checks use Auckland Council and LINZ 2024 7.5 cm RGB,
NZTM sheets BB31_1000_0704 and BA31_1000_4148. The orthophotos establish
form, colour family, fittings and paving. The point cloud fixes the
buildings on the ground, since the image of a tall roof can move laterally
relative to its walls.

The review started with 1,173 public records. Of these, 1,107 simple
plans had sufficient 1 m DSM coverage. On each plan, erode its outside
by 0.65 m, excluding surveyed tiers, courtyards, areas exceeding 8,000 m²
and plans with fewer than 20 valid test pixels. Flag a 95th percentile
more than 3.5 m over the recorded peak if either over 28% of the nearby
outer samples exceed the recorded wall height or the fifth percentile
lies more than 1.8 m below it. The outer samples are a three-pixel dilation
minus the first pixel, with at least eight usable values. Twelve candidates
passed this initial screen. Of those, only the two here and the
[Albany Memorial Library](albany-library.md) had two or more recorded
floors. No correction is made automatically from that screen.

## Karekare Fire Station

[Fire and Emergency NZ](https://www.fireandemergency.nz/stations/show/karekare-volunteer-fire-brigade/)
identifies the station on Lone Kauri Road. Building 3675177 uses NZTM
E 1733611.875, N 5905334.275 with u positive east rotated 0.078384 radians
towards the south and v perpendicular towards the south. Heights are
NZVD2016. The ridge follows v at u 1.475 m. The two 100% falls meet at
294.218 m. The old record reached 297.2 m, misplacing the west wall over
57 ground returns. No point in the interior check received building
class 6. The 549 class 5 points from 290.30 to 294.53 m instead resolve
two continuous pitched surfaces with 31 mm median and 77 mm 90th
percentile absolute residuals.

One appliance crossing leads north to road 157241284. The aerial shows
an almost straight central drive with a flared mouth and a light grey
metal roof. The 5.30 m crossing width approximates its tapered plan.
The east tank has a pale circular cover and a connection to the eave.
A cone rising to 289.373 m fits 92 returns with 13 mm median error.
The tank material, below-canopy plumbing, brick tone, windows, vehicle
door style and lettering are estimates. No measured facade bay counts
are claimed for this site.

## Gribblehirst Park

[The Hub](https://www.ghub.nz/contact) identifies the upstairs meeting
space overlooking the community garden. [MENZSHED NZ](https://menzshed.org.nz/auckland-central/)
identifies the ground-floor workshop. These are two uses of building
3969248. Their current and older garden-side photographs show the same
opening groups with different paint. The model uses the current yellow
weatherboards, red brick, dark fascia and white joinery. No photographs,
logos or display graphics are distributed.

The origin is E 1754853.435, N 5916899.760. Rotate local u by 0.022
radians towards the south. The main plane is 39.3895 − 0.02487u +
0.00098v metres. The old ridge reached 42.7 m. Of the points classified
as roof within the main sample, 220 exceed 44 m. The coherent lower
surface has 2,971 checks with 15 mm median and 37 mm 90th percentile
absolute error. Three small square raised rooflights coincide with
the three bright aerial patches and groups of 7, 13 and 5 raised returns.
Their function and transparency are inferred. At the south end 189
returns support the 38.8 m rear roof. A short metal fall connects the
planes. Its exact flashing and the wall offsets under the eaves are
estimates. Path 1343682272 still ends at the original location, now
clear of the wall.

| Face | Visible controls and limits |
| --- | --- |
| West, garden | Seven upper openings, the first six with alternating narrow divided lights and the last a three-part window. Two ground-level door groups flank continuous workshop glazing. The transoms are visible but the lower joinery is partly behind plants and fencing. Spacing, sections, blinds and room depths are inferred. |
| West, setback | Two tall lights over the lower roof. The photograph also shows a low extension farther south. Only the part with a confirmed survey outline is included. |
| North | The older view shows one broad divided light west of a covered entrance and narrow lights east of it. The model estimates two narrow lights and one entrance under the canopy. |
| South and east | No verified window counts. The connecting doors and openings away from the photographed walls are uncertain. The entrance to the path at the southeast corner is an approximation. |

The ground immediately in front of the garden doors rises towards the
brickwork. The 244 class 2 returns on the apron have a median height
of 32.786 m and median laser intensity 2,083. In the 284-return strip
on the green these medians are 32.531 m and 1,569. Along with the
straight margin on the aerial, the break supports a narrow paved strip
at u approximately −8.38 to −6.1 m. It follows the terrain in the model.
Concrete and joint spacing are estimates. At the setback, a second
return band around 35.65 m supports a shallow cover. The source image
shows blinds at several heights, door notices, and a timber surface.
Their colours and depths are approximate. No notice text is inferred.

The north flight climbs east to a 36.002 m landing. The laser section
and photograph constrain its span and direction. The 17 exposed treads
and landing use a 0.276 m going and 0.171 m rise, estimated from that
section. The 58 returns in the stair envelope include rails and ground.
The median absolute residual is 92 mm and the 90th percentile is 1.062 m.
The stair and landing share one height function with the walking surface.
The doors remain closed. The garden beds and exterior furniture are not
surveyed here.

## Checks

With NumPy and laspy with lazrs support, run the point checks on the
two original files. Residuals are fit checks on the source survey.
They do not establish independent absolute accuracy.

```sh
python3 scripts/auckland/measure_public_roofs.py CL2_BB31_2024_1000_0704.laz CL2_BA31_2024_1000_4148.laz
node test/public-roofs.mjs
node test/fire-aprons.mjs
node test/public-shared.mjs
```

The tests check the exact previous records and occupied historical
skyline ranges, all three walking detail levels, measured roof heights,
the gable's released ground, the seven upper bays, all stair levels,
the tank and two-way approaches. The original roof records take
precedence if the registered source changes.

# Auckland port cement terminal

The [mapped silo](https://www.openstreetmap.org/way/817442014), NZ Building
Outlines 3920713, sits beside the Holcim office. The [2015 project paper,
table 1](https://cdn.ymaws.com/concretenz.org.nz/resource/resmgr/docs/conf/2015/s6_p4.pdf#page=3)
specifies an outside diameter of 41.2 m and a height of 27.5 m for the Auckland
dome before the top equipment. Figure 1 of [Benjamin Davis, Shotcrete,
Winter 2017](https://shotcrete.org/wp-content/uploads/2020/05/2017Win_International-Davis.pdf#page=1)
shows the Auckland shell, blue lower runs, upper gallery and north support.
The neighbouring figure is a different terminal at Timaru.

## Sources and geometry

* [2024 classified laser returns, BA32 3505](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3505.laz)
  from Woolpert via LINZ and OpenTopography. The local origin is NZTM
  (1758310, 5920855) with z positive south. Heights are NZVD2016.
* [Auckland urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from Auckland Council. Native tile BA32_1000_3505, zero-based 512 px
  columns 9 and 10 and rows 16 and 17, shows the four upper boxes,
  gallery, access paths, pipe runs and tarmac. The 60 cm 1_-2 sheet
  supplies context for the perimeter road. The accepted yard lies inside
  this boundary.
* The original direct and walking records had three horizontal roofs at
  18.6, 24.5 and 31.6 m. Check both complete contour sets, the original
  datum, use, title and absence of fittings before changing these. Keep
  the same identifier and datum. Both tiers, collisions and the inspector
  use the revised 60-sided perimeter. The reported 30.27 m apex excludes
  raised machinery. Ground to apex above the archive datum is 26.87 m.
  The difference from the engineering height remains unresolved. The
  original foundation reference and archive ground need not coincide.
* The robust radial fit to 8,069 shoulder returns gives centre offsets
  (1.113, −0.018), centre height 9.741 m and radius 20.526 m. Round to
  centimetres. Below the shoulder the radius tapers from 20.86 m at
  the lower wall to 20.53 m. Measured median radii in three 1.5 m
  height bands starting at 4.5, 7 and 9 m are 20.85, 20.71 and 20.63 m.
  This tapered profile and the machinery layout come from observations.
  The nominal engineering dimensions provide a separate size check.
* The gallery axis is about 20° clockwise from north. The platform is
  near 30.58 m, with a median height of 32.17 m on the four equipment
  housings. Returns along the outside support recur about every 2.71 m.
  The tower's own contact is separate from the drum. The space under
  the gallery remains clear. Treads, braces, risers, exact rib spacing,
  pipe fittings, paving edges and colours are estimates. The daylight
  volume follows the rounded shell and omits fine equipment, rails and
  open supports. No image or laser data are loaded by the viewer.

## Validation

Reserve one fifth of 2 m cells by a fixed coordinate rule. Exclude the
central equipment, the near-vertical skirt and the full gallery corridor
from the vertical ray comparison. Of the 1,942 withheld radial checks,
1,572 points meet those vertical-ray criteria. The median and P90
absolute radial errors are 2.2 and 6.2 cm. These are spatial checks from
the same laser campaign. They do not measure later physical changes.

| Drawing tier | Old median / P95 m | Revised median / P95 m | Triangles |
| --- | --- | --- | ---: |
| Walking | 1.742 / 3.820 | 0.033 / 0.114 | 13524 |
| Intermediate | 1.742 / 3.820 | 0.037 / 0.126 | 6406 |
| Coarse | 1.742 / 3.820 | 0.064 / 0.198 | 4198 |
| Skyline | 1.747 / 3.965 | 0.064 / 0.198 | 2466 |

The tests also check the head, gallery, platform, ground contact,
road and walkway clearance at 4,962 probes, stale data, 4,148 dome
light columns and 496 conical [grain bin](grain-bins.md) light columns.
The two closed storage types share an analytic daylight height function.

Use the project Node dependencies, Python with NumPy, SciPy, laspy
and lazrs, a scratch directory `WORK` and the linked `LAZ` file.

```sh
python3 scripts/auckland/cement-terminal.py "$LAZ" "$WORK/check.json"
node test/cement-dome.mjs "$WORK/check.json"
node test/architecture-silos.mjs
```

With no argument the first mesh test uses 536 deterministic samples
and checks the same equipment and light masks.

## Loading frame and service shed

The two nearby records were drawn as two- and four-storey residential
buildings. Keep both NZ Building Outlines identifiers and datums.
The frame straddles [way 809867663](https://www.openstreetmap.org/way/809867663)
and [way 884266729](https://www.openstreetmap.org/way/884266729).
Use the two original records and full lane stamps together at street
level, and both signed vertex spans together in the separate packed
skyline. An edited source leaves that pair untouched. Neither the
road network nor the underlying ground elevations are edited.

The measurements use the same BA32 3505 laser survey and aerial
columns, including row 15 further north. Local x follows the roof
fall and z points towards the dome. The origin is the fitted dome
centre (1.114, −0.021) in the axes above. Rotate (x, z) by +20°
in east and south coordinates, then translate to that origin.

* **3920715** has a 13.02 × 25.65 m wall plan and a 13.54 × 25.92 m
  roof. The single fall `h = 7.976 − 0.08685x − 0.00072z` fits
  2,076 samples. At the 534 withheld observations inside the main
  roof field, median and P95 absolute vertical errors are 1.4 and
  4.0 cm for the walking mesh, 1.4 and 3.8 cm for the packed skyline.
* **3920717** has six contact points outside or between the lanes.
  Three visible levels in the laser survey are the west platform
  (100 samples, median 16.587 m), vessel lid (64, 24.738 m) and
  headhouse (66, 26.321 m). Across those 230 checks, walking errors
  are 2.7 and 8.4 cm. Packed errors are 2.6 and 9.3 cm. These
  observations also informed the model. They are not held out.
  Open steelwork starts above the truck lanes. The lower geometry
  of the shrouded transfer apparatus, braces, railings, service
  pipes and colours is approximate. No accessible industrial interior
  or public access permission is implied.

The four mesh tiers leave both lanes clear at 1,247 horizontal
samples. Minimum model clearance over the terrain is 4.68 m.
This is a simulation check only. Actual vehicle clearances are unknown.
Two light quality settings give 184 checks through the frame and
the solid shed. To replay, request the additional output file.

```sh
python3 scripts/auckland/cement-terminal.py "$LAZ" "$WORK/check.json" "$WORK/loader.json"
node test/cement-loader.mjs "$WORK/loader.json"
```

## Freight lane and screens

The truck circuit uses the same laser axes as the loading frame.
The 7.5 cm imagery shows twelve white stripes on the western approach
at z ≈ −44.4 and eight on the eastern approach at z ≈ −58.2.
Both runs have a pitch near 0.9 m. Amber lines on the west approach
span x ≈ −39.3 to −28.0 and continue south of the frame. The west
diamond and arrow are also visible. The older Auckland project
photograph supports a sealed circuit. Edge segments beyond the
visible markings, paint widths and exact shades are estimated.

The service masks retain this seal over the mapped lanes on both
rendering paths. The same check covers the separately measured
[feedmill](feedmill.md) service loop. The walking mask includes
foreground markings. The coarser masks retain just the seal.

Keep every existing mapped fence and gate opening. The north barriers
throw very thin shadows in the imagery, with sparse vertical returns
near the gates. Higher west runs have returns near elevations 5.4 to
5.6 m. Only the five matching paths with no existing material, height
or fence profile are drawn as industrial mesh. The fabric, posts and
heights of 1.8–2.3 m are estimates. The actual access rules, vehicle
movements and barrier specifications are unknown.

Run `node test/terminal-yard.mjs` for both survey reload modes, three
walking resolutions, crossing counts and unchanged fence alignments.

NZ Building Outlines © Toitū Te Whenua LINZ, Auckland Council photography
by Aerial Surveys, and the Auckland laser survey by Woolpert supplied
through LINZ by Regional Software Holdings Ltd and Auckland Council
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
© OpenStreetMap contributors. Derived records are offered under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

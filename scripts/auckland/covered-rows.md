# Houses with shared porch roofs

3744017 in Te Atatū Peninsula has a continuous low porch spanning four
entrances. See `?here=-8546.8114,-1583.3262,-1.9133,.159` and sheet
`-8_-2`. Two near-flat end bays meet the hip. Two recessed projections
carry small gables with segmental lights. The original roof outline
merged all these heights into a single volume.

## Sources and limits

KartaView contributor 40982 and Grab, sequence 3590517, 22 August 2020.
The registered measurements and their derived data use
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Only numeric observations are distributed. The [2024 Auckland classified
point cloud](https://doi.org/10.5069/G9HH6H8T), tile BA31_3533, is from
Regional Software Holdings Limited and LINZ under CC BY 4.0. Building
references are supplied by NZ Building Outlines as credited in
`public/credits.txt`.

**Same-day joins.** The two passes from [frames 28–32](https://kartaview.org/details/3590517/29)
and [frames 130–140](https://kartaview.org/details/3590517/135) share a
sequence and date. Each pass has a separate camera solution aligned to
the later roof survey. They give complementary bearings on the end bay
and porch. They cannot establish that the paint, glazing or planting
remained the same four years later. Sunlight on the light trim supplies
an approximate colour reference. The four measured wall colours transfer
to seven runs of the new perimeter. Small differences in shadow,
reflections and paint ageing remain unresolved.

The base in `covered-rows.json` places U along the row and W inward from
the street in metres. Height zero is 21.80 m on the survey datum.
Each of the following pairs independently checks the same upper opening
from two photo stations. The face index counts from zero on the fitted
wall ring.

| Face | Frames | Visible control |
| --- | --- | --- |
| 0 | [132–133](https://kartaview.org/details/3590517/133) | Three lights under a top rail |
| 2 | 133–134 | Short light above first entrance |
| 6 and 10 | 134–135 | Paired casements with curved fanlights |
| 14 | 135–136 | Short light above last entrance |
| 17 and 19 | 28–29 | Wide window with top rail and a narrow return |

For each fanlight the code projects nine stations on a circular arc
into both images. The observed rising edges must agree within 113 mm
between views and the median offset in either view must be within 54 mm
of the model. The two fitted arcs rise about 26 cm. The circular profile
and depth of the surround approximate the visible trim.

The lower openings and partly obscured returns include 14 inferred
windows. The four estimated entry leaves use the four visible gaps and
recesses in the shared porch. Individual glazing, colour, sill levels,
post sections, braces, rails and pipe details are estimates. The
inspector counts only the seven upper windows verified in pairs.

## Area and height checks

The wall polygon encloses 239.38 m². The union of the nine roof rectangles
projects over 316.60 m². In source order, the hip contributes 250.07 m²,
its rear strip 11.41 m², the end caps 8.22 and 8.04 m², the two gables
0.59 and 0.60 m², and the porch 37.68 m² of additional area, with the
remaining pitches fully overlapped in plan. This covers all the
enclosed walls and 283.29 m² of the prior 285.98 m² ring. The exposed
edges and low porch extend beyond that ring. The combined footprint
intersection over union is 88.72%.

Against 819 held-out interior roof returns the previous triangulation
had median absolute height error 8.54 cm and 90th percentile 22.1 cm.
The new walking mesh measured 1.84 and 5.23 cm and the packed skyline
1.95 and 5.28 cm respectively. This check uses the 2024 scan itself,
with a 15 cm setback from the enclosed perimeter. It does not test the
porch overhang or validate the 2020 door details.

## Four pedestrian approaches

Seven detached stone ends are visible between the paths in
[frame 135](https://kartaview.org/details/3590517/135) and
[frame 137](https://kartaview.org/details/3590517/137). The same
positions have raised returns in 2024. For example, the two longer
crests are centred at W −1.96 and −1.89 m and heights 0.67 and 0.57 m
above the survey datum. Local thickness is approximated as 0.46 m.
The mortar, stones, capping and dark tar finish are estimates. The
right pier in frame 135 and the central pier in frame 137 show pale
pointing around darker stone. Only these surveyed freestanding piers use
that contrast. The exact rock colours and pattern remain approximate.
The four gaps remain open to the path mapped by OpenStreetMap
contributors (way 1221420185). They have no inferred gates or driveways.

Two clipped end hedges and two smaller planted areas use the extents
of the 2024 returns, with approximate foliage. Profiles allow for
the grade change. The tall street trees are separate from these beds.
The derived yard measurements in `src/auckland/streetscape-yard-survey.js`
use the same photographic attribution and licence as the row above.
The test follows all four approaches in both directions, on centre and
19 cm to either side. It checks the paving connection, every exposed
stone face, clearance from hedge meshes, and step heights.

## Replay

Use the dependencies from [house-frontages.md](house-frontages.md), a
read-only prior checkout at `dd206123` with its original sheets, the
BA31_3533 LAZ file and a local cache of the permitted processed frames
from [street-cladding.md](street-cladding.md). The photo option checks
the paired lights and curves. Keep the comparison output out of the
repository.

```sh
python3 scripts/auckland/house-frontages.py --wings scripts/auckland/covered-rows.json \
  --photos "$cache" "$work" "$tile"
node scripts/auckland/register-frontages.mjs "$prior" "$work" "$work/covered.js"
cmp "$work/covered.js" src/auckland/architecture-covered-row-data.js
node test/architecture-frontages.mjs "$work/frontage-checks.json" "$prior"
node test/street-cladding.mjs
node test/covered-rows.mjs
node test/survey-evidence.mjs
```

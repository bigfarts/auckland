# Street and footpath registration

`src/auckland/streetscape-path-geometry.js` contains local measurements.
A group registers only if every road, clip, name and seal ring matches
its source in the sheet. Newer sign and crossing inventories take
precedence separately. The simplified guide verifies its entire group
of named paths before moving any node. The detailed street layer keeps
the original graph identities and road classes.

The positions below are measured in metres east and south from
NZTM (1751200, 5947200), the origin of sheet `-4_-23`.
In the registration file, road and pavement vertices use 5 cm units,
kerb rings 2 cm, sign and crossing points 10 cm. Widths and footway
offsets are in centimetres. Edits give the initial pair index, pairs
removed and a flat list of replacement coordinates. A ring also carries
the original scalar count and a stamp. An empty line omits that section
of walk. A nonempty line supplies the actual path on a given side of a
directed road segment. Guide paths use whole regional metres.

## Kuku Avenue and Toka Lane, Red Beach

The previous two paths met at (328.50, 180.15). The sources support
a junction near (332.44, 181.83), about 4.3 m to the east-southeast.
Registration moves the joining arms together, including the Koura Drive
end of Toka Lane, the two connections to Symes Drive, the Taikura
Avenue median and the short pedestrian crossings attached to those
nodes. The existing 5 cm street vectors and derived 2 cm seal rings are
inputs to correct. They provide no independent accuracy control.

The plan fit uses the Auckland Council
[75 mm Auckland 2024 orthophoto AZ31_1000_4941](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/AZ31_1000_4941.tiff)
via Toitū Te Whenua LINZ. Trace the two bright concrete channel edges
at the asphalt boundary. Sample the image in 5 cm transverse steps
every 16 cm along Kuku and 12 cm along Toka. Use a running longitudinal
median over roughly 72 cm. Require opposing gradients greater than
14 levels, asphalt in the 100–155 range on the 8-bit mean RGB channel,
and an edge within 63 cm of each initial traced side. Parked cars, low
contrast and crossings interrupt these runs. Of 1662 Kuku and 556 Toka
profiles, 1270 and 352 respectively produced both edges. Median raw
separations of 7.45 m and 4.95 m agree with the robust fits to the
two sides. Adjacent profiles overlap. They are not independent samples.

Join tangents and arcs through the sections with consistent width.
Kuku bends at approximate radii 162.12 m and 34.58 m. Include about
32 cm per side for the gutters from asphalt edge to kerb. The modelled
widths of 8.06 m and 5.56 m replace 8.54 m and 5.01 m. Wider adjoining
segments retain their original nominal widths beyond the fitted area.
The walking paths follow observed concrete margins. Toka has one
through sidewalk on the south, with crossings at both ends. The short
north returns terminate at the lane. The plain crossing ramps have no
observed zebra paint. Parallel paths use the measured offset when
placing nearby boundaries and stairs. Depth and exact construction
of the dropped kerbs remain estimates.

### Checks

Compare the registered line to [Auckland Transport Road Centrelines](https://services2.arcgis.com/JkPEgZJGxhSjYOo0/ArcGIS/rest/services/RoadingService/FeatureServer/3)
objects 19632, 19633 and 38116, NZTM. The AT junction is (332.41,
181.84), with (265.42, 161.86) at the Koura end. Twelve control points
are within 12 cm of the detailed lines. That measures agreement between
layers, not absolute positional accuracy. The AT source and
[LINZ NZ Addresses Roads](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Addresses_Roads/FeatureServer)
confirm Kuku Avenue, including the blade recorded as KUKU DRIVE.
The blade text is estimated from the official name. The 2024 point
returns constrain the head positions rather than lettering or pole bases.

Use the independent [Auckland 2024 Part 1 laser survey](https://doi.org/10.5069/G9HH6H8T),
Regional Software Holdings Limited, tile
[AZ31_4941](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_AZ31_2024_1000_4941.laz).
Project class 2 returns onto the following local tangent axes, both sides
pooled. For a point at absolute perpendicular distance D, subtract half
the registered width and compare bands −0.94 to −0.54 m, ±0.08 m and
+0.54 to +0.94 m. Median laser intensity rises across the fitted kerbs.
This independent check distinguishes the road from the berm at scale.
It does not resolve a specific kerb profile or pavement colour.

| Road | Origin | Unit tangent | Along (m) | Inside (n) | Kerb (n) | Outside (n) |
|---|---|---|---|---|---|---|
| Kuku | 332.64722, 181.13583 | −0.285945, 0.958246 | −32 to −9 | 1149 (158) | 1904 (66) | 3229 (152) |
| Kuku | same | same | 11 to 44 | 1127 (241) | 1945 (77) | 3579 (234) |
| Toka | 298.95244, 171.83640 | 0.958232, 0.285991 | −18 to 18 | 1107 (249) | 1934 (88) | 3220 (241) |

The aerial, laser and public road registers are CC BY 4.0. Existing
street graph data is derived from OpenStreetMap contributors, ODbL.

Run `node test/road-profiles.mjs` to check stale group rejection, both
graph scales, unmarked kerb drops, pavement and planting alignment, and
nine routes through the walking collision index in both directions.
The measured controls cover this junction group only.

## Private approaches

The same 2024 orthophoto and laser survey support five vehicle
crossings at 18–26 Kuku Avenue. These measurements in
`src/auckland/architecture-apron-sites.js` refer to the local
garage wall. Looking along its directed edge, the first coordinate
is the station in metres from the start. The second is the distance
outward from that wall. Compare pavement edges beyond the footway
and check that the axis leads to a roofed building face. Number 18
keeps its Kuku Avenue address while its garage and walk lead to
Toka Lane. Number 20 has two vehicles side by side in the aerial.
Its existing building outline remains unchanged. Number 26 has a
single-width approach with the pedestrian turn beside the bay.

Two private pads have oblique edges, at numbers 18 and 24. Each
`splay` lists the paved boundary in the same local axes as its pad.
The last two points touch the garage. The wider clearance envelope
keeps planting and obstacles off this polygon. Check both opposed
throat corners and the full overlap between private slab and crossing
in the approach test. The smaller change of width at number 20 needs
a simple taper. Number 18 has a short transverse branch from the car
pad into the private entrance path, which then continues to Toka Lane.

The concrete runs, returns and flared ends are measured estimates.
The rounded kerb lips, surface colour and joints, openings, individual
thresholds and exact door positions are inferred. Vegetation and
vehicles obscure portions of the private walks. Unverified fences
are omitted at these approaches. These observations do not establish
ownership, interior use or street-facing surface materials.

Run `node test/connected-aprons.mjs` to verify both opening meshes,
the kerb lips, path clearance and route back to the front door.
`node test/architecture-landing-cover.mjs` checks the stepped
roof geometry above the new entry positions.

## Low garden plots

The 75 mm aerial shows a pale, low rectangular bed beside the path
to number 18. It also shows a narrow raised row at number 24 and
green strips on both sides of the number 26 approach. The same
signed garage wall and driveway used to align each approach supply
the planting origin. A changed layout leaves these stations inactive.

The 24 stations in `src/auckland/vegetation-photo-beds.js` are
estimated clump centres and extents, not a botanical inventory.
The warm sedge and rounded evergreen shapes approximate texture,
spread and relief. No species or individual flower is identified.
The aerial confines the observation to green or straw-coloured
ground cover. It excludes the white path edges, vehicle shadows
and isolated taller objects of uncertain type.

Within the 2024 AZ31_4941 point survey above, estimate local grade
from the median of the 14 nearest class 2 points. Keep class 1,
3, 4 or 5 samples between 8 cm and 2 m above grade within 56 cm
of each station. Compare the highest elevation in this mask with
the assembled plant. The target elevations in `test/registered-plots.mjs`
record those tops in NZVD2016, rounded to centimetres. Close centres
share samples. Heights are fitted to those returns and the terrain
surface. A match does not prove that each shoot has been located.

Run `node test/registered-plots.mjs` to check root contacts, canopy tops,
stale records, both seasonal plateaus and clearance around the walk
and private crossing across all plant mesh levels.

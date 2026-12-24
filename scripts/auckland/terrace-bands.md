# Connected terraces

[Onekiritea Road, Hobsonville](https://bigfarts.github.io/auckland/?here=-7633.17,-7262.91,-.42,.14)
is an example of two survey records covering thirteen distinct entrances.
[Inspect the footprint](https://bigfarts.github.io/auckland/survey.html?here=-7610,-7275&scale=7&layer=street)
or [look along the row](https://bigfarts.github.io/auckland/?here=-7651.16,-7271.65,-1.239,.14).

## Observations

OpenStreetMap ways 827789818 and 827789815 identify the buildings. A review
of the 2024 point cloud and Auckland 2024–25 orthophoto showed that eight
three-storey gables, seven lower links and three stepped planes describe
the two roofs more closely than a shared outline with one height. The walls
are set back from the projecting roof edges. Survey coordinates use NZTM2000
and NZVD2016. The compact records store plan vertices once in decimetres
and absolute roof levels in centimetres. Shared corners use the same indices
for the roof, entry clearances, walking mesh and skyline.

Four legacy shed footprints intersected the terrace or car court.
After allowing 0.5 m around the outer walls, the checks found no building
returns over the remaining areas. Both the plan and its archived panorama
must match the expected records before their own updates can take effect.
The atlas keeps the original source IDs and compares the active model to
the source without claiming that the differences are errors.

[Sequence 3595337](https://kartaview.org/details/3595337/15) provides
the street evidence. Matched views from 17 May 2020 give the position
and shape of the glazing, lower panels, front doors and porch openings.
Each face has its own mark on a specific wall. The high windows have
sloping heads and a transom on just one side. The cream brick returns on
the adjoining homes follow the observed openings. No address is invented.

The camera estimates, individual samples and known obstructions are in
[terrace-openings.json](terrace-openings.json) and
[terrace-bays.json](terrace-bays.json). Their relative coordinates and
estimated photo planes allow the measurements to be checked independently
of the renderer. The frames do not establish exact paint, renovation dates,
household contents, complete rear elevations or full porch depth. These
remain estimates. The working threshold and tread geometry follow the local
grade. They have been tested for walking and are not surveyed stair plans.

## Reproduction

Use the original plans from revision `7120cae7` as BASE. Use the scripts
in this revision to prepare measurements in a separate WORK directory.
The inputs are the original data sheets and [classified BA31 2735
returns](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2735.laz).
Python needs laspy with a LAZ reader, NumPy, SciPy and Shapely 2.
The viewer does not run these scripts or load the original images or cloud.

```sh
node "$BASE/scripts/auckland/outline-rows.mjs" > "$WORK/pages.jsonl"
python3 scripts/auckland/terrace-bands.py "$WORK/BA31_2735.laz" "$WORK/pages.jsonl" "$WORK/fitted.json" --validation "$WORK/probes.json"
node scripts/auckland/register-bands.mjs "$BASE" "$WORK/fitted.json" "$WORK/links" "$WORK/architecture-band-data.js"
cmp "$WORK/architecture-band-data.js" src/auckland/architecture-band-data.js
node test/architecture-bands.mjs "$WORK/probes.json" "$BASE"
node test/street-cladding.mjs
node test/survey-evidence.mjs --all
```

The fit uses 5,016 classified roof returns. A repeating spatial mask
reserves 1,253 other returns before the robust surface fit. The emitted
triangles at walking distance have a median absolute vertical difference
of 2.0 cm and a 90th percentile of 5.0 cm. The packed panorama gives
2.1 cm and 5.2 cm. The old mesh intersects 1,107 test rays. On those same
rays the median difference changes from 45.6 cm to 2.0 cm. These are
within-flight comparisons on selected portions of roof. They cannot
measure current conditions, plan accuracy or performance elsewhere.

## Attribution

Auckland 2024 LiDAR, Regional Software Holdings Limited, delivered by
Woolpert through LINZ and OpenTopography. Auckland Council and LINZ
orthophotography. Both are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright) supply
the associated source features. Adapted photographic observations and
compiled façade measurements are credited to KartaView contributor 40982
and Grab, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The original pictures are not included.

## Crossing gables

[Te Rito Road](https://bigfarts.github.io/auckland/?here=-8717.337,-6736.486,-1.177,.137)
has five addresses under three front gables, a connecting ridge and two
sloping end roofs. [The measured wall positions](terrace-frontages.json)
separate the wall planes from roof edges, projecting hoods and the two
projecting end bays. Every outline still has its own source ID. The middle party
lines are estimates constrained by entrances and address points. These
are visual models, with no assertion of legal property boundaries.

[KartaView sequence 3315465](https://kartaview.org/details/3315465/12),
frames 8 and 10–14 from 25 November 2020, gives ten elevations and
fourteen recorded openings. The three central thresholds are visible in
part. Both end doors, all sill heights behind courtyard walls, the lower
light in the right link, the unseen rear and left end are estimated.
The atlas omits inferred openings. Colour references use the same
source and licence as the other photographic data above. The
[approaches](terrace-courts.md) follow the same entrance records.

Use the [classified tile](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2832.laz)
and the same BASE as above. Install the Python dependencies listed for
the original terraces. These scripts are offline authoring tools.

```sh
python3 scripts/auckland/cross-roofs.py "$WORK/BA31_2832.laz" "$WORK/cross"
node scripts/auckland/register-bands.mjs "$BASE" "$WORK/cross/cross-planes.json" "$WORK/cross" "$WORK/cross.js" --cross
cmp "$WORK/cross.js" src/auckland/architecture-cross-data.js
node test/architecture-cross.mjs "$WORK/cross/cross-checks.json" "$BASE"
node test/terrace-courts.mjs --te
```

The fit used 4,692 first returns classified as building. Another 1,124
returns were set aside in spatial patches before regression. The building
locations, roof extents and arrangement had already been inspected. This
checks surface reconstruction against the same flight, without establishing
accuracy on different streets or at a later date. The published walking
and packed meshes intersect all 1,124 test rays. Median absolute differences
are 2.2 cm and 2.4 cm, respectively. The 90th percentiles are 6.0 cm and
6.2 cm. At the 1,083 locations covered by both walking meshes, mean absolute
height error changed from 20.8 cm to 3.6 cm.

To form a roof, intersect the lower of the two long slopes with each
paired transverse slope at its own valley. Split the metal panels and
their flashings at that intersection. The same breakpoints appear on
both sides of a party wall so the skyline's coordinate rounding leaves
the joint closed. A separate guard checks the original plan, ground level,
class and any earlier roof correction before installing the connected row.

# Private lane approaches

The building worker can face a service lane while the street worker
looks for a public road. At some houses this left grass between the
garage sill or front steps and the nearest paved surface. A private
driveway can also run parallel to the nominal lane, closer to the house.
The correction adds the missing section to the existing paving mask.
It changes no thresholds, door positions, mapped lanes or public kerbs.

The survey retained 325 links at 323 buildings across 164 sheets.
They serve 131 garage bays and 213 pedestrian thresholds, including
19 shared approaches. Of the 325 links, 25 serve bays beside mapped
private ways at houses whose nominal frontage is a public street.
The mask keeps wheel marks on the shutter axis even when a wide apron
also serves the pedestrian entrance. The same rectangles reserve space
in the planting and boundary workers.

At Mountain Road in Mount Wellington, the measured apron runs from
the front wall to the mapped private drive. The street behind that
drive is a separate service lane. The 2024–25 Auckland Council
[urban aerial photograph](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
on sheet `BA32_1000_4318` shows concrete continuing into the shadow of
the house. A 42 m wide crop at the native resolution served as a visual
check. The common regional algorithm estimated a 13.36 m wide, 5.21 m
deep apron there. The crop is not shipped.

## Evidence and limitations

* [Opening scan](scan-lane-aprons.mjs) finds existing openings facing
  mapped service lanes or driveways. Terraces with individual unit plans,
  surveyed garage rows, existing access courts, secondary wings and
  established drive plans are left alone.
* [Surface fit](service_courts.py) projects the wall normal to a nearly
  parallel private way. It measures continuous width using the 1 m
  ground and surface grids and the viewer's 60 cm urban aerial pages.
  It excludes missing samples, high vegetation, bright roofs, steep
  grade changes and ambiguous shoulders. Dark approaches need both
  consistent paving and a brighter strip at the lane. The light, middle
  and dark finishes are visual estimates.
* [Placement check](register-lane-aprons.mjs) samples the whole strip
  against active neighbouring footprints, existing walks, public roads
  and worker terrain. The [runtime](../../src/auckland/architecture-lane-aprons.js)
  checks the building, wall, nominal road, receiving lane, door width
  and mapped tree stems. It joins the existing drive without adding a
  kerb cut. The [test](../../test/service-courts.mjs) checks both atlas
  distances, 23,400 mask and collision samples, all 213 stair landings,
  visible trees, fences, wheel positions and stale record rejection.
* Survey dates differ. Aerial paving and low returns cannot confirm
  the actual type of door behind a roof edge. The inferred garage and
  porch positions remain estimates. A shadow, parked vehicle, narrow
  slot, bent lane or an unmeasured connection can leave a real route
  unresolved. The worker keeps prior geometry in those cases.

The [review table](lane-apron-references.json) gives sheet, building
ID, connection bit mask (1 vehicle, 2 pedestrian), mapped way ID and
five fractions in thousandths. The fractions measure low surface,
consistent paving tone, vegetation, light paving and light paving in
the last two strips. In the [converted database](../../src/auckland/architecture-lane-apron-data.js),
each building has a plan signature, original way ID and signature, a
wall midpoint key and one or two runs. A run describes its connection
bits, destination way ID and signature, lateral centre, half width and
reach in centimetres, then finish code.

Contains © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The converted database and review table are available under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the
[viewer credits](../../public/credits.txt) for Auckland Council imagery,
LINZ building outlines, regional ground and surface surveys and reuse
terms.

## Reproduction

Serve the viewer directly. The optional offline survey uses the
[shared survey manifest](street-surveys.md), Node.js and the Python
dependencies listed for [footprint review](renewed-sites.md#replay).
Use an empty `WORK` directory. The placement survey used the viewer
at `c1a6ad25` with this patch applied. Run from the project root.

```sh
mkdir -p "$WORK"
node scripts/auckland/scan-lane-aprons.mjs "$WORK"
python3 scripts/auckland/service_courts.py "$WORK" "$SURVEY"
node scripts/auckland/register-lane-aprons.mjs "$WORK" scripts/auckland/lane-apron-references.json
cmp "$WORK/architecture-lane-apron-data.js" src/auckland/architecture-lane-apron-data.js
cmp "$WORK/lane-apron-references.json" scripts/auckland/lane-apron-references.json
node test/service-courts.mjs
node test/garage-approaches.mjs
node test/driveway-bays.mjs
node test/driveway-joints.mjs
```

Omitting the review table from the registration command identifies
candidates across the covered region. Recheck all aerial crops, visible
trees, access, boundaries and both mask distances before replacing the
reviewed set.

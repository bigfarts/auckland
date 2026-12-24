# Detached outbuilding doors

A long wall facing the nearest road often receives a wide shutter in
the absence of an entrance survey. At the side of a narrow garage this
can leave too little room behind the shutter for a car. In a backyard
the same rule can give a small garden shed an unnecessary concrete strip.

The viewer corrects 251 openings on 171 sheets. It moves 78 single
garage openings to the paved end of the same structure and paints a
short apron within the measured hardstanding. Six of these have a
[longer approach](#continuing-to-a-road-or-lane). The former side walls had
only 2.81–3.86 m depth. At 173 smaller structures it fits a pedestrian
door instead. A separate building obstructs the inferred vehicle approach
at 104. The other 69 open onto grass. The access planner also retires 21
generated drives. The mapped streets and private lanes, building outlines, roof heights
and adjacent house doorways keep their original geometry.

## Selection and independent checks

1. [Scan the existing layouts](shed-rows.mjs). Limit the search to
   rectangular, single-storey outbuildings close to a dwelling and well
   within the loaded page. Preserve addressed premises, dedicated service
   roles, calibrated doors, shared access and the [outline audit](outline-audit.md)
   exclusions. Consider both short ends where a stable sill and clear
   approach fit. The scan yielded 12,378 candidate openings.
2. [Measure the roofs and all candidate approaches](shed_surveys.py)
   against the Auckland 2024 terrain and surface grids and Auckland
   Council 2024–25 imagery at 60 cm. Cross-check overlapping uses in the
   mapped building extract. Sufficient samples were available for
   12,255 candidates. A fifth of both grids is withheld before fitting.
3. [Choose the opening](register-shed-doors.mjs). Require a compact,
   low roof with a consistent colour and height signal. Reject a changed
   or existing mapped drive at the old opening. A pedestrian door requires
   modest dimensions and grass at the former threshold or both elevated
   returns and an obstructing building across all three potential
   approach axes. The garage case requires a single stronger paved end,
   usable width and depth, a low apron with hard surface at the inner and
   outer samples, and no conflicting mapped use. Four of these 78 aprons
   also have a nearby mapped vehicle lane. An apron alone cannot request a public kerb cut.
4. [Test the active site](../../test/yard-clearance.mjs). Require the
   new apron to clear parcel lines, buildings, fence runs, other walks
   and fixed vegetation. Sample the painted surface at the sill, centre
   and both shoulders. Check entrance visibility using twelve rays on
   each completed mesh at near and block detail. Recheck the sill lip
   and grade. Reject rather than trim an opening when the whole fit
   fails. The runtime validates the earlier ring, opening, dimensions,
   nearby road, relevant lane and obstruction again.

In the withheld cells, 488 of 514 roof observations were over 1.76 m
above ground. Paving response rose from 87 of 535 samples on the former
garage approaches to 435 of 453 samples on the revised ones. Near-ground
returns rose from 84 of 190 to 160 of 163. At the grass cases only 3
of 443 cells resembled paving. At the obstructed cases only 24 of 235
returns were near ground. These checks come from the same acquisitions.
The surveys do not establish the exact door type, access rights, internal
use or changes since capture. Small garages and equipment sheds can also
have roller doors. The 3.86 m apron length is a visual estimate within the
tested strip.

## Reproduction

Use Node.js and a Python environment with NumPy, OpenCV, Rasterio,
Pillow, Shapely 2, pyproj and pyosmium. Use a fresh temporary `WORK`
directory. Set `OUTLINES` to the [audit](outline-audit.md) directory
containing `bad.json` and `empty.json`, `SURVEY` to the
[street survey cache](street-surveys.md) and `PBF` to the
[Geofabrik NZ extract](renewed-sites.md) used for the footprint review.
The building extract from that review is reusable as `ways.gz`.

```sh
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
node scripts/auckland/shed-rows.mjs "$OUTLINES" > "$WORK/fronts.jsonl"
python3 scripts/auckland/shed_surveys.py "$WORK/fronts.jsonl" "$WORK/ways.gz" "$SURVEY" "$WORK/observed.jsonl"
node scripts/auckland/register-shed-doors.mjs "$WORK/observed.jsonl" "$WORK/doors.js" "$WORK/index.json"
cmp "$WORK/doors.js" src/auckland/architecture-yard-doors.js
cmp "$WORK/index.json" test/yard-pages.json
node test/yard-doors.mjs
```

[Source credits](../../public/credits.txt) cover the mapped outlines,
streets and Auckland surveys. The derived database is available under
ODbL 1.0. No additional source imagery is distributed.

## Continuing to a road or lane

Review the 78 turned garage doors in the frame of each new opening.
Of these, 25 lack a usable nearby road or lane within 40 m. Other
possible connections run into neighbouring parcels, fences or plants,
or have no clearly paved approach. A pale patch in front of a shutter
alone does not determine where a vehicle crosses the footpath.

The [survey table](../../src/auckland/architecture-turnout-data.js)
records six reviewed continuations. Measure U along the wall in the
direction (nz, −nx) and V outward along (nx, nz), both from the centre
of the aperture. Each record holds the opening checksum, mapped way,
way checksum, destination (1 street, 2 private lane), length of the
initial slab and any further sections. A section holds the start U,V,
end U,V, half width and surface (1 concrete, 2 aggregate). Dimensions
are in cm. The working kerb contact follows the actual carriageway
polygon. Internal sections reserve space along their full width for
fences, plants and parking. Only the final street crossing drops a kerb.

| Site | Evidence for the connection |
| --- | --- |
| Vera Road 3709511 | Aerial sheet BA31_1000_3832 shows the concrete turning to the road about 9 m beyond the garage. The planted edge beside it can stay. |
| Solar Road 3664677 | BA31_1000_4628 shows a broader turnout with a light strip on one side of the darker court. |
| Vina Place 2612658 | A narrow diagonal band meets a full-width break along the verge. It runs through the opening below the higher fence returns. |
| Larnoch Road 3736913 | The paved strip turns toward a crossing about 17.5 m from the beginning of the front-boundary chord. The crossing estimate on that chord supports the same position. |
| Harbutt Avenue area 4016276 | An extra 66 cm of paving runs onto the existing private lane. |
| Botany Road and Union Road 4134792 | BA32_1000_4532 shows the broad court and its continuation past the rear wall. The same site in 2010–11 also has a vehicle on that court. A hedge and intact grass berm face Union Road. Access follows the observed strip to Botany Road. |

The optional point check uses [Auckland 2024 Part 1](https://doi.org/10.5069/G9HH6H8T)
on BA32_4532. Median intensities of single ground returns on flight line
2199 were 2,126 in the open court, 1,891 by the rear wall and 2,125 at
the bend. The patch of lawn returned 3,905, the Union Road verge 4,163
and the road 987. Under the trees 69 ground returns supported the
approach. The 33 single returns had a median of 1,940. No points fell
between 35 cm and 2.12 m above local ground in the tested corridor.
Coverage thins under the tree crown, so the final bend, crossing and
surface are estimates. The first 12.67 m of the Union Road frontage
yielded 204 elevated samples within 90 cm of the boundary, with a
median height of 2.93 m. A clipped hedge represents this observed edge.
The [survey record](../../src/auckland/streetscape-laser-runs.js)
requires both the original plan and the unchanged parcel chord.

The plan, widths and surface classes are visual interpretations. They
do not establish legal access or how a car can manoeuvre. The test
walks the rendered surface and checks openings, vegetation, dropped
kerbs and barriers, including the far end of the longest strip.

Run the following from the project root. After the route test, export
the geometry and use Python to remeasure the surveyed portions.
The optional last command requires SciPy and laspy with lazrs. Use the
[public classified tile](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4532.laz).

```sh
node test/turnout.mjs
node scripts/auckland/turnout-rows.mjs > "$WORK/routes.jsonl"
python3 scripts/auckland/turnouts.py "$WORK/routes.jsonl" "$SURVEY"
python3 scripts/auckland/turnouts.py "$WORK/routes.jsonl" --laser "$LAS/CL2_BA32_2024_1000_4532.laz"
```

The script measures the added strips once, excluding the original
apron and a 13 cm edge margin. The two groups give paving and
near-ground returns. Each reports matching and total cells, then the
same counts on the original one-fifth subset. Across all six,
692 of 764 colour samples are consistent with paving and 254 of 278
surface returns lie near ground. The subset gives 140 of 153 and 48 of
53 respectively. Manual review included the same imagery. These are
consistency checks on the chosen alignments.

## Private lanes beyond the street frontage

Some garages face a shared lane at the rear of the lot. The usual lane
test needs a recognised street frontage. The [second scan](garage-link-rows.mjs)
instead starts at the existing door. It keeps the opening and width,
excludes busy and elevated lanes, checks both shoulders
against the same lane and excludes parcel lines, trunks and other walls.
The source snapshot contained 25,538 suitable detached shells near houses.
Of these 18,018 had no known path or direct apron. The scan found 440
nearly transverse private lanes and 153 potential uninterrupted links.

[Survey checks](garage_links.py) retained six. Each requires an elevated
roof behind the opening, clear low returns all the way to the lane,
a bright strip with at least 89% mineral cover and support on both
sides. The other cases include shaded access, vegetation and uncertain
surfaces. The withheld cells have a paving response in 70 of 70 colour
samples and a low return in 25 of 25 height samples. The longest fit
extends 16.63 m in the Prangley Avenue area. The checks use the same
survey dates and cannot verify the opening or the exact pavement edges.
These links cannot request a public crossing or relocate a door.
A record in `garageLinks` carries the opening checksum, lane identifier,
lane checksum and length in centimetres.

```sh
node scripts/auckland/garage-link-rows.mjs "$OUTLINES" > "$WORK/garages.jsonl"
python3 scripts/auckland/garage_links.py "$WORK/garages.jsonl" "$SURVEY" "$WORK/links.js"
sed -n '/^export const garageLinks=/,$p' src/auckland/architecture-turnout-data.js | cmp "$WORK/links.js" -
node test/turnout.mjs
```

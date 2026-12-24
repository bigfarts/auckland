# Detached outbuilding doors

A long wall facing the nearest road often receives a wide shutter in
the absence of an entrance survey. At the side of a narrow garage this
can leave too little room behind the shutter for a car. In a backyard
the same rule can give a small garden shed an unnecessary concrete strip.

The viewer corrects 251 openings on 171 sheets. It moves 78 single
garage openings to the paved end of the same structure and paints a
short apron within the measured hardstanding. The former side walls had
only 2.81–3.86 m depth. At 173 smaller structures it fits a pedestrian
door instead. A separate building obstructs the inferred vehicle approach
at 104. The other 69 open onto grass. The access planner also retires 21
generated drives. No mapped street, private lane, building outline,
roof height or adjacent house doorway changes.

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
   also have a nearby mapped vehicle lane. No inference extends across
   a public kerb.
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

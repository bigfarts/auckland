# Roof surfaces in the walking and distant meshes

This offline check casts vertical rays against the emitted triangles. It
asks two different questions. Does the roof jump when the mesh changes?
How close is the roof to the 2024 Auckland first surface at the same
locations? The latter measures agreement with a survey also used to fit
buildings. Independent validation of a model's absolute accuracy needs
additional observations with their own provenance and dates.

## Running the check

Use Node with the project dependencies and Python 3.11 with NumPy, Shapely
2 and rasterio. Follow [the atlas instructions](outline-audit.md) through
`outline-laser.py`. Set `ATLAS` to the directory of `pages.jsonl`,
`matched.jsonl` and `laser.jsonl`. Use the same `ELEVATION` directory of 1 m
Auckland 2024 NZTM2000 / NZVD2016 DSM and DEM GeoTIFFs. Keep the walking
code, atlas exports and packed scenery at the same revision. The CLI
checks footprint and base stamps, which can stay constant across a
change in roof shape.

```sh
work=screens/mesh-check
mkdir -p "$work"
python3 test/mesh-statistics.py
node test/mesh-heights.mjs
python3 scripts/auckland/mesh-sample.py "$ATLAS" "$ELEVATION" "$work/sites.jsonl"
node --max-old-space-size=768 scripts/auckland/mesh-heights.mjs "$work/sites.jsonl" > "$work/meshes.jsonl"
python3 scripts/auckland/mesh-report.py "$work/sites.jsonl" "$work/meshes.jsonl" "$work/review.csv"
```

The two tests cover sample geometry, weighting, missing heights, ray
intersections and the transforms at 42 stable controls. These controls
play no role in choosing the sample. For a paired code comparison on
unchanged footprints reuse `sites.jsonl`. Redraw after changes to the
atlas. For a fresh draw use `--seed` on the sample command. A new seed
still uses the same underlying survey.

## Method

* Draw plans before building any meshes. Cross archive class group,
  profile, area (below 80, 80 to below 250, at least 250 m²) and atlas
  surface support. Take all plans reaching 25 m in either the recorded
  peak or the atlas median above ground. Split each other class target
  evenly between proportional and square-root allocation, with a minimum
  of four or a census for smaller strata. Rank within each stratum by a
  seeded digest of sheet and ID. Assign each plan weight `population /
  drawn`. Reported percentages and distributions weight plans, so a
  tower and a garden shed each represent one plan in the population.
  The printed standard errors use a stratified ratio approximation with
  finite population correction. They cover the plan draw alone.
* Within each outline, sample up to 160 grid cell centres at least 65 cm
  inside the exterior and away from holes, plus up to 32 centres in the
  rim. Sample uniformly without replacement. Preserve missing data. The
  `probes` array uses sheet-local integer cell indices, DSM and DEM in
  absolute millimetres. `levels` reports three triangle heights in the
  same units, with null for a miss. All comparisons use the exact same
  locations. This includes cells at sheet boundaries.
* For each owner build `homes` at walking detail 0 and 2, quality 2.
  Intersect all triangles of the batch with the vertical ray, retaining
  the highest hit. For the distant test combine the packed sheet,
  loaded roof fixtures and persistent regional skyline. `wide` counts
  interior rays where the skyline wins. A face can be a parapet, a
  projecting canopy, a fitting or another building. A narrow wall with
  no projected area cannot provide a hit. This measures the geometry,
  without GPU culling, shading, blending or depth effects.
* Exclude ambiguous walking owners and plans with fewer than 12 interior
  probes or under 90% free of competing footprints. Compare the retained
  interior. `paired` requires near and far hits on at least 90% of the
  original interior sample, `rated` requires near hits with valid survey
  pairs on at least 90%. `supported` further requires the atlas's
  `edges` or `volume` evidence, including at least 80% elevated cells.
  Report the other support categories separately. Unsurveyed plans and
  low or mixed readings matter for occupancy and cannot be silently
  assigned the same errors as the supported subset.

## Baseline before corrections from this review

Using revision `6bcc79da` for the city inventory and geometry, the
default seed 365123 drew 7,532 of 728,534 plans in 274 strata across
1,271 sheets. The 1,030,993 positions include rim probes. The tall
stratum covers all 493 qualifying plans. There were 6,973 eligible,
6,770 paired and 6,520 rated plans. Of these, 5,720 had supported
vertical comparisons, representing an estimated 83.30% of all plans.

The table reports metres, weighted by plan. MAE is each plan's mean
absolute vertical difference at matched cells. Bias is the weighted
median of per-plan signed medians, walking minus DSM. House and terrace
are classifications in the renderer. Terrace requires attached geometry,
multiple frontage units or a measured row. A terrace style alone is a
separate category. Tower selection can overlap these uses.

| Supported group | Drawn | Mean MAE | Median MAE | 90th percentile MAE | Bias |
| --- | ---: | ---: | ---: | ---: | ---: |
| All | 5,720 | 0.380 | 0.208 | 0.698 | −0.088 |
| House | 2,928 | 0.351 | 0.208 | 0.595 | −0.094 |
| Terrace | 64 | 0.321 | 0.309 | 0.489 | −0.071 |
| Apartments | 544 | 1.084 | 0.723 | 2.180 | −0.033 |
| Nonresidential | 1,443 | 0.584 | 0.282 | 1.466 | −0.073 |
| Outbuilding | 427 | 0.487 | 0.174 | 1.478 | +0.048 |
| Shelter | 139 | 0.826 | 0.446 | 1.528 | −0.035 |
| Recorded peak ≥ 25 m | 254 | 3.705 | 2.645 | 6.551 | +1.307 |

Among supported plans 58.7% fell below 25 cm MAE. Another 24.9% fell
between 25 and 50 cm, 9.5% between 50 cm and 1 m, 4.8% between 1 and 2 m,
1.7% between 2 and 5 m and 0.3% reached 5 m. Rounding affects totals.
An estimated 16.36% reached 50 cm (sampling SE 0.68 percentage points)
and 6.85% reached 1 m (SE 0.42 points). Among houses, 90th percentile
MAE rose from 0.536 m on fitted profiles to 1.896 m on modelled ones.
The recorded tall group had 104 signed medians above +2 m and five below
−2 m. A further 126 supported plans qualified by survey alone. Vegetation,
construction dates, overhangs, multi-height footprints and registration
to a taller neighbour can all produce large discrepancies.

Paired plans had median mean absolute near-to-distant change 1.2 cm,
90th percentile 4.7 cm and 99th percentile 12.6 cm. There were 134
paired plans at or above 30 cm (weighted 0.26%, SE 0.07 points).
Among the 5,594 supported plans also meeting the paired survey threshold,
mean MAE was 0.379 m near and 0.379 m far. Agreement between meshes can
preserve a shared error.

## Reading the queue

1. Start with `review=missing faces`. More than 10% of uncontested
   interior rays missed at one or more detail levels on 202 eligible
   plans. Of those, 189 were in the cover stratum. Check separate
   station, campus, infrastructure and landmark geometry and intentional
   shelter omission before treating such a result as a hole. The probe
   runs the building batch alone. `low_face` counts suspicious near hits
   below 1 m above ground where the DSM is at least 1.6 m above ground.
2. Sort `paired` by `jump` to inspect changes between near and distant
   shapes. `middle` compares the two walking levels. `jump90` and
   `jumpmax` help detect local spikes on otherwise stable large plans.
3. Sort `supported` by `mae` or `bias` within use and profile. Small
   `centred` error after median removal suggests checking the base or
   datum first. `relief` and `shape` compare the 10–90% ranges of survey
   and walking roofs. `step` measures median absolute disagreement between
   adjacent one-metre height differences where at least eight pairs
   exist. `rim` is a separate edge diagnostic including possible overlap.
   No metric here individually establishes a true façade, roof pitch,
   absolute height, use or storey count.
4. Verify footprint, alternate owners, dates, street views and original
   survey returns before changing a building. `outline` describes only
   the horizontal match to a published polygon. `origin` is an ID-range
   proxy for LINZ, OSM or inferred geometry. `street` names a nearby
   road. `x,z` locate the bounds centre in world metres (NZTM easting
   1756000 + x, northing 5919600 − z). `base`, `wall` and `peak` retain
   archive decimetres. Elevation differences in the CSV use metres.
   Review labels are mutually exclusive suggestions in priority order.
   No changes are applied by these tools.

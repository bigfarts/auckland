# Joining house steps to measured hardstanding

At 107 more houses on 86 sheets the modelled stairs ended in grass, even though the aerial shows open hard ground reaching a mapped residential lane or driveway. The survey adds 26 short links from the last tread and 81 wider areas reaching the wall. Of the wider areas 18 taper toward the lane. From the last tread to the midpoint of the join, 75 routes angle more than 11° away from the outward wall normal. This set is separate from the [earlier interior surfaces](inner-steps.md).

These are minimum supported footprints. The estimated open area of 1,100 m² counts sampled 60 cm cells clear of the modelled step envelope. A private court often extends farther. The observations support a continuous paved area, with uncertainty about the exact limits, construction joints, material and entrance position. Compact gravel and weathered concrete can be hard to distinguish. The flow of traffic, inferred doors, roadside kerbs and rights of access remain unchanged.

## Inputs and reuse

* [2024–25 Auckland urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ, sampled at 60 cm. [Auckland 2024 ground and surface models](street-surveys.md) © Regional Software Holdings Limited via LINZ, 1 m. NZ Building Outlines and parcel guides © Toitū Te Whenua LINZ. These sources are CC BY 4.0.
* Lanes, paths and land use © OpenStreetMap contributors under ODbL 1.0. The [derived records](../../src/auckland/streetscape-step-link-data.js) are shared under ODbL 1.0. See the [project credits](../../public/credits.txt).

At the project root, use the [survey cache](street-surveys.md) with Python, NumPy, OpenCV, Rasterio and Node. Use a separate scratch directory for CACHE. Omit `--check` to write the table after review.

```sh
python3 scripts/auckland/step_links.py "$SURVEY" "$CACHE" --check
node test/inner-steps.mjs --links
node test/inner-steps.mjs
node test/house-courts.mjs
node test/service-courts.mjs
node test/entrance-walks.mjs
```

The extraction produces `links.jsonl` containing step frames and local way geometry. `--reuse` reuses this file only for unchanged source data. The measurement writes `choices.jsonl` and records accepted and rejected alternatives in `accepted.jsonl` and `rejected.jsonl`. Each record includes the outline, way and their signatures, rounded corners, source cell counts and available walking checks. Wider and narrower candidates at the same property are alternatives. Site changes in the survey, active porch planner or walking logic can alter the result.

## Selection and checks

1. [Extract](scan-inner-steps.mjs) ordinary interior house steps using the earlier exclusions for measured entrances and revised plans. Skip both museum sheets and all previous courts. Search the nearest suitable way in front of each step, retaining its entire polyline. This produced 14,152 candidates on 556 of 1,236 covered sheets.
2. [Fit](step_links.py) a straight strip to the actual end or a bend of the mapped way. Intersect both shoulders with the union of all segment footprints, including their round caps. Try the direct bearing and a fan of angles within 36° of the outward normal. A wider or flared area is eligible only when its own corners and full span pass the same tests as the short join.
3. Check the existing roof, the low opening and both sides of the visible strip. Reserve one in five colour pixels by coordinate. Require at least 89.7% neutral and 55% daylight support among the remaining cells, with no green. Require 92% or more returns within −26 to +42 cm of ground, with exceptions only against the wall. Bound the change in ground height between every sampled pair to 13.4% of its spacing plus 3.9 cm. Independently sample both sides of the viewer’s 22 cm clearance at 5 cm intervals along the rounded route to avoid missing raised objects in a cell whose centre is just outside the footprint.
4. [Register](register-inner-steps.mjs) at most one surface per site. Of 247 sites reaching this stage, 117 were ruled out by parcel lines. Reject conflicting approaches, buildings, garage edges, road margins, poles, garden groups and vegetation. Both shoulders and the full far edge must meet the same way. The retained joins reach 50 mapped service lanes and 57 mapped drives. [Walk](inner-step-walk.mjs) in both directions with the live terrain, steps, parking and stream obstacles. The retained routes passed 11,866 samples with a maximum rise of 19.33 cm.
5. Green in any withheld pixel or fewer than 75% neutral rejects the whole fit without retrying. This removed one site. In the final set 644 of 660 withheld samples were neutral, none green. 1,141 of 1,150 elevation cells met the low-ground test. Adjacent pixels are correlated and heights participate in the fit.
6. [Decode](../../src/auckland/streetscape-house-courts.js) each 28-byte record once on sheet load, requiring a unique outline and matching way with the same shape, base, type and flags. Both atlases use the same four corners, with inferred border plants excluded on the accepted pavement. No new mesh, texture, collision object or pathfinding is required.

## Visual controls

Local 15 cm windows from the [same collection](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) were used to check the interpretation. The window for 3778640 in AZ31_1000_4539 shows the angled join within a wider hardstanding. At 4220590 in BB32_1000_1939, a vehicle and nearby planting made the edge uncertain. That site is explicitly excluded. At 4060692 in BB32_1000_0414 the fit crossed a lot line and was discarded. At 3809446 the 1 m surface model flagged a raised return along the diagonal despite clear cell centres inside the polygon. It is a negative control for the extra width check.

# Paved ground at interior house steps

At 803 houses on 355 sheets, a porch or stair ended directly in rendered grass despite a continuous patch of low, predominantly mineral ground in the Auckland surveys. 64 of the recovered surfaces meet an existing mapped driveway or service lane and 2 meet a pedestrian way. The other 737 end within the lot at visible surface changes. The estimated open area is 22,173 m², counting 60 cm cells beyond the normal stair envelope. Some cells may have existing ground detail.

These records represent surface evidence only. No new access rights, kerb cuts, entrances, fences, parking permissions, parking spaces, vehicles, or traffic paths are implied. The front door and steps may themselves be inferred. Darker aggregate or lighter concrete and the joint pattern remain estimates. Pale gravel, decking, shadows, parked vehicles and short narrow planting beds can be hard to distinguish in the imagery.

## Inputs

* [Auckland 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ, sampled at 60 cm. [Auckland 2024 elevation and surface models](street-surveys.md) © Regional Software Holdings Limited via LINZ at 1 m. NZ Building Outlines and parcel guides © Toitū Te Whenua LINZ. These sources are CC BY 4.0.
* Roads, footpaths and land use © OpenStreetMap contributors under ODbL 1.0. The [derived table](../../src/auckland/streetscape-inner-court-data.js) is shared under ODbL 1.0. See the [project credits](../../public/credits.txt). No aerial windows are redistributed.

## Reproduction

Run at the checkout root with the [shared survey](street-surveys.md) DEM and DSM caches plus Python, NumPy, OpenCV, Rasterio and Node. The offline script reads both the step and garden planners used by the viewer. Changes to those planners or to surveyed plans can change the selected set.

```sh
python3 scripts/auckland/inner_steps.py "$SURVEY" "$CACHE" --check
node test/inner-steps.mjs --walk
node test/house-courts.mjs
node test/service-courts.mjs
node test/entrance-walks.mjs
```

Use a scratch directory for `CACHE`. The survey creates `steps.jsonl` and `choices.jsonl` plus reports `accepted.jsonl` and `rejected.jsonl` linking each proposal to its sheet, plan, any target way, decimetre corners, colour and elevation counts, and rejection reason or pedestrian checks. Use `--reuse` only for unchanged source data and extraction. Omit `--check` to replace the table after review. The browser needs none of the offline caches.

## Selection and registration

1. [Find existing steps](scan-inner-steps.mjs) in 1,236 covered sheets. Reserve the two MOTAT sheets, building centres within 53 m of a sheet boundary, registered frontages and approaches, revised small houses, multi-unit and non-residential plans. Require an ordinary positive-ID dwelling with no modelled driveway, walk or private link. This yielded 103,055 interior candidates and 9,657 near a potentially usable mapped way.
2. [Measure](inner_steps.py) in the actual stair frame. Require a low neutral strip ahead of the step and elevated returns under at least 74% of the roof samples. Withhold one colour sample in five by sheet coordinates. Fit contiguous strips outward on a 39 cm by 33 cm search grid. For a mapped route, intersect the shoulders with its edge. Otherwise require a change of surface or height across at least 52% of the sampled far margin. Consider successively narrower shoulders at obstructions, always retaining the centre of the same opening.
3. Recheck the rounded corners against the original cells. Limit grade to 11.9%, fitted vertical residual to 16.3 cm and require at least 87.7% of sampled heights between −26 and +42 cm. Reject raised returns in the central 2.24 m strip near the step beyond the eave margin. At least 87.6% of the selected colour pixels must be neutral, at least 52% have daylight support and neither side may fall below 74% neutral. Exclude all green samples and dark high-contrast patches. Multiple supported widths at the same opening yielded 1,529 candidate houses.
4. [Register](register-inner-steps.mjs) at most one surface per house. Reject parcel and boundary conflicts, clipped garage openings, overlapping approaches, parking, neighbouring buildings, public road margins, steep cuts and bridges. Reserve measured garden and hedge groups, trees and trunk observations. Both shoulders and the whole span of a join must intersect the exact mapped way. [Trace the walking line](inner-step-walk.mjs) in both directions with the viewer’s stream obstacles, steps, parking and terrain. The retained courses passed 102,702 samples, with maximum elevation change 19.6 cm.
5. Before the final veto, 12,529 of 13,028 withheld pixels were neutral and 11 were green. Any green or fewer than 75% neutral samples vetoed that whole site without retrying a different width. This removed 19 more sites. In the final set, 22,129 of 22,939 original 1 m cells passed the low-ground criterion. Neighbouring pixels are correlated and the elevation check is part of fitting.
6. The [viewer](../../src/auckland/streetscape-house-courts.js) decodes each 28-byte record once per loaded sheet and checks the unique building ID and surveyed plan, base and class. A non-zero way ID also requires the exact type, width, flags and polyline. The same four corners feed both ground atlases and the existing exclusion for inferred border planting. No new terrain mesh, texture, collision object or travel logic is added.

## Higher resolution checks

These local 7.5 and 15 cm windows come from the [same aerial collection](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json). The check covers the interpreted material and approximate extent. It cannot confirm exact doorway coordinates.

| Outline | Window | Decision |
| --- | --- | --- |
| 4126306 | BA32_1000_4131 | 7.5 cm, lane join retained |
| 3782103, 3782107 | BA32_1000_2203 | Exclude first for a raised planter, retain second |
| 3815459 | BA31_1000_2350 | Exclude split finish and dark margin |
| 4194492 | BB32_1000_1430 | Exclude a narrow planted strip beside the wall |
| 3776443, 3705666 | BA31_1000_1746, BA31_1000_3230 | Retain |
| 4103322, 4057100 | BA32_1000_4245, BB32_1000_0334 | Retain |
| 4062291, 4174610 | BB32_1000_0623, BB32_1000_1326 | Retain, second partly covered |
| 4101277 | BB32_1000_0416 | Partial coverage, excluded by central elevation check |

The planter and split surfaces informed the central height and dark contrast checks. The three native exclusions also remain explicitly reserved during registration. The test keeps two unverified garden steps at 3930109 and 3737106 and a failed walking course at 4071568 out of the published set.

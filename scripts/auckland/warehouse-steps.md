# Office and warehouse roof levels

The [registered plans](../../src/auckland/architecture-warehouse-data.js) restore
27 broad upper roofs on 26 commercial and industrial buildings across 20 sheets.
They keep the same ground outline, foundation, land use and walkable space.
The footprint area is 17,277 m². A low shelf beside a taller shed can be
mistaken for one steep slope, or disappear beneath a flat extrusion.

| Sheet | Example | Original profile | Fitted levels above base |
|---|---:|---|---|
| 6_12 | 4058986 | 11.4 m throughout | 3.0 and 11.5 m |
| 3_8 | 4162183 | 10.1 m throughout | 3.3 and 10.3 m |
| 15_18 | 4179596 | one 2.8–6.9 m hip | 3.2 m and two separate 6.4 m roofs |

## Evidence

The [ordinary plan export](row-pitch-rows.mjs) excludes prior measured roofs,
plant, landmarks, reviewed façades, altered outlines, courtyards, weak
surface support and flagged outline mismatches. The fit only considers
positive commercial and industrial IDs. Heights use the Auckland 2024
LiDAR DSM and DEM at 1 m in NZTM2000 and the archived base in NZVD2016.
The Auckland Council aerial imagery in the viewer, resampled to 60 cm,
screens for vegetation. See [credits](../../public/credits.txt) for the
LINZ, Woolpert, Auckland Council and OpenStreetMap sources.

[The detector](warehouse-steps.py) requires 105 cell centres at least 84 cm
inside an outline between 172 and 7,500 m². Of 1,926 roofs passing those
and ground support checks, 112 contain two clean levels 1.7–9.5 m apart.
Only 72 also support simple outlines aligned with the dominant walls. A
recursive partition selects up to three upper volumes. Each is clipped to
the ground outline inset by 36 cm for coping, rounded to decimetres and
checked for narrow strips, overlap and unsupported returns. That margin
and the wall finishes are estimates. The number of occupied floors, wall
openings and present-day use are unknown.

Cells are partitioned by `(east + 3 * south) % 5` on integer 1 m indices.
Groups 0–2 fit the surfaces. Group 3 provides additional checks. Precision
and recall on **both** levels must reach 92.8% on the fit and 86% on the
check. Mean absolute height error must fall by at least 40% and 36 cm
in each. Of the 38 remaining plans, 26 pass the final abrupt-step and
vegetation checks. These include pairs 1 m and 2 m apart with a sharp
rise between the lower and upper plateau. The [packer](warehouse-steps.mjs)
reserves surveyed entrances and requires a unique, unclaimed match for all
six packed position streams. The original walking record and packed
skyline each have their own revision guard.

[Mesh tests](../../test/warehouse-steps.mjs) exercise three walking levels,
fresh skyline geometry and the historical packed skyline. At 3,010 group 4
cell centres withheld from all fitting and screening, the original and
revised skyline triangles give pooled mean absolute elevation errors of
1.260 m and 0.250 m. Every accepted plan improves. A separate check of
6,564 single-return class 6 points on building 3923144 near Raymond Street
in Point Chevalier gives 1.023 m and 0.191 m respectively. The dense
returns and gridded heights come from the same survey. These checks
measure consistency at the selected roofs and cannot establish citywide
accuracy or centimetre precision.

## Reproduce

Use Node, Python with NumPy, Shapely 2, Pillow and Rasterio, the archived
[outline audit](outline-audit.md) output in `OUTLINES` and matched
[street survey](street-surveys.md) DSM and DEM sheets in `SURVEY`.
For a fresh audit, preload the same baseline module when exporting
`outline-rows.mjs`. Later changes to the atlas can alter eligibility.
Keep downloaded elevation, sampled cell and photo data outside the site.

```sh
work=screens/warehouse-check
mkdir -p "$work"
node --import ./scripts/auckland/warehouse-baseline.mjs scripts/auckland/row-pitch-rows.mjs "$OUTLINES" > "$work/plans.jsonl"
python3 -B scripts/auckland/warehouse-steps.py "$work/plans.jsonl" "$SURVEY" "$work/steps.json" "$work/held.json"
node scripts/auckland/warehouse-steps.mjs "$work/steps.json" "$work/warehouse.js"
cmp "$work/warehouse.js" src/auckland/architecture-warehouse-data.js
python3 -B test/warehouse-steps.py
node test/warehouse-steps.mjs "$work/held.json"
```

An optional dense check uses laspy and lazrs. Supply the local file for
`CL2_BA31_2024_1000_3742.laz` listed in the credits.

```sh
python3 -B test/warehouse-cloud.py "$work/plans.jsonl" "$work/steps.json" "$CLOUD"
```

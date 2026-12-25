# Roof faces with independent bearings

A hip, a second gable and a flat return can all face different directions on the same outline. This pass measures each face in the Auckland 2024 point cloud. It changes 330 plans on 90 sheets, spanning 1,632 planes. The archive keeps its surveyed wall corners. Both walking and skyline construction clip the new planes to those corners.

## Evidence

The [tile list](roof-facets.json) refers to Auckland 2024 [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) via OpenTopography. See the [street surveys](street-surveys.md) for attribution. Six additional profiles were checked against the [urban orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/). Plans use NZTM in metres with the same 1,200 m local origins as the archive. Roof heights are relative to each plan's original grade.

* Use only single-return building points, classification 6, at least 58 cm inside the plan. Partition by floor of local east plus three times floor of local south, modulo five. Groups 0–2 fit, group 3 screens proposals and actual meshes. Group 4 is reserved for the table below. The original archive and candidate search used the same acquisition, so this measures fit within a survey. It cannot verify subsequent construction, cladding or the interior.
* [The inventory](roof-wing-rows.mjs) and the 99 available tiles overlap on 22,617 eligible outlines. Of these, 10,843 matched the current source and had sufficient samples. The first scan with an earlier inventory had one additional eligible case. Its removal left the accepted results unchanged. 5,042 met the residual and support thresholds. 861 passed the mathematical fit checks. This is a selected sample. The figures do not measure all Auckland buildings.
* [The fit](roof_facet_fit.py) estimates gradients from a local surface through nearby returns, votes for distinct bearings and intercepts, then refines the planes against progressively closer inliers. Reject narrow, sparse and near-duplicate faces. Each wing takes the minimum elevation of its participating faces. The roof takes the highest supported wing at a point. Require local support for every face of a proposed wing. Limit unsupported heights around the perimeter and penalise unnecessary planes. The model is continuous across valleys. A vertical break between unequal parallel slopes needs separate treatment.
* [The packer](roof-facets-pack.mjs) matches the signed outline, grade and archived positions. An earlier registration retains its range. The automatic proposals must keep the existing facade selection, entrances and steps. Check lintels, ground clearance, raised equipment, three walking detail levels and the far mesh. The 324 automatic registrations kept the original building class. 94 of the combined profiles have one wing, 157 have two, 59 have three, 19 have four and one has five.
* Six large height errors were also reviewed at IDs 4157245, 4203507, 4086581, 1173918, 3831585 and 4060833. Nearby overhead infrastructure can raise the height envelope far beyond the roof. The original render sometimes limited those extreme rises. The measurements below compare **rendered surfaces**. The site classification for 4157245, 4203507, 3831585 and 4060833 is a residential interpretation from roof layout and surrounding land use. Doors and windows remain estimates. The six sites are checked separately in the manifest because they include multiple source types and elevations well beyond the automatic limits. Their original polygons and grade are required on replay.

## Reserved returns

[The comparison](roof-facets-report.mjs) casts vertical rays into the active mesh. It includes the actual roof fittings and flashing. Each column below uses the same 134,422 returns. Distances are centimetres.

| View | Mean absolute error before | After | Median before | After | 90th percentile before | After |
|---|---:|---:|---:|---:|---:|---:|
| Walking | 41.61 | 10.88 | 17.24 | 2.66 | 69.47 | 13.57 |
| Medium | 41.58 | 10.77 | 17.25 | 2.64 | 69.32 | 13.23 |
| Coarse | 41.51 | 10.85 | 17.16 | 2.71 | 69.17 | 13.49 |
| Packed skyline | 40.69 | 10.58 | 16.71 | 2.65 | 64.04 | 12.94 |

All 330 average errors improved in each view. At walking distance, 32,866 points improved by more than 25 cm and 1,556 worsened by more than 25 cm. In the skyline the corresponding counts were 30,807 and 1,468. Excluding the six large corrections, walking error fell from 24.33 to 10.77 cm across 124,035 returns. All rays intersected geometry. The inventory and observations predate this comparison. A test of newer construction or of a different flight could give different results.

## Replay

Use the [outline audit](outline-audit.md) files for the source before these profiles. Supply each listed raw LAZ as a local tile, for example `BA32_3615.laz`. The extraction cache is per input dataset. Start with an empty output directory when replacing the point cloud. The fitting step uses Python with NumPy, SciPy, Shapely 2, laspy and lazrs. The viewer does not run the survey analysis.

```sh
mkdir -p "$work"
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --facets | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-facets.py "$LAS" "$OUTLINES/pages.jsonl" "$work/plans.gz" "$work"
node scripts/auckland/roof-facets-pack.mjs "$work/all.jsonl" "$work/guard.gz" "$work/page.js" "$work/report.json"
cmp "$work/page.js" src/auckland/architecture-facet-data.js
node test/roof-facets.mjs --all
node scripts/auckland/roof-facets-report.mjs "$work/test.gz" "$work/results.json"
```

The viewer stores integer components of each gradient and the intercept above the eave in units of 1/10,000. Positive bit sets select the planes in each wing. The dedicated record tag lies outside the range of the earlier quarter-degree bearings. A survey update invalidates the near fit by plan and pitch stamp. A changed position stream or conflicting owner invalidates the distant registration.

# Paved ground in residential front gardens

The fit adds private hardstanding beside existing approaches at 535 homes on 253 Auckland sheets. Of these, 55 have an adjoining garage drive. About 13,221 m² of the fit lie beyond the walk or drive centre strips, estimated from 60 cm cell centres. This area can include ground covered by other viewer layers. The fit does not establish parking rights, road access or current usage.

## Evidence and scope

* [Auckland 2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ, sampled at 60 cm in the viewer. [Auckland 2024 terrain and surface models](street-surveys.md) © Regional Software Holdings Limited via LINZ at 1 m. NZ Building Outlines and parcel guides © Toitū Te Whenua LINZ. These sources are CC BY 4.0. Streets and land use © OpenStreetMap contributors under ODbL 1.0. See the [project credits](../../public/credits.txt). The derived table is shared under ODbL 1.0.
* [Extract](house-court-scan.mjs) active walls, front doors, paths and boundaries from 1,238 viewer sheets with aerial and paired survey coverage. Reserve prior individual surveys, side drives, title-specific paving and planting, multi-unit plans, observed entrances, courts, steps with adjoining slabs and buildings near a sheet edge. Only ordinary positive-ID house plans with an existing walk and at most one conventional garage drive qualify. This left 82,076 approaches. Many yards are too small to resolve here.
* [Fit](house_court_fit.py) in the front wall frame. Require elevated surface evidence over at least 70% of the sampled roof behind it. Project the nearest edge of the public verge and stop short of it. Screen mapped land use, other roofs, roads, kerbs and parcel boundaries on a half-metre grid. Search for a continuous, predominantly neutral strip touching the wall on a 48 cm grid. Round the four corners to decimetres and retest against original image and elevation cells. The 15 cm overlap into the building covers the wall junction. The visible limits are approximate.
* Require at least 11.5 m² clear of the existing approach, a fitted slope at most 12.2%, vertical residual below 18.4 cm and at least 84.9% of ground samples between −26 cm and +42 cm above terrain beyond the lip. Check the two sides and both ends separately. Require at least 84.2% neutral open colour beyond existing paths, with a second test down to 78.2% in shade on very flat, open ground without green samples there. Reject detached side patches unless a lot interval and stronger evidence support them.
* [Register](register-house-courts.mjs) 768 proposals against the active walk and garage, full widths of other approaches, parking, walls, lot limits, fences, fixtures, cut slopes, exposed berms and bridge decks. Reserve the original side-drive footprints removed by the [recovered approach surveys](approach-identity.md) so the fit cannot cover a measured grass strip. Keep measured garden groups, hedge strips, trunk observations and corrected crown locations clear. The only garden objects suppressed at runtime are short inferred residential borders within the accepted footprint and its immediate lip.
* The 28-byte records bind the building ID, plan, base and class and the OSM way ID, shape, width, flags and road class. Moved or duplicate anchors fail closed. Paint the same four corners on the distant road texture and near terrain below existing paths and streets. Existing concrete or exposed aggregate tones and inferred slab joints suggest the surface. The aerial data cannot resolve those finishes or narrow beds reliably. The viewer adds no entrances, parking marks, driveways, lowered kerbs, obstacles, terrain deformation or vehicle routes.

## Checks

One colour pixel in five, assigned by sheet coordinates, was omitted from the fit. Of 7,368 withheld pixels beyond the approaches, 7,012 were neutral and 19 were green. Of 15,329 elevation samples beyond the wall lip, 14,647 passed the low-ground test. The latter is an in-fit check. Nearby image pixels are correlated and the aerial and elevation dates differ. A pale deck, gravel, a parked vehicle or a narrow bed can still be confused with pavement.

A visual spot check used cached 7.5 cm and 15 cm windows from the [same aerial collection](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json). These windows have more detail than the fitting samples. No photographs are redistributed.

| LINZ outline | Aerial sheet | Window and decision |
| --- | --- | --- |
| 4102753 | BA32_1000_4245 | 7.5 cm, retain |
| 3733052 | BA31_1000_3431 | 7.5 cm, retain |
| 3893211, 3893213 | BA31_1000_2749 | 7.5 cm, retain |
| 3762060 | BA31_1000_4130 | 7.5 cm, retain |
| 3949799 | BA32_1000_3919 | 7.5 cm partial, retain |
| 3930515 | BA32_1000_3909 | 15 cm, retain |
| 4017627 | BA32_1000_4510 | 15 cm, retain |
| 4086643 | BB32_1000_0119 | 15 cm, retain |
| 4058475 | BB32_1000_0216 | 15 cm partial, retain |
| 1196377, 1196527 | BB32_1000_4125 | 15 cm, retain first and exclude second due to possible inset planting |
| 1176502 | BB32_1000_3931 | 15 cm partial, exclude due to grass margin |

## Replay

Use the source checkout containing this table and the [shared survey](street-surveys.md) with both elevation layers. The Node extraction uses the active door and approach planner. Changes to an upstream survey, lot or plan can legitimately change the result. The recorded run uses Node 26 and Python with NumPy, Rasterio and OpenCV. Set `SURVEY` to the directory containing `dem` and `dsm`, and `CACHE` to a new scratch directory.

```sh
python3 scripts/auckland/house_court_fit.py "$SURVEY" "$CACHE" --check
node test/house-courts.mjs
node test/service-courts.mjs
node test/loading-yards.mjs
```

The cache contains source keys, extracted geometry and a line per candidate in `screened.jsonl` and per accepted fit in `registered.jsonl`. Each entry records the source sheet, outline and road identifiers and stamps, sheet-local vertices, fit intervals, surface, colour and held-out counts. Use `--reuse` only for a cache extracted with unchanged source files. Omit `--check` to replace the table after reviewing the audit. Serving the viewer needs neither these caches nor any preprocessing.

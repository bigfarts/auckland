# Miller 3 service area

The 2024–25 LINZ orthophoto shows ten blue-green circular lids behind
the Miller 3 pitch. The [venue overview](https://www.harbourhockey.co.nz/our-facilities)
also shows the service area beside the end car park. Six OpenStreetMap
plans were ordinary sheds. Two already used the [one-metre tank
fit](tank-survey.md) with flat caps. Two positions on the rear row were
missing. Assign local inferred IDs `-6000002043101` and `-6000002043102`
to those positions only. Preserve all eight source IDs. The point
cloud and photograph support shape and exterior colour. They do not
identify the contents or pipe connections.

Use [BA31_2043.laz](field-frames.md#replay) and the
[native imagery cache](open-pitches.md). An optional `--download`
byte budget allows missing orthophoto blocks.

```sh
node test/architecture-tanks.mjs
node test/hockey-tanks.mjs
python3 scripts/auckland/hockey-tanks.py "$LAS" "$NATIVE"
```

## Survey

Use coordinates along and across [Miller 3](field-turfs.md). The
laser and colour windows are independently located. The returns were
classified predominantly as high vegetation. Fit a downward quadratic
to each cap, iteratively reassigning points out to 1.64 m and retaining
the same 1.70 m radius for all ten bodies. The old rings indicate about
1.7 m, and the separately fitted photo radii span 1.52–1.76 m. A 96-ray
edge search estimates the outer circle of the coloured cap. Sample its
median colour inside 1.425 m. The apparent lids are displaced by about
−0.77 and −1.40 m along these axes. Using nine offsets to predict the
tenth gives residuals of 0.06–0.35 m. Use the laser centres, keeping
the tints from the corresponding photo circles. The surface finish,
unseen bases and colour below the rim remain approximate.

In the same frame, trace each raised hatch and the separate bright
fittings on the annulus. The replay checks 34 bright clusters in
bearing, allowing 16° for thresholding and foreshortening. The larger
fittings and folds are interpreted details. The exposed lids show
twelve radial seams, most clearly on the six near the field. Keep
the same count on the less distinct lids at the rear. The 23 mm
depression, boss dimensions and skirt hoop are estimates. The far
walking tier retains the simpler smooth dome.

The registered yard stays on the existing asphalt material. All ten
centres lie inside it. Require the complete original tank and shed
group, surrounding plan and path signature, and both free inferred
IDs. The old single-vessel records remain available for comparison.
A change to a source plan rejects this registration as a unit.

## Geometry checks

For the eight original vessels, count any missed triangle as a
failure at the 12 cm threshold. Median and 90th percentile errors
are calculated where a surface is present. Results compare to the
same scan used for fitting.

| Actual walking surfaces | Hits | Within 12 cm | Median | 90th percentile |
| --- | ---: | ---: | ---: | ---: |
| Eight original | 484/588 | 201 | 14.6 cm | 63.8 cm |
| Eight revised | 588/588 | 578 | 1.9 cm | 6.1 cm |
| All ten | 731/731 | 716 | 2.2 cm | 6.7 cm |

A five-fold refit with interleaved laser returns held out, retaining
approximate initial stations and testing points within 1.35 m of
those stations, gives 2.0 cm median and 6.2 cm at the 90th percentile
across 506 checks. This evaluates the local dome fit within one
acquisition, independently of any mesh tessellation.

The CPU test checks the atlas outline and height, collision, nearby
obstacles, route clearances at 960 perimeter points, and all three
local detail levels. The eight source plans and all ten revised plans
fall under the standard `small` threshold for packed geometry. The
distant AKV2 mesh carries none of them. The atlas sheet `-4_-11`
gains two records, with a net eight additional measured profiles.

# Couldrey Crescent, Red Beach

These two houses extend the [roof sections](roof-sections.md) and the [nearby frontages](couldrey-elevations.md). The controls record dimensions and pixel locations. The viewer includes no photographs or copied paint textures. The dates of the photographs and the airborne survey differ.

## Evidence and limits

* [11 Couldrey Crescent](https://www.openstreetmap.org/way/886342454) appears in the background of two aerial views of the opposite side of the street, published by [Ray White](https://rwcarpenterrealty.co.nz/properties/sold-residential/rodney/red-beach-0932/house/3286671) and [OneRoof](https://www.oneroof.co.nz/property/auckland/red-beach/16-couldrey-crescent/4M9uz). The low left wing extends forward and the garage is set back to the right. Behind both wings are open areas previously inside the ground outline. Correcting those, the front steps in plan and the roof overhang reduces the enclosed area from 227.32 to 148.125 m². The latter measures the rounded collision outline. Internal floor area remains unknown.
* The [street view of number 18](https://www.oneroof.co.nz/property/auckland/red-beach/18-couldrey-crescent/w0ap8?from=app) shows a pale projecting gable, central post and recessed door beside a dark garage. The [earlier plan](https://www.openstreetmap.org/way/1106772411) included a rear patio under a continuous pale cover. Aerial obliques on the two pages above and a separate low patch of laser returns support the canopy about 2.78 m above datum. Only the estimated uprights block walking underneath.
* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) via OpenTopography, tile AZ31_4942, NZTM2000 / NZVD2016. [Auckland 2024–25 urban aerial imagery at 7.5 cm](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via LINZ. Data © Regional Software Holdings Ltd, Auckland Council and Toitū Te Whenua Land Information New Zealand under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

The [initial translations](couldrey-neighbours.json) use east and south decimetres against the source archive. They establish a local frame for the measured contour. For 11, U begins at (−4202.1, −27733.5) and runs 65.06° from east towards south. For 18 it starts at (−4218.0, −27693.3) at −110.2°. The directions follow the roof ridges. The 81 cm initial shift at 18 is below the ordinary threshold and requires an explicit surveyed replacement contour tied to that translated ring.

At 11, the two fits to the roof corners have RMS errors of 0.94 and 1.73 pixels per coordinate. The central upper and lower openings tie across views at 1.22 pixels. The stereo depths are about 0.9 m farther back than the planes inferred from the eaves and wall returns. The model therefore uses the observed lateral spans, the relative step between the two windows and the surveyed planes. The door, garage and other window dimensions are approximate because annotations obscure parts of each image.

At 18, ten controls on the 750 × 260 street view give a residual of 1.88 pixels per coordinate. Each pixel pair is intersected with an independently placed wall, fixing axis 0 for U or 1 for W. Pairs in the front wall give spans of 2.22 and 2.27 m. The garage spans 4.42 m and the visible part of the upper light over it spans 1.49 m. Outer frame allowances are approximate. The entrance leaf, the cropped upper head and the partially obscured side windows are less certain. The camera residual cannot measure error in the source wall position.

The 7.5 cm aerial gives the private pads and the widths of the public crossings, approximately 3.28 m and 4.62 m respectively. A continuous walk beside the driveway at 18 leaves room for the box between them. At 11 the entry joins the side of the wider apron. Exact letterbox positions, hidden openings, paint, planting, paving finishes and trim remain estimates.

## Replay

Use a separate copy of the project at `25c552eb` with the source archive as `BASE` to check the initial translations. Use the [section replay](roof-sections.md) for all seven roofs. In the same shell, with the resulting `work` directory, run the following checks. The camera fit additionally requires OpenCV.

```sh
node scripts/auckland/refit-shifts.mjs --baseline="$BASE" --moves=scripts/auckland/couldrey-neighbours.json \
  --contours=scripts/auckland/oblique-fronts.json --work="$work/shift"
python3 -B scripts/auckland/oblique-fronts.py
node test/oblique-fronts.mjs
node --input-type=module -e 'import fs from "node:fs"
const [input,out]=process.argv.slice(1),all=JSON.parse(fs.readFileSync(input))
fs.writeFileSync(out,JSON.stringify(Object.fromEntries([-886342454,-1106772411].map(id=>[id,all[id]]))))' "$work/frontage-checks.json" "$work/neighbours.json"
node test/roof-sections.mjs "$work/neighbours.json" "$BASE"
```

Of 494 classified first returns reserved from the final slope fit, 485 hit the earlier walking mesh and 240 were within 15 cm. Both the revised walking and direct skyline meshes have 494 hits with 477 within 15 cm. The packed skyline has 476 within 15 cm. Median absolute height error over finite hits fell from 15.66 cm to 1.60 cm on the walk mesh. Section selection and the held-out check use the same acquisition. The test measures roof consistency and says little about the accuracy of hidden walls.

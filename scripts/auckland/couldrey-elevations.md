# Two measured street elevations in Red Beach

The placement uses [OSM way 886342453](https://www.openstreetmap.org/way/886342453) and [OSM way 1106772409](https://www.openstreetmap.org/way/1106772409). The maps and collision tests use the revised ground outlines. The canopy, projecting upper room and garden shade leave space to walk beneath them. Their posts have separate collision boxes.

## Evidence

* [13 Couldrey Crescent](https://www.oneroof.co.nz/property/auckland/red-beach/13-couldrey-crescent/Xqtrk) has two street views taken from opposite sides of the frontage. They show a projecting gable with stacked windows, a low slider on the left, a red door beneath a small hip and a charcoal double door on the right. The [Universal Homes brochure](https://online.flipbuilder.com/phta/xpdy/files/basic-html/page5.html) confirms the stepped outer shape. A single rear view of uncertain provenance helped estimate relative window positions. Its measurements have lower confidence than the paired fronts.
* [16 Couldrey Crescent](https://www.oneroof.co.nz/property/auckland/red-beach/16-couldrey-crescent/4M9uz) has two street views, a near vertical view and an aerial oblique. The garage is on the left, the upper wall behind it is recessed, and the right room projects over the entrance. Two additional views of the rear shade show upright supports and horizontal blades. Survey returns there cluster around 2.45 m above datum over a span of about 4.1 m. The rear openings are approximate.
* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) via OpenTopography, tile AZ31_4942, NZTM2000 / NZVD2016. [Auckland 2024–25 urban aerial imagery at 7.5 cm](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via LINZ. Data © Regional Software Holdings Ltd, Auckland Council and Toitū Te Whenua Land Information New Zealand under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

Only independent measurements and links are supplied. No listing photographs, brochure artwork or image textures are included. Photographs, aerials and laser data were acquired on different dates. Hidden walls, exact colours, mail hardware, planting and trim remain approximations. Low returns around both patios at number 13 suggest possible later covers. Their construction is uncertain, so those additions are omitted.

## Registration

[Initial translations](couldrey-moves.json) are in east and south decimetres against the supplied archive. They provide an approximate starting frame for the photographed outlines. The number 13 laser edge shifts varied by half a metre between folds, making that translation alone unreliable. Both buildings therefore use photo controls and the [registered roof sections](roof-sections.md) to locate the exterior independently of the initial ring. The control frame for number 13 starts at (−4196.6, −27717.1) with U running 65.02° from east towards south. For number 16 it starts at (−4222.2, −27703.6) with U at −117.22°.

The [observations](oblique-fronts.json) record upright perspective estimates with the optical centre offset stored in `crop`. Here the pixel coordinates refer to complete 750 × 500 and 749 × 499 views with scale 1. View numbers refer to source observations, independent of listing order. The roof lips and corner positions constrain the focal length and camera pose. Some corner depths were refined during camera fitting. The garage widths between tied heads are approximately 5.1 and 4.8 m. RMS reprojection residuals across the paired features are 1.08 and 0.46 pixels per coordinate. They measure internal consistency. Eaves and perspective constrain wall positions imperfectly.

An upper pitch often projects past the supporting wall. The measured joint gives the termination of the lower roof beneath that overhang. The same directed half plane cuts the street wall so the change in height occurs at the return. Additional eave intersections meet existing outside walls and need no second vertical surface. A light on an internal return is specified from the start of the joint. Roof subdivisions can cross that window without repeating the frame.

Both houses keep a single crossing at the existing street. Number 13 has an offset narrower public leg and a short joining walk. Number 16 has a separate path to the footway. Public widths are estimates from the unshaded portions of the aerial, especially where vehicles conceal the private slab. A low row of returns follows the front of number 13 at W approximately −5 m. Three higher hits near U 8.25, W −6.9 support a box to the left of the crossing.

## Replay and limits

Run the [section replay](roof-sections.md) with the companion `oblique-fronts.json` beside `roof-sections.json`. The existing registration table includes the initial shifts. To reproduce the translation stage separately, set `BASE` to a copy of the project at `be113225` with that archive available and `work` to a scratch directory. Keep the merged result in scratch for comparison.

```sh
node scripts/auckland/refit-shifts.mjs --baseline="$BASE" --moves=scripts/auckland/couldrey-moves.json --work="$work/shift"
python3 -B scripts/auckland/oblique-fronts.py
node test/oblique-fronts.mjs
node test/couldrey-elevations.mjs
node test/laser-approaches.mjs
```

To compare the pair alone after section replay, select the two new IDs in the check file.

```sh
node --input-type=module -e 'import fs from "node:fs"
const [input,out]=process.argv.slice(1),all=JSON.parse(fs.readFileSync(input))
fs.writeFileSync(out,JSON.stringify(Object.fromEntries([-886342453,-1106772409].map(id=>[id,all[id]]))))' "$work/frontage-checks.json" "$work/pair.json"
node test/roof-sections.mjs "$work/pair.json" "$BASE"
```

The same acquisition informed section boundaries and initial slope estimates. The final least squares step reserves spatial patches of classified first returns inside the corrected ground contour. Of 455 reserved points the original walking mesh was hit by 421 rays and 117 were within 15 cm. Its finite hits had a median absolute error of 17.94 cm. The new walking and direct skyline meshes each cover all 455 points with 433 within 15 cm and a median near 2.25 cm. The packed skyline has 434 within 15 cm. The 95th percentile for number 16 alone is 2.13 m because several oblique returns fall on lower sheets or walls below the upper overhang. These two sites cannot establish accuracy elsewhere.

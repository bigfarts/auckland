# Linked roofs on photographed walls

At 3703824 on Titoki Street a 35 m outline spans two hipped roofs, a shallow front wing, a much lower connector and a sloping rear extension. A common low eave put the roof about 1.2 m above the bank near the front glass. The cloud and the camera views both place that eave near 18.9 m above NZVD2016, about 2.7 m above grade.

The 2024 Auckland Part 1 tile BA31_3632 supplies the surface. KartaView 3592545 frames 117–121, dated 17 November 2019, show the front and return. The white ground band, brick, two window groups and their trim use the existing street-cladding survey. The tiled hips and low trim are visible. The material on the shallow sheets, the unobserved glazing and the original property divisions are estimates. A pole, fence and greenery conceal the remaining openings along the front. The street photos and the laser survey are five years apart.

The local axes in linked-steps.json use the same convention as house-frontages.py. U follows directed edge 9 and W runs inward. The origin lies 9 m along that edge and 18 m inward. The datum stays at 14.9 m. Outline, base and collision walls remain unchanged. The original footprint can include overhang, especially along the return. A 1.24 m normal correction aligns the side photo samples with the archive, without moving the occupied building. Uncertainty in wall position is larger than the paired-view agreement on the opening sizes.

The plane estimates came from repeated three-point fits over coherent patches of class 6 roof hits. A robust least-squares refinement skips one in five spatial blocks about 71 cm across. Continuous planes share coefficients, including along the long return and the rear lean-to. The clipped envelopes use the same stepped-roof renderer for the walker, the approach planner and the skyline. A shallow fascia strip at the front carries the outside edge of the archived wall to the observed eave and keeps the casings clear. The connector roof changes the placement of the estimated entrance along the same wall. Its new route clears the generated steps, garden, parked cars and obstacles in both directions. The doorway location remains inferred.

## Surface check

The test casts vertical rays against the rendered geometry. The comparison uses 2,670 withheld interior building first returns from the same acquisition. The outlines and selection of plane groups came from that site, so this measures internal agreement only. Some large residuals persist around the rear steps, roof edges and chimney. The old roof was rebuilt from the unbound archive row.

| Surface | Median absolute error | 80th percentile | 95th percentile | Within 15 cm |
| --- | ---: | ---: | ---: | ---: |
| Earlier walking roof | 33.7 cm | 82.8 cm | 135.9 cm | 660 |
| Revised walking roof, all three levels | 3.3 cm | 7.3 cm | 124.5 cm | 2,473 |
| Direct skyline | 3.4 cm | 7.3 cm | 124.5 cm | 2,473 |
| Packed skyline | 3.4 cm | 7.3 cm | 124.4 cm | 2,464 |

## Reproduction

Use the existing source and licence information in roof-sections.md, street-cladding.md and public/credits.txt. Laser data © Regional Software Holdings Ltd, Auckland Council and Toitū Te Whenua Land Information New Zealand under CC BY 4.0. Adapted street observations © KartaView contributor 40982 and Grab under CC BY-SA 4.0. All coordinates in the viewer come from numerical observations.

From the project root, use the same local point and processed street-frame directories as for the other surveys.

```sh
work=$(mktemp -d)
python3 -B scripts/auckland/house-frontages.py --wings scripts/auckland/linked-steps.json \
  "$work" "$LAS/BA31_3632.laz"
node scripts/auckland/linked-steps.mjs "$work/frontages.json" "$work/linked.js"
cmp "$work/linked.js" src/auckland/architecture-linked-steps.js
node test/linked-steps.mjs "$work/frontage-checks.json"
python3 -B scripts/auckland/street-cladding.py "$FRAMES" "$HISTORIC" --check --audit
node scripts/auckland/survey-photos.mjs --check
node test/street-cladding.mjs
node test/street-entries.mjs
node test/street-portals.mjs
```

Running test/linked-steps.mjs without the optional point checks still verifies the signed ring and skyline range, the doorway, a walk along the full approach and spot heights at five levels.

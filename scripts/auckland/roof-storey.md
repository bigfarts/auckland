# High and low roofs on a single dwelling

A single ridge across a garage and the taller house next to it can hide a whole strip of upper wall. A garage roof can also end midway along a single mapped wall. This survey finds those jumps in Auckland's 2024 surface model and fits the adjoining roof sections separately.

The first [published overlay](../../src/auckland/architecture-stepped-data.js) contains **884 houses on 387 sheets**. Of these, 331 had a single storey in the earlier model. The other 553 already had two storeys but now have separate low and high eaves. The median observed height difference across a step was 2.403 m. The 111,601 byte overlay compresses to 72,204 bytes with gzip.

The [second survey](#additional-steps-and-recessed-corners) adds **170 houses on 129 sheets**, including 134 plans with a recorded roof projection. Together the two surveys cover **1,054 houses on 429 sheets**. A [third survey](#unequal-eaves) brings the total to **1,570 houses on 504 sheets**. The [hillside pass](#roof-changes-on-sloping-sites) brings the total to **1,870 houses on 545 sheets**.

## Geometry

The [inventory](roof-wing-rows.mjs) starts with 138,479 positive-ID dwelling plans. It skips prior roof, outline, eave, entrance and material registrations, attached rows, service structures and named buildings. This includes excluding the separate [Red Beach measurements](roof-sections.md). The building's original ring, ground datum, stored roof parameters, opening layout and colour remain intact. The existing measured roof coverings take priority. For houses without a covering survey, treat each pitch separately. As with the [tiered](../../src/auckland/architecture-tier-roof.js) and [setback](../../src/auckland/architecture-setback-roof.js) roofs, use sheet texture for inferred tile below 17% rise/run. Of the original 498 inferred tiled houses, 163 retain tiles on their higher-pitched roof and 80 change entirely to sheet texture. The measured slopes support this visual default. They do not identify the roofing product.

1. Use the [1 m surface grids](street-surveys.md) in NZTM2000 and NZVD2016. Of 121,428 plans with a usable window and area, 40,467 have enough preliminary evidence at two levels. Exclude the outer 53 cm of each building. As in the [other pitch tests](roof-compound.md), assign cells to five interleaved groups using `(column + 3 * row) % 5`.
2. Use groups 0–2 to orient the building and find a connected high area. A partly mixed cell near a transition gets a smaller vote. Prefer the wall coordinates at a projecting wing whenever both locations have similar support. Require observations on both sides of a step and a median rise of at least 1.52 m. Reject slivers and unsupported transitions.
3. The [solver](roof-storey.py) partitions the footprint into non-overlapping rectangles with a small eave projection. It fits a common surface to adjacent rectangles at the same level. Each connected part can be flat, single pitch, gabled, hipped or half hipped. The two sides of a ridge may have different eave heights. The high part and up to two independent lower roofs share the same local axes. Both the training group and the separate group 3 must improve on the previous surface by at least 14.7 cm in mean absolute error.
4. A metre cell can carry an upper roof beyond a real step. The [laser comparison](roof-storey-calibrate.py) tests moving the transition up to 45 cm towards the high side in 5 cm steps. A cut attached to a mapped return stays fixed. Moving a cut never changes an exterior edge or height plane. Use the number of houses with a smaller mean error minus the number with a larger one, allowing a 3 mm tolerance. Weight each occupied half-metre square equally within a house and use mean error to break ties.
5. Register the complete prior walking record by its [pitch stamp](../../src/auckland/architecture-hips.js), then check the old skyline separately by footprint, original roof encoding, ground datum and digest of all its packed positions. Derive each interior wall from a high and a low rectangle sharing a boundary. The [section renderer](../../src/auckland/architecture-wing-roof.js) splits eaves at real changes in height while the ground-floor opening remains on its original wall.
6. Keep the entrance, garage, landing, steps and period only if they still match. Check clearance along the wall pieces, at each roof bend and over each opening. Require a lower error at each address on group 4, including more than 7.5 cm improvement in **both** the full walking mesh and the quantised skyline. Recheck individual laser returns where available, requiring at least 3.1 cm improvement by point and by occupied half-metre square. The walking test measures the uppermost triangles, including trim and fittings.

The [inner wall](../../src/auckland/architecture-stepped-wall.js) above a lower wing follows both pitches, even if the ridge crosses a window. The room spacing and frames use the same period rules as the exterior, with room for the lower flashing, projecting sill and head trim. The window positions are inferred only on steps facing the frontage. The doorway and garage stay on the ground floor. No interior room layout or additional facade observations were available.

## Measurements and limits

The first geometric screen produced 1,565 proposals. The initial group 4 check across 45,230 cells gave 49.13 cm prior mean absolute error and 16.58 cm for the fitted planes. Thirteen proposals increased that error and were excluded. These are the initial estimates before the small horizontal adjustment.

Classified single building returns were available for 45 proposals on 18 tiles. The [reader](roof-storey-check.py) excludes the bins of group 4 and requires at least 140 points per control. Of the 37 houses with a free step, 16 were on the first nine tiles taken in alternating filename order. These selected a 20 cm correction, reducing mean error from 28.17 to 26.28 cm. On the other 21 houses the corresponding result was 29.68 to 28.22 cm. Eighteen improved by more than 3 mm, one worsened by more than 3 mm and two were within that tolerance. At any directly observed house, a loss over 3 mm by either point or cell vetoes the adjustment. The following results include this veto.

| Mesh comparison | Houses | Samples | Walking before | Walking after | Skyline before | Skyline after |
|---|---:|---:|---:|---:|---:|---:|
| Individual returns before the final screen | 45 | 69,018 | 57.29 cm | 27.43 cm | 57.84 cm | 27.13 cm |
| Group 4 at selected houses | 884 | 25,622 | 46.20 cm | 15.12 cm | 46.48 cm | 15.27 cm |
| Individual returns at selected houses | 28 | 48,030 | 55.62 cm | 25.26 cm | 56.14 cm | 25.01 cm |
| Occupied half-metre squares at selected houses | 28 | 14,841 | 58.89 cm | 25.84 cm | 59.53 cm | 25.45 cm |

The raw points and the 1 m grids come from the same acquisition. The tile comparison is a calibration check within that survey. Group 4 and the dense checks influenced acceptance, so the final rows report selected buildings only. A discontinuity supports a change of roof height. It cannot identify the use of a room below, the extent of a habitable floor, the exact window positions or any later alterations.

## Replay

Use the [shared survey grids](street-surveys.md) in `SURVEY/dsm`, the [outline audit](outline-audit.md) in `OUTLINES`, and the Auckland 2024 Part 1 and Part 2 laser files in `LAS` with the [short local names](eave-lines.md). The scripts require Node.js, Python, NumPy, Rasterio, Shapely 2, SciPy, laspy and lazrs. They stream one laser tile at a time. Run from the project root.

```sh
work=$(mktemp -d)
set --
for tile in AZ31_4936 BA31_2734 BA31_2735 BA31_2832 BA31_3742 BA31_4238 BA31_4433 BA31_4931 \
            BA32_2202 BA32_4218 BA32_4248 BA32_4249 BA32_4301 BA32_4333 BA32_4435 \
            BB32_0531 BB32_0631 BB32_2231
do
  set -- "$@" "$LAS/$tile.laz"
done
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --steps | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-storey-grid.py "$work/plans.gz" "$SURVEY/dsm" "$work/cells.gz"
python3 -B scripts/auckland/roof-storey.py "$work/cells.gz" "$work/fits.jsonl"
python3 -B scripts/auckland/roof-storey-check.py "$work/fits.jsonl" "$work/cells.gz" "$work/control.gz" "$work/las.gz" "$@" > "$work/laser.log"
python3 -B scripts/auckland/roof-storey-calibrate.py "$work/fits.jsonl" "$work/las.gz" "$work/laser.log" "$work/centred.jsonl"
node scripts/auckland/roof-storey-pack.mjs "$work/centred.jsonl" "$work/control.gz" "$work/las.gz" "$work/stepped.js" "$work/results.json"
cmp "$work/stepped.js" src/auckland/architecture-stepped-data.js
python3 -B test/architecture-stepped.py "$work/centred.jsonl" "$work/results.json"
node test/architecture-stepped.mjs --mesh
```

The mesh test covers the original 884 door layouts and 233 garage openings. It verifies triangle centres, 1,568 roof junctions, 9,456 wall sections, every active replacement skyline, rejection of stale source data and all 2,652 walking meshes. It also checks the exposed area of a weatherboard return and tests the actual glazing for sealed apertures and changes between the two nearest levels.

## Additional steps and recessed corners

The [second overlay](../../src/auckland/architecture-upper-data.js) preserves each existing registration and adds a separate block per sheet, 24,002 bytes in total or 15,598 bytes with gzip. It restores an upper wall at 75 houses and resolves a lower wing at 95 others. The median step was 2.368 m.

* The first survey excluded houses with a measured rooftop projection. The new inventory found 60,212 such plans, of which 20,120 passed the initial two-level test. A projection remains at its original position and retains its rise above the local roof. The flashing requires approximately 97 cm of clearance from the shaft centre to each eave and step. A height peak alone cannot establish the type of flue or its finish.
* The [additional fit](roof-storey-refine.py) keeps 251 ordinary rectangular proposals. It tests the remaining plans and the first survey's 40,467 candidates for a low corner inside the high area. A corner needs at least four low training cells with high observations continuing past each side. This yields another 37 proposals. These fits use the actual voted stations without the first survey's inward calibration.
* On 21 available tiles, 1,070 further candidates had classified building returns. Where a low corner meets a shelter, a pulse can hit the covering and continue to the ground. Use the highest class 6 first return per 1/3 m square, excluding the outer 37 cm and reserving the same full metre cells as before. Groups 0–2 locate the edges and fit the pitches, and group 3 checks the result. Two recessed corners are possible with at least 12 low samples per cut. This yielded 79 proposals.
* Keep all original landing, grade and headroom checks. Two original short doorsteps would have expanded into verandas with the extra clearance. One flag in the existing record keeps those approaches short. The entire doorway, stair and garage layout has to match after that adjustment. Where a single photographed wall colour spans a new roof step, match each active skyline fragment by owner cell, tenant and endpoints. Leave registered openings and mixed cladding untouched.

Before the final checks the 367 proposals reduced mean absolute error on 11,754 reserved grid cells from 48.02 cm to 18.40 cm. Six had a larger error and all six were rejected. The final sample comprises 127 ordinary fits, 19 fitted corners and 24 fits using first returns. The same selection limits apply to both walking and skyline geometry.

| Accepted sample | Houses | Samples | Walking before | Walking after | Skyline before | Skyline after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved DSM cells | 170 | 5,415 | 46.11 cm | 16.07 cm | 46.53 cm | 16.20 cm |
| Single returns | 28 | 12,652 | 60.02 cm | 21.35 cm | 60.20 cm | 20.98 cm |
| Occupied half-metre squares | 28 | 4,796 | 59.89 cm | 21.96 cm | 60.30 cm | 21.46 cm |

The three rows are checks on one acquisition. For the 24 dense fits, the 8,789 single returns used for checking come exclusively from group 4. They share source data with the reserved DSM cells. Four DSM-only fits use 3,863 additional single returns in groups 0–3. All checks affect selection, so the table describes the accepted subset.

### Selwyn Road example

The Auckland 2024 point cloud [CL2_BA32_2024_1000_4336.laz](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4336.laz) resolves a high roof with two recessed corners at LINZ building 4075750. Its lower wing has a gentle fall. The previous model was a single gable from 2.7 m to 6.6 m. The new 5.896 m main roof and a lower surface near 3 m reduce walking error from 1.278 m to 0.161 m at 33 reserved DSM cells and from 1.366 m to 0.307 m at 229 reserved single returns. The thin diagonal ridge and the extent of the open shelter remain unresolved.

The elevation check used [KartaView sequence 3644289](https://kartaview.org/details/3644289/118), 23 May 2021, contributor 40982 and Grab, CC BY-SA 4.0, frames 118–121. Frames 113–115 show the adjoining setback at 4075709. See [street observations](street-cladding.md) for measured cladding and glazing. The roof stations and plane heights come from the survey. No photographs or raw returns ship with this overlay.

### Replay the second survey

Use the same environment and `cells.gz` from the first replay, retaining its list of 18 point cloud files. Add BA32 4303, 4335 and 4336. The SHA-256 of the 4336 file is `97ab362f7a5485c5986569206133ca52993df7e263e644a9adae732dbcb01aee`.

```sh
set -- "$@" "$LAS/BA32_4303.laz" "$LAS/BA32_4335.laz" "$LAS/BA32_4336.laz"
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --steps --stacks | gzip -1 > "$work/stacks.gz"
python3 -B scripts/auckland/roof-storey-grid.py "$work/stacks.gz" "$SURVEY/dsm" "$work/stackcells.gz"
python3 -B scripts/auckland/roof-storey-refine.py "$work/cells.gz" "$work/stackcells.gz" "$work/extra.jsonl" "$work/chosen.gz" "$@"
python3 -B scripts/auckland/roof-storey-check.py "$work/extra.jsonl" "$work/chosen.gz" "$work/grid.gz" "$work/dense.gz" "$@"
node scripts/auckland/roof-storey-pack.mjs "$work/extra.jsonl" "$work/grid.gz" "$work/dense.gz" "$work/extra.js" "$work/review.json" --supplement
cmp "$work/extra.js" src/auckland/architecture-upper-data.js
python3 -B test/architecture-stepped.py "$work/extra.jsonl" "$work/review.json"
python3 -B test/architecture-upper.py
node test/architecture-stepped.mjs --mesh
node test/street-cladding.mjs
node test/setback-glazing.mjs
```

## Unequal eaves

At [Boscawen Street](https://bigfarts.github.io/auckland/?here=-4044.2051,-388.0439,-.0934,.0622,15.515,43) the single-storey envelope included a low street wing and a taller structure behind it. At [Thistle Close](https://bigfarts.github.io/auckland/?here=22792.3714,3777.3024,-1.9559,.0446,33.532,41) a garage and a higher wall meet on the same frontage. A centred pitch can put a false ridge across such a junction. The [third overlay](../../src/auckland/architecture-asymmetric-data.js) adds 516 homes across 279 sheets. It restores the higher wall at 240 previously single-storey houses and separates a lower roof at 276 others. In 37 cases a high volume adjoins two distinct lower roofs. The median observed step is 2.338 m. The overlay is 70,980 bytes, or 45,865 bytes with gzip.

### Fitting

* The inventory excludes the first two overlays, current wall measurements, corrected garage and driveway layouts and every registered plan offset. It considers houses both with and without an existing surveyed roof stack. Starting from 197,163 eligible plans, the same surface grid screen retained 59,387.
* The [additional solver](roof-storey-asymmetric.py) keeps an existing low-error fit. On other sections, a common pitch can have a separate eave on each exposed face. For a trial pitch, each face must reach above the lower envelope of all faces. Initialise its intercept from the 81.8th percentile of observed height minus rise along that axis. Refine the best three candidate shapes, assigning each cell to its lowest plane. Repeat five times, weighting large residuals inversely. Require three training cells per new plane within 29 cm and at most 1.34 m between eave intercepts. Each extra face costs 9 mm in the mean error score. Among the retained houses, 233 have at least one section with eaves differing by more than 52.5 cm.
* Keep the original step vote first. If a fit fails, try the two-level boundary 42 cm higher and 39 cm lower, then the recessed corner. Only the classifier moves. All pitches and vertical errors use the measured heights. Of the 516 selected plans, 325 use the original boundary, 61 the higher threshold, 120 the lower threshold and 10 a recessed corner.
* Small wings can have substantial local errors on a large plan. Require the same high or low area to improve by more than 21.3 cm in both training and group 3. Require at least 9.1 cm improvement across the entire house, reducing the error to at most 75.9% of the earlier value in both groups. Their absolute mean errors must stay below 26 and 32.5 cm respectively. The later per-house surface, laser, clearance and actual mesh checks match the earlier overlays.
* The earlier ground plans, apertures and thresholds remain in place. The unchanged door and stair checks include canopy placement. All 516 entry layouts and 133 garage apertures were retained. The atlas computes the updated crest from the same planes. Window positions under the new eaves and on the exposed steps remain estimates.

### Checks

The first 1,678 proposals reduced mean absolute error on 49,804 reserved 1 m cells from 47.92 cm to 18.89 cm. The 33 proposals with a larger initial error were rejected. The registration checks retained 516 plans. Each improved on its own earlier walking mesh and packed skyline by more than 7.5 cm on the reporting cells. A separate replay changed every group 4 height at those plans by 2.5 m. The proposed geometry and model choice remained identical. The reporting scores changed, and those scores are used in final acceptance.

| Mesh comparison | Houses | Samples | Walking before | Walking after | Skyline before | Skyline after |
|---|---:|---:|---:|---:|---:|---:|
| Individual laser returns before final screen | 53 | 80,417 | 58.00 cm | 31.73 cm | 58.16 cm | 31.20 cm |
| Selected group 4 cells | 516 | 15,688 | 43.54 cm | 17.44 cm | 43.84 cm | 17.35 cm |
| Selected individual laser returns | 16 | 21,106 | 63.17 cm | 26.90 cm | 64.05 cm | 26.38 cm |
| Selected occupied half-metre squares | 16 | 8,714 | 66.97 cm | 27.12 cm | 67.81 cm | 26.52 cm |

The separate point checks use single building returns outside group 4 from the same acquisition. The grid remains the only height evidence for most selected plans. The metre samples can mix two levels at a step and obscure narrow extensions. These errors describe the selected sites only.

### Replay

Use the same 198 DSM sheets and outline review lists as above. The following 21 point tiles supplied every qualifying comparison.

```sh
set --
for tile in AZ31_0110 AZ31_4942 BA31_2734 BA31_2832 BA31_3548 BA31_3649 BA31_3742 \
            BA31_4238 BA31_4433 BA31_4750 BA32_2202 BA32_4218 BA32_4248 BA32_4249 \
            BA32_4303 BA32_4336 BA32_4435 BB32_0531 BB32_0631 BB32_1327 BB32_2231
do
  set -- "$@" "$LAS/$tile.laz"
done
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --steps --remaining | gzip -1 > "$work/remaining.gz"
python3 -B scripts/auckland/roof-storey-grid.py "$work/remaining.gz" "$SURVEY/dsm" "$work/other.gz"
python3 -B scripts/auckland/roof-storey-asymmetric.py "$work/other.gz" "$work/adapt.jsonl"
python3 -B scripts/auckland/roof-storey-check.py "$work/adapt.jsonl" "$work/other.gz" "$work/check.gz" "$work/cloud.gz" "$@"
node scripts/auckland/roof-storey-pack.mjs "$work/adapt.jsonl" "$work/check.gz" "$work/cloud.gz" "$work/asymmetric.js" "$work/new.json" --asymmetric
cmp "$work/asymmetric.js" src/auckland/architecture-asymmetric-data.js
python3 -B test/architecture-stepped.py "$work/adapt.jsonl" "$work/new.json"
python3 -B test/architecture-asymmetric.py "$work/other.gz" "$work/adapt.jsonl" "$work/new.json"
node test/architecture-stepped.mjs --mesh
```

## Roof changes on sloping sites

The [hillside survey](../../src/auckland/architecture-graded-data.js) adds **300 houses on 189 sheets**. Of these, 207 previously used the single-storey layout. A single ground height at the centre of a long sloping plan can put a real downhill eave below a nominal windowsill. The new pass measures the clearance of that eave against local terrain and checks for substantial observed changes between adjacent roofs.

1. The [eligible inventory](roof-wing-rows.mjs) leaves the three previous surveys active. It excludes existing corrections and registered apertures including the pad-width records. The [ground screen](roof-storey-grade-grid.py) compares 196,618 unclaimed plans against the paired Auckland 2024 terrain and surface grids. Require at least 1.17 m of ground range inside the wall, including at least 0.86 m between the 5th and 95th percentiles. This leaves 87,727 sloping sites, of which 52,009 also have sufficient interior surface height contrast.
2. The [fitter](roof-storey-grade.py) uses the same five groups as the earlier surveys. On groups 0–2, nearby surface samples vote for the position and orientation of a jump. The required height change is greater than 1.48 m over at most 2.03 m, above what the steepest supported continuous pitch can explain. Rank the lines by transverse support. Test the strongest two in turn, with a possible second step inside each part. Keep only connected rectangles or groups of adjoining rectangles. Each pair of roofs meeting at a step must have separate evidence along the boundary.
3. Fit each exposed group of pitches with its own eave range. A low garage and a raised gable can now have separate local baselines. Prefer fewer complete sections when adding a section saves less than 1.3 cm of training error. Require improvement in group 3 and the original reserved group 4 checks using actual roof triangles at both distances.
4. An initial pass on steeper ground screened the cached point tiles for usable first-return fits. Four yielded proposals. For plans without a metre-grid proposal on those four tiles, independently locate the same jumps using the highest classified building first return in each third-metre square. One of six such proposals passed the final geometry and access checks. A wider rear annex can carry another pitch if the denser observations resolve its shallower step. Where a gable has at least three returns in each of four 40 cm bands near an edge, the local gradient can constrain its eave independently on each side. Exclude group 4 throughout fitting. The first-return screen uses absolute residuals capped at 1 m to limit vertical-face and vegetation outliers. No cap is used for the reserved metre cells, the reserved direct points or either built mesh.
5. Pack sections in descending order of their height at the shared wall. Flag 64 enables these contacts at every step, including an intermediate roof that borders a lower one. Legacy records retain the original single upper section rule. Check every change of pitch and sample each wall at intervals of at most 0.5 m. Maintain at least 2.153 m clearance on lowered grid-only eaves and at least 2.03 m throughout. Reject changes to a registered door, landing, stair, garage or approach. The accepted plans retain 300 entrance doors and 46 garage bays.

The resulting plans contain 274 two-part, 25 three-part and 1 four-part roofs. The new table occupies 37,855 bytes, about 24,583 bytes gzipped. Walking and skyline requests use the same measured sections and validate the source row and prior packed span independently.

### Checks

The full pass proposed 902 roofs. The figures below report complete comparisons. Two cloud checks had an incomplete prior skyline and were discarded. The checks on measured returns use single returns outside group 4 for grid fits and inside group 4 for direct fits. All data is from the same survey. The accepted sites are selected using these checks.

| Check | Houses | Samples | Walking before | Walking after | Skyline before | Skyline after |
|---|---:|---:|---:|---:|---:|---:|
| Direct returns before the final screen | 20 | 30,152 | 52.11 cm | 21.66 cm | 52.46 cm | 21.31 cm |
| Selected metre cells | 300 | 10,330 | 46.93 cm | 14.04 cm | 47.64 cm | 14.19 cm |
| Selected direct returns | 5 | 9,350 | 59.98 cm | 13.91 cm | 61.03 cm | 13.95 cm |
| Selected half-metre squares | 5 | 2,869 | 57.70 cm | 14.04 cm | 58.50 cm | 13.97 cm |

The 2024 Auckland point tile [BA31 3849](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_3849.laz) shows a front gable, a second higher gable and two low roof sections on the mapped plan at 41 Dickens Street. Auckland Council's [2024–25 urban aerial photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) corroborate the layout. Both sources are CC BY 4.0. The two main ridges are about 6.7 m and 8.9 m above the plan datum. At the street that datum is already below ground. On 1,137 reserved direct points, walking mesh error falls from 194.65 to 22.42 cm. Mean error for 74 reserved grid cells falls from 215.71 to 27.57 cm. Trees obscure some of the lower roof. Its outer rake and the extent of the canopy remain approximations. The unchanged wall plan and inferred openings cannot establish how these spaces are enclosed. The source colour and existing material estimate are kept on the main pitches.

### Replay the grade survey

Use the terrain grids in `SURVEY/dem` alongside the surface grids. Four point tiles contribute to both fitting and checking. The remaining listed tiles contribute comparisons only.

```sh
set -- "$LAS/BA31_4931.laz" "$LAS/BA32_2202.laz" "$LAS/BA32_4303.laz" "$LAS/BA31_3849.laz"
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --steps --remaining --graded | gzip -1 > "$work/hillsides.gz"
python3 -B scripts/auckland/roof-storey-grade-grid.py "$work/hillsides.gz" "$SURVEY/dsm" "$SURVEY/dem" "$work/hill-cells.gz"
python3 -B scripts/auckland/roof-storey-grade.py "$work/hill-cells.gz" "$work/hill-fits.jsonl" "$@"
for tile in AZ31_4941 AZ31_4942 BA31_3049 BA31_3548 BA31_3742 BA31_4750 BA32_4333 BA32_4335 \
            BA32_4435
do
  set -- "$@" "$LAS/$tile.laz"
done
python3 -B scripts/auckland/roof-storey-check.py "$work/hill-fits.jsonl" "$work/hill-cells.gz" "$work/hill-check.gz" "$work/hill-returns.gz" "$@"
node scripts/auckland/roof-storey-pack.mjs "$work/hill-fits.jsonl" "$work/hill-check.gz" "$work/hill-returns.gz" "$work/graded.js" "$work/graded.json" --graded
cmp "$work/graded.js" src/auckland/architecture-graded-data.js
python3 -B test/architecture-stepped.py "$work/hill-fits.jsonl" "$work/graded.json"
python3 -B test/architecture-graded.py "$work/hill-cells.gz" "$work/hill-fits.jsonl" "$work/graded.json" "$@"
node test/architecture-stepped.mjs --mesh
```

## Survey credits

Auckland 2024 [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) were provided by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand. Captured by Woolpert, published by LINZ and OpenTopography under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Copyright in the underlying datasets from which this work has been derived is owned by RSHL for Part 1 and Auckland Council for Part 2. See [credits](../../public/credits.txt). The viewer includes no raw point clouds.

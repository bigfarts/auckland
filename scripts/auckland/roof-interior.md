# Roof colours from the interior of each outline

This supplement to the [earlier residential measurements](architecture-colour.md)
uses the colour of the same roof across the walking mesh, light grid and
packed skyline. It adds 38,837 matches on 1,678 sheets, including 33,657
homes, 3,601 outbuildings and 1,579 commercial or industrial buildings.
The prior 21,796 residential matches and the [native finish
survey](architecture-courses.md) retain priority.

A single table adds 884,525 bytes before compression, about 659 kB with
gzip. The browser decodes records for the page in use. No new images,
material instances or geometry are required. The normal palette draw runs
before the measured tone is applied, so the correction cannot reseed the
house style, joinery, door or trim.

## Inputs and registration

Use the checked-in `Auckland-data` archive, including the collars on the
aerial WebP pages, and the `bad.json` and `empty.json` files from the
[outline survey](outline-report.py). The images come from Auckland Council
[2024–25 urban aerial photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
and the adjoining NIWA 2024 rural mosaic via LINZ. Also uses the 2024
Auckland LiDAR and NZ Building Outlines from LINZ, CC BY 4.0. Building
uses include © OpenStreetMap contributors, ODbL. See
[credits](../../public/credits.txt).

1. Start with the current walking plans. Reserve attached housing candidates,
   previously measured finishes, solar arrays, custom structures, plans with
   internal courtyards or extra levels and the low-confidence outlines.
   At `fa34122d` the inventory contained 728,899 plans, including 34,553 with
   zero RGB and 1,078 rejected as potential foliage by the palette.
2. Use actual pixel centres in NZTM. Five of seven interleaved pixels
   contribute to the fit. Reserve `(column + 3 * row) % 7 >= 5`, counted
   from the outer collar, for evaluation. Require complete colour coverage
   inside both the 1 m and 1.8 m insets and at least 48 and 18 observations
   respectively. Require the medians to agree within eight levels in each
   channel. Where the 2.6 m inset has at least 16 samples, require agreement
   there within ten. Reject mixtures of hues, large brightness spreads and
   foliage. All three insets include shadows, bright surfaces and both slopes.
3. Require a change of at least seven rendered levels on one channel and
   four on average. Keep disagreements above 42 raw levels unresolved, except
   when the original had no usable swatch. In that case require at least
   85 samples, low spread and no foliage or extreme exposure. Narrow
   outbuildings need a compatible prior, a 60 cm page, at least 18 samples
   at 1 m, no foliage and a stronger hue consensus. Reject changes smaller
   than ten displayed levels or larger than 32 raw levels in this group.
4. Retain the existing palette transformation. On bright, consistent
   surfaces with two near-white measurements and little clipping, preserve
   half of the remaining contrast above 203. This gently separates pale
   roofs that previously all mapped to the same grey. It does not identify
   their paint brand or their material.
5. Of 510,174 eligible plans, 39,524 received proposals. Require the
   original swatch, owner, wall ring, complete roof triangles and plan
   area. Reject 48 without a complete AKV2 match and one separately
   modelled public volume. On load, independently verify the plan and
   use class, or the packed page dimensions, vertices, source swatches
   and surface tags.
6. The first survey reserved all 3,080 overlaps with prior registrations.
   The [skyline winding check](architecture-colour.md#reconstructed-skyline-roofs)
   allows 2,442 of those where the replacement starts at the same vertex,
   has the same ID, base, wall, peak, class, floor count, form, prior RGB
   and measured pitch array, and reproduces the exact ring in either
   direction. The obsolete triangles stay unreferenced. Leave the other
   638 overlaps alone.
7. The 38,195 accepted matches on the 60 cm pages and 642 on the 1.2 m
   pages comprise 29,438 ordinary fits, 5,891 highlight adjustments,
   3,411 narrow-roof measurements and 97 recovered procedural colours.

## Reproduce the survey

Run from the repository root using Node, a C++17 compiler, Python, NumPy
and OpenCV. `OUTLINES` is the offline outline report directory. Keep the
observations and build products outside the published site. Later changes
to the building survey can change the eligible plans and results.

```sh
mkdir -p "$OUT"
node scripts/auckland/roof-tone-rows.mjs "$OUTLINES" > "$OUT/plans.jsonl"
c++ -std=c++17 -O3 -fPIC -shared scripts/auckland/roof-interior.cpp -o "$OUT/interior.so"
python3 -B scripts/auckland/roof-interior.py "$OUT/plans.jsonl" "$OUT/interior.so" \
  "$OUT/candidates.jsonl" --hues "$OUT/hues.txt"
node scripts/auckland/roof-interior.mjs "$OUT/candidates.jsonl" "$OUT/interior.js" "$OUT/report.json"
cmp "$OUT/interior.js" src/auckland/architecture-interior-data.js
python3 -B test/roof-interior.py "$OUT/interior.so"
node test/architecture-colour.mjs --interior --report="$OUT/report.json"
node test/architecture-colour.mjs
node test/roof-interior.mjs --all
node test/roof-pigment.mjs
```

The walking test intercepts the first main roof face in all three levels.
The packed comparison replays the report over 1,801,830 roof vertices,
including 113,730 on replacement roofs.
It verifies that only the recorded RGB bytes changed, including checks
against altered geometry, changed paint and replaced ranges.

## Reference checks

Use the cached 2024 urban TIFF blocks from the [roof course
survey](architecture-courses.md), including both 15 cm manifests and
the 971 additional 7.5 cm blocks. `RGB` can be followed by other cache
directories. The high-resolution comparison also uses Shapely 2, SciPy,
rasterio, tifffile and requests from the offline survey environment.

```sh
python3 -B test/roof-interior-reference.py "$OUT/report.json" --plans "$OUT/plans.jsonl" \
  --rgb "$RGB" --native --pigment --hues "$OUT/hues.txt"
```

Each roof counts once. The local comparison needs at least five withheld
pixels inside 1.8 m, or in the 1.0–1.8 m band for narrow roofs. The two
finer comparisons require at least 7 m² of interior and 95% coverage.
Apply the same continuous highlight scale to the reference for both
alternatives. The table reports mean absolute error per 8-bit channel
before lighting. All resolutions derive from the same photography.
They check consistency within the survey and cannot establish current
paint colour or reflectance under outdoor lighting.

| Reference | Roofs | Before | After | Better | Worse | Tied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reserved page pixels | 38,654 | 7.29 | 2.21 | 34,006 | 4,334 | 314 |
| 15 cm, all | 7,434 | 8.14 | 2.71 | 6,909 | 458 | 67 |
| 15 cm, diagnostic sheets | 3,784 | 8.24 | 2.75 | 3,513 | 233 | 38 |
| 15 cm, reserved sheets | 3,650 | 8.045 | 2.67 | 3,396 | 225 | 29 |
| 7.5 cm | 36 | 9.08 | 2.79 | 32 | 3 | 1 |

For the 7,424 roofs with a usable raw swatch and 15 cm coverage, unadjusted
RGB error fell from 8.385 to 2.95. The 458 adverse rendered-tone cases had
a median loss of 2.33 levels and a maximum loss of 14.67. All 19 losses
of eight or more occurred with fewer than 96 fitting pixels. Where two
slopes differ in illumination but have similar areas, small shifts may
move the median from one slope to the other.

After the first aggregate comparison, even `i+j` sheets were used to
investigate these errors. The other 301 sheets and the native comparison
remained separate from the investigation. Reducing the adjustment on
uncertain medians or blending in a second, coarser measurement increased
mean error on the diagnostic sheets. The original estimator was retained.
The additional 531 comparisons made possible by the winding check were
first run after fixing the eligibility rule. Of these, 494 improved, 34
worsened and three tied.

## Shared WGSL pigment calculation

The surface already carries a base hue. The street and skyline shaders
now use the relative chromaticity of the photographed pixel and paint
in linear light, so the same hue no longer multiplies itself. The same
three aerial texture reads still supply local changes in lightness and
the patterns of wear. Valid exposures reduce the extra seeded tint.
Out-of-page and unavailable imagery retain the prior procedural response.

The optional pigment comparison gives the two alternatives equal
luminance to isolate hue. It samples the warm, midpoint and cool values
of the colour variation. It excludes lighting, local specular glints
and tone mapping, so it cannot measure the error of a rendered frame.
On 3,636 reserved roofs with sufficient observations, midpoint hue error
fell from 2.98 to 1.35 levels for walking and 3.07 to 1.38 for the skyline.
On 319,655 additional roofs with unchanged swatches, testing separate
subsets of the local image pixels gave 3.02 to 1.13 and 3.17 to 1.20
respectively. All three variation settings improved in aggregate.

## Native strips on small outbuildings

The [sampling frame](roof-shed-plans.json) contains 208 previously
unmeasured rectangles on 109 sheets with cached native coverage.
A [separate inventory](roof-overview-plans.json) adds 1,039 other
rectangles on 196 sheets with cached 15 cm overview coverage. Those
IDs are disjoint even where the two inventories use the same sheets.
Require an ordinary single-storey plan
and exclude existing roof colours, registered materials, garage rows,
custom shells and low-confidence outlines before taking measurements.
The source is the Auckland Council [2024–25 urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
and the 2024 Auckland LiDAR terrain and surface models via LINZ,
with NZ Building Outlines, CC BY 4.0. Usage tags include
© OpenStreetMap contributors, ODbL.

* Compare each roof elevation to the surface model at the actual
  1 m cell centres at least 65 cm inside the outline. Require seven
  cells and at least 70% agreement within 42 cm, a median difference
  at most 20 cm on the matching cells and no low ground in the inset.
* Sample 7.5 cm pixels above those cells. Omit every third 22.5 cm
  strip parallel to the first wall. Check the remaining median at
  a 1.05 m inset, on both halves along both axes and against the
  60 cm image. Keep shadows in the ordinary measurement. Reject
  substantial colour or brightness disagreement.
* Foliage can overwhelm a small roof. An alternative fit requires
  excess green in 20–60% of the training pixels, two cells over a
  metre above the roof and at least twelve cells matching the roof.
  Accept only pale, near-neutral strips visible on both sides. Require
  660 native pixels, 40% usable coverage of the training area, 90
  samples per half and close agreement with similarly neutral pixels
  from the coarser image. Other ambiguous roofs stay unchanged.
* At 15 cm, keep the physical sample area thresholds. Use 45 cm
  strips and require at least 80% agreement on the height controls.
  Skip all canopy fits at this resolution. The candidate must bring
  the displayed colour closer to the median in each of the four
  halves, the inner inset and each of the two fitting strip groups.
  Drop a candidate if any of these seven regions spans more than 64
  levels in mean-channel brightness between percentiles 10 and 90.
* Confirm the prior RGB, use, footprint, heights, floor count, measured
  pitch and original AKV2 roof triangles. The three representations
  keep their own colour checks. Walking plans have a raw source colour.
  Replacement skyline rows carry the palette colour. Archived vertices
  must still have the matching position, tags and palette colour.
  Preserve existing registered measurements.

The native sample gave 22 ordinary fits and one canopy fit on 21 sheets. The latter
is 4235585 behind the [Heybridge house](yard-survey.md#heybridge-street).
In BB32_1000_1324, 15 of 21 interior elevation controls match the
roof. The median absolute residual there is 6.5 cm. On the exposed
roof, 853 native fitting pixels give RGB (209, 212, 209), consistent
with (202, 210, 200) at 60 cm. The former raw swatch (157, 164, 136)
included leaves. Using the existing palette changes the displayed
base from (141, 148, 120) to (190, 193, 190).

Against the omitted 7.5 cm strips the 23 selected surface colours
averaged 11.90 levels of absolute error per channel before correction
and 0.93 afterwards. All 23 improved. The additional 56 fits from 15 cm
coverage on 40 sheets went from 12.31 to 0.77, with all improving.
The combined table holds 79 roofs on 58 sheets, including twelve
replacement pitches. Replaying the full sample after the garage survey
confirmed the seven affected measurements and added two, 3946936 and
4216061. The new planes match all 12 and 16 elevation controls
respectively. This is a consistency check
within the same photography, after a development pass over the same
roofs. It cannot establish current paint, reflectance, or generalisation
to buildings outside this sample.

Use `OUTLINES` and `OUT` as above. `TERRAIN` contains the 1 m
`dem` and `dsm` GeoTIFF folders. Use full 7.5 cm NZTM RGB GeoTIFFs
or [cached TIFF blocks](architecture-courses.md) from both the native
and first overview levels under `RGB`.
Additional RGB directories may follow the first. No image data
is included in the generated table.

```sh
node scripts/auckland/roof-tone-rows.mjs "$OUTLINES" --sheds > "$OUT/small.jsonl"
python3 -B scripts/auckland/roof-sheds.py "$OUT/small.jsonl" "$TERRAIN" \
  "$OUT/strips.jsonl" --rgb "$RGB"
node scripts/auckland/roof-interior.mjs --sheds "$OUT/strips.jsonl" \
  "$OUT/sheds.js" "$OUT/sheds.json"
cmp "$OUT/sheds.js" src/auckland/architecture-shed-colour-data.js
node test/architecture-colour.mjs --sheds --report="$OUT/sheds.json"
node test/roof-interior.mjs --sheds --all
```

## Small roofs beyond the fine coverage

The [regional selection](roof-regional-plans.json) uses the same Auckland
Council imagery, NZ Building Outlines and 2024 LiDAR (CC BY 4.0) and
OpenStreetMap usage tags (ODbL) as the two strip samples above. It omits
all 1,247 fine controls, even those without a prior fit. Keep the normal
archive colours on unsupported plans. The published table adds 33.0 kB
of JavaScript and decodes only a requested sheet. No imagery or survey
grids are requested in the viewer.

The initial regional survey screened 67,402 previously unmeasured rectangular
outbuildings on 1,227 sheets at this checkpoint, excluding those under
a separate pitch review. One lacked co-registered heights. Of 831 first
proposals, 682 passed the five-group check below. Ten of those lacked
an exact AKV2 match. The resulting 672 on 337 sheets include 20
replacement pitches. They share the same plan, pitch, previous colour
and packed geometry checks as the native sample.

A second pass revisited the 6,333 deferred plans after 5,324 garage
roofs received a new measured profile. The same exclusions left 5,738
plans to check. Another 38 met all the conditions, including 32 with a
revised pitch. These are on 36 sheets. The combined table contains 710
swatches across 340 sheets. Replaying the merged selection retained all
672 original colours, plan signatures and source observations.

* Require a 14–110 m² outline with at least eight matched 1 m cells
  in its 65 cm inset. At least 80% of the interior cells must agree
  with the roof elevation within 42 cm. The median error on the matched
  cells may be at most 16 cm. Reject low ground in the interior.
* Keep only 60 cm pixel centres above those matching cells. Divide them
  into interleaved groups by `(row + 3 * column) % 5`. Require at least
  17 pixels, including three in group zero. Fit groups one through four
  together. Require little brightness spread and no strong green.
  Keep the original palette transformation. Reject changes under ten
  displayed levels per channel on average and changes over 55 raw levels
  on any channel.
* Repeat the comparison on the 1.05 m inset, each of the four halves
  and each of the five interleaved groups. Each median must be within
  ten levels per channel of the proposed colour and closer to it after
  the palette transformation. Group zero can reject a result. Its
  consistency score is therefore an acceptance check.

For a separate scale check, apply the 60 cm rules to the fine-control
inventory. Compare only the matching cells within the same 65 cm inset
at the finest available resolution. On 16 qualifying controls after
the garage survey, average absolute channel error fell from 27.27 to
3.81. All 16 were closer.
The controls do not occur in the regional table. This small development
sample shares the original photography and does not measure rendering
under real lighting or establish accuracy elsewhere.

Use the same directories as above. The default replay checks the signed
selection. Add `--scan` to the inventory step to review all currently
eligible sites after a survey change. Changes to the active geometry,
coverage or registration can change the results of a new scan.

```sh
node scripts/auckland/roof-tone-rows.mjs "$OUTLINES" --regional > "$OUT/regional.jsonl.gz"
python3 -B scripts/auckland/roof-regional.py "$OUT/regional.jsonl.gz" "$TERRAIN" "$OUT/regional.jsonl"
node scripts/auckland/roof-interior.mjs --regional "$OUT/regional.jsonl" \
  "$OUT/regional.js" "$OUT/regional.json"
cmp "$OUT/regional.js" src/auckland/architecture-regional-colour-data.js
node test/architecture-colour.mjs --regional --report="$OUT/regional.json"
node test/roof-interior.mjs --regional --all
python3 -B test/roof-regional.py
python3 -B test/roof-regional.py --plans "$OUT/small.jsonl" --terrain "$TERRAIN" --rgb "$RGB"
```

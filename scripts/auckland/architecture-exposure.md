# Additional measured roof finishes

This pass extends the [native](architecture-native.md) and
[overview](architecture-courses.md) surveys. It assigns an observable
repeat, in millimetres, to an archived building. Transverse ribs select
the existing sheet shader. Courses down the slope select the interlocking
tile shader. These describe the appearance of the surface. A metal tile
can look similar to a concrete one. Neither the underlying substrate
nor a product, age or fixed arrangement of individual fasteners is known.
Unresolved roofs and previous measurements retain their previous finish.

## Data and reproduction

Use the 2024–25 LINZ Auckland urban RGB survey (121752), NZ Building
Outlines and 2024 Auckland Council LiDAR via LINZ, CC BY 4.0.
The archive incorporates © OpenStreetMap contributors, ODbL.
See the [range cache instructions](architecture-courses.md) for URLs,
dependencies, image layout and the shared elevation cache. The
[additional manifest](architecture-exposure.json) lists the necessary
512-pixel image tiles in row-major order. Page zero has 13 columns at
75 mm per pixel, page one has seven columns at 150 mm. The survey reads
the following cached blocks.

* `native` includes 1,224 new page-zero blocks, disjoint from the
  previous native surveys.
* `extra` adds 3,739 page-one blocks to the 20,168 previously measured
  in the [overview](architecture-overview.json) and
  [density](architecture-density.json) manifests.
* `paired` and `reserve` are for tests only. These 840 and 319
  native blocks respectively stay out of the fitting code. The former
  overlap overview imagery. The latter are on other blocks selected
  by TIFF key before examining the pixel data.

Run from the application root. Additional cache directories can follow
`"$RGB"`. The commands run offline and do not require a browser.

```sh
python3 -B scripts/auckland/architecture-exposure.py "$SURVEY" "$OUT"/exposure.json "$RGB"
node scripts/auckland/architecture-native.mjs "$OUT"/exposure.json "$OUT"/exposure.js \
  "$OUT"/exposure-report.json --exposure
cmp "$OUT"/exposure.js src/auckland/architecture-exposure-data.js
python3 -B test/architecture-exposure.py
node test/architecture-native.mjs "$OUT"/exposure-report.json --exposure
python3 -B test/architecture-exposure-reference.py "$SURVEY" "$OUT"/exposure.json \
  "$OUT"/exposure-report.json "$RGB"
```

## What the observations establish

The native pass keeps the previous survey's spectral, independent end
and alias checks. Only the native pass can add a long-run rib spacing.
Ordinary 76 mm corrugations cannot be resolved. A contrast measurement
on a 15 cm overview cannot recover a trustworthy metal profile either.

The overview pass measures transverse courses on sloping planes.
Fit the local laser surface before examining its texture. Interpolate
the peak of a windowed two-dimensional power spectrum, including its
phase at the image centre. Search integer translates of the observed
frequency and require one unambiguous repeat along the local slope.
Reject confusing replicas of other tile courses or transverse ribs,
including the narrow corrugated case. Independent plane and plan
directions must agree. A single strong line is insufficient. At least
ten measurements are required, with coherent phase among at least five
spanning 3.3 m on one laser plane. Reject an unstable colour, implausible
height, inconsistent roof directions and vegetation.

Confirm the spacing and orientation on opposite ends separated by
5.7 m, using independent 4.8 m windows. On a shorter roof, repeat
both estimates from 3.6 m windows separated by 4.65 m with tighter
agreement. The two sides have no shared pixels including the blur
support. Overlap *within* an end does not add independent evidence.

Confirm the actual walking footprint, roof triangles, colour and
orientation against the AKV2 walls, owners, elevation, colour, active
indices and measured directions. Verify the metric repeat in the
live street mesh. Ordinary homes with a single measured chimney
also require at least ten observations and two separated pairs
entirely clear of the chimney and filter footprint. Test the emitted
chimney mesh before and after at all three walking levels. No record
updates a roof pigment or overrides an earlier course or colour survey.

## Validation

The merged scan considered 53,494 overview candidates. It proposed
5,159 tile courses in addition to the 224 native proposals. The packer
retained 1,807 new repeats on 381 sheets across 70 LiDAR survey areas.
1,781 are on dwellings. The 114 sheet profiles have a median repeat
of 192 mm. The 1,693 tile profiles include 49 native fits and 1,644
overview fits, with 299 requiring the short-window confirmation.
772 finishes change category and the rest retain their category with
a measured repeat or axis.

The three walking meshes and the packed survey tests check registration,
metric spacing, all allocated UV bands, unchanged positions and colours,
and the 479 additional homes with measured chimneys. A custom shop
whose roof ignored the spacing change failed the projection test and
is excluded. No exceptions by street, suburb or building ID are used.

Of the 163 new native measurements, 117 yielded a separate prediction
from each end before applying the stricter full-roof gates. Both ends
agreed in 116 cases. In the other, the split produced rib and tile
predictions. The complete roof had three rib-like detections and 49
coherent tile detections and qualified as tile only. The original
covering was already tile. This check did not select the published
records. In 797 of the new overview measurements, continuous spacing
could be estimated from both ends before applying the full-roof gates.
The overview path tests only tile candidates, so this is a check on
spacing. It cannot validate the covering independently.

For a simple brightness check use the existing 60 cm roof swatch.
The low, middle and high groups have luminance below 90, 90–149 and
150 or above on the 0–255 scale. Where both native ends yielded
independent labels, the two labels agreed on 11 of 11 dark roofs, 65
of 66 middle roofs and 40 of 40 bright roofs. Only one dark tile roof
had both predictions. Synthetic checks at four brightness settings
recovered the same spacing and rejected a rotated plan, randomised
phase and 180 sampled transverse rib patterns.

The reserved native images intersected 257 overview proposals that
had at least eight native observations. The stricter native detector
resolved 162 of those, all as tile, with median, 90th-percentile and
maximum absolute spacing differences of 3, 9 and 32 mm. Of those 257,
35 were newly registered. The native detector resolved 15 of those
35 as tile, with corresponding differences of 4, 9 and 15 mm. The
remaining 20 are unresolved. The less selective spectral clusters
on those 35 showed tile only on 22 roofs, both signatures on four,
and neither on nine. Three of the full 257 showed only a rib
cluster and failed the stricter native test.

As a separate transfer check, halve the resolution of each of the
319 other reserved native blocks by averaging 2 × 2 pixels. Supply
only the reduced imagery to the overview estimator, then compare
with the original native observations. Of six proposals on these
images, three also qualified in the full resolution detector, all
as tile, with spacing differences up to 3 mm. Three were unresolved.
This is a small synthetic comparison and contributes no records.

The withheld and fitting samples share the same underlying 2024–25
image collection. Apparent brightness depends on both paint and
illumination. These checks measure stability within the aerial survey.
No separate site inspections or sun-angle measurements are available.

# Roadside crown widths

This offline check compares foliage at walking distance with the LINZ
Auckland 2024 one metre first-return surface. The source files are the
13 complete DSM grids and the supplementary blocks listed in
[the roof survey](roof-primary.md). See [credits](../../public/credits.txt)
for the CC BY 4.0 attribution. No point-cloud or photograph download
is required for this check.

Run from the repository root with Node, Python, NumPy and Rasterio.
Use a temporary working directory for the three intermediate files.
The complete grids go in `DSM`. Set `BLOCKS` to the existing range cache
or omit the option to process only the complete grids.

```sh
node scripts/auckland/vegetation-spread-rows.mjs > "$WORK/trees.jsonl"
python3 scripts/auckland/vegetation-spread.py "$WORK/trees.jsonl" "$DSM" "$WORK/chips.bin" --blocks "$BLOCKS"
node scripts/auckland/vegetation-spread-fit.mjs "$WORK/chips.bin" > "$WORK/fitted.jsonl"
node scripts/auckland/vegetation-spread-pack.mjs "$WORK/fitted.jsonl" > "$WORK/spread.js"
diff -u src/auckland/vegetation-spread-data.js "$WORK/spread.js"
node test/vegetation-spread.mjs --all
```

A broad peak over a driveway can merge several trees and a hedge.
The first pass selects anonymous broadleaf peaks close to ordinary
roads. The second pass fits the walk's existing instance, including its
clearance cuts, to its local ground height. Each cell receives the top
of the projected leaf vertices. Cells over a building, nearer a competing
peak or substantially above this tree are excluded. Tests compare both
occupied cells and the absolute error in the upper surface, clipped to
one tree height. The two candidate width factors are 0.9 and 0.8.
Each must improve both tests in the fitting and confirmation bins.

The split uses the world metre cell with column x and row z. The
remainder of x + 3z modulo 5 selects fitting bins 0 through 2,
confirmation bin 3 or evaluation bin 4. The last bin is used only to
report results. These are checks within the same survey that located
the original peaks. Nearby cells are correlated.

In the recorded pass, 3,793 crowns qualified. Their evaluation cells
had 28,714 footprint disagreements before fitting and 18,677 after.
Pooled intersection over union rose from 0.592 to 0.669. The number
of disagreements fell for 3,138 trees, rose for 256 and was unchanged
for 399. The algorithm improves oversized projected foliage in aggregate.
It cannot identify species or locate hidden trunks from first returns.

The browser consumes only eight bytes per accepted stem before encoding.
Records contain a 2 cm position within the sheet, a quarter-metre height,
two decimetre radii, the original form and the chosen contraction.
The walking and regional packets use the same correction. Previously
measured specimens, unresolved cases and the distant stand surface retain
their original dimensions. The correction leaves stem position, height,
lean, seasonal family and number of leaves unchanged. It also contracts
the corresponding estimated trunk diameter and contact footprint.

## Segmented crowns and trunk proportions

The second pass uses [ALTO release 6.5](https://doi.org/10.5281/zenodo.25375627)
from the Better Places Lab, University of Auckland, under
[CC BY 4.0](https://alto.org.nz/terms.html). Its crown segmentation
uses LINZ LiDAR and aerial imagery. Its trunk models were trained or
fitted on Auckland Council's 2025 street-tree scans. See the
[ALTO method](https://alto.org.nz/v65-methods.html). The position
and diameter estimates carry uncertainty. They are useful for
disambiguating nearby peaks and calibrating the shared walking models.
No register entries or individual Council scan measurements are shipped.

Use the same street index as above. Set `ALTO` to a directory containing
`akl_2026-11-06_crowns.csv.gz` and `akl_2026-11-06_estimates-v65.csv.gz`
from the linked deposit. Use complete 2024 one-metre Auckland DSM grids
in `DSM`, including adjacent grids along sheet boundaries. Keep extracted
windows and the line index together in the same order.

```sh
python3 scripts/auckland/vegetation-alto.py "$WORK/trees.jsonl" "$DSM" "$ALTO" "$WORK/alto.f32" > "$WORK/crowns.jsonl"
node scripts/auckland/vegetation-spread-fit.mjs "$WORK/alto.f32" "$WORK/crowns.jsonl" > "$WORK/extra.jsonl"
node scripts/auckland/vegetation-spread-pack.mjs "$WORK/extra.jsonl" --alto > "$WORK/extra.js"
diff -u src/auckland/vegetation-alto-data.js "$WORK/extra.js"
node test/vegetation-spread.mjs --all
node test/vegetation-girth.mjs
node scripts/auckland/vegetation-profiles.mjs --check
node scripts/auckland/vegetation-roots.mjs --check
```

The match requires a distinct best pairing in both directions, a likely
broadleaf crown and consistent height. A neighbouring crown can explain
elevated cells previously attributed to a single street tree. Mask cells
nearer those competing peaks than the centre between the current stem and
its matched top. Use ALTO's area-equivalent diameter as a lower bound
with a small allowance for mesh sampling. Candidate scales are 0.9,
0.8 and 0.7. Keep the same split and improvement tests as the first pass.
Existing corrections and mapped or individually surveyed trees are
excluded from this second pass.

In this run 809 additional trees qualified across 640 road names.
On the evaluation cells the footprint disagreement count fell from
5,627 to 3,540. Pooled intersection over union rose from 0.636 to
0.715. The count fell on 644 trees and rose on 66. These scores
measure agreement with the same LiDAR survey that informed ALTO
and the viewer. They cannot verify how a tree looks today.

For the two raised plane and lime templates, the projected stem widths
also exceeded ALTO's unflagged diameter estimates on comparable
Albert-Eden street trees. Scaling the lower shell to 80% about its curved
axis retains all branch junctions. The taper ends below the lowest leaf.
In 853 matched cases the mean absolute difference in diameter dropped
from 16.5 cm to 9.5 cm after both corrections. The comparison uses a
horizontal mesh section near 1.35 m and the geometric mean horizontal
scale of the fitted instance. It is a calibration check against a model,
with no field verification of that relationship outside Albert-Eden.

## Street tree forms and seasonal appearance

After both width passes, reuse the same street index, 2024 grids and
ALTO release to test alternate tree models. Keep the current clearance
profiles, street layout and `changes.bin` together for this step.

```sh
python3 scripts/auckland/vegetation-alto.py --habits "$WORK/trees.jsonl" "$DSM" "$ALTO" "$WORK/habits.f32" > "$WORK/habits.jsonl"
node scripts/auckland/vegetation-spread-fit.mjs "$WORK/habits.f32" "$WORK/habits.jsonl" > "$WORK/trials.jsonl"
node scripts/auckland/vegetation-habit-pack.mjs "$WORK/trials.jsonl" > "$WORK/habits.js"
diff -u src/auckland/vegetation-habit-data.js "$WORK/habits.js"
node scripts/auckland/canopy-seasons.mjs
node test/vegetation-street-habits.mjs --all
node test/vegetation-attachments.mjs
node test/vegetation-spread.mjs --all
```

Only anonymous raised street crowns at least 7 m tall can change form.
The existing model is deciduous. Use the evergreen broadleaf model for
peaks that ALTO assigns to its high evergreen class with a broadleaf
probability of at least 0.95. Test a model with hanging outer shoots
for narrow deciduous peaks whose height exceeds 1.07 times their
equivalent diameter, deciduous broadleaf probability reaches 0.62 and
gap filling exceeds 13%. Gap filling describes interpolation in the
source segmentation. The precise branch pattern remains an inference.
Neither test identifies a species or moves the base of the trunk.

Test twelve rotations and two clearance fits per alternative, using
the same neighbour masks and split as the width passes. Reject trials
that increase the clearance profile overlap at an edge by more than
2.6 cm, or exceed 35 cm of total penetration at any one edge. This
uses the worker's approximate angular profiles. Limit the increase in
training height error to 2% and allow at most one additional missed
cell in either training or confirmation. Rank surviving trials by
training footprint and height error with a penalty for overlap.
The final fifth of the cells is reserved for reporting.

Prefer the existing width when any trial passes. If no trial passes
and the tree did not already receive a width correction, also test
0.9, 0.8 and 0.7 of the current spread. Bound these contractions by
the segmented diameter as in the previous pass. For a narrower trial
both training height and footprint must improve.

The recorded run retained 310 evergreen and 146 hanging crowns across
323 named roads. Of those, 129 needed a narrower fit. On the reserved
cells footprint disagreements fell from 2,451 to 1,982. Pooled
intersection over union rose from 0.674 to 0.715. The observations
share a survey and cover these selected crowns only. The eight-byte
records include the original stem signature, form, chosen orientation
and width. The regional calendar checks that signature
before assigning the evergreen family. Regenerate `seasons.bin` after
updating the packed forms or the underlying street layout.

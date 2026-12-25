# Distinguishing a low roof junction from a chimney

A hip end can satisfy the 2024 summit detector when the ridge falls
away quickly in two directions. The 90 by 70 cm rectangle in these
domestic records is a default fitting size. On a group of small summits
the 1 m source grid follows the roof and the aerial photo shows no
strong local contrast. The walking and packed meshes omit the suggested
shaft and attachments at 1,666 such points on 374 sheets. No recorded
plan, local summit or solar exclusion changes.
On this set the previous walking model drew 954 broad stacks with 218
attached aerials and 712 narrow flues. The earlier skyline drew 1,652
boxes, with the remaining 14 already rejected by its support test.

## Scope and selection

Start with the ordinary detached dwellings in the [stack
review](stack-survey.md), including signed plan IDs. Exclude identified
plan exceptions, linked panels, complex or corrected roofs, registered
surveys and all [directly observed summit sites](stack-covers.md).
Require a single 9 by 7 decimetre return of the original form. The review
covered 72,372 positions. Of these, 22,296 had all of the following.

* The proposed fitting is at least 2.07 m inside the footprint.
* Its estimated rise is at most 1.30 m.
* The local aerial offset from `flightSlope` has confidence at least 0.53.

Find the highest 1 m surface cell in the immediate 3 by 3 grid.
It must be within 45 cm of the fitted roof there (evaluated at the
proposed shaft). Its height excess must be below 16 cm over the highest
of its eight neighbours, 46 cm over their median and 82 cm over their
lowest. On the next square ring of 16 cells the corresponding limits
for the highest and lowest are 58 cm and 1.55 m. This leaves 6,200.

Project the proposed summit into the viewer's 60 cm ortho using roof
height relative to the building datum. On the 8-bit scale the 1.62 m
disc needs brightness above 53 and below 232, range below 40 and no
leaf-like green. Exclude a pixel at least 9 units brighter or darker
than all eight neighbours within the central 5 by 5. This gives 1,717
candidates before looking at the individual laser returns and finer
imagery.

## Review

The dense check uses first and later echoes from the 2024 flights,
excluding ground and noise. Require three or more first returns in
the 96 by 75 cm cap, at least 16 samples within 1.10 m and at least 20
from 1.22 to 1.97 m. Compare the highest inner point to the fitted
roof, the 97th percentile of the outer ring and the 87th percentile
of the inner disc. Investigate excess above 56, 78 and 43 cm respectively.

A first group of 25 cached 1:1,000 tiles informed the brightness and
height bounds. Of its 984 well-sampled roofs, 382 met the scope and
29 passed both tests. No excess triggered. On the separate 50 tiles,
1,797 were well sampled, 634 met the scope and 37 passed both tests.
Of these, 34 passed the dense check. Two had a 57 cm difference to
the fitted roof and one contained a 2.55 m return. The final list
excludes all three. The counts above are before these exclusions.

Among other fine-image controls, 317 complete 4.35 m crops at 15 cm
were held outside threshold selection. In 42 the translation, nearby
shadows or small bright marks made the summit ambiguous. Keep these
and six more ambiguities from the initial fine-image review. This leaves
27 and 34 retained sites with a usable pulse check in the initial and
reserved groups, respectively. Most locations lack that extra check.

This test can miss a thin antenna, a small flue, a subdued shadow or
changed equipment. The grids and point samples have common source
flights, and the fine and coarse photographs are resolutions of the
same orthophotos. Sampling areas depend on cached coverage. These counts
do not establish citywide accuracy.

## Reproduce

From the repository root, use the same `OUTLINES`, `SURVEY`, Node
and Python environment as [stack-survey.md](stack-survey.md). The
site does not run this scan on load. Replay the original scan at
revision `6bcc79da`. Four retained bare summits acquired new pitch
signatures in the [opposing-slope review](roof-opposed.md). Another such summit
on sheet `5_10` acquired a new fitted roof at revision `874f17c6`.
At building 4102198 the original 90 × 70 cm probe, plan and base are
unchanged. At (991.0, 180.5) m within its sheet, support increased from
17.558 to 17.665 m. Repeating the selection on the same 2024 grid gave
2 mm height excess and a brightness range of 37.37. Both still pass.
For a current comparison, re-evaluate those five signatures at the
recorded summit coordinates with `stackStamp` on the updated rows.

```sh
work=screens/ridge-review
mkdir -p "$work"
node scripts/auckland/stack-sites.mjs "$OUTLINES" --mapped --summits > "$work/plans.jsonl"
python3 scripts/auckland/stack-ridges.py "$work/plans.jsonl" "$SURVEY" \
  --report "$work/report.jsonl" --output "$work/junctions.js"
cmp "$work/junctions.js" src/auckland/architecture-stack-ridges.js
node test/stack-ridges.mjs --mesh
node test/stack-covers.mjs
node test/stack-survey.mjs --mesh
node test/architecture-roofs.mjs
```

A changed envelope, position, rise, plan or owner must invalidate a
record. Other active surveys may also change the candidate pool.
The tests cover all signed sites, each walking level and packed support,
and check unrelated positions in the same sheets.

For the optional dense audit, add laspy, lazrs and SciPy. Set `CLOUD`
to a directory of classified Auckland 2024 point tiles named as in
the stack review. Use this order to reproduce the one-in-three split.

```sh
set --
for stem in \
  BA31_3649 BA31_3849 BA31_4750 BA32_4303 BA32_4221 BA31_3750 BA31_3548 BA32_4532 \
  BA32_4335 BA32_4333 BA32_4248 BA32_4205 BA32_4301 BA32_4435 BA31_3049 BB31_4946 \
  BB32_1527 BA31_3525 BA31_3742 AZ31_1736 BA32_4247 BB32_1127 BB31_4947 BA31_4125 \
  BA32_2202 BB31_4945 BA31_3632 BA32_4918 BB32_0218 BA31_4433 BA31_4238 BA32_4249 \
  BA31_2122 AZ31_4936 BB32_0408 BA31_3250 BB32_0108 BA31_4326 BB32_1327 BA31_3722 \
  AZ31_4942 AZ31_4941 AZ31_5033 BA32_3806 BA32_3615 BB32_1731 BB31_3442 BB32_0313 \
  BA32_4336 BB32_2141 BB32_0615 BB32_0627 BA31_2832 BB32_2231 BB32_0531 BA31_4931 \
  BB32_1322 BA32_3007 BB33_0903 AZ31_0110 BA31_3631 BB32_0726 BA31_4428 BB32_0631 \
  BA32_3711 BB32_0630 BB32_0632 BA31_2735 BB31_4840 BA32_4218 BA32_4706 BA31_2734 \
  BA31_3119 BB32_2637 BA31_2131
do
  set -- "$@" "$CLOUD/$stem.laz"
done
python3 scripts/auckland/stack-returns.py "$work/plans.jsonl" "$@" > "$work/raw.jsonl"
python3 scripts/auckland/stack-returns.py --check "$work/report.jsonl" "$work/raw.jsonl"
```

## Sources

The [source credits](../../public/credits.txt) list NZ Building Outlines
© LINZ, Auckland Council 2024–25 urban imagery by Aerial Surveys,
the Auckland 2024 surface model and both Auckland 2024 point clouds
by Woolpert, sourced via LINZ and OpenTopography under CC BY 4.0.
Building classes include © OpenStreetMap contributors. The derived
records in `architecture-stack-ridges.js` are available under ODbL 1.0.

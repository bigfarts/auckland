# Finding opposite slopes on intersecting roofs

This pass registers 998 positive-ID homes on 409 Auckland map sheets.
Of these, 914 have more than four plan corners and 103 have an upper
floor. A first measured ridge replaces an inferred roof on 82 homes.
The others already had some pitch information. 449 single ridges now
have more than one run. The released rows have 124 single, 569 double,
276 triple and 29 four-ridge profiles. The crest changes on 978 houses
and the eave on 429. Exactly 15 profiles use fewer ridges than before.

## Evidence and scope

Start with the viewer at `6bcc79da` and its [outline audit](outline-audit.md).
Use the [2024 NZTM surface and ground models](street-surveys.md),
Auckland Council 2024–25 orthophotography and the two 2024 point clouds
[part 1](https://doi.org/10.5069/G9HH6H8T) and
[part 2](https://doi.org/10.5069/G9M906V9). Use the current scripts with
the original audit's `bad.json` and `empty.json`. The inventory and
registration scripts turn off their own newly added profiles during
replay. The earlier [connected](roof-connected.md) and
[maximum-cell](roof-cell-max.md) registrations keep precedence.

The inventory retained 298,518 candidate rows on 2,933 sheets.
The [solver](roof-opposed.cpp) uses the same projected plan, eave and
overhang conventions as [the first search](roof-connected.cpp). It
collects pairs of intercept peaks at opposite slopes along both plan
axes, with observations on both sides of each proposed ridge. It then
solves for the two hip ends separately and refines up to four runs
in the decimetre representation the viewer actually draws. Its robust
loss limits the influence of an isolated high return. A missing plan
edge, extensive foliage, split levels or uneven sampling can still
prevent a reliable fit.

Use local metre cells with `(column + 3 * row) % 5` equal to 0–2 for
fitting, 3 for checks and 4 for reporting. The last group contributes
counts and data availability to eligibility. Its heights are withheld
from the fit and comparison gates. Of 6,359 proposed fits, 3,892 passed
the image and height checks. A new registration must match the existing
walking plan and the packed skyline geometry, preserve the entry and
steps, clear doors and garage openings, and keep rooftop fittings
supported. Mean absolute differences at guard cells must improve by
at least 4.1 cm and finish at or below 24.4 cm in **both** meshes. The
comparison uses the real triangulated surfaces, including flashings.

Five recorded fitting locations retain their plan and coordinates. Their
support heights moved by 2.4–34.3 cm. Each change above 11.5 cm passed
the local survey check around the fitting. The following signatures were
recomputed with `stackStamp` at the original projected positions on the
updated rows. All five former signatures match the previous shells.

| LINZ ID | Record | Previous | Current |
|---|---|---:|---:|
| 3651087 | Bare junction | 2764695582 | 4130178841 |
| 3699515 | Aerial | 1895965003 | 2781954043 |
| 3978636 | Bare junction | 330454216 | 1045115845 |
| 3756652 | Bare junction | 2942409536 | 1734274767 |
| 4139052 | Bare junction | 1821586167 | 1169876644 |

## Results and limits

Mean absolute vertical difference in centimetres on the same samples
before and after the change. Each row uses its own indicated weighting.

| Source | Houses | Samples | Walk before | Walk after | Skyline before | Skyline after |
|---|---:|---:|---:|---:|---:|---:|
| Reserved cell centres | 998 | 29,291 | 22.82 | 9.94 | 22.13 | 9.73 |
| Individual building returns | 48 | 17,131 | 26.69 | 16.26 | 26.17 | 15.92 |
| Occupied half-metre cells, equally weighted | 48 | 5,564 | 27.16 | 16.80 | 26.69 | 16.45 |

An initial check on 997 roofs exposed two unpaired skyline rays.
A long edge opposite several shorter ones can open when rounded to
the nearest 1/32 m. The shared replacement mesh now splits at those
corners before packing. Repeating the same gates admitted one previously
uncovered roof. Both meshes now cover every reported ray. No house was
removed on the basis of the reporting sample. The gap correction used
the initial coverage results, so this is a repeat test of that change.

No accepted plan worsened against the reserved grid on average. The
individual returns did worsen on three sites. The walking mean rose
by about 0.1 cm for 4087029, 2.4 cm for 4087260 and 6.6 cm for 4113662.
A cell height can represent a high return away from the centre on a
slope. Small fixtures also affect individual returns. The 48 homes
depend on available point-cloud tiles. These data share acquisition
flights with the grid. The results measure roof agreement at selected
positions and cannot certify every edge, facade or present condition.

## Reproduce

Use the dependencies and file naming in [roof-connected.md](roof-connected.md).
Set `SURVEY` to the raster directory, `OUTLINES` to the audit and
`LAS` to a directory of the listed LAZ files.

```sh
work=$(mktemp -d)
set --
for tile in AZ31_1736 AZ31_4936 AZ31_4942 BA31_2832 BA31_3525 BA31_3548 \
            BA31_3632 BA31_3649 BA31_3742 BA31_3750 BA31_3849 BA31_4238 \
            BA31_4428 BA31_4750 BA32_2202 BA32_3806 BA32_4205 BA32_4218 \
            BA32_4247 BA32_4248 BA32_4333 BA32_4532 BA32_4706 BB31_3442 \
            BB31_4946 BB32_0108 BB32_0218 BB32_0531 BB32_0615 BB32_0726 \
            BB32_1127 BB32_1322
do
  set -- "$@" "$LAS/$tile.laz"
done
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --opposed | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-connected.py "$work/plans.gz" "$SURVEY/dsm" "$SURVEY/dem" "$work/fit.jsonl" --opposed
python3 -B scripts/auckland/roof-connected-check.py "$work/fit.jsonl" "$SURVEY/dsm" "$SURVEY/dem" "$work/checked.jsonl" "$work/control.gz" "$work/final.gz"
node scripts/auckland/roof-connected-pack.mjs "$work/checked.jsonl" "$work/control.gz" "$work/page.js" "$work/selection.json" --opposed
cmp "$work/page.js" src/auckland/architecture-opposed-data.js
python3 -B scripts/auckland/roof-connected-returns.py "$work/plans.gz" "$work/selection.json" "$work/laser.gz" "$@"
node scripts/auckland/roof-connected-report.mjs "$work/checked.jsonl" "$work/final.gz" "$work/laser.gz" "$work/blind.json" --opposed
python3 -B test/architecture-connected.py --opposed "$work"
node test/architecture-primary.mjs --opposed --mesh
node test/roof-joins.mjs
node test/stack-covers.mjs
node test/stack-ridges.mjs --mesh
```

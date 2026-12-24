# Single-slope dwellings

The Auckland 2024 surface survey resolves a shallow continuous fall on
some homes where a low height range had produced a flat roof. A second
case is a shallow gable whose opposite pitch is absent from the data.
These records preserve the building's outline, base, floor count and
opening positions. They do not supply facade photographs or new fixtures.

## Source and reproduction

Use the 198 full or masked 1 m DSM sheets from
[street-surveys.py](street-surveys.py) and [its manifest](street-surveys.json).
These are LINZ Auckland 2024 Parts 1 and 2 on the NZTM2000 grid, with
heights in metres NZVD2016. See [source links and licence](roof-primary.md#inputs)
and [credits](../../public/credits.txt). Use NumPy, Shapely 2 and Rasterio.
Run from the repository root with `WORK` set to a scratch directory
outside the published data. Skip the first command if the surveys are cached.

```sh
python scripts/auckland/street-surveys.py "$WORK" --layers dsm
node scripts/auckland/roof-mono-rows.mjs > "$WORK/plans.jsonl"
python scripts/auckland/roof-mono.py "$WORK/plans.jsonl" "$WORK/dsm" "$WORK/fits.jsonl"
node scripts/auckland/roof-mono-pack.mjs "$WORK/fits.jsonl" "$WORK/mono.js" "$WORK/check.json"
cmp "$WORK/mono.js" src/auckland/architecture-mono-data.js
node test/architecture-primary.mjs --mono --mesh
```

The extract clears only this supplement. The prior roof, eave, plan,
surface, fitting and historical surveys retain precedence. Of 85,469
eligible plans, 85,427 fell on the grid and 55,815 had a valid interior
in the 60–560 m² plan range. Exclude missing data, small samples and
footprints crossing the edge of a source sheet.

## Acceptance

Fit one plane over the footprint inset by 62 cm. The lattice index is
`(x + 3*z) mod 5` using integer cell coordinates. Fit groups 0–2, use
group 3 to reject proposals and reserve group 4 solely for reporting.
The split tests different pixels of the same survey. Nearby cells may
share source pulses. It cannot establish current conditions at the house.

Reject a slope unless at least 65% of perimeter length agrees with its
axes within about 6.4°. Require 0.68–6.44 m of measured fall, plausible
eaves for the existing floor count, and low residuals on both sides of
both axes. On both fit and guard cells the quantized roof must reduce
raw mean absolute error by at least 10.2 cm and 41%, in addition to
outlier and capped-error limits. Check for an elevation drop outside
the building using a 0.93–2 m collar. Reject a proposal that displaces
an existing registered skyline span or alters the entry, garage or
landing. Check uphill clearance against terrain at wall ends and centres.

The stored single plane uses bit 7 in the profile code. Its crest is
just beyond the high edge and both end cuts are outside the ring.
Consequently only the measured face intersects the building. The
walking decoder checks the original roof stamp. The far decoder
independently checks the position stream from the AKV2 archive.
The mesh test checks all plan corners against the explicit slope, the
active packed geometry against the street plane, and every opening and
walking detail level.

## Measured result

344 candidates passed the plan, surface and collar checks. Access and
clearance checks rejected 60 more. The 284 registrations on 238 pages
replace 279 inferred flats and five gables. They cover 256 one-storey,
26 two-storey and two three-storey dwellings.

| Sample | Cells | Previous mean absolute error | New mean absolute error |
| --- | ---: | ---: | ---: |
| Fit | 17,557 | 22.25 cm | 3.94 cm |
| Guard | 5,859 | 22.11 cm | 3.83 cm |
| Withheld | 5,899 | 22.68 cm | 4.48 cm |

All 284 improve on mean withheld error. Individual mismatches remain.
43 withheld cells miss by more than 30 cm, including an extreme 7.56 m
residual. The profile describes a roof plane, so the comparison also
includes any trees, fixtures and unresolved edges in the surface model.

An optional dense check uses laspy with LAZ support and SciPy, plus
four [2024 point cloud tiles](roof-primary.md#inputs) named as below.
These are separate measurements of detail from the same flight campaign.
They did not enter the fit or choose the published profiles.

```sh
python scripts/auckland/roof-primary-control.py "$WORK/plans.jsonl" "$WORK/fits.jsonl" \
  "$POINTS/BA31_2734.laz" "$POINTS/BA31_4238.laz" \
  "$POINTS/BA32_4249.laz" "$POINTS/BB32_0531.laz" \
  --refine --output "$WORK/check-cloud.jsonl"
cmp "$WORK/fits.jsonl" "$WORK/check-cloud.jsonl"
```

All 11 covered proposals improve on both raw and equal-area errors
from classified single building returns outside the withheld lattice.
Eight pass the additional registration checks. For these eight,
5,759 returns have mean absolute errors of 28.2 cm before and 13.6 cm
after. The sample is too small to extrapolate these figures citywide.

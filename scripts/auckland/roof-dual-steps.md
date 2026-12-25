# Distinct roof levels confirmed in two surveys

This pass replaces a single estimated roof with separate upper and lower
roofs at 264 homes across 186 sheets. The [table](../../src/auckland/architecture-dual-steps.js)
uses 34,458 bytes and loads through `architecture-stepped-plan.js`
separately from the earlier [grade survey](roof-storey.md). Each new
record is tied to the source building plan. The median height step is
2.43 m. There are 246 two-part roofs, 18 three-part roofs and 397 shared
edges. The review retains 264 door positions and 53 garages.

## Selection and checks

1. Read the same LINZ building outlines as the walk. The inventory covers
   276,619 eligible plans on 2,922 sheets. Sample 1 m centres at least
   55 cm inside the ring. Look for a rise over 1.48 m between nearby
   points. Of 129,713 potential changes, 106,068 have clear enough aerial
   coverage. A colour screen rejects obvious foliage and very dark areas.
2. Match the 2024 surface and ground with Auckland North 2016–2018 or
   Auckland South 2016–2017 using NZTM2000 and NZVD2016. Require 73.5%
   of the interior to agree within 23.5 cm and at least 67% to be both
   stable and clear. This leaves 64,663 cases. The rectilinear solver
   recognises 49,684 and proposes 1,272 corrections. Requiring a gain
   against both surveys leaves 980.
3. Group cells by (column + 3 × row) modulo five. Groups 0–2 fit the
   roof planes. Group 3 checks their slopes. Retain group 4 for the
   geometry comparison, including unstable cells. Screening, overall
   improvement criteria and acceptance use some of the same evidence.
   These figures measure the selected homes. They cannot predict errors
   across all of Auckland.
4. Where raw returns are available, check the roof against class 6
   single returns at least 53 cm inside the ring, outside group 4.
   Of 54 plans with coverage, two lacked complete previous geometry.
   Of 52 with complete comparisons, 14 failed the point check. Seven
   with raw returns passed every gate. The returns come from the same
   flight as the recent grid, so they measure interpolation and surface
   agreement. They cannot establish later alterations.
5. Replay the emitted roof triangles at walking and distant detail.
   Reject conflicts with ground heights, upper and lower wall fit,
   headroom, access, roof fittings, coverage and ridge height.
   Keep the previous choice wherever a check fails.

Mean absolute vertical error at the retained sites follows. The first
two rows sample the emitted meshes. The last two evaluate the fitted
planes against the complete interior.

| Measurements | Count | Walk before → after | Distant before → after |
| --- | ---: | ---: | ---: |
| Reserved 2024 grid | 9,129 | 47.67 → 19.02 cm | 47.89 → 19.03 cm |
| Laser samples at seven homes | 10,295 | 56.21 → 24.13 cm | 56.34 → 24.02 cm |
| Full 2024 grid | 45,637 | 48.84 → 19.60 cm | — |
| Full earlier grid | 45,637 | 54.34 → 26.02 cm | — |

Also recheck ground passages below upper floors. Plans 4100523 and
4101315 retain their measured spans after updating the roof fingerprints.
Their oblique returns on BB32_0631 still reach ground under the projections.
These measurements do not locate windows or establish cladding, porches
or interior floor layouts.

## Reproduce

Prepare OUTLINES using the [outline audit](outline-audit.md), SURVEY with
the recent `dsm` and `dem` tiles and OLD with the two historical directories
`old0` and `old1` described in [recent roofs](recent-roofs.md). LAS contains
the 2024 point tiles under the [short tile names](garage-roofs.md#sources).
Use the checked-in aerial tiles, Node, NumPy, SciPy, Shapely 2, Rasterio, Pillow,
laspy and lazrs. Run at the project root with a fresh scratch directory.

```sh
work=$(mktemp -d)
export PYTHONPATH="$PWD/scripts/auckland"
node scripts/auckland/roof-wing-rows.mjs "$OUTLINES" --changes | gzip -1 > "$work/plans.gz"
python3 -B scripts/auckland/roof-dual-grid.py "$work/plans.gz" "$SURVEY" "$OLD" "$work/pairs.gz"
set --
for tile in AZ31_4936 BA31_3631 BA31_3649 BA31_3742 BA31_3750 \
    BA31_4032 BA31_4141 BA31_4349 BA31_4637 BA31_4645 \
    BA31_4737 BA31_4750 BA32_3615 BA32_3711 BA32_3718 \
    BA32_4015 BA32_4205 BA32_4218 BA32_4248 BA32_4301 \
    BA32_4333 BA32_4335 BA32_4435 BA32_4532 BA32_4610 \
    BA32_4709 BB32_0531 BB32_0631 BB32_0632 BB32_0721 \
    BB32_1127 BB32_1731 BB32_1843 BB32_2036 BB32_2141
do
    set -- "$@" "$LAS/$tile.laz"
done
python3 -B scripts/auckland/roof-dual-steps.py --jobs 3 "$work/pairs.gz" "$work/fits.jsonl" "$work/check.gz" "$work/dense.gz" "$@"
node scripts/auckland/roof-storey-pack.mjs "$work/fits.jsonl" "$work/check.gz" "$work/dense.gz" "$work/dual.js" "$work/report.json" --changes
cmp "$work/dual.js" src/auckland/architecture-dual-steps.js
python3 -B test/architecture-dual-steps.py "$work/pairs.gz" "$work/fits.jsonl" "$work/check.gz" "$work/dense.gz" "$work/report.json"
node test/architecture-stepped.mjs --mesh
node test/balcony-ground.mjs --all
```

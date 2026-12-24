# Fitting pitched roofs in the Auckland archive

The first roof pass often has enough information to locate a ridge but
less evidence for its length or the wall height. A tree or neighbouring
gable can also corrupt the high part of an otherwise usable profile. This
offline supplement fits the two sides of a ridge together, including
intersecting ridges. Dwellings without sufficiently consistent measurements
retain their previous geometry. The browser loads only the accepted
geometry and the compact checks needed to recognize its original surveys.

## Inputs

Use the LINZ [2024 Auckland Part 1 surface
model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json),
[Part 2 surface model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-2_2024/dsm_1m/2193/collection.json)
and the [2024 Auckland Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T).
Files are classified in metres on NZTM2000 with elevations in NZVD2016.
The CC BY 4.0 attribution is in [credits](../../public/credits.txt).
The check uses extra returns from the same survey campaign.

Use the following complete 1 m DSM sheets from Part 1. Each standard filename ends in
`_10000_INDEX.tiff`, for example `BA31_10000_0205.tiff`.

| Sheet | Indices |
| --- | --- |
| BA31 | 0205, 0305, 0403, 0405, 0504, 0505 |
| BA32 | 0301, 0501, 0502, 0503 |
| BB32 | 0102, 0103, 0203 |

Use LAZ tiles BA31 3250, 3548 and 4931, with BA32 2202. Rename the
OpenTopography files so that `CL2_BA31_2024_1000_3250.laz` becomes
`BA31_3250.laz`, and so on. Reserve BB32 0627 for the optional check.
Put the four control point tiles BA31 3119, 4238, 4750 and BA32 4303 in
their own directory, using the same naming scheme. They are separate
from the four fitting tiles. Keep source files
and intermediate reports outside the published application.

The [additional block list](roof-primary-blocks.json) records the exact
181 partial files in 168 further 4.8 km by 7.2 km grid cells. Each entry
identifies the sheet key, survey part and row-major tile numbers in the
full-resolution TIFF. Selection is based on occupied blocks across all
eligible footprints. The first 30 groups are prioritized by dwelling
count per source byte. Remaining blocks are prioritized by the number
of intersecting plans per compressed byte. This list adds 134,590
plans whose bounding boxes are completely covered. A plan intersecting
missing data is excluded from this pass.

The optional fetch command reads about 1.45 GB and requires Requests.
The reader matches native pixel values from the selected 512 m blocks
and supplies NoData elsewhere. Where two source files overlap, Part 1
has precedence. The fit can instead read your own full source COGs
stored under `BLOCKS` as `SHEET_10000_INDEX-PART.tiff`, for example
`AZ31_10000_0504-1.tiff`. The original block list still applies.

## Rebuild the original profiles

Run in the project root with Node, Python, NumPy, Rasterio, SciPy,
laspy with lazrs, Shapely and a C++17 compiler available. Both Node passes clear
the previous output in their own process. The source survey files remain
unchanged. Set `SRC` to the complete files directory, `BLOCKS` to the
supplementary cache, `CONTROL` to the four control tiles and `OUT`
to a scratch directory. Skip the first
command with a populated cache.

```sh
python3 -B scripts/auckland/roof_primary_blocks.py --fetch "$BLOCKS"
node scripts/auckland/roof-primary-rows.mjs > "$OUT"/houses.jsonl
python3 -B scripts/auckland/roof-primary.py "$OUT"/houses.jsonl \
  "$SRC"/*.tiff "$SRC"/BA31_*.laz "$SRC"/BA32_*.laz \
  --blocks "$BLOCKS" --output "$OUT"/fits.jsonl
python3 -B scripts/auckland/roof-primary-control.py "$OUT"/houses.jsonl \
  "$OUT"/fits.jsonl "$CONTROL"/*.laz --output "$OUT"/verified.jsonl
node scripts/auckland/roof-primary-pack.mjs "$OUT"/verified.jsonl \
  "$OUT"/architecture-primary-data.js "$OUT"/sites.json
cmp "$OUT"/architecture-primary-data.js src/auckland/architecture-primary-data.js
python3 -B test/architecture-primary-blocks.py "$SRC"/BA31_10000_0405.tiff
python3 -B test/architecture-primary-control.py
node test/architecture-primary.mjs --mesh
```

For the optional dense check, keep the check file
outside the inputs used by the fitter.

```sh
python3 -B test/architecture-primary.py "$OUT"/houses.jsonl \
  "$OUT"/sites.json "$SRC"/BB32_0627.laz
```

## Original evidence and limits

The fitter excludes holes, roof fixtures, corrections to existing hip
ends, separately measured tiers and heritage geometry with its own survey.
It clips laser samples to the actual ring, insets by 49 cm and assigns
metre bins to three groups for fitting, one for acceptance and one for
evaluation. Single returns classified as buildings take priority on
complete point tiles. This helps separate overhanging foliage from roof
surfaces. The five groups are interleaved, so nearby observations can
remain correlated.

Each plane pair needs witnesses on both sides and near the crest. The
fit tries the original survey hypotheses plus peaks in the distribution
of opposed planes. It refines the actual decimetre and percent-slope
parameters used in the browser. The comparison includes the existing
dominant-eave fallback, low-wall clamp, fascia drop and previously
measured profiles. The packer skips conflicting equipment, altered
entrances, garages or steps, and any unmatched historical skyline span.
The skyline checks the old vertex stream independently of the live
building record. The geometry tests also run the walking meshes at
three levels of detail and check the entire roof area and door clearance.
The packer rejects openings with less than 1.93 m of clearance at the
centre or either edge.

Before the dense check, the two passes identified 1,305 and 916
profiles. Of the 2,218 DSM fits, four had higher mean error on their
reserved surface cells. This motivated an additional check using the
original class 6 single returns. These come from the same acquisition,
so their coverage and errors can be correlated with the DSM.

All 13 eligible candidates covered by the four control tiles were
checked. The gate excludes the reserved metre bins, requires support
across the footprint and compares the original and revised errors
both by point count and by occupied half-metre square. An increase
over 4 cm in both means, with a majority of squares worse, retains
the old registration. One candidate failed. In the 679 qualifying
points, its old roof averaged 13.4 cm error and its proposal 23.7 cm.
The other three flagged roofs had better whole-footprint agreement.

The final 624 pages contain 189 newly measured pitched roofs and 2,031
adjustments. Mean absolute vertical error on 65,059 reserved cells across
2,217 DSM fits fell from 28.7 to 17.0 cm. Three homes remain worse on
their reserved cells. The largest increase was 13.5 cm for one home.

Three direct fits improved from 2.64 m to 47 cm across 938 withheld
single returns. This small sample includes one particularly high
tree-contaminated profile. On the separate BB32 0627 check, all four
intersecting DSM fits improved, from 30.7 to 16.3 cm across 3,469
returns. These figures apply only to accepted profiles. The survey
does not establish wall colours, window layouts or construction dates.

## Further refinement across the region

The second table preserves the original 2,220 registrations. It starts
with the 198 full or partial 1 m DSM sheets in the
[shared survey manifest](street-surveys.md). A missing pixel in the
plan bounds excludes the building. The refinement uses only surface
tiles and the existing terrain in the walking viewer. Keep the control
LAZs separate as above. Set `SURVEY` to a directory for the shared
cache. The first command can be skipped with a populated cache.

```sh
python3 -B scripts/auckland/street-surveys.py "$SURVEY" --layers dsm
node scripts/auckland/roof-primary-rows.mjs --refine > "$OUT"/plans.jsonl
python3 -B scripts/auckland/roof-primary.py "$OUT"/plans.jsonl \
  "$SURVEY"/dsm/*.tiff --refine --output "$OUT"/refined.jsonl
python3 -B scripts/auckland/roof-primary-control.py "$OUT"/plans.jsonl \
  "$OUT"/refined.jsonl "$CONTROL"/*.laz --refine --output "$OUT"/checked.jsonl
node scripts/auckland/roof-primary-pack.mjs "$OUT"/checked.jsonl \
  "$OUT"/architecture-profile-data.js "$OUT"/registered.json --refine
cmp "$OUT"/architecture-profile-data.js src/auckland/architecture-profile-data.js
python3 -B test/architecture-profile.py
python3 -B test/architecture-primary-control.py
python3 -B test/architecture-profile-report.py "$OUT"/checked.jsonl "$OUT"/registered.json
python3 -B test/architecture-primary.py "$OUT"/plans.jsonl \
  "$OUT"/registered.json "$SRC"/BB32_0627.laz
node test/architecture-primary.mjs --mesh
```

For a previously measured house, start from its fitted planes and keep
the existing axis. Jointly adjust eave height, pitch, crest, ridge ends
and offset on the exact grid stored by the browser. The cheaper search
can consider smaller initial discrepancies than the original two-wing
search. All final whole-profile acceptance checks still apply. The new
checks also require separate agreement at the perimeter and crest, an
improvement over 5 cm across at least 55% of non-reserved cells and
local support for moving each ridge end. The inventory includes some
previously undersized walls. Whole profiles need at least 2.4 m of wall
per recorded storey. No storey count is rewritten.

A second, local test can change one endpoint of an already measured
ridge while preserving all other parameters. It fits the affected cells
against both the archived height and a local offset estimated on
unchanged slopes. It requires agreement in a separate acceptance group.
Lengthening a ridge needs stronger support, since a tree can look like a
taller roof. The dense control check for both kinds of change requires
improvement by point count and by occupied half-metre cell. It retained
one original roof. All 52 registered profiles with dense controls
improved across 61,395 qualifying single returns.

The packer rejects any conflict with an existing skyline change. It
checks new low eaves against street grade and tests the entrance and
garage at their centres and edges. It stores each accepted profile
once in a page-local binary record. The tests locate its actual indexed
vertices in the decoded skyline and compare their heights with the
walking roof to 5 cm including position quantisation.

The new table contains 19,000 additional homes on 1,601 pages. This
includes 54 first fits. The two tables together cover 21,220 homes on
1,635 pages. These are supplements to the existing roof survey.

| Added profiles | Homes | Reserved cells | Previous MAE | Updated MAE | Homes worse |
| --- | ---: | ---: | ---: | ---: | ---: |
| Whole profile | 18,817 | 483,916 | 19.21 cm | 8.63 cm | 6 |
| Local end only | 183 | 7,384 | 32.51 cm | 30.93 cm | 34 |
| Combined | 19,000 | 491,300 | 19.41 cm | 8.96 cm | 40 |

MAE measures mean absolute vertical error. One local result tied.
The largest increases per home were 1.53 cm for whole profiles and
5.41 cm for local corrections. Over the 591 reserved cells whose local
end moved vertically by more than 2 cm, MAE fell from 44.83 to 25.06 cm.
The reserved errors were computed after fitting and did not decide
which profiles to keep. On BB32 0627, excluded from fitting and the
control gate, all 49 intersecting new profiles improved, from 19.29 cm
to 8.83 cm across 44,039 class 6 single returns. The DSM and point
checks share a survey acquisition. Neither measures an interior floor
layout, and the results describe only the accepted roofs.

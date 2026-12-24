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
model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json)
and the [2024 Auckland Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T).
Files are classified in metres on NZTM2000 with elevations in NZVD2016.
The CC BY 4.0 attribution is in [credits](../../public/credits.txt).
The check uses extra returns from the same survey campaign.

Use the following 1 m DSM sheets. Each standard filename ends in
`_10000_INDEX.tiff`, for example `BA31_10000_0205.tiff`.

| Sheet | Indices |
| --- | --- |
| BA31 | 0205, 0305, 0403, 0405, 0504, 0505 |
| BA32 | 0301, 0501, 0502, 0503 |
| BB32 | 0102, 0103, 0203 |

Use LAZ tiles BA31 3250, 3548 and 4931, with BA32 2202. Rename the
OpenTopography files so that `CL2_BA31_2024_1000_3250.laz` becomes
`BA31_3250.laz`, and so on. Reserve BB32 0627 for the optional check.
Additional complete DSM or point tiles are accepted. Keep source files
and intermediate reports outside the published application.

## Rebuild

Run in the project root with Node, Python, NumPy, Rasterio, SciPy,
laspy with lazrs, and a C++17 compiler available. Both Node passes clear
the previous output in their own process. The source survey files remain
unchanged. Set `SRC` to the source directory and `OUT` to a scratch directory.

```sh
node scripts/auckland/roof-primary-rows.mjs > "$OUT"/houses.jsonl
python3 -B scripts/auckland/roof-primary.py "$OUT"/houses.jsonl \
  "$SRC"/*.tiff "$SRC"/BA31_*.laz "$SRC"/BA32_*.laz --output "$OUT"/fits.jsonl
node scripts/auckland/roof-primary-pack.mjs "$OUT"/fits.jsonl \
  "$OUT"/architecture-primary-data.js "$OUT"/sites.json
cmp "$OUT"/architecture-primary-data.js src/auckland/architecture-primary-data.js
node test/architecture-primary.mjs --mesh
```

The optional dense check also needs Shapely. The check file must remain
outside the inputs used by the fitter.

```sh
python3 -B test/architecture-primary.py "$OUT"/houses.jsonl \
  "$OUT"/sites.json "$SRC"/BB32_0627.laz
```

## Evidence and limits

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

The resulting 240 pages contain 102 new measured pitched roofs and
1,203 adjustments to existing profiles. Among 1,302 DSM fits, mean
absolute vertical error on 36,999 withheld cells fell from 28.5 to
16.9 cm. Three houses had higher error on the reserved cells.
Three direct fits improved from 2.64 m to 47 cm across 938 withheld
single returns. This small sample includes one particularly high
tree-contaminated profile. On the separate BB32 0627 check, all four
intersecting DSM fits improved, from 30.7 to 16.3 cm across 3,469
returns. These figures apply only to accepted profiles. The survey
does not establish wall colours, window layouts or construction dates.

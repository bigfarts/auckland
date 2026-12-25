# Restoring private walks and driveways after plan corrections

An old approach survey stored each owner as an array index on a 1.2 km sheet. Retiring even one obsolete building could silently disable the observations for later rows. The signatures prevented a misplaced crossing, but the viewer then fell back to a generic entrance.

The three tables now use the full signed six-byte building ID. The original four-byte signature still checks the outline, road alignment, gate and approach. A two-byte reading follows for paving and vehicle records. The [reader](../../src/auckland/streetscape-observations.js) binds a record to a unique owner after all plan edits and caches it on the sheet. It supports compound negative OSM references. A duplicated or absent owner and an invalidated plan cannot receive the original observation.

## Publication audit

The migration read each original record using the district code from its publication. This includes all earlier building removals, replacements and geometry changes up to that release. It compared the recovered owner with the corrected sheets. It did not search by nearby street or address.

* Of the 3,212 vehicle records from `dd6b5737`, 539 had displaced or missing indices. In the corrected viewer, 499 displaced records passed the original approach checks. These recover 326 grass strips, 90 paved pads, 23 side drives and 60 surface tones. Probes along the restored vehicle approaches checked building and fence clearance. The unavailable outlines 3766466 and 4132008 remain inactive, as do nine changed signatures. The original packets overlapped 37 more recent [side garden](side-gardens.md) or [paving](side-paving.md) records with identical owners and checksums. The current table retains all 37 more recent observations in their own layers and omits those duplicates from the 3,175 primary records.
* All 895 [measured entrance walks](entrance-walks.md) keep their original signatures and geometry. Forty-nine had moved in the archive. At 4078717 on Luton Avenue, the reinstated vehicle pad also restores the correct landing edge. All 101,610 entrance surface probes and 40,130 walking probes pass.
* The [lawn survey](entrance-lawns.md) retained all 1,009 lines. Of these, 114 had moved in the archive and two more were affected by corrected kerbs. All 35,276 walking probes pass. The original thirteen [revised checksums](approach-lawn-revisions.json) are recorded as building ID, original checksum and new checksum. At ten, the restored vehicle survey suppresses an unsupported side drive while the registered pedestrian frame remains unchanged to the original 0.02 mm numerical tolerance. The original 60 cm image and 1 m clearance checks still pass for all ten.
* The two corrected kerbs on Walmsley Road changed the outer endpoint for 4058470 and 4110619. The original threshold coordinates remain within 1 mm and the original walking lines stay within 6 cm laterally. The new extensions of 1.63 m and 2.00 m are on the street side of the modelled parcel margins at 1.97 m and 2.27 m. Preserve the earlier lawn evidence on private ground and let the public footway mask draw over the verge. The original image at 4110619 returned 100% grass in the 15 cm check. These comparisons are registration tolerances, and do not imply that the imagery resolves centimetres.
* At 4161408 on Piako Street the corrected alignment moved the stair about 1.28 m. A new measurement used the frame below in the original `entrance_lawns.py` format. Seventeen of eighteen 60 cm samples were green, none pale mineral. The [LINZ Auckland 2024–25 image](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at 15 cm on sheet `BB32_1000_0625`, block 22, returned 995 per thousand green and zero mineral with `entrance-controls.py --lawn`. The direct walk is through grass. A separate diagonal strip runs away from this axis. The measurement concerns only the direct line.

```json
[9,11,[[4161408,40724977,1621,11621.73892,13452.60239,0.22669,-0.97397,1,0.14046,8.31321,1.23878,-12.52908,14.58442,-12.52908,-2.816,1.397]]]
```

The [paired approach survey](multiple-drives.md) revised three further lawn checksums at 3846183, 4132390 and 4132434. The original pedestrian lines and stairs remain unchanged. Each now has two surveyed vehicle approaches.

Replaying the broader [residential hardstand fit](house-courts.md) with the corrected planner reserved two earlier pedestrian slabs and three restored vehicle approaches. It also protected the grassy strip at 4061381 where a proposed hardstand overlapped a removed side drive. Three newly eligible private areas passed the same fit. Their plans are 3659577, 4182267 and 4141049.

## Replay

Use fresh scratch directories and the original source snapshots. The `Auckland-data` survey sheets are unchanged between the two snapshots and the replay checkout. The extraction needs the original archive code in both directories. The installed viewer does not need that code. Run from the repository root with `WORK` set to an absolute, empty scratch directory.

```sh
mkdir -p "$WORK/drives" "$WORK/foot"
git archive dd6b5737 -- package.json src test/district.mjs test/district-footways.mjs | tar -x -C "$WORK/drives"
git archive adb72713 -- package.json src test/district.mjs test/district-footways.mjs | tar -x -C "$WORK/foot"
for root in "$WORK/drives" "$WORK/foot"
do
  ln -s "$PWD/Auckland-data" "$root/Auckland-data"
  ln -s "$PWD/vendor" "$root/vendor"
done
node scripts/auckland/recover-approaches.mjs "$WORK/drives" "$WORK/foot" "$WORK/replay" --check
node test/approach-identity.mjs
node test/vehicle-crossings.mjs
node test/entrance-walks.mjs
node test/entrance-lawns.mjs
node test/entrance-lawn-borders.mjs
node test/frontage-gates.mjs
node test/side-gardens.mjs
node test/side-paving.mjs
node test/house-courts.mjs
```

The script produces the three replacement tables in the supplied scratch output directory. The current registration scripts also emit the new owner format for future surveys. The migration adds no photographs. These are derived observations under ODbL 1.0, with roads and mapped outlines © OpenStreetMap contributors. Auckland 2024–25 urban imagery © Auckland Council, 2024 DSM and DEM © Regional Software Holdings Limited, NZ Building Outlines and NZ Primary Parcels © Toitū Te Whenua LINZ, all via LINZ under CC BY 4.0. See [credits](../../public/credits.txt).

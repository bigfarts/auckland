# Reopening mapped tennis courts

Six archived 2017 polygons correspond to outdoor playing areas. The
viewer used the ordinary fallback of 3.2 m walls and a 5 m roof. These
old plans have over 99% intersection over union with their source
outlines, but the newer height grid and the painted surfaces contradict
the interpretation as solid buildings. Keep the original outlines and
their metadata in the source sheets.

| Plan | Modified | High cells | Nearby elevated cells | Within 20 cm of grade in tennis boxes | Surface overlap with plan |
|---|---:|---:|---:|---:|---:|
| 4264928 Ostend Domain | 2019 | 1 / 1283 | 326 / 327 | 521 / 521 | 95.8% |
| 4184721 Karaka | 2024 | 0 / 519 | 68 / 68 | 255 / 255 | 94.1% |
| 4067809 Howick | 2019 | 34 / 420 | 190 / 190 | 260 / 261 | 94.6% |
| 3856763 Milford | 2019 | 35 / 413 | 234 / 234 | 250 / 251 | 96.2% |
| 4077232 Whitford | 2024 | 2 / 402 | 271 / 271 | 260 / 260 | 96.8% |
| 3978342 Mission Bay | 2019 | 16 / 404 | 86 / 86 | 260 / 260 | 86.9% |

High cells come from the 2024 outline audit. Require zero stepped
edge pairs in each row, with 62–112 valid pairs per row. In every
case a nearby mapped building retains over 94% of its samples above
1.8 m on the same paired elevation grids. A 1.3 m inset excludes the
building perimeter. All 704 interior cells of the two plans with 2024
modifications are within 20 cm of terrain. Require fewer than three
high cells even before the inset on those two plans. One return on
each of the Howick and Milford playing areas reaches 71 cm and 125 cm
respectively. Neither site is treated as a new volume from one point.
The multiple grid checks use the same survey.

## Photo registration

The [registration file](tennis-pitches.json) stores the source OSM way
and complete prior 18-byte record split into integer fields, with
the way stored once. The corrected frame contains the regional x, z in
metres, length and width in centimetres, then the angle in radians
clockwise from east. Margins use 32 cm units on +u, +v, −u, −v.
Approximate the larger run-off by a rectangle following the visible
edges. Some sides are partly hidden under tree canopies. The last table
column measures the share of the old outline inside the pad including
these margins. The two interior margins at Ostend each extend one
extra 32 cm step under the neighbouring pad to close a narrow grass
seam. See [enclosures](tennis-wire.md) for the perimeter evidence.

* Register service strokes, singles and doubles sidelines and baselines
  from LINZ Auckland 2024–25 7.5 cm imagery on BA33 2905, BB32 2927
  and BA32 4332, 2503, 4836 and 3716. Translate and rotate each
  regulation box to align with the white paint. The tennis centres move
  by 0.43–2.38 m. Keep the same standard line dimensions as the walking
  mesh. The `rgb` triplets record the median interior colour before
  quantisation. Shading, wear and the paint thickness remain estimates.
* For each of nine strokes, test 137 stations on parallel sections up
  to 12 cm from its predicted position. Count a contrast if the average
  of the three channels is over six levels above both shoulders 18 cm
  away. Require one section with contrast at 30% of stations. Applied
  to the old and registered frames, six and 59 of the 63 tennis strokes
  respectively meet this threshold. At least three of four transverse
  and three of five longitudinal strokes must qualify on each court.
  The two plans modified in 2024 require 50% support on every stroke.
  These numbers check agreement with the photos used for registration.
  Shadows and worn lines reduce support, particularly at Milford.
* On the five single-use courts the photographs show the net or its
  shadow. Keep the usual net and collision geometry. At Ostend both
  courts carry white netball markings and no fixed uprights are apparent.
  All 12 additional netball strokes exceed 90% support. All grid cells
  within 1.75 m of the four expected post locations are within 10 cm
  of terrain. Model the open configuration visible in the photographs.
  These observations cannot rule out removable equipment.
* Flag 128 stores markings without fixed equipment. The two sports
  share a netball axis except on the northern court where tennis is
  shifted 90 cm. The upper colour nibble stores this sideways offset in
  15 cm steps. The seven registrations retain the source court record
  size. Repacking requires an exact match with each previous record.

## Replay and checks

Use the dependencies of [open pitches](open-pitches.md). `BASE` is
the original snapshot before the bowling and tennis dispositions.
`BEFORE` points to the original `streetscape-court-survey.js` before
tennis registration. `BASE_AUDIT` contains `empty.json` before these
six plans were removed. `SURVEY` holds the paired DEM and DSM grids.
Use an existing native cache or pass `--download 12000000` for up to
12 MB in public range requests.

```sh
python scripts/auckland/tennis-pitches.py "$BASE_AUDIT/empty.json" "$SURVEY" "$NATIVE" "$BEFORE" "$WORK/courts.js"
cmp "$WORK/courts.js" src/auckland/streetscape-court-survey.js
node scripts/auckland/register-open-pitches.mjs "$BASE" "$WORK"
cmp "$WORK/architecture-pitch-data.js" src/auckland/architecture-pitch-data.js
node test/open-pitches.mjs
node test/sport-courts.mjs --all
CELLS=21_-6,10_25,12_3,0_-8,14_6,6_-1
node scripts/auckland/canopy-changes.mjs --cells="$CELLS" --out="$WORK/trees"
cmp "$WORK/trees/changes.bin" public/assets/groves/changes.bin
cmp "$WORK/trees/seasons.bin" public/assets/groves/seasons.bin
node scripts/auckland/night-lamps.mjs --cells="$CELLS" --output="$WORK/lamps.bin"
cmp "$WORK/lamps.bin" public/assets/light/night-lamps.bin
```

All 1,771 walking probes on the seven tennis courts clear the former
building volumes. Reinsertion blocks 1,761 probes. The remaining ten
are along one side of Whitford's painted box. Tests check both archive
tiers, trees, surveyed fences, access paths, foundations, foreground
fixtures, handoff between mesh levels and light interception. Regenerating
the six canopy, seasonal and night-lamp pages leaves their bytes unchanged.

Auckland LiDAR and aerial imagery © Toitū Te Whenua LINZ, CC BY 4.0.
Court ways and geography © OpenStreetMap contributors, ODbL.
See [credits](../../public/credits.txt).

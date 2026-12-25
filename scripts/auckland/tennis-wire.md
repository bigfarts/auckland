# Surveyed tennis enclosures

Ostend Domain has two adjacent painted tennis and netball courts
inside one enclosure. Karaka has two clear runs of supports on the long
sides. Keep both short ends there open in the model because their
returns and shadows do not resolve individual supports. The other four
[reviewed sites](tennis-pitches.md) have insufficient evidence for this
pass. The court net at Karaka remains in place.

## Evidence and limits

Use the origin midway between the registered pitch centres at Ostend
and the single registered centre at Karaka. Take the first pitch's
bearing as +u and rotate 90 degrees towards +z to get +v. Positions
in [the review](tennis-wire.json) are centimetres. Each run contains
the varying axis (1 for u), fixed coordinate, estimated height, post
stations, an optional shared corner flag and an optional station
for the far end of a header. Openings between uprights measure
101, 106 and 208 cm at Ostend and 105 and 98 cm at Karaka. Leave
them open for walking. The upper frame has an estimated 2.14 m
clearance at Ostend. Moving leaves, latch details, actual gate
state and legal access are outside the scope of this model.

The [Ostend Domain gallery](https://www.yheke.co.nz/waiheke-reserves-clubs/ostend-domain-and-clubhouse/)
by Jordan Eichler shows dark posts, mesh and a denser screen over the
+v side. It also resolves two gates that post shadows alone miss.
Use the [west entry](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Tennis-2-1200x900.webp)
as a visual check on the opening beside the paved landing.

* Trace horizontal post coordinates in the 1200 px
  [far corner](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Tennis-3-1200x900.webp)
  and [island](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Tennis-1200x900.webp)
  views. Fit a linear fractional transform from centimetres along
  a straight row to photo columns on six or more other posts.
  On the −v side, the corner gate projects to 545.5 and 559.2,
  compared with the observed 544 and 557. The double gate on +v
  projects to 725.2 and 797.4, compared with 715 and 786. The
  systematic offset there indicates roughly 30 cm uncertainty in
  placement. Both projected widths agree within two pixels.
  These are manual alignment checks using the same views used to
  locate the gates. No photographs are distributed.

* Fit a plane in the central 20 × 28 m or 20 × 10 m from class 2
  returns. Residuals of ground medians within 52 cm of each proposed
  support are at most 21 cm and 16 cm respectively. The fitted grade
  limits post rise where the coarser terrain includes nearby banks.
  Both terrain resolutions constrain the footings.
* Inspect the paired dark post projections and their regular spacing
  on the native image. The `sun` vector describes estimated shadow
  displacement per metre of height in local axes. Compare the shadow
  line at each reviewed station with the darker of two flanks 18.5 cm
  away. Sample every 4 cm of height in the visible part of the shadow
  from `sections`. Allow ±9 cm along the row in 3 cm steps to account
  for tracing and pixel size. Limit contrast to −3 through +22 in
  mean 8-bit RGB and take the strongest mean. Repeat midway through
  each bay. A station qualifies above one and at least one unit over
  the median mid-bay value. Require a majority on each straight side, pooling segments split by gates.
* Counting shared corners in each relevant run, 45 of 53 Ostend and
  22 of 22 Karaka samples qualify. These are agreement checks on the
  registration image. Several weaker posts on the +v Ostend run and
  the shared corners are interpolated. The +u and −v straight
  shadows at Ostend project about 2.9 m and 2.0 m beyond the fence.
  At Karaka the transverse projection is about 1.3 m. Model a 2.7 m
  mesh based on this scale. Height, hardware and finishes are
  approximate. Thin wires do not give a reliable laser top.
* Four separated high clusters on the Ostend perimeter contain 8,
  9, 8 and 10 returns within 85 cm horizontally and 9–11 m above the
  plane. Use the mean plan position and median height of each. The
  labels are high noise and vegetation. Independent photo evidence is
  therefore required. Search for a narrow shadow over 1.8–12.9 m with
  ±1 m lateral uncertainty and ±0.07 radian bearing uncertainty.
  Require median contrast over 15 against both 32 cm shoulders and
  over half of the stations above 15. The four directions agree within
  0.03 radians. The darkest 0.75 m wide patches in the 11–16 m terminal
  intervals lie at 13.50, 14.30, 14.45 and 14.60 m from the masts.
  This agrees within 1 m with the projected lengths of the 10.32–10.46 m
  crowns. Trace the four separate feet in the 7.5 cm aerial and
  check local shadow contrast there. Respectively 42, 43, 64 and
  54 units of mean RGB separate the shaft area and shoulders. The
  shafts and heads are offset by 38–81 cm in plan. Approximate each
  compact fitting with a panel and arm. Exact lamp count in
  each assembly, type, aim and switching times are unknown. See
  the [evening model](turf-lights.md#evening-use).

## Replay

Use the [pitch dependencies](tennis-pitches.md) plus laspy with lazrs.
Place the two original classified tiles
[BA33_2905](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland2/CL2_BA33_2024_1000_2905.laz)
and [BB32_2927](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_2927.laz)
in `CLOUDS` as `BA33_2905.laz` and `BB32_2927.laz`. Reuse the
native aerial cache. Add `--download 4000000` to allow missing image
blocks to be read with a 4 MB limit.

```sh
python scripts/auckland/tennis-wire.py "$CLOUDS" "$NATIVE" "$WORK/wire.js"
cmp "$WORK/wire.js" src/auckland/streetscape-wire-data.js
node test/tennis-wire.mjs
node test/open-pitches.mjs
node test/sport-courts.mjs --all
```

The exact centres, bearings, dimensions, uses and run-off margins of
every contributing frame must match. Each fixture belongs to one
nearest court and one mesh chunk. Test all 72 posts, four masts and
450 opening probes at three detail levels, with clearance checks for
mapped fences, trees, roads and paths. The two canopy and night lamp
pages are unchanged under the pitch replay checks.

[Urban aerial imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
© Auckland Council and Toitū Te Whenua LINZ. Auckland 2024
[Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) LiDAR from the Ministry for
the Environment, Regional Software Holdings Ltd and LINZ, collected
by Woolpert and distributed via OpenTopography. Copyright in the
underlying point dataset from which this work has been derived is
owned by Regional Software Holdings Ltd. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Court ways © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

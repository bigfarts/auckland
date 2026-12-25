# A garage wall beside a mapped public path

The wall estimate and the roof outline represent different surfaces.
The path, its sheet clips and the road stay at their mapped coordinates.
A change to the foreground garage or either of those ways cancels
the fit there. The skyline checks its own packed source coordinates.

## Princes Street, Northcote Point

Building 3835675 lies beside footway 1230745142 near the boundary of
sheets −1_−3 and −1_−4. Use the mapped centreline where it crosses
Z = −3600 as origin (−17.690414, −3600). The along axis points south
(−0.101626, 0.994823). Positive depth points towards Princes Street
(0.994823, 0.101626). All positions are in local metres.

The old footprint reaches 5 cm across the path centreline. Four
intermediate laser echoes on the public face lie 1.62–1.72 m inland
at 18.82–19.10 m NZVD2016. The revised front is 1.75–1.81 m inland.
The 75 mm aerial confirms an uninterrupted footpath, a single narrow
asphalt approach and a pale gabled roof. The door width, exact pier
positions, cladding and shutter finish are inferred. Retain the old
paint seed. A single bay uses the ordinary garage entry and kerb pass.

The old 33.01 m² enclosed footprint included 122 ground returns, 76
of them first echoes. A 16.51 m² occupied estimate covers none of the
ground first echoes. The four remaining ground observations are later
echoes on rays that also hit upper surfaces. The side returns and
back edge are estimates. Keep a separate 29.55 m² roof projection on
all three street levels and the packed skyline. Its nominal 67.6 cm
overhang is an average. The actual drip is not perfectly rectangular.

Fit two slopes to the class 6 points between 1.25 and 6.78 m inland,
between −3.20 and +2.17 m along the path and 19.80–21.40 m high.
Fit peak, ridge station, small rotation and absolute slope using a
soft L1 loss with a 5 cm scale. Flight 2240 gives a 20.886 m ridge
and a 0.288 slope from 259 points. The independent flight 2241 gives
20.887 m and 0.286 from 267 points. Use the first flight for pitch,
rounded to a 20.9 m peak and 0.29 slope. Both strips inform the walls.
The 130 first returns on 2241 above 20 m inside a 1.87–6.44 m depth
and ±1.52 m of the ridge station −0.54 m give a 2.73 cm mean absolute
height error. The short test samples every tenth of these points in
file order. On that subset the old profile averaged 37.2 cm error.
The four render distances now average 1.9 cm including roof trim.

## Sources and checks

- Auckland 2024 LiDAR collection, BA31_3250 via OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9), CC BY 4.0. Regional Software Holdings Limited, Auckland Council, Woolpert, Ministry for the Environment and Toitū Te Whenua LINZ.
- Auckland Council [2024–25 urban imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json), CC BY 4.0. BA31_1000_3250 blocks 167 and 168 at native resolution.
- Existing road and path data © OpenStreetMap contributors, ODbL. Archive building positions are attributed in `public/credits.txt`.

The tests check the packed vertex range, reject revised plans and
roads, compare the emitted surfaces and walk eight parallel lines
across the sheet boundary and five into the garage approach.

```sh
node test/garage-returns.mjs
node test/garage-rows.mjs
node test/pulse-verges.mjs --walk
```

Recover the historical span from a read-only checkout preceding the
fit with its original Auckland-data directory. The range must have
one owner and the report must have no skipped or overridden buildings.

```sh
work=$(mktemp -d)
echo '{}' > "$work/plans.json"
echo '{"-1_-4":[3835675]}' > "$work/use.json"
node scripts/auckland/architecture-registration.mjs --baseline="$BASELINE" --output="$work" --changes="$work/plans.json" --use="$work/use.json" --report="$work/report.json"
```

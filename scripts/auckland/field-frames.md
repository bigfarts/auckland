# Measured field equipment

Seven playing fields show two opposing sets of uprights in both the
2024 laser survey and the [2024–25 urban orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
Use the actual crossbar centres and elevations, with the observed
spacing between goals. Tip heights come from shadows. There is no
evidence here for a match-day state. Leave the grass, field markings,
pads, nets and signs alone.

| OpenStreetMap way | Location | Goal separation, m | Estimated upright height, m |
|---|---|---:|---:|
| 428368530 | Port Albert Recreation Reserve | 100.20 | 7.70 |
| 972978118 | Between Jervois Road and John Street | 87.70 | 6.10 |
| 56060377 | Gribblehirst Park | 100.30 | 10.70 |
| 729862910 | Ostend Domain | 87.76 | 11.90 |
| 53544119 | Tao-waka / Williams Park | 100.17 | 5.85 |
| 53544116 | Tao-waka / Williams Park | 100.23 | 7.95 |
| 883623733 | Near Hokianga Street and Cheviot Street | 80.01 | 5.85 |

## Laser and aerial controls

The local 2024 archive contained 150 distinct 480 × 720 m tiles with
969,318,839 returns. The sample is geographically uneven and covers
part of Auckland. Search those complete tiles irrespective of sport,
park, building or vegetation tags. Estimate terrain from nearby class 2
returns. Cluster sparse points more than 0.95 m up in clear ground,
including points labelled vegetation or noise. Seek level bars with
at least 14 inliers, at least 4.7 m of span and elevations 2.65–3.18 m
above the surrounding field. Require near-parallel bars facing each
other 76–106 m apart and some additional elevated support at a post
position. The search finds 16 pairs. It can miss equipment beside
trees and buildings, on steep sites and at tile edges.

Check a 3.75 m transverse band at both ends against native aerial
pixels. The seven retained pairs have bright bar coverage of 84–100%
on their strongest line. The other nine score 0–24%, with at least 90%
of the search window imaged at each end. These include five pairs
overlapping cricket grounds in the Auckland Domain, one each in
Warren Freer Park and Victoria Park and two in Walter Massey Park.
A seasonal change is plausible. There is insufficient evidence to
keep these posts up year-round or derive an opening calendar.

The control triples in `field-frames.json` give the crossbar shadow
distance in 75 mm pixels, approximate shadow slope and post tip
shadow distance. Measure perpendicular distances from the goal line
in a local frame with the crossbar pointing eastwards. Refine two
parallel shadow traces together and compare contrast either side
of the observed termination. Scale the measured crossbar height by
the ratio of shadow distances. The estimates at the two ends agree
within about 0.3 m. This precision reflects consistency of the
measurements on the same image. The independent source confirms
the presence of the bars. It cannot certify exact tip height.
Upright diameters, taper and paint are estimates.

At Port Albert, two horizontal shadows and returns on both sides
of the narrower upper goal indicate a wide lower crossbar with the
uprights standing on it. Keep the wider passage clear at grade. At
Ostend, a dark centre section interrupts both bright lines. See
[Jordan Eichler’s field view](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Main-1200x900.webp).
The two additional floodlights have 23 and 24 elevated hits with
median elevations 19.009 and 18.965 m. The orthophoto shows
three lamp housings in each bank. Locate the feet where the
oblique pole images and shadows meet. Keep the existing third
[clubhouse pole](ostend-club.md) and the lower
[tennis lighting](tennis-wire.md) distinct. The exact lamp angles
and pole widths are estimates. See the [evening model](turf-lights.md#evening-use).

## Replay

Use Node and Python 3.11 with NumPy, SciPy, laspy with lazrs and the
aerial dependencies of `architecture-appearance.py`. Place the
[2024 tiles](roof-primary.md#inputs) in `$LAS` named as in
`field-frames.json` with the suffix `.laz`. The shorter command
checks the six active tiles and one omitted pair. The full command
repeats the regional search. The local cache stores only source
imagery blocks. An optional `--download` byte allowance enables
range reads for missing blocks. No imagery is bundled.

```sh
node test/field-frames.mjs
python3 scripts/auckland/field-frames.py "$LAS" "$NATIVE"
python3 scripts/auckland/field-frames.py "$LAS" "$NATIVE" --all
```

Coordinates in the street record use metres east of 1756000 and
south of 5919600, NZTM2000. Laser elevations are NZVD2016. The
renderer adds the usual 0.132 m playing-surface lift to the goals
and buries the support ends across terrain levels. A new road
or obstructing building retires the affected equipment. The test
checks geometry in all three street levels, then verifies collision
at all 30 supports and 4,998 clear positions through the frames
with the surrounding street fixtures present.

Aerial © Auckland Council and Toitū Te Whenua LINZ. Auckland
2024 [Part 1](https://doi.org/10.5069/G9HH6H8T) and
[Part 2](https://doi.org/10.5069/G9M906V9) LiDAR, Ministry for the
Environment, Regional Software Holdings Ltd and LINZ, captured by
Woolpert and distributed via OpenTopography. Copyright in the
underlying point dataset from which this work has been derived is
owned by Regional Software Holdings Ltd.
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Geography © OpenStreetMap contributors, ODbL.
See [credits](../../public/credits.txt).

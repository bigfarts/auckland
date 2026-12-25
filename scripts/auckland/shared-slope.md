# Recovering ten Hobsonville homes under one roof

The connected row between Wallace Road and Vasi Drive had no footprint
in the walking archive, including the secondary infill pass. It has six
narrow through units and two pairs of end units. Ten NZ Addresses points
fall within ten separate plans, 49–63 Waka Moana Drive, 63 Wallace Road
and 4 Vasi Drive. No house from the existing inventory was removed.
Address points locate the units. The party wall positions between them
are estimates from those points and the paired approach paths.

## Controls

* [LINZ Auckland 2024 Part 1](https://doi.org/10.5069/G9HH6H8T)
  BA31_2735, via OpenTopography. Regional Software Holdings Limited,
  Woolpert, Ministry for the Environment and Toitū Te Whenua LINZ,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* Auckland Council [2024–25 urban aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  BA31_1000_2735 at 75 mm and LINZ NZ Addresses, CC BY 4.0.
  Mapped roads and walking routes © OpenStreetMap contributors,
  ODbL 1.0. See [credits](../../public/credits.txt). No photographs
  or raw point clouds are distributed here.

In the source JSON U runs along the street, V towards Arvo Lane. The
survey frame starts 1,121 m east and 955 m south of the northwest sheet
corner, rotating 31.17 degrees towards the south. The quantity W in the
wing renderer is −V. The higher plane rises at 0.46505 m/m, from
26.552 m at V = 0. The back falls at 0.26725 m/m, from 25.898 m.
Each side has its own drip, offset and wall face. The common step at
V = 0.81 is approximately 1.25 m high. The front sheet projects another
44 cm past it. Do not place a third floor under the upper rake.

The front and back pitches together project to 563.36 m². The high
sheet overlaps the low sheet by 18.63 m². This leaves 544.72 m² of
unique cover over 505.16 m² of estimated wall plans before rounding
to the archive's 10 cm grid. Low outer ends extend past both sides
of the high roof. Keep this projection in the walking and distant
meshes and out of the wall collision map.

The replay retains first building echoes at least 57 cm from the drip,
joint or inferred unit break. Closer points include wall and fascia
returns. At a 26 cm margin the extreme low east end includes enough
wall returns to exceed 6% outliers. Across the sixteen interior strips,
3,109 echoes have median vertical error 1.44 cm and 95th percentile
4.21 cm against the stored planes. A separate refit omitting every fourth
return has 389 checks on each side. The two 95th percentile errors are
3.95 cm and 3.88 cm. These check internal agreement with one flight.
They do not measure the independent accuracy of the wall locations.

The 30th percentile RGB of the bright front metal in an interior 27×3 m
patch was 206, 202, 209. It sets the common roof input. Wall colour,
openings, trims and the number of visible panes are estimates. Pale paths
reach the frontage at three closely paired stations and two outer gates.
Step positions follow those axes where the measured width allows the
landing. Side walks join the public paths at the two end returns. The
exact position of each doorway, particularly on the flanks, remains
estimated. Paving ends on the mapped walk. The cadastral and image axes
can differ by roughly a metre.

The ordinary clearance pass found no support for five proposed
cantilevers at 53, 55, 57 and 63 Waka Moana Drive and 63 Wallace Road.
Those are tied to the individual floor and span checks in
[balcony-ground.md](balcony-ground.md). Other automatic balconies remain
estimates unless a subsequent measurement excludes them.

## Replay

Place the original BA31_2735.laz in a local directory. Run from the root.

```sh
python3 scripts/auckland/shared-slope.py "$WORK"
node scripts/auckland/shared-slope.mjs
node test/shared-slope.mjs
printf '%s\n' '[[-7306,-7466,-7251,-7425]]' > "$WORK/waka-bounds.json"
node scripts/auckland/balcony-sites.mjs 1 0 "$WORK/waka-bounds.json" > "$WORK/waka-sites.jsonl"
python3 scripts/auckland/balcony-strips.py "$WORK/waka-strips.json" "$WORK/BA31_2735.laz" --proposals "$WORK/waka-sites.jsonl" --rays
node test/balcony-ground.mjs --all
```

The generator verifies the checked-in source. A path argument writes
a candidate module there for comparison. It checks the active and
roofless sheet signatures and the separate AKV2 position checksum.
A changed nearby footprint, path or address holds back the entire row.
The tests sample 1,440 roof heights across three walking levels and
AKV2. The maximum mesh discrepancy was 1.92 cm. The bidirectional walks
include the wall edges, the left and right sides of each route and
the three continuous public footpaths. All 6,688 samples passed with
a largest grade change of 18.66 cm.

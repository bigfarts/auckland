# Detached houses between closely spaced roofs

The viewer adds 38 mapped outlines on 20 survey sheets across 14
suburbs. They cover about 5,471 m². No active wall, packed city triangle,
route or parcel line is replaced. Compare [Crows Road,
Swanson](https://bigfarts.github.io/auckland/?here=-13849.3508,-382.8085,-2.311,0.0183),
[Jane Maree Road, Kumeū](https://bigfarts.github.io/auckland/?here=-18469.0779,-9100.1078,-1.9014,0.0169)
and [Coast Garden Drive,
Hobsonville](https://bigfarts.github.io/auckland/?here=-7964.5172,-5945.6505,-2.2317,0.1041).

Each plan is a closed [OpenStreetMap](https://www.openstreetmap.org/copyright)
building way with a single interior address from LINZ NZ Addresses.
The archived streets, houses and parcels provide spatial checks. Auckland
2024 terrain and surface grids provide evidence of elevation above local
ground. The 2024–25 Auckland Council aerial coverage at 60 cm provides
an independent visual check on exterior edges and a roof swatch. The
38 selected ways consist of 11 tagged houses and 27 generic buildings
with residential evidence. Classification, precise wall lines beneath
roof overhangs, floor counts, façade materials, entrances and access
details remain estimates. Survey dates can differ from the present.

## Separation checks

The [original survey](renewed-sites.md) checked for ground around
detached houses. On a narrow site the next roof can fall inside that
sampling band. This pass examines candidates with 46% to less than
67% open samples in the 0.88–2.10 m band. It retains the original
requirements for elevated cells, slope, vegetation, roof fit, contrast
and colour. It also checks the following.

* Sample the edge at intervals of up to 69 cm. Compare an inner
  reading 94 cm from the edge to outer samples 67–186 cm away. Require
  a drop of more than 1.4 m to a point below 2.21 m above ground. The
  interior sample must be above 2.25 m.
* Weight by eligible edge length. Require measured drops along at
  least half the perimeter and on at least 14% of each of four sides
  grouped by direction. Require optical contrast along 62% of the
  perimeter and both signals together on 40%.
* Demand a single interior civic address with a street name. Compare
  nearby road widths, footways, points, walls, parcels and housing zones
  with the [aerial survey checks](residual-homes.md). Exclude overlaps,
  including with retired plans. Require over 1.12 m to active and
  original plans, and over 1.06 m to other ways in the 5 cm OSM export.
* Reject tree stems and existing walk or driveway conflicts before
  inserting anything. The additions depend on the original inventory
  after all earlier replacement and aerial fits. The distant worker
  independently checks the original packed positions.

Of 4,426 candidate ways, 64 passed the surface, image and roof checks,
53 passed the local street and property checks, and 43 passed the full
building separation checks. Four conflicted with packed tree stems and
one with an existing driveway. The 38 remaining houses have 190 test
positions on the accepted roofs. The worker test samples all four mesh
distances at these positions, checks street and skyline registration,
and verifies walkable arrivals and unblocked door thresholds. It finds
30 direct front walks. The other eight sites lack a direct inferred
pedestrian connector. The viewer can leave a number plate blank where
an entrance is too far from its street.

The mean absolute roof height difference on 771 spatial check cells
is 20 cm. One cell in five was excluded from coefficient fitting. These
cells were used for selection, so this result describes accepted houses
only. A 1 m surface raster cannot establish the exact position of a wall.

## Source and replay

Use the [23 December 2026 Geofabrik extract and dependency versions](renewed-sites.md#replay),
the [regional raster manifest](street-surveys.md) and OpenCV 5.1.0.
Set `BASELINE` to a checkout of `8a20208d` with its survey files and
test helpers. Run the following in the project root with a new `WORK`
directory. The [way list](neighbours-references.json) and [converted
database](../../src/auckland/architecture-neighbours-data.js) contain
© OpenStreetMap contributors and are distributed under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the
[viewer credits](../../public/credits.txt) for LINZ and Auckland Council
survey attribution.

```sh
mkdir -p "$WORK"
python3 scripts/auckland/building_ways.py "$PBF" "$WORK/ways.gz"
node scripts/auckland/replacement-source.mjs --baseline="$BASELINE" --work="$WORK"
python3 scripts/auckland/mapped_breaks.py "$WORK" "$SURVEY" "$WORK/ways.gz" \
  --review scripts/auckland/neighbours-references.json
node scripts/auckland/register-residual.mjs --baseline="$BASELINE" --work="$WORK" --mapped=1
cmp "$WORK/architecture-neighbours-data.js" src/auckland/architecture-neighbours-data.js
cmp "$WORK/neighbours-references.json" scripts/auckland/neighbours-references.json
node test/architecture-residual.mjs
node test/architecture-renewed.mjs
node test/architecture-clearance.mjs
```

To repeat discovery, omit `--review` and add `--discover=1` to the
registration command. Output goes only to `WORK`. Each reference stores
the sheet, negative way ID, local address point in metres, building tag,
five edge scores, six height checks, ray probes and group age flag.
Edge scores are the collar, measured drop, optical contrast, paired
support and weakest side in thousandths. The six checks give interior
cell count, elevation support and colour support in thousandths, check
count, summed absolute error in millimetres and address count. Each
probe gives a local column and row plus NZVD2016 height in millimetres.
Add 0.5 m to each index for the sample centre.

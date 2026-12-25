# Long residential access strips

[These 35 registrations](../../src/auckland/streetscape-parcel-lanes.js)
recover about 1.35 km of previously missing paving beside 96 homes.
The strips cover approximately 3,829 m² across 31 viewer sheets.
They use the same kerb and obstacle handling as the measured
[Avondale lane](back-lanes.md). The public road network is unchanged.

## Selection and checks

* Find short street-facing parcel chords with nearly parallel return
  boundaries on opposite sides. Follow both sides inland for at least
  20 m, allowing joins between clipped chords. Skip already mapped
  drives, competing alignments and ambiguous street connections.
* Fit a strip to cell centres in the existing 60 cm aerial and 1 m
  laser grids. Try offsets up to 35 cm each way and half widths up to
  1.62 m within the pair. Prefer low, continuous, neutral surfaces
  with distinct edges. Set aside one fifth of each grid when scoring
  widths. These confirmation cells share the same source and neighbours.
* Check each final strip for at least 97% mineral-like colour in its
  core and at least 90% at the kerb, parcel front and inner end
  separately. Test overlapping 2.4 m intervals for gaps. Every sampled
  core laser cell must be within 37 cm of bare ground. Reject sustained
  grade above 13% and abrupt changes in the viewer terrain.
* Review the inner end separately. Stop at or close to the paired
  guides. Only include a short continuation where the imagery and
  ground stay clear. Omit uncertain lateral branches, hidden courts
  and vehicle bays. Leave parallel fences in place.
* For a raw laser cross-check, subtract the median height of the
  nearest four class 2 points from each last return. Measure the full
  width from 52 cm inside the street end to 15 cm short of the inner
  end. Reject a Waimumu Road candidate with a line of raised returns.
  Narrow Wakelin Road from 2.88 to 2.70 m to clear a similar edge.
  Wakelin Road and Victoria Road then had zero returns between 22 cm
  and 2.70 m above ground among 1,178 and 3,089 samples respectively.
  Fine wires, low rails or later changes can still escape the surveys.

The frame stores viewer x and z at the parcel front, then a unit
vector across the lane. The positive longitudinal axis points towards
the street. The mouth holds both endpoints in that frame, half width
in metres and a finish estimated from brightness. The road end
projects to the loaded kerb. Actual paving width, joint pattern,
material and termination are approximate. The owner list identifies
neighbouring plans for change detection. It conveys no ownership,
right of way or guarantee that a particular door opens onto the lane.

## Replay

Use the [shared survey rasters](street-surveys.md) and install NumPy,
Rasterio and OpenCV for Python. From the repository root run

```sh
python3 scripts/auckland/parcel_lanes.py "$SURVEY"
node test/parcel-lanes.mjs
node test/back-lanes.mjs
```

The Python check replays the reviewed measurements using the parcel
guides and the unresampled cell centres of both grids. The source
snapshot gave 9,633 of 9,665 mineral-like aerial cells and 3,219 of
3,219 low surface cells. The confirmation split gave 1,925 of 1,933
and 652 of 652 respectively. No rasters are requested at runtime.

The viewer checks both detail tiers, walls, fences, trees, nearby
accesses, the lowered kerb and three pedestrian tracks each way.
The local registration requires the same parcel segments, structures,
road, paths, barriers and address records. Changes outside its window
and reordering of building records do not affect it.

## Sources

* [Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  © Auckland Council via LINZ, 60 cm overview.
* [2024 Auckland terrain and surface models](street-surveys.md) and
  [Part 1 point cloud](https://doi.org/10.5069/G9HH6H8T), tiles
  BA31_3525, BB32_0313 and BB32_0721, © Regional Software Holdings
  Limited via LINZ.
* NZ Building Outlines, addresses and primary parcels © Toitū Te
  Whenua LINZ. These sources are CC BY 4.0.
* Street and path geometry © OpenStreetMap contributors. The derived
  registration is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  See the [viewer credits](../../public/credits.txt).

# Hobsonville Point school field path

The concrete route around the marked field at Hobsonville Point
Primary School was displaced by up to several metres. Near a corner
of the field it crossed the paint. The same discrepancy affects the
small inner return on the other side of the 1.2 km sheet boundary.

Preserve the source identities, use, width, turning connections
and approach past the fork. Apply the change only if every expected
copy on that sheet matches its source stamp. Reuse the same surveyed
points on both sides of the seam. The test checks both crossings, the
closed loop and both ends of the shorter route.

## Measurements

The [7.5 cm aerials](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
show a pale, nearly neutral strip against grass. Trace it from
OpenStreetMap ways 784129611 and 958298490 on sheets `-7_-6` and
`-7_-7`. At 20 cm intervals sample either side of the smoothed normal,
initially out to 4.6 m. Score the excess of bright low-chroma pixels
in a 1.46 m strip relative to its 3.34 m neighbourhood. Centre the
path between the two edges, smoothing the normal and centre before
reducing the search radius. Fit one common node at each crossing of
the two arms using the actual meeting point on the image. Simplify
the curves with about 10 cm tolerance and round to the same 5 cm
grid as the mapped paths.

Register the [Auckland 2024 LiDAR](field-frames.md#replay) independently
to the two sets of lines. At about 42 cm intervals compare the mean
RGB across the central 40 cm to flanks 1.2–1.8 m away. Also compare
the median laser intensity of the five nearest ground returns against
the same measurement 1.6 m on either side. The concrete in these
surveys is bright in the aerial but reflects less of the airborne
laser than the surrounding grass. The intensity threshold is specific
to this flight.

| Centreline | Probes | Aerial over 174 | Laser below 3,200 | Median laser difference relative to sides |
|---|---:|---:|---:|---:|
| Original | 908 | 36.0% | 32.9% | +342 |
| Adjusted | 905 | 99.9% | 98.6% | −1,444 |

The 380 m route is open at all 8,034 test positions along the centre
and 24 cm each side, with the usual street fixtures and trees. The
steepest section on the inner arm follows an actual slope. Preserve
the existing terrain. The [field-line test](field-lines.md) now
requires all traces to clear mapped paths, including the corner.

## Forecourt overlap

The 30 cm school apron mask includes two long branches following the
same walkways. Coarse edges peep through as wedges on the field side.
Clip only the signed school ring while the fitted routes on sheet
`-7_-6` also match. Preserve its three holes and the wider entrance
at the fork. Join vertices 19 and 54 inside the western route.
Keep the wider paved return near the crossing, narrowing to the
1.56 m path at about (−7579, −7197).

The new polygon is entirely inside the old one. Excluding the two
actual path strokes, 38.14 m² of old paving disappears. At 3,721
places on a 10 cm grid in that area, 15.3% met the aerial brightness
threshold and 27.2% met the laser threshold. Both proportions are
well below those of the paths themselves. The script uses Shapely 2
to check the three holes and compare the material on these strips.

## Replay

Use the [same source instructions and credits](field-frames.md#replay),
tile `BA31_2735.laz` and native cache as the [field lines](field-lines.md).
An optional `--download` budget in bytes enables missing aerial blocks.

```sh
node test/point-loop.mjs
node test/field-lines.mjs
python3 scripts/auckland/point-loop.py "$LAS" "$NATIVE"
```

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR © Regional
Software Holdings Ltd. CC BY 4.0. Geography © OpenStreetMap contributors,
ODbL. See [credits](../../public/credits.txt).

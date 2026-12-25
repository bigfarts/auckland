# Low outdoor goal frames

The same [2024 laser survey and 2024–25 aerial coverage](field-frames.md#replay)
as the measured uprights support five more pairs. Some field labels
describe rugby, but these ten bars stand about 2.4 m above turf
and there is no evidence for upper extensions. The space under the
bar remains open. Netting, rear frames and line layout can change
independently. These observations describe the two surveys and
cannot establish the present use of each field.

| OpenStreetMap way | Laser tile | Distance between ends, m | Modelled post centres, m |
|---|---|---:|---:|
| 714628367 | BA31_2735 | 59.98 | 7.42 |
| 972978119 | BA31_3649 | 67.85 | 4.90 |
| 634128314 | BB32_0531 | 104.48 | 7.42 |
| 1195158175 | BB32_0531 | 100.18 | 7.42 |
| 1179614609 | BB32_0615 | 92.26 | 7.42 |

Start with horizontal bars 2.19–2.62 m above ground in open space.
Search the 150 tiles for pairs of similar height and width lying
30–115 m apart, roughly parallel to each other and perpendicular
to their separation. Of 17 candidate pairs, four on BA32_3805
overlap seasonal cricket grounds in Auckland Domain and stay out.
Inspect both ends of each of the remaining 13 on the
[7.5 cm urban orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
Require bright pixels in at least 86% of a sample
through the central 79% of each span and a parallel dark shadow
with at least 13 levels of contrast on both flanks. The five
retained pairs have 95–100% coverage on the strongest row and
16–47 levels of shadow contrast. The other eight fail on at least
one end. This excludes moved frames, changes to the surface in
summer, weak shadows and some possible small goals.

There are 382 elevated laser hits in the final bar bands. Use the
laser centres and median elevations, and align each goal to its
opponent. Measured spans are 7.14–7.52 m on eight bars and
4.70–4.85 m on two. The model uses a shared width for each group
allowing for sparse hits at the ends. Widths, tube diameter and
paint colour remain estimates. Reject conflicting road, building
and grade changes. The street fixture test includes 77 supports
across all registered frames and lamps and 8,568 clear positions
through the openings, plus streamed triangle, contact, tree and
collision checks.

Use the [source instructions and credits](field-frames.md#replay).
The shorter run checks four active tiles. The full replay uses
the same 150 tiles as the taller goals. Allow `--download` in
bytes for missing imagery blocks if needed.

```sh
node test/field-frames.mjs
python3 scripts/auckland/field-soccer.py "$LAS" "$NATIVE"
python3 scripts/auckland/field-soccer.py "$LAS" "$NATIVE" --all
```

Aerial © Auckland Council and Toitū Te Whenua LINZ. LiDAR ©
Regional Software Holdings Ltd. CC BY 4.0. Geography © OpenStreetMap
contributors, ODbL. See [credits](../../public/credits.txt).

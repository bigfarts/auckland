# Cello 1 end line at the National Hockey Centre

Two small 2017 plans lie across the [synthetic pitch run-off](field-turfs.md)
and the adjoining strip. Their archived 3 m tall sheds have no matching
roof in the 2024 survey. Leave the raw plans in place for provenance.
The signed omission applies to the walking sheet and two old AKV2 ranges
on `-3_-11`. The centre of this pitch is on neighbouring `-4_-11`.

| LINZ plan | 1 m cells above 1.8 m | Ground returns / returns | Highest above local ground | 7.5 cm colour probes |
| --- | ---: | ---: | ---: | ---: |
| 3788159 | 0 / 36 | 260 / 264 | 0.09 m | 1,835 / 2,058 blue |
| 3788164 | 1 / 32 | 217 / 245 | 1.79 m | 983 / 1,847 green |

The two survey rings match the published plans to 98.48% and 98.81%
area IoU. No stepped outline pairs are present. Inset the plan 24 cm
for the point-cloud and photo checks. Compare returns with median
ground elevation under each ring. None is classified as a building.
All 13 returns more than 1.1 m above ground on the second site form
a single line less than 25 cm wide. The image shows a narrow fence
shadow, a lawn and adjacent paths. The first site shows uninterrupted
blue and the dark shadow of a light bank. A separate occupied roof
on that sheet stands more than 1.8 m high at all 67 interior control
samples. Neither case justifies moving other buildings.

Use the [2024 point cloud](field-frames.md#replay), file BA31_2043.laz,
the DEM and DSM, and the native [2024–25 aerial cache](open-pitches.md).
The first command accepts a bounded `--download` allowance in bytes if
the image blocks are missing. Use the pre-omission report and archive
for `EMPTY` and `BASE`. The registration script appends this one page
and preserves all prior signed pitch pages. Walking checks bind both
unchanged rings and their local context, the exact neighbouring
surface, occupied control and original profile. Packed checks restore
a changed range instead of dropping geometry from a later revision.

```sh
python3 scripts/auckland/hockey-pitches.py "$EMPTY" "$SURVEY" "$LAS" "$NATIVE"
node scripts/auckland/register-open-pitches.mjs "$BASE" "$WORK" --hockey
cmp "$WORK/architecture-pitch-data.js" src/auckland/architecture-pitch-data.js
node test/open-pitches.mjs
```

© OpenStreetMap contributors, ODbL. LiDAR and aerial survey © Auckland
Council and Toitū Te Whenua LINZ, CC BY 4.0.

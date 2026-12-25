# Field hockey goals

Ten frames remain on the backline in two surveys at Lloyd Elsmore
Park and the National Hockey Centre. The painted line and pitch axis
come from the [turf fit](field-turfs.md). The 2024 laser and 2024–25
aerial cover different instants. A goal can move after either one.

The median crossbar elevation uses laser returns 2.07–2.33 m above
the nearby playing surface, within 45 cm of the line and 2.08 m of
the centre. There are 14–21 per goal (175 in all), spanning at least
3.2 m across the pitch. Set the upright centres 8 cm behind the
stripe. Each median lies within 16 cm of that plane. Support and
rebound-board sections, colour and net tension are approximations.
The rear depths of 1.12–1.36 m follow the apparent extent of the
frames and, where present, lower net returns.

Check the side edges in a 7.5 cm colour strip running from 15 cm to
1.35 m beyond the stripe. Average the lower and mean RGB values along
the strip. Take the weaker of the two peak-to-trough ranges 1.48–2.23 m
from the centreline. The ten retained positions average 46.4 intensity
steps against 4.8 and 5.6 when displaced one metre either way. This
tests image registration on the reviewed examples. It is not a
classifier or a blind estimate of detection accuracy.

Skip two clear shifts away from the stripe, a missing goal and one
obscured by equipment. No symmetry completion. The mesh uses the
existing filtered cord material and a solid boundary along the back
and sides. Walking remains clear through the mouth. No lighting or
other changes to the terrain are required.

Use [LINZ point clouds](field-frames.md#replay) BA31_2043.laz and
BA32_4528.laz, and the native [orthophoto cache](open-pitches.md).
The optional `--download` budget for missing aerial blocks is in bytes.

```sh
node test/hockey-goals.mjs
python3 scripts/auckland/hockey-goals.py "$LAS" "$NATIVE"
```

The district test checks contact at all three detail levels, uses
the actual walking obstacles for 870 open approaches, rejects a
changed grade or road and caps the triangle budget per goal at 142
near and 72 far.

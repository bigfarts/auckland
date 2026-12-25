# National Hockey Centre perimeter and paving

The [club overview](https://www.harbourhockey.co.nz/our-facilities)
and the [view from the main stand](https://www.sporty.co.nz/harbourhockey/newsarticle/102730?newsfeedId=1235627)
show open metal enclosures. The view from the stand distinguishes the
secondary fence along the woodland path from the high ball net in
front. The overhead LINZ photos show narrow post shadows with open
spaces between them along the parking and eastern edges, and pale
paving either side of the short rail runs. No photograph is included.

Keep the [eight higher ball stops](hockey-stops.md) and every mapped
alignment. Match eight unqualified polylines on `-4_-11`, one also
crossing into `-3_-11`. Only use the ranges adjoining these pitches.
An existing assigned type, colour, height or unrelated path has
priority. The two sheet origins yield exactly the same segment keys.
The wire surface, 1.8 m perimeter and 1.12 m internal heights are
approximations. The upper rails along grade changes can stand above
retaining edges. Do not turn the full height difference into a panel.

The 2024 scan contains 3,102 elevated returns along 837.09 m of the
outer boundary and 694 along 230.46 m of the four inner runs. Count
points 44 cm to 2.83 m above the local ground within 1.17 m of each
line. Of 285 four-metre intervals, 201 have a return. This checks the
presence of features along each group, not individual posts or
materials. Vegetation, adjacent lights and banks can contribute.
Preserve the original post spacing convention and all path cuts.

The October 2023 photograph on the club overview shows both the
rear woodland fence and the open metal barrier between Miller 3 and
the blue-green service tanks. The back wall turns opaque north of
the little white shed. Stop the wire range at the nearby surveyed
corner. Use the 2024–25 edge of the pale walkway along the front of
the tanks. The retaining edge and the projected optical boundary
differ where the service yard is lower than the field.

Trace the pale apron in each [field frame](field-turfs.md) and cut
a hole for the full pitch and its run-off. The surrounding strips use
the existing concrete masks. Sample at 41 cm spacing with a 34 cm
inset. The fraction of RGB samples with mean above 143 and channel
range below 23 is 74–88% on the traced areas and 0.1–5.0% on the
control band 1.5–3.5 m inside the pitch. The comparison includes
canopies as well as trees and shadows. The exact concrete joint
pattern, edges under shade, ramps and retaining faces remain uncertain.

Use the same [laser and native sources](hockey-stops.md). An optional
`--download` byte limit allows missing public aerial blocks.

```sh
node test/hockey-paths.mjs
node test/hockey-stops.mjs
python3 scripts/auckland/hockey-paths.py "$LAS" "$NATIVE"
```

The CPU test checks the eight source registrations, 35 unique
segments, the four overview holes and seam, and a traversal of the
emitted boundary obstacles. In the comparison district 1,901 previously
clear path samples remain clear and 2,537 panel samples remain solid.
The walking boundary batch uses fewer triangles than the old timber
interpretation. The atlas and route graph are unchanged.

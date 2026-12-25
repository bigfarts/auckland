# Lloyd Elsmore Park gate

The 23 December 2026 OSM loop, way 1182155692, crosses the older
LINZ outbuilding 4063807 beside the wire gate. Its southern margin
also touches the fence. The [2024–25 urban orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
shows a paved walk and low planted island, with a clipped hedge
beyond the gate. Retain the original polygon and name index in the
source archive. Omit only the exact record and AKV2 span where the
path, adjacent fences and neighbourhood still agree.

The [2024 laser survey](field-frames.md#replay), tile BA32_4528, has
228 returns within that original polygon after dropping class 18.
Of those, 182 are ground and none are classified as buildings.
At least 20 cm inside the polygon the maximum elevation is 11.92 m,
well below the archived 13.30 m roof. The revised through path crosses
6.0 square metres of the archived shed. Across its full 1.56 m width
all 51 returns within the gate section are at 10.12–10.21 m NZVD2016.
The new non-junction bend shifts 25 cm towards the centre of the open
strip, with a second intermediate station on the same approach.
Path alignment is inferred from the strip. All junctions, the gate
posts, access links and path widths stay fixed. The same signed bend
is used for the clubhouse and [turf light](turf-lights.md) checks.

Use the blue pitch axes with positive V pointing towards the green
pitch. Of 1,303 elevated returns inside the hedge strip, 1,261 are
vegetation. All 28 class-6 returns occur within a 2.25 m section at
the gate end. The rest of the same nearly level strip extends another
46 m along the mapped hedge. Six-metre sections have crest medians
of 13.41–13.52 m. The photograph shows the trimmed top continuing
across the short class-6 run. Preserve the original count of 74
plants, replacing the first 53 fitted instances at the two shrub
detail levels. The section under taller tree cover keeps its inferred
profile. Taper the gate end for the footway and leave space around
the floodlight. One overlapping 3 m shrub instance is suppressed only
when its corresponding trimmed section is present. Species and colour
are estimates.

```sh
node test/lloyd-gate.mjs
node test/lloyd-stadium.mjs
node test/team-areas.mjs
node test/turf-lights.mjs
node test/architecture-clearance.mjs
python3 scripts/auckland/lloyd-gate.py "$LAS"
```

The Node check samples 4,580 walking positions in both directions.
It transforms the actual leaf templates and checks their minimum
distance to the gate path and light shaft. Use the same local LAZ
directory as the [stadium replay](lloyd-stadium.md).

# Garage openings inferred from continuous driveways

A house may have a wide, paved approach up to its end wall while the
street planner supplies only a front walk. The correction fits 65 such
approaches on 65 streets across 53 sheets. Forty meet the main wall,
25 a projecting wing. Ten houses have two storeys. The model uses
38 single-width and 27 double-width openings.

The imagery and heights support likely positions, clear vehicle space
and the width class of the approach. Aerial views cannot confirm that
a shutter exists there. A carport, former garage or parking in front
of another room can produce similar evidence. Door width, style and
colour remain estimates. The brightness of the apron follows the local
surface sample within the neutral paving palette.

## Survey

The [scan](projected-ends.mjs) reserves mapped drives, registered
openings, prior wall and access surveys, shops, public uses, disputed
outlines and a 53 m margin around each sheet. It looks at ordinary
one- and two-storey houses beside named streets. It considers unused
space on either side of the front door and parallel walls between two
returns projecting 0.56 to 6.87 m towards the same street. The latter
allow a recessed pedestrian door and a vehicle entrance on different
walls. Existing approaches and walks keep priority.

Of 302,712 plans after the first exclusions, 51,626 possible wall
positions had enough frontage and a plausible path to the road.
7,792 were on projecting wings. An additional 72 positions belonging
to earlier drive surveys were kept separate. None passed the final
evidence criteria, so these controls provide no estimate of door error.

The [measurement](projected_ends.py) uses the 60 cm aerial and matching
2024 terrain and surface grids. Withhold every cell whose column plus
three times its row has remainder four modulo five, on each grid
separately. Test possible aperture centres and a single or double span.
Require space for the vehicle within the polygon to 4.98 m behind the
wall. Seek a neutral strip with vegetated shoulders over the near,
middle and far thirds of the drive. Check for clear ground along the
route and a roof signal behind the proposed opening. Reject steep or
obstructed sites. This does not modify the roof, walls, footprint,
terrain or the established pedestrian access.

The [replay](register-projected-ends.mjs) screens 212 stronger proposals
for a clear, connected approach. The planner must reach the sealed road
without obstructions from another building, a trunk, a fence or an
existing driveway. An existing parcel crossing or recorded boundary
opening must line up with the approach. The retained sites passed a
[visual check](projected_gallery.py) of the training image with reserved
pixels masked. Ambiguous paving, shadows, partial approaches and shared
courts were excluded. Three more sites were dropped when a check of
older parcel crossings found a competing alignment.

## Reserved cells

Reproject the final rendered approach on the cells withheld from the
fit and visual review. Measure the strip between the apron edges,
excluding 24 cm at each side, and shoulders 15 cm to 1.62 m beyond each
edge. The hard-surface response was stronger inside than on the shoulders
at all 65 sites.

| Response | Inside approach | Shoulders |
| --- | --- | --- |
| Neutral hard surface | 1,018 / 1,109 | 450 / 981 |
| Vegetation | 72 / 1,109 | 511 / 981 |

The surface was within 43 cm of the terrain at 365 of 374 reserved
approach cells. All 207 reserved cells inside the proposed bays showed
more than 2.04 m of relief. Every site had samples for every check.
These are disjoint grid cells in the same acquisitions and can be
spatially correlated. They test route alignment and roof support.
There is no independent street-level measurement of the shutters.

The [geometry test](../../test/projected-ends.mjs) compares each original
front door, stair and walk to the revised layout. It traverses the
centre and edges, checks clear approaches and verifies the walkable
sill and recessed shutter at both near levels. It also compares the
complete far mesh to the original and simulates stale outlines,
changed roads and new entrance registrations. The renderer checks the
original building, road and door stamp before applying the fit.

## Replay

Use Node.js and Python with NumPy, Rasterio, OpenCV, Pillow and Shapely 2.
Set `OUTLINES` to the directory containing `bad.json` and `empty.json`
from the [outline audit](outline-audit.md), `SURVEY` to the matching
[2024 rasters](street-surveys.md), and `WORK` to a temporary directory.
These commands replay just the sheets containing accepted records. Omit
the page argument from the first command for the regional scan.

```sh
node scripts/auckland/projected-ends.mjs "$OUTLINES" test/projected-pages.json > "$WORK/walls.jsonl.gz"
python3 scripts/auckland/projected_ends.py "$WORK/walls.jsonl.gz" "$SURVEY" > "$WORK/cases.jsonl"
node scripts/auckland/register-projected-ends.mjs "$WORK/cases.jsonl" "$WORK/data.js" \
  scripts/auckland/projected-review.json "$WORK/pages.json" "$WORK/selected.json"
cmp "$WORK/data.js" src/auckland/architecture-projected-data.js
cmp "$WORK/pages.json" test/projected-pages.json
python3 scripts/auckland/projected_ends.py "$WORK/selected.json" "$SURVEY" --verify-only
python3 test/projected-survey.py
node test/projected-ends.mjs
```

For a new inspection, run the following on the full survey. Yellow
marks the vehicle opening and cyan the edges of the approach. Keep
the images outside the published files.

```sh
node scripts/auckland/register-projected-ends.mjs "$WORK/cases.jsonl" "$WORK/trials.json" --survey
python3 scripts/auckland/projected_gallery.py "$WORK/trials.json" "$WORK/gallery"
```

Auckland Council [2024–25 urban aerial imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
Auckland 2024 LiDAR terrain and surface models and New Zealand Building
Outlines from Toitū Te Whenua LINZ, CC BY 4.0. Contains © OpenStreetMap
contributors. The derived tables are available under ODbL 1.0. See
[source credits](../../public/credits.txt).

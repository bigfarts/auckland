# Corner windows in Hobsonville

At Onekiritea Road 3746487 the dark front gable and the return have
separate sets of windows. At Wallace Road 3746508 the yellow brickwork
wraps a projection under a low metal coping. The observations refine
the earlier [directed wall measurements](panel-tints.md). The same
cladding can now extend into deep reveals with independently placed
window openings, partial shutters and a contrasting spandrel.

## Evidence

[KartaView frames 34–37](https://kartaview.org/details/3595337/35)
show the stair window, gable and siding.
[Frames 37–39](https://kartaview.org/details/3595337/39) show three
projecting yellow brick bays and the shadows below them.
[Frames 51–52](https://kartaview.org/details/3595337/52) show the
opposite side of the projection and a small horizontal window.
Contributor 40982 and Grab, 17 May 2020, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The adapted observations and coordinates in
`src/auckland/architecture-corner-rows.js` and `corner-reference.py`
share this licence. No photos are distributed.

Tile BA31_2735 of [Auckland Part 1, 2024](https://doi.org/10.5069/G9HH6H8T)
supplies independent roof, wall and ground checks. Ministry for the
Environment, Regional Software Holdings Limited and Toitū Te Whenua Land
Information New Zealand, captured by Woolpert, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The retained LINZ footprints and the source of the earlier window
colours are credited in `public/credits.txt`.

## Checks

Use the same local processed frames, Python dependencies and global
calibrations as [panel-tints.md](panel-tints.md). The first command
writes annotated sheets and numerical checks to a private work folder.
Each grid line marks a metre along the wall or above the survey datum.
Depth is positive towards the interior of the outline.

```sh
python3 scripts/auckland/corner-reference.py --photos /path/to/frames --work /tmp/corner-review
node test/corner-lights.mjs
node test/wall-tints.mjs
node test/street-cladding.mjs
```

| Feature | Source checks | Registered interpretation |
| --- | --- | --- |
| Stair and horizontal window | 34, 35 and 36 at 45 cm depth | On edge 7, upper opening stations 6.90–7.43 and 10.29–11.59 m. The stair rail is 3.45 m high. A fence hides the lower sill, estimated from the visible heads and centre post. |
| Dark gable | 36 and 37 at 63 cm depth | Two tall upper groups, left side shutters, white panel and narrower shaded opening to the right. The end jambs register against the two visible wall ends. |
| Recessed link | 35 and 36 at 20 cm depth | A 15 pixel repeat at 105 pixels per metre gives about 143 mm of exposed siding. Preserve the earlier entry and garage where the opposite jamb is obscured. |
| Yellow side wall | 37 and 39 at 36 cm depth, 51 and 52 at 40 cm | Use the upper horizontal slot as a scale and anchor its position to the right corner. A second upper light and rail are visible in the earlier pair. Its size and position are estimates. |
| Narrow return | 51 and 52 at 1 cm depth | Two pale brick samples and a continuous parapet, with no visible opening. |
| Entrance | 37, 38 and 39 at 17 cm depth | Align to the projecting wing, keep the left opening under the upper sash and move the door towards the right-hand reveal. The leaf depth, sill and landing are estimates. |
| Projecting and recessed walls | 37 and 39 on the archived planes | Upper sashes have side panels on opposite jambs. A vehicle and a shrub obscure the bottom of the lower light. |

Camera errors and differences between a roof outline and the wall below
it can move the apparent corners by more than a metre. The guided sheets
show the original projections. Compare the openings against **local**
corners, jambs and the visible lintel lines. The stored centimetres give
repeatable placement in the model. They do not indicate survey precision.
The secondary dark recesses close with shadowed surfaces. Their rear
finishes, hinge positions and uses are unresolved.

The 2024 roof survey retains two parallel ridges and a lower connecting
roof at 3746487. At 3746508 the upper strip of returns near the projecting
brickwork ranges from 6.57 to 6.74 m above the building datum (10th to
90th percentile of 34 high building returns). In coordinates along edge
9 and inward from its start, the strip uses stations 0–7 m, depths
−1.7–2 m and heights over 6.56 m. The coping uses a single 6.68 m height.
The [extended roof survey](roof-extended.md) resolves a shallow fall
behind it. Relative to the lower X and Z bounds of the ring, the plane
is 6.5818 − 0.0487 X − 0.0182 Z metres above datum. It ranges from
5.863 to 6.484 m over the plan. The roof stays inside the coping, with
no projecting eaves. The original entrance survey and the exact new
plane both match this profile. A further change in the pitch, height
or outline requires another check. The measured brick colour retains
the entrance survey's wall datum.

The geometry test checks the actual emitted glass at both walking
levels, including the estimated apertures, and rejects surplus openings
in the visible intervals. The three recessed bays have downward-facing
soffits and a separate shadow face. The test checks their signed
area, normal and shading at both levels. The brickwork continues from
the wall into the gable or parapet, retaining its mortar phase.
The test also builds the street, trees and parked
cars, then walks three parallel lines in both directions across each
approach. Across 588 samples, the largest change in walking height was
13.3 cm. The mesh comparison on both houses combined gave 9,208,
2,147 and 612 triangles at the three levels, previously 8,924, 2,251
and 592. Bounds include the full houses.

# Waitākere Civic Centre garden wing

The original OSM plan at Henderson was a one-storey industrial volume
overlapping paving on its western edge. A 16.3 m wall and generic hip
carried a rectangular plant estimate across what is actually a partly
open circular roof feature.

## Identification and use

* [Architectus](https://architectus.co.nz/work/waitakere-civic-centre/)
  distinguishes the Civic Wing, administration block and link to the
  station. This registration covers the first of these only.
* [4WoRK's refit](https://4work.co.nz/project/auckland-council-henderson-civic/)
  confirms a three-level council workplace. The architect’s site photos
  show the opaque west wall, pale bottom band, horizontal sun blades
  curving around the chamber and reddish metal cladding at the crown.
  Photos of the [station approach and entrance](https://architectus.co.nz/work/waitakere-civic-centre/)
  also establish the public lift sign beside the stair. Frame spacing,
  door dimensions, colours and most room divisions are estimates.
* The [installer's account](https://greenroofs.co.nz/projects/waitakere-civic-centre/)
  records about 500 m² of native planting. The model includes 422 m²
  of the bed clear of the curved rooflight, bordering roof and east box.
  Auckland Council's 2024–25 urban imagery via LINZ, CC BY 4.0, shows
  its position and contrasting pathways. Specific plant forms are inferred.
* The 23 December 2026 New Zealand OSM extract, © OpenStreetMap contributors,
  ODbL, supplies way 428688277. The signed original, including the
  superseded roof equipment, stays available via `previousTerrace`.
  The old archived packet and the full original plan are checked before
  any replacement.

## Measurements

Use [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T), tile
[BA31 4128](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_4128.laz).
Copyright in the underlying dataset is owned by Regional Software
Holdings Limited. Provided by the Ministry for the Environment, RSHL
and Toitū Te Whenua Land Information New Zealand under CC BY 4.0.
No point files or images are redistributed.

The revised plate is fully contained within the old one. Removing
125.9 m² recovers pavement and the margin towards the link. Of 1,021
ground-class returns inside the old plan, 914 are outside the revised
one. The new outline retains 6,997 of 7,093 single building returns in
the roof band. A residual offset remains at the curved south wall.
The ground surface, roads, station and footways stay unmodified.
The lift return follows the local stair axis at the end of the curve.
The survey resolves an opaque facade to the left of the stair,
partly below the link canopy. The precise threshold is an estimate from
the photos, station geometry and gap between them. The model only
shows the exterior. Its collision volume clears the full OSM footway
1321765172 and is over five metres from the station stair centreline.
The former automatic doorway halfway along the opaque wall had no
matching mapped entrance or support in the architect’s photos.

The northern half of the raised screen is roughly radial around
(27.5, 24.2) in the stored local frame. The central deck has 171 sampled
returns at a median 12.41 m above the recorded base. The screen rises
to about 17.9 m around a 6.5 m radius and falls towards the outer edge
at 8.95 m. Three short features at -135°, -90° and -45° reach about
18.3 m. The screen material, rib profiles and precise ends are estimates.
An elongated separate enclosure south-east of the planting has 831
samples at a median of 17.0 m. The louvres are inferred.
## Planting and rooflight

The aerial source is [BA31 4128](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA31_1000_4128.json),
7.5 cm per sample. Read only columns 8–9, rows 0–1 of the TIFF.
An approximate deck shift of (−3.4, 1.1) m in scene X,Z matches the
roof edges, chamber centre and east box at this elevation. The outer
radius of the radial glazing is about 10.65 m. The dark strip and pale
radial bars are distinct in the photo despite occasional class 5 hits
on it. The outer screen colour reflects the muted surface in the aerial
and warmer metal seen in the earlier architect's images.

Grouping class 5 returns into two-metre cells with at least five
samples gives 24 planting centres and their 90th percentile heights.
The western clumps are visible in the photo but absent from class 5.
Seven two-metre cells here have at least five class 6 heights 0.27–1.66 m
above soil. On the native chip mosaic cropped by 70 pixels on the left,
these project near (153,346), (183,349), (207,357), (206,474), (171,522),
(261,458) and (256,474). All correspond to clumps. Two centres can
describe parts of one plant. No individual species or exact canopy
diameter is asserted. Foliage sits on the bed and uses the existing
grouped foliage fade to keep the back row visible over the rest.

The 26 colour samples describe broad areas of exposed brown substrate
and olive ground cover. The script takes median sRGB in 2.6 m discs,
avoiding clumps, deep blue shade and bed edges. Inverse-distance blending
and compensation for the scanned lawn texture approximate this variation
without shipping photo pixels or baked shadows. The colour gain and
lighting response are estimates.

## Replay

Use the [counted-plan inputs](counted-floors.md) plus laspy and lazrs.
The last argument enables the optional native image check using the
same dependencies as `architecture-appearance.py`. Supply an existing
block cache or append `--download` to allow up to 1.4 MB of public
LINZ range reads.

```sh
node test/civic-garden.mjs
python3 scripts/auckland/civic-garden.py /path/to/ways.gz /path/to/surveys /path/to/BA31_4128.laz /path/to/native
```

Vertical rays against the three meshes use 896 common metre-grid cells
at least 65 cm inside the revised outline. Mean absolute error changes
from 4.016 to 0.422 m walking, 3.994 to 0.423 m at block distance and
3.990 to 0.424 m packed. For 99% of the samples walking and packed
heights agree within 2.6 cm. The 1 m DSM and classified points share a
flight. This tests fit and continuity and is not independent verification
of individual faces. Isolated residual errors around the hollow screen
and overhangs remain.

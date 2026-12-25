# Grass at steps and sealed thresholds

Roads, footpaths and drives already clip short grass via pavement masks.
Some steps, sills and floors appear only in the later detailed building
mesh. At walking height, grass from the earlier ground job could pass
through a low solid even when the pavement mask was correct.

The level-zero object worker inspects upward structural faces before
adding traffic and planting. It skips tiny fittings, narrow rails, beds
and shadow projections. It checks the face centre and nearby corners
against the terrain surface plus the 132 mm raised ground layer.
The coordinates travel with the mesh, at 44 bytes per record. Each
record stores the local XZ corners, first height less the ground offset
and two gradients. Triangles repeat the first corner. Adjacent triangles
from a single face share a record only if the fourth corner fits the
first plane within 3 mm.

The existing metre cells for mulch and steps also hold these surfaces.
At each root the grass emitter compares the plane against the supporting
terrain triangle. Faces more than 73 mm below the turf or 217 mm above it
leave ordinary grass alone. Taller seed heads have a 370 mm upper limit
and extra lateral clearance. The grass closest to an edge gets shorter
to allow for the maximum wind bend. Disposing the owner releases its
entries, including across a ground tile boundary. The packets add no
visible mesh, shader work, or collision geometry.

This does not cut the terrain or move surveyed trees and raised beds.
An exposed piece of the terrain itself still needs a corrected floor or
pavement mask. At Waipārūrū Hall the reception mesh starts at the first
facade vertex, while the shared display opening uses the edge midpoint.
The opening must stay inside the slab on both sides.

## Verification

Run `node test/vegetation-slabs.mjs` for actual mesh controls across
nine blocks, a warped panel, two overlapping owners, neighbouring lawn
tiles and mown and meadow blades at maximum lateral deflection.
`node test/groundcover.mjs` checks mask edges, including oblique and
antialiased footpaths. `node test/university-hall.mjs` reprojects the
four corners of the reception cut. `node test/retail-displays.mjs`
checks the other display rooms.

A local CPU replay of 47 selected 60 m districts measured 0.20 ms median
to collect surfaces and 0.08 ms median to register them after warm-up.
Median transfer was about 3.3 kB. These are indicative local timings.
They do not measure GPU frame time or predict how many sites need a fix.

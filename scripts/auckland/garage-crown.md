# Fitting concrete to the driveway

A recessed garage can open onto a convex slope. Even with a level seal
and a toe on the terrain, a straight slab can disappear under the paving
between those ends. The existing garage fit still sets the door height,
threshold, transverse fall and outer edge.

On complete recessed slabs over surveyed terrain, test five strips
inside the opening. Confirm any suspected intrusion against the actual
terrain triangle plus the 132 mm paving allowance. Only then raise a
section halfway down the slab. Split each original triangle at that
section, including its diagonal. This keeps the lateral gradients, UV
coordinates and point heights at the ends. The walking index uses
exactly the same piecewise linear profile. Banks, clipped slabs and
surface-mounted doors retain their existing geometry.

The rise targets 4 mm of cover at failing samples. It cannot exceed
58 mm. A fit must preserve the original direction of fall along the
centre line and stay under the previous longitudinal slope limit of
420 mm over a 1.307 m run. These are modelling limits. The source
terrain cannot locate the exact poured concrete edge or verify a
building's vehicle access. Extreme slopes, mismatched garage elevations
and local crossings near the sides can still cut through.

## Reproduce

Run `node test/garage-crown.mjs` for actual house and shed meshes, two
detail tiers, both walking directions and unchanged controls. Also run
`node test/garage-slope.mjs` and `node test/architecture-garage-surface.mjs`
to check the original sill, public kerbs and supported slopes.

Run `node scripts/auckland/apron-coverage.mjs` for a separate sample of
every seventeenth sheet, starting with index 9 in sorted sheet order.
The pilot used index 4. Within each sheet, take up to 48 eligible homes
and sheds away from boundaries. Rebuild full recessed slabs directly,
including provisional garage layouts. These counts measure the fit on
candidate slabs. Some buildings will use different openings when the
complete wall planner runs.

The 168 sampled sheets with eligible sites gave 3,234 slabs and 1,044,582
interior probes across a denser grid. 422 slabs had a correction, adding
10,276 triangles in the existing material batches. Paving above the
slab fell from 27,964 probes to 16,479. Peaks over 10 mm fell from 395
slabs to 242, and peaks over 30 mm from 157 to 106. Among the 422 adjusted
slabs, 270 retain some overlap on that denser grid. Two had a confirmed
intrusion on the fitting grid that the denser sample missed.

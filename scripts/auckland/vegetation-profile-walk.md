# Close foliage at walking height

At about eight metres a large shrub can show both individual leaves and
photographed branch clusters. A cluster seen nearly edge on draws a long
stripe across the blades. Increasing the depth of the folds or crossing
two photographs made this worse in the street samples. The issue depends
on the projection of each face, including the instance's stretch and lean.

The close garden fragment shader measures both texture gradients in
texels, accounting for the 1536 × 1024 garden atlas. For singular values
`a` and `b` of this 2D gradient, squared length divided by absolute area
is `(a² + b²) / (ab)`. It's independent of rotation and uniform zoom.
The filter leaves faces up to 2∶1 alone. By 5∶1 it reveals the other
folds and individual blades. It fades out from 8.5 to 14.6 m.

Use the same texture read to retire exposed highlights before shaded
branch joins. The linear green pivot 0.087 is near the 57th percentile
of opaque texels in the evergreen cell of both local atlas encodings.
That lets the photographed contours break up the transition over clear
sky. A screen noise threshold left a visible mesh against siding.

The filter concerns sight lines from the eye. The solar shadow pass
keeps the physical silhouette, including branches that can be edge on
to the walker and broadside to the sun. No geometry, placements,
collision envelopes, flower timing, texture fetches or draws change.

## Recheck

Run `node test/vegetation-attachments.mjs`. It projects the actual
cutouts at twelve azimuths, omitting all wood, neighbours and individual
leaves to expose holes. At full strength, occupied samples changed
from 84,897 to 84,124 on the shrub and 92,167 to 90,444 on the hedge.
Also run `test/vegetation-clipped.mjs`, `test/vegetation-close.mjs`,
`test/vegetation-focus.mjs` and `test/vegetation-rows.mjs` with Node.

For comparison use these local camera poses in the order x, z, yaw,
pitch, absolute elevation and vertical field of view in degrees.
Inspect the sides of the first two shrubs against clear sky and siding,
then approach the clipped fronts in the last two pairs.

```json
[
  [-832.36121, 25.47149, -0.68326, 0.08042, 50.30475, 44],
  [17107.72001, 4483.68326, 1.94276, 0.19259, 20.05463, 44],
  [-9902.23838, -4006.63696, -0.00725, -0.03907, 32.20257, 54],
  [-9903.53287, -4013.40322, -0.52038, -0.28471, 32.37578, 59],
  [-11462.65567, 589.58078, 1.61186, -0.09318, 24.75288, 54],
  [-11468.88521, 588.11791, 2.25082, -0.20776, 24.60867, 57]
]
```

# Light on nearby foliage

The approach uses the planted meshes, seasonal cover, shadow maps,
local light field and hemisphere already used by the walking renderer.
There are no added texture samples, draw calls, bindings or geometry.
The crown shapes, growth and calendar remain unchanged.

## Let either face see the light

The near shadow camera in `src/render.js` spans 194 m in depth.
The fixed depth allowance is 0.000046 of this, or 8.92 mm. The normal
offset used for ordinary solid surfaces adds another 14.5 mm at normal
incidence. A two-sided leaf can have either winding relative to the
sun. On the reverse face the offset used to place the receiver **behind**
its own shadow, even on an isolated leaf.

The new receiver keeps the sample on the same light ray. For unit
directions to the light L and normal N, move it toward the light by
1.5 × 14.5 mm × (1 − (N · L)²). The extra offset grows smoothly from zero
at normal incidence to a bounded allowance for the sloping footprint
of the shadow filter. It is identical under N → −N. The caster and the
actual eye position of the leaf never move. The factor is a compromise
between rejecting self-shadow and keeping shadows from adjacent leaves.
Fine overlaps below a shadow texel remain uncertain.

Tree programs use the existing solar axis. The garden programs recover
it from the depth row of the orthographic shadow matrix. Only unencoded
green growth uses the new receiver there. The seasonal flower codes
keep their original projection.

`test/vegetation-receivers.mjs` expands the four bilinear comparison
taps and compares their visibility with ray intersections at triangle
centres on individual indexed shoots. The reference includes woody
supports. Errors are mean absolute differences in visibility weighted by
area projected toward the sun. The 23,648 broadleaf probes use opaque
evergreen shapes. The smaller set covers garden, needle and mangrove
tips. The same receiver applies to the seasonal cutouts, whose texture
alpha is outside this particular comparison.

| Geometry | Shadow texel | Prior error | Revised error |
| --- | ---: | ---: | ---: |
| Broadleaf | 15.14 mm | 0.290 | 0.119 |
| Broadleaf | 36.13 mm | 0.235 | 0.169 |
| Smaller tips | 15.14 mm | 0.301 | 0.188 |
| Smaller tips | 36.13 mm | 0.255 | 0.213 |

## A sky reflection on the leaf surface

Resolved deciduous and evergreen leaves had a direct highlight but
reflected the sky only when wet. Their daylight surface now reflects a
fraction of overhead illumination dependent on the viewing direction
and leaf angle. The reference model uses isotropic GGX, correlated Smith
visibility and Schlick Fresnel with a nominal 0.036 normal reflectance.
The width matches the half power angle of the existing 36th-power dry
and 75th-power wet direct highlights. With exponent p and
q = 2^(−2/p), the GGX squared width is (1 − q)/(√2 − q).
These are rendering assumptions. No individual tree was measured for gloss.

`leafCap` approximates the upper-hemisphere integral with a smooth
cap around the mirror direction, a broad tail proportional to the
projected sky and a polynomial for total return. In the fit, 4,096
half-vector samples per direction followed the GGX distribution.
The independent test integrates uniformly in light direction over
8,192 rays per case. The RMS differences as a fraction of unit sky
radiance were 0.00235 dry, 0.00317 half wet and 0.00352 wet over
4,768 orientations per moisture setting.

A neighbouring wall or denser shoot can hide that sky. The open-sky
component of the local irradiance sample counts unblocked sky rays over
the whole sphere. Double it for a hemispherical fraction and take the
lesser of that and the shoot's existing sky exposure. This is a scalar
estimate. It cannot resolve the shape of a gap in the reflected sky.
The result blends with the previous wet response from 6 to 14 m and in
twilight. No gain is applied across the frame.

## Recheck

```sh
node test/vegetation-receivers.mjs
node test/vegetation-film.mjs
node test/vegetation-skylight.mjs
node test/vegetation-focus.mjs
node test/vegetation-petals.mjs
```

To check the actual WGSL values against the CPU expression, use
`node test/vegetation-film.mjs --gpu` on a WebGPU-capable Chrome host.
The angular tests check the model. They do not supply field measurements
of leaf species, condition or radiance.

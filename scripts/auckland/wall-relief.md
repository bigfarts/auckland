# Relief on weatherboards and rendered walls

The changes apply to the shared `siding` and `plaster` walking materials.
They preserve the measured colours, board counts, wall orientations,
window cuts, shadow maps and skyline. There are no additional texture
lookups, bindings or triangles.

## Reading the timber profile

[BRANZ](https://www.branz.co.nz/design-build/articles/timber-weatherboards)
distinguishes bevel-back and rusticated weatherboards. The viewer
already models both. See the [street observations](street-cladding.md)
and [wall course survey](wall-repeats.md) for source photographs,
licensing and the measured vertical repeats. As a cross-check the five
horizontal board intervals in the latter gave approximately 125–146 mm
in fifteen images. This is the exposed spacing. Board thickness and
condition remain estimates.

A reduced wall used to show two seams side by side, one from the scan
and one from the board profile. Both reduced and detailed walls now
sample the same clear portion of the 21-board scan for each course.
The individual front boards already have geometry. The shader checks
the upward component of the packed normal and the physical spacing to
recognise the 18–19 mm step. Reduced bevel-back walls use their own
pitch and a nominal 18.5 mm step. Coved profiles retain their recess.

Consider a board of exposed height H and step L. A point a fraction t
up its face sees the lower edge of the next board at height H(1−t) and
projection L × t. This lip hides the sun at elevations above that
edge. The cosine-weighted visible arc gives diffuse sky exposure.
For both terms the shader integrates over a pixel and fades to the coarse
response at distance. The sky term accounts for the existing linear
attenuation in the course.

Under a projecting edge, treating the underside as completely black
made the joints look like deep slots, especially on pale walls. Estimate
its diffuse return using half of the obscured sky fraction times the
sampled paint reflectance. For sunlight reflected first off the face
and then the underside, use that reflectance twice. The specular term
still sees only the geometric opening. This approximates a continuous
course of painted timber and can overestimate cover beside window cuts,
corners and flashings.

## Painted render

The live plaster shader is shared across rendered walls, including
roughcast façades. Archival colour and material classes generally cannot
distinguish a finely floated finish from a coarse aggregate on each face.
The shader adds subtle relief on upright surfaces and keeps the
geometric normal for the night curvature tag.

The [plaster scan](https://polyhaven.com/a/painted_plaster_wall)
supplies a height proxy from its filtered linear luminance. Recover the
surface gradient in metres using the two view-space pixel derivatives.
Limit the slope to 0.4 so a dark speck cannot become a deep hole. The
central 90% of the height proxy spans 0.83 mm, with a standard deviation
of 0.25 mm. For context, an NZ [exterior texture finish](https://api.reseneconstruction.co.nz/download.cfm?download=newtds&products=192#page=1)
specifies 1.5 mm grains. Grain size gives a scale check only. Staining
and relief are not separable from this colour image.

Two orthogonal sinusoidal offsets disperse the repeating trowel marks.
Their derivative has norm at most 0.061 × hypot(0.87, 1.38), just
under 10%. In a four by three field of the two-metre scan, correlation
at one repeat falls from 1 to 0.10–0.17 for samples spaced 8–31 mm.
The plaster test uses the existing texture and a local coordinate
field. It does not estimate the age or maintenance of any house.

## Repeat the checks

```sh
node test/wall-repeats.mjs
node test/wall-relief.mjs
python3 -B scripts/auckland/wall-relief.py
```

The existing geometry checks passed on 20 wall meshes with ten
openings, twelve posts and 44 expressed joints. The WebGPU test
reads the emitted board sections, including the 8-bit
normal quantisation, and checks 4,096 footprints against direct
subpixel rays. It tests 32,768 plaster derivative samples, including
a mirrored and a singular projection. The largest absolute sky and sun
errors were below 0.62 and 0.71 levels respectively on an 8-bit readback.

The numerical check needs NumPy,
Pillow and SciPy. It reads the plaster and [timber](https://polyhaven.com/a/white_planks_clean)
assets already listed in the [credits](../../public/credits.txt).
At 1.95, 3.91 and 7.81 mm per pixel the computed plaster tilt falls
from 9.71° to 3.49° and 0.97° RMS. A grazing light 60° off the base
normal has mean diffuse response within 0.007 of the flat reference.
These are controlled model checks and do not validate the individual
wall profile against a site measurement.

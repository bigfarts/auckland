# Roof relief at street level

Two walking materials use the existing samples and a local physical scale.
Neither needs another map or sampler. The extra triangles are confined
to the ends of the near concrete ridge caps. Survey colours, house
positions, roof planes, collision shapes and the skyline are unchanged.

## Interlocking tile

For the [existing mould](architecture-tile-relief.md) the nominal
326 mm exposure includes a 4.7% bevel. The 15.2 mm ramp falls away
across that bevel, giving about 14.5 mm of rise. For comparison,
[Monier NZ's Hacienda](https://www.monier.co.nz/roof-tiles/concrete/hacienda/)
has a 420 mm length and a 78–125 mm adjustable headlap, equivalent to
295–342 mm of exposure. This comparison checks scale only. The model
retains [measured repeats](architecture-courses.md) where available.
Individual profiles and tile brands remain unknown.

From the street, foreshortening made the bevel disappear. The shader
projects a two-segment section onto the pitch plane. A nose seen from
below takes up more of one course, leaving less of its top visible.
Integrate the inverse map across the pixel and apply the same offset
to pigment and normals. The eight column seats follow the generated
map and the large rolled edge shifts the local lap. Projected growth
is capped at 24.5% of a course and fades as either repeat becomes
unresolved. The method does not trace shadows or move the roof outline.

In matched 1,485 × 992 renders of Sydney Street (3813164), the first
dark lap below the centre changed from 1.95 to 4.71 pixels wide.
The triangle and camera project its modelled run and rise to about
4.8 pixels. For this check, take the median displayed luma in columns
670–821, then the width at half contrast over rows 493–519. Use the
first and last three rows for the bright reference. This checks the
appearance of a modelled section, with no claim of a site measurement.

## Ordinary corrugated roofing

[NZ Metal Roofing Manufacturers](https://www.metalroofing.org.nz/corrugate-profile)
give a standard 76 mm pitch and 17.5 mm depth. Smaller and deeper
variants exist. The existing 4.65 m scan repeats 61 times, giving
76.23 mm between crests. The [aerial survey](architecture-native.md)
cannot resolve this pitch. All measured wide ribs keep their previous
handling, including the separate folded profile.

Integrate the existing scan at 64 phases, removing any gradient bias.
Run the following with NumPy and Pillow in the project root.

```python
import numpy as np
from PIL import Image
p = 'public/assets/detail/corrugated_iron_03_nor_gl.jpg'
n = np.asarray(Image.open(p), dtype='f') / 127.5 - 1
s = (-n[:, :, 0] / np.maximum(n[:, :, 2], .1)).mean(axis=0)
phase = (61 * (np.arange(len(s)) + .5) / len(s) - .0217) % 1
bins = np.floor(64 * phase).astype(int)
g = np.bincount(bins, weights=s) / np.bincount(bins)
h = (4650 / 61 / 64) * np.cumsum(g - g.mean())
print(round(np.ptp(h), 2), round(np.ptp(h) * .81 * 2.7 / 4.65, 2))
```

The native and rendered equivalents are 18.83 and 8.86 mm. The
shared tangent normalization scales transverse slopes by 2.7/4.65
and the material applies another 0.81. The shader restores nominal
17.5 mm transverse relief on resolved, metric sheets. It keeps the
along-crest wear and blends back to the old response between 0.09
and 0.32 waves per pixel, or at a grazing angle across the crests.
The derivatives of position and wave phase check the physical period
so a differently mapped trim piece avoids this correction.

In three matched 1,485 × 992 daylight comparisons, the central
480 × 176 crop at (502,460) gave these display luma statistics.
Higher variation indicates stronger crest highlights and shading.

| Street | Mean before → after | Standard deviation before → after |
| --- | ---: | ---: |
| George Street (2664695) | 103.8 → 100.6 | 15.0 → 27.1 |
| Buttle Street (3953724), grazing | 201.1 → 201.4 | 24.1 → 24.1 |
| Derrimore Heights (4142982) | 106.5 → 106.4 | 16.7 → 31.5 |

## Corrugation viewed from an angle

The measured tangent wave above gives first and third cosine coefficients
of about 9.04 mm and −0.29 mm after scaling to a 17.5 mm depth. For angle
`a` around a period, use `9.038 cos(a) − 0.288 cos(3a)` mm. At a matched
physical repeat, intersect the view ray with this profile using two Newton
steps. Move the scanned pigment, tangent normals, fasteners and overlaps
together. The original shift of 0.0217 periods locates the crest. When the
projected transverse slope approaches self-occlusion the correction fades
back to the original filtered material. Along each groove, cap the eye
slope at four to limit unstable displacements close to the skyline.

The next wave can block direct sunlight. Measure the height between
the light tangent and the current point and smooth the shadow boundary
over the pixel. One diffuse reflection from the opposite side also
replaces part of the sky visible inside the trough. The shader uses
four harmonics for this angular response. To reproduce the coefficients,
divide one period into 1,024 parallel strips. For a strip with surface
slope `m`, let its upward unit normal be proportional to `(−m, 1)`.
Between strips separated by distance `r`, integrate the product of their
two positive incidence cosines times the emitting strip's length divided
by `2r`. Reject occluded pairs by tracking the largest rise divided by
horizontal run seen so far in either direction. Project the visible
fractions onto cosine harmonics. Repeat with the incoming normal and
tangential components to obtain the two scattering curves. Limit the
tangential response at 1.85 times the normal component and fade it as
the opposite bank enters shade. The test implements an independent
discrete integral at a different resolution.

The [WebGPU comparison](../../test/roof-projection.mjs) covers 8,192
positions and angles. Against a bisected ray, peak discrepancies were
0.009 mm across and 0.037 mm along the sheet. A 2,048-step shadow
reference differed by less than 0.00001 in visibility. The average
absolute difference in reflected sunlight against the
[strip integration](../../test/iron-strips.mjs) was 0.0012 of unit
incident light. These figures check the numerical approximation of
a standard section. Individual sheet depths, paint and corrugation
damage cannot be resolved from the aerial photos.

This is a local material effect. It keeps the building's silhouette,
walkable geometry and the separate wide folded sheets unchanged. No
additional images, samplers or shadow maps are needed.

## Hip and ridge sockets

The detailed concrete shell overlaps its neighbour by 17 mm but has
a 19 mm step in radius. Sight lines across this step could see sky
through the hollow ring. Three triangles close the exposed arch and
the first open end of each run has a matching return. The full bell
meets a narrower neck under the overlapping tile. Only the buried
part loses two facets. Short extensions share rings and preserve the
actual cut at the fascia. For seven detailed tiled houses the aggregate
triangle count rose from 52,847 to 53,746 (+1.7% for those houses).
The change applies at the closest level only.

For a geometric check at Sydney Street, project the actual near tile
and paint triangles with front-face culling. In the 400 × 120 rectangle
at (0,320) of the 22° view, 373 pixel centres below the top of the
ridge saw through the mesh. After closure that count is zero. At
four samples per axis the corresponding counts were 6,388 and zero.

## Checks

```sh
node test/architecture-tile-relief.mjs
node test/architecture-sheet-finish.mjs
node test/architecture-ridge-stops.mjs
node test/architecture-hip-rays.mjs
node test/roof-projection.mjs
```

The hip test checks 28,800 oblique slices through generated caps.
The WebGPU test compares 16,384 projected tile samples with independent
64-ray integrals and checks 768 values of the metal fade. On the review
device the largest tile discrepancy was under 0.002 mm against this
piecewise reference. The projected coordinate remained monotone.

Comparison views use local X, Z, yaw and pitch in radians, eye elevation
and vertical field of view in degrees, in the order used by the viewer.

```json
[
  [2241.85561, -6054.28373, 2.5719, -0.03443, 32.75168, 48.0],
  [2252.76757, -6059.77328, 2.19754, 0.122, 30.39991, 22],
  [-13612.65223, -11247.38094, -0.60286, -0.47914, 23.1281, 48.0],
  [3385.03097, 1963.94222, 1.49585, -0.32076, 55.42641, 48.0],
  [12348.20856, 14948.13491, 0.50172, 0.04303, 54.48757, 48.0]
]
```

## Short eaves below a higher ridge

The [two gables above a stepped wing](street-cladding.md#paired-gables-above-a-recessed-wing) terminate at different heights. Interpolating the two corner mitres had moved each barge crest sideways from its ridge, leaving 18–21 cm of bare metal. For a measured roof, use only the end of a drawn ridge within 1 mm of the pitch junction. Require a nearly perpendicular exit, a level continuation along the ridge and enough roof under both shoulders of the 232 mm tile. The rise under each shoulder at the wall and outer end must match the apron slope within 9 mm. Retain all clearance checks on windows, lintels, gutters and narrow openings.

The short level panel beside the lower gable carries the same roofing to the two exposed edges. For panels 1.3–2.6 m long, accept only a shallow clip beside a supported pitch, with both an end wall and a side wall. Keep the material, rib direction and phase from that pitch on the flat sheet. Its own level normal meets both aprons.

In the 11,558-roof sweep in `node test/architecture-ridge-stops.mjs --all`, the check found 1,336 further metal stops and 573 further concrete tile sockets. The count of regular end triangles stayed at 1,776. In the 6,496-roof sweep in `node test/architecture-eave.mjs --all`, 224 additional apron strips passed both checks against the adjoining surface. These tests vary surface and distance across real plans. The sweeps measure continuity in the model. The type of ridge cap on each real house remains uncertain.

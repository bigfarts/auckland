# Small crown silhouettes

The generic shrub used a rounded, evenly tapered shell. The largest
drops in the visible width of its upper branches occurred as the camera
moved between levels. A photograph covering several leafy tips can have
mostly empty corners.

## Survey comparison

[Sample the 1 m surface and terrain rasters](vegetation-shrub-shape.py)
assembled by [street-surveys.py](street-surveys.py). These are the
Auckland 2024 Part 1 and Part 2 DSM and DEM from Toitū Te Whenua Land
Information New Zealand, CC BY 4.0.

Take one in seventeen viewer pages on a fixed diagonal grid. Use
anonymous 3.0–4.2 m peaks outside groves with both radii at least
1.5 m and geometric mean radius at least 41% of height. Discard
incomplete 11 m windows, centres outside 75–125% of the archived
height, neighbouring taller structures inside the footprint and
closed stands with no local gap. An outer gap requires that the 20th
percentile height beyond the nominal radius is at most 20% of height.

At 65% of peak height, follow the recorded lean and trace 24 radial
lines. Use bilinear interpolation to estimate the first gap along each
line, stopping at the archived ellipse. Report mean reach as a fraction
of radius and variation between directions as standard deviation divided
by mean. The 198 survey pairs yielded 14,214 small crowns on 150 pages.
The median reach was 0.843, with quartiles 0.764 and 0.914. The median
relative variation was 0.164. The 1 m inputs smooth small branches and
may merge nearby trees. These are population estimates for the shape
of low woody foliage. They cannot identify individual plants or species.

## Visible geometry

Compare the actual texture alpha on triangles in the shrub mesh. In
each of the same 24 angular sectors, take the outermost opaque sample
above 65% of the model height. This approximates what is visible from
above. It does not assume that a laser return and a leaf photograph
measure the same boundary.

| Level | Previous reach | Revised reach | Previous variation | Revised variation |
| --- | ---: | ---: | ---: | ---: |
| Near | 0.747 | 0.841 | 0.081 | 0.119 |
| Middle | 0.680 | 0.853 | 0.131 | 0.153 |
| Far | 0.476 | 0.711 | 0.477 | 0.247 |

Group the upper tips around leaders with differing inclinations. Wider
branches sit lower. At a distance, lift the visible centres of broader
sprays and turn their transparent corners inside the existing entrance
envelope. Keep the same shoot count, anchor joints and random draws.
This affects the ordinary shrub only. Seasonal flowers, clipped screens
and explicitly pruned shapes use their prior geometry. Regenerate the
clearance profiles whenever the geometry changes. The refresh also
updates the stale supports for existing clipped topiary.

The approach and opacity checks use the model vertices at every level.
Use the paired TIFF directory as the argument to the survey script.

```sh
python3 scripts/auckland/vegetation-shrub-shape.py survey
node scripts/auckland/vegetation-profiles.mjs --check
node test/vegetation-attachments.mjs
node test/vegetation-shrubs.mjs
node test/vegetation-clearance.mjs
node test/vegetation-shapes.mjs
```

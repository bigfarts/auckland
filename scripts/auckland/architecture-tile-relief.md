# Calibrating interlocking roof tiles

This is a shared surface, used by the street mesh wherever its covering
is `panTiles`. The separate [course survey](architecture-courses.md)
still determines the repeat along each measured slope. No roof labels,
building colours, positions or skyline records change here.

The 512 × 512 pigment and tangent normal maps have eight units along
each axis. Relief comes from a common height field with a shallow
lateral interlock, a rolled edge and a nose over the preceding course.
The reference width is 273 mm, the reference exposure 326 mm and the
nominal nose height 15.2 mm. Those dimensions describe the model.
The imagery does not measure individual lips, wear patterns or bevels.
The shader accounts for the map aspect, keeps the local swatch and
aerial modulation, and varies wet roughness on the mineral surface.
Folded metal keeps its own joint and enamel reflections.

## Reproduce the comparison

Use the local inputs and Python environment from the
[course workflow](architecture-courses.md). The photo reference uses
its native 7.5 cm manifest only. It does not use the overview control
blocks. The second command caches the extracted windows on request.
The optional `--baseline` argument accepts the earlier colour and
normal maps in that order, 512 × 512 RGBA8 each, with the old tangent
scale. The comparison below used `finish(true)` from `architecture-finishes.js`
at `d3e61671` for that baseline.

```sh
node test/architecture-tile-relief.mjs "$OUT"/tile.raw
python3 -B scripts/auckland/architecture-tile-check.py \
  "$OUT"/courses.json "$OUT"/tile.raw --survey "$SURVEY" --rgb "$RGB" \
  --samples "$OUT"/samples.npy
node test/webgpu-variants.mjs
node test/webgpu-shaders.mjs
```

The native survey identified 31 tiled roofs in this sample. Retain
stable interior windows on these roofs, including the weaker responses.
1,556 windows met the interior, slope, exposure and signal thresholds.
The calibration simulates the same 75 mm ground sampling at each roof's
measured repeat and median slope. Five image rotations, three light
elevations and eight azimuths give 3,720 samples. Use the survey's Hann
window and Fourier bins, then take a median per roof so a large house
does not dominate the result.

| Median across roofs | Row power | Rib power | Row / rib ratio | High-pass RMS / grey |
| --- | ---: | ---: | ---: | ---: |
| Native imagery | 0.437 | 0.085 | 4.90 | 1.27% |
| Earlier maps | 0.248 | 0.717 | 0.35 | 1.64% |
| Revised maps | 0.663 | 0.141 | 4.76 | 1.04% |

Row power is the fraction of in-band energy along the slope gradient,
where the crosswise laps register. Rib power is the corresponding
fraction perpendicular to the gradient. The ratio uses a small guard
of 0.001 in the denominator. It is computed per window before taking
medians. The reference informed the model, so this is calibration.
The shared relief remains more regular than the aerial data and the
two directions account for a larger fraction of its energy. The
simulation uses diffuse shading, an approximate pixel footprint and
a small optical blur. Occlusion, compression and the viewer's full
WebGPU lighting and camera response can change the result.

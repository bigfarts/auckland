# Daylight on covered streets and painted joinery

## Local indirect light

A small opening under a verandah may admit only a handful of the grid's sky
directions. Changing which ray sees that opening leaves square patches of
uneven illumination in a continuous surface. The [shop volumes](shop-light.md)
let those rays travel through covered public space in the first place.

The final pass on the fine light grid now weights the centre twice and
each directly adjacent air cell once. A second pass fades in as the
fraction of all directions reaching sky drops from one third to one sixth.
The axes are the three grid axes in both directions. Neither pass can
walk across a solid voxel or cut diagonally across a corner. Occupied cells,
including foliage, keep their existing values. Both passes operate on the
linear sum of incident colour, the first directional moment and the
sky weight. Normalisation and square-root encoding happen afterwards.
Direct sunlight and the entire coarse volume keep their original values.

The WebGPU solver reuses the two outgoing light buffers once the last
beam has finished. The Rust implementation of the same worker calculation
reuses the wide grid after encoding. Neither path reads back another
volume or adds a texture lookup per visible pixel. A volume has finite
resolution. Features narrower than a cell can still leak or block light.

## Painted trim

The painted joinery uses a satin dielectric with a nominal index of
refraction of 1.5 and GGX masking and shadowing. Weathering changes
the roughness locally. Surface normal variation across a pixel broadens
the highlight on small mouldings. The solar lobe uses the existing sun
visibility test. The other lobe samples the prefiltered environment at
the corresponding roughness and uses the local light grid for shelter.
A fitted directional integral apportions the reflected and diffuse
components. The extra lobe fades from 31 to 66 metres. Paint ageing,
roughness and reflectance are material estimates.

## Verification

* `npm run radiance` builds the checked-in worker binary from Rust.
* `node test/radiance.mjs --all` includes a closed black room with
  exterior daylight. No sky, direct or reflected light may enter it.
* `node test/radiance-gpu.mjs` compares an independent replay with
  the Rust worker. `node test/radiance-gpu-browser.mjs --all` compares
  the WebGPU worker with Rust for all three grid sizes and four skies.
* `node test/webgpu-validation.mjs` compiles the viewer stages and
  checks 11,520 timber projections. The coating test integrates the
  actual solar function over the hemisphere at 64 view cosines and
  16 roughnesses using 96 × 96 GGX half-vector samples per case.
  It checks the fitted reflected fraction and rejects backlighting.

# Editing Auckland’s WGSL

The development server and GitHub Pages import [the same shader modules](../../../src/wgsl). Edit a WGSL function, save and reload. Files ending in `.wgsl.js` contain WGSL in template literals. ES modules let the viewer share functions and set constants such as the cloud march length before passing source to `GPUDevice.createShaderModule`. There is no translation, archive or generation step.

## Finding an effect

- [Named passes](../../../src/wgsl/passes.js) include sky, atmosphere, water, lamps, reflections, the lens and the exposure meter. For example, `photograph/focus` uses [photograph.wgsl.js](../../../src/wgsl/photograph.wgsl.js).
- [Surface materials](../../../src/wgsl/surfaces/index.js) include houses, roads, railway fittings, vegetation and wet glazing. Follow a vertex or fragment reference to `vert.js` or `frag.js` in that directory. Each array lists the WGSL declarations for one stage in order. Related materials share light transport, shadow filters, projection and surface functions.
- [Radiance compute](../../../src/auckland/radiance-wgsl.js), [frame operations](../../../src/webgpu/frames.js) and [texture copies](../../../src/webgpu/webgpu-textures.js) live with their WebGPU dispatch code.

The [library](../../../src/wgsl/index.js) joins declarations the first time a stage is requested. The [device adapter](../../../src/webgpu/programs.js) reuses modules across draws. To add a new material or feature, see [coverage and selection](VARIANTS.md).

## GPU interface

Each stage has a `main` entry. [layout.js](../../../src/webgpu/layout.js) reads the declared interface once. It handles the types used here, including aligned matrices and light arrays. Keep declarations in the forms used by the adjacent shaders. Extend the reader and test any new layout before using it.

- Group 0 holds one optional uniform struct per stage. Binding 0 is the vertex block and binding 1 is the fragment block.
- Group 1 holds textures. Put a sampler immediately after its texture where sampled. A texture used only with `textureLoad` needs no sampler. The texture and sampler slots must be unique across both stages.
- Use the material's attribute and resource names where possible. [Aliases](../../../src/wgsl/aliases.js) map GPU names to the corresponding JavaScript properties. An instance matrix takes four consecutive locations.
- Use the existing projection helpers for the camera and shadow maps. Keep WebGPU depth in the 0 to 1 range and apply each texture orientation correction once.

## Checks

From the project root, use Node 22.15 or later. The first three commands work without a GPU. The last two need local Chrome with WebGPU. The browser walk uses a running development server.

```sh
node test/webgpu-variants.mjs
node test/webgpu-shaders.mjs
node test/webgpu-scene.mjs
node test/webgpu-validation.mjs
URL=http://127.0.0.1:5196/ node test/webgpu-browser.mjs
```

The Chrome validation test compiles every registered stage with WebGL disabled. The walk also checks rendering, resizing, readback and the unsupported state. Exercise the affected effect in a scene as well. For example, run `test/water-wind.mjs` for wave displacement or `test/contact-light.mjs` for depth sampling.

Run `node test/contact-reach.mjs` to compare screened diffuse light against
a known angle. A wall that rises by height h at distance d blocks a fraction
(1 − d / √(d² + h²)) / 2 of the cosine-weighted sky. For a ramp, measure d
to its crest. The test includes the 0.98 gain in the reference and leaves
distance falloff in the shader. It checks 9–160 mm steps, inclined sides,
wide views, and travel frames. A bare plane must stay bright. The sun and
reflected colour tests run separately in `test/contact-light.mjs`.

For independent offline diagnostics, dump plain WGSL to a fresh temporary directory and run the optional Rust checker. Its output includes uniform spans, field offsets and strides.

```sh
work=$(mktemp -d)
node scripts/auckland/wgsl/variants.mjs --out "$work"
cargo run --locked --quiet --manifest-path scripts/auckland/wgsl/checker/Cargo.toml -- "$work"/*.wgsl
```

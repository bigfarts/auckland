# Material selection and coverage

Run `node scripts/auckland/wgsl/variants.mjs --verify` at the project root with Node 22.15 or later. This checks the real material constructors on CPU. It substitutes canvas and texture data, then runs the same material hooks, [selectors](../../../src/webgpu/selection.js) and [shader library](../../../src/wgsl/index.js) as the viewer. It does not write files unless requested.

For each recipe the sweep verifies that the selected pair exists, has the expected stage entries, uses distinct binding slots, fits the WebGPU limits checked by the viewer and has an unambiguous draw cache key. Every registered surface variant and named pass must be reached. The sweep covers three quality settings, the optional relief paths and transitions such as preparing glass for rain.

## Tracing a draw

```sh
work=$(mktemp -d)
node scripts/auckland/wgsl/variants.mjs --out "$work" --audit "$work/draws.json"
```

Search `draws.json` for a material or effect. Each row names the pass, selected variant, scene recipe, quality, relief setting and the two stage indices. Inspect the corresponding `.vert.wgsl` and `.frag.wgsl` files and their entries in `manifest.json`. Indices only describe this run. Several recipes can use a single stage. The browser never reads these diagnostic files.

## Adding a material

1. For a custom pass, set the material's `wgslProgram` and register its factory in [passes.js](../../../src/wgsl/passes.js). For a surface, use a stable finish name in `customProgramCacheKey` and add its feature combinations to [the surface registry](../../../src/wgsl/surfaces/index.js).
2. Select using flags that change the shader or resource layout. Keep camera position, time, weather intensity and other values that can change every frame in uniforms.
3. Exercise the actual constructor and mesh signature in `variants.mjs` or `procedural.mjs`. Cover relevant combinations of quality, texturing, sidedness, instancing, shadows and output colour space. Include a regression in [the material test](../../../test/webgpu-variants.mjs).
4. Run the [CPU and browser checks](README.md#checks) and inspect the affected scene.

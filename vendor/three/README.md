# Three.js in Auckland

This directory contains a local modification of Three.js r187. See [LICENSE](LICENSE) for the terms. The source viewer, development server and offline copy use the same files.

The renderer keeps Three’s scene traversal, culling, sorting, render targets, material parameters and draw dispatch. The local changes remove the built-in shader sources, compiler, linker and browser GL context creation. `ShaderMaterial.wgslProgram` selects a named pass. Other materials select a surface from their type, finish and active features.

Some class names, constants and helper names still refer to WebGL. The renderer uses the JavaScript [draw adapter](../../src/webgpu/context.js) supplied by [render.js](../../src/render.js). The [backend](../../src/webgpu/backend.js) records commands on a WebGPU device. An unsupported browser stops before the walk.

When updating Three, preserve the named pass and cache keys, material copy and serialization, the interface to `createWGSLProgram` and the parameter definitions used in the [coverage sweep](../../scripts/auckland/wgsl/VARIANTS.md). Keep the environment filter's sample count in sync with [environment.wgsl.js](../../src/wgsl/environment.wgsl.js). Run the [shader checks](../../scripts/auckland/wgsl/README.md) before replacing these files.

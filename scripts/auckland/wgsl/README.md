# Offline conversion of captured Three.js materials

Use these tools to regenerate Auckland's WebGPU programs after changing a shader or capturing more material variants. The published application needs only the generated table and its renderer. Conversion runs on a developer machine with CPU tools.

## Rebuilding the published table from this checkout

The program library ships with the viewer. The following steps are for
developers who have changed material code, the scene passes or the translator.
Node 22.15 or later is required for the material sweep. Follow the toolchain
versions below. Run the commands at the repository root.

```sh
tools=scripts/auckland/wgsl
work=$(mktemp -d)
cargo build --release --locked --manifest-path "$tools/checker/Cargo.toml"
export AKL_WGSL_CHECKER="$PWD/$tools/checker/target/release/akl-shader-check"
node "$tools/variants.mjs" --out "$work/materials"
node "$tools/scenes.mjs" --expand "$work/scene"
python3 -B "$tools/build.py" --captures "$work/materials" "$work/scene" --out "$work/wgsl" --validator "$AKL_WGSL_CHECKER"
node "$tools/check.mjs" "$work/wgsl" "$work/materials" "$work/scene"
node scripts/auckland/webgpu-pack.mjs "$work/wgsl" "$work/publish"
node "$tools/variants.mjs" --verify --compiled "$work/wgsl" --library "$work/publish/programs.bin"
cp "$work/publish/programs.bin" public/assets/webgpu/programs.bin
node test/webgpu-scene.mjs
node test/webgpu-variants.mjs
```

Run `node scripts/auckland/wgsl/variants.mjs --verify` for a fast check of
the current source and published keys. The full check above also compares
the generated WGSL and reflection metadata after depth sampling has been
adapted for publication. Ordinary materials, instancing, weather, terrain,
camera and photographic passes all come from the current source. The small
`scenes.gz` archive preserves two historical pool variants. See
[VARIANTS.md](VARIANTS.md) for coverage and extension details.

To record a new layout missing from the sweep, open a development build
with `?debug&gpuDebug&recordShaders`. Each linked program stores its
source pair and whether it already exists in `view.gpu.record`, keyed by
its source hashes. A diagnostic run can report missing shaders and skip
their draws. Use it to collect inputs only. Store the added pairs using the
format below, then merge them with
`node scripts/auckland/wgsl/scenes.mjs --update "$work/materials" NEW_PAIRS`.
Run the expansion and validation steps again and verify the final
viewer with diagnostics off. Recording uses the same WebGPU renderer as
the walk.

## Building and checking a table

Use Python 3.10 or newer, Node 20 or newer, and the following executables on PATH. The tested versions were `glslang` 16.7.0, `spirv-val` from SPIRV-Tools 2026.4 and `naga` from naga-cli 0.20.0. Pin the Naga CLI version because the adapter recognises its WGSL output conventions. The optional Rust checker uses Naga 30.0.2 via its own lockfile.

Each input folder contains a `manifest.json` array whose rows start with a numeric string ID. Keep the exact submitted UTF-8 shader sources as `ID.vert` and `ID.frag`, including their original whitespace and line endings. Provide all sets of captures needed for the publication together. The following commands run from the Auckland project root. Set `CAPTURES` to the parent of the capture folders and `OUTPUT` to a separate build directory.

```sh
tools=scripts/auckland/wgsl
cargo build --release --locked --manifest-path "$tools/checker/Cargo.toml"
export AKL_WGSL_CHECKER="$PWD/$tools/checker/target/release/akl-shader-check"
python3 -B test/webgpu-shaders.py -v
python3 -B "$tools/build.py" --captures "$CAPTURES" --out "$OUTPUT" --validator "$AKL_WGSL_CHECKER"
node "$tools/check.mjs" "$OUTPUT" "$CAPTURES"
```

When using a shared Cargo target folder, point `AKL_WGSL_CHECKER` at that binary. Building without `--validator` skips the independent WGSL layout check. Use the checker when preparing a release. The unit tests skip their compilation test if any required CLI is missing.

You can also pass several individual folders after `--captures` and to `check.mjs`. The first capture's records keep their frame order, including repeated programs. Additional folders contribute unseen keys only. A parent folder expands to its immediate capture subfolders in sorted order. Existing numeric IDs are retained for known keys on incremental builds. Consumers should select a program by its key.

Each result consists of `ID.vert.wgsl`, `ID.frag.wgsl` and `ID.json`. After validating all pairs, the builder writes changed files via atomic replacements and publishes `manifest.json` last. Use that array for packing. Unreferenced files left by older captures can be ignored. A sibling `.OUTPUT.compile` directory caches intermediate results by source, varying locations, script contents, checker binary and compiler versions. Use `--cache` to choose another cache location.

## Rendering contract

- The lookup key uses independent FNV-1a hashes of the vertex and fragment source strings. Each hash iterates JavaScript UTF-16 code units. The lower-case hexadecimal hashes are each eight characters and joined with a hyphen. The Node audit reproduces that browser calculation directly from all captures and checks coverage.
- The vertex wrapper converts GL clip depth to WebGPU's range and negates clip Y. This keeps offscreen texture rows, fragment coordinates and derivative orientation consistent with the captured GL programs. Reverse the winding convention for culling and front-facing tests. Flip the image once for final presentation.
- Group 0 contains the active uniform buffers at bindings 0 for vertices and 1 for fragments. A missing block is `null`. Use WGSL `byteLength` and each field's byte `offset`, `count`, `arrayStride` and `matrixStride`. Array field names include `[0]`. Matrices are column-major. Boolean storage uses a 32-bit integer. The Rust check independently reconstructs offsets and array strides from the exact WGSL bytes.
- Group 1 assigns even texture bindings and odd sampler bindings within ranges 0–31 for vertices and 32–63 for fragments. A texture used only for texel loads or dimensions may have `sampler: null`. The `kind` is the original GLSL sampler type. A `depth` texture needs a depth view. A comparison sampler requires a comparison binding, with mip zero for the scene's shadow maps. For direct depth reads, `webgpu-depth.mjs` adapts the sampled texture type and scalar lookup before packing. Its list covers the viewer's camera, rain, reflections and lamp depth maps. Update that list when introducing a direct depth sampler. The verifier applies the same transformation to a fresh translation.
- Attributes map GL names to WGSL locations. For matrix attributes bind `count` consecutive column locations. Multi-column varyings are similarly split and reconstructed with their interpolation mode preserved.
- Each fragment module always includes a derivative-uniformity diagnostic directive. The scene samples textures inside varying control flow. Suppressing the diagnostic allows these branches but does not guarantee defined derivatives along every edge. The pinned CLI validates the module body and the optional newer checker validates the entire module including this directive.

## Scope

The converter targets Three r187 GLSL ES 3.00 material captures from this scene. It expands macros with glslang, adapts IO and texture helpers, compiles optimised Vulkan 1.1 SPIR-V, validates the intermediate and emits WGSL using Naga. Helpers with a sampler as the first argument are specialised for each texture. The current converter supports the scene's one-element sampler arrays and square 3×3 or 4×4 uniform matrices. Larger sampler arrays, nested uniform arrays and scalar arrays with insufficient WGSL stride need additional handling. The portable target allows 16 input locations, 16 interstage locations and 16 texture pairs per stage.

These checks cover source identity, stage interfaces and memory layout. Browser pipeline creation, platform-specific WebGPU validation, pixel comparisons and performance still need to be checked on the target renderer.

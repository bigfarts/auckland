# WebGPU program coverage

Run at the Auckland project root with Node 22.15 or newer. The fast check derives shader sources on CPU without creating a browser, a canvas context or a graphics device. It leaves the checkout unchanged.

```sh
node scripts/auckland/wgsl/variants.mjs --verify
```

The check expands the current material and camera recipes, hashes each exact source pair with the viewer’s key function and compares the complete set with `public/assets/webgpu/programs.bin`. It reports missing programs by pass name and quality, stale keys, invalid stage references and unused modules. Optional `--audit PATH` writes every recipe, its quality and relief settings and the resulting key. `--root PATH` selects a different checkout. Keep the inputs unchanged during a run.

## Updating a shader

Use the rebuild commands in [README.md](README.md) after changing GLSL, material creation, camera passes, the converter or vendored Three. Rebuild from an empty output directory when checking a release. Verify the candidate pack before copying it into the published asset directory.

```sh
node scripts/auckland/wgsl/variants.mjs --verify --compiled "$work/wgsl" --library "$work/publish/programs.bin"
```

`--compiled` reads a reference WGSL directory produced by `build.py`. It runs the publication depth-sampler rewrite on the source and texture metadata, then compares the exact WGSL bytes and binding layouts of every program. `--library` overrides the packed file to check. Runtime shader lookup uses exact keys, so even whitespace changes in shader strings require rebuilding the table.

## Covered cases

`variants.mjs` invokes the vendored Three source builder and the same material hooks as the viewer. Texture pixels, worker jobs, geometry batches and weather surveys are simulated where only their input layout matters. The sweep includes house and regional materials, depth passes, street vehicles, trains, ferries, loading before and after rain bindings, reflection probes, lamp projections and the instanced southern star field. It includes alternate program names for tree species which can share a Three cache key and arrive in either order.

`procedural.mjs` constructs the camera and lens passes, including exposure, temporal history, screen resolve, focus, both photographic colour paths, reflection conversion and PMREM. It also covers terrain scales, distant vegetation, sea, rain, cloud layers, signage, tower and bridge materials. Regenerate these cases from source when editing them. The two historic pool programs in `scenes.gz` predate the current lane-marking shader. They preserve the prior keys for compatibility. Both current pool programs are generated.

## New material layouts

For a new pass, add an example using the actual constructor and mesh layout, including each quality or lighting setting that changes either shader. Add a regression assertion to `test/webgpu-variants.mjs`. If a pass is initially available only from a diagnostic visit, use the capture workflow in [README.md](README.md). To check what a diagnostic run missed, supply one or more `--captures FOLDER` options with `--out EXTRA`. Use distinct input and output folders. Omit `--captures` for publication checks.

When a formerly archived case becomes reproducible, use `node scripts/auckland/wgsl/scenes.mjs --update "$work/materials" "$work/materials"` once with the complete sweep from the original source revision. This drops only entries already generated, so the archive cannot conceal stale keys after later edits. The published viewer loads the program library and has no dependency on these scripts. Rendering and performance still need a device-side check.

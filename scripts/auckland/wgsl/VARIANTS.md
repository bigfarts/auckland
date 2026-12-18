# Additional shader coverage

Use `variants.mjs` with Node 22.15+ from the Auckland app directory. It generates the material combinations the recorded visits missed. Run it after the capture step and each time a material or the vendored Three version changes.

```sh
tools=scripts/auckland/wgsl
node "$tools/variants.mjs" --captures "$CAPTURES" --out "$EXTRA" --audit "$EXTRA.json"
python3 -B "$tools/build.py" --captures "$CAPTURES" "$EXTRA" --out "$OUTPUT" --validator "$AKL_WGSL_CHECKER"
node "$tools/check.mjs" "$OUTPUT" "$CAPTURES" "$EXTRA"
node test/webgpu-variants.mjs
```

Set `CAPTURES` to the existing capture parent, `EXTRA` to a separate generated source folder and `OUTPUT` to the separate WGSL output folder. Keep the three folders disjoint. The optional audit lists the material, quality, relief setting and exact runtime key for each case. The generator accepts repeated `--captures` options for separate inputs. With no capture arguments it produces the full set it can derive. `--root PATH` selects a different app source tree.

The generator inspects the actual vendored source builder and invokes the material hooks on Node. Asset textures have placeholder pixels and correct map presence. No GPU or browser is opened. The published app does not load this generator. The developer must regenerate the programs when shader code changes.

Cases include all registered regional materials, vegetation instances and their depth passes, trains, street vehicles, ferries, water effects, projected lights, both 8-bit and half-float exposure meters, the southern star field and terrain transitions. The night-sky material uses instanced quads. Its source does not depend on catalogue data, so the generator mounts a single dummy star offline. Use `node test/webgpu-stars.mjs` to verify the actual catalogue and pixel profile. The generator varies quality, relief, the 256 and 512 pixel reflection probes, shadow settings, instance colours and transparent front and back faces. Transparent fleet and harbour glazing can be visible before its rain bindings are installed, so both phases are included. It retains distinct keys for plant species that share a Three cache key because loading order can affect the first material's `SHADER_NAME` declaration. The packer can deduplicate byte-identical WGSL stages.

Keep the original captures in the combined table. They include additional renderer-managed passes, screen and photograph output, and weather simulations. No hash relaxation or guessed program substitutions occur. New scene passes, modifications to the Three source generator, additional geometry layouts and changes to light counts need their own captures or cases. The audit and checks cover source availability and shader layouts. Device-side rendering still needs verification.

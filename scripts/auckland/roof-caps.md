# Retaining neighbouring flat roofs in the distant mesh

The packed AKV2 stream can end one building with upper walls and a flat
top, then immediately start the next building with its old roof and
walls. Both roofs use material 19. Replacing the second roof from the
beginning of the material run can erase the whole first top and borrow
its base colour. Seams in paint or 60 m ownership cannot reliably
distinguish these buildings.

The worker looks back from a candidate replacement only if the previous
upper wall and the first roof vertex meet at exactly the same height.
It follows the complete closed wall ring and checks the flat top against
its integer vertices, triangle count and projected area. It tests both
owners independently. A complete cap remains in the index stream.
The replacement still needs its own supported walls, base and salt. A
stored position digest must match the new exact span or the entire
historical span including the proven cap. New registrations can use the
shorter span. No sheets, packed positions or registration data change.

## Checks

Run `node test/roof-cap-ranges.mjs` for five pages or add `--all` to
check all current AKV2 pages. The test reads secondary contours from
the separate street archive. It matches the packed elevations and
corner sets without using the runtime area test. It checks active
indices in the worker output, simulated matching paint, mixed owners
and stale saved and regenerated hashes.

At this revision 69,243 replacements across 4,223 pages include 50 such
boundaries on 45 pages, 19 within one owner cell. The fix retains 807
vertices in the index stream, or 269 triangles. In a before and after
comparison every previous index remained in order and no other index
appeared. No new vertex attributes or draw calls are needed.

## Comparing the actual surfaces

Use the same dependencies and 1 m Auckland 2024 DSM and DEM folder as
[the mesh check](mesh-heights.md). Set `BEFORE` to a project copy at
the same revision with the decoder change absent. The paths for both
mesh commands point to the same probes. The two project copies need
the same local source archives.

```sh
work="$PWD/screens/cap-check"
mkdir -p "$work"
node test/roof-cap-ranges.mjs --all --list > "$work/plates.jsonl"
python3 scripts/auckland/roof-caps.py prepare "$work/plates.jsonl" "$ELEVATION" "$work/cells.jsonl"
node "$BEFORE/scripts/auckland/mesh-heights.mjs" "$work/cells.jsonl" > "$work/old.jsonl"
node scripts/auckland/mesh-heights.mjs "$work/cells.jsonl" > "$work/current.jsonl"
python3 scripts/auckland/roof-caps.py score "$work/cells.jsonl" "$work/old.jsonl" "$work/current.jsonl"
```

Take every 1 m cell centre inside each restored plate, using the packed
corner order to handle crossings in the source. The 7,859 positions
leave 7,701 paired rays after excluding other footprints and misses.
These measurements weight cell centres equally, so large plates
contribute more. All 50 roofs supplied comparisons.

| Reference surface | Paired rays | Prior MAE in m | Current MAE in m | Better by >25 cm | Worse by >25 cm |
|---|---:|---:|---:|---:|---:|
| Walking detail 0 | 7,701 | 8.372 | 0.012 | 7,701 | 0 |
| Block detail 2 | 7,701 | 8.371 | 0.011 | 7,701 | 0 |
| 2024 first surface | 7,602 | 7.443 | 1.810 | 7,512 | 69 |

The first two rows measure continuity. The third measures agreement with
the same survey used to derive building heights. All 48 plates with
survey data improved on average. The check does not validate absolute
height against independent field work. A constant-height plate can
still disagree with real pitches, occupied terraces, roof fittings or
vegetation. Restoring the index range leaves those modelling limits in
both views. These results apply only to the affected roofs.

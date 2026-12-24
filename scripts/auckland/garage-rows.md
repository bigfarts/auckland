# Rows of garages

A low rectangle can have a sloping lawn at the back and four garage doors at the footpath. Measuring its height above the ground at its centre may lose the roof altogether. This pass keeps the original outline, checks the road-facing side and measures the roof above the paved entrance.

## Evidence

- The six records in `garage-rows.json` use the [2024 1 m ground model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dem_1m/2193/collection.json), [surface model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json) and [2024–25 7.5 cm urban imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json), via LINZ. Elevation © Regional Software Holdings Limited, imagery © Auckland Council, CC BY 4.0. The roads are from the existing OpenStreetMap extracts. See `public/credits.txt`.
- `street` means four doors visible in [KartaView sequence 3315569, frame 197](https://api.kartaview.org/2.0/photo/1200421461) on 4 December 2020. The image shows dark shutter panels between pale piers under one deep, flush lintel. A newer survey still supports the footprint, low flat deck and broad approach. This photograph is a visual reference only.
- For the other 17 doors the count and use are inferences. `seams` uses roof divisions and a fully paved frontage, `repeated` uses similar shallow buildings along adjacent access lanes, and `court` uses the open manoeuvring area and the width of the shared driveway. An aerial image alone cannot confirm each opening or rule out storage space.
- `stamp` checks the plan and base. `way` and `lane` identify the exact clipped access road. `face` is the edge number in the viewer. `base` and `crown` give the entrance grade and roof deck in decimetres. `surface` holds the measured apron and roof medians in metres, the roof median absolute deviation in metres, the fraction within 34 cm and the proportion of low, clear apron cells.
- `tone` is the stored roof RGB or a median from the aligned colour window if missing. Estimated finishes `wall`, `leaf` and `drive` represent the plaster, metal door and driveway. Jamb widths, shutter ribs, a low perimeter parapet and a shared sill above the local walking surface are reconstructions. The visible parapet can rise above the measured flat roof deck.
- `control` contains [regional x cell, regional z cell, height in metres] from the DSM. One in five interior grid cells is reserved before fitting. The offline test samples the centres of those cells on the original roof planes and the replacement mesh. This only checks the selected roof decks. It cannot validate façades or measure accuracy citywide.

## Replay

Run from the repository root. The browser uses the small generated module directly. No downloads or build step are needed to run the viewer or the geometry tests.

```sh
node test/garage-rows.mjs
```

For an audit, set `BASELINE` to the checkout just before these corrections, including its unchanged `Auckland-data` directory. The scanner accepts any list of sheets. Omit the four keys to scan the region. The Python survey uses NumPy, Pillow and Rasterio with GDAL HTTPS access. The COG reader caches public indices and small windows in a temporary directory.

```sh
work=$(mktemp -d)
script="$PWD/scripts/auckland"
node scripts/auckland/garage-rows.mjs "$BASELINE" -3_3 0_3 10_9 13_17 > "$work/scan.jsonl"
python3 scripts/auckland/garage_survey.py "$work/scan.jsonl" --reviewed > "$work/windows.jsonl"
(cd "$work" && python3 "$script/garage_chips.py" windows.jsonl surface colour)
python3 scripts/auckland/garage_survey.py "$work/scan.jsonl" --chips "$work/chips" --check > "$work/check.jsonl"
node scripts/auckland/register-garage-rows.mjs "$BASELINE" "$work/registration"
node test/garage-rows.mjs
```

To review more candidates, omit `--reviewed` in the screening step. Inspect candidate windows before admitting any new ID. The screening rejects green or obstructed approaches and measured dwellings with conflicting entrance or roof data. Check the native imagery, roadway, accessible width and door count before adding observations. Missing or ambiguous evidence should leave the existing structure alone.

The generator pairs each accepted footprint with a unique, matching historical AKV2 vertex span. It rejects conflicting changes. The viewer checks the old building record and access geometry before applying walking detail, and checks the packed positions independently before replacing distant geometry. Tests exercise both walking levels, shutter recesses, the full approach including space between bays, the collision surface, the central deck height and mismatched survey data.

# Pedestrian entrances

A front door does not imply a straight path to the pavement. The [reviewed observations](gate-observations.json) contain a LINZ photo sheet and a point on the street frontage for each of 119 entrances on 115 roads. They are estimates of the visible crossing, not legal access rights or claims about which gates currently open. They shift the connection to the public walk by a median 1.70 m along the boundary at the original 2024–25 survey layout.

## Reproduction

Use the 2024 Auckland DSM and DEM sheets from [street-surveys.py](street-surveys.py), the NZ Primary Parcel chords and the existing 60 cm detail imagery. Gate observations were checked in [Auckland 7.5 cm Urban Aerial Photos 2024–2025](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json), produced by Aerial Surveys and sourced via LINZ. [Credits and licences](../../public/credits.txt) cover the imagery, elevation, parcels and road data. To inspect a record, replace collection.json in that link with the named tile followed by .tiff. The photo location is NZTM2000 easting 1756000 + x, northing 5919600 − z. The decimal places permit reproducible registration. They do not indicate centimetre accuracy.

Run from the viewer root with the Python environment used for [frontage edges](frontage-edges.md). BASELINE points to the archived pre-gate layout at 45f6fd2b including Auckland-data. SURVEY contains the dsm and dem folders and OUT is a scratch directory. The optional proposals file contains reviewed and unreviewed candidates alike. Omit --check to generate the registered viewer data. The Node check reads the checked-in data without the raw surveys.

```sh
node scripts/auckland/frontage-gate-frames.mjs "$BASELINE" > "$OUT/gate-frames.jsonl"
python3 scripts/auckland/frontage_gates.py "$OUT/gate-frames.jsonl" "$SURVEY" \
  --check --proposals "$OUT/gate-proposals.json"
node test/frontage-gates.mjs
node test/frontage-edges.mjs
node test/yard-gates.mjs
node test/vehicle-crossings.mjs
```

## Evidence and placement

The scan starts from 108,530 eligible inferred pedestrian approaches with straight parcel chords. It compares a possible path with both flanks, checks for a competing entrance and requires the interior of a paved path to have ground-level returns. A compact bright or shaded break through a planted screen can also be a gate. There are 421 proposals. Shadows, bins, vans and driveway edges yield convincing false positives. Only visually reviewed crossings with a clear connection or a visible opening at the candidate point are included. The pack has 108 paved paths and 11 hedge openings. Unreviewed and ambiguous locations keep their prior walking plan.

Each record contains a four-byte signature of the building identifier, approach road and parcel endpoints, plus an eighth-metre station. The generator checks signature uniqueness. The viewer extends the line from the actual stair landing through that station to the public walk. Supplied paths, shared approaches, vehicles, stems, buildings, courts and road clearances take priority. The steps remain in place. No driveway or road is moved. Changes to source geometry may cause an individual entry to be ignored.

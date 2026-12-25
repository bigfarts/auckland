# Measured access to rear garages

Some detached garages already have an inferred shutter and a physical threshold. Frontage generation normally stops beyond 27.7 m from the street. At three rear sites there is evidence of a drivable strip all the way to the street. The strip now meets the existing threshold and extends into its kerb cut. Its mask trims inferred fences and hedges, avoids vehicle and planting conflicts, and leaves the mapped footway continuous. The garage itself and its neighbours retain their openings and footprints.

## Selection and limits

On the source snapshot, the screen found 1,599 long aligned openings among positive-ID class 9 sheds on 1,238 sheets with orthophoto coverage. The approach must have a plausible parking depth, adjacent dwelling, nearly perpendicular public street, no prior assigned drive, no conflicting road or mapped structure, clear building buffers and moderate terrain. This left 171 possible runs. Check cross-sections in 60 cm imagery and the 1 m terrain and surface grids. Leave one fifth of grid centres aside when choosing the best alignment. Check the retained points separately. The checks are correlated observations from the same surveys and help reject ambiguous cases.

Review the seven leading strips in the native 7.5 cm survey. Three had clear continuous hardstanding and usable width. A narrow opening at Wharf Road, vegetation at Torkar Road and Judkins Crescent, and a shared drive already assigned to a neighbouring house at Stonex Road were left unchanged. Areas under parked cars, roofs, foliage and shadow are uncertain. The registration uses the narrower continuous width visible on the route. Wider forecourts and apparent branches to other buildings are excluded.

| Building | Street | Clear width | Neutral held aerial cells | Held laser cells near grade |
| --- | --- | ---: | ---: | ---: |
| 3656532 | Pine Avenue | 2.82 m | 48 of 48 | 17 of 17 |
| 3732966 | Taikata Road | 3.12 m | 31 of 32 | 14 of 17 |
| 4110394 | Walmsley Road | 2.94 m | 41 of 46 | 16 of 18 |

The table records the source road widths before any further kerb survey. The script recomputes the sample and the approach against the installed kerb. Neutral colour and low returns support pavement. They do not establish material composition, how the garage is used, or its exact door construction. A cast surface with a simple shade calibration represents the visible paving. In particular, at Walmsley Road the side fence follows the upper lot boundary about 2.8–3.0 m off the previous shutter axis. It stays in place. The no-access impression came from a missing surface. At the other two sites the existing procedural frontage fences crossed the route and are now cut around it. No mapped wall or entrance was removed.

## Source and replay

Use [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/), [Auckland 2024–25 orthophotography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) and [Auckland 2024 laser grids](street-surveys.md), Auckland Council and Toitū Te Whenua Land Information New Zealand, CC BY 4.0. The viewer includes roads, walks and buildings © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The script reads plans and 60 cm pages from the viewer, exclusions from the [outline checks](outline-audit.md), and local GeoTIFFs or native range caches as in [the roof course survey](architecture-native.md). Supply urban tiles BA31_1000_4325, BA31_1000_4425, BA31_1000_3431 and BB32_1000_0216. No source rasters are shipped in this change.

```sh
work=$(mktemp -d)
node --single-threaded scripts/auckland/long-drive-rows.mjs "$OUTLINE" > "$work/garage-runs"
python3 scripts/auckland/long-drives.py "$SURVEY" "$NATIVE" --check < "$work/garage-runs"
node test/long-drives.mjs
node test/garage-kerbs.mjs
```

Omit `--check` to print the compact inventory. The source checks the precise footprint, dimensions, opening position, signed street geometry and crossing. Changes to any of these require a new review. The test walks the complete route in both directions at the two street detail levels. It checks the generated kerb surface against the walking sampler, preserves clear space at mapped posts and inferred boundaries, and exercises revised-opening and road exclusions.

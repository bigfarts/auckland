# Frontages without matched parcel records

The house access solver sometimes finds a straight rim at a public path without finding a matching cadastral chord. Its fallback alignment is an estimate. Use that alignment for a separate, stricter pass over the same [surface and photo evidence](frontage-edges.md). A building, approach road, position or bearing change makes the viewer ignore the corresponding record. Existing parcel guides, explicit observation records and individual unit plans retain priority.

## Reproduction

Run from the viewer root. BASELINE points to a checkout including Auckland-data at 65e25bad, the revision whose walking alignments were surveyed. SURVEY points to the same 198 surface and ground model pairs used for the parcel profiles. POINTS contains the named 2024 LINZ Auckland Part 1 classified tiles, [OpenTopography](https://doi.org/10.5069/G9HH6H8T), renamed as in [the roof survey](roof-primary.md). See [credits](../../public/credits.txt) for licence and attribution. Use the same Python environment as the [parcel checks](frontage-edges.md), including SciPy, laspy and lazrs.

```sh
node scripts/auckland/frontage-axes.mjs "$BASELINE" > "$OUT/axes.jsonl"
python3 scripts/auckland/frontage_axes.py "$OUT/axes.jsonl" "$SURVEY" \
  "$POINTS"/BA31_3250.laz "$POINTS"/BA31_3548.laz "$POINTS"/BA31_4931.laz \
  "$POINTS"/BA32_2202.laz "$POINTS"/BA32_4301.laz --check \
  --control "$POINTS"/BA31_4238.laz "$POINTS"/BA31_4750.laz \
  "$POINTS"/BA32_4303.laz "$POINTS"/BB32_0627.laz
node test/frontage-axes.mjs "$OUT/axes.jsonl"
```

Omit --check to generate a new pack. The Node test also works with no arguments and no raw survey files. It checks every record and uses the actual street and house placement code at both walking detail levels. Passing the baseline list also checks all 18,962 lookups.

## Selection

Of 68,863 candidates, 5,486 have a continuously open return, 13,112 have a sustained gap and 364 have a panel. An offset one metre pixel can miss a narrow fence, so keep only the longest supported interval and exclude soft planting. A gap spans at least 4.75 m. For a panel the raster needs a single supported run of at least 5.25 m. Both must occupy at least 27% of that frontage. The stored distances are in eighths of a metre relative to the existing house alignment. Walking paths, drives, building clearances, neighbours and stems still shorten those intervals.

On the five point tiles, fit vertical panels using a narrow cross-section with repeated returns on both the top and face. Hold one fifth of points aside to confirm both. Ten runs qualify. A [street photograph](frontage-evidence.json) can supply a finish only where one and only one of these runs matches the road and registered sighting. The [2020 KartaView frame](https://kartaview.org/details/3315569/197) shows pale vertical boards near a garage row. The measured 2024 run begins and ends between two driveways. The photograph is older and provides no measurement of current colour. No photographs or raw points are bundled here.

The records use a 32-bit signature scoped to a page, two biased endpoint bytes and a height and tone byte. The fitter checks every baseline signature for collisions. Reversed endpoints mark a photographed pale screen. A collision after a future layout change remains possible. Inferences concern a section of the street, not legal access, true materials below the crest or current conditions.

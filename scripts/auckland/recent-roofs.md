# Ground changes and reported start years

Two surveys of the same footprint can rule out older joinery on a new
street. They cannot identify a window, a paint colour or the date of a
particular wall. The walking renderer uses the evidence here only after
checking for existing measurements. The building atlas distinguishes
reported dates from evidence that a roof appeared between surveys.

## Inputs

* [Auckland North 2016–18](https://data.linz.govt.nz/layer/105089-auckland-north-lidar-1m-dsm-2016-2018/)
  and [Auckland South 2016–17](https://data.linz.govt.nz/layer/104382-auckland-south-lidar-1m-dsm-2016-2017/).
  These 1 m surface models were supplied by Auckland Council via LINZ
  under CC BY 4.0. The northern producer was Aerial Surveys and the
  southern producer was AAM NZ. The [manifest](recent-surveys.json)
  pins the file checksums of 146 northern and 66 southern images. Fourteen grid extents occur in both surveys.
* Both parts of the [2024 Auckland surface and terrain survey](roof-primary.md)
  via LINZ. The comparison uses the cached metre grids from
  `street-surveys.py`, NZTM2000, with elevations in NZVD2016.
* [Building ways](house-wall-tags.md) © OpenStreetMap contributors,
  ODbL 1.0. [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
  © LINZ, CC BY 4.0. See [credits](../../public/credits.txt).

## Checks on individual buildings

The centres of 513,653 eligible residential plans have valid terrain and
surface readings on 2,553 pages. The count uses the middle cell of
each plan’s bounding box after the sheet and size checks. The decision
uses the actual outline. A site needs a complete footprint with at least
48 sampled cell centres and 25 cells at least 80 cm inside its walls.
A single earlier collection must cover all of it. In any overlap, use
the higher earlier return and reject cells where the heights disagree
by over 72 cm. Respect voids and survey edges.

Check the older and newer surfaces against the same 2024 ground. The
median older reading must be within 62 cm of that surface. The older
5th and 95th percentiles must lie between −1.25 m and 1.17 m. A tighter
interior test rejects old roofs and isolated high obstructions. At least
95.2% of the cells must rise more than 1.82 m, with at least 86.5%
rising more than 2.28 m. The 2024 median height must exceed 2.68 m.
Check compatibility with both the wall and peak of the active model.

This yields 6,123 observations. As a control, repeat each accepted
sampling mask 14 m north, south, east and west, retaining its original
datum. Of the 24,224 masks that still fit inside their sheet, 88 pass.
Displacement can land on a similar house next door. This check measures
sensitivity to alignment and cannot establish a false positive rate.

The independent date pass accepts explicit years or valid single ISO
dates between 1800 and 2025. It rejects approximate dates, year ranges,
building parts and shapes with competing overlaps. Both the active
model and the mapped way must have over 78% overlap, with intersection
over union above 72%. 618 plans match. One also has a surface change
and uses the dated record. An OpenStreetMap start year can refer to
a use or opening. Only an explicit residential type without conflicting
uses and with a compatible form can influence an entrance.

6,740 records match a sheet, building ID, base, outline and use class.
Only 2,082 newer and 19 explicitly dated homes change their detailing.
Keep the supplied roof, wall finish, shutter or photo observations,
measured openings, access, inferred floor count and eave profile.
Changing window and door style must not add a balcony. When the earlier
style estimate conflicts with the roof history, the modern trim uses
the same local palette as other newer homes. The measured roof tone
when available and the surrounding block guide the choice of aluminium
and timber tones. These details are estimates. The old random draw for
a masonry chimney no longer runs on the newly classified modern homes.
An existing roof fixture reading retains its original treatment.

Construction year remains uncertain where a building was moved, enlarged or rebuilt.
The survey cannot describe work since its flights.

## Reproduce

Use the project's Node dependencies, Python 3, NumPy, rasterio and
Shapely 2. Prepare the same OSM extract as for the wall survey. The
surface downloads and checks are offline modelling tools. The static
viewer reads only the registered table.

```sh
mkdir -p "$CACHE/ages"
node scripts/auckland/outline-rows.mjs > "$CACHE/ages/pages.jsonl"
python3 scripts/auckland/street-surveys.py "$SURVEY" --layers dsm dem
python3 scripts/auckland/recent-surveys.py "$CACHE/ages"
python3 scripts/auckland/recent-roofs.py "$CACHE/ages/pages.jsonl" \
  "$SURVEY" "$CACHE/ages" "$CACHE/ages/changes.jsonl" --controls
python3 scripts/auckland/mapped-starts.py "$CACHE/ways.gz" "$CACHE/ages/years.jsonl"
node scripts/auckland/pack-intervals.mjs "$CACHE/ages/changes.jsonl" "$CACHE/ages/years.jsonl" --check
python3 test/recent-roofs.py
node test/architecture-intervals.mjs --all
node test/architecture-history.mjs --all
node test/survey-browser.mjs
```

Omit `--check` to write a new registration. Negative plan IDs can
exceed 32 bits. Each record stores a signed six-byte ID, a four-byte
footprint signature and a byte shared between use class and treatment.
The last five bytes hold a date and a source way, or the earlier
collection, two relative median heights and the number of interior cells.

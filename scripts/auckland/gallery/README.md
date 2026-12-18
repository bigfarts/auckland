# Auckland building photo references

`exteriors.json` is an offline shortlist for fitting exterior photos to the project's survey outlines. It contains references and survey measurements only. The collector never requests image pixels. There is no runtime dependency on Wikimedia.

The 18 December 2026 run used the Auckland v101 survey IDs. It retained 67 dated and geolocated views across 64 buildings on 22 sheets. The first 31 are higher-priority matches. The first 64 cover distinct buildings. The remaining three offer another view of a previously listed building. Commons identifies 53 as CC0 and 14 as public domain.

## How to use a row

Start with `building.sheet` and `building.fid`. They identify the release's footprint, which may combine or supplement mapped buildings. Treat a changed outline checksum as a prompt to rematch. Coordinates are local metres, east and south from NZTM2000 (EPSG:2193) E 1756000, N 5919600. `building.baseM` is the absolute model datum. `eaveM` and `peakM` are heights above that datum. These and the surveyed roof edges may differ from the wall faces below.

- `photo` carries the canonical Commons file page, original URL, SHA-1, revision, author, credit, licence, dimensions and reported shot date at the available precision. A file can change in place. Verify its revision, terms and SHA-1 before using pixels. A reported shot date can be a year or month. An upload timestamp cannot establish when a photo was taken.
- `photo.camera` is the reported latitude and longitude, in that order. `target.pin` is the entity's location. Keep them separate. A camera tag may be rounded or refer to the subject. `photo.heading` is reported metadata. Reference `M` means magnetic north and `T` means true north. An absent reference remains unknown. This shortlist contains 44 magnetic headings and no EXIF true headings. `photo.captionDirection` is approximate, for example a view from north-east implies looking south-west.
- `view.edge.index` is zero-based in the original sheet ring. `start` and `end` preserve the traversal order. Distances and length are in metres. `estimatedBearingTrue` points from the reported camera to the chosen edge midpoint. `gridAzimuthDeg` points there clockwise from projected grid north. `gridSpanDeg` is the angular separation of the endpoints. `obliquityDeg` is the angle off a square-on view. `approxPixelsPerM` uses the reported 35 mm equivalent focal length, the image's long dimension, slant in plan and midpoint range. A crop, zoom, raised camera or tilt can invalidate this approximation.
- `building.outlineSha256` hashes compact JSON of the original array of local [x,z] coordinate pairs rounded to 3 decimals in Python. `target.link` is P18 for an entity's representative image or P373 for a supporting Commons category image. `alsoDepicts` records cross-links to the same photograph. `references` gives entity, photo, OSM and Education Counts links where available.
- `attributes.wikidata` preserves P149 architectural style, P186 material, P1101 floors, P1619 opening year, and P576 closure year when present. `attributes.osm` retains compatible surface and storey tags with independent fractions of the building and tagged area that overlap. Neither a structure's material nor a caption's `textHints` necessarily describes its street-facing finish. Opening years can describe an institution. School identifiers come from Wikidata P9360. No directory row, campus pin or amenity label alone confirms a particular wing.

## Confidence and positioning accuracy

The matcher checks public building types, then ranks neighbouring outlines by polygon distance, name evidence, compatible use and footprint area. Evidence for an entire campus is weaker than a named outline. A score of 74 or higher with a runner-up margin of at least 10 is strong. A score of 53 with margin of at least 4 is plausible. The scores order candidates and have no probabilistic interpretation. For a single admissible outline the score doubles as the margin. Name evidence may share upstream sources.

The edge search considers outward-facing edges at least 2.65 m long. It tests rays towards the 20%, 50% and 80% positions against nearby building footprints. `priority` needs a strong footprint match, a direct P18 link, three clear rays and at most 52° obliquity. `candidate` allows plausible matches, a second category image, two clear rays or up to 62° obliquity. Severe discrepancies, missing positions and ambiguous targets stay in the review output. The map does not determine tree occlusion, street furniture, terrain, over-roof sightlines or the image crop.

`calibration.json` compares a second edge selection with all direction hints withheld against photographer-provided bearings. Across 209 angle-bearing views including the wider CC BY and review set, the absolute discrepancy against text directions had median 19.2° and 90th percentile 53.2°. Eighteen exceeded 60°. For 144 strong matches with three unobstructed rays, the median was 18.6°. Only three records had true EXIF headings, too few to estimate camera accuracy. Disclosure of text directions can affect which views enter the shortlist. Its six captioned views are a selected sample.

A transverse 5 m camera offset shifts the bearing by a median 12.5° in this release, computed as atan(5 / midpoint range) per view. This sensitivity calculation makes no assumption about actual GPS error. Use the view as an initial estimate. Check the apparent roofline, verticals and adjoining bays against the projected image before transferring colours or opening proportions. If projection remains ambiguous, keep the procedural fallback.

## Repeat the offline match

Use Python 3.11 or later with NumPy, Shapely 2.1 or later, pyproj and requests. The included manifest tests need no network access.

```sh
python3 scripts/auckland/gallery/test_gallery.py -v
```

For a fresh run set `RELEASE` to an Auckland release containing `src/auckland` and `Auckland-data/sheets`. Set `SURVEY` to its local OSM extraction containing `ways.gz` and `nodes.gz`. `MATCHES` is an optional survey-to-use join, with rows `[sheet, fid, role, osmWayIds, method, fraction, kind, area, name]`. Omit the two `--matches` arguments to run without those links. Use a new working cache for each source revision.

```sh
G="$PWD/scripts/auckland/gallery"
C="$(mktemp -d)"
python3 "$G/gallery_sources.py" --cache "$C" --fetch --details
python3 "$G/auckland_gallery.py" "$RELEASE" "$SURVEY" --cache "$C" --titles-only
python3 "$G/gallery_sources.py" --cache "$C" --fetch --titles "$C/titles.json"
python3 "$G/auckland_gallery.py" "$RELEASE" "$SURVEY" --cache "$C" --matches "$MATCHES" --output "$C/base" --cues
python3 "$G/gallery_categories.py" --cache "$C" --base "$C/base/gallery.json" --fetch
python3 "$G/auckland_gallery.py" "$RELEASE" "$SURVEY" --cache "$C" --matches "$MATCHES" --output "$C/final" --cues --categories
python3 "$G/gallery_release.py" --cache "$C" --report "$C/final" --dest "$C/release"
AKL_GALLERY_CACHE="$C" AKL_GALLERY_OUTPUT="$C/release" python3 "$G/test_gallery.py" -v
```

Only commands with `--fetch` may use the network. They use a bounded Wikidata search and serial cached Commons metadata requests. Resume a stopped job using its cache after the specified wait. To skip the optional category pass, stop after the base match and use `"$C/base"` for the release report. With a populated cache, omit `--fetch` to replay offline. Rebuild the local outline and tag caches using `--rebuild` after changing the survey. The source collections and file descriptions evolve.

`gallery.json` and `gallery.csv` contain the full review queue. `shortlist.json` also allows credited CC BY views. `credits.csv` gives source records. `gallery_release.py` keeps only the preferred CC0 and public-domain subset. Keep intermediate files outside the application. Never infer a reuse licence from the site's name.

## Credits and reuse

- Building reference metadata from [Wikidata contributors](https://www.wikidata.org/wiki/Wikidata:Copyright), CC0. [P9360](https://www.wikidata.org/wiki/Property:P9360) links the Ministry of Education school identifier to [Education Counts](https://www.educationcounts.govt.nz/directories/school-directory-api). These are cross-references. The collector does not copy the Ministry directory.
- Geolocated photograph references from [Wikimedia Commons contributors](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) or marked public domain. `exteriors.json` preserves per-file titles, creators, credits, source pages, rights and revision hashes. Confirm each file's description and restrictions before use. If using the broader CC BY queue, preserve each selected file's attribution, source and licence link and identify changes.
- Contains data sourced from the LINZ Data Service and licensed for reuse under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), including [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/), Toitū Te Whenua Land Information New Zealand. The application adapts the outlines and combines them with height data. Retain the project's existing survey and elevation credits.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Includes names, tags and shape associations. Retain the existing map attribution and applicable database terms separately from the photo licences.

# Front garden boundaries

These records supplement the existing overland survey. Start with straight, unlinked NZ Primary Parcel frontages between 6.4 and 31.75 m. Exclude mapped profiles, measured screens, earlier clear fronts, cap and laser records, side bands and existing planted rows. A cadastral line alone says nothing about a fence.

## Inputs and reproduction

Use the 2024 LINZ Auckland Part 1 and Part 2 surface and ground models, 2024–25 Auckland Council urban orthophotos and NZ Primary Parcel geometry. The two elevation grids are in NZTM2000, NZVD2016. Source links, CC BY 4.0 attribution and modifications appear in [credits](../../public/credits.txt). The aligned grids come from [street-surveys.py](street-surveys.py) and its 198-sheet [manifest](street-surveys.json). The repository provides the 60 cm WebP projections and the parcel records. The fitting script uses Python, NumPy, Rasterio, Shapely and OpenCV.

Run these commands from the project root. Set SURVEY to the directory containing the dsm and dem folders. Omit --check to generate the packed data. The Node checks need no raw survey files.

```sh
python3 scripts/auckland/frontage_edges.py "$SURVEY" --check
node test/frontage-edges.mjs
node test/vegetation-frontage.mjs
node test/yard-gates.mjs
node test/frontage-returns.mjs
```

## What the profiles show

The survey samples cross-sections at most 50 cm apart. A gap needs both low returns and an unbroken strip in the photo without a strong fence shadow or pale coping. A narrow repeated crest with clear flanks supports a wall or fence. A broader, sustained, green shelf supports a row of shrubs. Each recorded interval ends at the supported measurements. All source pixels must be present. A high return under or beside a tree can still be ambiguous.

The pack stores offsets along the chord in eighths of a metre. A page signature covers the original ten bytes of each referenced guide. A changed guide invalidates that page. All levels use the same intervals. Entrances, measured crossings, mapped paths and surveyed stems retain priority. A hedge displaced far enough into the garden can share a boundary with a rail. Planting requires room for neighbouring crowns and their path and fixture clearances.

The 57,510 matched guides contain 2,412 entirely open fronts, 48,014 clear intervals, 4,002 panel runs and 8,142 planted strips. A guide may have multiple intervals or no associated rendered entrance. The counts describe recorded evidence before fitting, clipping and checking for obstructions. Materials beneath a crest, gates, plant species and true property access cannot be established by this method.

## Point checks

Use classified 2024 LINZ Auckland Part 1 point tiles from [OpenTopography](https://doi.org/10.5069/G9HH6H8T), renamed as in [the surface survey](roof-primary.md). This optional check also requires SciPy and laspy with lazrs.

```sh
python3 scripts/auckland/frontage-edge-control.py "$SURVEY" \
  "$CONTROL"/BA31_4238.laz "$CONTROL"/BA31_4750.laz \
  "$CONTROL"/BA32_4303.laz "$CONTROL"/BB32_0627.laz
```

The four geographically separate check tiles were excluded from threshold development. The classified points and gridded elevations come from the same campaign. A test bin spans at most 1.02 m and counts as occupied if it contains a non-ground return 0.48–2.61 m above local ground, or up to 3.6 m for planting. Of 117 proposed clear intervals, 114 have fewer than 40% occupied bins. All 27 panel runs and 29 planted strips have more than 60% occupied bins. The median absolute differences from the median occupied-bin top are about 9 cm for panels and 7 cm for planting. These checks can miss fine wire, conflate leaves with panels or confuse parked vehicles and shrubs. They do not validate individual finishes or imply citywide accuracy.

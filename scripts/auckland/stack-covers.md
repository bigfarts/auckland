# Residential roof fittings

The ordinary six-number roof return in `r[13]` gives a local summit
location and estimated rise. The default 9 by 7 decimetre footprint
comes from `architecture-plant.py`. Aerials, flues and some hipped roof
junctions can produce a similar return. The source row stays intact.

## Checks against the aerial photographs

The observation list in `architecture-stack-covers.js` holds 111 sites
across 68 sheets. Each check requires a matching signed building ID,
page, footprint, height, pitch, roof plant and projected shaft position.
Existing survey exclusions and roof clearance checks run first. No
observations place a fitting where the walking renderer had none.

The native comparison used 249 complete crops around recorded summit
positions on cached 7.5 cm blocks, across both masonry and narrow
fallback shapes. Each crop spans 57 by 57 pixels, centred at the shaft
after adding `flightSlope` times the rendered height above ground.
A confidence above 0.53 and room for the whole crop on one image block
were required. The viewer uses the same offset sign for roof colour.
Compare the nearby roof and shadow when checking an offset projection.
For inferred sites near Norfolk Street the projection used matching nearby
roofs in the same image block.

* 67 recorded summits resolve to ordinary roof surfaces. These also
  lack a distinct peak on the 1 m height-above-ground grid. The highest
  of the nearest 3 by 3 cells stood less than 20 cm above its highest
  immediate neighbour, 52 cm above the median of all eight neighbours
  and 60 cm above the highest cell on its two-cell ring. Three
  additional inferred masonry positions have the same two checks.
  The renderer omits the shaft and its attachments.
* 17 visible aerials use a slim pole and an estimated crossbar axis
  in degrees from map east towards south. Seven other narrow peaks
  retain only a slim return at the estimated height. Five small
  round caps replace a masonry choice with a metal flue.
* Three broad stacks have a single visible terminal, nine have a pair.
  Heights include the terminal. Neither an extra aerial nor a second
  support is added to any observed stack.

The remaining samples are unchanged. A bare-looking junction can still
hide a thin antenna or seasonal equipment. Projection, boom lengths,
numbers of rods, materials and colours remain approximate. The 1 m
surface also contributed to the original summits, so comparing heights
is a consistency check. The photo interpretation is a second source.

## Recheck

Run `node test/stack-covers.mjs` to inspect all three walking meshes,
tip heights, terminal counts, packed skyline widths and rejection of
moved or edited roofs. `node test/stack-survey.mjs --mesh` checks the
earlier inferred exclusions. `node test/architecture-roofs.mjs`
inspects complete skyline pages. The Aerial Surveys orthophotos and
Woolpert surface and terrain grids were supplied through LINZ.

* [Auckland Council urban aerial photography, 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
* [Auckland 2024 Part 1 DSM](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json)
  and [Part 2 DSM](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-2_2024/dsm_1m/2193/collection.json)

The source imagery, LiDAR grids and NZ Building Outlines © LINZ
are used under CC BY 4.0. Building classes include © OpenStreetMap
contributors. The derived records are available under ODbL 1.0.
See `public/credits.txt` for full source credits.

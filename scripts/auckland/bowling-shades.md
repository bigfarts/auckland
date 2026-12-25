# Shelters beside the greens

29 open shelters cover 260 m² at seven Auckland sites. The four narrow
blue shelters between the two Epsom greens have a 36 cm rise and four
framed sections apiece. The wider hip roofs at Morningside have a
53 cm rise. At four sites the laser grid does not resolve opposing
planes convincingly. Those covers use a level sheet at the measured
height. All seven sites share the same frame and post placement.

## Measurements

* [Bowling greens](bowling-greens.md) supply the host pitch way ID and
  registered pose. © OpenStreetMap contributors, ODbL. A changed pose,
  missing pitch, obstruction or insufficient headroom cancels the frame.
* Inspect the strips beside the greens in the 2024 Auckland surface
  survey for clusters about two to three metres above the terrain.
  Confirm adjoining rectangular shade panels in the Auckland 2024–25
  7.5 cm vertical photographs, including roof seams, framing, shadows
  and the separation from adjacent buildings. Both surveys are from
  Toitū Te Whenua LINZ, CC BY 4.0. The
  [Bowls Auckland photo of Epsom](https://www.bowlsauckland.co.nz/wp-content/uploads/2020/02/EPSOM-8.png)
  also shows open, overhanging shade beside the playing surface.
* [bowling-shades.json](bowling-shades.json) records the manual image
  traces as pitch ID, TIFF key, zero-based native block column and row,
  section type, transverse panel count and individual roofs. Each roof
  has two centreline ends in pixels from the block corner and a width
  in pixels. A trace can continue into the next block. At Māngere
  Bridge, 28 pixels describes the roof on the playing side of the
  tennis enclosure. Including the adjacent dark trim puts the rear
  edge through the wire. The existing fence remains in place.
* Use only valid laser samples under each trace, at least three and
  at least 75% between 1.78 and 3.00 m above ground. For gabled and
  hipped groups require at least 30 pairs separated by 30% of the
  normalized slope. Pool the median rise from those pairs and refit
  each absolute elevation to the original DSM. Of 262 samples, 253
  contributed. Median absolute residual is 31 mm and p90 is 100 mm.
  These are fitting residuals on the same metre grid. Image lean, pixel
  size, scan interpolation and occlusion limit actual accuracy.
* Median colour comes from a 31 by 11 grid within each panel. Dye,
  fittings, support dimensions and the exact post layout are estimates.
  Keep the ends open and place collidable supports only off the playing
  surfaces, buildings and public routes. Avoid adding benches where the
  underside is obscured.
* Twelve original 2.0–2.8 m returns are on the photographed roofs.
  Their horizontal cells and original height codes are registered in
  `shadePeaks`. The check preserves explicitly mapped trees, inferred
  trees and changing heights. The walking and original AKV2 sources
  remain in the archives.

## Reproduction

Use the [paired grids](street-surveys.py) and the native range cache
format in [architecture-appearance.py](architecture-appearance.py).
In addition to the bowling green dependencies, install requests and
tifffile. To fill an empty cache add `--download 8000000` to the first
command. It limits downloads to eight million bytes from the public
LINZ imagery bucket. No photographs enter the browser module.

```sh
python scripts/auckland/bowling_shades.py /path/to/survey /path/to/cache --output /tmp/shades.js
cmp /tmp/shades.js src/auckland/streetscape-green-roofs.js
node test/bowling-shades.mjs
node test/bowling-greens.mjs
node test/sport-courts.mjs --all
node scripts/auckland/canopy-changes.mjs --cells=1_3,9_22,2_2,9_0,2_8,13_19 --dry
```

The shade test checks all three mesh levels, the 62 ground contacts,
adjacent fences, changes to the host pitch and all 12 registered
returns in the walking and regional vegetation. Reconcile the canopy
pages when revising the registration list.

# Shelters beside the greens

51 open shelters cover 631 m² at nine Auckland sites. Ten greens
anchor the records because the two at Kohimarama share a row. The four narrow
blue shelters between the two Epsom greens have a 36 cm rise and four
framed sections apiece. The wider hip roofs at Morningside have a
53 cm rise. At five sites the laser grid does not resolve opposing
planes convincingly. Those covers use a level sheet at the measured
height. All sites use the same frame and post placement checks.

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
  each absolute elevation to the original DSM. Of 633 samples, 607
  contributed. Median absolute residual is 24 mm and p90 is 80 mm.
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

## Additional covers on the reopened greens

The [reopened greens](open-pitches.md) account for 22 of these covers
and 57 post contacts. The older 29 poses and profile measurements stay
unchanged. The roof codes are flat or gable (0), hip (1) and single
slope (2). A nonzero rise distinguishes gables from level sheets.

* At Hobsonville a shared white cover measures 36.43 by 3.75 m.
  All 134 laser cells are elevated, with continuous support in each
  two-metre interval. Fit a level sheet at 24.42 m NZVD2016. Its
  11 supports, ten bays and fascia details are estimates. Five small,
  bright roofs face it on the eastern boundary. Each has its own
  measured elevation and colour.
* Kohimarama has four green gables over the centre walk. The accepted
  profile rises 42 cm. The eight northern and four south-western
  shelters lean towards the outside of the site. Their respective
  rises are 52 and 37 cm. For these two aligned rows the source adds
  a transverse shift in centimetres and a shared fit group after the
  segments. Centre the 1 m survey support under each row by translating
  the image trace about 55 cm northward, perpendicular to the long
  edge. Endpoints on the two sides have opposite order. The model
  follows this alignment, while the colour samples remain on the
  original pixels. Overall support changes from 106/138 to 126/141
  cells in the 1.78–3.00 m band. Require at least as many elevated
  cells under each corrected panel as under its original trace.
  Leave the south-east row out because overhanging trees and weak
  laser returns obscure several covers.
* For the two single-slope rows the replay estimates rise from
  alternate covers, then exchanges fit and test groups. On the
  remaining sheets use even samples to set the absolute elevation
  and compare a level alternative to the measured slope at odd samples.
  The median errors fall from 120 to 32 mm on 39 northern samples
  and from 87 to 46 mm on 21 southern samples. This checks repeatability
  within a single survey, after choosing the rows and registrations.
* Keep the playing edge within 2.75 m of the near fascia. Long
  covers use intervals of at most four metres between supports. These
  approximate open frames are local detail, separate from the old
  distant whole-site roofs. No additional tree removals are required.

## Placement

The recorded elevations are relative to the survey datum. As with
the adjoining [surveyed banks](open-pitches.md), the shelter mesh adds
132 mm to match the raised parcel in the terrain mesh. The post bases
extend to the lower of the two rendered grades. At one foot these
grades differ by over 35 cm. Test both against the mesh, including
during transitions between the close and coarse terrain.

## Reproduction

Use the [paired grids](street-surveys.py) and the native range cache
format in [architecture-appearance.py](architecture-appearance.py).
In addition to the bowling green dependencies, install requests and
tifffile. To fill an empty cache add `--download 14000000` to the first
command. It limits downloads to fourteen million bytes from the public
LINZ imagery bucket. No photographs enter the browser module.

```sh
python scripts/auckland/bowling_shades.py /path/to/survey /path/to/cache --output /tmp/shades.js
cmp /tmp/shades.js src/auckland/streetscape-green-roofs.js
node test/bowling-shades.mjs
node test/bowling-greens.mjs
node test/sport-courts.mjs --all
node scripts/auckland/canopy-changes.mjs --cells=1_3,9_22,2_2,9_0,2_8,13_19 --dry
```

The shade test checks all three mesh levels, the 119 ground contacts,
adjacent fences, changes to the host pitch and all 12 registered
returns in the walking and regional vegetation. Reconcile the canopy
pages when revising the registration list.

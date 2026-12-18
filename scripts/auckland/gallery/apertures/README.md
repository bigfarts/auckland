# Auckland photo calibration

This directory joins ten georeferenced exterior photographs to measured walls in the Auckland walkable model. It contains numerical observations, source links and recovered geometry. There are no photo files or network calls. Auckland Grammar School is handled separately by the original gallery fitter.

## Replay

Use Python with NumPy, SciPy and OpenCV. The source folder holds original JPEGs named after their lowercase SHA-1 digests. The compact `detector.json` stores just the window centres, quads and arch radii from the aperture detector. An optional second positional argument accepts the full measurements array.

```sh
python3 recover.py "$PHOTOS" --out reproduced.json
python3 street.py --out reproduced-street.json
python3 check.py reproduced.json
node check_plan.mjs "$RELEASE"
python3 fronts.py "$PHOTOS" --apertures reproduced.json --street reproduced-street.json --out reproduced.js
cmp reproduced.js "$RELEASE/src/auckland/architecture-survey-fronts-data.js"
node "$RELEASE/test/architecture-survey-openings.mjs"
```

Set `RELEASE` to an Auckland project release containing `src/auckland` and `Auckland-data`. The plan check decodes real release rings. Recheck or discard a registration when its plan stamp changes. The numerical consistency check also works without any original photos by running `python3 check.py` on the supplied results.

To remeasure the optional vanishing directions from scratch, run `python3 axes.py "$PHOTOS" controls.json --out remeasured.json` before recovery. Then use `--controls remeasured.json` in `recover.py`. The normal recovery path uses the compact directions already recorded in `controls.json`.

The examples run from this directory with absolute paths for `PHOTOS` and `RELEASE`. The replay was checked using Python 3.11.18, NumPy 2.4.6, SciPy 1.17.1 and OpenCV 5.1.0. Slight numerical changes are possible on other versions. Use `python3 fronts.py "$PHOTOS" --out reproduced.js` for compilation from the saved numerical observations alone with the original colour references. The runtime uses only the generated JS table. No photos, EXIF records, Python packages or source data requests are needed during a walk.

## Reading the measurements

* `photographs.json` gives the author, date, Commons file page, licence statement, image hash, original camera metadata, laser source tile names and corrected building identities. The two school photos changed target wings after comparing the survey point cloud with the photographs.
* `controls.json` holds full-resolution manually identified points and lines paired with absolute laser elevations. For every control the order is `[u, d, y, pixelX, pixelY, sigmaPx]`. A null `u` or `y` leaves that coordinate free along a horizontal or vertical line. The check list is held out of the solver. Intrinsic priors and search bands are stored per photograph. The controls encode observations and are the inputs requiring human review for a new site.
* `axes.py` identifies two independent sets of long edges close to the predicted slope of the registered wall, fits their common vanishing points by robust regression, and samples projected directions across the wall. Each retained observation contains `[du,dd,dy,pixelX,pixelY,unitX,unitY,sigmaRad]`. The solver retains the original model where image support is narrow, too few edges survive or survey fit degrades. Six views use the added directions.
* `recover.py` estimates one effective camera per JPEG. The fit uses a soft-L1 objective, uncertainty-weighted control residuals and camera priors. It keeps off-centre principal points to allow cropped or perspective-corrected images. The bands align source detector quads with the fitted wall. They refine jambs and horizontal edges from sustained colour contrast in the unwarped original. Small groups with splayed reveals or bright trim use explicit image corners instead. Curved heads use the measured crown and radii or explicit spring and sill points. The support array records contrast support on the left, right, lower and upper boundaries, in that order. A zero denotes a side recovered from the source seed or an unobserved boundary. A source index of null means an additional image observation.
* `apertures.json` gives the camera, physical wall, absolute elevations, width, height, centre coordinates and residuals. Put the centre of an opening at `[x, (sill+head)/2, z]`. Measure `s` along the physical wall from `wall.start` to `wall.end`. This avoids assumptions about plan tessellation and orientation. The plan reference `outline` points toward photo right. Its unit axis is `t = normalize(end - start)` in the east/south plane. The inward unit vector is `[t.z, -t.x]`. Reconstruct any point with `outline.start + u*t + inset*inward`. An independently fitted upper wall uses index −1.
* X and Z are metres east and south from the NZTM2000 reference point E 1756000, N 5919600. Heights are in absolute NZVD2016 metres. The plan stamp is the model's structureStamp of the unmodified parent building row. It covers the published survey ring, holes and base.
* `camera.wallToPixel` maps `[u, y, 1]` into homogeneous source pixels on the visible wall, with image origin top left. Divide the first two terms by the third. Use `u` here, since `s` also includes the start offset and small change in wall orientation. A secondary plane carries its own `wallToPixel`. The exact image registration comes from those matrices.
* `camera.pose` is `[x, z, yawRad, pitchRad, eyeHeightNZVD, nominalVerticalFovDeg]`. For equivalent Three.js projection use YXZ Euler order with pitch, yaw and the separate roll, in radians. In a perspective matrix with the source width W and height H, set elements 0, 5, 8 and 9 to `2*fx/W`, `2*fy/H`, `1-2*cx/W` and `2*cy/H-1`, respectively. Here `[cx,cy] = principal`. Refresh the inverse projection after changing the matrix. Using only the nominal field of view centres the principal point and will visibly change the crop on most of these photos.
* For images with effective digital skew, also set element 4 of the projection to `-2*(camera.shear || 0)*fy/W`. This adds `shear*(pixelY-cy)` to pixel X. Only General Buildings benefits enough to keep this extra parameter. Its five bays now stay aligned across seven rows, with two to seven centimetres of lateral variation in the upper six floors.

## Reading street details

`street.json` uses the same wall coordinates as `apertures.json`. It adds measurements of visible shopfronts, projecting bays, door leaves, fanlights and moulding lines on the four more complete frontal views. `street-picks.json` contains the corresponding full-resolution observations. The shapes can be nested, as with a double door inside the larger entry screen. Every opening labelled `partial` is partly obscured. In particular, a vehicle hides the sill at General Buildings. Use local survey grades for physical thresholds and walking surfaces.

In an upper panel entry, `source` indexes the measured row and `transom` gives the cross rail's absolute height on that row. For other listed rows, transfer the relative height between the source row’s sill and head. The column counts describe the visible panel arrangement. Recorded corners delimit what is visible in the photograph. A protruding bay or recessed door may deviate from its reference plane.

## Rendering

The four active registrations have an observed row of openings on an exterior wall or contiguous upper step. All refer to CC0 exteriors by Paora. The photo IDs, SHA-1 digests, acquisition dates, source links, rights statements and laser sheet names are in `photographs.json`. No copied image or derived image texture is included.

| Site | Commons page ID | Applied measurements | Remaining uncertainty |
| --- | ---: | --- | --- |
| Cathedral House | 180220785 | 16 steel casements, five fanlights, lower screens, shop bay, shutter, pilasters and parapet | Tree cover affects the fourth low casement. A vehicle hides part of the plinth. The plane lies about 20 cm inside the model wall. |
| Auckland District Court | 180368054 | 17 splayed openings in the stepped wall 3.948 m back from the roof edge, three canopy glazing sections | Jamb angles and lobby subdivisions are estimated. The lower ends of three additional windows are hidden. |
| Gifford’s Building | 179103785 | 21 grouped sash windows on the 1.690 m inset, visible ground screens, parapet, masonry title, fluting and metal relief | Street fixtures obscure some shop windows. The depth of the entrance and ornamental profiles is approximate. |
| Grey Lynn School | 147851006 | Nine glazed lights, nine alternating infill panels, ribbed roof band and lettering | The ribbon extends behind a tree. No glazing was inferred beyond its measured portion. |

General Buildings, Studio One, St Matthias and Hopetoun Alpha already have separate public models. O’Rorke Hall’s upper face has its own axis behind a wider podium. The Devonport Primary wall does not have a sufficient matching roof registration. Their measurements remain available for comparison. None receive an additional overlay.

`fronts.py` verifies original photo bytes, dimensions, licence and plan stamp. It compiles measurements only for reviewed entries in `details.json`. The wall tint estimates a bright diffuse colour using the 78th RGB percentile after excluding the rectangular openings. It can include shade, white balance or adjacent trim, and is not a calibrated albedo. Fine architectural relief, colours at street height and positions under an awning are estimates from inspection of the same source and the laser survey. The readable title uses the existing building name where available. The compiler never matches by text.

All horizontal positions in `details.json` are distances along the model edge in metres and all heights are NZVD2016 metres. The inward distance follows the 2024 roof step. A positive projection on ornament extends toward the street.

* `parapet` contains ordered edge-distance and elevation pairs along the visible crown. It keeps the scanned roof behind a separate, capped front skin. `profiles` specify type, left and right limits, elevation and projection. `piers` contain the list of positions, foot, head, width, projection and optional flute count.
* `architrave` gives width, projection and key height. `aprons` contains the linked window rows and two ledge projections. `spandrels` gives lower and upper heights and relief. `cartouches` are rectangles given by two edge distances followed by two heights. Their smaller repeated relief is an approximation.
* `splayed` gives the left jamb offset, depth and right jamb offset as fractions of the mouth width, then a head drop in metres. These estimates fit visible side fractions across openings with different viewing angles. One camera cannot independently recover the rear glass position. A slight end overlap can be trimmed to fit the measured roof return.
* `clerestories` record the horizontal range, lower and upper elevations, and column and row counts for a projecting canopy. `lobby` gives a sill and head above local grade, approximate pane spacing and a fallback bay width at reduced detail. The ordinary shop plan supplies its entrance positions.
* `plinth` and `fascia` give the horizontal range, top height or lower and upper heights, and packed RGB. `awning` and `ribbed` give the same limits and heights followed by projection or pitch. `inscriptions` store centre position, elevation, width, height, projection and optional lettering.

The renderer checks the footprint stamp before changing the geometry or pedestrian collision. It clips openings to the physical edges of the scanned roof and runs the ordinary shop planner below eligible commercial façades. Thresholds follow the simulated ground. The street test reconstructs packed worker triangles, checks visibility from the wall normal and fitted camera, tests clearance along the two covered pavements and compares the rendered labels against the existing street plan. It checks occlusion by the building itself. Trees, adjacent buildings, lighting and final material shading require separate scene checks. Distant survey meshes are unchanged.

## Fit diagnostics

Control and held-out medians are in original pixels. A line contributes perpendicular error. The final column is the 90th percentile shift in metric opening endpoints with one control withheld and the camera refitted. It measures registration stability conditional on the chosen plane, camera model and observations. It excludes survey bias, changing architecture, hidden trim, refraction and imperfect lens correction. One photo can constrain a wall well while leaving the actual focal length and camera location ambiguous.

| Site | Survey ID | Plan stamp | Rectangles | Curved | Control px | Held out px | P90 shift m |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cathedral House | 3973416 | 3183089009 | 16 | 5 | 6.52 | 12.84 | .019 |
| General Buildings | 3972890 | 334347808 | 35 | 4 | 10.75 | 12.33 | .057 |
| O’Rorke Hall | 3919984 | 1523839654 | 26 | 2 | 3.01 | .98 | .030 |
| District Court | 3973418 | 327218516 | 17 | 0 | 2.74 | 3.68 | .030 |
| St Matthias | 3980179 | 2080454410 | 0 | 3 | 9.60 | 12.01 | .013 |
| Studio One | 3922735 | 3663513327 | 8 | 5 | 8.41 | 29.41 | .054 |
| Hopetoun Alpha | 3922242 | 3614159328 | 6 | 0 | 2.15 | 6.95 | .042 |
| Giffords Building | 3973298 | 4155978481 | 21 | 0 | 6.81 | 18.52 | .019 |
| Devonport Primary | 3805134 | 688446672 | 4 | 0 | 6.17 | .95 | .035 |
| Grey Lynn School | −908231650 | 3109965999 | 18 | 0 | 4.53 | 8.46 | .098 |

## Interpretation limits

The photographs are from 2008–2025. O’Rorke Hall, Hopetoun Alpha and Devonport Primary were photographed in 2008. Use their structural rhythm and openings where supported by 2024 laser data. Current decorative colours and transient details can differ.

The O’Rorke twin gables belong to the tower behind the low entry podium. The St Matthias main registration is one facet of the apse. The adjoining facet and bell tower portal are in `otherWalls`. The District Court includes projected outer cuts of splayed reveals. Three lower apertures are partly obscured by the canopy and omitted. At Grey Lynn, nine infill panels in a continuous upper ribbon are marked blue or green. The remaining nine visible spans are glazing. The ribbon continues behind a tree. At Devonport Primary, the surviving small building lies downhill of the main hall and the observed side extends beyond its coarse roof footprint.

Image rights and author information follow Commons metadata in `photographs.json`. Survey coordinates, elevations and footprints draw on Auckland 2024 LiDAR and New Zealand Building Outlines from Toitū Te Whenua Land Information New Zealand and Auckland Council. Retain the corresponding data provider and OpenStreetMap contributor credits from the parent release.

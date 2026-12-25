# Street spans with observed attachments

Some Auckland streets have a main bank of two arms along one side and much
shorter posts on the other. A row of wires can fasten directly to the shaft
below the short arm. Across the road a wire can meet a transverse bracket
under the main poles. The usual assumption that every matched pair has the
same full-width arms misses these sites.

The initial records in `src/auckland/streetscape-brackets.js` cover a connected
section of Selwyn Road, Howick. They include 12 poles, a curved lamp standard
with a warning panel, three short spans along the shop side, seven on the
opposite side and three crossings of the street. Four of the thirteen spans
already had estimated geometry from the distribution survey. All thirteen
use the same live terrain, clearance, support and wire passes as the wider
map. Private connections to houses are omitted. This is a visual reconstruction.
Locations, materials, terminations, wire counts and sag remain approximate.

## Source checks

* Auckland 2024 classified point cloud tiles BA32 4335 and 4336. The two
  Auckland surveys, contributors and licences are listed in
  [the credits](../../public/credits.txt). For viewer metres subtract
  1,756,000 from NZTM easting and subtract northing from 5,919,600. Check
  the median shaft at several heights against the beam returns. Where a
  canopy obscures the shaft, require a repeated transverse beam and a
  vertical group below it. Existing measured coordinates in the table are
  rounded to the nearest decimetre.
* [KartaView 3644289](https://kartaview.org/details/3644289/125), contributor
  40982 and Grab, 23 May 2021. Frames 108–134 show the beam orientation,
  fixtures and wire paths. The observations are shared under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  No photographs ship in the viewer. Reprojection uses the same camera
  registration as the Selwyn Road cladding check. Frames 132–134 provide
  visual confirmation only. Credited Vector and Auckland Transport records
  supply the original span identities and PW 17 board.
* The four short posts have conspicuous class 18 returns. These are normally
  rejected as high noise. Preserve that rule in `pole_arms.py`. Accept a
  reviewed post only where multiple street views also show the shaft, the
  arm, its attachment height and wires that agree with the newer survey.
  Symmetric lamp arms and compact crowns alone are insufficient to trace a
  connection. Where the images and survey differ, use the 2024 shaft
  position and height. Camera registration can drift by more than a metre.

| Feature | Frames | Survey centre x, z | Visible control |
|---|---|---|---|
| Short posts west of the shop | 112–117 | 16814.1, 4487.5 and 16833.0, 4473.9 | Small upper bars and a second group of ties lower down |
| First end of the shop span | 120–122 | 16859.4, 4454.9 | 8 upper and 4 shaft returns, high point 24.20 m |
| Other end of the shop span | 124–128 | 16896.5, 4427.7 | 9 upper and 4 shaft returns, high point 22.22 m |
| Lamp on the opposite bank | 122–124 | 16882.5, 4456.0 | Head near 16880.65, 4454.12, 25.48 m, above the lower arm |
| Curved standard | 127–131 | 16907.7, 4419.2 | PW 17 at 19.43 m, lamp head at 22.70 m |
| Two tiers under a canopy | 131–134 | 16937.6, 4415.9 | Dense returns on the arms near 21.45 and 20.20 m |

The short posts in frames 112 and 128 have white-painted bases. The rises
of approximately 188 and 275 pixels correspond to roughly 2.0 and 1.6 m
at the two sight distances. The adjacent shafts in frames 116–121 are
unpainted. Only add `coat` where the height and finish are visible.

For the two ends of the shop span, intersect registered rays through
the shaft tops. The full 4000 by 2295 pixel observations are (1524,957),
(1313,729), (706,63) in 120–122 and (1712,1193), (1653,1120), (1557,1036),
(1394,875), (1089,528) in 124–128. The heights are 24.18 m and 22.08 m.
The lower ties triangulate to about 23.07 m and 20.93 m. Fit each curved
strand against the dark ridges on bright sky in frames 125–126, sampling
columns 100, 200, 300, 550, 800 and 1150. Start at the lower ties, project
a parabola with vertical displacement `4 * sag * t * (1 - t)` and constrain
the fitted ends to the vicinity of the ties. Approximate sags are 0.63,
1.13, 1.29 and 1.63 m. Other sag values and transverse attachment choices
are estimates from visible spacing and curvature. The profile is scaled
down together if any strand would dip below the live clearance envelope.

## Registration and checks

Use `gap` for a measured double arm, `eye` for a small stem bracket,
`stub` for a short transverse arm and `panel` for a separate board record
fixed to a measured standard. Heights are relative to the support base.
Retain original identities for existing supports so the same correction
updates both ends of the existing line records. Place new supports only
on their owning sheet and enter cross-sheet lines in both sheets.

The median separation between the six earlier pole meshes and their
fitted survey centres was 1.27 m. With the corrections it is 0.40 m.
The full pedestrian, driveway and kerb checks remain active and can shift a
support by up to 0.84 m in this sample. Each overhead wire and lamp follows
the final support. The revised spans total about 387 m. These comparisons
describe the fit to the input data, without implying field accuracy.

Refresh affected lighting sheets before the night checks.

```sh
node scripts/auckland/night-lamps.mjs --cells=13_3,14_3
node test/street-brackets.mjs
node test/street-poles.mjs
node test/street-poles.mjs --profiles
node test/pole-heights.mjs
node test/signposts.mjs
node test/night-lamps.mjs
```

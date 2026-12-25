# Measuring wall colours across a camera route

The first pass adds a colour on one previously unmeasured wall of each
of 20 houses. Seven have no other surveyed cladding. Thirteen retain
their independent observations on other walls. Only the directed edge
receives the measured colour in the near, medium and distant meshes.
The tool changes no material, window, setback, roof, path or collision.
The [wall course survey](wall-repeats.md) separately checks visible
materials and upper windows on a subset of these walls.

## Source observations

KartaView contributor 40982 and Grab supplied public processed frames
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The adapted controls in `panel-tints.json` and measurements in
`src/auckland/architecture-panel-tints-data.js` have that same licence.
The repository contains no source photographs.

| Sequence | Date | Frames used for screening | New walls |
| --- | --- | ---: | ---: |
| [Flat Bush](https://kartaview.org/details/3587601/85) | 6 October 2020 | 85 | 13 |
| [Kensington Avenue](https://kartaview.org/details/3315569/210) | 4 December 2020 | 27 | 1 |
| [Onekiritea and Wallace Roads](https://kartaview.org/details/3595337/34) | 17 May 2020 | 59 | 3 |
| [Titoki and Toru Streets](https://kartaview.org/details/3592545/53) | 17 November 2019 | 85 | 2 |
| [Selwyn Road](https://kartaview.org/details/3644289/92) | 23 May 2021 | 50 | 1 |
| [Te Rito Road](https://kartaview.org/details/3315465/12) | 25 November 2020 | 15 | 0 |

The thirteen classified point clouds come from
[Auckland Part 1, 2024](https://doi.org/10.5069/G9HH6H8T), Ministry for
the Environment, Regional Software Holdings Limited and Toitū Te Whenua
Land Information New Zealand, captured by Woolpert,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Footprints, nearby buildings and prior colours come from the same
district records as the viewer. See `public/credits.txt` for the sources.

## Replay and review

Install Node and Python with NumPy, SciPy, OpenCV, laspy and lazrs. Supply
local directories containing the original processed 4000 px JPEGs named
`<photoID>.jpg` and classified `<tile>.laz` files from the manifest.
Each switch accepts several directories. Use a fresh work directory.

```sh
python3 scripts/auckland/panel-tints.py --work /tmp/panel-review \
  --photos /path/to/frames --laser /path/to/clouds --check
python3 test/panel-visibility.py
node test/wall-tints.mjs
node test/street-cladding.mjs
```

Without `--check`, the run produces candidates in `review.json` and
local comparison sheets named `<sequence>_<house>_<edge>.jpg`. From
top to bottom these show two fitted photographs and the test photograph
with the same sampled area outlined. Check the original photographs for
unexpected construction dates, mismatched walls, deep shade, a second
finish, vegetation, glass, passing vehicles and other obstructions.
Keep the crops, `views/` and `laser/` outside the release.

For another survey use `--controls /path/to/manifest.json`. For each
sequence, `shared` refers to global camera indices in
`street-cladding.json` and `extra` adds calibrated frames in the same
format. Each pose gives photo ID, east offset from NZTM 1756000, south
offset from 5919600, height in metres, yaw, pitch and roll in radians,
focal length, radial coefficient and principal point height. Image
coordinates use fractions of the full image width. These are estimates.

Only copy the `record` field of verified candidates into `reviewed`.
The fields are sequence, building ID, directed edge index, structure
stamp, two fitted frame indices, test frame index and prior packed RGB.
Use `--write` to replace the compact runtime table, or `--check` to
compare it byte for byte. Both fail if reviewed evidence changes,
a pre-existing measured face takes precedence, two approvals refer to
one home or the check frame favours the prior colour.

## Visibility and colour

* Project the camera onto the district model. Sample walls every 22 cm.
  Bound usable height and depth by local roof returns with a 32.5 cm
  initial overhang estimate. Project the maximum intervening terrain
  and roof height along each sightline with a separate wall perimeter
  check. Project vegetation returns as depth discs so a high canopy
  can leave part of the lower storey visible.
* Select the fitting pair by shared visible area, incidence and expected
  resolution. Rectify at 22 samples per metre and fit a depth correction
  by comparing edge gradients every 7.5 cm. Keep the initial depth when
  the peak is ambiguous. Reject weak correlations and large shifts.
* Reject clipped or very dark patches, strong green or blue casts,
  sharp local contrast and poor colour agreement. Weight locations
  clear in both views more heavily. The dominant cluster must cover
  at least 0.23 m² and 33% of usable samples and span over 58 cm.
  The two raw colour medians must agree within 14 levels per channel.
* Reserve a third image by its geometry and resolution. Its RGB never
  enters the depth or colour estimate. Require more than 0.125 m²,
  52% of its samples within 19 levels per channel and a mean absolute
  median difference no higher than 13.
* Select a lighting control by directed edge angle in degrees from east
  towards south, taking the first matching half-open range in `light`.
  Scale the mean of the first two medians per channel to a nominal pale
  reference of [233,232,226], clipped to [16,242]. Named references use
  the route neutrals in `street-cladding.json`. On Kensington Avenue,
  four nearby pale controls on edge 3 of 3946886 (frames 207,208) and
  3946889 (211,212) gave high neutral samples [98,96,94], [93,93,90],
  [83,87,91] and [84,87,90]. Their rounded median is [89,90,90].
  Te Rito has no approved neutral for this pass. Some images predate
  the present buildings.

## Revised gable survey

The `reviewed` row for 3946887 still names edge 2 of the original
perimeter and the same three colour frames. The [new survey](veranda-surveys.md#twin-dormers-and-open-carport)
identifies this as a gable over an open carport. Only a registration
with the original stamp, source endpoints and compatible direction
can transfer that sample. Both walking meshes and the packed skyline
apply it to the raised panel alone. The edge check and fitted poses
for the other walls stay unchanged.

## Checks and limits

On the initial 321 cameras, 961 nearby footprint observations produced
334 eligible walls seen in at least two frames, 287 in at least three.
112 had sufficient agreement to compare a third photograph. 85 passed,
including 51 existing measured walls used for comparison. Of 34 further
candidates, 20 survived visual review. Mixed finishes, inconsistent
lighting and obstructed or uncertain surfaces remain unregistered.

Errors below are the mean absolute channel difference in 8-bit RGB,
averaged per wall. Baselines use the prior body or accent colour.

| Comparison | Walls | Prior | Estimate | Improved |
| --- | ---: | ---: | ---: | ---: |
| Existing observations before visual review | 51 | 52.61 | 24.54 | 39 |
| Reviewed third photograph | 20 | 71.63 | 5.59 | 20 |
| Third photograph at 0.85 gain | 20 | 71.30 | 20.33 | 18 |
| Third photograph at 1.15 gain | 20 | 74.10 | 19.72 | 18 |

Earlier controls can share images and white references with this pass.
The third photograph influences admission and manual review. These
numbers measure consistency on the selected routes. They cannot establish
accuracy on unseen streets. A camera response, shadow or later repaint
can bias all three views. A dominant wall colour can miss smaller trim
or another storey. Occlusion and the lens corrections are approximate,
and the older processed images may disagree with the 2024 vegetation.

# Wall courses and openings on calibrated paint samples

The [colour controls](wall-tints.md) and [panel survey](panel-tints.md)
establish the directed wall and its approximate tint. They do not by
themselves establish brickwork, board spacing or windows. Here three
photographs of each of ten walls support estimates of the spacing.
The original colour, roof, outline, address, access and collision
records remain in place. The earlier colour can still be used if a
later plan supersedes these measurements.

## Sources and same-day joins

KartaView contributor 40982 and Grab supplied the processed public
photographs. Adapted measurements in [wall-repeats.json](wall-repeats.json)
and [architecture-wall-repeats-data.js](../../src/auckland/architecture-wall-repeats-data.js)
are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
No images are distributed. LINZ outlines and the Auckland 2024 laser
survey supplied plan and eave checks. See [credits](../../public/credits.txt).

| Sequence | Area | Same-day exposure date |
| --- | --- | --- |
| [3587601](https://kartaview.org/details/3587601/38) | Flat Bush | 6 October 2020 |
| [3595337](https://kartaview.org/details/3595337/41) | Hobsonville | 17 May 2020 |
| [3644289](https://kartaview.org/details/3644289/90) | Howick | 23 May 2021 |

Each row below joins photographs from a single pass. All three
informed visual review and candidate selection. Only the first pair
sets the emitted pitch. The extra frame checks the interval but shares
lens, exposure and pose errors. It provides no proof of later upkeep.
The measurements are approximate and specific to exposed sections.

| Building.edge | Fit frames | Check frame | Surface | Three repeats in mm | Model mm |
| --- | --- | ---: | --- | --- | ---: |
| 4100198.2 | 33, 32 | 31 | Masonry beside downpipe | 123, 122, 122 | 125 |
| 4100350.0 | 34, 31 | 30 | Large buff masonry | 163, 163, 160 | 165 |
| 4100348.0 | 35, 34 | 33 | Masonry | 125, 125, 125 | 125 |
| −176278670816.4 | 38, 37 | 36 | Expressed sheet joints | 396, 396, 390 | 395 |
| 4100204.6 | 51, 49 | 50 | Horizontal boards | 146, 144, 146 | 145 |
| 4100222.3 | 55, 54 | 53 | Horizontal boards in shadow | 142, 142, 144 | 140 |
| 4101345.7 | 77, 76 | 78 | Horizontal boards | 140, 140, 138 | 140 |
| 4102683.4 | 85, 84 | 82 | Horizontal boards | 144, 144, 142 | 145 |
| 3746509.2 | 43, 42 | 41 | Buff masonry | 83, 83, 83 | 85 |
| 4073266.3 | 92, 90 | 89 | Horizontal boards | 125, 125, 125 | 125 |

### Five window measurements

* At −176278670816.4, frames 38 and 37 show a divided clerestory on
  each upper floor. Both lights are 2.12 m wide. Floor spacing is
  about 2.83 m. The openings occupy the same plan interval, so the
  two marks coincide in the top view. The board or sheet product
  cannot be identified. The viewer approximates the shallow reveal
  at each joint, continuing the pitch to the partly hidden base.
* At 4102683.4 the projecting garage masks much of the return. Frames
  85 and 84 show the three panes in the last 2.14 m of glass. The
  neighbouring upper window on another elevation retains its earlier
  [registration](street-cladding.md).
* At 3746509.2, frames 40 and 41 show a divided full-height opening.
  Frames 41 and 43 show a separate high light. The two sampling planes
  differ by 13 cm. The model keeps the previous structural wall. The
  window recess, rail, depth and purpose of the room remain uncertain.

No window is counted from only one view. A neighbouring building,
tree crown, rail or fence can mimic the required repeated edges.
Ground lights concealed by parked vehicles remain estimates.

## Reproducing the checks

From the repository root with Python, NumPy, SciPy, OpenCV, Node and
the original processed camera frames named by photo ID in a local
directory, run the following commands. Additional directories may
follow the first one.

```sh
python3 scripts/auckland/wall-repeats.py /path/to/processed --check
node test/wall-repeats.mjs
node test/wall-tints.mjs
node scripts/auckland/survey-photos.mjs --check
```

Each source entry repeats the sequence, owner, footprint stamp and
edge. `plane` holds the endpoint pairs and building datum in decimetres,
then an optical inset in metres. The inset corrects projection and does
not move the building. The renderer also checks the signed endpoints,
kind, owner cell, height and current stamp against the earlier paint
record. The course rectangle gives the visual class, left, right, low
and high in metres from the first endpoint and datum. The material
selection comes from inspection, including staggered vertical joints
for masonry and continuous lips for boards. Spacing alone cannot
distinguish these materials.

For ordinary courses the replay compares median luminance across the
sample at 100 pixels per metre. It subtracts a smooth profile and
tests the strongest repeating frequency, its contrast and correlations
at one and two estimated periods. All three views must contain at
least six courses and agree within 6 mm. It rejects a 90th to 10th
percentile span over 55 or an inter-view colour spread over 12 levels.
The average of the fit pair is rounded to 5 mm. Brick width and profile
are inferred. Siding uses whole boards over the surviving wall height.

For larger sheets, a 125 pixel per metre profile locates at least
eleven dark joints in each view. The median slope over spans of four
or more joints reduces rounding error. The first pair also fixes
the vertical phase, 283 mm from the datum in this case. The third
view has a visible vertical bias and checks spacing alone. At the
reported location a stronger seam displaces one minimum from the
regular run. Bevel width and depth are estimates.

Each `levels` list starts one storey above the ground floor. Every
window gives two frame indices, optical inset and the same metre box,
posts and rails as [street-cladding](street-cladding.md). Each
aperture must pass the paired edge and polarity checks. A changed
opening, floor count, corner, ceiling or projected ground clearance
invalidates the run. The test follows the emitted glass, dividers,
courses and seam heights at both walking detail levels.

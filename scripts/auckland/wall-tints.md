# Six additional photographed wall colours

Two surfaces on the same wall can reveal its dominant tone even when parked cars, roofs or foliage hide the joinery. These records change one directed wall per building. A wall can have several finishes, so this treatment approximates the main colour. This colour-only pass leaves wall geometry unchanged. Where later measurements are available, the [wall course survey](wall-repeats.md) and the fitted volumes below supply their own materials, openings and additional frame links.

## Sources

KartaView contributor 40982 and Grab supplied the processed public photographs in [sequence 3587601](https://kartaview.org/details/3587601/24) on 6 October 2020 and [sequence 3595337](https://kartaview.org/details/3595337/22) on 17 May 2020. See [KartaView terms](https://kartaview.org/terms). Adapted numerical observations in [wall-tints.json](wall-tints.json) and [architecture-wall-tints-data.js](../../src/auckland/architecture-wall-tints-data.js) are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The repository excludes the images. The [existing survey](street-cladding.md) supplies the other camera poses and reference colours. LINZ building outlines and the 2024 Auckland laser survey, including tiles BB32 0631, BB32 0632 and BA31 2735, provided plan and height checks. See [credits](../../public/credits.txt).

## Scope and review

Aerial roof edges, their cast shadows, garden fences and trees often fall into the same pixels as a projected wall. In a preliminary check of 3,195 footprints, 55 candidate edges showed a consistent displacement over 1.2 m. Even these often contained roofs or shaded ground. No aerial pixel supplies a wall tint here.

We projected the outlines into local street frames, rejecting views behind intervening buildings and off the image. A projection can still land on a foreground fence, an obsolete structure, a vehicle or a different wall. We reviewed paired, rectified views, retained only visible surfaces on the same directed edge and avoided doors, mixed storey transitions, eaves, cast shadows crossing the sample, windows and foliage. A person selected and checked the rectangles. The script calculates the unlit colour of the reviewed main surface. This is a small, deliberately selected sample. The results do not establish citywide colour accuracy.

| Building and edge | Fit frames | Audit frame | Source surface | Prior walking tint | New tint | Audit error before and after |
| --- | --- | --- | --- | --- | --- | --- |
| 4100454 / 2 | 29, 28 | 27 | Sunlit red masonry below two upstairs sills | #e8e9e5 | #9b6e56 | 106.82 → 7.51 |
| 4100423 / 4 | 24, 23 | 25 | Buff piers between pale inset panels in shade | #af926f | #f2e2b8 | 69.94 → 3.39 |
| 4100177 / 2 | 41, 40 | 39 | Shaded return below and beside the upper light | #ebe9df | #a79c8c | 73.08 → 3.57 |
| −176278670816 / 4 | 38, 37 | 36 | Light grey face between two narrow bands of windows | #955344 | #c7cace | 104.16 → 1.83 |
| −157243307433 / 1 | 22, 21 | 20 | Charcoal face beside a pale window frame | #eae6dc | #575654 | 143.29 → 0.97 |
| 3746509 / 2 | 43, 42 | 41 | Buff masonry to both sides of the central windows | #946344 | #bba67c | 56.71 → 6.95 |

The first four buildings are on the Flat Bush pass and the last two on the Hobsonville pass. Rectification offsets register the sample to a face. They cannot move walls. The two negative IDs refer to inferred plans. Their corners are less certain than those of a directly matched LINZ outline. The photos predate the elevation survey and walls may have changed since.

## Exposure and checks

We used the fixed neutral references from the existing surveys. The Flat Bush camera sees north-facing sunlit masonry separately from the shaded east-facing returns. Reference paint on the sunlit faces measures 234, 232, 223 in camera RGB. In shade the neutral measures 122, 125, 124. The bright trim below the red masonry windows reaches the high 240s, consistent with strong direct light. In Hobsonville the charcoal wall measures about 56, 55, 53 while the adjoining pale jamb reaches about 151, 147, 142 in the first view and 154, 151, 144 in the second. The contrast supports the dark tone even within a single exposure. The buff wall uses the same end-wall neutral as the nearby measured masonry on that pass.

Two fitting views each contribute the medians of two separated patches of at least 0.24 m². The replay rejects strong green or blue contamination, clipping, high channel spread, differences above 12 levels between views or above 16 levels between patches. For each channel the measured RGB is multiplied by the ratio of target white (233, 232, 226) to the relevant reference. The median over four observations gives one approximate colour, clipped to 16–242.

The third frame participates in visual checks and camera registration. Its pixels do not enter the fit. The audit compares unlit sRGB inputs with both balanced patches in that frame. The prior is the active walking colour, including the secondary palette on three sides. Mean absolute error per 8-bit channel on the six walls fell from 92.33 to 4.04. Varying the audit gain to 0.85 and 1.15 gave 87.00 → 21.89 and 95.20 → 22.95 respectively, with all six improving at each gain. Those tests share cameras and neutral references. They cannot establish an exact paint shade, remove every shadow or quantify rendered image quality.

## Replay

Use the local public processed frames, named by numeric photo ID, with NumPy, OpenCV and Node.

```sh
python3 scripts/auckland/wall-tints.py /path/to/cache --check
node scripts/auckland/survey-photos.mjs --check
node test/wall-tints.mjs
node test/street-cladding.mjs
node test/house-wall-tags.mjs
node test/survey-evidence.mjs
```

Omit the two `--check` options to regenerate the colour and atlas tables. Each input row extends the [street cladding](street-cladding.md) projection fields through the neutral reference. Frame order is the first and second fitting views followed by the independent colour check. The final fields are the two sample boxes in metres, building kind, wall height in decimetres and prior walking colour. Additional camera poses follow the existing convention. The output uses the exact plan and datum stamp, owner cell, tenant, kind, height, directed endpoints in decimetres and a single 24-bit RGB value. A later full wall survey takes precedence. Direct and packed skyline lookups check owner cell, tenant and both endpoints. The mesh test compares material, position, normal, UV and index buffers with the colour match deliberately disabled.

## Three registered building sections

The later [section survey](tint-volumes.json) refits three plans independently of the six original colour readings. Use the corresponding [Flat Bush street view](https://bigfarts.github.io/auckland/?here=14906.858,13381.3693,1.8462,.0157) and [Onekiritea street view](https://bigfarts.github.io/auckland/?here=-7586.4703,-7247.8922,-1.6107,.0515). The older colour controls remain in their original coordinate frames. The active geometry, skyline and atlas attach the observation to the revised wall only when the source stamp and archived fields still agree.

The survey uses Auckland 2024 laser first returns classified as buildings in BB32 0631, BB32 0632 and BA31 2735, distributed through [OpenTopography](https://doi.org/10.5069/G9HH6H8T). Coordinates run in metres from NZTM easting 1756000 and south from northing 5919600. Heights use NZVD2016. The [LINZ outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/) and [Auckland Council 2024–25 urban aerial imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) help distinguish exterior walls from roof edges. See [credits](../../public/credits.txt) for the data producers and licences. The KartaView observations and derived elevation measurements retain the licence above.

For each local frame `[x,z,c,s]`, U runs along the wall and W runs inward. A point lies at `[x+cU+sW,z+sU−cW]`. Each rectangular wing carries a set of limiting planes `h=a+bU+dW` relative to the archived ground datum. We fitted slopes from triples of laser points, refined the inliers by least squares within 12 cm and reviewed the resulting intersections with the photographs. The limits, wall setbacks and facet joins are interpreted. The step faces use the same heights as the caps. The course pitches below approximate the strongest repeated horizontal lines in rectified masonry patches. The atlas counts ten lights with visible limits across four walls. Inferred ground sills, door treatment, secondary glazing, trim and obscured elevations remain estimates.

* **4100454** has a 42.3 m datum. A low wing meets a second storey and narrow entry gable. Frames 28–29 show red masonry at about 83 mm per course, a tall divided stair light, the recess and a continuous hedge. The 2024 returns along the low wing also show the screen reaching about 2.5 m. The revised plan retains the walking entrance, suppresses an inferred garage across that hedge and reserves its approach. The recess above the doorway is estimated. The photo does not establish a rear garage.
* **4100423** has a 43.3 m datum. Two high intersecting hips meet a low side wing. Frames 23–24 show buff masonry at about 133 mm per course, a light infill with horizontal boards, a short hood and two upper lights on the return. The lower panes are partly obscured. The street-facing entrance remains an estimate.
* **−157243307433** has a 16.5 m datum. A rotated cross gable and low rear shade replace a square estimated plan. Frames 21–22 show a charcoal gable wall with about 79 mm courses, a narrow sash, a broad window over pale infill and a high horizontal window. [Frames 24](https://kartaview.org/details/3595337/24), [25](https://kartaview.org/details/3595337/25) and [26](https://kartaview.org/details/3595337/26) show the same dark finish continuing around the second gable, two lights flanked by narrow pale slats and a solid pale panel between them. Across these frames the paired openings are about 1.8 m wide including the slats. The upper glass runs from about 3.0 to 5.0 m and the lower glass from 1.3 to 2.3 m. The set-back entrance has pale boards and a partial upper window above a solid dark lintel. The earlier glazed balcony has no support here. The entrance opening, concealed wall return, left jamb of the upper window, 19 cm lintel projection and continuation of the lower finish under it are estimates. The ground approach remains unchanged. Only the two visible gable openings have been added to the atlas. The compact skyline blends the two finishes at the entrance by height.

The last wall has a pale panel in the same light. Its original unlit estimate of #575654 produced a much lighter rendered contrast than the adjacent surfaces in frame 22. In 8-bit RGB the masonry and panel medians were 55/54/52 and 136/136/125 in the photograph and 167/159/147 and 237/234/227 in a daylight viewer check. The [compiler](tint-volumes.mjs) uses the same-plane ratios and inverse SDR response to obtain an approximate material input of #323337 for this registered elevation. A second wider view gives 125/120/116 against 238/237/232. This still understates the observed contrast and cannot predict every lighting condition. No camera or display setting changes at runtime.

### Roof checks

We reserved one fifth of the local 72 cm grid cells before fitting, using `(floor(U/.72)+2*floor(W/.72)) mod 5 == 0`. The test compares the actual upward-facing triangles with all reserved first building returns more than 38 cm inside the registered walls. It checks each walking tier, the direct and packed skyline, collision on both sides, protected approaches and glass placement. The archived skyline replacement for 4100454 additionally requires its exact earlier low-eave correction.

| ID | Held returns | Prior median and p90 (m) | Revised median and p90 (m) |
| --- | ---: | ---: | ---: |
| 4100454 | 288 | 0.096 / 0.660 | 0.039 / 0.156 |
| 4100423 | 317 | 0.229 / 1.320 | 0.038 / 0.189 |
| −157243307433 | 130 | 0.223 / 0.670 | 0.015 / 0.040 |

Three Hobsonville rays missed the old roof. Of 735 checks, the 732 prior hits had 0.160 m median absolute error and 0.851 m p90. All 735 hit the revised walking and direct roof at 0.033 m median and 0.133 m p90. Packed results were 0.033 and 0.132 m. These figures concern roof height inside these three plans only.

Use the viewer with the original wall colours and archive, before the three geometry changes, as the baseline. A local checkout containing the source code and linked survey sheets is sufficient.

```sh
node scripts/auckland/tint-volumes.mjs --baseline=/path/to/prior --work=/tmp/volumes
python3 scripts/auckland/tint-volume-checks.py /tmp/checks.json BB32_0631.laz BB32_0632.laz BA31_2735.laz
node test/tint-volumes.mjs /tmp/checks.json /path/to/prior
node scripts/auckland/survey-photos.mjs
node test/wall-tints.mjs
node test/survey-evidence.mjs
```

The point export requires NumPy, laspy with lazrs and Shapely 2. Without local laser sources, `node test/tint-volumes.mjs` runs the geometry checks alone. Regenerate the building atlas for 12_11 and −7_−7 when the footprints change.

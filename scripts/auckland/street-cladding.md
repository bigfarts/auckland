# Photographic observations of exterior walls

The Flat Bush School Road survey covers 21 houses. It records 31 walls and three garage gables. Twelve walls have separate bands of brick and horizontal siding. On eleven of these walls the two views also resolve twelve upper windows and fifteen mullions. The roof, footprint, doors and remaining windows retain their own sources. There is no adjustment for a street name, district or camera position.

The Kensington Avenue survey adds six weatherboard faces across four homes, including two faces of the same villa. Four repeats were resolved in the shadowed views. Obscured walls retain their previous finish.

The Onekiritea Road survey in Hobsonville adds 23 walls on five buildings, including eight adjoining gable fronts and their returns. Eighteen samples resolve the course spacing. Several homes can share a single archived footprint. The survey distinguishes the red and pale brick along that footprint, leaving the other elevations unchanged.

The next stretch of the same sequence covers eight Wallace Road walls on six buildings. Three siding samples show repeatable board spacing. A wall beside the entrance on one building changes from horizontal boards to a smooth rendered surface. Its material boundary is visible at the same position in two views. The viewer uses plaster for this finish and leaves the underlying construction unspecified.

## Sources and terms

[Sequence 3587601](https://kartaview.org/details/3587601/55) on 6 October 2020, [sequence 3315569](https://kartaview.org/details/3315569/207) on 4 December 2020 and [sequence 3595337](https://kartaview.org/details/3595337/15) on 17 May 2020 by KartaView contributor 40982 and Grab. The numerical controls in `street-cladding.json` and the corresponding adapted measurements in `src/auckland/architecture-street-cladding-data.js` are distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [KartaView terms](https://kartaview.org/terms) apply to the source photos. Only public, processed, automatically blurred frames were used. The repository excludes photographs and image features.

New Zealand Building Outlines © LINZ, 2024 elevation © Regional Software Holdings Limited, and Auckland Council orthophotography supplied the geometric controls. Source years, attributions and licences are in [the viewer credits](../../public/credits.txt).

## Recording another survey

1. Register adjacent views against ground surveyed in the same coordinate frame as the viewer. The first run used frames 10–65, matched features in pairs up to three frames apart, triangulation, vertical lines and road paint located on the aerial survey. The second run used frames 195–221, the same image constraints and the marked give-way triangle and junction markings at the end of the run. The third run used frames 8–43, the Peihana Road and Wallace Road junction markings and repeated kerb and lamp positions. The Wallace Road segment uses frames 51–73, matching the tree pits, kerb islands and paint at the junction to the overhead survey. The calibrated poses are inputs to the replay. It does not solve camera positions again.
2. Project the archived exterior edges back into the photographs. Correct the sampling plane along each wall normal to align repeated features in neighbouring views. Inspect the aligned images and the foreground geometry. Reject uncertain house identities, surfaces hidden by another building and samples obscured by vegetation, parked vehicles or glazing. This review is manual. For the Hobsonville terraces, compare gable order and position with the 2024 surface elevations. In this row, the roof outline was displaced along the street by roughly three metres. Align the sampled plane in both directions. Check that mortar courses are horizontal in each corrected view to avoid sampling the adjacent return.
3. Record material boundaries and sample boxes in metres. Ensure that two views show each sampled region. Use a separate neutral reference for surfaces in sun and in open shade. The replay rejects pairs with more than 12 levels of disagreement in any median RGB channel. Colours are approximate because exposure, camera processing and illumination vary. Paintwork may have changed since capture.
4. The replay estimates the vertical repeat from the median horizontal strip profile, checks for harmonics and requires at least four cycles in both views. A disagreement above 9 mm leaves the material's default spacing in place. Accepted repeats are rounded to 5 mm. Camera and registration uncertainty can exceed that interval.
5. Trace only complete unobscured upper window rows in two rectified views. Include both outside jambs, sill, head and internal mullions. Reject clipped frames or conflicting views, ambiguous walls, uncertain upper setbacks, extra rails and hidden balcony edges. The replay checks every mark against the strongest nearby sustained change in brightness across a 4 cm strip, weighting by distance from the mark. It requires at least six levels of contrast in each view and at most 8 cm between the detected edges. These checks support manual placement. They cannot determine the absolute error of the survey or recover missing features.
6. Rebuild the observations locally and run the geometry checks. The viewer loads the released module directly. There is no network lookup or build step in the viewer.

## Control format

The keys of `frames` are sequence indices. Each array holds the public photo ID, camera east, south and elevation in viewer metres, yaw clockwise from grid north, pitch up, roll, focal length divided by image width, first radial coefficient and vertical centre divided by image width. Angles are in radians. The horizontal centre is at half width.

Each wall record holds the building ID, plan stamp, owner cell, tenant remainder, edge index, oriented endpoints and datum in decimetres, sampling-plane offset in metres, frame indices, illumination class and panels. A single offset measures the inset from the edge. A pair holds the inset and the signed displacement along the edge. These values register the image samples only. They cannot move a building or apply the finish to a different outline. An illumination class names a fixed neutral in `white`. In changing shade, this field can instead hold a four-coordinate box around pale joinery on the same plane, in the same units as the wall samples. The replay uses the 98th percentile in each colour channel for each view, to measure bright painted trim without relying on one pixel. It rejects clipped or dark references and balanced wall samples that disagree by more than 18 levels. Pale trim is a proxy for a neutral reference and may itself carry a tint.

Each panel ends at the stated distance along the edge. A null end means the far end. The material codes are `w` for siding, `b` for masonry, `p` for a smooth rendered finish and `g` for siding on a gable alone. Smooth surfaces have no course spacing. Four following numbers bound the sample along the edge and above the datum. A numeric material field repeats a sample from the same wall. The packed skyline has a single colour per face, so mixed faces use a width-weighted colour.

Each optional `windows` record holds the building ID, edge index, source frames and the upper windows in order along that wall. Each window gives the left and right jamb distances along the edge, sill and head above the datum, and the internal post positions along the edge, all in metres. The released module uses centimetres. The viewer places these openings only on the same plan and the same full wall of a two-storey house. It reserves a small gap below the actual eave for the trim, reducing a window's height by up to 21.5 cm. A larger conflict or a changed ground clearance leaves the ordinary layout in place. The survey does not move entrances or change vehicle access. The distant skyline retains its generated window pattern.

The optional `checks` records contain the building ID, edge index, material, a separate photo index and the original generated wall colour before individual measurements. The additional frame can contribute to camera registration and visual review. Its pixels do not contribute to the fitted colour. An audit compares the two palettes against the same white-balanced sample in that frame. Foreground occlusion remains possible. This is a check of colour inputs, independent of the renderer and its lighting.

## Local replay

Use Python 3 with NumPy and OpenCV, and a local cache of public processed photos, named by numeric photo ID. The existing [reference helper](reference.py) can obtain the specified frames from KartaView where they remain public. Inspect the metadata and source licence before acquiring new views.

```sh
python3 scripts/auckland/street-cladding.py /path/to/cache --check --audit
node test/street-cladding.mjs
```

Omit `--check` to write the reviewed measurements. JPEG decoder rounding can shift median channel values slightly. The test checks the paint and material emitted on each measured wall at both walking levels. It exercises changed outlines, window apertures crossing material boundaries, measured board and brick heights, the actual measured glass and mullion positions at both walking levels, the reduced wall mesh and both skyline encodings.

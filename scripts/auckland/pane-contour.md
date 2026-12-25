# Close residential reflections

A close window can project one texel of the street cube across several pixels. The reflected edge of a roof then looks jagged, even at high export resolution. The sharpest plane in the view already has its own rendered mirror. This change treats the remaining street reflection on clear domestic panes and apartment or house elevations.

## Sampling

The local screen-to-cube derivatives give a footprint in source texels. When a pixel covers most of one texel or more the normal mip selection suffices. In magnification the filter estimates the tangent of each reflected contour from luminance at level 1.61 of the same cube. It pushes the tangent back into face coordinates so that angular foreshortening and camera rotation do not enlarge the sampling radius. Two samples spaced 1.126 texels on either side along the edge can contribute up to 63.4% together. The filter backs off when the guide disagrees strongly with the original luminance. This protects narrow rails which may disappear in the coarser image and can skip the two side taps. The centre and side samples remain a convex combination of scene-linear HDR values and their associated reciprocal depths. This filter adds at most three texture reads on the affected fragments. It introduces no texture, render pass or history buffer.

The existing sharp planar view replaces the street sample where its projection covers the window. The contour filter skips privacy glazing, open sashes and shop or office elevations and fades to zero as night level rises to 0.53. Room placement, interior light, Venetian pitch, roller heights, frame joints, shutters and lamp output retain their own paths. Window clipping, movement reprojection and mirror selection are unchanged.

## Checks

Run the following from the repository root. The contour test uses a WebGPU adapter or the project's existing headless browser harness.

```sh
node test/pane-contour.mjs
node test/pane-reflection.mjs
node test/house-rooms.mjs
node test/street-cladding.mjs
```

The direct GPU comparison projects an inclined step on each face of a synthetic 64 by 64 HDR cube. The first mip levels contain the averages of the underlying samples. Crossings at 10%, 50% and 90% measure edge spread and displacement in source texels. The raw and fully nocturnal samples must match at output precision. A complementary depth edge checks that the two quantities remain aligned.

The first directional pass on this fixture reduced RMS deviation of the 50% crossing from 0.232 to 0.110 texels. Mean 10–90% width grew from 0.912 to 1.041 texels. With the narrow-feature check, RMS was 0.111 texels and width was 0.950 texels. The extra fixture places bright or dark one-texel rails on alternating faces. The mean peak contrast was 0.874 on a scale of zero to one. The test requires more than 91% of the unfiltered mean. The narrow-feature check uses the existing luminance measurements and adds no samples.

### Building comparison

The comparison on Kensington Avenue used local pose `[103.15,3919.55,-0.85,0.055]`, broken cloud, 11 February 2027 at 17:48, 1680 by 1120 display and a 3840 by 2560 still with 24 samples. At this pose the middle of the tall upper light reflects a sloping roof against sky. Windows in [KartaView sequence 3315569, frame 211](https://kartaview.org/details/3315569/211) and [frame 212](https://kartaview.org/details/3315569/212) show slats behind the adjoining two- and three-light groups. Their exposure and overcast light differ from the render. They establish the need to retain visible slats and glazing but do not calibrate reflection brightness. See [the measured wall controls](street-cladding.md) for the underlying survey and attribution.

The measurement follows the reflected edge over columns 605 to 650 of the display image, scaled proportionally for the still. In each column take blue minus 0.42 times red, using the displayed image values. Locate the halfway crossing between the upper and lower local plateaux near y = 500.85 − 0.238(x − 605) and fit a straight line. On this short straight segment, residual RMS in display pixels diagnoses stair steps. Both images use the same test region. Values are from this scene and device, with no guarantee of identical results across GPUs or encoders.

| View | Raw RMS, px | First pass RMS, px | Final RMS, px |
| --- | ---: | ---: | ---: |
| Display | 0.61 | 0.36 | 0.39 |
| 3840 still | 1.49 | 0.92 | 0.92 |
| 35 cm lateral step, 1485 by 992 | 0.47 | 0.32 | 0.29 |
| 60 cm lateral step, 1485 by 992 | 0.52 | 0.47 | 0.51 |

In the 3840 still the median difference of those two plateaux changed from 38.54 to 38.22 code units. On this segment the 20–80% edge width was 4.05 pixels before filtering, 5.12 on the first pass and 5.04 with the narrow-feature check. The lateral controls are separate camera positions to the right. The equivalent image regions span columns 558 to 606 near y = 445 − 0.213(x − 558) and columns 589 to 637 near y = 444 − 0.212(x − 589). At 60 cm the final RMS reduction was small and the largest residual increased from 1.13 to 1.22 pixels. These measurements cannot establish flicker over a continuous walk. The measurement is specific to the reflected image and does not measure the accuracy of the reflected building. Unsampled wire widths, thin repeating features and occluded surfaces cannot be recovered by this filter. Only one plane can use the high-resolution mirror at a time.

As a separate check on the measured slats, the upper middle blind, display rectangle (897,389)–(942,470) projected into the 3840 still, retained its 5th, 50th and 95th eight-bit luminance percentiles (147, 190, 210). Mean luminance in the tall window rectangle (606,411)–(694,578) was 69.96 before, 69.93 on the first pass and 69.94 after the narrow-feature check. These checks concern image stability. They make no assumption about the room contents behind an individual window.

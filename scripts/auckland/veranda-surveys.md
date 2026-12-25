# Detached gables, open verandas and roof windows

[Walk to the first surveyed frontage in Howick](https://bigfarts.github.io/auckland/?here=16916.5487,4419.0759,.6757,.2185)
or [inspect the two elevations in the atlas](https://bigfarts.github.io/auckland/survey.html?here=16908,4410&scale=8&layer=street).

## Observations and limits

Building 4075727 has a high street gable and a lower roof that turns the corner.
The original outline included the deck inside the walls. The corrected enclosed
ring leaves the two sides of the deck walkable, with a stair 2.36 m to the
left of the glazed doorway. The walkway continues over the open grass bank.

[Frames 128 and 129](https://kartaview.org/details/3644289/128) show a brick
stack and an upper sash behind the street-facing gable.
[The closer approach](https://kartaview.org/details/3644289/130) resolves the
three main sashes, two horizontal rails and the smaller panes above.
[Frame 131](https://kartaview.org/details/3644289/131) shows the step opening,
glazed doors, rail and bracket pattern. Adjacent frames 127 and 132 help
identify the aerial and the railing return. The repeat along the side,
obscured window sills, entrance threshold, underside and garden faces remain
estimates. The atlas counts the broad front window and the upper sash.
It excludes the obscured lower side window and the doorway.

The [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T) survey
places the deck about 1.19 m above the 14.8 m NZVD2016 datum. Returns on
the wide stack cap cluster at 7.7–7.9 m above that datum. Two high returns
around the aerial constrain its position. Its braces and two horizontal
arrays use the older frames. Triangulation of a corner of the white
letterbox in frames 130 and 131 puts it close to U 5.83 m, W −1.86 m,
height 1.96 m. Six elevated returns in this area support a small fitting.
The letterbox and post dimensions are approximations.

[A second house farther along Selwyn Road](https://bigfarts.github.io/auckland/?here=16887.0416,4442.7377,-2.5388,0.118)
was missing much of its rear return in the archive. Building 4075739 has a low street
gable, a shallow lean-to, a taller rear ridge and two shorter returns.
The 2024 survey resolves the front edge of the iron roof near W 0.53 m.
Low vertical returns cluster at W 1.19 m. The rear walls at W 14.60, 16.08
and 16.79 m follow returns below each change of slope. The depth of the
lean-to and the unobserved sides use the roof perimeter and clear ground
returns, with estimated soffit widths.

[Frame 123](https://kartaview.org/details/3644289/123) shows the lean-to
during alterations. [Frame 124](https://kartaview.org/details/3644289/124)
resolves two sash openings and the three lights in the right unit.
[Frame 125](https://kartaview.org/details/3644289/125) resolves the partial
rail in the left sash. The adjusted photo plane at W 0.84 m brings the
jambs in successive frames into close agreement. The fitted house retains
the later laser wall at W 1.19 m. The [wall sample](street-cladding.md)
gives cool grey boards with a course about 11 cm high. These observations
pre-date the completed work. The left sill, hidden corner, door and
shutter, threshold heights, paint, side and garden windows are partly
or wholly estimated. The atlas counts two street window openings.

## Coordinates and checks

[Detached house registration](house-frontages.md) describes the local metre
frame, roof planes, wall numbering and the checks against the original
archive. A `continuous` group lists pairs of wing and facet indices that share
one plane. The fitter uses the exposed returns on all those parts. A
`dormers` row contains its joint index, the left and right stations along that
joint, sill and head heights, mullion station and rail height. The window cuts
both halves of the gable. A `rakes` row specifies a roof index, two endpoints in
U and W and an optional finial tip. The intersection of the two roof planes
locates the mitre. The stair, post and letterbox offsets use the left edge of
the entry wall. Depth on this face increases toward the street.

In `railPanes`, each window lists which lights carry a horizontal rail,
numbered from zero at the left jamb. A window without this constraint
uses the full rail width if its record gives a rail height.

Each `boardSamples` row has a frame index, processed photo ID, left, top,
exclusive right and bottom pixel coordinates and median sRGB channels.
These close samples of exposed boards supplement the original field swatch.
At its luma the blue channel varies by seven codes across the seven patches.
The renderer uses the median per channel. This is an approximate colour
under overcast light. Changes in paint since May 2021 remain unverified.

## Replay

Use a read-only checkout at `be113225` as `PRIOR` for the pre-survey
comparison. Its first wall swatch is retained. The second comes from
the current street wall data after checking the earlier outline stamp.
Set `LAS` to the directory containing the classified tile and
`WORK` to an empty working directory. Optional `--photos` takes local,
public, processed JPEGs named by numeric photo ID to recheck the patch
medians. Omit the argument to use the recorded channels.

```sh
python3 scripts/auckland/house-frontages.py --wings scripts/auckland/veranda-surveys.json \
  "$WORK" "$LAS/BA32_4336.laz"
node scripts/auckland/register-frontages.mjs "$PRIOR" "$WORK" "$WORK/architecture-veranda-data.js"
cmp "$WORK/architecture-veranda-data.js" src/auckland/architecture-veranda-data.js
node scripts/auckland/survey-photos.mjs --check
node test/architecture-frontages.mjs "$WORK/frontage-checks.json" "$PRIOR"
node test/architecture-veranda.mjs
node test/yard-survey.mjs
```

At 4075727, on 207 interior first returns reserved from the numerical fit, the median
absolute height error fell from 25.1 cm to 2.7 cm and the 90th percentile
from 104.4 cm to 7.8 cm. The packed skyline gives 2.7 cm and 8.3 cm.
The 95th percentile on the fitted planes remains 59 cm. Large differences
occur around the rear change of level, stack cap and returns well below the
roof. The sample comes from the flight used to interpret the shape. These
figures measure consistency at one building. They do not establish window
position accuracy or regional performance.

At 4075739, the archived roof covered 280 of 318 interior check pulses.
The new walking and both skyline roofs cover all 318. The median absolute
height error on the 280 common samples falls from 13.7 to 1.3 cm. The
90th percentile falls from 43.4 to 3.2 cm. Across all 318 samples the
walking roof has a 90th percentile error of 3.2 cm and the packed skyline
3.4 cm. The split uses the same 70 cm cells as the first house.

## Sources

The adapted photographic observations and their generated records are
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Credit
KartaView contributor 40982 and Grab, sequence 3644289, 23 May 2021. The
repository distributes numerical observations only. Roof and plan references
come from Regional Software Holdings Limited, Auckland 2024 Part 1,
tile BA32_4336 in NZTM2000, [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
from LINZ and [Auckland Council 2024–25 imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

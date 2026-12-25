# Onekiritea corner yard

The [registered house](https://bigfarts.github.io/auckland/?here=-7557,-7231,-.6496,.1669) has a recessed parking court and a low return roof beside the entrance. This survey replaces the guessed wall, gate and separate long side drive. The original house perimeter, door, steps, windows and main roof stay in place.

## Evidence and limits

* [Frames 24](https://kartaview.org/details/3595337/24), [26](https://kartaview.org/details/3595337/26) and [27](https://kartaview.org/details/3595337/27) show flush dark timber palings turning the corner, a letterbox, narrow planting and a parked vehicle. KartaView contributor 40982 and Grab, sequence 3595337 frames 24–28, 17 May 2020. The adapted observations are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No frame is distributed. Median RGB in frame 26 is 27/25/21 on the front fence and 34/35/36 on the dark brick. The viewer uses a warmer near-black timber tone, allowing for the timber shader. This is a daylight estimate.
* [Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ, CC BY 4.0. The 75 mm image in BA31_1000_2735 confirms the court, narrow side roof, crossing, separate sidewalk and two planted edges. Shadow and roof parallax make some transitions uncertain.
* [Auckland Part 1 classified returns](https://doi.org/10.5069/G9HH6H8T), 2024, Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua LINZ. Captured by Woolpert, 2025 release via OpenTopography, CC BY 4.0. Refer to CL2_BA31_2024_1000_2735.laz. The inferred plan also uses the parcel, road and building sources in [credits](../../public/credits.txt), including © OpenStreetMap contributors under ODbL.

Positions use the local U,W frame of the revised [tint volume](tint-volumes.json), house −157243307433, with heights relative to 16.5 m NZVD2016. Positive W runs inwards. The sidewalk in way 1409918850 now follows its measured inner edge for 65 m. Both survey sheets retain every source node and their common junction. On 112 interleaved profiles the median error at the inner edge falls from 0.899 to 0.064 m. This measures alignment against the local raster. The profiles are correlated and do not establish absolute survey accuracy.

At U 1.47–6.15 in front of the entrance, 131 first returns have median height +0.033 m and 90th percentile +0.074 m. Their median return intensity of 1689 is distinct from the grass behind the fence at 3615, the path at 2106 and the road at 1070. The court uses a darker aggregate approximation and the crossing uses concrete. No roller door, swinging gate or new house entrance is inferred. The parking court doubles as the walk to the existing door. The 1.1 m fence height is an estimate from the photos and the side boundary, where the laser also sees foliage. Plant stations represent crown groups. Individual species, growth and colour are unknown.

A roof plane falls about 74 mm per metre from the street end of the return towards the rear. An alternating-band fit gives 0.019 m median and 0.053 m 90th percentile absolute residual on 33 withheld hits. The published plane uses all well-supported hits. Twelve separate returns on the upright flank range from +0.58 to +2.84 m at median U 7.057. Its outer face uses that line. A dark lintel follows the adjacent brow, with a separate one-metre passage outside the flank. The underside, exact finish of the side wall, paving under cover and visibility behind the parked vehicle are uncertain. The open span underneath stays passable. This does not establish a garage or a particular use. A fitted return adds to the existing roof record, leaving the original registration and archive byte ranges intact.

## Recheck

Run from the viewer root. The Python replay uses the same local raster reader as [architecture-courses.py](architecture-courses.py) with NumPy, SciPy and laspy/lazrs. The optional frame check uses Pillow. Instead of the full TIFF, pass a folder containing its native header and range blocks 146, 147 and 160. No network or imagery is needed by the viewer or the JavaScript test.

```sh
python3 scripts/auckland/corner-yard.py /local/CL2_BA31_2024_1000_2735.laz /local/BA31_1000_2735.tiff --frame /local/1302402313.jpg
node test/corner-yard.mjs
node test/tint-volumes.mjs
node test/terrace-courts.mjs
```

Use the [original compilation procedure](wall-tints.md) if changing the fitted roof. The corner test checks the installed walls, both footway copies, actual kerb drop, nearby planting, three geometry levels, skyline and bidirectional walking routes. Refresh canopy and night placement for sheets −7_−7 and −7_−6 after changing station or path positions.

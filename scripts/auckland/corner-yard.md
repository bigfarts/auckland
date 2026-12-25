# Onekiritea corner yard

The [registered house](https://bigfarts.github.io/auckland/?here=-7557,-7231,-.6496,.1669) has a recessed parking court and a low return roof beside the entrance. This survey replaces the guessed wall, gate and separate long side drive. The original house perimeter, door, steps, windows and main roof stay in place.

## Evidence and limits

* [Frames 24](https://kartaview.org/details/3595337/24), [26](https://kartaview.org/details/3595337/26) and [27](https://kartaview.org/details/3595337/27) show flush dark timber palings turning the corner, a letterbox, narrow planting and a parked vehicle. KartaView contributor 40982 and Grab, sequence 3595337 frames 24–28, 17 May 2020. The adapted observations are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No frame is distributed. Median RGB in frame 26 is 27/25/21 on the front fence and 34/35/36 on the dark brick. The viewer uses a warmer near-black timber tone, allowing for the timber shader. This is a daylight estimate.
* [Auckland urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ, CC BY 4.0. The 75 mm image in BA31_1000_2735 confirms the court, narrow side roof, crossing, separate sidewalk and two planted edges. Shadow and roof parallax make some transitions uncertain.
* [Auckland Part 1 classified returns](https://doi.org/10.5069/G9HH6H8T), 2024, Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua LINZ. Captured by Woolpert, 2025 release via OpenTopography, CC BY 4.0. Refer to CL2_BA31_2024_1000_2735.laz. The inferred plan also uses the parcel, road and building sources in [credits](../../public/credits.txt), including © OpenStreetMap contributors under ODbL.

Positions use the local U,W frame of the revised [tint volume](tint-volumes.json), house −157243307433, with heights relative to 16.5 m NZVD2016. Positive W runs inwards. The sidewalk in way 1409918850 now follows its measured inner edge for 65 m. Both survey sheets retain every source node and their common junction. On 112 interleaved profiles the median error at the inner edge falls from 0.899 to 0.064 m. This measures alignment against the local raster. The profiles are correlated and do not establish absolute survey accuracy.

At U 1.47–6.15 in front of the entrance, 131 first returns have median height +0.033 m and 90th percentile +0.074 m. Their median return intensity of 1689 is distinct from the grass behind the fence at 3615, the path at 2106 and the road at 1070. The court uses a darker aggregate approximation and the crossing uses concrete. No roller door, swinging gate or new house entrance is inferred. The parking court doubles as the walk to the existing door. The 1.1 m fence height is an estimate from the photos and the side boundary, where the laser also sees foliage. Plant stations represent crown groups. Individual species, growth and colour are unknown.

A roof plane falls about 74 mm per metre from the street end of the return towards the rear. An alternating-band fit gives 0.019 m median and 0.053 m 90th percentile absolute residual on 33 withheld hits. The published plane uses all well-supported hits. Twelve separate returns on the upright flank range from +0.58 to +2.84 m at median U 7.057. Its outer face uses that line. A dark lintel follows the adjacent brow, with a separate one-metre passage outside the flank. The underside, exact finish of the side wall, paving under cover and visibility behind the parked vehicle are uncertain. The open span underneath stays passable. This does not establish a garage or a particular use. A fitted return adds to the existing roof record, leaving the original registration and archive byte ranges intact.

## Two adjoining parking courts

The next two recessed frontages, −958298217 and −958298218, share the same pavement alignment. [Frame 28](https://kartaview.org/details/3595337/28), [frame 30](https://kartaview.org/details/3595337/30) and [frame 32](https://kartaview.org/details/3595337/32) show the open courts, planted ends and low screens. The adapted observations from frames 27–35 of that same sequence carry the same contributor, date and CC BY-SA 4.0 terms. The 2024 returns and aerial check use the same BA31 sheet.

* Across U 12.65–30.19 and 39.43–56.21, respectively 257 of 257 and 167 of 170 first returns at the crossings are within 0.38 m of the local ground trend. The median intensities of those returns are 1895 and 1947. Inside the setbacks, 193 of 248 and 214 of 234 meet that height test, with medians 1558 and 1551. The reconstruction uses concrete crossings and darker aggregate inside. Surface finish and colour are estimates.
* The crossings follow the modelled kerb in adjoining sections. The strip at U 30.3–35.5 is a parallel parking space between kerb and sidewalk. It ends before the planting and public walk. Small offsets between the image and road model remain. Neither parking depth nor width determines how many units or doors are behind a court. Existing entrances and the first building’s inferred roller stay in place. Moving one invalidates its yard.
* Three short low dividers have laser hits spread along 2.95–3.23 m beside U 16.65, 21.27 and 25.94. The last divider sits about 0.18 m toward the first two to clear the existing opening. The full lengths, rail spacing and heights are estimates. No dividers were added to the second court. Four planted ends have median returns 1.46–1.72 m above the local ground trend. The two small verge crowns near U 38 and 58 have 95th percentile heights of 3.47 and 2.62 m.
* The corner return uses the existing wall finish and 79 mm brick course at the same height datum as the adjacent lintel. This keeps the masonry consistent when close to the entrance.

## Recheck

Run from the viewer root. The Python replay uses the same local raster reader as [architecture-courses.py](architecture-courses.py) with NumPy, SciPy and laspy/lazrs. The optional frame check uses Pillow. Instead of the full TIFF, pass a folder containing its native header and range blocks 146, 147 and 160. No network or imagery is needed by the viewer or the JavaScript test.

```sh
python3 scripts/auckland/corner-yard.py /local/CL2_BA31_2024_1000_2735.laz /local/BA31_1000_2735.tiff --frame /local/1302402313.jpg
node test/corner-yard.mjs
node test/tint-volumes.mjs
node test/terrace-courts.mjs
```

Use the [original compilation procedure](wall-tints.md) if changing the fitted roof. The corner test checks the installed walls, both footway copies, actual kerb drop, nearby planting, three geometry levels, skyline and bidirectional walking routes. It also checks the two adjacent courts, including 17 routes between road and building, their screens and their planting. Refresh canopy and night placement for sheets −7_−7 and −7_−6 after changing station or path positions.

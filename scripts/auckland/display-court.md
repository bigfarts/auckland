# Selwyn Road shop and footpath

The LINZ outline 4075724 is in a residential class. The two photographed shop entrances share a dark apron, a low pale edge and open access to the public footpath. A house fence and private paths across that space would hide the entrances. The court, apron and lip require the registered [street elevation](street-cladding.md) to match the same outline and use. No business classification is inferred.

## Evidence

- [KartaView sequence 3644289](https://kartaview.org/details/3644289/125), images 1318119133, 1318119173, 1318119225 and 1318119277. Contributor 40982 and Grab, 23 May 2021, CC BY-SA 4.0. The measurements interpret the continuous dark surface and the rising return at its left end. The lip height, bevel, finish and hidden corners are estimates. No photograph is distributed.
- [LINZ Auckland urban aerial photos 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), BA32 1000 4336. Use the 15 cm overview of columns 0 and 1, row 7, in 512-pixel blocks. Auckland Council and LINZ, CC BY 4.0. See [credits](../../public/credits.txt).
- [OpenStreetMap way 28462419](https://www.openstreetmap.org/way/28462419), © OpenStreetMap contributors, ODbL. The existing signed sidewalk follows the right side in node order. Its offset is measured independently of the shop stamp.

## Registration

Use metres along edge 9 from viewer (16876,4439) towards (16889.9,4429), with the second axis pointing out into the street. At outward depths 2.0–2.6 m the first three metres along the wall read around 135–145 in the overview, the dark band around 90–100 and the far return around 140. A narrow brighter edge precedes pale concrete around 205–220 at 3.3–4.6 m. Fit the asphalt across 3.31–15.46 m and carry the ramped lip along 3.02 m depth. The public pavement and road are drawn over the apron.

The 60 cm companion pages 13_3 and 14_3 cover all five centreline sections of the signed street. At 1.25 m stations, take median brightness across strips 1.24 m long by 0.32 m wide. In the first 87.48 m the medians are 204–209 at 0.55–0.88 m from the kerb and 126 at 2.20 m. The next 40.98 m give 179–193 and 114 respectively. The last bend is less distinct and partly shaded. A fixed 1.02 m offset follows this side with the retained 1.69 m width. The carriageway retains its original alignment. The [residential footpath](yard-survey.md#footpath-and-tree-placement) is measured independently on the opposite side.

For an elevation check sample the [2024 ground grid](street-surveys.md) BA32 10000 0504 at 15 cm intervals along each of the five straight centreline sections. Use bilinear heights 68 cm either side of each proposed path centre. About 21 m of the previous alignment exceed an 18% crossfall in this source. At the revised offset the highest sampled crossfall on the same grid is 11.4%. The graded viewer grid and the blended sidewalk corners are different. Before correction, a few metres near viewer (16910,4419) still reached 21.4% across the path. Rebuilding removes 30 former overrides from the old path alignment. Six metre-grid posts use the 2024 heights to bring the peak across the five rendered sections below 17%. The walking test checks passage along all five sections. This is not a claim of accessibility.

The six source heights in the ground TIFF, in row order of `kerbReturn`, are approximately 14.475, 14.451, 14.422, 14.292, 14.222 and 14.170 m NZVD2016. Each is the mean of the four cells around the integer metre post. The two inner posts use the full correction. The four outer corrections are blended by about 46%, 86%, 53% and 69% respectively to avoid a new step along the pavement. Round the blended result to the nearest 1/64 m. The largest height change is 12.5 cm. All six posts lie outside the seal by at least 75 cm. Drop the group if the road stamp, signed offset or input elevations change.

### Residential side by the splitter

On [way 665247306](https://www.openstreetmap.org/way/665247306) the walking
surface passes between a steep bank and a planted strip. The [2024
point survey](https://doi.org/10.5069/G9HH6H8T), BA32_4336, separates the
path from both. Between viewer (16939.63,4415.70) and (16930.71,4422.15)
the unadjusted metre posts produce a 20% peak crossfall. Across 1.08 m
the adjusted path peaks near 11%. All thirteen adjusted posts are at
least 2.72 m from the actual seal. None is at a building entrance.

To reproduce the height targets, extend the main straight axis from
(16917.65,4421.15) towards (16846.75,4472.4). Use signed distance along
it as T, and perpendicular distance to the left less 8.46 m as D. At
each interior metre post with −21.8 < T < −9.7 and |D| < 1.37 m, fit
an elevation plane by least squares to class 2 returns within 1.29 m
along the path and |D| < 0.56 m. Require eight or more returns. Blend
the fitted height into the original metre post using the smallest of
1, (1.37 − |D|)/0.81, (T + 21.8)/1.15 and (−9.7 − T)/1.4. Round in
1/64 m and keep differences of at least four units. The largest change
is 17.2 cm. The road stamp, signed offset and original posts guard
the update. The controls on the shop side are independent.

Regenerate with `node scripts/auckland/terrain-footways.mjs --keys=13_3,14_3` then run `node test/terrain-footways.mjs`. The source elevation grids stay unchanged.

## Checks

Run `node test/display-court.mjs`. Check both entrances, the courtyard surface, the full five sections in both directions, the unchanged neighbouring measured drive and rejection of altered source geometry. The residential side adds 197.4 m including the splitter approach and two junctions. It is walked in each direction on the centre and at ±24 cm. The test uses streamed solids for vegetation, buildings and street furniture. Also run `node test/kerb-walks.mjs`, `node test/frontage-conflicts.mjs` and `node test/street-width-walks.mjs`.

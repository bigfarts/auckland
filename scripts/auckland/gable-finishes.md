# Finishing the end of a domestic roof

The wall between a level ceiling and a pitched roof needs its own cladding. In the ordinary house model this used to become pale plaster over almost every older brick veneer. An actual wall or gable reading takes precedence. For unobserved ends, the current wall, architectural period and joinery guide the choice.

- Older brick homes usually get light vertical boards with a narrow folded drip over the brick. The drip stops at the inclined soffit and is omitted at a door reaching into the rake. Traditional timber and country schemes use horizontal laps.
- Contemporary veneer can extend to the rake. The wall below and the sloping cut above share the firing lot, brick height, vertical datum and horizontal origin. There is no horizontal soffit shadow across that surface. A separate accent wall keeps its own cladding.
- Upright boards retain their width and horizontal origin. Lapped boards follow the same cover as the adjoining wall type, including any measured cover. The geometric laps sample the grain inside each scanned board, avoiding an extra groove on the projecting edge.

These are architectural estimates. The choices do not identify the actual upper finish at an unphotographed address. A block or stone tag does not establish the material of a framed end. A high gable alone cannot establish the presence, size or location of a loft window. This change leaves footprints, ridge profiles, openings, collision, roof coverings and the packed skyline unchanged.

## Photographic comparison

Examples of light vertical panels over lower brick appear in [KartaView sequence 3592545](https://kartaview.org/details/3592545/66), particularly frames 63, 66 and 94. Contemporary brick rising to a rake is visible in [3595337](https://kartaview.org/details/3595337/13), frames 11–16. Frame 31 shows a contrasting boarded treatment. [3587601](https://kartaview.org/details/3587601/59), frames 32, 54, 59 and 77 show brick and light projecting panels in the same street. [3644289](https://kartaview.org/details/3644289/129), frame 129 shows courses continuing beneath a heritage rake. These comparisons guide the range of finishes. They do not supply new address records, images or textures to the browser. Photos by KartaView contributor 40982 and Grab, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [street cladding register](street-cladding.md) for provenance and the separate measured wall observations.

## Checks

Run from the repository root.

```sh
node test/architecture-gable-finishes.mjs
node test/architecture-gable-scale.mjs --all
node test/street-cladding.mjs
node test/house-wall-tags.mjs
```

The first check covers both directions of taper, skew walls, a changing slope, folded drip limits, a measured board course, veneer registration and gable-only photo observations. It builds street and distance meshes for five houses in Manurewa, Te Atatū Peninsula, Schnapper Rock, Henderson and Bayview.

The second check counts candidate areas on ordinary pitched plans, before street-facing accents, local wall offsets and occlusion. It excludes attached-house candidates, existing upper footprints, courtyards, custom sections, wall tags and photographic controls. A counted end is at least 1.4 m wide, rises at least 0.4 m and has at least 0.65 m² above the local plate. On the ba36d15a archive, 123,803 of 153,082 screened brick schemes across 2,786 sheets had at least one such end. The base styles were 95,307 upright board, 10,343 horizontal and 18,153 continuous brick. A house counts once, even if the plan has several end walls. These are model estimates before visibility testing.

A separate before-and-after comparison of 218 houses in 16 sheets checked worker meshes at all three detail levels. Near triangles fell from 1,326,446 to 1,326,126. At the middle level the totals were 185,566 and 185,100. Hit boxes, labels and roof and glazing batches matched. The number of per-house material groups in that isolated test rose from 2,558 to 2,589 up close and from 1,811 to 1,861 at middle distance. Adjacent houses share the same street batches in the viewer. These checks do not measure frame rate.

# Clay veneer at walking distance

The street survey can resolve the repeat of a brick course on some walls. On Flat Bush School Road the pale wall between upper windows of 4100350 shows large units with narrow dark joints. See [KartaView sequence 3587601, frame 32](https://kartaview.org/details/3587601/32) and [frame 33](https://kartaview.org/details/3587601/33). The [wall survey](street-cladding.md) retains its own course height, pigmentation, aperture and attribution records. The camera does not resolve the exact profile of the mortar.

[Midland Brick NZ](https://www.midlandbrick.co.nz/bricks/classic-range/) lists a 230 × 76 mm face for a common size of clay brick. The [Master Brick & Blocklayers guide, mortar joints](https://blockshop.co.nz/wp-content/uploads/2025/01/Brick-Veneer-Best-Practice-Guide-Jul-22.pdf#page=6) describes a nominal 10 mm joint and several possible tool profiles, including a rolled concavity. [BRANZ](https://www.buildmagazine.org.nz/assets/PDF/Build-155-33-Design-Right-Getting-Behind-Brick-Venner.pdf#page=4) gives 3 mm as an alignment tolerance for vertical joints on the visible face. These dimensions guide the generic material. They do not identify a product or installation technique at a particular property.

## Scale and relief

The standard texture coordinates give a 240 × 86 mm module including mortar. A measured repeat changes the vertical texture scale. Previously that stretched the joint itself, nearly doubling its thickness on a 160 mm course. The shader now derives metres per coordinate from the projected wall and applies that scale before measuring distances to the bed and cross joints. Both retain the existing local grain variation about a nominal 10 mm width. A smaller change in phase between courses keeps the head joints in line.

The veneer vertex variant interpolates local height separately from the firing lot. This removes a code offset of up to 4,000 metres before taking small differences. Unpacked trim spanning an offset boundary keeps its previous coordinates. The concrete block and mosaic paths retain the original vertex calculation.

The shader approximates the rolled shape by a parabola, using the previous depths of 1.39 and 2.15 mm for recent and older work. It integrates slope over the pixel footprint, gives horizontal bedding precedence at T joints and checks whether a ray toward the sun clears the nearest lip. A cosine factor approximates loss of indirect light in the recess. The relief fades as the joint becomes too small to resolve. The mesh, walking boundaries, surveyed course counts and texture reads stay unchanged. Exact tool choice, depth, irregularities, ageing, flush or differently raked pointing and unseen brick lengths remain uncertain. The shader does not displace silhouettes.

## Checks

Run from the repository root. The first command requires WebGPU and can use the existing headless test harness.

```sh
node test/brick-pointing.mjs
node test/street-cladding.mjs
node test/architecture-gable-scale.mjs
node test/architecture-flat-bush.mjs
node test/corner-lights.mjs
node test/garden-walls.mjs
```

The WebGPU test projects bed and cross joints onto a rotated wall for 11 course heights from 75 to 165 mm, including the nominal 86 mm. It checks projected width, integrated depth, the direction of shade at grazing angles and the position of cross joints in alternating courses.

All 22 profiles passed. Across 64 course indices for each of the two firing ranges the largest difference between head joints two courses apart was 2.81 mm.

### Flat Bush render check

The comparison used the 160 mm course recorded at 4100350 at the time of testing, local camera `[14852.127,13351.688,-0.259,0,45.457,51]`, clear daylight at 14:00 and a 1485 × 992 image. The view faces the wall squarely. Ten successive beds between the two windows span a median 89.75 pixels per course before filtering and 89.74 pixels afterwards.

Measure the median displayed luma across columns 610–846 and locate each side of the dark joint halfway between its minimum and the adjacent light clay. For the nine intervening rows use the same method across each central upright joint. The centre of each joint is the midpoint of the two crossings. Scale all distances by the observed pitch.

| Apparent distance | Previous | Revised |
| --- | ---: | ---: |
| Median bed width | 18.06 mm | 9.25 mm |
| Median upright width | 9.50 mm | 9.43 mm |
| Largest offset of aligned upright joints | 7.39 mm | 1.69 mm |

These are image estimates, subject to pixel sampling and compression. They test the proportions visible in the render. They cannot establish those dimensions on the real building.

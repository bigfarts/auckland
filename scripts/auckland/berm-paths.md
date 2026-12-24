# Paths behind planted berms

In the [Auckland Council urban photos 2024–25 via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), the light concrete strip often runs on the property side of a wide lawn. The default 2.23 m kerb offset can put a pedestrian on that lawn. This pass measures the strip for each eligible road side in the existing OpenStreetMap node order. Positive IDs are left, negative right.

## Scope

- Move only existing urban road-tagged sidewalks. Keep the flags, roads, parcels, separately mapped sidewalks, return paths, partial joins and prior surveys intact. The [kerbside pass](sidewalks.md) handles the opposite arrangement.
- Use a single centre and one width over the entire signed way. Skip speed transitions and other unsampled branches. Do not create a footpath or infer one on a rural road.
- Share the position and width across foreground paving, concrete joints, the distant mask and clearance geometry. Zero width in the generated table keeps the old width of each layer.
- Use centimetres for compact storage. Camera parallax, occlusion, orthophoto registration, road centre errors and lawn cut lines limit the accuracy. The survey cannot resolve every slab, kerb ramp or change of width. The paver remains the existing concrete material.

## Measurement and checks

The first pass projects the same signed offset chords as the renderer onto the packed 0.60 m detail pages. At intervals of up to 1.5 m it searches for a sustained light strip bounded by darker edges and grass between it and the road. A competing peak, an ambiguous strip or a short run disqualifies the candidate. The spatial holdout uses one of five groups of 15 m grid squares, excluded from both photo fits.

The street pass checks the effective side flags and adjoining survey sheets. Of 1,167 candidate sides, 641 had a separate mapped pedestrian line along at least 80% of the surveyed length. Along these 170.71 km of controls, distance-weighted mean absolute disagreement with those mapped lines fell from 1.218 m to 0.438 m. 35 controls were worse. These paths keep their mapped coordinates.

For the eligible unmapped strips, a second pass reads 15 cm overviews of the [LINZ source COGs](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) by byte range. Both scales use the same imagery. Require neutral concrete and a drop in grass at the proposed centre, with a pair of visible edges. Only measure width where consistent paired gradients cover at least 19 m and 13.5% of the fit length. The 5 cm quantisation describes an aggregate estimate. The geometry pass samples the walking chord again at 0.331 m or less, checking for banks, discontinuities, buildings, trees and lost contacts with other paths.

| Snapshot | Result |
|---|---:|
| Road sides accepted | 85 on 80 ways |
| Length along the road | 22.760 km |
| Kerb to centre | 2.91–4.20 m |
| Width estimates | 35 sides, 1.35–1.80 m |
| Held-out strip samples | 4.357 km on 81 sides |
| Pale neutral support across the central 75 cm | 32.29% → 60.81% |
| Turf fraction across the same band | 32.92% → 12.12% |

These percentages describe pixel tests. They cannot establish how many whole paths are correct. Check the paired Watea Road sides at BA31_1000_4347, the 1.35 m Topland Drive walk at BB32_1000_0432 and the 1.80 m Tironui Station Road East walk at BB32_1000_1834. These Auckland Council images are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source image ranges stay in the local survey cache.

## Reproduce

Use Python 3 with NumPy, Pillow, tifffile and requests, Node.js and the project dataset. The plan and geometry phases run offline. The optional `--fetch` flag in the refine phase permits up to 68 MB per run from the public LINZ imagery bucket. Omit the flag when reusing a complete cache. Keep the same work directory across retries.

```sh
work=$(mktemp -d)
export OPENBLAS_NUM_THREADS=1
python3 scripts/auckland/berm_paths.py plan "$work"
node scripts/auckland/sidewalk-fit.mjs "$work/plan.json" "$work" "$work/plan-report.json" --plan
python3 scripts/auckland/berm_paths.py refine "$work" --fetch
node scripts/auckland/sidewalk-fit.mjs "$work/refined.json" "$work" "$work/final.json" --berm
python3 scripts/auckland/berm_paths.py audit "$work"
cmp "$work/streetscape-berm-paths.js" src/auckland/streetscape-berm-paths.js
```

After installing a revised signed table, use the union of prior and revised sheets when regenerating relief and placements. The following comparison run uses the installed table and writes any outputs to the work directory. For this survey, all 56 relief sheets retained their existing records. The 62 placement pages include a 45 m margin.

```sh
node scripts/auckland/terrain-footways.mjs --keys="$(cat "$work/keys")" --out="$work/relief"
node scripts/auckland/canopy-changes.mjs --cells="$(cat "$work/cells")" --out="$work/groves"
node scripts/auckland/night-lamps.mjs --cells="$(cat "$work/cells")" --output="$work/lamps.bin"
node test/kerb-walks.mjs
node test/vegetation-outlook.mjs --dir="$work/groves"
node test/night-lamps.mjs
```

The walk test exercises both the older kerbside set and this set in both directions through the height and collision controller. It also checks physical corner contacts and tree clearances. The lighting test reads the installed lamp data.

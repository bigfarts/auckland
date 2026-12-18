# Kerbside walk measurements

Use the [LINZ Auckland Urban Aerial Photos 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) and the OpenStreetMap way order already used for the road survey. The cache contains 0.60 m pixels. Interpolation helps line up many sections of the same way. It cannot give individual kerb positions to centimetre accuracy.

The survey samples both sides of urban roads at 1.53 m intervals. It requires a continuous neutral, bright strip beside the seal, turf farther back and weaker evidence for a second footpath. It discards short, ambiguous and obstructed routes. The geometry pass checks for mapped public paths, existing commercial or partial offsets, turning heads, traffic lanes, trees, buildings, railways, steep ground and lost junctions. A successful match only changes a road-tagged inferred walk on the given side. Separately mapped centrelines keep their original coordinates.

## Reproduce

Use the complete project survey cache with urban.json, rural.json and ortho60/*.webp, the existing packed sheets and earth, and the same Python environment as forecourt_survey.py. Run from the repository root. The first two commands produce a detailed audit and the compact signed table. For an unchanged survey, the selective relief pass only needs the sheets listed below. If the measurements change, use the union of the old and new keys or omit --keys to rebuild all relief groups.

```sh
OPENBLAS_NUM_THREADS=1 python3 scripts/auckland/sidewalk_survey.py /path/to/city /tmp/walks.json
node scripts/auckland/sidewalk-fit.mjs /tmp/walks.json src/auckland /tmp/kerb-walks.json
node scripts/auckland/terrain-footways.mjs --keys=-1_-11,-4_-11,-6_-25,10_15,10_16,10_9,11_15,11_16,12_3,12_4,13_17,13_20,13_3,13_4,14_19,14_20,14_3,14_4,15_18,15_19,15_20,16_19,16_20,4_2,5_2,5_30,5_9,6_10,7_10,7_7,7_8,7_9,8_10,8_14,8_15,8_9,9_10,9_15,9_16,9_8,9_9
node test/kerb-walks.mjs
node test/terrain-footways.mjs --all
node test/kerb-walk.mjs
node test/footways.mjs
```

Adding `--out=/tmp/relief` to the relief command writes a sparse comparison tree with only changed groups and the index if needed. It preserves the other records in each 4 × 4 packet. If layout changes, also refresh the ordinary lamp and canopy surveys over the placement pages. These include a 45 m margin.

```text
-1_-11,-4_-11,-6_-25,10_15,10_16,10_9,11_15,11_16,12_3,12_4,13_17,13_20,13_3,13_4,14_17,14_19,14_20,14_3,14_4,15_18,15_19,15_20,16_19,16_20,4_2,5_2,5_30,5_9,6_10,7_10,7_7,7_8,7_9,8_10,8_14,8_15,8_9,9_10,9_14,9_15,9_16,9_8,9_9
```

## Survey snapshot

79 signed sides of 72 ways were accepted, covering 16.809 km measured along the road centrelines. The walk itself is slightly longer around bends. Of the 41 reviewed terrain sheets, 5 changed their relief payloads, at 5_2, 9_9, 13_3, 14_3 and 14_20. Sheet 9_9 no longer needs any corrections.

The signed OSM IDs below use positive for left and negative for right when following node order. The companion `streetscape-kerb-walks.js` gives the fitted centre distance in centimetres from each kerb.

```text
-1427414767, -1217723221, -1169642979, -1093286498, -630804862, -624769766, -579380326, -173706082, -173705991, -173583432, -173583430, -173225432, -149508578, -65630599, -61602535, -61602533, -61460149, -61459999, -61390385, -61389863, -61389862, -61389830, -39514725, -39514709, -39382544, -39382439, -32081188, -32076840, -31522148, -28485372, -8383064, -8382885, -7636456, -7632481, 7632089, 7633452, 7634360, 7634585, 7635985, 28502235, 32077183, 37102108, 39128329, 39514705, 39514725, 39514726, 39514733, 39514849, 61381778, 61389862, 61459414, 61460169, 61602533, 61646975, 61646994, 61697484, 69380216, 98114152, 150573738, 173583430, 173583434, 173583450, 173583461, 173583467, 173705960, 173705969, 173705973, 173705984, 173705991, 339533336, 339533342, 450033362, 561324326, 579380326, 662359309, 670660411, 860520375, 1093286498, 1093286503
```

For an independent check the fit also reports 378 sides with separate OSM pedestrian ways along at least 80% of the surveyed road length. Over 91.73 km of these mapped controls, mean absolute disagreement with the mapped centre fell from 1.264 m to 0.386 m. Nine controls were worse. Those controls retain their mapped paths. The comparison estimates agreement with OSM on this sample. Absolute positional accuracy elsewhere remains uncertain.

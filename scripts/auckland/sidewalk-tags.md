# OSM side tags and independent walks

Reconcile OSM sidewalk:left and sidewalk:right against the existing fitted street centreline. Only the inferred strip is eligible. Existing separate routes retain their geometry. The side sign follows the way's original node order and is independent of the travel direction. A no or none tag also needs visible vegetation on the old alignment and evidence of an alternative across the road. A separate tag requires a mapped same-side pedestrian route at the right level. Leave short and ambiguous records, uncertain end connections, stops and partial path returns unchanged.

The inputs are Geofabrik's OSM New Zealand extract in the Auckland ways.gz cache and the [LINZ Auckland urban photos 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) in the same ortho60 cache used by sidewalk_survey.py. Aerial colour can't rule out a path obscured by foliage. The OSM tag and geometry checks are independent of the imagery.

Run in the project root with the Python environment from sidewalk_survey.py. The JSON audit includes the measured length, street direction agreement, vegetation, concrete, mapped witnesses, steep samples, local access and suggested sheet lists. Use the union of previous and current sheet lists if updating the survey.

```sh
OPENBLAS_NUM_THREADS=1 python3 scripts/auckland/sidewalk_tags.py /path/to/city /tmp/side-tags.json
node scripts/auckland/sidewalk-tags.mjs /tmp/side-tags.json src/auckland /tmp/corroborated.json --fit-contacts
node scripts/auckland/terrain-footways.mjs --keys=-1_-5,-1_5,-2_-9,-3_-14,-3_-15,-4_-25,-7_5,-7_6,-7_7,-7_8,-8_5,-8_6,-8_7,-8_8,-9_6,0_-21,11_10,13_10,15_8,19_-7,1_1,2_0,3_1,3_7,5_-1,7_4,8_4
node test/sidewalk-tags.mjs
node test/sidewalk-contact.mjs
node test/kerb-walks.mjs
node test/footways.mjs
```

The --fit-contacts option includes curved drive frontages. These need the bare-kerb contact adjustment in streetscape-access.js. The separate regression covers all eight measured contacts and the public walk on Ladies Mile.

The signed OSM IDs follow. Positive is left, negative is right.

```text
-1589193822, -1562120458, -1559242578, -1233085060, -834568043, -819224507, -816922709, -816151934, -768282482, -690683468, -634064851, -614546732, -612733400, -312405203, -55082085, -29919916, -27572745, -27010050, -26831102, 24447586, 27035003, 27207993, 27480793, 27481472, 150856115, 612700208, 613114611, 618681452, 664116788, 818367368, 835104516, 966647809, 1204900711, 1255481499, 1311202580, 1423202367, 1459442138, 1459442139, 1535708974, 1562120470, 1588452629
```

Refresh adjacent lamp and canopy pages over the following 45 m collar after a geometry change.

```text
-1_-5,-1_5,-2_-14,-2_-9,-3_-14,-3_-15,-4_-25,-7_5,-7_6,-7_7,-7_8,-8_4,-8_5,-8_6,-8_7,-8_8,-9_6,0_-21,11_10,13_10,13_11,15_8,19_-7,1_1,2_0,2_7,3_1,3_7,5_-1,7_4,8_4
```

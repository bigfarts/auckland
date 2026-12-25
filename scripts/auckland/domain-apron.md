# Ostend Domain club parking

Trace the west and south approaches on the [2024–25 Auckland urban
aerial](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
The frame starts at the top left of block (3,4) on BA33_1000_2905,
with zero-based indexing. One pixel is 7.5 cm. The trace forms a
1,475 m² apron with a worn entrance, pale island and short landing
at the [court enclosure](tennis-wire.md). Use a common asphalt
appearance under the paint. The exact surfacing mix is uncertain.

The entrance and island measure median RGB (161,161,149) and
(230,233,225) on this image. Approximate both with the existing R8
paving palette. The original red-brown gravel preset was visibly
darker than the asphalt despite the entrance measuring 25 levels
brighter in green. The coarser atlas uses its ordinary paving class.
Keep the public path, road approach and court edges over this mask.

The paint consists of 11 partial or complete traces at the building,
nine cross strokes and one long centre stripe. Each is reviewed over
85 stations along the middle 90% of its line. Compare the brighter
of the two shoulders 22.5 cm away with the centre. Every run exceeds
11 levels in mean RGB contrast. Twenty exceed five levels at 75%
of stations or more. One worn run retains only 46% support. These
checks use the registration image. The 2024 LiDAR has 91.9% class 2
ground inside the lot and 98.6% in the worn entrance. Occasional cars,
fixtures and the island account for some high returns. Bay allocation,
legal use and parked cars are outside this trace.

The fence and the painted sport rectangles have different bearings
and bounds. Four paved strips bridge the 20–55 cm between them.
Use the [enclosure registration](tennis-wire.md) and the ground
photographs of the gate thresholds. Leave 6 cm extra at the
supports and underlap the sport paint slightly. Retain grass on the
field side. The four traced strips have 88–97% ground returns and
median RGB (111,116,107), (125,125,108), (66,75,77) and (108,110,104)
in −v, +u, +v, −u order. Shadow from the denser screen darkens
the +v observation. Use one asphalt finish around the perimeter
without baking that shadow. The pale strip on +u may also include
a narrow kerb, which these returns do not resolve.

## Replay

Use the same dependencies, laser file and native cache as the
[court survey](tennis-wire.md). Pass `--download 3000000` for up to
3 MB of optional public aerial blocks.

```sh
python scripts/auckland/domain-apron.py "$CLOUDS/BA33_2905.laz" "$NATIVE"
node test/domain-apron.mjs
```

The test checks every stripe against the courts, buildings and mapped
roads. It checks the paint sequence in four walking masks and both
atlas modes. The entire review requires the original surrounding
buildings, addresses, roads, car park and mapped pitches. Source
plans, collision shapes and tree placements are unchanged.

Aerial © Auckland Council and Toitū Te Whenua LINZ. Auckland 2024
[Part 2 LiDAR](https://doi.org/10.5069/G9M906V9), Ministry for the
Environment, Regional Software Holdings Ltd and LINZ, captured by
Woolpert and distributed via OpenTopography. Copyright in the underlying
point dataset from which this work has been derived is owned by
Regional Software Holdings Ltd. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Geography © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

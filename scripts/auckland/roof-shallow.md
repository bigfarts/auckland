# Roof texture on shallow houses

A roof with a measured small rise used to get the same chance of large rounded tiles as a steep one of the same period. For ordinary houses without a covering survey, use the existing sheet texture when every fitted wing is below 17% rise/run. This matches the earlier [tiered](../../src/auckland/architecture-tier-roof.js), [setback](../../src/auckland/architecture-setback-roof.js) and [split](roof-storey.md) roofs. It is a visual default. Slope alone cannot identify a membrane, shingle or metal product.

The effect reaches 10,894 eligible houses on 1,839 sheets. Of these, 3,947 have less than 10% rise/run. The totals exclude the separate attached, stepped, tiered, setback and row renderers. A house with a steeper wing keeps its previous finish. Existing finish measurements, roof colour, walls, fittings, eaves and ridge locations take precedence. The walking meshes share the same sheet scale through the extended drip edge, and the ridges use the metal detail. The skyline already uses the plain survey colour and direction for these roofs.

## Check the controls

From the project root with the same local [LINZ native aerial](architecture-native.md) image caches and [Auckland 1 m LiDAR grids](street-surveys.md), run

```sh
node test/architecture-shallow.mjs --catalog /tmp/shallow.json
python3 scripts/auckland/roof-shallow-check.py /tmp/shallow.json GRIDS CACHE1 CACHE2
```

The Node test checks material, tint and texture scale in actual worker meshes. It includes a two-wing low roof, a mixed pitch straddling the cutoff and two protected tile surveys. Add `--all` to audit the eligibility of all sheets and to expand the optional catalog. Omit `--catalog` if no offline comparison is required. The Python check uses only the available local files. No aerial data or catalog ships to the browser.

These examples use 2024 Auckland 7.5 cm urban aerial imagery via LINZ (layer 121752) and Auckland Council LiDAR via LINZ, CC BY 4.0. Plans come from NZ Building Outlines and © OpenStreetMap contributors, ODbL. The TIFF block index is zero-based, 13 blocks per row of the native page.

| Location | Building | Native tile | Block | Maximum fitted rise/run | Observed rib repeat |
|---|---:|---|---:|---:|---:|
| Glenfield | 3878702 | BA31_1000_2546 | 185 | 6% | 206 mm |
| Red Beach | -1106729306 | AZ31_1000_4941 | 35 | 9% | 192 mm |
| Pukekohe | 1196529 | BB32_1000_4125 | 76 | 9% | 185 mm |
| Avondale | 3757751 | BA31_1000_4339 | 54 | 10% | 189 mm |
| Schnapper Rock | -1391265214 | BA31_1000_2141 | 163 | 11% | 185 mm |

## Limitations

The [check](roof-shallow-check.py) looks for narrow-band repeats along or across the local LiDAR fall. For this comparison the usual minimum slope for tile detection and the flat-sheet exception are both disabled. Use 4.8 m Hann windows centred at least 1.45 m inside each outline. Require three hits, including two disjoint windows, and a 10th to 90th percentile spacing spread below 25 mm. The 2024 images can be incomplete, shadowed or predate the outline. The detector cannot reliably separate plain dark roofs or infer a covering from a washed-out highlight.

In the available native blocks, 111 eligible roofs provided at least two usable probes. Ten showed repeated ribs and none showed consistent tile courses under this test. The other 101 were inconclusive. These are local examples from the cached blocks and do not estimate the prevalence of roofing products across Auckland. The viewer uses the generic sheet profile and keeps the measured colours. The optical check makes no adjustments by building ID.

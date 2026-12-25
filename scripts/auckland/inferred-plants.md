# Restoring vegetation after footprint review

The [five rejected footprints](inferred-review.md) had also masked canopy measurements. A new tree bake after removing those walls left four long gaps and an uncovered eastern crown edge at Wilma Road. The aerial survey shows connected planting at these locations. The recorded shapes describe sections of that canopy. Individual trunks, exact species and pruning below the crown cannot be resolved in the overhead survey.

| Sheet | 2024 DSM and DEM tile | Modelled sections | Local height range m | Interior cells covered before and after |
| --- | --- | ---: | ---: | ---: |
| 0_-14 | BA32_10000_0201 | 9 | 3.83–4.25 | 0 → 45 of 72 |
| 0_-48 | AZ32_10000_0101 | 6 | 4.52–4.63 | 0 → 55 of 55 |
| 14_25 | BB32_10000_0304 | 13 | 4.24–5.19 | 0 → 90 of 90 |
| 21_-6 | BA33_10000_0301 | 1 | 15.05 | 71 → 93 of 95 |
| 2_30 | BB32_10000_0401 | 13 | 6.31–6.92 | 0 → 108 of 108 |

## Measurement and limits

1. Polygonize the old ring and take all strictly interior 1 m pixel centres. Find the long axis by principal components of their coordinates. Use the aligned 2024 [street survey grids](street-surveys.py), sampling NZTM2000 at east 1,756,000 + x and north 5,919,600 − z. Subtract the DEM from the DSM. Cross-check the connected band in the [2024–25 Auckland orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) via the archived 0.6 m detail images.
2. Divide the four continuous rows into sections about 3–4 m long. At Great South Road and Sherwood Drive, follow the same elevated band westward to the existing end crowns. Within 4.5 m of the axis, retain heights above both 1.8 m and half the interior median, and below 1.46 times that median. Weight the upper 30% of this sample by 1.7 when averaging the horizontal centre. Use the 77th percentile surface elevation within 2.2 m of the transverse median for the crown top. Store height relative to the local model ground. Use the central 90% of the transverse spread to estimate width. Use a limited light range from the aerial green channel, which also varies with shade.
3. At Sharon Road move low trunks back to the planted side of the existing footpath, restrict the transverse radius to 1.83 m and allow a small roadward lean. The walking clearance solver further shortens that lean. At Wilma Road fit a single broad crown over the eastern gap, 8.6 m from the nearest registered root. Leave the western crowns in place. Give the older stems priority everywhere and reject a supplement if the site is paved or blocked.
4. Check ellipse coverage with a 1 m centre grid. Count the union of the previous registered crowns and the new walking ellipses with their local lean. Of 420 interior centres, 391 fall under these envelopes. Including the margins beyond the old outlines, all 783 additionally covered centres exceed the 1.6 m survey threshold. This measures the plan envelope, without making assumptions about opacity between branches.

The unamended skyline uses the same placement list only on a matching historic mesh. A refreshed pack takes priority. The five-page comparison against an otherwise identical bake preserved every previous canopy record and added 42. Use the existing seasonal bake and walking, packed and fallback checks together.

```sh
node scripts/auckland/canopy-changes.mjs --cells=0_-14,0_-48,14_25,21_-6,2_30 --jobs=1 --out=screens/checked-groves
CANOPY_DIR=screens/checked-groves node test/vegetation-inferred-plans.mjs
node test/inferred-review.mjs
```

Derived from Auckland Council aerial photography and elevation data via LINZ under CC BY 4.0, and © OpenStreetMap contributors under ODbL. See the [project credits](../../public/credits.txt).

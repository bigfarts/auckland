# Auckland shoulder and kerb measurements

This pass follows 1,949 named two-way roads in the [Auckland Council 2024–25 urban orthophotos via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), licensed under CC BY 4.0. Directed ways, class, width and eligibility come from the packed OpenStreetMap roads. The viewer already credits both sources. No photo tiles or online requests are added to the viewer.

The sample includes 758.26 km of urban roads with two lanes and a speed tag up to 60 km/h. It covers ordinary class 5 ways at least 25 m long and class 4 ways at least 400 m long, with nominal widths from 7.38 to 14.30 m. Skip roundabouts, one-way roads, bridges, tunnels and ambiguous clip chains. Use the 15 cm overview at 30 cm stations to look across a 17.1 m strip.

- **White lines** require a persistent narrow ridge over neutral asphalt on both sides. Follow the observed offset, allowing short worn patches. Keep gaps across turns and interruptions. Coloured fills, bicycle symbols and legal lane designations cannot be inferred from a white stripe alone.
- **Amber marks** need repeated, locally bright yellow dashes with coherent spacing and lateral offset. Exclude inferred control approaches, bus cages and existing whole-way restrictions. A clipped trace needs three surviving dashes.
- **Kerbs** require four parallel shoulder stripes with plausible spacing, independently visible kerbs on both sides in multiple 15 m bands and a consistent wider section. Only consider a full, single-sheet class 4 way with both inferred footpaths. Check the widened seal against buildings, separate walks, other roads, the original polygon topology and the eight-metre sheet collar. Taper into the former section at both ends. Preserve the directed path and lane count. Verify the lane and every affected 2 cm ring before applying the width and splices as one change. Stale edits leave the old road intact.

The resulting 215,253-byte paint file covers 859 ways on 546 distinct street names, with 1,384 clip references. It holds 4,554 white sections totalling 169.55 km and 5,445 amber dashes totalling 5.29 km. Both projected and distant rendering use the same validated 5 cm points. Automatic kerb slots are checked across their full length against nearby strokes, leaving room to park outside a stripe where the space is sufficient. Timed and surveyed bays keep their existing logic. An empty road in a single photo does not imply a parking restriction.

A way endpoint can split a street without an intersecting road. Where two same-name arms continue straight, or two opposed one-way arms follow the same stem around a median, check the recorded carriageway polygon before accepting further dashes. Keep the full 20 m exclusion at crossing streets and control points and 35 m around bus stops. The paint must stay at least 10 cm inside the seal, with both ends and centre within 82 cm of a kerb. This recovers 208 observed dashes on 48 ways across 40 street names, about 199 m of additional paint. The white strokes, road areas and lane counts are unchanged. On Selwyn Road the six dashes approaching the median are visible on image BA32_1000_4336 and in [KartaView 3644289 frame 128](https://kartaview.org/details/3644289/128).

Only one width passes all the additional checks. Flat Bush School Road on way 132604887 has a median 13.65 m seal across 17 measured bands. Sixteen are within 0.52 m of the median. Its former 9.78 m width clipped a second shoulder stripe and placed the inferred footpaths inside the observed road. The fit keeps the existing centreline graph, which can be offset by about a metre. The contour remains a symmetric approximation and does not revise adjoining bridge decks, road grades or the traffic system.

## Verification

A separate native 7.5 cm check sampled one stroke midpoint per way, seeded at 44. Of 80 white sites, 79 had a strong narrow ridge within 19 cm. Of 70 amber sites, 69 had the expected colour and contrast within the same tolerance. One weak stripe and one partly obscured dash at a drain failed the check. The checks use the same survey at a different resolution and do not establish independent survey accuracy. Missing paint remains possible near tree cover, traffic, minor intersections, white concrete, weathered paint and outside the eligible ways.

For the additional dashes, native 7.5 cm checks of 69 individual strokes on 20 ways all found the expected amber contrast within 19 cm. Use the same image strips at native resolution, compare the green channel near each midpoint with the road a metre ahead and behind and check for a red minus blue excess. Across 9 samples per new dash, the worker measured 12–77 cm from the nearest kerb. No sampled point overlapped a junction, bus stop or crossing's automatic yellow line.

Use the Python packages in [the local line survey](centre-lines.md) plus Shapely 2. A cold cache needs about 1.2 GB of public TIFF ranges. Reuse the [collector cache](centre-traces.md) to avoid repeated requests. Omit `--fetch` for offline replay, or omit `--check` to regenerate both modules.

```sh
python3 scripts/auckland/shoulder-lines.py screens/collector-review --fetch --check
python3 test/shoulder-lines.py
node test/shoulder-lines.mjs
node test/centre-traces.mjs
node test/centre-gaps.mjs
node test/parking-recesses.mjs
node test/parking-cars.mjs
node test/kerb-contact.mjs
node test/footways.mjs
node test/street-width-walks.mjs
```

## Street controls

Coordinates are local NZTM offsets in metres, matching the browser. KartaView frames provide a street-level comparison. The more recent aerial controls the trace where paint differs.

| Street | Local x, z | KartaView frame | Check |
|---|---|---|---|
| Flat Bush School Road | 14666.32, 13322.09 | 1300208493 | Four side stripes and space outside the outer pair |
| Shelly Bay Road | 22656.40, 3411.37 | 372118441 | Single white shoulders and interruptions by side streets |
| Selwyn Road | 16496.68, 4576.28 | 1318116113 | Yellow restrictions along part of the way with no new white edge stripe |

## A clipped shoulder and its frontage

The 252 m continuation west of the previously surveyed Flat Bush School Road section falls below the 400 m arterial cut-off. Both sheet clips of OSM way `318180314` include its western end. A single painted and paved section now crosses the `11_11` and `12_11` boundary. The independent supplement in `streetscape-shoulder-sections.js` uses the 2024–25 Auckland Council urban orthophotos via LINZ credited above, sheets BB32 1000 0630 and 0631, and the existing OpenStreetMap crossings.

The 15 cm overview shows paired side stripes and a consistent 13.5–13.7 m seal on the open eastern segment. Use 13.60 m throughout, keeping the original lane nodes. Sample the merged way with the normal 30 cm station spacing in `shoulder-lines.py`. Its white line fitter picks up twelve clear runs totalling 504 m. Package them once with both updated clip signatures. The survey omits faded lengths and does not infer cycle symbols or parking rules. In each packed sheet, after the earlier kerb fits, use `shoulder_kerbs.widen` on the clipped way with the new width. Trim the resulting seal to the existing 8 m collar before recording the 2 cm ring differences. Omit redundant removals of coincident vertices outside the new shoulder. Each page verifies all affected roads and rings before applying its edits.

Follow the imaged footpath from crossing 1395413034 around the Brookview Drive corner to crossing 1446202890. A planted strip separates the path from the seal. The path centre sits approximately 2.98 m from the kerb on the main frontage. The mapped detached sidewalk continues east of the second crossing. Follow that path alone beyond the crossing, and suppress the inferred paths through the splitter. The near and distant masks and concrete joints share the same chords.

For the four controls in `test/shoulder-sections.mjs`, start at local (14355.40, 13231.00), follow unit vector (0.96761727, 0.25242190) and measure perpendicular towards the road. Pick the kerb and the centre of the visible concrete strip in clear lengths. The mean absolute offsets from this same imagery fall from about 1.9 m to below 0.2 m for the kerb and from 3.5 m to about 0.15 m for the path. This is a local fit check. Shadows obscure the exact path edge, and the road axis still drifts by about 0.6 m at the eastern intersections.

Run `node test/shoulder-sections.mjs` and `node test/shoulder-lines.mjs` to check replay, both clips, crossing continuity and paint containment. Reload the viewer to refresh the distant road textures for `11_11` and `12_11`.

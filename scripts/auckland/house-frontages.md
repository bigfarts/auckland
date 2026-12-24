# Detached houses with registered elevations

[Walk along Toru Street](https://bigfarts.github.io/auckland/?here=-9091,-526,-.3174,.1825)
or [inspect their registered plans](https://bigfarts.github.io/auckland/survey.html?here=-9130,-533&scale=6&layer=street).

## Sources and precision

Four detached houses in Te Atatū Peninsula have individually fitted wings. The viewer
uses the building identifier, ring, level and roof record to bind a survey. A street
name, a camera or an address cannot activate a different renderer. Plan points
are rounded to 10 cm, the unit shared with collision and the skyline archive.
Each roof has its own local metre frame. U goes to the right along the front,
W runs inward, and heights are relative to the recorded NZVD2016 datum.
Negative U or W extends the roof beyond the chosen wall origin.

The roof of a wing is the lowest of its planes inside the eave rectangle. At
an overlap, the higher wing wins. Joint heights and the wall-to-roof cuts use
the same planes as the walking surface and the distant skyline. Open corners
carry their upper storey above the actual recessed ground ring. A projecting
lower side wing can meet an uninterrupted clerestory.

The coverage comes from [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T),
Regional Software Holdings Limited, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
tiles BA31_3631 and BA31_3632, NZTM2000. Check the footprint against
[Auckland Council urban photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
from 2024–25, [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The original records are retained. At the old shed 3728311, 285 of 378 returns
inside a 15 cm buffer are classified ground. The remaining high strip hugs
the porch. The inner pad is open. The control checks the ground, spread,
original ring and type before retiring that shed. Three earlier stacks have
22, 56 and 46 nearby roof returns with at most 8.6, 5.9 and 7.1 cm of excess
height, respectively. They provide no support for the old 80–100 cm stacks.

| Record | Camera frames | What is visible |
| --- | --- | --- |
| 3728257 | [70–80](https://kartaview.org/details/3592545/79) | Three windows, upper overhang, paired materials and change of roof pitch |
| −156254765136 | [63–66](https://kartaview.org/details/3592545/65), [91–94](https://kartaview.org/details/3592545/93) | Block base, brick, upright boards, partly opened sashes, two corner lights and a clerestory |
| −156254832326 | [51–61](https://kartaview.org/details/3592545/57), [98–100](https://kartaview.org/details/3592545/100) | Nine openings above a garage, stair and recessed porch, plus a half-glazed side door and downpipes |
| 3728274 | [49–51](https://kartaview.org/details/3592545/50) | One high front light, two narrow side lights and a meter box |

KartaView contributor 40982 and Grab, sequence 3592545 on 17 November 2019.
Adapted observations in `house-frontages.json` and `architecture-frontage-data.js`
are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
No images are packaged. Each visible jamb was related to its own oriented
wall, checked against the view from a second position where possible. The
corner and clerestory are partially obscured. The last clerestory bay has an
estimated rear limit. The survey counts the strip as one opening. Hidden
lights in `inferred` and unobserved rear walls are excluded from the count.
The four main entries have estimated details or thresholds. Conditions
could have changed in the intervening years. Glass, paint response, curtains,
rear treatment, weathering and fittings are interpretations.

## Replay

Use a clean copy at `ea60ac50` as `$PRIOR` with the same Auckland-data
files and vendor dependencies. Set `$LAS` to the folder with the two
classified LAZ tiles named by sheet. Python needs NumPy, Shapely 2,
SciPy, laspy and lazrs. Run from the repository root.

```sh
WORK=screens/frontage-replay
python3 scripts/auckland/house-frontages.py "$WORK" "$LAS/BA31_3631.laz" "$LAS/BA31_3632.laz"
node scripts/auckland/register-frontages.mjs "$PRIOR" "$WORK" "$WORK/architecture-frontage-data.js"
cmp "$WORK/architecture-frontage-data.js" src/auckland/architecture-frontage-data.js
node test/architecture-frontages.mjs "$WORK/frontage-checks.json" "$PRIOR"
node test/survey-evidence.mjs --all
```

Plane refinement reserves one of every five approximately 70 cm squares
of first building returns. On 1,933 reserved interior returns (504, 326, 619
and 484), median absolute elevation error of the walking mesh fell from
16.8 to 2.9 cm, mean from 39.5 to 13.8 cm and 90th percentile from 122.3
to 9.4 cm. The packed skyline median is 2.9 cm and 90th percentile 9.6 cm.
This is a consistency check on the same flight used to interpret the shape.
Some returns several metres below the roof are likely vertical faces or
changes of level. The first and third houses still have 95th percentile
residuals of 1.37 m and 1.69 m. These statistics describe roof heights,
without establishing wall, address or window accuracy across the city.

The independent geometry test intersects 10,059 rays with the two
representations and verifies that the renderer actually emits glass at
each of the 21 recorded openings at three detail levels. It also checks
that the four thresholds retain their registered entrances and that a
stale plan cannot replace a neighbour.

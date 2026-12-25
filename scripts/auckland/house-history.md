# Using dated roof outlines to guide street details

A house in a new subdivision can sit beside an original farm dwelling.
A suburb-wide estimate gives the two much the same age. An outline
matching a much earlier flight is a reason to reconsider that estimate.
This process recorded joinery and entrance treatments for 6,897 eligible
dwellings across 510 walking sheets. The registered wall plan, surveyed
dimensions, roof colour, coverings, chimney evidence and entrance
coordinates remain in use.

## Evidence

The [survey credits](../../public/credits.txt) link to the metadata for
each Auckland Council, SKYVUW and LINZ collection (CC BY 4.0). The source
list specifies 512-pixel blocks in the NZTM2000 images. The list favours
populated areas. An initial inventory counted houses in 8 m cells. A block
normally needs 16 likely houses, or three initially estimated villas or
bungalows. The cutoffs drop to seven for SN146 and nine for SN583. A
sheet must have twice the normal block threshold. Dates denote flight
ranges, which can span several years.

The extraction starts from 402,172 positive survey IDs. It excludes
multi-wing fits, courtyards, explicit finishes, uncertain dwelling
classes and plans outside 62–294 m². Each long edge contributes
cross-sections to one of four opposing directions. At each cross-section
compare inner and outer brightness 0.86 m and 2.03 m from the edge.
A sharp change of consistent polarity carries more weight. Search
a few pixels around the plan with a penalty for displacement. Reject
incomplete samples. Uniform open ground requires both low variation
around the entire plan and readable detail in a larger surrounding area.

The five groups below are tested in order. The first four require
support from 1975, 2000 and the present image in the walking archive.

| Group | Additional evidence | Candidates | Detail changes |
| --- | --- | ---: | ---: |
| 1 | 1939–49 match and supporting 1950–60 image | 4,739 | 1,916 |
| 2 | Strong 1950–60 match | 7,916 | 2,984 |
| 3 | Open ground in 1950–60 and strong 1975 match | 1,754 | 759 |
| 4 | Strong 1975 and 2000 matches despite a recent style estimate | 10,233 | 402 |
| 5 | Open ground in 2000, weak 1975 match and no earlier positive | 2,455 | 836 |

The counts in the third column precede style filtering. For group 4
the recent style test is part of that filter. The packing step checks
the existing architectural treatment, wall height, plan proportions
and roof pitch before making a change. Only the footprint ID, a plan
and base elevation checksum, and a three-bit group reach the browser.
A changed plan ignores the old observation. Two exact registered
translations in group 3 retain their original observations. The walking
finishes already used that source frame. Survey lookups also recognise
it after the [position checks](offset-survey.md). The original group 3
count includes outline 3657548, since removed to clear a street on
sheet `-8_-6`. The original group 1 count includes 3965685, now modelled from
the [measured Engineer’s Cottage](ridge-sections.md). Both older observations
remain inactive, leaving 6,895 active matches.

## Controls and limitations

Repeat the positive searches with each plan moved 14.1 m in a
deterministic direction. Keep the original open-ground tests fixed.
The displaced run finds 312 candidates, including 97 in group 5,
compared with 27,097 in the aligned run. An offset can land on an
almost identical neighbour, especially in repeated developments.

SN5308 (1978–79) was kept out of the selection. The table compares the
share of candidates with a boundary score at least 0.45 where both
the original and displaced plans are readable in this flight.

| Group | Comparable plans | Aligned | Displaced |
| --- | ---: | ---: | ---: |
| 1 | 4,727 | 95.2% | 25.6% |
| 2 | 7,864 | 92.6% | 22.0% |
| 3 | 1,743 | 94.8% | 20.7% |
| 4 | 9,686 | 96.8% | 21.0% |
| 5 | 2,029 | 0.1% | 0.2% |

The scores measure outline agreement only. A 1978 flight can confirm a
roof existed around 1975 but cannot distinguish a 1940 building from a
1950 one. Extensions, replacements on old foundations, tree cover and
registration errors can mislead the comparison. Current windows,
cladding, colours, construction dates and renovations remain uncertain.

## Reproducing the supplement

No viewer build or network lookup is needed. Reproducing the data
separately requires the walking archive, Node, a C++17 compiler and
Python with NumPy, OpenCV and Requests. Use the walking data as at
`b74ac1c6` for the recorded totals and the extraction scripts here.
The historical block cache takes about 2.1 GB. The download resumes
from completed sheets. The contemporary comparison uses the existing
0.6 m walking imagery.

```sh
CACHE=screens/history
mkdir -p "$CACHE"
node scripts/auckland/house-history-rows.mjs > "$CACHE"/active.jsonl
python3 -B scripts/auckland/roof_history_source.py "$CACHE"/blocks --jobs 2
python3 -B scripts/auckland/house-history.py "$CACHE"/active.jsonl \
  "$CACHE"/blocks "$CACHE"/observed.json --audit --scores "$CACHE"/audit
node scripts/auckland/house-history-pack.mjs "$CACHE"/observed.json "$CACHE"/history.js
cmp "$CACHE"/history.js src/auckland/architecture-history-data.js
python3 -B test/house-history.py
node test/architecture-history.mjs --all
```

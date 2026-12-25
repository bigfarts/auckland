# Ostend Domain entry sculptures

Two OpenStreetMap artwork points flank the [club parking area](domain-apron.md).
The [Ostend Domain gallery](https://www.yheke.co.nz/waiheke-reserves-clubs/ostend-domain-and-clubhouse/)
by Jordan Eichler identifies the rugby league ram and netball dolphins.
It shows the [standing ram](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Ram-900x1200.webp)
above a sloping boulder and the [pod](https://www.yheke.co.nz/wp-content/uploads/2025/01/Ostend-Domain-Tennis-1200x900.webp)
on the gravel island in front of the courts. The positions also
correspond to two clusters of elevated returns on the 2024 laser survey.

Use the artwork points on sheet 21_-6 at (831.6, 1162.3) and
(856.6, 1170.6) metres. The model centres are respectively (+0.41,
−0.14) and (+0.02, +0.12) metres east and south of these. Check
the original points, surrounding plans, paved area, routes and
pitches before emitting any geometry. The raised plinths have
separate collision footprints. The low stone rim follows the
traced gravel island. The southern footway remains clear.

The profiles are original approximations in metres using the observed
heights and silhouette cues. The ram faces across its shoulder, with
the higher front hooves on the upturned end of the rock. The pod has
a central calf, two arched profiles and a ring. Sparse returns cannot
resolve the horns, fins, relief, unseen sides, surface finish or
placement of individual stones. The plaque is blank. No photographic
textures or third-party meshes are included.

The outcrop material follows the facets of the rock and island border.
Use the aggregate surface for the gravel interior and calibrated
plaster on the large light-coloured parts. The ram photograph shows
short planting at the rock. Four low samples lie at its edge at
0.223, 0.141, 0.222 and 0.337 m above local ground. Three have
class 18, a noise label. These constrain the approximate scale
and position of low clumps when combined with the photograph.
Individual plants, species and spread are uncertain.

## Geometry check

Compute local ground from the median class 2 elevation within 2.475 m
of each original point. Compare all returns in classes 0–6 within
2.1 m and more than 30 cm above ground with the nearest triangle of
the actual street model, measured relative to its terrain surface.
All 64 observations are retained, including points labelled as
vegetation. The nearest-surface errors in metres below measure
agreement with the registration survey. The same observations
constrained the profiles, so these errors cannot establish independent
accuracy or rule out extra geometry.

| Site | Returns | Observed peak | Near peak | Near median | Mid median | Far median | Largest error over all tiers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ram | 18 | 2.406 | 2.391 | 0.052 | 0.061 | 0.068 | 0.246 |
| Dolphins | 46 | 3.172 | 3.199 | 0.054 | 0.057 | 0.069 | 0.287 |

Use the same [laser tile and dependencies](tennis-wire.md).
The stand-alone Node check covers terrain contact, normals,
triangle counts, original registrations and approach clearance.

```sh
node test/domain-art.mjs
python scripts/auckland/domain-art.py "$CLOUDS/BA33_2905.laz"
```

Auckland 2024 [Part 2 LiDAR](https://doi.org/10.5069/G9M906V9),
Ministry for the Environment, Regional Software Holdings Ltd and
LINZ, captured by Woolpert and distributed via OpenTopography.
Copyright in the underlying point dataset from which this work has
been derived is owned by Regional Software Holdings Ltd.
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Geography © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

# Manurewa Central School

Fourteen dated building outlines put freestanding classrooms, houses and a
shed across the present courts and paths. Four replacement footprints were
absent. Two more were solid out to the edge of the veranda. The
[2019 Ministry of Education procurement](https://www.gets.govt.nz/MEDUR/ExternalTenderDetails.htm?id=21443245),
[school construction drawings](https://sites.google.com/mancent.school.nz/mcsnewbuild/build-plans),
[school grounds map](https://www.mancent.school.nz/src/images/duty_areas.png)
and [school account](https://www.mancent.school.nz/src/innovative_learning_environment.html)
identify the redevelopment and the group of six teaching blocks. The
architectural perspective is evidence for long classroom windows, light
end walls, posts and linked verandas. The ground layout comes from
the later survey. The artwork and photos are not part of the project.

## Source and registration

* Auckland Council's [7.5 cm aerial survey](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_1327.json),
  tile BB32_1000_1327, shows all six roofs, their continuous links, the
  solar banks above Rimu, the lawn and both school courts. Parallax is
  visible at roof edges. Use measured returns for the projection.
* Auckland 2024 laser survey by Woolpert, same tile, via LINZ and
  OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9), © RSHL and Auckland Council.
  Aerial © Auckland Council. Outlines © Toitū Te Whenua LINZ. All
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* Mapped classroom identities and routes © OpenStreetMap contributors.
  The six derived plans in `architecture-rewa-plan.js` are available under
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The three northern buildings run west to east as ways
  [1062533319](https://www.openstreetmap.org/way/1062533319),
  [1062533320](https://www.openstreetmap.org/way/1062533320) and
  [1062533321](https://www.openstreetmap.org/way/1062533321).
  The three turning around the playground and turf are
  [1062533318](https://www.openstreetmap.org/way/1062533318),
  [1062533317](https://www.openstreetmap.org/way/1062533317) and
  [1062533322](https://www.openstreetmap.org/way/1062533322).

Each teaching roof has a separate position, bearing and elevation. Local
axes are metres east of E 1756000 and south of N 5919600 in NZTM2000.
The common 25 m module is fitted from the outer limits of the two principal
planes and the front return step. The upper sheet rises about 32 cm per
metre. It steps down 1.6–1.7 m at the clerestory. The lower plane falls
about 10 cm per metre and the thinner veranda independently falls 12 cm.
The two solar banks change the upper return residual at Rimu. Their
geometry, colours and panel divisions are approximations.

Vertical strips of non-ground returns 0.35–2.46 m above the floor were
combined in these frames. They locate the rear wall near −8.13 m and the
sides near −11.72 m and +11.74 m. The service end steps forward and the
main front wall sits at about 5.6 m, leaving over two metres under cover.
The open links are visible in the aerial and as bands of low returns,
including unclassified returns over the long north–south link. Keep them
out of the walls in every view. Sill heights, glazing divisions,
classroom interiors, post spacing and finishes are inferred. Individual
doors and hardware have no surveyed positions.

## Reproduction

Use Node and Python with NumPy, SciPy, Shapely 2, Rasterio and Laspy
with LAZ support. The Python check also accepts the class 6 cache from
the [slab survey](nathan-residences.md).

```sh
python3 scripts/auckland/manurewa-central.py BB32_1327.laz /tmp/rewa-rays.json
node test/manurewa-central.mjs /tmp/rewa-rays.json
node test/architecture-clearance.mjs
```

The old plan check trims 39 cm from the inside of each archived outline
and leaves 35 cm around new roofs. Only two class 6 single returns over
39 m NZVD2016 remain on 1,034 m² of exposed old plots. The three
neighbouring retained structures have over 17 such returns per m².
The six walls cover 1,985 m² and their nearest retained neighbour is
3.48 m away. Source plans, the site, road and path checksums and the
packed skyline spans are guarded. The old two OSM identities persist.
Only the fourteen superseded positive IDs are retired.

Within each upper, lower and veranda sample, two-metre spatial folds
recheck the plane on withheld cells. The final mesh comparison takes
the highest single class 6 hit in each occupied half-metre cell after a
63 cm perimeter trim, including hardware. At the four viewing distances,
9,344 samples gave median absolute elevation errors of 1.5 cm, means
of 3.0 cm and 95th percentiles of 5.0–5.2 cm. At most 92 errors exceeded
30 cm near discontinuities. The comparison reuses the survey that
constrained the fits. It does not measure absolute field accuracy.
Of 1,818 sampled approach, veranda and play-area positions, all pass
clearance checks and 598 were within old walls.

## Covered playground and planting

Three adjacent fabric roofs rise and dip over the western court. Their
curved surfaces use separate quadratic fits to the 2024 LiDAR, with
bowed edges tracing the ends of the returns. The surface fit check takes
all 1,856 high single class 6 returns in the shade area. Between 9 and
15 fall beyond the fitted edges at different viewing distances. Counting
these misses in the distribution, the median absolute residual is
2.8–3.4 cm and the 95th percentile is 9.1–10.1 cm. The eight support
locations and colour shades are estimates. Only the posts occupy ground.
Clearance checks sample 968 positions under the fabric and links.

The west court and the green eastern play surface follow the aerial.
The older pale lines and the two painted game areas are approximated.
Walking-level planting uses these same hard surface contours for the
incidental bank sampler. In the current scene this excludes three
generated shrubs and a sedge. It leaves the lawn tree, canopy along
the rear path and planting in soil clear of the paths.

To repeat the observations use the LAZ from the same tile. A class 6
cache can repeat the fabric check but lacks the vegetation classification.

```sh
python3 scripts/auckland/manurewa-shades.py BB32_1327.laz /tmp/shade-rays.json
node test/manurewa-central.mjs /tmp/rewa-rays.json /tmp/shade-rays.json
```

Among 18 short apparent crown peaks on built surfaces, 16 have no
elevated vegetation returns within 1.25 m. One has 85 roof hits and 13
vegetation-class points confined to a 15 cm layer on the veranda. At
the link, 98 elevated returns include 60 vegetation-class points but
have a median deviation of 1 cm from the same tilted sheet. The visible
aerial cover closes this small gap in classification. Retained vegetation
has at least 124 vegetation-class returns within the same radius and
no roof evidence. The filter requires the exact archived peak position
and height and leaves identified and reference trees alone.

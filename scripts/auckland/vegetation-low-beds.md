# Compact low planting beside homes

A garden patch can be too small to occupy the four connected green
metre cells used by the shrub survey. The separate classified crown
survey starts with returns over 1.63 m. The fit in
`vegetation-low-beds.py` measures the lower patches directly, including
some growing beside a taller garden screen.

## Coverage and evidence

The inputs are the LINZ Auckland 2024 Part 1 and Part 2 classified
point clouds, the corresponding 1 m ground and surface grids, and the
archived 60 cm samples of the Auckland 2024–25 urban orthophotos.
See `public/credits.txt` for contributors and CC BY 4.0 terms.
The 107 cached point tiles listed in the script were selected for
at least 20,000 square metres each in the working band around homes
near streets. They cover parts of Auckland from Whangaparāoa to the
southern subdivisions. Other areas retain their existing surveys.

The fit reserves about a fifth of the class 3 and 4 points by a
deterministic split on their centimetre coordinates and local heights.
It then joins the other returns into raised clusters, subdividing
longer beds along their measured axis. Each patch requires at least
seven fitting points including five class 4 points, a broad top, a
range of heights and support toward the centre. These tests reject
many flat lids and thin rails on lawns. Require corresponding raised
surface samples, three or more green image pixels and green at the
fitted centre. At least two reserved points must corroborate the
ellipse, including a class 4 point above 68.8% of its fitted height.

The 1,993 measured patches on 142 archive sheets used 45,621 points
for the accepted fits and 10,865 reserved supporting points. Median
absolute difference between fitted height and highest supporting
reserved return was 7.6 cm. These checks use different returns from
the same campaign. They measure internal agreement. They cannot verify
individual roots, species, maintenance or current conditions. Mixed
foliage over a fence can still be ambiguous.

## Placement

The worker loads the seven-byte records on demand. Each holds the
centre, orientation and two horizontal radii of an ellipse, height,
an upper density bit and a coarse brightness level. Existing plant
meshes approximate the measured profiles. The centre stays fixed and
the axes follow the measured orientation. In confined spaces the
worker can try an inner ellipse with 78.2% of each radius. Existing
planting, fence, fixture, parking, wall and path tests apply to both
attempts. Low beds are drawn only at the two nearer levels. No entry
is added to the canopy archive or walking obstacles.

The full comparison on the fitted data placed 580 stations across
485 blocks of 60 m and 367 named streets. 85 stations used the inner ellipse.
It retained every one of the 52,286 existing crowns and all walking
obstacles in those blocks and checked 3,274 resolved stems. The test
measures the maximum horizontal extent of the five shared meshes, including
close leaves, before checking path clearance. In eight representative
gardens the same 24 stations were present at both walking quality settings
and in the medium mesh, with none in the distant canopy.

## Replay

Run at the repository root with Python, NumPy, SciPy, OpenCV, laspy,
lazrs and Rasterio. SURVEY contains the `dem` and `dsm` directories
from `street-surveys.py`. The base filenames of the LAZ point tiles
must match the manifest. Omit `--check` to regenerate the table.
Use the original Auckland-data sheets and detail archives. The default
Node test checks the entire table and selected near blocks. The full
comparison also rebuilds active blocks with just this survey disabled.

```sh
python3 scripts/auckland/vegetation-low-beds.py "$SURVEY" "$POINTS"/*.laz --check
node test/vegetation-compact-beds.mjs
node test/vegetation-compact-beds.mjs --all --compare
node test/vegetation-clumps.mjs
```

# Registering photographed gardens

[Frames 130](https://kartaview.org/details/3644289/130) and
[131](https://kartaview.org/details/3644289/131) from KartaView contributor
40982 and Grab on 23 May 2021 show rounded shrubs descending the bank on
the left of the entrance to building 4075727. Taller foliage and arching
leaves form a separate strip beside the adjoining property. Viewed
obliquely, the nearer plants appear beneath the veranda posts. Matching
their position from both frames puts them well clear of the staircase.

The [2024 Auckland point cloud](https://doi.org/10.5069/G9HH6H8T),
tile BA32_4336, supports the two runs. In the [veranda survey](veranda-surveys.md)
frame, U runs along the front and negative W points towards the street.
Height above ground uses a linear interpolation between surrounding class 2
points. The side strip (U −1.30 to −0.20, W −3.75 to −1.00 m) has 22 class 4
returns more than 28 cm above ground. The lower run (U 3.00 to 4.35,
W −4.85 to −2.35 m) has 14 unclassified points between 22 cm and 1.15 m
above ground. The latter need the photos to distinguish plants from steps
or fixtures. The two surveys are years apart. In particular the upper
end of this low row appears less dense in 2024.

The stations in `src/auckland/vegetation-photo-beds.js` approximate the
outline of each group. The number of clumps, their species and individual
root positions are estimates. Check the footprint stamp before replacing
inferred beds. The worker tests each clump against existing tree and paving
clearances and follows the height of the ground beneath it.
Run `node test/vegetation-photo-beds.mjs` to check the footprint guard,
both walking tiers, root elevations, mesh clearance and tile ownership.

The [registered Selwyn Road screens](yard-survey.md#selwyn-road) use the same
station format. At 4075709 a total of eleven mounds approximate the outer
border, with two taller groups on the inside. At 4075712 the plants are
taller than the masonry. At 4075750 the arching leaves inside the wall are
based on the visible shape of the foliage, with a separate taller tree
from the canopy survey. The garden checks for these sites run with
`node test/yard-howick.mjs` and `node test/yard-gates.mjs`.

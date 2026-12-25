# Workshop roofs and registered hardware

The workshop renderer used to repeat one estimated cap or box for every
13.64 m of building length. This was independent of the roof evidence.
The placement function remains available to reproduce the exclusions in
the [PV survey](architecture-solar.mjs). Drawing the hardware now depends
on the existing registered plant. This change applies to workshops.
Other buildings can still have inferred equipment.

## What the measurements support

At the time of the check the industrial dispatch on 4,223 sheets led to
19,511 proposed round caps and 9,492 boxes across 9,034 workshop plans.
These are possible placements across all detail blocks, never a count
of simultaneous draws. Of these, 135 centres were inside mapped roof
panels. The footprint test used each panel's angle and drawn half sizes.

For each centre, compare the Auckland 2024 surface height above terrain
with the local surface 2 m away in both directions along each grid axis
and diagonal. Subtract the largest of the four opposing pair means.
Use the highest residual in the central 3 × 3 cells of the 1 m grid to
allow for registration differences. Reject incomplete 9 × 9 windows.
Repeat 2.5 m farther along the same roof axis as a comparison point.

| Location | Valid samples | Local relief ≥40 cm |
| --- | ---: | ---: |
| Generated workshop centre with valid comparison | 25,926 | 2,754 |
| Paired comparison point | 25,926 | 2,877 |
| Registered round cowl | 93 | 79 |
| Registered closed lid | 116 | 111 |

The generated centres and comparison points both had median local
relief of 3.2 cm. The contrast check used a 1.95 m radius in available
15 cm overviews after the local flight displacement where supported.
Among 2,139 complete pairs, only 115 generated centres and 126 comparison
points showed both a 40 cm residual and dark and bright excursions of
at least 20 grey levels from the median at the first and 99th percentiles.

These checks provide little reason to put hardware on a regular lattice.
The positive samples were selected using the same survey and are biased
toward large returns. Small objects can go undetected. Different dates,
shadows, roof edges and relief displacement also affect the comparison.
The results cannot establish absence at each location.

For a direct 7.5 cm check on Onehunga plan 3972411, use Auckland flight
BA32_1000_4811 near NZTM2000 E1761108.5 N5911685.4. The former vent on
the rusted roof has just 2.5 cm local relief and no visible cap at the
ridge. Retain the separate panel records. No source image is distributed
with this change.

## Sources and checks

* [Auckland urban aerials, 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  © Auckland Council, produced by Aerial Surveys, via LINZ, CC BY 4.0.
* [Auckland 2024 surface and terrain models](../../public/credits.txt)
  © Regional Software Holdings Limited, produced by Woolpert, via LINZ,
  CC BY 4.0. Building outlines © LINZ and © OpenStreetMap contributors.
* The [cover observations](roof-covers.mjs) and [registered roof levels](roof-levels.mjs)
  determine which round covers and sealed boxes receive distinct geometry.
  Rolled joints, flashings, fixings, patina and the shape between surveyed
  edges are visual estimates. No new location or finish class is asserted.

Run `node test/architecture-hardware.mjs`, `node test/architecture-levels.mjs`,
`node test/architecture-roofs.mjs` and `node test/architecture-solar.mjs --all`
from the repository root.

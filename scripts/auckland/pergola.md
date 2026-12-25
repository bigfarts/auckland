# Cornwall Park Pergola and Belvedere

OpenStreetMap way [1451934148](https://www.openstreetmap.org/way/1451934148)
outlines the growth, including the shoulders on both sides. The previous
low glazed shelter hid the path. The [public walk](https://www.openstreetmap.org/way/12263863)
already allowed passage. The new steel hoops, wire net and leaf sprays
follow the arch over it. The planting beds and pair of bollards now have
local collision shapes. Both outer walkways and the centre aisle remain
open. The crown casts cutout shadows using the viewer's existing
leaf atlas. Each level uses the same arch datum, paving edges and tread
heights.

## Measurement

The local X axis points east down the walk, with azimuth −0.123 radians
in the viewer's east/south convention. The origin in NZTM2000 is
1759514.6729 E, 5915184.199 N. This moves the paving axis about 0.29 m
north of the original canopy midpoint. Published heights use NZVD2016.

* [2024 Auckland lidar, Woolpert and Regional Software Holdings Ltd](https://doi.org/10.5069/G9HH6H8T),
  sheet BA32_4308, CC BY 4.0. Run
  `python3 scripts/auckland/measure_pergola.py BA32_4308.laz` on the
  point cloud with laspy, lazrs and NumPy. The centre-line grade drops
  20.3 mm per metre before levelling out at the lower end of the tunnel.
  Across 1,722 returns within 36 cm of the fitted floor, the median and
  95th percentile absolute residuals are 20 and 66 mm. The middle 98%
  of high returns within the canopy sample occupy −8.81 to +10.55 m
  along the walk and −4.58 to +4.70 m across it. The lower envelope near
  the centre of the eastern half is 2.49 m above the paving, falling
  to about 2.1 m near the edges. The top 0.1% reach about 92.39 m.
* [Auckland Council 2024–25 7.5 cm aerial, via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
  sheet BA32_1000_4308, CC BY 4.0. Check the 4.9 m approach width
  across the grass boundaries west of the canopy. The two bollards
  cast shadows at the east end. The shared path junctions stay in
  place. Only the intervening off-centre vertex moves. The five
  transverse nosings at the opening into the Belvedere are roughly
  1.03 m apart. Median laser heights on the upper landing and next five
  levels are 88.404, 88.319, 88.197, 88.069, 87.938 and 87.831 m.
  The stone wall lines keep their original OSM paths. Across the
  outer arc their crests are about 1.22–1.30 m above the adjusted
  base terrain, or about 1.1 m above the finished path. A single
  approximate height continues along each return.
* [Bojan Jankuloski's four photographs on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Pergola,_Cornwall_Park)
  from 17 November 2025, CC BY 4.0, locate the exposed ribs, longitudinal
  rails, wire mesh, low bed edges, dark stone walls and two bollards.
  No image files were imported. Hoop spacing, vine generations, foliage
  density, cap details, colours and exact edging widths are estimates.
  The images and point cloud measure an occupied canopy at two dates.
  They do not establish species or year-round leaf cover.

## Checks

Run `node test/pergola.mjs` and `node test/bandstands.mjs`. The first
compares fresh and packed skyline vertices on sheet 2_3. The historical
page contains the registered rotunda but no pavilion at this location.
Only the verified original page receives the missing distant canopy.
The tests also walk the actual revised centre line, both sides of the
gate and the flanking public paths with adjacent street furniture
loaded. They verify the five levels, mesh clearance, signature failures
and two terrain tessellations. The tree and lamp bakes are unchanged.

# St Matthew-in-the-City

The Hobson Street church uses LINZ outline 3972630. The archived model had a flat base at 45.3 m NZVD2016 and three secondary contours topping out at 71.7 m. Its archive geometry and height stamp is 165397078. The downtown skyline owns this building outside the walk radius. The packed local panorama has no second owner at this location. The street and the skyline now call the same church section builder, also used for St Patrick’s, St Mary’s and Holy Trinity.

## Survey

Use Auckland Council and LINZ [Auckland 2024 Part 1, BA32 3603](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3603.laz). The absolute elevations are metres NZVD2016. Subtract 1,756,000 from NZTM easting and subtract northing from 5,919,600 to get the regional X and Z. The model origin at (1039.10, −681.57) is on the Federal Street chancel axis. Rotate local (U,V) by 0.362 − π radians. U points to Hobson Street and V to Wellesley Street. The laser ridge drifts about 0.63 m across the archived block axis. This adjustment centres both gables on the stone and preserves the registered parcel.

| Control | Measurement |
| --- | --- |
| Nave and chancel | The main roof at U 18–44 has two slopes close to ±1.16 m/m meeting at 59.55 m. The smaller eastern ridge is 58.53 m. |
| Flanks | The nave walls are near V ±5.48. The lower aisle roofs drop about 0.58 m/m toward parapets near V ±12.5. At U 39.07 the transverse ridge reaches 54.7 m. The southern transept at U 13.31 reaches 56.22 m. |
| Tower | The shaft centre is near (13.26, 11.68). The flat roof inside the parapet is at 71.52 m. The four caps cluster near U 10.0 and 16.5, V 8.4 and 14.9. The highest non-noise point in each group lies between 77.80 and 77.91 m. The common tip height is 77.94 m. |
| Hobson entry | High gable face around U 45.36, lower projecting wall around U 46.88. The two arch positions use the photographed symmetry and the elevation of the adjacent paving. |
| Wellesley stair | Treads turn at a landing close to (20.7, 13.5) at 37.03 m. The top platform is near 38.15 m. Tread division and cheek thickness are inferred. The last flight meets the rendered terrain, which is slightly higher than the laser here. |

To check vertical fit, group 2024 class 6 returns above 41 m by floor(2U) and floor(2V) within −0.5 < U < 47.4, −15.5 < V < 16.3. Use the highest return in each half-metre bin with at least two points. Intersect a vertical ray there with the emitted shell triangles, retaining the highest hit. Count misses as failures. Of 4,462 bins, 1,819 in the previous skyline and 3,953 in the new skyline agreed within 1 m. Median absolute residual fell from 1.23 to 0.07 m. For the nave and aisles alone (18 < U < 35, |V| < 12), 1,525 of 1,601 new skyline samples agree within 25 cm. These are **fit checks on the same survey**. A vertical ray cannot resolve wall openings. The outer piers, clerestory edges, and returns below the eaves remain less certain. A flat strip of 2024 returns near 42 m outside the north aisle does not appear in the 2026 views and is omitted.

## Exterior checks

[Heritage New Zealand, list 99](https://www.heritage.org.nz/list-details/99/St-Matthew-s-in-the-City-Church-Anglican) describes the Gothic church, stepped buttresses, traceried openings and Oamaru stone. [Manatū Taonga](https://nzhistory.govt.nz/memorial/st-matthew-city-memorial) identifies its bluestone base. The [parish profile](https://aucklandanglican.org.nz/wp-content/uploads/2023/08/Parish-Profile-2023.08.16-St-Matthew-in-the-City.pdf#page=27) describes provision for a spire. The survey and the distant photographs show the quartet of corner caps surrounding an open roof.

- Radosław Botev, 28 July 2026, [Wellesley corner](https://commons.wikimedia.org/wiki/File:St_Matthew%27s,_Auckland_(1).jpg) and [Hobson elevation](https://commons.wikimedia.org/wiki/File:St_Matthew%27s,_Auckland_(6).jpg), [CC BY 3.0 Poland](https://creativecommons.org/licenses/by/3.0/pl/). These views give the pair of entry portals, central lights, four upper lancets, alternating stone buttresses and tower door.
- Paora, 2026, [Wellesley elevation](https://commons.wikimedia.org/wiki/File:St_Matthews,_Auckland_PA01.jpg), [Federal corner](https://commons.wikimedia.org/wiki/File:St_Matthews,_Auckland_PA02.jpg) and [long view](https://commons.wikimedia.org/wiki/File:St_Matthews,_Auckland_PA17.jpg), CC0. The four aisle bays, rounded north-east wing and three pairs of bell openings are visible from different directions.

The photographs are visual references only. The glazing, small carvings, stone joints, doors, louvers, and shadowed rear elevations are approximations. No window artwork, inscriptions, interior or photo textures are included. Public walk surfaces reach the exterior landings. The existing shell remains closed.

Run `node test/st-matthew.mjs` to check the signed outline, street and skyline profiles, ownership, geometry budgets, actual streamed floor and collision at both approaches.

## Surface detail

The [Auckland 2024 7.5 cm orthophoto, BA32 3603](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3603.tiff) shows the paved Hobson apron and narrow Wellesley walk across the lawn. The curve under the tree is interpolated between visible sections. The principal doors and the stair flank have swept mouldings. The glazing uses the neutral cathedral glass setting through the pointed heads, because exterior references in daylight show mostly dark panes. It does not emit room light after dusk.

Coursed walls opt into the ashlar shader with metre UVs around 768 on the first axis. The second axis keeps beds level on adjacent gables and buttresses. Faint lime joints and dressed edges use a filtered width in metres and existing rock samples. The assumed 227 mm course is a visual estimate from the external photographs. Existing stone, bronze and paving keep ordinary UVs. No new textures or draw materials are required.

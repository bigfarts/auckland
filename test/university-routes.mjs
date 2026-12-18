// Public, two-way routes in city NZTM metre offsets. X,Z pairs with
// starting NZVD on the first position of each path (including lower
// passages or raised visits which shouldn't be inferred from bare earth).
import {axis,between} from '../src/auckland/university-paths.js'

const quad=axis(1707.9,-507.85,.69778362)
const east=axis(1659.2,-313.7,.6999)
const north=between([1884.25,-526.4],[1850,-560.9])
const ogh=axis(1852.735,-725.825,.94133)
const stairs=[[1755.75,-426.3],[1758.65,-378.9],[1751.2,-369.85],[1745.45,-374.4]]
const low=[quad(88.246,-32.215,38.03),quad(88.246,31.265)]
const eastSteps=stairs.slice(1)

export const campusRoutes={
  governmentHouse:[ogh(10.21,-30.33,36.061),ogh(0,-10.436),ogh(0,-.823)],
  alfred:[quad(13.1,-18.88,45.60),[1736.97,-520.81],[1740.824,-524.877]],
  upperQuad:[quad(26.45,27.76,45.60),quad(47.66,27.76),quad(56.8,30.88),
    quad(57.419,33.74),quad(76.81,33.74),quad(91.6,33.74)],
  lowerQuad:[quad(35.33,12.272,42.7),quad(35.33,31.265),quad(88.62,31.265),...stairs],
  kateEdger:[...low,...stairs],
  // Continue around the Chevron sculpture, clear of its foot in the court.
  courtyard:[[1786,-508.9,41],[1783.05,-497.8],quad(70,-38.86),quad(74.14,-39.1),
    quad(77.62,-34.14),low[0]],
  northernUnderpass:[north(-7.42,0,33.52),north(49.167,0),[1849.85,-561.38],
    [1841.14,-561.38],[1840.93,-561.98],[1837.915,-562.378]],
  northEntrance:[north(-7.36,0,33.53),north(-4.675,0),north(-4.675,-2.92),north(3.72,-2.92)],
  northShelter:[north(16.53,0,33.54),north(29.214,0),north(29.214,-4.689),north(24.257,-4.689)],
  engineering:[east(34.112,-204.709,37.049),east(34.112,-116.5),...eastSteps],
  engineeringEntry:[east(26.97,-119.211,42.91),east(31.553,-119.211),east(31.553,-129.636),east(36.211,-129.636)],
  eastFootpath:[east(26.912,-154.386,41.71),east(26.903,-85.614)],
  grafton:[[1826.303,-397.39,35.49],[1841.3,-398.75]],
  conference:[[1780.6,-293.1,35.602],[1770.25,-301.95]],
  lowerGrafton:[[1796.1,-281.1,34.818],[1802.1,-276.35]],
  southSteps:[[1704.4,-320.05,45.34],[1722.95,-306]],
  symondsSteps:[[1833.75,-457.25,37.37],[1818.1,-459.1]],
  wynyard:[[1859.7,-446.5,35.4],[1873.5,-447.6]]
}

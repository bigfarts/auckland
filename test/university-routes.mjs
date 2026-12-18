// Public, two-way routes in city NZTM metre offsets. X,Z pairs with
// starting NZVD on the first position of each path (including lower
// passages or raised visits which shouldn't be inferred from bare earth).
import {axis,between} from '../src/auckland/university-paths.js'
import {worldPoint} from '../src/auckland/university-glenn-plan.js'

const quad=axis(1707.9,-507.85,.69778362)
const east=axis(1659.2,-313.7,.6999)
const north=between([1884.25,-526.4],[1850,-560.9])
const ogh=axis(1852.735,-725.825,.94133)
const lib=axis(1714.9,-574,.6934193)
const glenn=(h,...pts)=>pts.map(([u,v],i)=>i?worldPoint(u,v):[...worldPoint(u,v),h])
const stairs=[[1755.75,-426.3],[1758.65,-378.9],[1751.2,-369.85],[1745.45,-374.4]]
const low=[quad(88.246,-32.215,38.03),quad(88.246,31.265)]
const eastSteps=stairs.slice(1)

export const campusRoutes={
  glennWest:glenn(24.819,[-31.12,-47],[-31.12,-4],[-16.87,-4],[-14.42,14],
    [-1.38,15.35],[1.53,16],[1.53,24],[5,25]),
  glennNorth:glenn(24.898,[-23.7,-47],[-23.7,-13],[-8.5,-13],[-8.46,.5]),
  glennBack:glenn(29.68,[36,-45],[36,-15],[31,-10],[24,12],[9.18,15.81],[8.58,22.43]),
  glennArrival:glenn(29.68,[5,-16],[5,-12],[9.44,-12],[14,-7],[14,12],[12,15.64],[8.3,15.72],[8.3,24]),
  glennWestSide:glenn(29.661,[-39.5,-6.9],[-34.78,-6.9],[-34.78,-9.75],[-21.6,-9.75],[-14,-8.7],[-13,11.5]),
  glennStreet:[[1872.19,-389,30.12],[1872.19,-364],[1873.01,-362],[1877.03,-342],[1882.27,-309]],
  hiwaNorth:[east(-44,-125.97,45.348),east(-4,-125.97)],
  hiwaSouth:[east(-44,-123.94,45.316),east(-4,-123.94)],
  alfredSt:[[1675.2,-552.75,45.804],[1722.85,-533.7],[1742.15,-526],[1767.55,-516.1],[1786,-508.9]],
  princes:[[1730.1,-676.7,46.059],[1716.6,-642.65],[1713.1,-633.8],[1705.8,-614.35],[1686.45,-562.7]],
  library:[[1740.824,-524.877,43.172],[1742.15,-526],[1752.64,-530],[1766.55,-530.31],
    lib(66.0625,-4.645),lib(65.5,-15),lib(55.9,-15)],
  commons:[quad(13.1,-18.89,45.60),quad(13.73,-12.3),quad(13.73,6.8),
    quad(14.3,24.66),quad(14.3,51.39),quad(14.3,56.44)],
  quadLane:[[1659.45,-510.3,45.57],[1669.8,-506.25],[1687.6,-488.5],
    quad(13.53,27.81),quad(26.45,27.76)],
  centralGallery:[quad(13.1,1.95,45.58),quad(24.12,2.047),quad(38.45,1.806)],
  belowGallery:[[1742.85,-507.65,42.71],[1741.5,-505.3],[1738.8,-500.75],[1734.9,-491.15],
    [1731.1,-481.9],[1725.15,-474.5],quad(35.33,19.42)],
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
  westFootpath:[quad(91.33,-47.34,39.518),quad(91.64,32.72),quad(91.52,63.55)],
  grafton:[[1826.303,-397.39,35.49],[1841.3,-398.75]],
  conference:[[1780.6,-293.1,35.602],[1770.25,-301.95]],
  lowerGrafton:[[1796.1,-281.1,34.818],[1802.1,-276.35]],
  southSteps:[[1704.4,-320.05,45.34],[1722.95,-306]],
  symondsSteps:[[1833.75,-457.25,37.37],[1818.1,-459.1]],
  wynyard:[[1859.7,-446.5,35.4],[1873.5,-447.6]]
}

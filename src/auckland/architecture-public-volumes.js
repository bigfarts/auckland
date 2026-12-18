// Local light field solids for public buildings with exterior arcades.
// Preserve their roof shadow and leave open air above the walking surface.
import {panmure} from './architecture-public-walk.js'
import {waitakere,westDoor,bridgeAxis} from './architecture-public-waitakere-lane.js'
import {federalVolumes,grand} from './architecture-public-federal-plan.js'
import {vulcanVolumes} from './architecture-public-vulcan-plan.js'
import {elliottVolume} from './architecture-public-elliott-plan.js'
import {albanVolume} from './architecture-public-alban-plan.js'
import {capitolVolumes} from './architecture-public-capitol-plan.js'
import {melvilleVolumes} from './architecture-public-frey-plan.js'
import {ocVolumes} from './architecture-public-oconnell-plan.js'
const frame=p=>[p.x,p.z,Math.atan2(p.s,p.c)]

export const publicVolumes=[
  ...federalVolumes,
  ...vulcanVolumes,
  elliottVolume,
  albanVolume,
  ...capitolVolumes,
  ...melvilleVolumes,
  ...ocVolumes,
  [grand.id,frame(grand),[
    [[[-26.16,-67.89],[-26.23,0],[grand.left,0],[grand.left,grand.back],
      [grand.right,grand.back],[grand.right,0],[26.23,0],[26.24,-34.15],[33.91,-34.10],
      [33.97,-67.84]],27.1,55.8],
    [grand.left,grand.back,grand.right,0,grand.head,55.8]
  ]],
  [grand.id,[1122,-823.4,.3817],[[43.717,.271,65.014,59.796,55.8,104.14]]],
  [waitakere.id,frame(waitakere),[
    // Keep the open area beneath the link and beneath the library's
    // west canopy clear so skylight can reach the recessed wall.
    [[[-23.29,0],[23.29,0],[58.34,10.93],[64.61,-2.33],[51.14,-8.69],
      [53.99,-25.93],[38.66,-28.46],[37.84,-32.97],[34.71,-36.22],
      [-1.86,-42.63],[-6.62,-41.16],[-9.33,-36.95],[-19.93,-38.94],[-23.24,-20.80]],6.304,22.77],
    [[[-21.2,-15.8],[12.4,-11.3],[50.4,-4],[52.2,-8.7],[53.4,-25.4],[39.6,-28.6],
      [38.2,-33.5],[33,-36.6],[11.6,-39.5],[10,-32.6],[-9.1,-35.8],[-16.9,-37.8]],22.77,29.6],
    [[[bridgeAxis(6)-1.39,6],[bridgeAxis(6)+1.39,6],[bridgeAxis(21)+1.39,21],
      [bridgeAxis(21)-1.39,21]],18.15,21.62],
    [[[23.29,0],[58.34,10.93],[58.021,12.71],[23.1,1.75]],14.18,14.37],
    [-.473,0,23.287,1.821,14.27,14.451]
  ]],
  [waitakere.id,frame(westDoor),[
    [-6.97,-5.24,6.97,.258,23.109,23.465],
    [-6.97,-5.24,6.97,-3.55,14.18,14.39]
  ]],
  [panmure.id,frame(panmure),[
    [[[4.08,-3.74],[11.83,-3.68],[34.91,-26.16],[24.46,-36.77],[25.88,-39.76],
      [24.58,-42.86],[21.11,-43.86],[18.09,-41.12],[3.17,-56.36],[-1.66,-55.85],
      [-4.70,-52.88],[-4.09,-48.80],[-5.54,-47.34],[-6.89,-48.60],[-11.8,-43.84],
      [-11.07,-42.13],[-13.58,-39.66],[-15.78,-42.02],[-18.05,-39.76],
      [-15.47,-37.06],[-24.58,-28.16],[-28.08,-31.87],[-30.24,-29.78],
      [-26.81,-26.35],[-30.72,-22.51],[-20.82,-12.34],[-18.38,-14.49],
      [-14.06,-14.14],[-9.95,-10.08],[-10.31,-6.92],[-6.81,-3.8],[-4.17,-3.75]],23.62,35.88],
    [[[-4.17,-3.75],[-3.14,0],[3.14,0],[4.08,-3.74]],30.365,35.88],
    [-3.07,-3.478,7.774,1.862,26.004,27.838]
  ]]
]

// Measured fan-shaped palms. Auckland 2024 laser survey, checked
// against the native orthophotos and the views cited in monuments.md.
// x, z, ground, height, radius, crown offset x, z. All values in metres.
// Recheck with scripts/auckland/measure_park_fans.py.
import {hash} from './world.js'

const rows=[
  // Jellicoe Park. Three shafts share a bed behind the arch.
  [2504.61,6833.97,48.58,21.44,1.69,0,-1.11],
  [2504.23,6834.81,48.63,19.28,1.68,-0.93,0.3],
  [2504.79,6835.07,48.58,18.3,1.87,1.2,0.26],
  [2516.84,6846.03,48.96,16.66,1.97,-0.36,-0.22],
  [2523.23,6850.4,49.23,16.44,2.01,-0.01,-0.26],
  [2530.51,6853.97,49.64,15.65,1.92,-0.12,-0.24],
  [2537.77,6857.05,50.03,16.11,1.96,-0.09,-0.39],
  [2545.16,6859.64,50.51,16.42,1.95,-0.03,-0.34],
  [2552.47,6861.51,51.07,15.24,1.93,0.05,-0.4],
  [2559.83,6862.7,51.37,15.91,1.91,0.07,-0.39],
  [2567.66,6863.28,51.59,15.94,1.91,0.08,-0.06],
  [2519.62,6865.3,50.42,16.55,2.05,0.25,-0.28],
  [2521.53,6872.71,50.87,15.88,1.97,-0.06,-0.33],
  [2500.68,6870.12,50.42,16.15,1.97,0.11,-0.24],
  [2502.76,6877.02,50.52,15.56,2.05,0.28,-0.47],
  // Ōtāhuhu. The southern planting obscures the two lower shafts.
  [8271.3,10526.14,23.41,14.0,2.63,-0.75,-0.4],
  [8273.36,10525.97,23.44,13.34,2.54,0.81,-0.12],
]
export const parkFans=rows.map(([x,z,y,h,r,dx,dz])=>({
  x,z,y,h,rx:r,rz:r,dx,dz,key:hash(x,z,1193),kind:4,form:h>16.5?'fanTall':'fan',
  light:15,grove:false,tagged:true
}))

// The old survey merges each group in front of a memorial into one
// large tree. The smaller palms along the paths were mostly classified
// as broadleaves. Match original cells and height bytes before removing.
export const parkPeaks=[
  [2504,6833,103],[2516,6846,81],[2522,6849,77],[2530,6853,74],
  [2537,6856,77],[2544,6859,77],[2552,6861,74],[2559,6862,8],
  [2567,6862,74],[2519,6865,77],[2521,6872,77],[2500,6870,77],[2502,6876,74],
  [8270,10525,67]
]

// Northcote Point. Resolve the joined crowns of Alma Street's plane
// avenue against the road centreline and the two mapped paths. Together
// the rows read as one continuous roof in the LINZ 2024 first returns.
// Heights and spread come from those returns. Individual root locations
// under the crowns are fitted to the centres of the available berms.
import {hash,jitterSeed} from './world.js'

const rows=[
  [[-99.4,13.9,5.54],[-86.5,16.2,7.44,3953146345],[-74.5,18.3,7.16],
   [-64.4,18.6,6.94],[-54.5,20.7,7.43],[-46.4,20.5,7.11],
   [-38.5,22.2,7.31,2045887988],[-29.5,22.2,6.79,587644503],[-24.8,22.2,5.31,1078276809]],
  [[-99.6,13.4,5.58],[-90.4,14.7,6.72],[-80.3,15.2,6.69],
   [-72.6,16.3,6.61],[-64.6,17.2,7.39],[-56.5,20.1,7.53],
   [-47.9,19.6,7.89],[-37.5,21.1,7.71],[-26.6,20.5,6.81]]
]
const centre=x=>-3562.95+(x+105.45)*8.1/83.15

// Gaps confirmed in the 1 m DSM and the colour overview BA31_1000_3250.
// [peak easting, south, top NZVD, radius, site]. Several apparent shore
// peaks are overhanging rock or water. Keep the measured top but allow
// the root estimator to move the trunk to an unobstructed bank.
const peaks=[
  [-177.5,-3928.5,29.3,5.7,0],
  [-39.5,-3928.5,32.8,4,0],
  [-180.5,-3920.5,30.2,4.9,0],
  [-172.5,-3912.5,24.9,4,0],
  [-179.5,-3909.5,26.1,4.1,0],
  [-154.5,-3871.5,25.8,4.1,0],
  [-166.5,-3864.5,21.1,4.2,0],
  [-173.5,-3862.5,18.8,4.6,0],
  [-163.5,-3847.5,32.4,5.4,0],
  [-158.5,-3802.5,24.9,4.2,0],
  [-165.5,-3801.5,25.1,5.2,0],
  [-139.5,-3772.5,24.5,3.4,0],
  [-153.5,-3761.5,20.9,3.8,0],
  [-144.5,-3747.5,26.9,5.4,0],
  [-137.5,-3745.5,24.5,5.4,0],
  [-116.5,-3739.5,31.4,4.2,0],
  [-109.5,-3737.5,34.5,5.2,0],
  [-106.5,-3728.5,31.8,5.2,0],
  [-48.5,-3701.5,26.7,3.3,0],
  [-148.5,-3698.5,17.6,4.8,0],
  [-143.5,-3687.5,21.2,5.2,0],
  [-16.5,-3653.5,25.1,3.8,0],
  [-39.5,-3644.5,25.7,3.7,0],
  [-45.5,-3634.5,27.4,4.7,0],
  [-38.5,-3634.5,24.7,3.3,0],
  [-149.5,-3628.5,23.6,4.3,0],
  [-131.5,-3612.5,28.4,4.3,0],
  [-130.5,-3581.5,26.1,4.6,0],
  [-128.5,-3570.5,25,4.3,0],
  [-159.5,-3561.5,22.5,5.1,1],
  [-158.5,-3553.5,18.3,3.9,1],
  [-119.5,-3522.5,29.3,5.5,2],
  [-33.5,-3484.5,25.2,3.6,0],
  [-39.5,-3484.5,26.1,4.3,0],
  [-45.5,-3484.5,26.3,4.2,0],
  [-125.5,-3474.5,24,4.8,0],
  [-125.5,-3467.5,24.5,5.2,0],
  [-153.5,-3454.5,21.2,4.8,1],
  [-128.5,-3427.5,23.3,4.5,0],
  [-160.5,-3410.5,20.7,5.1,1],
  [-139.5,-3407.5,25.6,6.3,0],
  [-129.5,-3406.5,24.8,5,0],
  [-160.5,-3403.5,21,5,1],
  [-78.5,-3400.5,33.9,5.8,0],
  [-160.5,-3395.5,24.5,5.9,1],
  [-91.5,-3391.5,32,4,0],
  [-17.5,-3389.5,28.6,5,0],
  [-162.5,-3387.5,26.6,5.8,0],
  [-159.5,-3379.5,21.7,4.9,0],
  [-166.5,-3375.5,25.3,5.9,0],
  [-116.5,-3365.5,32.3,5.6,0],
  [-107.5,-3364.5,30.7,5.2,0],
  [-112.5,-3360.5,33.5,4.7,0]
]

function near(x,z){
  return x>=-220&&x<0&&z>=-3960&&z< -3355
}
export function northcoteTree(t){
  if(!near(t.x,t.z))return t
  if(t.x> -104.5&&t.x< -18&&Math.abs(t.z-centre(t.x))<10.66)return
  // Species cross-check with the notable trees recorded on the point.
  if(t.key===1550879702)return {...t,form:'coast',tagged:true}
  if(t.key===2110878384)return {...t,form:'palm',rx:4.32,rz:4.36,tagged:true}
  if(t.key===1195635229)return {...t,form:'poplar',rx:3.81,rz:3.94,tagged:true}
  const cliff=t.x< -127&&t.z< -3381&&t.x< -145-(t.z< -3740?8:0)
  if(!cliff||t.h<4.57)return t
  const factor=t.grove?1.141:1.083
  return {...t,rx:t.rx*factor,rz:t.rz*factor,grove:true,
    form:!t.tagged&&t.h>7.716&&t.key%3?'coast':t.form,
    dx:t.dx-.241,light:t.light*.948}
}

export function* northcoteCanopy(b,r){
  if(b.cx-r>=-12||b.cx+r< -220||b.cz-r>=-3355||b.cz+r< -3960)return
  for(let i=0;i<2;i++){
    const side=2*i-1
    for(const [x,h,rx,key=hash(x,i,4106)] of rows[i]){
      const east=i===0&&x> -40
      const z=centre(x)+side*(east?4.827:5.008)
      if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
      const rnd=jitterSeed(key)
      const rz=Math.min(east?4.96:6.81,rx*rnd(.846,.959))
      yield {x,z,h,key,rx,rz,form:'plane',kind:1,tagged:true,reference:true,
        avenue:true,raised:true,dx:rnd(-.661,.661),dz:-side*rnd(.36,.802),
        light:rnd(10.34,12.66),hue:[1.13,1.07,.871]}
    }
  }
  for(const [x,z,top,rx,type] of peaks){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,817),rnd=jitterSeed(key)
    const y=b.ground(x,z),h=top-y
    if(h<3.286)continue
    const cliff=type===1||x< -122&&b.ground(x-23,z)<3.24
    const form=x===-109.5&&z===-3737.5?'coast':cliff?key%4?'coast':'rock':
      type===2?'verge':key%3?'broad':'bush'
    yield {x,z,h,rx,rz:rx*rnd(.862,1.108),form,kind:cliff?2:0,
      key,dx:cliff?rnd(-.893,-.213):rnd(-.281,.287),dz:rnd(-.346,.371),
      grove:cliff,inferred:true,measuredTop:top,light:rnd(6.18,9.94)}
  }
}

import {span,rail,guard,wall,replaceDeck,fixture} from './ferry-walk.js'
import {landingPositions} from './ferry-berths.js'

// The outer OSM ring includes Victoria Wharf and the entire inter-pier
// walkway. Two more surveyed rings describe subsets of this same deck.
export const devonID=831594924
const one=landingPositions[9670][0],two=landingPositions[9672][0]
export const devonY=2.847,devonSquare=3.133
const boards='boards'
const landing=(x,a,z,y,h)=>span([x,z],[a,z],4.404,y,h,boards,0xaaa79a)
const z1=one.z+2.202,z2=two.z-2.202
const head1=landing(4099.86,4107.55,z1,one.y,one.y)
const ramp1=landing(4107.55,4126.65,z1,one.y,devonY)
const head2=landing(4112.63,4120.25,z2,two.y,two.y)
const ramp2=landing(4120.25,4137.49,z2,two.y,devonY)
export const devonGates=[head1,ramp1,head2,ramp2]

// The old wharf slab disappears into the Marine Square paving at the
// head. Bring the transition above the measured land-side surface and
// return it gradually to the timber wharf at the restaurant.
const forecourt=[
  span([4177.65,-2612.42],[4177.65,-2606.129],17.921,2.912,devonSquare),
  span([4178.312,-2606.129],[4178.312,-2574.33],17.792,devonSquare,devonSquare),
  span([4178.312,-2574.33],[4178.312,-2563.35],17.792,devonSquare,devonY+.008)
]
const boardwalk=[
  span([4189.03,-2603.18],[4189.03,-2576.61],6.058,devonSquare,devonSquare,boards,0xb9a087),
  span([4189.03,-2576.61],[4189.03,-2570.87],6.058,devonSquare,devonY+.015,boards,0xb9a087)
]
function gateRails(head,ramp,gate,side){
  const at=gate.x-head.x
  return [rail(head,side,0,at-1.57),rail(head,side,at+1.57),rail(head,-side),
    guard(head.point(.063,-head.w),head.point(.063,head.w)),rail(ramp,1),rail(ramp,-1)]
}
const handrails=[
  ...gateRails(head1,ramp1,one,-1),...gateRails(head2,ramp2,two,1)
]
const edge=(x,z,a,b)=>guard([x,devonY,z],[a,devonY,b])
const exterior=[
  edge(4081.58,-2514.62,4087.85,-2517.05),
  edge(4087.85,-2517.05,4099.63,-2517.49),
  edge(4099.63,-2517.49,4126.44,-2517.56),
  edge(4126.84,-2522.38,4156.82,-2523.55),
  edge(4156.82,-2523.55,4166.9,-2541.99),
  edge(4081.58,-2514.62,4081.51,-2512.77),
  edge(4081.51,-2512.77,4099.81,-2507.35),
  edge(4099.81,-2507.35,4112.32,-2503.9),
  edge(4112.32,-2503.9,4112.32,-2506.62),
  edge(4112.32,-2506.62,4118.38,-2506.62),
  edge(4179.64,-2450.52,4069.23,-2444.42),
  edge(4069.23,-2444.42,4068.96,-2453.11),
  edge(4068.96,-2453.11,4098.72,-2458.87),
  edge(4098.72,-2458.87,4154.15,-2462.08),
  edge(4154.15,-2462.08,4157.16,-2465.21),
  edge(4157.16,-2465.21,4156.95,-2471.06),
  edge(4156.95,-2471.06,4164.8,-2479.75),
  edge(4164.8,-2479.75,4174.96,-2502.03),
  edge(4179.64,-2450.52,4178.76,-2469.06),
  edge(4178.35,-2474.96,4177.61,-2487.94),
  edge(4177.61,-2487.94,4213.45,-2560.21),
  edge(4213.45,-2560.21,4230.77,-2596.18),
  edge(4222.17,-2598.26,4203.51,-2558.93)
]
const blocks=[
  wall([4118.77,-2517.67],[4118.77,-2506.58]),
  wall([4118.77,-2517.9],[4125.9,-2517.9]),
  wall([4132.41,-2517.9],[4162.8,-2517.9]),
  wall([4143.13,-2502.93],[4171.34,-2503.31]),
  wall([4162.8,-2517.9],[4171.59,-2535.35]),
  wall([4171.59,-2535.35],[4171.59,-2555.33]),
  wall([4169.741,-2560.1],[4169.741,-2605.98]),
  wall([4181.42,-2567.22],[4181.42,-2604.3]),
  wall([4186.56,-2553.94],[4198.52,-2553.94]),
  wall([4198.52,-2551.4],[4175.76,-2505.94])
]
export const devonTerminalWalls=blocks
const right=Math.PI*.5
const put=(type,x,z,yaw=0,n=1,y=devonY+.021)=>fixture(type,x,z,y,yaw,n)
export const devonFittings=[
  put('validator',4127.483,-2517.995,Math.PI),
  put('validator',4131.224,-2517.995,Math.PI),
  put('validator',4138.56,-2506.655),put('validator',4142.196,-2506.655),
  put('tree',4121.17,-2516.236),put('tree',4121.09,-2507.643),
  ...[-2515.21,-2511.889,-2508.597].map(z=>put('seat',4119.63,z,right,4)),
  put('board',4122.267,-2507.034,Math.PI),
  ...[4135.394,4139.597,4143.809,4148.03,4152.242,4156.47].map(x=>put('seat',x,-2516.957,0,5)),
  ...[4145.737,4149.983,4154.205,4158.513,4162.724].map(x=>put('seat',x,-2504.223,Math.PI,5)),
  ...[4147.29,4153.618,4159.931].flatMap(x=>[
    put('seat',x,-2513.655,Math.PI,5),put('seat',x,-2512.921,0,5)
  ]),
  put('kiosk',4133.355,-2515.439,right),put('kiosk',4133.355,-2514.349,right),
  put('bin',4143.203,-2504.063),put('tree',4161.813,-2516.367),
  put('tree',4166.324,-2505.413),put('tree',4171.492,-2505.552),
  put('board',4162.871,-2516.068,-right),put('post',4170.015,-2518.073),
  put('desk',4181.336,-2524.153,-right-.459),
  put('tree',4184.134,-2528.768),put('bin',4179.118,-2520.952),
  put('table',4173.118,-2537.62),put('table',4173.118,-2540.059),
  put('table',4173.118,-2542.565),put('table',4173.118,-2545.018),
  put('cafe',4173.483,-2550.965,right),put('tree',4173.663,-2555.701),
  ...[4183.091,4185.893,4188.721].flatMap(x=>[
    put('table',x,-2547.644),put('table',x,-2550.328)
  ]),
  put('tree',4181.648,-2553.174),put('board',4183.09,-2553.32),
  put('board',4172.184,-2568.727,right,1,2.998),
  put('tree',4171.077,-2574.391,0,1,devonSquare),
  put('tree',4180.246,-2575.631,0,1,devonSquare),
  put('desk',4171.18,-2583.4,right,1,devonSquare),
  put('kiosk',4170.656,-2587.73,right,1,devonSquare),
  put('kiosk',4170.656,-2588.769,right,1,devonSquare),
  put('bin',4170.761,-2591.148,0,1,devonSquare),
  ...[-2595.044,-2599.241,-2603.483].map(z=>put('seat',4170.637,z,right,5,devonSquare+.02)),
  ...[-2580.617,-2586.871,-2593.088,-2599.263].map(z=>put('seat',4180.576,z,-right,5,devonSquare+.02)),
  put('tree',4172.041,-2605.281,0,1,devonSquare),
  put('tree',4179.703,-2605.241,0,1,devonSquare),
  ...[-2582.116,-2589.213,-2596.347].map(z=>put('bench',4188.959,z,right,1,devonSquare)),
  ...[-2579.458,-2593.133,-2601.082].map(z=>put('post',4189.217,z,0,1,devonSquare))
]
export const devonSite={
  ids:[devonID],bounds:[4058,-2639,4248,-2437],
  superseded:[95639865,827785917],
  gates:[one,two],
  floors:[...devonGates,...forecourt,...boardwalk],
  handrails,exterior,blocks:[...blocks,...devonFittings.map(m=>m.block)],
  modify(m){
    // Trim only the gate slots from the existing wharf polygon. These
    // two passages descend below its nominal deck level.
    const a=m.ring
    const i=a.findIndex((x,i)=>!(i%2)&&Math.abs(x-4112.2)<.01&&Math.abs(a[i+1]+2522)<.01)
    const j=a.findIndex((x,i)=>!(i%2)&&Math.abs(x-4118.2)<.01&&Math.abs(a[i+1]+2502)<.01)
    if(i<0||j<i)return
    const ring=[...a.slice(0,i),4126.65,-2522.57,4126.65,one.z+4.404,4099.86,one.z+4.404,
      ...a.slice(i+4,j),4112.63,-2503.51,4112.63,two.z-4.404,4137.49,two.z-4.404,4137.49,-2502.21,
      ...a.slice(j+4)]
    replaceDeck(m,devonY,ring)
  }
}

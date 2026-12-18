import {interchange,curvedRamp} from './station-transfer.js'

const open={l:true,r:true,a:true,b:true}
const grade={rails:0},outside={rails:0,exit:1},steel={glass:false}
export const swansonTop=51.066
export const swansonSpans=[
  // [centre u, v on platform, v at bridge, outer v, two half landings]
  [19.915,-.41,-1.363,-5.376,50.064,46.372],
  [19.738,13.596,14.107,17.484,50.124,46.381]
]

function swanson(connect){
  const {end,walk,steps,floor}=interchange(connect,'Swanson')
  const h=swansonTop
  // Red truss, high enough to clear both catenaries. Stair flights
  // turn through two right angles behind each of the lift towers.
  walk([19.915,-.393,h],[19.738,13.199,h],2.137,{noPiers:true})
  for(const [i,[x,,v,z,high,low]] of swansonSpans.entries()){
    const d=i?1:-1,bottom=i?11.484:11.573
    const middle=i?14.247:-1.19
    floor(x-1.087,x+1.161,v-1.028,v+1.028,h,{a:true,b:true,r:true})
    steps([x,v+d*.974,h],[x,z-d*.98,high],1.869,steel)
    floor(x-1.077,x+1.056,z-1.018,z+1.018,high,
      {l:true,[i?'a':'b']:true},steel)
    steps([x-1.013,z,high],[bottom+.987,z,low],1.833,steel)
    floor(bottom-1.061,bottom+1.024,z-1.016,z+1.016,low,
      {r:true,[i?'a':'b']:true},steel)
    const endPoint=end(i?10.909:11.619,0,i)
    steps([bottom,z-d*.967,low],[bottom,middle,endPoint[2]],1.866,steel)
    walk([bottom,middle+d*.02,endPoint[2]],endPoint,1.863,grade)
    walk(end(i?18.987:19.619,i?.15:.26,i),[x,v,endPoint[2]-.065],1.983,grade)
  }
  walk(end(1.085,-.535),[1.041,-4.958,44.577],2.968,grade)
  walk([1.048,-4.933,44.577],[.917,-20.231,44.018],2.678,outside)
  walk(end(-36.663,-.372),[-36.707,-5.641,44.67],2.532,outside)
}

export const parnellWalk=[
  [-100.217,57.009,7.692],[-105.805,45.145,8.879],[-109.569,37.262,9.775],
  [-110.68,33.906,10.129],[-110.904,31.463,10.372],[-110.469,28.784,10.629],
  [-109.656,26.622,10.881],[-108.351,24.46,11.126],[-106.597,22.651,11.489],
  [-104.852,21.985,11.713],[-102.757,21.677,11.947],[-99.768,21.652,12.457],
  [-97.539,21.844,12.787],[-86.061,22.814,14.109],[-81.244,21.938,14.674],
  [-77.737,20.553,14.997],[-72.356,18.438,15.438],[-59.809,16.289,16.359],
  [-45.869,15.449,17.391],[-24.513,15.844,18.673],[-.663,16.284,19.689]
]
export const parnellPortal=[[-90.446,.844,14.237],[-90.701,14.411,14.118]]
function parnell(connect){
  const {end,walk,steps,floor}=interchange(connect,'Parnell')
  // The two platforms have very different chainages. The museum
  // building is on P2, reached from P1 through the concrete underpass.
  const [east,west]=parnellPortal
  walk(east,west,3.086,{shell:true,subway:true,glass:false,rails:0,indoor:true})
  floor(-92.033,-88.837,-1.569,.881,14.237,open)
  steps([-89.487,-.859,14.237],[-87.112,-3.178,15.027],1.974,steel)
  walk([-87.127,-3.154,15.027],[-85.97,-5.35,15.035],2.08,grade)
  // Step-free return behind the planted wedge at the five stairs.
  walk([-91.203,-.476,14.237],[-96.244,-4.616,14.681],2.03,grade)
  walk([-96.291,-4.643,14.681],[-85.968,-5.352,15.035],2.449,{rails:1})
  walk([-86.011,-5.348,15.035],[-35.146,-5.597,19.189],2.652,{glass:false})
  steps([-96.294,-4.632,14.681],[-106.079,-2.674,17.647],2.013,steel)
  walk([-106.063,-2.687,17.647],[-108.718,-2.973,17.621],2.097,grade)
  steps([-108.701,-2.976,17.621],[-111.496,-4.375,16.91],2.054,{...steel,exit:1})
  // The heritage station's forecourt continues behind the building
  // to the ticket barriers and the old goods-yard track.
  floor(-35.221,-28.578,-9.91,-2.367,19.189,open)
  walk([-31.859,-3.129,19.19],end(-31.939,-.263),3.714,grade)
  walk([-35.192,-9.842,19.189],[-35.303,-13.912,18.183],2.34,outside)
  walk([-28.671,-9.068,19.189],[19.411,-9.063,19.941],2.315,{rails:1})
  floor(17.976,21.017,-10.195,-6.434,19.941,open)
  steps([20.976,-8.855,19.941],[24.127,-8.85,18.41],2.343)
  walk([24.084,-8.859,18.411],[25.567,-10.56,17.842],2.376,outside)
  walk([19.416,-6.482,19.941],end(19.439,-.272),6.181,grade)

  // A winding footbridge passes beneath the trees to Nicholls Lane.
  // Keep the rails clear at both mid-walk landings.
  const openings=new Set([10,11,13,14])
  curvedRamp(walk,parnellWalk,2.263,i=>({
    wood:true,glass:false,rails:openings.has(i)?2:3,
    exit:!i?0:undefined
  }))
  floor(-92.628,-88.319,14.374,16.901,14.115,open)
  walk([-92.512,15.567,14.115],[-95.027,17.491,13.471],2.219,grade)
  steps([-95.011,17.477,13.471],[-98.869,20.863,12.459],1.841,steel)
  walk([-98.862,20.869,12.459],[-99.765,21.646,12.457],1.893,grade)
  walk([-88.398,15.687,14.118],[-86.793,17.391,14.276],2.289,grade)
  walk([-86.804,17.388,14.276],[-82.437,20.953,14.576],2.111,steel)
  walk([-82.447,20.948,14.576],[-81.203,21.97,14.675],2.111,grade)
  walk([-.701,16.271,19.689],[7.811,16.087,19.874],2.797,grade)
  walk([7.79,16.167,19.874],end(-31.85,.27,1),5.408,grade)
}

export function heritageAccess(connect){
  swanson(connect)
  parnell(connect)
}

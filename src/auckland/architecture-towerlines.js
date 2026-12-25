// Detailed tower plans shared by both the eye-level envelopes and the
// harbour view. Each horizontal plate follows a cross section of the 1 m
// survey. Orthogonal planes are snapped to the measured podium orientation.
// This also keeps cranes and lower buildings out of high-rise floor plans.
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {corners,edges} from './roofs.js'
import {within} from './world.js'

export const buildingAxes={
  jade:[2152.21,-878.11,-.2939],
  parkside:[2064.32,-998.01,-.5962],
  antipodean:[2008.9,-1090.8,-.6037],
  landings:[2236.21,-818.64,.3598],
  courtyard:[2275.01,-833.96,-.322],
  copthorne:[2126.01,-758.62,0.284],
  unilodge:[2131.06,-798.56,0.0202],
  tiro:[2173.5,-807.3,-0.1118],
  statesman:[2051.27,-833.28,-0.2872],
  questEden:[2045.59,-854.1,-0.3385],
  centur:[2122.48,-881.85,-0.2704],
  eighty:[2064.56,-953.67,-0.5964],
  connect:[2049.92,-972.98,-0.6019],
  diamond:[1728,-1211,.334],
  ribbon:[1624,-1213,.334],
  diagrid:[1458,-1368,.334],
  halo:[1664,-1081,.222],
  ziggurat:[1532,-912,.21],
  anz:[1311,-1198,.375],
  quay:[1400,-1450,.334],
  gilt:[1280,-1113,.372],
  bronze:[1458,-1368,.334],
  voco:[1319.13,-1084.2,.3759],
  oaks:[1711.8,-1177.6,.34],
  victoria:[1166.92,-943.95,.3686],
  quayWest:[1407.71,-1323.43,.3485],
  parkResidences:[1293.51,-1165.62,.3888],
  shortland:[1757.76,-1113.78,-.5027],
  chancellor:[1118.2,-1269.8,-.5239],
  marriott:[1381.4,-1248.6,.3687],
  chorus:[1137.2,-1101.8,.3477],
  plaza:[1319,-1351.5,.3279],
  grand:[1122,-823.4,.3817],
  theQuays:[1174.3,-1570.2,.3371],
  downtownPark:[1300.3,-1520.5,.3351],
  board:[1332.2,-1606.7,.3288],
  hyatt:[786,-1682.3,.3374],
  grid:[610.5,-1611.9,.3366],
  madden:[444.7,-1669.3,.3325],
  gaunt:[455.9,-1346.3,.3394],
  airNZ:[327,-1334.4,.3402],
  victoriaPark:[337.6,-928.1,.0205],
  northWharf:[704,-1657,.334],
  house:[1130,-726,.39],
  aon:[1458,-1368,.334]
}
function plate(id,h,pts){
  const [x,z,theta]=buildingAxes[id],c=Math.cos(theta),s=Math.sin(theta)
  return {h,ring:pts.map(([u,v])=>[x+u*c-v*s,z+u*s+v*c])}
}
const square=(l,t,r,b)=>[[l,t],[l,b],[r,b],[r,t]]
const roundFront=Array.from({length:11},(_,i)=>{
  const a=Math.PI*i/10
  return [19.9*Math.cos(a),-.68-20.1*Math.sin(a)]
})
const westPlaza=[]
for(let i=0;i<22;i++){
  const x=39.73+24.31*Math.cos(i*Math.PI/11)
  const t=Math.sin(i*Math.PI/11)
  westPlaza.push([x,9.847-7.542*t+(x-39.73)*.065])
}
const profiles={
  copthorne:[],unilodge:[],courtyard:[],
  eighty:[
    plate('eighty',17.829,square(7.317,15.181,26.492,39.788)),
    plate('eighty',50.77,[[7.493,39.357],[7.493,59.719],[13.311,59.719],[13.311,61.837],
      [23.711,61.837],[23.711,59.718],[28.346,59.718],[28.346,39.357]])
  ],
  connect:[plate('connect',52.873,square(1.298,.637,23.287,22.568))],
  jade:[
    plate('jade',10.193,square(.157,12.275,21.657,24.61)),
    plate('jade',31.664,square(6.648,24.348,20.973,36.556))
  ],
  parkside:[
    plate('parkside',18.301,[[16.311,48.974],[16.311,60.978],[22.892,60.978],[22.892,74.729],[15.239,74.729],
      [15.239,85.431],[38.828,85.431],[38.828,49.34],[37.204,49.34],[37.204,.219],[.212,.219],[.212,7.811],
      [7.713,7.811],[7.713,24.195],[4.199,24.195],[4.199,32.824],[13.771,32.824],[13.771,48.974]]),
    plate('parkside',46.737,square(22.841,49.61,38.782,85.297))
  ],
  antipodean:[plate('antipodean',46.417,[[14.183,1.104],[14.183,9.942],[11.24,9.942],[11.24,47.145],[16.159,47.145],
      [16.159,65.491],[30.717,65.482],[29.431,.926]])],
  chancellor:[plate('chancellor',48.29,[[.047,3.489],[12.667,19.925],[15.018,21.036],[55.431,22.944],[58.11,21.03],[76.133,6.691]])],
  plaza:[plate('plaza',19.4,square(31.3,53.64,64.51,71.817)),plate('plaza',73.729,westPlaza)],
  chorus:[
    plate('chorus',12.47,[[2.8,12],[2.8,58],[18,58],[18,44.1],[68.3,44.1],[68.3,12]]),
    plate('chorus',42.38,square(3.317,59.273,33.64,73.902)),
    plate('chorus',54.99,square(34.493,49.11,60.04,73.851)),
    plate('chorus',71.215,square(17.204,9.492,55.268,40.37))
  ],
  grand:[plate('grand',77.04,square(43.717,.271,65.014,59.796))],
  board:[plate('board',30.04,[[32.215,.69],[13.288,18.994],[13.288,31.101],[32.379,49.569],[45.973,49.569],[63.55,31.386],[63.55,18.788],[45.79,.69]])],
  theQuays:[
    plate('theQuays',14.48,[[64.01,.57],[64.01,13.919],[80.021,13.919],[80.021,24.511],[73.78,24.511],[73.78,49.81],[80.686,49.81],[80.686,55.961],[104.31,55.961],[104.31,10.11],[99.66,.57]]),
    plate('theQuays',17.811,[[4.067,83.401],[4.067,126.728],[52.042,126.728],[52.042,106.218],[24.832,106.218],[24.832,83.401]]),
    plate('theQuays',24.49,[[80.012,57.142],[80.012,91.886],[82.624,91.886],[82.624,106.053],[52.072,106.053],[52.072,125.618],[88.682,125.618],[89.222,118.682],[98.574,118.682],[98.574,110.488],[104.612,110.488],[103.631,70.07],[90.124,70.07],[89.842,57.142]])
  ],
  hyatt:[plate('hyatt',27.981,square(15.758,26.775,39.169,78.844))],
  downtownPark:[plate('downtownPark',38.93,[[9.175,20.29],[23.544,26.177],[62.274,25.64],[76.711,21.331],[76.711,19.251],[61.28,12.492],[21.51,12.492]])],
  madden:[
    plate('madden',23.5,square(.728,.38,20.008,63.63)),
    plate('madden',30.012,square(57.334,.437,78.732,63.59)),
    plate('madden',43.23,square(57.995,.547,68.537,27.941))
  ],
  diamond:[plate('diamond',123.94,square(.69,.51,44.41,21.58))],
  ribbon:[plate('ribbon',175.2,[
    [4.43,3.14],[4.43,26.79],[15.73,26.79],[15.73,25.95],[20.31,25.95],[20.31,27.16],
    [32.84,27.16],[32.84,3.27],[20.22,3.27],[20.22,3.91],[15.76,3.91],[15.76,3.14]
  ])],
  // The office floor and the swept north elevation are built together
  // in architecture-towers. The survey also sees part of One Queen,
  // which has its own footprint and must only be drawn once.
  diagrid:[],
  halo:[plate('halo',142.88,[
    [-19.9,-.68],[-19.9,18.89],[-14.11,18.89],[-14.11,20.01],[13.92,20.01],
    [13.92,16.9],[18.11,15.4],[19.9,11.8],...roundFront.slice(0,-1)
  ])],
  gilt:[plate('gilt',138.3,square(-13.84,-7.63,15.65,7.71))],
  anz:[
    plate('anz',24.9,[[-45.3,-62.7],[-45.3,-30.7],[-12.9,-30.7],[-12.9,-34.1],[19.4,-34.1],[19.4,-59.1],[-12.9,-59.1],[-12.9,-62.7]]),
    plate('anz',47.2,square(-12.48,-58.84,19.31,-34.47)),
    plate('anz',129.21,[[-23.21,-8.4],[-23.21,-4.17],[-22.31,-.5],[-12.47,14.35],[-9.87,16.81],[-6.71,18.36],
      [-3,19.21],[.3,19.21],[3.91,18.31],[7.47,16.56],[10.14,14.39],[16.61,5.34],[20.91,1.82],
      [20.91,-7.2],[19.34,-10.76],[16.28,-13.8],[12.1,-15.33],[-15.76,-15.33],[-19.39,-14.04],[-22.02,-11.33]])
  ],
  ziggurat:[
    plate('ziggurat',109.83,[[-26.12,-11.72],[-26.12,6.09],[-9,6.09],[-9,24.58],[10.22,24.58],[10.22,-9.94],[-8,-9.94],[-8,-11.72]]),
    plate('ziggurat',114.18,[[-21.92,-11.61],[-21.92,5.92],[-8.95,5.92],[-8.95,21.3],[10.19,21.3],[10.19,-9.92],[-8,-9.92],[-8,-11.61]]),
    plate('ziggurat',118.23,[[-17.7,-11.12],[-17.7,5.76],[-8.71,5.76],[-8.71,16.32],[10.12,16.32],[10.12,-9.9],[-8,-9.9],[-8,-11.12]]),
    plate('ziggurat',122.37,[[-11.41,-10.05],[-11.41,5.03],[-6.61,5.03],[-6.61,10.21],[6.61,10.21],[6.61,6.14],[10.02,6.14],[10.02,-9.76]])
  ],
  house:[plate('house',110.63,[[-21,-6.04],[-18,3.88],[-10.83,16.27],[-5.19,20.38],[12.7,20.38],[20,13.3],[24,4.17],[12.41,-18.39],
    [3.28,-23.67],[-5.56,-23.67],[-13.61,-18.84]])],
  aon:[plate('aon',90.26,[[-111.3,-14.75],[-111.3,10.75],[-107.93,16.08],[-74.6,16.08],[-74.6,-14.75],[-78.33,-19.41],[-107.93,-19.41]])],
  quay:[],
  // Adjacent survey lots share the same hotel. The historic building to
  // its west carries part of the upper hotel's return, not a second tower.
  vocoAnnex:[],
  voco:[
    plate('voco',74.81,square(37.73,4.62,50.37,23.86)),
    plate('voco',137.13,square(5.19,4.47,37.72,24.336))
  ],
  oaks:[plate('oaks',124.63,square(.02,.21,16.91,34.72))],
  quayWest:[plate('quayWest',104.21,[[.467,27.62],[.467,63.49],[16.06,63.49],[16.06,43.87],[33.63,43.87],[33.63,27.62]])],
  parkResidences:[plate('parkResidences',101.53,square(.19,.22,15.53,20.632))],
  shortland:[plate('shortland',87.14,square(.087,11.52,33.712,53.195))],
  queenReturn:[plate('bronze',81.7,square(-7.03,-102.41,44.24,-96.49))]
}

// In these merged parcels the street building continues beneath an
// overhanging slab. Keep its cornice clear of the upper facade.
export function podiumHeight(p,h){
  if(p.special==='tiro')return 4.1
  if(p.special==='landings'||p.special==='courtyard')return 4.267
  if(p.special==='centur')return 5.23
  if(p.special==='statesman')return 47.587
  if(p.special==='questEden')return 48.549
  if(p.special==='marriott')return 73.414
  if(p.special==='grid')return 25.399
  if(p.special==='gaunt')return 29.843
  if(p.special==='shortland')return 15.1
  if(p.special==='vocoAnnex')return 19.5
  return h
}

// At party walls the interpolated contour occasionally follows one side
// of a neighbouring tower, then returns along the same lot boundary. A
// long, very thin strip cannot carry the occupied floors that a 10–40 m
// rise implies. Retain real rooftop plant, trusses and industrial stacks.
function adjacentReturn(walls,h,p){
  if(h<6.07||p.special||p.kind===6||p.kind===11||p.kind===13)return false
  const x=walls[0].x,z=walls[0].z
  let perimeter=0,area2=0
  for(const e of walls){
    perimeter+=e.w
    area2+=(e.x-x)*(e.v-z)-(e.z-z)*(e.u-x)
  }
  if(perimeter<31.2)return false
  const depth=Math.abs(area2)/perimeter
  // On a very tall return allow for the extra metre at rounded corners.
  return depth<1.245||h>34&&perimeter>94&&depth<2.171
}

// A pair of survey cuts often share a wall. A point on that wall can
// be outside in the ray test, and collinear points can outvote all the
// inboard corners. Repeating the glass from the podium to the setback
// would leave two incompatible window grids on the same plane.
function sharedWall(walls,lower){
  let common=0
  for(const e of walls)for(const q of lower){
    if(e.nx*q.nx+e.nz*q.nz<.999999999)continue
    const x=e.x-q.x,z=e.z-q.z
    if(Math.abs(x*q.nx+z*q.nz)>.0001)continue
    const a=x*q.nz-z*q.nx
    common+=Math.max(0,Math.min(a+e.w,q.w)-Math.max(a,0))
    if(common>=2.61)return true
  }
  return false
}

function onDeck(walls,lower){
  if(!sharedWall(walls,lower.walls))return false
  // Check every edge including long chords across concave setbacks.
  // The two independently simplified 1 m contours may disagree by a
  // fraction of a cell. Reject projecting wings and separate towers.
  let span=0,over=0
  for(const e of walls){
    span+=e.w
    const n=Math.ceil(e.w/.37)
    for(let j=0;j<=n;j++){
      const x=e.x+(e.u-e.x)*j/n,z=e.z+(e.v-e.z)*j/n
      if(within(lower.path,x,z))continue
      let nearest=Infinity
      for(const q of lower.walls){
        const dx=x-q.x,dz=z-q.z,t=Math.min(q.w,Math.max(0,dx*q.nz-dz*q.nx))
        nearest=Math.min(nearest,(dx-t*q.nz)**2+(dz+t*q.nx)**2)
      }
      if(nearest>.81**2)return false
      if(nearest>1e-8)over+=e.w/n*(j===0||j===n?.5:1)
    }
  }
  return over<span*.42
}

// Close the small overhang where a simplified chord runs outside its
// support. The gap to the roof is the same 47 mm as the wall return.
export function towerSoffit(b,layer,base){
  if(!layer.shared)return
  const {ring,start}=layer
  const triangles=ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[])
  const points=ring.map(([x,z])=>[x,base+start-.047,z])
  for(const [a,c,d] of triangles)b.face('paint',0x85837e,points[a],points[c],points[d])
}

// Several towers can share one podium. Each upper contour rests on the
// tallest lower contour that encloses the majority of its vertices.
export function upperFloors(s,p,wall,levels){
  const tiers=profiles[p.special]||levels.map(([rise,path])=>({h:rise*.1,ring:corners(path,s)}))
  const out=[]
  for(const {h,ring} of tiers){
    const walls=edges(ring)
    if(walls.length<3||h<=wall+.2||adjacentReturn(walls,h-wall,p))continue
    let start=wall
    for(const other of out){
      if(other.h>=h-.1||other.h<=start)continue
      let count=0
      for(const q of ring)if(within(other.path,q[0],q[1]))count++
      if(count*2>=ring.length)start=other.h
    }
    const prior=start
    if(p.height>22&&!p.special)for(const lower of out){
      if(lower.h<=start||lower.h>h-1.86||!onDeck(walls,lower))continue
      start=lower.h
    }
    const rows=Math.max(1,Math.round((h-start)/(p.storey||(p.residential?3.084:3.563))))
    out.push({path:ring.flat(),ring,walls,start,h,rows,shared:start>prior})
  }
  return out
}
const curvedGlass={form:1,body:0x465962,trim:0xaeb5b6,tint:0x3f5158}
export function towerSide(p,e){
  if(p.special==='halo'&&e.cz< -1079&&e.nx*.22+e.nz*.98<.02)return {...p,...curvedGlass}
  return p
}

// Full-height glass slots interrupt the ribbon windows on each of
// 188 Quay Street's broad faces. Cut the wall into bays so a distant
// depth buffer never has to resolve two surfaces centimetres apart.
export function separated(e,p){
  if(p.special!=='quay'||e.w<33)return
  const parts=[],cuts=[0,.286,.314,.686,.714,1]
  const dx=e.u-e.x,dz=e.v-e.z
  for(let i=0;i<5;i++){
    const a=cuts[i],c=cuts[i+1]
    const x=e.x+dx*a,z=e.z+dz*a,u=e.x+dx*c,v=e.z+dz*c,w=e.w*(c-a)
    const material=i===2?{...p,form:0,body:0x384951,trim:0x586065,tint:0x2c4856}:
      i===1||i===3?{...p,form:10,body:0xdadbd3}:p
    parts.push({edge:{...e,x,z,u,v,cx:(x+u)*.5,cz:(z+v)*.5,w},material,offset:(a+c-1)*.5*e.w})
  }
  return parts
}

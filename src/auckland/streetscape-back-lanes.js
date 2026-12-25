// Several properties can share one long driveway. Keep the garage bays,
// side openings, apron and dropped kerb on one survey registration. See
// scripts/auckland/back-lanes.md for the measurement and limitations.
import parcels from './streetscape-parcel-lanes.js'
import {rebuiltCourtStamp} from './streetscape-rebuilt-courts.js'
import {meetStreet} from './streetscape-yard-survey.js'

const sheets={
  '-7_6':[{
    // A crescent driveway around a grass island, with the wider
    // crossover on the western side. The eastern lane is mapped.
    owners:[3719386,3719387],street:1562120470,
    limits:[5963,3515,6246,3795],stamp:480273065,guides:2170643213,
    frame:[-7778.35,7560.2,.9470658794,.3210392812],
    aprons:[
      [-6.06,-7.79,-6.16,1.14,3.037,2,
        [[-8.08,-7.941],[-3.304,-7.723],[-3.122,.447],[-9.174,.963]]],
      [-11.08,-.251,-7.99,-.231,1.222,2],
      [-15.86,6.5,-13.86,2.86,2.325,2,
        [[-17.052,6.73],[-14.28,6.94],[-11.818,3.829],[-14.49,1.86]]],
      [-13.92,3.3,-8.46,1.065,2.281,2,
        [[-14.717,2.08],[-11.994,4.012],[-8.595,2.587],[-8.157,-1.099]]],
      [-8.85,1.29,-2.17,2.29,2.345,1,
        [[-9.036,.071],[-8.94,2.651],[-3.746,3.344],[-1.632,.026]]],
      [-3.816,1.83,-.171,3.991,2.813,1,
        [[-3.962,3.376],[-1.557,5.977],[1.428,2.281],[-1.976,.014]]],
      [-1.98,1.306,2.303,1.981,2.458,1,
        [[-2.164,.014],[-1.907,2.19],[2.24,3.862],[2.412,.019]]],
      [.23,4.1,-.279,9.38,2.108,1,
        [[-1.682,5.693],[-1.16,9.66],[1.508,9.803],[1.503,2.157]]],
      [-.241,9.521,2.733,10.315,1.821,1,
        [[-1.199,9.423],[-.551,11.348],[2.786,10.233],[2.529,8.921]]]
    ],
    mouths:[[-15.714,6.638,-16.11,15.82,1.397,2]]
  }],
  '3_9':[{
    // Offset tracks lead below a low cover to a wider parking area.
    owners:[4121023,4121025],street:150585351,
    limits:[512,1950,892,2148],stamp:3883648655,guides:192476465,
    frame:[3658,11006.15,-.2687989678,-.9631963013],
    aprons:[
      [-2.551,.187,-2.61,8.978,2.411,2],
      [-.436,2.55,5.899,2.48,3.245,2,
        [[-.636,.013],[5.921,.003],[5.891,4.376],[-.474,5.638]]],
      [4.86,-1.472,4.86,.449,1.395,2],
      [2.932,.132,2.902,5.62,3.851,2,
        [[-.723,3.866],[5.777,3.718],[4.787,5.116],[-.531,7.546]]]
    ],
    mouths:[[-2.61,8.557,-2.47,29.586,2.221,2]]
  }],
  '10_15':[{
    // Two adjacent drives on Rogers Road. This one bends through
    // the gate into the older yard. Keep the marked route beside it.
    owners:[4174433,4174434],street:150718748,
    limits:[6690,10316,7440,10610],stamp:2047756666,guides:257753449,
    frame:[12731.75,19053,.9369802048,-.3493824492],
    aprons:[
      [.08,-.172,.08,-14.63,2.907,2],
      [3.664,-8.132,3.664,-11.057,.811,2],
      [4.203,-10.42,9.907,-10.597,2.095,2,
        [[4.027,-8.539],[8.958,-8.958],[10.159,-12.619],[4.026,-12.372]]],
      [2.837,-11.817,8.291,-11.99,1.154,2],
      [5.794,-12.759,5.794,-18.969,2.97,2,
        [[8.607,-12.513],[8.372,-18.965],[2.77,-18.792],[2.77,-12.373]]],
      [-.194,-14.355,-.294,-18.594,4.021,2,
        [[-4.022,-14.134],[-4.203,-18.565],[3.023,-18.817],[3.026,-14.371]]],
      [-4.875,-16.975,-3.84,-17.011,1.468,2]
    ],
    mouths:[[-4.626,-17.005,-50.9,-15.385,1.337,2]]
  },{
    // Wheel strips turn into a forecourt beside the angled house.
    owners:[4173994],street:150718748,
    limits:[6764,10472,7055,10650],stamp:648712799,guides:379234862,
    frame:[12731.75,19053,.9369802048,-.3493824492],
    aprons:[
      [-33.279,-5.546,-36.937,-11.647,3.426,1,
        [[-35.698,-4.154],[-30.738,-7.071],[-33.746,-11.918],[-39.732,-11.644]]],
      [-27.447,-12.894,-45.254,-12.299,1.075,1]
    ],
    wheelGate:[1,.15,17.28,.474],
    mouths:[[-44.938,-12.771,-50.9,-12.572,1.588,1]]
  }],
  '-6_2':[{
    owners:[3704152,3705725,3705291,3705726],street:29171583,
    limits:[7430,9070,7770,9640],stamp:423892776,
    // Orthogonal W across, T down the lane towards the street.
    frame:[-6433.25,3319.8,.9,.435],
    // Measured ends, half width, tone, optional clipped slab, plan ID
    // only where a bay must face this particular end of the apron.
    aprons:[
      [-2.093,-7.318,2.75,-8.24,3.34,2,
        [[-2.67,-9.82],[-1.68,-4.72],[2.98,-4.94],[2.81,-8.76]],3704152],
      [6.22,14.48,6.28,18.84,2.22,2,
        [[4.18,14.48],[8.11,14.39],[7.84,18.96],[4.19,21.29]]],
      [2.93,19.66,4.69,19.66,1.51,2],
      [3.393,20.93,3.393,25.55,.462,2],
      [4.28,21.84,4.28,26.65,1.42,2,
        [[2.99,21.77],[3.75,21.77],[5.67,25.27],[2.99,25.27]]],
      [-.704,18.12,-.704,22.39,.765,1]
    ],
    // Adjoining longitudinal pours meet the angled kerb separately.
    mouths:[[1.516,-5.24,1.516,42,1.499,2],
      [4.304,25.16,4.304,43,1.323,2],[-1.117,22.1,-1.117,41,1.164,1]]
  }]
}

for(const [key,records] of Object.entries(parcels)){
  sheets[key]=sheets[key]?sheets[key].concat(records):records
}

// Only the parcel chords inside the survey window affect a measured
// passage. Ignore the order of recording and changes on unrelated lots.
export function laneParcels(s,limits){
  const bytes=s.parcels
  if(!bytes||bytes.length%10)return
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const [a,b,c,d]=limits.map(v=>v*2),parts=[]
  for(let k=0;k<bytes.length;k+=10){
    const x=view.getInt16(k,true),z=view.getInt16(k+2,true)
    const u=view.getInt16(k+4,true),v=view.getInt16(k+6,true)
    if(Math.max(x,u)<a||Math.min(x,u)>c||Math.max(z,v)<b||Math.min(z,v)>d)continue
    parts.push([x,z,u,v,view.getUint16(k+8,true)])
  }
  let h=2166136261
  for(const row of parts.sort())for(const v of row)h=Math.imul(h^v,16777619)
  return h>>>0
}

export function registeredLane(world,s,q){
  if(q.guides!=null&&laneParcels(s,q.limits)!==q.guides)return
  if(rebuiltCourtStamp(s,q.owners,[q.limits],q.street)!==q.stamp)return
  const [x,z,u,v]=q.frame,L=Math.hypot(u,v),c=u/L,h=v/L
  const point=(w,t)=>[x+c*w-h*t,z+h*w+c*t]
  const run=([a,b,d,e,half,driveTone,corners,bay])=>{
    const [ax,az]=point(a,b),[bx,bz]=point(d,e)
    const slab=corners?.map(p=>point(...p))
    return {ax,az,bx,bz,half,driveTone,bay,slab,backLane:q.owners[0],
      enclosed:true,observed:true,drive:true,fullPaving:true}
  }
  // These long sides follow rather than cross the two boundaries. A
  // blanket path buffer would erase the two surviving lengths of fence.
  const paths=q.aprons.map(row=>({...run(row),joined:true,slot:true}))
  // A measured pair of tracks can cross an inferred front boundary.
  // Reserve just that width. The solid crossing beyond the opening
  // can be wider where two adjacent drives meet the public footway.
  if(q.wheelGate){
    const [index,...grassCentre]=q.wheelGate
    Object.assign(paths[index],{grassCentre,enclosed:false,fullPaving:false})
  }
  for(const mouth of q.mouths){
    const p=run(mouth)
    if(!meetStreet(world,p))return
    const hit=world.roadAt(p.bx,p.bz,2,r=>r.id===q.street&&!(r.flags&86)&&r.flags&128)
    if(!hit)return
    paths.push(p)
  }
  return paths
}

const bays=new Set()
for(const sites of Object.values(sheets))for(const site of sites){
  for(const row of site.aprons)if(row[7])bays.add(row[7])
}
export function backLaneBay(world,m){
  if(bays.has(m.id))return backLanes(world,m.s).find(p=>p.bay===m.id)
}

const cache=new WeakMap(),empty=[]
export function backLanes(world,s){
  let paths=cache.get(s)
  if(paths)return paths
  const rows=sheets[s.i+'_'+s.j]
  paths=rows?rows.flatMap(q=>registeredLane(world,s,q)||empty):empty
  cache.set(s,paths)
  return paths
}

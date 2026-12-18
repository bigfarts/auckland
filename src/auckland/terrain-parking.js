// Four multi-level parking areas in central Auckland. Stations run
// parallel to the parking aisles, with positive offset on the left.
// Heights and edges from LINZ Auckland 2024 BA32_1000_3602, 3603,
// 3605 and 3703. These breaklines preserve the original drive grades
// on each side of a wall, including the service lane under Cook St.
import {headwall,ease} from './terrain-headwall.js'
import {campbellBanks,campbellPosts} from './terrain-campbell.js'
import {datum,edge} from './contours.js'

function frame(x,z,dx,dz,origin=0){
  const l=Math.hypot(dx,dz),c=dx/l,s=dz/l
  return {x,z,c,s,yaw:Math.atan2(-s,c),
    point:(u,v)=>[x+(u-origin)*c+v*s,z+(u-origin)*s-v*c],
    along:(X,Z)=>(X-x)*c+(Z-z)*s+origin,
    left:(X,Z)=>(X-x)*s-(Z-z)*c}
}
export const cook=frame(669.6,-639,27,9.6)
export const elliott=frame(1260,-723.3,22.05,-55.45,69.74356)
export const aotea=frame(1042.8,-462.6,1.4,-4)
// Two historic parcel boundaries cross the unobstructed service lane,
// parallel parking and wooded bank behind the Aotea Centre.
export function aoteaParcel(x,z){
  if(x<1034||x>1068||z< -503||z> -465)return false
  const u=aotea.along(x,z)
  return Math.abs(u-6.6)<.4||Math.abs(u-35.1)<1.2
}
const teTaou=frame(2291.1,-859.3,5.78,-2.2)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))

const bySheet=[[],[]]
const grid=new Map()
const key=(x,z)=>Math.floor(x/16)*256+Math.floor(z/16)
function wall(frame,points,options={}){
  const sheet=bySheet[frame.x<1200?0:1]
  headwall(e=>{
    e.parking=true
    e.frontage=!!options.frontage
    if(options.joint||options.open?.(frame.left(e.a.x,e.a.z))){
      e.spec='deckJoint'
      e.guard=false
    }
    if(options.rim?.(frame.left(e.a.x,e.a.z)))e.guard=false
    const top=options.top??3.56,bottom=options.bottom??3.61
    e.top=top
    e.bottom=bottom
    sheet.push(e)
    const {a,b}=e,r=Math.max(top,bottom)
    for(let x=Math.floor((Math.min(a.x,b.x)-r)/16);x<=Math.floor((Math.max(a.x,b.x)+r)/16);x++){
      for(let z=Math.floor((Math.min(a.z,b.z)-r)/16);z<=Math.floor((Math.max(a.z,b.z)+r)/16);z++){
        const k=x*256+z
        if(!grid.has(k))grid.set(k,[])
        grid.get(k).push(e)
      }
    }
  },points.map(([u,v,...h])=>[...frame.point(u,v),...h]),options.rail!==false&&!options.joint)
}

// Cook Street. The high pavement runs continuously along the top of
// the south wall. A narrow gap in its rail admits the vehicle bridge.
wall(cook,[
  [-56.8,-.092,18.47,18.37,0],[-53.41,-.161,18.403,16.97],
  [-50.19,-.25,18.354,14.736],[-43,-.391,18.235,14.238],
  [-35.4,-.529,18.166,13.943],[-29,-.639,18.124,13.638],
  [-24,-.73,18.202,13.372],[-19,-.83,18.32,12.906],
  [-14,-.916,18.462,12.856],[-8,-1.02,18.733,12.836],
  [-3,-1.111,18.987,12.81],[2,-1.21,19.253,12.861],
  [6.908,-1.302,19.497,13.075]
],{top:6.913,bottom:4.251,frontage:true})
wall(cook,[[6.908,-1.302,19.497,13.075],[15.081,-1.455,19.964,13.938]],
  {joint:true,bottom:4.069})
wall(cook,[
  [15.081,-1.455,19.964,13.938],[22,-1.594,20.539,14.629],
  [30,-1.745,21.444,15.524],[38,-1.899,22.478,16.49],
  [45,-2.04,23.291,17.231],[51,-2.159,24.046,17.715],
  [57.91,-2.298,24.858,17.865],[59.18,-2.323,25.017,19.605],
  [65,-2.427,25.691,19.603],[71.975,-2.557,26.564,19.663],
  [73.23,-2.581,26.731,21.552],[83.314,-2.782,28.065,21.731],
  [87.48,-2.866,28.588,22.238],[90.171,-2.931,28.847,27.452,0]
],{top:5.847,bottom:4.852,frontage:true})

// West wall of the upper depot. Its lower, covered tenancies end on
// the same vertical face as the car park above. Two openings in the
// railing lead to the south stairs and the spiral tower.
wall(cook,[
  [7.043,6.546,19.088,13.04],[7.145,11.94,18.698,13.03],
  [7.447,19.45,18.297,12.989],[7.693,25.48,17.946,12.975],
  [7.821,29.4,17.815,12.96],[7.874,31.217,17.796,12.956],
  [8.02,37.647,17.796,12.945],[8.518,59.6,17.795,12.907],
  [9.25,90.28,17.806,12.824],[10.082,125.98,17.807,12.774],
  [10.763,154.734,17.808,12.833],[10.803,156.492,17.804,12.847],
  [11.064,169.17,17.781,12.939],
  [11.199,175.051,17.785,13.108],[16.73,174.987,17.841,15.019],
  [27.64,174.736,18.058,16.54],[37.81,174.49,18.23,17.619],
  [42.29,174.369,18.288,18.241,0]
],{top:3.482,bottom:4.041,open:v=>v>29.39&&v<37.64||Math.abs(v-154.734)<.01,
  rim:v=>v>37.64&&v<175.02})
wall(cook,[
  [15.242,6.415,19.521,13.872],[7.043,6.546,19.088,13.04]
],{joint:true,bottom:3.581})
wall(cook,[
  [15.85,22.5,18.24,18.17,0],[15.728,19.876,18.44,17.373],
  [15.466,15.94,18.752,16.403],[15.334,11.57,19.141,15.424],
  [15.242,6.415,19.521,13.872]
],{top:2.791,bottom:2.11})
wall(cook,[
  [58.826,-1.376,19.615,17.866,0],[58.844,.44,19.613,17.782],
  [59.239,16.76,19.51,17.763],[59.496,29.91,19.364,17.903],
  [59.53,32.9,18.245,18.086,0]
])
wall(cook,[
  [72.106,-1.969,21.58,19.62,0],[72.193,.462,21.574,19.607],
  [72.531,14.19,21.488,19.579],[72.883,28.756,21.442,19.386],
  [72.98,32.67,20.012,19.649,0]
])

// Mayoral Drive back of house. The strip beside the retaining wall
// carries parallel parking, then widens to receive service vehicles.
wall(aotea,[
  [46.531,4.118,24.637,16.894,0],[44.136,4.111,24.23,16.914],
  [38.17,4.106,23.91,16.949],[32.224,4.122,23.878,17.081],
  [26.24,4.024,24.143,17.471],[22.804,.475,23.96,17.74],
  [21.94,.344,24.002,17.841],[17.44,.339,24.11,18.302],
  [11.37,.393,24.42,18.927],[8.25,.437,24.802,19.326],
  [4.28,.456,25.463,19.988],[.102,.393,26.045,20.765],
  [-4.128,.294,26.68,21.441],[-8.43,-.839,27.115,22.61],
  [-13.121,-3.319,27.48,23.025],[-18.104,-6.034,27.394,24.924],
  [-22.8,-8.248,27.077,26.487,0]
],{rail:false,top:2.9,bottom:3.102})

// Te Taou Crescent borders the lower passenger court at the station.
// OSM's two lines meet at a dogleg. Keep the road-side walk above.
wall(teTaou,[
  [-27.27,-3.317,3.046,2.887,0],[-22.314,-3.345,3.275,2.792],
  [-14.471,-3.359,3.712,2.754],[-6.28,-3.314,4.164,2.736],
  [4.22,-3.191,4.712,2.664],[14.56,-3.099,5.201,2.579],
  [26.116,-3.022,5.716,2.543],[28.471,-3.124,5.761,2.546],
  [30.849,-5.329,5.801,2.576],[39.942,-5.324,6.086,2.461],
  [44.918,-5.19,6.266,2.382],[47.552,-5.11,6.421,2.376,0]
],{top:2.749,bottom:2.932})

// Elliott Street west of Darby Street. Two open parking areas are
// separated by a planted retaining slope. The single connecting ramp
// climbs along the northern edge and rounds the eastern end of the wall.
wall(elliott,[
  [181.112,22.365,14.613,14.33,0],[180.958,27.184,15.457,14.307],
  [180.621,32.89,16.418,14.229],[180.377,38.933,17.409,14.067],
  [180.116,44.475,18.134,13.962],[179.805,51.811,18.613,14.133],
  [179.37,53.36,18.791,14.177],[177.743,54.035,18.847,14.218],
  [172.22,54.014,18.89,14.157],[160.046,53.643,18.754,14.08],
  [158.636,53.062,18.685,14.334],[155.386,51.713,18.398,14.687],
  [151.091,50.177,18.221,14.722],[144.27,49.728,18.162,14.624],
  [136.63,49.619,18.121,14.477],[129.07,49.429,18.207,14.337],
  [122.759,49.238,18.408,14.273],[121.534,49.19,18.667,14.369,0]
],{top:2.663,bottom:3.661})
wall(elliott,[
  [192.061,13.871,15.569,14.481,0],[191.285,22.543,16.893,14.943],
  [190.064,31.753,17.654,16.61],[188.779,39.248,18.273,17.622],
  [187.005,47.488,19.312,18.441],[185.722,55.131,20.376,18.954],
  [184.515,61.767,21.37,19.319],[181.367,64.721,21.615,19.368],
  [178.764,67.146,22.046,19.428],[176.59,72.427,23.064,19.497],
  [174.03,73.635,23.118,19.477],
  [168.059,73.644,22.532,19.411],[158.84,73.71,21.405,19.291],
  [150.046,73.686,20.587,19.204],[145.071,73.544,20.302,19.149],
  [143.711,72.468,20.224,19.078],[137.647,72.251,20.142,19.074],
  [136.077,72.196,20.051,19.372,0]
],{top:1.847,bottom:2.427})
wall(elliott,[
  [131.153,72.239,20.013,19.75,0],[129.386,72.197,20.034,19.163],
  [124.233,72.152,20.137,19.19],[122.41,72.073,20.199,19.31,0]
],{top:1.713,bottom:2.261})
wall(elliott,[
  [175.533,79.685,23.408,23.292,0],[166.162,79.49,23.435,22.317],
  [157.583,79.238,23.475,21.384],[145.577,78.945,23.534,20.319],
  [132.694,78.613,23.655,19.948],[122.754,78.33,23.861,19.94],
  [120.679,78.201,24.251,20.012,0]
],{top:2.76,bottom:2.332})

// The OSM lines persist in the ground survey. Replace those sections
// only, preserving every adjacent wall and its original measured ends.
export function parkingLine(s,p){
  const X=s.x+p[0]*.1,Z=s.z+p[1]*.1
  if(s.i===0)return Math.abs(X-1042.8)<.02&&Math.abs(Z+462.6)<.02
  return Math.abs(X-1407.5)<.02&&Math.abs(Z+444.1)<.02||
    Math.abs(X-1219.2)<.02&&Math.abs(Z+820.8)<.02||
    Math.abs(X-2332.7)<.02&&Math.abs(Z+869.7)<.02||
    Math.abs(X-1205.6)<.02&&Math.abs(Z+801.4)<.02
}

export function parkingBanks(s,put){
  if(s.i===1)campbellBanks(put)
  for(const e of bySheet[s.i])put(e)
}

// The two adjoining walls at a corner share their end coordinates.
// Preserve the elevation from the closer of the two actual faces.
function faceAt(x,z,h,limit){
  const near=grid.get(key(x,z))
  if(!near)return h
  let best=limit*limit,target=h
  for(const e of near){
    const {a,b,dx,dz,len}=e
    const rx=x-a.x,rz=z-a.z
    const t=clamp((rx*dx+rz*dz)/(len*len))
    const d=(rx-dx*t)**2+(rz-dz*t)**2
    if(d>=best)continue
    const upper=rx*e.nx+rz*e.nz>=0
    const reach=upper?e.top:e.bottom
    if(d>=reach*reach)continue
    const core=e.frontage?reach*.724:1.061
    const w=ease((reach-Math.sqrt(d))/(reach-core))*mix(a.strength,b.strength,t)
    const y=upper?mix(a.hi,b.hi,t):mix(a.lo,b.lo,t)
    target=mix(h,y,w)
    best=d
  }
  return target
}

// Correct the original metre posts once at survey decode. Workers
// receiving the integrated Int16Array retain those exact same posts.
// Leave all other sheets and all page borders unchanged.
export function parkingGrades(i,mesh){
  const step=mesh.length===edge*edge?1:2
  const width=1200/step+1
  if(i===1)campbellPosts(mesh,width,step)
  for(const id of grid.keys()){
    const xi=Math.ceil(id/256),z0=(id-xi*256)*16,x0=xi*16
    if(x0<i*1200||x0>=(i+1)*1200)continue
    for(let z=z0;z<z0+16;z+=step)for(let x=x0;x<x0+16;x+=step){
      if(x===i*1200)continue
      const k=(x-i*1200+(z+1200)*width)/step
      const h=step===1?mesh[k]/64+datum:mesh[k]
      let y=faceAt(x,z,h,7)
      if(!i&&x>664&&x<695&&z> -651&&z< -624){
        const u=cook.along(x,z),v=cook.left(x,z)
        // Keep the through lane beneath the short driveway bridge.
        if(u>5&&u<18&&v> -1.095&&v<6.266){
          const w=ease((u-5)/1.74)*ease((18-u)/2.83)
          y=mix(y,13.399+(u-11)*.097,w)
        }
      }
      if(!i&&x>718&&x<741&&z> -794&&z< -773){
        // The return at the foot of the open steel tower is a mix of
        // stair and planter. Retain the level path under its west door.
        const u=cook.along(x,z),v=cook.left(x,z)
        const w=ease((6.74-Math.abs(v-156.59))/3.048)*ease((u-2.59)/1.83)*ease((10.41-u)/1.307)
        if(w)y=mix(y,12.659+(u-4)*.018,w)
        // On top, bridge interpolation on the lower walk must not
        // introduce a dip where the two paths pass over one another.
        if(u>11.341&&u<17.8&&v>149.34&&v<164.31){
          const t=ease((7.43-Math.abs(v-156.84))/1.863)*ease((17.8-u)/1.63)
          y=mix(y,17.813+(u-11.34)*.014,t)
        }
      }
      if(!i&&x>678&&x<705&&z> -692&&z< -649){
        const u=cook.along(x,z),v=cook.left(x,z)
        // Remove the residual canopy return under the overlapping
        // glass roofs. Continue the transverse fall to the driveway.
        if(u<7.603&&u>.284&&v>27.77&&v<52.31){
          const t=ease((v-27.77)/2.925)*ease((52.31-v)/3.5)*ease((u-.284)/1.97)
          y=mix(y,12.933+(u-7.38)*.038+(.0034*(41-v)),t)
        }
        if(u>8.693&&u<14.285&&v>25.2&&v<38.42){
          const t=ease((v-25.2)/2.536)*ease((38.42-v)/3.25)*ease((14.285-u)/1.43)
          y=mix(y,17.817+(u-8.69)*.018+Math.max(0,29.7-v)*.017,t)
        }
      }
      if(y!==h)mesh[k]=step===1?Math.round((y-datum)*64):y
    }
  }
}

// A stall ending near a lip must sample its own side of the split
// triangle. Ordinary lots use the unaltered height interpolation.
export const parkingLip=(x,z,h)=>faceAt(x,z,h,1.34)

// Class 17 records span 8.1 m between the kerbs, with a crossfall
// inherited from Cook Street. The .08 difference registers the road's
// .052 m wearing surface to the elevated .132 m forecourt skin.
export function cookBridge(route,points){
  route.half=4.061
  route.crossfall=.055
  for(const [i,p] of points.entries()){
    const t=i/(points.length-1)
    const [x,z]=cook.point(mix(11.143,10.971,t),mix(6.846,-1.794,t))
    p.x=x
    p.z=z
    p.y=mix(19.351,19.839,t)+.056*t*(1-t)
  }
}

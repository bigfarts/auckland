// Central shared streets contain trees and grates inside the nominal
// carriageway. Register the crowns with the same axes as the sett paving.
// LINZ Auckland 2024 BA32_1000_3603/3604 and OSM tree points. Each row
// contains station, lateral offset, height, crown radii and visual form.
// Species are approximations, except the documented Darby Street nīkau.
import {lowerDeck} from './architecture-lower-deck-plan.js'
import {sharedPaving} from './architecture-public-shared.js'
import {hash,jitterSeed} from './world.js'

const rows=[
  ['Elliott',[
    [6.6,-3.34,12.26,4.88,3.73,'broad'],
    // At the Wellesley end a continuous crown spans both sides.
    // The second stem stands outside the Stables and leans east.
    [7.141,2.792,12.337,6.371,2.871,'lime',.962],
    [37.62,3.39,11.9,5.41,3.1,'lime'],
    [50.14,3.43,12.49,5.917,3.14,'plane'],
    [56.94,3.39,12.68,5.94,3.11,'lime'],
    [69.01,3.37,11.72,5.007,3.13,'lime'],
    [89.1,-4.57,12.87,4.3,3.31,'plane'],
    [107.13,-4.18,13.04,5.11,3.33,'lime'],
    [121.14,-3.99,12.52,4.74,3.39,'plane'],
    [135.01,-4.55,12.94,5.51,3.34,'lime'],
    [149.38,-4.4,11.8,4.57,3.32,'lime'],
    [166.118,4.514,7.98,3.767,2.1,'plane'],
    [176.98,4.758,8.24,3.98,2.316,'plane'],
    [185.54,4.816,8.88,4.28,2.11,'lime'],
    [188.04,-3.34,11.47,5.344,3.103,'broad']
  ]],
  ['Darby',[
    [17.67,-2.49,5.502,1.88,1.64,'nikau'],
    [55.06,-2.388,4.917,1.887,1.711,'nikau'],
    [59.48,-2.363,4.729,1.781,1.692,'nikau'],
    [64.195,-2.337,5.016,1.944,1.886,'nikau']
  ]],
  ['Federal',[
    [13.83,-3.381,7.059,3.648,2.967,'plane'],
    [21.72,-3.426,7.933,3.59,2.728,'lime'],
    [30.57,-3.71,8.63,3.73,2.924,'plane'],
    [117.79,-4.25,10.739,4.11,3.901,'broad'],
    [125.62,-4.19,9.323,3.693,3.26,'broad'],
    [133.96,-3.93,6.804,2.943,2.38,'verge'],
    [147.53,-4.49,4.047,2.1,1.808,'verge'],
    [163.33,-3.88,5.401,2.54,2.12,'verge'],
    [173.75,-3.93,11.71,4.745,3.93,'broad'],
    [182.29,-4.27,9.816,4.056,3.45,'plane']
  ]],
  ['Federal South',[
    [11.54,2.81,6.6,2.28,1.934,'verge'],
    [13.77,-3.56,4.542,1.293,1.572,'verge'],
    [15.3,-3.72,4.31,1.113,1.421,'verge'],
    [32.05,3.02,5.161,1.684,1.528,'verge'],
    [43.1,3,6.314,2.134,1.627,'verge'],
    [54.4,2.93,6.16,2.208,1.777,'verge'],
    [70.92,3.17,5.349,1.969,1.623,'verge'],
    [82.2,3.31,5.562,1.871,1.573,'verge'],
    [94.97,2.89,6.264,2.153,1.792,'verge'],
    [107.88,2.94,5.733,2.017,1.766,'verge'],
    [118.7,3.01,5.182,1.837,1.536,'verge'],
    [130.49,3.07,13.492,4.503,4.004,'broad'],
    [135.91,3.29,15.96,5.919,4.499,'broad']
  ]],
  ['Fort',[
    [2.05,-6,9.213,3.212,3.818,'broad'],
    [14.5,-5.72,9.816,4.161,3.891,'broad'],
    [26.02,-5.31,7.12,2.958,2.629,'broad'],
    [38.38,-5.9,6.421,2.799,2.664,'verge'],
    [60.83,-5.74,13.245,5.613,5.039,'rock'],
    [73.86,-6.03,9.74,3.497,3.136,'broad'],
    [86.22,-7.45,8.822,3.114,2.982,'broad']
  ]],
  ['Fort East',[
    [5.86,3.382,13.421,5.723,4.493,'broad'],
    [24.93,-6.16,11.394,4.157,3.816,'broad'],
    [55.73,-5.56,8.769,3.121,2.976,'broad'],
    [85.6,-5.19,7.629,2.892,2.932,'broad'],
    [100.08,-4.99,6.714,2.498,2.214,'verge'],
    [110.24,-4.39,3.224,1.141,1.131,'verge'],
    [125.95,-3.56,8.159,3.114,2.745,'broad'],
    [139.63,-4.14,9.477,3.287,2.953,'broad'],
    [151.37,5.18,8.32,3.494,3.176,'broad'],
    [152.57,-3.527,9.152,3.745,3.142,'broad']
  ]]
]

// These peak keys are the existing broad survey returns that were on
// the shared paving. Each now has its own fitted grate and tree below.
// Keep unrelated frontage, courtyard and building plantings intact.
const replaced=new Set([
  585895547,1194951237,1226325718,3849851692,3692066706,
  3811323249,4209573160,2897835198,1353210376,1207875317,
  1821455658,4189069123,2621187899,
  // Three high-vegetation returns in the covered Fort Street car park.
  1157320505,1751861796,4258076912
])
export const onSharedStreet=t=>t.x>999&&t.x<1830&&t.z< -544&&t.z> -1191&&replaced.has(t.key)

function frame(name,u,v){
  const axes=sharedPaving.filter(s=>s.name===name)
  const s=axes.find(s=>u<s.origin+s.length)||axes.at(-1)
  const t=u-s.origin
  return {x:s.x+s.tx*t+s.tz*v,z:s.z+s.tz*t-s.tx*v,yaw:Math.atan2(-s.tz,s.tx)}
}

export const sharedTrees=rows.flatMap(([street,trees])=>trees.map(([u,v,h,rx,rz,form,lean])=>{
  const {x,z,yaw}=frame(street,u,v)
  const key=hash(x,z,99308),rand=jitterSeed(key)
  const palm=form==='nikau'
  const pit=palm?.858:h>10.2?1.414:h>7.75?1.242:1.084
  const radial=Math.min(.123*h,.237)
  return {x,z,h,rx,rz,form,key,street,reference:true,beside:true,
    dx:lean?lean*Math.sin(yaw):rand(-radial,radial),
    dz:lean?lean*Math.cos(yaw):rand(-radial,radial),
    yaw:yaw+(key&1?Math.PI:0),light:rand(7.915,9.946),pit,
    kind:palm?4:1,raised:!palm}
}))

// Between the two paved sections of Fort Street the footpath and
// carriageway have separate alignments. Use the six OSM tree points
// and their 2024 laser returns. Near Gore the measured crowns sit
// on the kerb side of the mapped walk. Ranges in lower-decks.md.
// X, Z, surveyed top, two radii, lean X, lean Z, form, tip factor.
// The tallest branch extends beyond the nominal growth scaffold.
const fort=[
  [1609.8,-1128.7,13.06,3.98,2.64,-.06,-1.04,'broad',.928],
  [1629,-1122.87,6.35,.93,.76,-.16,-.75,'verge',.98],
  [1641.1,-1119,10.82,2.48,1.68,-.43,-.74,'broad',.928],
  [1651.7,-1117.39,11.85,3.54,2.28,-.05,.35,'broad',.928],
  [1668.54,-1116.03,13.58,3.94,2.71,-.54,-.17,'broad',.97],
  [1687.15,-1117.74,8.64,1.36,1.42,.32,-.74,'verge',.947]
]
function* fortTrees(site,r){
  const b=site.block
  if(b.cx+r<1609||b.cx-r>1688||b.cz-r> -1115||b.cz+r< -1129)return
  if(!site.world.tiles.get('1_-1')?.b.some(q=>q[0]===3973360&&lowerDeck(q)))return
  for(const [x,z,top,rx,rz,dx,dz,form,tip] of fort){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const y=b.ground(x,z),key=hash(x,z,99308)
    const tree={x,z,y,h:(top-y)*tip,rx,rz,dx,dz,form,key,street:'Fort Street',
      reference:true,beside:true,raised:true,kind:1,light:8.73,
      yaw:(x<1660?-.299:.116)+(key&1?Math.PI:0),pit:rx>3?1.22:.91}
    site.reserve(tree)
    yield tree
  }
}

export function* streetGrates(site,r){
  const b=site.block
  if(b.cx+r<999||b.cx-r>1830||b.cz-r> -544||b.cz+r< -1191)return
  yield* fortTrees(site,r)
  for(const t of sharedTrees){
    const {x,z}=t
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const plant={...t,y:b.ground(x,z)}
    site.reserve(plant)
    yield plant
  }
}

// Darby Street has circular, slotted surrounds. Follow the actual
// sloping paving under each rib rather than putting a level disc there.
export function nikauRing(site,t){
  const b=site.block
  if(b.level>1)return
  const point=(r,a,h)=>{
    const x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r
    return [x,site.elevation(x,z)+.132+h,z]
  }
  const band=(i,j,a,d,h,col,id='paint')=>{
    b.face(id,col,point(i,a,h),point(i,d,h),point(j,d,h),point(j,a,h))
  }
  const step=2*Math.PI/(b.level?16:48)
  for(let i=0;i<Math.PI*2-.0001;i+=step){
    band(0,.219,i,i+step,.012,0x584532)
    band(.212,.424,i,i+step,.011,b.level?0x53524d:0x272822)
    if(b.level)continue
    band(.212,.224,i,i+step,.018,0x736e60)
    band(.224,.407,i,i+.57*step,.017,0x57574b)
    band(.337,.346,i,i+step,.018,0x5e5f55)
    band(.403,.429,i,i+step,.019,0x6b6b61)
  }
}

// Shallow stormwater beds along the City Mission frontage. The scan
// has low vegetation here (0.3 to 0.9 m), not overhead crowns. Keep
// the drive entries and the continuous footway behind the strip open.
const beds=[
  [90.14,-4.01,1.89,1.37,.719],[98.97,-4.05,2.66,1.46,.652],
  [114.17,-3.967,2.82,1.419,.752],[119.48,-3.75,1.52,1.043,.382],
  [141.76,-3.59,1.653,1.106,.471]
].map(([u,v,w,d,h],i)=>({...frame('Federal South',u,v),w,d,h,i}))

// The Occidental and O'Connell Street. The public space model supplies
// the collision, planter body and local soil plane. Keep the stem foot
// on that plane and tuck the small bed plants inside its 302 mm radius.
const pots=[
  [1474.488,-1036.629,1.968,.462],[1482.189,-1033.899,2.21,.497],
  [1489.829,-1031.18,2.117,.479],[1549.236,-986.281,3.235,1.226],
  [1560.87,-1039.451,4.318,1.484],[1562.806,-1048.68,3.961,1.412]
]
function pavementPots(site){
  const b=site.block
  for(const [x,z,h,r] of pots){
    if(!b.covers(x,z))continue
    const key=hash(x,z,68176),rand=jitterSeed(key)
    const soil=site.elevation(x,z)+.737
    const form=h<3?'verge':'nikauYoung'
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:soil-.055,h,key,rx:r,rz:r*.965,form,
      dx:rand(-.044,.038),dz:rand(-.041,.032),light:9.48,deck:true,
      hue:h<3?[1.764,1.719,.886]:undefined})
    if(b.level)continue
    for(let j=0;j<4;j++){
      const a=j*1.571+key*.002,d=.176,low=rand(.104,.168)
      b.crowns.push({x:x-b.ox+d*Math.cos(a),z:z-b.oz+d*Math.sin(a),y:soil-.132+.041*low,
        h:low,key:key+j+1,rx:.114,rz:.11,form:'fescue',dx:0,dz:0,light:7.952,deck:true})
    }
  }
}

export function stormBeds(site){
  const b=site.block
  if(b.level<2&&Math.abs(b.cx-1519)<b.size*.5+49&&Math.abs(b.cz+1018)<b.size*.5+39)pavementPots(site)
  if(b.level>1||Math.abs(b.cx-1055)>b.size*.5+26||Math.abs(b.cz+665)>b.size*.5+38)return
  for(const {x,z,yaw,w,d,h,i} of beds){
    if(!b.covers(x,z))continue
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const point=(u,v,e)=>{
      const a=x+c*u+s*v,q=z-s*u+c*v
      return [a,site.elevation(a,q)+.132+e,q]
    }
    const n=Math.ceil(w/.434),m=Math.ceil(d/.543)
    const key=hash(i,37,914),rand=jitterSeed(key)
    for(let j=0;j<n;j++)for(let k=0;k<m;k++){
      const a=w*(j/n-.5),p=d*(k/m-.5)
      const r=a+w/n,t=p+d/m
      b.face('bark',0x755639,point(a,p,.013),point(a,t,.013),point(r,t,.013),point(r,p,.013))
      const [px,y,pz]=point((a+r)*.5+rand(-.059,.059),(p+t)*.5+rand(-.051,.051),.014)
      const form=rand(0,1)<.21?'fescue':i===2&&j%3===1?'astelia':'sedge'
      b.crowns.push({x:px-b.ox,z:pz-b.oz,y:y-.132,h:h*rand(.734,1.085),
        rx:rand(.296,.415),rz:rand(.257,.375),dx:0,dz:0,key:hash(j,k,key),
        light:rand(7.32,10.45),form,hue:[1.171,1.149,.801]})
    }
    const edge=(a,p,r,t,n)=>{
      for(let j=0;j<n;j++){
        const v=f=>point(a+(r-a)*f,p+(t-p)*f,.024)
        b.line(...v(j/n),...v((j+1)/n),.041,.061,0x767266,'kerb')
      }
    }
    for(const side of [-1,1]){
      edge(-.5*w,side*.5*d,.5*w,side*.5*d,n)
      edge(side*.5*w,-.5*d,side*.5*w,.5*d,m)
    }
  }
}

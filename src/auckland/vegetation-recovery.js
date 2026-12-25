// LiDAR canopy peaks missed in the initial extraction because a roof
// mask covered them. Keep one shared placement for street and skyline.
import {pathCrownPlans} from './architecture-path-crown-data.js'
import {pathCrownSpan} from './architecture-path-crowns.js'
import {canopyRows} from './architecture-crown-data.js'
import {crowns} from './architecture-crowns.js'
import {roofCrowns} from './vegetation-roof-crowns.js'
import {surveyCrowns} from './vegetation-classified.js'
import {hash} from './world.js'
import {absentSummits} from './vegetation-summits.js'
import {returnedRows,returnedSpan} from './vegetation-inferred-plans.js'
import {shapeHash} from './architecture-clearance.js'
import {bermProfiles} from './streetscape-berm-survey.js'
import {laneProfiles} from './streetscape-lane-survey.js'
import {parkFans} from './vegetation-park-fans.js'

// Where a measured centre covers a footway, put the stem on the verge
// and retain the offset into the crown. Horizontal values in NZTM metres.
const bases=new Map([
  ['19407.79,23870.13',[19407.182,23869.522,27.29]],
  ['17392.53,23794.47',[17392.292,23795.296,18.49]],
  ['15500.5,23903.84',[15499.642,23903.79,19.9]],
  ['14691.65,4090.79',[14692.292,4089.671,37.73]],
  ['13824.09,21985.84',[13825.005,21985.527,10.87]],
  ['14194.99,2656.03',[14195.765,2654.999,34.98]],
  ['12741.33,16114.9',[12740.533,16115.222,44.94]],
  ['12617.36,4732.04',[12618.469,4731.381,18.71]],
  ['10877.3,-601.07',[10877.707,-599.846,29.72]],
  ['9195.15,4572.63',[9194.318,4572.413,32.67]],
  ['8563.55,1031.8',[8563.118,1031.056,42.88]],
  ['7346.21,181.28',[7346.921,180.796,43.85]],
  ['4229.71,1397.35',[4230.57,1397.371,16.47]],
  ['870.86,3296.68',[869.62,3296.323,81.79]],
  ['-442.6,4398.15',[-442.79,4398.855,52.26]],
  ['-2855.48,1887.58',[-2855.051,1887.549,17.14]],
  ['-16437.59,-9268.06',[-16437.59,-9267.03,31.65]]
])
// A low fork and a separate high, roadward crown share one root.
// 2024 classified returns, BA32_4336. KartaView 3644289 frames 121–122
// resolve the apparent ground gap as a grass berm. 'rock' describes the
// low, spreading scaffold rather than a species identification.
const forked=[
  [16871.11,4460.06,7.82,4.49,3.35,17.3,16872.29,4461.81]
]
const page=(i,j)=>i*1024+j
const pages=new Map()
for(const t of parkFans){
  const index=page(Math.floor(t.x/1200),Math.floor(t.z/1200))
  if(!pages.has(index))pages.set(index,[])
  pages.get(index).push(t)
}

// Four LiDAR crowns flanking the two driveways to 9 Byron Avenue.
// Their roots are estimates within the planting islands. Let the
// shared path, canopy and trunk solver reject any obstructed root.
for(const [x,z,y,top,rx,rz] of [
  [2011.061,-7242.670,19.27,29.30,4.975,4.648],
  [2025.234,-7250.556,19.36,26.37,2.348,2.064],
  [2053.112,-7268.217,19.30,24.04,2.219,1.682],
  [2071.723,-7280.894,19.42,34.13,7.224,8.106]
]){
  const key=hash(x,z,77671),index=page(1,-7)
  if(!pages.has(index))pages.set(index,[])
  pages.get(index).push({x,z,y,h:top-y,rx,rz,dx:0,dz:0,key,light:8+key%4,
    kind:0,form:'broad',yaw:.55711,direct:true,recovered:true,classified:true,measuredTop:top})
}

// A restored verge has room for a tree only after its lane,
// side path and both kerb rings have passed registration.
for(const [tile,[roads,,,,{span,stems}]] of [...Object.entries(bermProfiles),...Object.entries(laneProfiles)]){
  const [i,j]=tile.split('_').map(Number)
  const index=page(i,j)
  if(!pages.has(index))pages.set(index,[])
  for(const [x,z,y,h,r,kind,form,dx=0,dz=0] of stems){
    const key=hash(x,z,77671)
    pages.get(index).push({x,z,y,h,rx:r,rz:r,kind,form,dx,dz,key,light:9+key%3,
      recovered:true,direct:true,tagged:true,measuredTop:y+h,bermWay:roads[0][0],span})
  }
}

// Cross sections of connected, low-branching crowns, registered against
// the removed plan. Fit after existing stems and never move onto paving.
for(const [inferredPlan,yaw,rows] of returnedRows)for(const [x,z,y,h,rx,rz,light,dx=0,dz=0] of rows){
  const index=page(Math.floor(x/1200),Math.floor(z/1200)),key=hash(x,z,77671)
  if(!pages.has(index))pages.set(index,[])
  const form=h>9||key%4===1?'bush':'thicket'
  pages.get(index).push({x,z,y,h,rx,rz,light,key,form,yaw,branchAngle:key*.00421,
    dx,dz,kind:2,grove:true,infill:true,inferred:true,recovered:true,inferredPlan})
}

// On a lean over a low roof, the observed foliage begins above the
// eaves. Select the high-fork scaffold before fitting wall clearances.
// Ordinary crown peaks have no such evidence for a strong inclination.
for(const [u,v,h,rx,rz,y,x,z,form] of roofCrowns){
  const index=page(Math.floor(x/1200),Math.floor(z/1200))
  if(!pages.has(index))pages.set(index,[])
  const key=hash(u,v,77671),dx=u-x,dz=v-z
  const raised=form==='broad'&&Math.hypot(dx,dz)>.16*h
  pages.get(index).push({x,z,y,h,rx,rz,dx,dz,key,light:8+key%4,kind:form==='ti'?5:2,
    form,raised,canopySlope:raised?.39:undefined,recovered:true,classified:true})
}

// Additional inferred cores carry the checked root coordinates only if
// the crown centre lies over a path. Retain the measured tip in both LODs.
const alongPaths=Object.values(pathCrownPlans).flatMap(page=>page.map(q=>[...q[7],q[0]]))
for(const rows of [crowns,canopyRows,surveyCrowns,forked,alongPaths])for(const [u,v,h,rx,rz,y,bx,bz,pathID] of rows){
  const [x,z,g]=bases.get(u+','+v)??[bx??u,bz??v,y]
  const index=page(Math.floor(x/1200),Math.floor(z/1200))
  if(!pages.has(index))pages.set(index,[])
  const key=hash(u,v,77671)
  const form=rows===forked?'rock':h<6.853?'verge':key%5===1?'lime':'plane'
  // For short, merged crowns keep the long direction of the measured
  // ellipse but limit the spread represented by one trunk.
  const scale=Math.min(1,1.08*h/Math.max(rx,rz))
  const tilt=bx!==undefined?1:Math.min(1,h*.101/Math.max(.01,Math.hypot(x-u,z-v)))
  pages.get(index).push({x,z,y:g,h,rx:rx*scale,rz:rz*scale,form,kind:rows===forked?2:1,
    dx:(u-x)*tilt,dz:(v-z)*tilt,key,light:8+key%4,pathID,recovered:true,classified:rows===surveyCrowns})
}

export function recoverStems(b,pad,trees){
  const r=b.size*.5+pad
  for(const tile of b.region.near(b.cx,b.cz,r)){
    const entries=pages.get(page(tile.x/1200,tile.z/1200))
    if(!entries)continue
    for(const t of entries)if(t.x>=b.cx-r&&t.x<b.cx+r&&t.z>=b.cz-r&&t.z<b.cz+r&&
      (!t.inferredPlan||tile.retiredInference===t.inferredPlan)&&
      (!t.bermWay||tile.bermWay===t.bermWay||tile.bermWays?.includes(t.bermWay))&&
      (!t.pathID||tile.pathCrowns?.includes(t.pathID)))trees.push(t)
  }
}

// An AKV2 sheet rebuilt from the current survey will contain the new
// trees already. Compare against its original two-centimetre grid.
export function missingCanopies(i,j,count,view,original=view){
  const entries=pages.get(page(i,j))
  const secondary=absentSummits(i,j,count,view)
  if(!entries)return secondary
  let released
  const recovered=entries.filter(t=>{
    const x=Math.round((t.x-1200*i+24)*50),z=Math.round((t.z-1200*j+24)*50)
    for(let k=0,o=16;k<count;k++,o+=14){
      if(Math.abs(view.getUint16(o,true)-x)>1||Math.abs(view.getUint16(o+2,true)-z)>1)continue
      // A palm along the south walk shares a packed base with the
      // broadleaf it replaces. A rebaked sheet will carry kind 7.
      if(t.kind!==4||view.getUint8(o+11)===7)return false
    }
    if(t.bermWay){
      // The distant page lacks road vectors. Require the adjacent
      // survey block in the original unmodified skyline instead.
      const [n,bytes,first,num,digest]=t.span
      const start=16+original.getUint32(8,true)*14
      if(original.byteLength<start+8+16*n+bytes||original.getUint32(start,true)!==n||
         original.getUint32(start+4,true)!==bytes)return false
      const p=new Uint8Array(original.buffer,original.byteOffset+start+8,n*6)
      return shapeHash(p,n,first,num)===digest
    }
    if(t.inferredPlan)return released??=returnedSpan(i,j,t.inferredPlan,original)
    return !t.pathID||pathCrownSpan(i,j,t.pathID,original.getUint32(8,true),original)
  })
  if(secondary?.length)recovered.push(...secondary)
  return recovered
}

export function appendCanopies(trees,count,entries){
  let k=count*4
  for(const {x,z,y,h,rx,rz,dx,dz,light,key,yaw,grove,kind=1} of entries){
    const seed=Math.floor(x*9.371)*37+Math.floor(z*7.373)*11
    const angle=((yaw??key*.00421)%(Math.PI*2))*128/Math.PI
    trees.stem.set([x,y,z,Math.round(h*4)*.25],k)
    trees.spread.set([Math.round(rx*10),Math.round(rz*10),128+Math.round(dx*12),128+Math.round(dz*12)],k)
    trees.kind.set([kind===4?7:kind,light|(grove?16:0),Math.round(angle),seed],k)
    k+=4
  }
}

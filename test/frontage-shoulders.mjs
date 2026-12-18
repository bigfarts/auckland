// node test/frontage-shoulders.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import provisional from '../src/auckland/architecture-court-data.js'
import measured from '../src/auckland/architecture-court-observations.js'

// Capture the actual canvas clip polygon in the slab's local metres.
function mask(pad){
  const shape=[]
  let clips=0
  const g={save(){},restore(){},transform(){},beginPath(){},closePath(){},fillRect(){},
    moveTo(x,y){shape.push([x,y])},lineTo(x,y){shape.push([x,y])},clip(){clips++}}
  accessFinish(g,pad,false)
  assert.equal(clips,1)
  return shape
}
const {world,area}=district()
const samples=[
  [-184261124041,24723.000,3561.250],
  [-182262818424,22104.800,4344.550],
  [-182262769205,22069.000,4125.050],
  [-179293463214,18966.050,21733.650],
  [3659236,-12025.750,-3501.300],
  [3687917,-9396.650,-5569.000],
  [4045378,13651.450,7304.750],
  [4055861,14721.700,9281.200],
  [4069244,14906.950,4044.200],
  [4100525,14763.300,13706.650],
  [4113238,22482.050,4179.450],
  [4243497,-2434.300,42354.200],
  [4250476,6198.250,36466.850],
  [4250720,6280.250,36659.150],
  [5211007,6131.300,36765.600]
]
assert.equal(samples.length,[...provisional.values(),...measured.values()].filter(a=>a[11]).length)
let saved=0,metres=0
for(const [id,x,z] of samples){
  const records=id>0?measured:provisional
  area(x,z,164)
  const m=[...world.houses(x,z,42,true)].find(a=>a.id===id)
  assert(m&&records.get(id)[11]>0)
  const b=new District(world,m.x-27,m.z-27,54,0,1)
  const q=frontagePlan(b,m),p=q.paths.find(p=>p.pad)
  assert(p.courtLane===q.drive&&q.foot.joined)
  const e=q.f.front,shape=mask(p)
  const side=(x,z)=>(x-e.cx)*e.nz-(z-e.cz)*e.nx
  const along=(x,z)=>(x-e.cx)*e.nx+(z-e.cz)*e.nz
  const {ax,az,bx,bz,half}=q.drive
  const v=side(ax,az),slope=(side(bx,bz)-v)/(along(bx,bz)-along(ax,az))
  const w=half*Math.hypot(1,slope)
  const end=along(p.bx,p.bz)+.056
  let a=0
  for(let i=0,j=shape.length-1;i<shape.length;j=i++){
    const [x,y]=shape[i],[x0,y0]=shape[j]
    a+=x0*y-x*y0
    assert(Math.abs(x)<p.half+.0001&&y<=end+.0001)
  }
  const whole=(end+.172)*2*p.half
  assert(Math.abs(a*.5)<whole&&Math.abs(a*.5)>.62*whole)
  saved+=whole-Math.abs(a*.5)
  metres+=whole
  // Sweep from the garage to the throat. Every cross-section stays
  // connected and the running edges converge to the narrower drive.
  for(let k=0;k<=128;k++){
    const z=end*(k+.5)/129
    const hits=[]
    for(let i=0,j=shape.length-1;i<shape.length;j=i++){
      const [x,y]=shape[i],[x0,y0]=shape[j]
      if((y>z)!==(y0>z))hits.push(x+(x0-x)*(z-y)/(y0-y))
    }
    assert.equal(hits.length,2)
    const l=v+slope*z-w,r=l+w*2,lo=Math.min(...hits),hi=Math.max(...hits)
    assert(lo<r-.307&&hi>l+.307)
    if(k===128)assert(lo>=l-.025&&hi<=r+.025)
    if(k===0)assert(hi-lo>=p.half*2-.005)
  }
}
console.log(samples.length,'tapered private apron shoulders',Math.round(saved*100)*.01,
  'sq m clipped from',Math.round(metres),'sq m of former rectangles')

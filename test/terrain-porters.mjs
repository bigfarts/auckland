// Both carriageways of the Porters Avenue stairs and the flared shared
// landing use one walk profile. Exercise the physical surfaces as well
// as the interpolated samples, including triangles across tile seams.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {portersBlocked} from '../src/auckland/terrain-porters.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {area,world}=district()
area(520,1310,138)
const bridge=world.bridges,crossing=724670382
const blocks=[]
for(const z of [1260,1320])for(const x of [480,540]){
  const b=new District(world,x,z,60,0,1)
  blocks.push(b)
  bridgeMeshes(b)
}
const sample=districtHeights(blocks)
let probes=0,step=0,warning=0
function walk(id,x,z,prior){
  const deck=bridge.at(x,z,world.terrain(x,z),prior)
  assert.equal(deck?.route.id,id,'Lost walking surface at '+[x,z,prior])
  assert(!portersBlocked(world,x,z,prior),'Blocked at '+[x,z,prior])
  const y=deck.height+.052
  let found=false
  sample(x,z,(m,h)=>{
    const dh=h-y
    if(m==='path'&&dh>=-.006&&dh<(id===crossing?.006:.184))found=true
    assert(dh<.215||dh>2.1,'Solid '+m+' in passage at '+[x,z,h])
  })
  assert(found,'Gap between treads at '+[x,z,y])
  step=Math.max(step,Math.abs(prior-y))
  probes++
  return y
}

const parts=[...bridge.owners.values()].flat()
const crossingSections=parts.filter(s=>s.route.id===crossing)
const starts=parts.filter(s=>s.start&&[1085529064,1085529066].includes(s.route.id))
assert.equal(starts.length,2)
assert(crossingSections.length>7)
for(const s of starts){
  const {a,tx,tz,route:r}=s
  const end=parts.find(t=>t.end&&t.route===r).b
  assert.equal(parts.filter(t=>t.route===r&&t.b.y>t.a.y+.1).length,r.id===1085529064?3:4)
  // Lower warning tiles must sit on actual pavement, including on the
  // south side where the street drops towards the crossing.
  for(const d of [-1.26,-.67,.67,1.26])for(const u of [.34,.64,.9]){
    const x=a.x+tz*d-tx*u,z=a.z-tx*d-tz*u
    const base=groundAt(blocks.find(b=>b.covers(x,z)),x,z)+.132
    sample(x,z,(m,y)=>{
      if(m==='tactile'){
        assert(y-base>.004&&y-base<.016,'Warning tile at '+[x,z,y-base])
        warning++
      }
    })
  }
  for(const sign of [1,-1])for(const d of [-1.13,-.76,-.432,.432,.76,1.13]){
    let y=(sign>0?a.y:end.y)+.052
    for(let j=0;j<Math.floor(r.len/.13);j++){
      const u=sign>0?(j+.47)*.13:r.len-(j+.47)*.13
      y=walk(r.id,a.x+tx*u+tz*d,a.z+tz*u-tx*d,y)
    }
  }
  assert(portersBlocked(world,end.x-tx,end.z-tz,end.y)) // central handrail
  assert(portersBlocked(world,end.x+tz*3.8-tx*2,end.z-tx*3.8-tz*2,end.y)) // shaft
  for(let d=-1.15;d<5.13;d+=.2)walk(crossing,end.x+.62*tx+d*tz,end.z+.62*tz-d*tx,end.y+.052)
}
assert(warning>=24)

for(const {a,b,d,start,end} of crossingSections){
  for(const lateral of [-.794,-.49,0,.49,.794]){
    let y=a.y+.052
    for(let i=0;i<d/.136;i++){
      const t=(i+.49)/Math.ceil(d/.136)
      if(start&&t*d<.28||end&&(1-t)*d<.28)continue
      const l=a.flare,r=b.flare
      const x=(1-t)*(l.x+lateral*l.r*l.nx)+t*(r.x+lateral*r.r*r.nx)
      const z=(1-t)*(l.z+lateral*l.r*l.nz)+t*(r.z+lateral*r.r*r.nz)
      y=walk(crossing,x,z,y)
      const h=world.terrain(x,z)
      assert(!bridge.at(x,z,h,h),'Captured a walker on the lower level')
    }
  }
}
assert(step<.082&&probes>4500)
console.log({probes,warning,maxStep:+step.toFixed(4)})

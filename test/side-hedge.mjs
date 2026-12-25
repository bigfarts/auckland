// node test/side-hedge.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sideBed} from '../src/auckland/streetscape-side-beds.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {nearSegment} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district()
area(-7526,-7063,169)
const m=world.houses(-7526,-7063,32).find(q=>q.id===3747001)
const block=new District(world,-7550,-7080,50,0,1)
const bed=sideBed(m)
const [x,z,c,s]=bed.base
const point=(u,d)=>[x+c*u-s*d,z+s*u+c*d]
const along=(a,b)=>(a-x)*c+(b-z)*s
const out=(a,b)=>(b-z)*c-(a-x)*s
assert.equal(bed.edge,6)
assert.deepEqual(bed.base.slice(0,2),[-7520.5,-7059.9])
const moved=structuredClone(m.r)
moved[1][2]++
assert(!sideBed({...m,r:moved}))
assert(!sideBed({...m,s:{...m.s,r:m.s.r.filter(r=>r[0]!==1230448574)}}))
const lot=frontagePlan(block,m)
assert.equal(lot.road.id,742387163)
assert(lot.drive&&lot.foot&&lot.paths.length===3)
const paths=[...world.segments(...point(7,3),15)].filter(r=>r.id===1230448574)
assert(paths.length>=3)
const meshes=new Map()
const crowns=[0,1,2].flatMap(l=>plant('hedge',l,meshes))
let margin=Infinity,wall=Infinity,corner=-Infinity,top=0,front=0
function tips(t,a,b){
  const axes=new Float32Array(16)
  treeAxes(axes,0,t,t.form)
  for(const [g] of crowns){
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const i=p.getX(j),k=p.getY(j),l=p.getZ(j)
      const X=a+axes[0]*i+axes[4]*k+axes[8]*l
      const Z=b+axes[2]*i+axes[6]*k+axes[10]*l
      const d=out(X,Z)
      wall=Math.min(wall,d)
      front=Math.max(front,d)
      top=Math.max(top,t.y-11.8+axes[1]*i+axes[5]*k+axes[9]*l)
      corner=Math.max(corner,along(X,Z))
      for(const r of paths){
        const distance=Math.sqrt(nearSegment(X,Z,r.ax,r.az,r.ax+r.tx*r.len,r.az+r.tz*r.len))
        margin=Math.min(margin,distance-r.half)
      }
    }
  }
}
function plants(b,inspect=false){
  treesIn(b)
  const site=new PlantingSite(b),keys=[]
  for(const t of b.crowns){
    const a=b.ox+t.x,h=b.oz+t.z,u=along(a,h),v=out(a,h)
    if(u<0||u>13.5||v<=0||v>2.61)continue
    assert.equal(t.form,'hedge')
    assert(Math.abs(t.y-site.elevation(a,h))<.002&&!site.paved(a,h))
    if(inspect)tips(t,a,h)
    keys.push(t.key)
  }
  return keys.sort()
}
const keys=plants(block,true)
// Keep the outermost leaves off the side return, the path and
// its chamfered corner. The hedge must reach the measured height.
assert(margin>.25&&wall>.72&&front>2.29&&corner<13.48)
assert(top>1.90&&top<2.14)
assert.equal(new Set(keys).size,20)
const split=[-7540,-7525].flatMap(a=>[-7080,-7065].flatMap(h=>
  plants(new District(world,a,h,15,1,1)))).sort()
assert.deepEqual(split,keys)
homes(block)
streetscape(block)
const solids=block.obstacles.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
const camera={position:{}}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera},marina:{},traffic:{used:false},trains:{},groups:new Map(),
  gardenSteps:new GardenSteps(),obstacles:{get:()=>solids}
})
app.gardenSteps.rebuild([block.finish()])
let walked=0,rise=0
for(const offset of [-.23,0,.23])for(const dir of [1,-1]){
  let last
  for(let i=0;i<=152;i++){
    const u=(dir===1?i:152-i)*.1-1
    const [X,Z]=point(u,3.62-.0143*u+offset)
    const [a,b]=toVilla(X,Z),h=app.floor(a,b,last)
    if(last!=null){
      assert(!app.blocked(a,b,last),[X,Z])
      rise=Math.max(rise,Math.abs(h-last))
    }
    last=h
    camera.position.x=a
    camera.position.z=b
    walked++
  }
}
console.log({crowns:keys.length,margin,wall,walked,rise})
assert(rise<.18)

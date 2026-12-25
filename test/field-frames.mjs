// node test/field-frames.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {fieldFrames,fieldLights,trainingLights,fieldSoccer,fieldEquipment} from '../src/auckland/streetscape-field-kit.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {streetscape} from '../src/auckland/streetscape.js'

const {world,area}=district()
if(process.argv.includes('--model')){
  console.log(JSON.stringify({fieldFrames,fieldLights,trainingLights,fieldSoccer}))
  process.exit(0)
}
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))
const count=[0,0,0]
let through=0,posts=0
function inspect(q,end=null,height=0,width=5.6){
  const [x,z,h]=q
  area(x,z,170)
  const d=end?Math.hypot(x-end[0],z-end[1]):1
  const tx=end?(end[1]-z)/d:0,tz=end?(x-end[0])/d:0
  const half=q[3]===undefined?width*.5:3.68
  const pos=u=>[x+tx*u,z+tz*u]
  const stance=end?[-half,half]:[0]
  const bases=stance.map(pos)
  const trees=new District(world,x-5,z-5,10,0,1)
  for(const t of correctedTrees(trees))for(const [X,Z] of bases)
    assert(Math.hypot(t.x-X,t.z-Z)>(end ? .35 : 1.5),'tree by post '+q)
  const district=level=>new District(world,x-5,z-5,10,level,1)
  const finer=district(0),other=district(1)
  for(const level of [0,1,2]){
    const b=district(level)
    fieldEquipment(b)
    const {parts,solids}=b.finish()
    count[level]+=parts.reduce((s,p)=>s+p.i.length/3,0)
    assert.equal(solids.length,bases.length,q.join(' '))
    assert(parts.every(p=>p.p.every(Number.isFinite)&&p.n.every(Number.isFinite)))
    const vertices=parts.flatMap(p=>Array.from({length:p.p.length/3},(_,i)=>
      [p.p[i*3]+b.ox,p.p[i*3+1],p.p[i*3+2]+b.oz]))
    const vertical=(a,c,r)=>vertices.filter(([X,,Z])=>Math.hypot(X-a,Z-c)<r).map(p=>p[1])
    for(const [a,c] of bases){
      assert(solids.some(([X,Z])=>Math.hypot(X-a,Z-c)<.001))
      const base=Math.min(groundAt(finer,a,c),groundAt(other,a,c))+.132
      assert(Math.min(...vertical(a,c,.145))<=base)
    }
    if(end){
      const tip=height?groundAt(b,x,z)+.132+height:h+.132+.057
      for(const sign of [-1,1]){
        const ridge=vertical(...pos(sign*width*.5),.16)
        assert(Math.abs(Math.max(...ridge)-tip)<(height?.002:.008))
        assert(ridge.some(y=>Math.abs(y-h-.132)<.061))
        if(q[3])assert(Math.min(...ridge)>groundAt(b,x,z)+2.3)
      }
    }else{
      const cap=vertical(q[2],q[3],1.62)
      assert(Math.abs(Math.max(...cap)-q[4])<.13)
      const [X,Z,top,spacing,yaw,n=3]=q.slice(2)
      const offset=spacing*((n===6?4:n)-1)*.5
      for(const sign of [-1,1]){
        const u=X+sign*Math.cos(yaw)*offset,v=Z-sign*Math.sin(yaw)*offset
        const head=vertical(u,v,n===1?.684:.58)
        assert(Math.abs(Math.max(...head)-top)<.13,q.join(" "))
      }
    }
    // Moving a road across a support retires the affected frame.
    const altered=district(level)
    altered.region=Object.assign(Object.create(world),{roadAt:()=>true})
    fieldEquipment(altered)
    assert(!altered.finish().parts.length)
    const raised=district(level)
    raised.ground=()=>q[2]+24
    fieldEquipment(raised)
    assert.equal(raised.finish().parts.length,0)
  }

  // Real street fixtures are indexed together, including those on the
  // adjoining worker tile if a post straddles the 120 m boundary.
  path.groups.clear()
  for(let i=Math.floor((x-5)/120);i<=Math.floor((x+5)/120);i++){
    for(let j=Math.floor((z-5)/120);j<=Math.floor((z+5)/120);j++){
      const b=new District(world,i*120,j*120,120,0,1)
      streetscape(b)
      path.groups.set(i*8192+j,{solids:b.obstacles})
    }
  }
  path.reindex=true
  path.apply(1)
  for(const [a,c] of bases){
    assert(blocked(a,c),'walked through post '+[a,c])
    posts++
  }
  if(end)for(let i=-25;i<=25;i++)for(let j=-3;j<=3;j++){
    const [a,c]=pos(i*(half-.4)/25)
    assert(!blocked(a-tz*j*.28,c+tx*j*.28),'blocked frame '+[a,c])
    through++
  }
}
for(const [,a,c,h] of fieldFrames){
  inspect(a,c,h)
  inspect(c,a,h)
}
for(const m of fieldLights)inspect(m)
assert.equal(posts,30)
for(const m of trainingLights)inspect(m)
assert.equal(posts,57)
for(const [,a,c,width] of fieldSoccer){
  inspect(a,c,0,width)
  inspect(c,a,0,width)
}
assert.equal(posts,77)
assert.equal(through,8568)
assert(count[0]<7600&&count[1]<5900&&count[2]<4030)
console.log({posts,through,triangles:count})

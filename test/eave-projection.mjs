// node test/eave-projection.mjs
// A mitre can move the sample sideways over the crest of the roof.
// Exercise the same fascia, apron and wall offsets as the walking mesh.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {corners,edges,fascia,roof} from '../src/auckland/roofs.js'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {rimPoint} from '../src/auckland/architecture-lintels.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'

const edge={x:0,z:0,u:2,v:0,nx:0,nz:1,left:[-1,1],right:[1,1]}
for(const style of [1,2]){
  const h=Object.assign(x=>4-Math.abs(x-.5)*.5,{peak:4,style})
  const p=rimPoint(edge,h,.4,.25,true)
  assert.equal(p.y,4)
  assert.equal(p.outer,p.y)
  assert(rimPoint(edge,h,.4,.26,true).outer<=4)
  assert(rimPoint(edge,h,.4,.75,true).outer<3.5)
}
const mono=Object.assign((x,z)=>4+z*.15,{peak:4,style:3})
assert(Math.abs(rimPoint(edge,mono,.4,.5,true).outer-4.06)<1e-8)
assert.equal(rimPoint(edge,mono,.4,.5,false).outer,4)

// This raked board extends at one corner only. Its centre by length
// misses the ridge by 294 mm. The real cut is level and centred on z=4.
for(const level of [0,1])for(const skin of ['roof','panTiles'])for(const sign of [1,-1]){
  const outline=[[0,0],[0,8],[16,8],[16,0]],lines=edges(outline)
  const e=lines[0],over=.392
  e.left=[-1,0]
  e.right=[-1,1.5*sign]
  let h,caps=0,sides=0
  const b={level,line(){},face(kind,col,a,k,c,d){
    if(!h)return
    if(kind==='paint'&&col===h.flashing&&!d){
      for(const [x,,z] of [a,k,c]){
        assert(Math.abs(x+over+.009)<1e-6)
        assert(Math.abs(z-4)<.12)
      }
      caps++
    }else if(kind==='archIron'||kind==='panTiles'){
      const outer=[a,k].find(q=>Math.abs(q[1]-4.6)<1e-6)
      assert(outer&&Math.abs(outer[0]+over)<1e-6&&Math.abs(outer[2]-4)<1e-6)
      sides++
    }
  }}
  h=roof(b,outline,[],lines,3,4.6,2,0x4b6477,true,skin)
  fascia(b,e,3,h,0x222222,0xb1a491,true,false,'plaster',over)
  assert.equal(caps,!level&&skin==='panTiles'?5:1)
  assert.equal(sides,2)
}

const sites=[
  [17,15,4209668],[-3,6,-1387464033],[19,16,4181635],[10,10,4104075],
  [-4,5,3733984],[8,3,4002547],[21,20,4170705],[-4,25,4262531],
  [3,22,5208286],[26,29,1177669],[-8,-2,3743927],[11,3,4159307],
  [-4,5,3676878],[-1,-2,3993861],[14,7,4070055],[-4,25,5202574],
  [2,-5,-839972127],[4,6,3994838],[-11,-7,-1176519275],[3,-23,-1198226025],
  [-5,-7,3889119],[5,10,4093556],[13,3,4061616],[4,5,3923290],
  [22,-6,4244953],[8,10,4157717]
]
const {world,area,get}=district()
let panels=0
for(const [i,j,id] of sites){
  const s=get(i+'_'+j),r=s.b.find(a=>a[0]===id),m=owner(s,r)
  const fitted=surveyedEaves(s,r),peak=(fitted[2]+fitted[4])*.1
  area(m.x,m.z,154)
  const shell=corners(r[1],s),lines=edges(shell)
  const build=dwelling(r)||r[6]===9?residence:commercial
  const b=new District(world,Math.floor(m.x/60)*60,Math.floor(m.z/60)*60,60,0,1)
  let top=-Infinity
  const prior=b.face
  b.face=function(kind,col,a,k,c,d,...extras){
    if(kind==='archIron'||kind==='panTiles'){
      top=Math.max(top,a[1],k[1],c[1],d?d[1]:-Infinity)
      panels++
    }
    return prior.call(this,kind,col,a,k,c,d,...extras)
  }
  withSeed(hash(m.x,m.z,m.id),()=>build(b,m,shell,lines,r[2]*.1,null,r[5]))
  assert(Math.abs(top-peak)<.001,id+' projected cover '+top+' vs '+peak)
}
console.log({sites:sites.length,panels})

// node test/ball-stops.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {ashleyFrame as frame} from '../src/auckland/streetscape-ashley.js'
import {ashleyLights as lights,ashleyGoals as goals,ashleyStops as stops,ballStops} from '../src/auckland/streetscape-ball-stops.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

if(process.argv.includes('--model')){
  console.log(JSON.stringify({frame,lights,goals,stops}))
  process.exit(0)
}

const {world,area}=district()
area(-848,-18632,300)
const [x,z,c,s]=frame
const real=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))
const grid=level=>new District(world,-948,-18732,200,level,1)
const trees=[...correctedTrees(grid(0))]
const triangles=[]
for(const level of [0,1,2]){
  const vertices=[],solids=[]
  let count=0,cloth=0
  for(let i=-8;i<=-7;i++)for(let j=-156;j<=-155;j++){
    const b=new District(world,i*120,j*120,120,level,1)
    ballStops(b)
    const q=b.finish()
    solids.push(...q.solids)
    for(const {id,p,n,u,i} of q.parts){
      assert(p.every(Number.isFinite)&&n.every(Number.isFinite))
      count+=i.length/3
      if(id==='twine'){
        cloth+=i.length/3
        assert(u.every((v,k)=>k%2===0||v>=16&&v<24))
      }
      for(let k=0;k<p.length;k+=3)vertices.push([p[k]+b.ox,p[k+1],p[k+2]+b.oz])
    }
    if(level===0){
      const site=new District(world,i*120,j*120,120,0,1)
      streetscape(site)
      path.groups.set(i*8192+j,{solids:site.obstacles})
    }
  }
  assert.equal(solids.length,44)
  assert.equal(cloth,level<2?72:0)
  triangles.push(count)
  const fine=grid(0),other=grid(1)
  function heights(x,z,r=.135){
    return vertices.filter(([a,,b])=>Math.hypot(a-x,b-z)<r).map(a=>a[1])
  }
  function anchored(x,z){
    assert(trees.every(t=>Math.hypot(t.x-x,t.z-z)>.32))
    const span=heights(x,z)
    assert(Math.min(...span)<=Math.min(groundAt(fine,x,z),groundAt(other,x,z))+.132)
    return Math.max(...span)
  }
  for(const [height,points] of stops)for(const [u,v] of points){
    const tip=anchored(...real(u,v))
    assert(Math.abs(tip-24.03-.01*u-height-.132)<.055)
  }
  for(const [u,v,h] of goals)for(const sign of [-1,1]){
    const tip=anchored(...real(u+sign*3.71,v))
    assert(Math.abs(tip-h-.132)<.065)
  }
  for(const [x,z,a,b,h] of lights){
    anchored(x,z)
    assert(Math.abs(Math.max(...heights(a,b,1.62))-h)<.13)
  }
  for(const changed of ['grade','road']){
    const q=grid(level)
    if(changed==='grade')q.ground=()=>5
    else q.region=Object.assign(Object.create(world),{roadAt:()=>true})
    ballStops(q)
    assert.equal(q.finish().parts.length,0)
  }
}
assert(triangles.every((n,i)=>n<[3900,2300,1550][i]))
path.apply(1)
let solid=0,clear=0
for(const [x,z] of lights)assert(blocked(x,z))
for(const [u,v] of goals){
  for(const s of [-1,1])assert(blocked(...real(u+s*3.71,v)))
  for(let i=-32;i<=32;i++)for(const d of [-.6,0,.6]){
    assert(!blocked(...real(u+i*.1,v+d)))
    clear++
  }
}
for(const [,points] of stops)for(let k=1;k<points.length;k++){
  const [a,b]=points[k-1],[u,v]=points[k]
  for(let j=0;j<=40;j++){
    assert(blocked(...real(a+(u-a)*j/40,b+(v-b)*j/40)))
    solid++
  }
}
// Entry via both shoulders, cricket and paved walks around the compound.
for(const [a,b,u,v] of [[-28,-65,-28,45],[35,-61,35,53],[99,-57,99,51],[-36.8,-59,-36.8,51],
  [-33,54.9,101,54.9],[-32,0,104,0]]){
  for(let j=0;j<=500;j++){
    const q=real(a+(u-a)*j/500,b+(v-b)*j/500)
    assert(!blocked(...q),'walk obstruction '+q)
    clear++
  }
}
console.log({triangles,clear,solid})

// node test/hockey-goals.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {hockeyFrames,hockeyGoals} from '../src/auckland/streetscape-hockey.js'
import {fieldTurfs} from '../src/auckland/streetscape-field-turfs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

const pitches=fieldTurfs.filter(([id])=>hockeyFrames.some(([way])=>id===way))
if(process.argv.includes('--model')){
  console.log(JSON.stringify({hockeyFrames,pitches}))
  process.exit(0)
}
assert.equal(hockeyFrames.length,10)
assert.equal(pitches.length,6)
const {world,area}=district()
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))
const loaded=new Map()
const sites=hockeyFrames.map(([way,sign,bar,depth])=>{
  const [,x,z,c,s,l]=pitches.find(([id])=>id===way)
  const pos=(d,v)=>[x+sign*((l+.08+d)*c-v*s),z+sign*((l+.08+d)*s+v*c)]
  const [X,Z]=pos(0,0),i=Math.floor(X/120),j=Math.floor(Z/120)
  area(X,Z,195)
  for(const [key,s] of world.tiles)loaded.set(key,s)
  return {way,sign,bar,depth,pos,i,j}
})
for(const [key,s] of loaded)world.tiles.set(key,s)
const tiles=new Map(sites.map(({i,j})=>[i*8192+j,[i,j]]))
const triangles=[]
for(const level of [0,1,2]){
  let count=0,cloth=0,solids=0
  for(const [key,[i,j]] of tiles){
    const grid=l=>new District(world,i*120,j*120,120,l,1)
    const b=grid(level),points=[]
    hockeyGoals(b)
    const part=b.finish()
    solids+=part.solids.length
    for(const {id,p,n,u,i} of part.parts){
      count+=i.length/3
      assert(p.every(Number.isFinite)&&n.every(Number.isFinite))
      if(id==='twine'){
        cloth+=i.length/3
        assert(u.every(v=>v>=0&&v<4))
      }
      for(let k=0;k<p.length;k+=3)points.push([p[k]+b.ox,p[k+1],p[k+2]+b.oz])
    }
    const trees=[...correctedTrees(b)]
    for(const {way,sign,pos,bar,depth} of sites){
      if(!b.covers(...pos(0,0)))continue
      for(const d of [0,depth])for(const v of [-1.87,1.87]){
        const [x,z]=pos(d,v)
        const span=points.filter(([X,,Z])=>Math.hypot(X-x,Z-z)<.105).map(q=>q[1])
        assert(trees.every(t=>Math.hypot(t.x-x,t.z-z)>.34))
        assert(Math.min(...span)<Math.min(groundAt(grid(0),x,z),groundAt(grid(1),x,z))+.132,
          [way,sign,d,v,level,span.length].join())
        if(!d)assert(Math.abs(Math.max(...span)-bar-.132)<.045)
      }
    }
    for(const changed of ['grade','road']){
      const q=grid(level)
      if(changed==='grade')q.ground=()=>5
      else q.region=Object.assign(Object.create(world),{roadAt:()=>true})
      hockeyGoals(q)
      assert.equal(q.finish().parts.length,0)
    }
    if(!level){
      const site=grid(0)
      streetscape(site)
      path.groups.set(key,{solids:site.obstacles})
    }
  }
  assert.equal(solids,30)
  assert.equal(cloth,level<2?80:0)
  triangles.push(count)
}
assert(triangles.every((n,i)=>n<=[1420,1420,720][i]))
path.apply(1)
let clear=0
for(const {way,sign,pos,depth} of sites){
  for(const v of [-1.87,1.87]){
    for(const d of [0,.5,depth])assert(blocked(...pos(d,v)),[way,sign,d,v].join())
  }
  for(let i=-14;i<=14;i++){
    const v=i*.1
    assert(blocked(...pos(depth,v)))
    for(const d of [-.6,0,.5]){
      assert(!blocked(...pos(d,v)),[way,sign,d,v].join())
      clear++
    }
  }
}
console.log(hockeyFrames.length,'field hockey goals',clear,'clear approaches',triangles)

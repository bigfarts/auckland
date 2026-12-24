// node test/maungakiekie-planting.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {enclosure} from '../src/auckland/maungakiekie-garden.js'
import {summitPlanting} from '../src/auckland/maungakiekie-planting.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treesIn} from '../src/auckland/forest.js'
import {stride,treePacket} from '../src/auckland/vegetation-packet.js'
import {floweringForm} from '../src/auckland/vegetation-bloom.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {profiles} from '../src/auckland/vegetation-profiles.js'

// Medians of 2024 CL2 returns in 55.5 cm discs between the fitted
// stations. Retain grass even where it is classified as high vegetation.
const samples=[
  [2869,4851,181.35],[2869,4852,181.57],[2869,4853,181.90],
  [2871,4843,181.43],[2875,4843,180.88],[2877,4845,181.35],[2879,4847,181.77],
  [2881,4851,182.23],[2883,4853,181.34],[2881,4855,182.34],[2873,4855,182.64],
  [2871,4853,182.40],[2873,4851,182.48],[2877,4849,182.57],[2877,4855,182.57]
]
const {world,area}=district()
const {x,z,r}=enclosure
area(x,z,410)
const costs=[],tops=[]
let error=0
for(const level of [0,1,2]){
  const b=new District(world,2820,4800,60,level,1)
  if(!level)for(const [u,v,y] of samples){
    error=Math.max(error,Math.abs(groundAt(b,u,v)+.132-y))
    assert.ok(error<.16,'surveyed shoulder moved')
  }
  const guard=new District(world,2820,4800,60,level,1)
  summitPlanting(new PlantingSite(guard))
  let triangles=0
  for(const g of guard.batches.values()){
    triangles+=g.i.length/3
    for(const a of [g.p,g.n,g.u,g.c,g.i])assert.ok(a.every(Number.isFinite))
    for(let i=0;i<g.p.length;i+=3){
      const d=Math.hypot(g.p[i]+guard.ox-x,g.p[i+2]+guard.oz-z)
      assert.ok(d<r+.12,'hardware outside protected perimeter')
    }
  }
  costs.push(triangles)
  assert.ok(triangles<=[5100,2000,0][level])
  if(level<2){
    const p=guard.batches.get('paint').p
    assert.ok(Math.abs(Math.max(...p.filter((_,i)=>i%3===1))-184.56)<.04)
    // Upper rail hits near the north and south rim.
    for(const [a,c] of [[2874.934,4854.231],[2873.59,4851.396],[2874.585,4849.682],[2875.405,4849.515]])
      assert.ok(Math.abs(Math.hypot(a-x,c-z)-r)<.12)
  }

  treesIn(b)
  const garden=b.crowns.filter(t=>Math.hypot(b.ox+t.x-x,b.oz+t.z-z)<7)
  const upper=garden.filter(t=>t.h>4)
  assert.equal(upper.length,2)
  assert.ok(upper.every(t=>floweringForm(t.form)===1&&Math.abs(t.h-4.9)<.06))
  assert.ok(garden.every(t=>Math.hypot(b.ox+t.x-x,b.oz+t.z-z)<r))
  if(level<2)assert.ok(garden.some(t=>t.form==='podocarp')&&garden.some(t=>t.form==='flax'))
  const [{form,data}]=treePacket(upper,1)
  const cache=new Map()
  let top=0
  for(const [g] of crown(form,level,cache,profiles[form])){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)top=Math.max(top,p.getY(i))
  }
  const y=Math.max(...upper.map((_,k)=>data[k*stride+13]+data[k*stride+5]*top))
  assert.ok(Math.abs(y-187.487)<.43,'upper crown no longer at measured elevation')
  tops.push(y.toFixed(2))
}

const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
path.apply(1)
let previous
for(let i=0;i<=256;i++){
  const a=i*Math.PI/128
  const at=d=>toVilla(x+d*Math.sin(a),z+d*Math.cos(a)).slice(0,2)
  assert.ok(path.blocked(...at(r),previous),'unprotected planting')
  const point=at(r+.74)
  assert.ok(!path.blocked(...point,previous),'cannot walk around the enclosure')
  const y=path.floor(...point,previous)
  assert.ok(Math.abs(y+home.alt-182.57)<.37&&Math.abs((previous??y)-y)<.12)
  previous=y
}
console.log('Maungakiekie planting',{triangles:costs,tops,groundError:error.toFixed(3),walk:257})

// node test/lloyd-grove.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treePacket,treeForm} from '../src/auckland/vegetation-packet.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {lloydCrown,lloydTrees} from '../src/auckland/vegetation-lloyd.js'
import {lloydPoint as pt,localLloyd as uv,eastLevel,landingLevel} from '../src/auckland/architecture-lloyd-plan.js'

const {world,area}=district()
area(...pt(15,0),190)
const prior={x:13349.5,z:5843.5,rx:29/6,rz:29/6,kind:0,key:1306573694,y:12.2,h:8.4}
const closed={at:()=>({i:11,j:4,b:[]})}
assert.equal(lloydCrown(closed,prior),prior)
assert(lloydCrown(world,prior).raised)
for(const key of ['x','z','rx','rz','kind','key','h']){
  const changed={...prior,[key]:prior[key]+.1}
  assert.equal(lloydCrown(world,changed),changed)
}
const block=new District(world,13320,5820,120,0,1)
assert.deepEqual([...lloydTrees({block,world:closed},60)],[])

// Place every actual branch and leaf vertex in the pitch frame.
// Keep the central 2.38 m above head height, including both edges
// of the 1.56 m mapped path with its slight lateral offset.
const cache=new Map(),stats=[]
const peaks=new Map([[1306573694,19.56],[1391286516,19.13],[2783478648,18.47],
  [2503791400,17.29],[2418552075,16.6],[4180349767,16.04],[2311421635,18.21]])
const controls=[]
for(const level of [0,1,2]){
  const b=new District(world,13320,5820,120,level,1)
  treesIn(b)
  const plants=b.crowns.filter(t=>{
    const [u,v]=uv(t.x+b.ox,t.z+b.oz)
    return u>23&&u<48&&Math.abs(v)<7
  })
  assert.equal(plants.length,level===2?4:7)
  assert.equal(new Set(plants.map(t=>t.key)).size,plants.length)
  let clearance=Infinity,vertices=0
  for(const t of plants){
    const [u,v]=uv(t.x+b.ox,t.z+b.oz)
    assert(Math.abs(v)>2.15)
    const mesh=crown(treeForm(t),level,cache),[{data}]=treePacket([t],1)
    let peak=-Infinity
    for(const [g] of mesh){
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),c=p.getY(j),e=p.getZ(j)
        const px=b.ox+data[12]+a*data[0]+c*data[4]+e*data[8]
        const pz=b.oz+data[14]+a*data[2]+c*data[6]+e*data[10]
        const [x,z]=uv(px,pz)
        const y=data[13]+a*data[1]+c*data[5]+e*data[9]
        if(Math.abs(z)<1.19)clearance=Math.min(clearance,y-eastLevel(x))
        peak=Math.max(peak,y)
        vertices++
      }
    }
    assert(Math.abs(peak-peaks.get(t.key))<.34)
    if(!level)controls.push([u,v,peak])
  }
  assert(clearance>2.24)
  // No uphill grass breaking through either tread or the slab,
  // even on the 2 m intermediate grid crossing the service loop.
  let gap=Infinity
  for(const [a,d,width,surface] of [[-37.12,-29.11,2.95,landingLevel],[25.14,52.098,1.28,eastLevel]]){
    for(let u=a;u<d;u+=.097)for(let v=-width;v<=width;v+=.081)
      gap=Math.min(gap,surface(u)-groundAt(b,...pt(u,v))-.132)
  }
  assert(gap>.003)
  stats.push({level,plants:plants.length,vertices,clearance,gap})
}
if(process.argv.includes('--controls'))console.log(JSON.stringify(controls))
else console.log(stats)

// node test/shop-aprons.mjs
// Every fitted retail doorway must have an uninterrupted walk-up strip
// outside the threshold. Check the delivered wall/terrain/vegetation plan.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {terraceDetails} from '../src/auckland/streetscape-terrace.js'
import {shopSites,onPad} from '../scripts/auckland/shop_sites.mjs'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import shopPads from '../src/auckland/streetscape-shop-data.js'

const stats={faces:0,units:0,aprons:0,probes:0,clearances:0}
const covered=new Set(),errors=[]
for(const {world,id,pads,doors,project,name} of shopSites()){
  stats.faces++
  const local=pads.filter(p=>p.entrance===id)
  if(local.length&&!covered.has(id)){
    covered.add(id)
    stats.aprons+=local.length
    for(const p of local){
      assert(p.points.length>=3&&p.width>.7&&p.depth>.63)
      assert(Math.abs(p.nx*p.nx+p.nz*p.nz-1)<1e-6)
      const left=p.left+.21,right=p.left+p.width-.15,front=p.back+p.depth-.143
      for(let t=left;t<right;t+=.473)for(let v=p.back+.32;v<front;v+=.417){
        const x=p.cx+p.nz*t+p.nx*v,z=p.cz-p.nx*t+p.nz*v
        if(!onPad(p,x,z))continue
        if(trunkInPath(x,z,x,z,.048,world))errors.push([id,'stem',x,z])
        if(world.blocked(x,z,.018,r=>r.id!==id))errors.push([id,'other wall',x,z])
        stats.clearances++
      }
    }
  }
  for(const d of doors){
    stats.units++
    for(const u of [-.41,0,.41])for(const v of [.12,.274,.48,.705,.9,1.18,1.46]){
      const [x,z]=project(d.t+u,v)
      stats.probes++
      if(!pads.some(p=>onPad(p,x,z)))errors.push([id,name,'grass',x,z,u,v])
    }
  }
  if(id===2673869){
    // Swanson opens onto a shared forecourt with a narrower crossing.
    for(let j=1;j<60;j++){
      const point=project(doors[0].t*(1-j/60),j*.346)
      assert(local.some(p=>onPad(p,...point)))
    }
  }
}
for(const id of shopPads.keys())assert(covered.has(id))
console.log(stats)
assert(stats.units>=191&&stats.aprons>=35&&stats.probes>3700&&stats.clearances>7800)
assert.deepEqual(errors,[])

// The curved drain lies almost flush with the warm aggregate even
// where terrain triangles change slope. The low edging rests in soil.
const {world,area}=district()
area(3369.8,4395.55,225)
const b=new District(world,3300,4320,120,0,1)
terraceDetails(b,(x,z)=>groundAt(b,x,z))
for(const id of ['metal','paint','rock']){
  const {p,n}=b.batches.get(id)
  let low=Infinity,high=-Infinity
  for(let i=0;i<p.length;i+=3){
    const gap=p[i+1]-groundAt(b,p[i]+b.ox,p[i+2]+b.oz)-.132
    low=Math.min(low,gap)
    high=Math.max(high,gap)
    if(id!=='rock')assert(n[i+1]>.98)
  }
  if(id==='rock')assert(low<0&&high>.055&&high<.099)
  else assert(low>.004&&high<.016)
}

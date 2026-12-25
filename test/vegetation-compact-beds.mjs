// node test/vegetation-compact-beds.mjs [--all] [--compare]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {gardenGap} from '../src/auckland/vegetation-shrubs.js'
import {usableRoad} from '../src/auckland/streetscape-verge.js'
import {lowBeds} from '../src/auckland/vegetation-clumps.js'
import data from '../src/auckland/vegetation-low-beds-data.js'

const all=process.argv.includes('--all'),compare=process.argv.includes('--compare')
const sample=new Set(['-1_0','-3_5','0_3','7_8','8_2','10_16','10_14','12_20','-4_-23'])
const models=new Map(),radii=new Map()
for(const form of ['astelia','flax','hebe','griselinia','karamu']){
  let reach=0
  for(const [level,close] of [[0,true],[0,false],[1,false],[2,false]]){
    for(const [g] of plant(form,level,models,close)){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++)reach=Math.max(reach,.259*Math.hypot(p.getX(i),p.getZ(i)))
    }
  }
  assert(reach>.75&&reach<1.167,form+' exceeds clearance')
  radii.set(form,reach)
}

const {world,area}=district()
const measurements=new Set(),active=new Set(),roads=new Set()
const id=(x,z)=>Math.round(40*x)+'/'+Math.round(40*z)
let blocks=0,stems=0,shortened=0,retained=0
for(const [key,text] of Object.entries(data)){
  const [i,j]=key.split('_').map(Number),x=i*1200,z=j*1200
  const tile={i,j,x,z},rows=lowBeds(tile)
  assert.equal(lowBeds(tile),rows)
  assert.equal(rows.length*7,atob(text).length)
  const cells=new Map()
  for(const g of rows){
    assert(g.x>=x&&g.x<x+1200&&g.z>=z&&g.z<z+1200)
    assert(Math.abs(g.yaw)<Math.PI&&g.h>=.6&&g.h<=1.9)
    assert(Math.min(g.rx,g.rz)>=.325&&Math.max(g.rx,g.rz)<=1.1)
    const k=id(g.x,g.z)
    assert(!measurements.has(k),'Repeated source '+k)
    measurements.add(k)
    const cell=Math.floor(g.x/60)+'_'+Math.floor(g.z/60)
    if(!cells.has(cell))cells.set(cell,new Map())
    cells.get(cell).set(k,g)
  }
  if(!all&&!sample.has(key))continue
  area(x+600,z+600,820)
  let checkLevels=sample.has(key)
  for(const [cell,records] of cells){
    const [ox,oz]=cell.split('_').map(t=>Number(t)*60)
    const block=()=>new District(world,ox,oz,60,0,1)
    const b=block()
    treesIn(b)
    const added=b.crowns.filter(t=>t.lowBed)
    if(!added.length)continue
    blocks++
    const site=new PlantingSite(b)
    const old=b.crowns.filter(t=>!t.lowBed),keys=new Set(old.map(t=>t.key))
    for(const t of resolvedTrees(site))if(!t.mast){
      assert(keys.has(t.key),'Lost measured stem')
      stems++
    }
    if(checkLevels){
      checkLevels=false
      for(const [level,quality] of [[0,2],[1,1],[2,1]]){
        const trial=new District(world,ox,oz,60,level,quality)
        treesIn(trial)
        const plants=trial.crowns.filter(t=>t.lowBed)
        if(level===2)assert.equal(plants.length,0)
        for(const p of plants)assert(records.has(id(p.x+ox,p.z+oz)))
      }
    }
    if(compare){
      // The block lies wholly on one sheet. With just this garden
      // survey held back, every other crown and obstacle must be identical.
      const table=lowBeds(world.at(b.cx,b.cz))
      const before=block(),saved=table.splice(0)
      try{treesIn(before)}finally{table.push(...saved)}
      assert.deepEqual(b.obstacles,before.obstacles)
      assert.deepEqual(old,before.crowns)
      retained+=old.length
    }
    for(const t of added){
      const u=t.x+ox,v=t.z+oz,k=id(u,v)
      assert(!active.has(k),'Duplicate placement '+k)
      active.add(k)
      const g=records.get(k)
      assert(g&&g.x===u&&g.z===v&&g.yaw===t.yaw,'Moved survey '+k)
      const f=t.rx/g.rx
      assert(Math.min(Math.abs(f-1),Math.abs(f-.782))<1e-6&&Math.abs(t.rz-f*g.rz)<1e-6)
      if(f<.99)shortened++
      assert(Math.abs(t.y-site.elevation(u,v))<.001&&t.h>=g.h&&t.h<=1.077*g.h)
      const r=radii.get(t.form)*Math.max(t.rx,t.rz)
      assert(gardenGap(site,u,v,r),'Fence, paved drive or tree at '+k)
      assert(site.clearOfPaths(u,v,r+.2),'Path clearance at '+k)
      assert(!touchesFurniture(site,u,v,r),'Fixture at '+k)
      const a=world.roadAt(u,v,16.4,usableRoad)
      assert(a.road.flags&128)
      if(a.road.name)roads.add(a.road.name)
    }
  }
}
assert.equal(measurements.size,1993)
assert(active.size>(all?450:35)&&roads.size>(all?230:16))
console.log({candidates:measurements.size,blocks,active:active.size,shortened,roads:roads.size,stems,retained})

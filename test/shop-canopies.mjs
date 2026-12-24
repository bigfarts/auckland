// Check the wall-to-pavement projections in the actual worker mesh.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {shopCanopies} from '../src/auckland/architecture-shop-canopy-data.js'
import {fitShopCanopies} from '../src/auckland/architecture-shop-canopy.js'

const {area,world}=district()
const counts={buildings:0,openWalls:0,fittedWalls:0,removed:0,fitted:0,doors:0,lights:0,triangles:[0,0,0]}

function checkRecord(m,wall,obs){
  const {i,reach}=obs,e=wall[i],a={retail:true,clear:5,units:[{grade:m.r[2]*.1}]}
  const run=(model,edge,surveyed)=>{
    const q={...a},lines=wall.slice()
    lines[i]=edge
    fitShopCanopies(model,lines,new Map([[edge,q]]),surveyed)
    return q.depth
  }
  assert.equal(run(m,e),reach)
  const changed=m.r.slice()
  changed[3]++
  assert.equal(run({...m,r:changed},e),undefined)
  assert.equal(run(m,{...e,cx:e.cx+.21}),undefined)
  assert.equal(run(m,e,new Set([e])),undefined)
}

function mesh(m,observations,level){
  const b=new District(world,m.x-.004,m.z-.004,.008,level,1)
  const face=b.face
  const rows=observations.map(()=>({covers:[],glass:0}))
  b.face=function(name,colour,a,c,d,...more){
    // Soffits start at the wall and return from the outer corner at
    // a constant elevation. Ignore thin fascia boards and their caps.
    const soffit=name==='paint'&&a[2]===0&&c[2]===0&&d[2]>1.3&&
      a[1]===c[1]&&a[1]===d[1]&&c[0]-a[0]>1.3
    if(soffit||name==='urbanGlass'){
      const at=b.worldPoint(0,0,0)
      for(let k=0;k<rows.length;k++){
        const {e}=observations[k]
        if(Math.hypot(at.x-e.cx,at.z-e.cz)>.01)continue
        if(soffit)rows[k].covers.push({depth:d[2],height:d[1]})
        else rows[k].glass++
      }
    }
    return face.call(this,name,colour,a,c,d,...more)
  }
  homes(b)
  let triangles=0
  for(const part of b.batches.values()){
    assert(part.p.every(Number.isFinite),m.id)
    triangles+=part.i.length/3
  }
  const labels=[...new Set(b.labels.map(q=>q[0]))].sort()
  return {rows,labels,triangles,lights:b.canopyLights?.length||0}
}

function snapshot(m,observations){
  const doors=streetEntrances(world,m).map(d=>[d.label.name,d.x,d.z,d.grade])
  const levels=[0,1,2].map(k=>mesh(m,observations,k))
  return {doors,levels}
}

for(const [id,record] of [...shopCanopies]){
  const x=record[2]*.1,z=record[3]*.1
  area(x,z,257)
  const m=[...world.houses(x,z,100)].find(q=>q.id===id)
  assert(m&&(m.r[6]===4||m.r[6]===5),id)
  const walk=retailWalk(m,world)
  const walls=walk.lines||edges(corners(m.r[1],m.s))
  const observed=[]
  for(let k=1;k<record.length;k+=6){
    const i=record[k],reach=record[k+4]*.1,top=record[k+5]*.1
    assert(!walk.fronts?.has(walls[i]))
    checkRecord(m,walls,{i,reach})
    observed.push({e:walls[i],reach,top})
    if(reach)counts.fittedWalls++
    else counts.openWalls++
  }
  const current=snapshot(m,observed)
  let previous
  shopCanopies.delete(id)
  try{previous=snapshot(m,observed)}
  finally{shopCanopies.set(id,record)}
  assert.deepEqual(current.doors,previous.doors)
  counts.buildings++
  counts.doors+=current.doors.length
  counts.lights+=previous.levels[0].lights-current.levels[0].lights
  assert.deepEqual(current.levels[2],previous.levels[2])
  for(const level of [0,1]){
    const a=previous.levels[level],c=current.levels[level]
    assert.deepEqual(c.labels,a.labels)
    counts.triangles[level]+=a.triangles-c.triangles
    for(let k=0;k<observed.length;k++){
      const {reach,top}=observed[k],prior=a.rows[k],now=c.rows[k]
      assert(prior.glass>0&&now.glass===prior.glass,id+' glazed opening lost')
      assert(prior.covers.length>0,id+' missing original soffit')
      assert.equal(now.covers.length,reach?prior.covers.length:0)
      for(const {depth,height} of now.covers){
        assert.equal(depth,reach)
        if(top)assert(top-height>.316&&top-height<.54,id+' fascia height')
      }
      if(!level)counts[reach?'fitted':'removed']+=prior.covers.length
    }
  }
}
assert.equal(counts.openWalls,136)
assert.equal(counts.fittedWalls,6)
assert.equal(counts.removed,254)
assert.equal(counts.fitted,16)
console.log(counts)

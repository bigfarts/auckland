// A change to roof aspect cannot establish new walls, windows or a chimney.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash,pathBounds,clamp} from '../src/auckland/world.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges,edgeLevel,eaveDrop} from '../src/auckland/roofs.js'
import {clearances} from '../src/auckland/architecture-balcony-sites.js'
import {stripClearances} from '../src/auckland/architecture-balcony-strips.js'
import {monoPages} from '../src/auckland/architecture-mono-data.js'
import {facadeModel,monoRoofs} from '../src/auckland/architecture-primary.js'
import {frontage,housePeriod} from '../src/auckland/architecture-front.js'
import {residence,finishes} from '../src/auckland/architecture-residence.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'
import {houseStoreys,wingStoreys} from '../src/auckland/architecture-storeys.js'
import {terrainBand} from '../src/auckland/architecture-foundation.js'

const {world,get,area}=district(),baseline=district()
const stats={homes:0,walls:0,highWindows:0,meshes:0}
const seed=m=>hash(m.x,m.z,m.id)
const palette=m=>withSeed(seed(m),()=>finishes(m,housePeriod(world,m),roofColour(m.r[5])))

function mesh(m,detail){
  const {r,s,x,z}=m,base=r[2]*.1,shape=corners(r[1],s),lines=edges(shape)
  const b=new District(world,x-30,z-30,60,detail,1)
  const layout=frontage(b,m,lines)
  withSeed(seed(m),()=>residence(b,m,shape,lines,base,null,roofColour(r[5])))
  const {p,n}=b.batch('housePane')
  const rail=b.batch('balustrade').i.length
  let top=-Infinity
  for(const block of b.finish().parts)
    for(let k=1;k<block.p.length;k+=3)top=Math.max(top,block.p[k]-base)
  const heads=lines.map(e=>{
    let high=-Infinity
    for(let k=0;k<p.length;k+=3){
      if(n[k]*e.nx+n[k+2]*e.nz<.98)continue
      const dx=p[k]+b.ox-e.cx,dz=p[k+2]+b.oz-e.cz
      if(Math.abs(dx*e.nx+dz*e.nz)>.23||Math.abs(dx*e.nz-dz*e.nx)>e.w*.5)continue
      high=Math.max(high,p[k+1]-base)
    }
    return high
  })
  stats.meshes++
  return {heads,top,layout,lines,b,rail}
}

for(const [key,data] of Object.entries(monoPages)){
  const s=get(key),map=monoRoofs(s.i,s.j)
  let old
  try{
    delete monoPages[key]
    old=baseline.get(key)
  }finally{monoPages[key]=data}
  for(const {id,kind} of map.values()){
    if(kind!==1&&kind!==2)continue
    const r=s.b.find(q=>q[0]===id),prior=old.b.find(q=>q[0]===id)
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const original={...m,r:prior}
    assert.deepEqual(facadeModel(m).r,prior)
    const p=palette(m)
    assert.deepEqual(p,palette(original),'facade '+id)
    area(m.x,m.z,135)
    stats.homes++
    const shape=corners(r[1],s),base=r[2]*.1,drop=eaveDrop(r)
    const skin=measuredHeight(r[12],shape,r[3]*.1,drop)
    skin.wall=r[3]*.1-drop;skin.style=r[8]
    for(const detail of [0,1]){
      // The ground survey is registered to the revised height. Compare
      // the roof change in isolation, then exercise the combined result.
      // A short landing can have its own narrow-strip measurement.
      // Each survey belongs to the fitted shape, including its height.
      const table=clearances.has(id)?clearances:stripClearances
      const evidence=table.get(id)
      table.delete(id)
      let before,fitted
      try{
        before=mesh(original,detail)
        fitted=mesh(m,detail)
      }finally{if(evidence)table.set(id,evidence)}
      const after=evidence?mesh(m,detail):fitted
      assert(after.rail<=fitted.rail,'ground survey added balcony glass '+id)
      const {layout,lines,b}=after
      assert.equal(layout.period,before.layout.period)
      if(prior[8])continue
      assert.equal(fitted.rail,before.rail,'balcony glass '+id)
      assert(after.top<=r[4]*.1+.49,'new stack above the roof '+id+' '+after.top)
      const e=layout.front
      const g=b.ground(e.cx,e.cz)-base
      const floor=stepPlan(world,m,layout)?.y??clamp(.327,g+.199,g+.782)
      const plate=prior[3]*.1
      const first=houseStoreys(p,prior,plate,plate,floor,0)
      const changed=houseStoreys(p,r,r[3]*.1,edgeLevel(e,skin),floor,drop,prior)
      assert.equal(changed.rows,first.rows,'front floors '+id)
      for(let j=0;j<lines.length;j++){
        const side=lines[j],{cx,cz,nx,nz,w}=side
        const label=[id,j,detail].join(' ')
        if(r[7]>=2&&before.heads[j]>3.85){
          assert(after.heads[j]>3.76,'missing upper window '+label)
          stats.highWindows++
        }
        if(side===e)continue
        const band=terrainBand(t=>b.ground(cx+nz*t,cz-nx*t)-base,w,null,detail)
        const previous=wingStoreys(first,plate,band).rows
        const high=edgeLevel(side,skin)
        const available=Math.max(1,Math.floor((high-band.storeyFoot-.122)/2.262))
        assert.equal(wingStoreys(changed,high,band).rows,Math.min(available,previous),label)
        stats.walls++
      }
    }
  }
}
assert(stats.highWindows>0&&stats.walls>0&&stats.homes>0)
console.log(stats)

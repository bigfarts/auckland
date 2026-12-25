// Compare original entrances with actual newly emitted houses using
// independent sheet and worker data. The street mesh contains the door
// panel, shutter, eaves, landing and canopy.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {Ray,Vector3} from '../../vendor/three/three.core.js'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {pathBounds} from '../../src/auckland/world.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../../src/auckland/architecture-steps.js'
import {readCellFaces} from '../../src/auckland/architecture-cell-facets.js'
import {extraFaces} from '../../src/auckland/architecture-extra-facets.js'

const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()

function first(parts,origin,direction){
  const ray=new Ray(origin,direction)
  let distance=Infinity
  for(const {p,i,id} of parts){
    if(id==='archRecess')continue
    for(let k=0;k<i.length;k+=3){
      A.fromArray(p,i[k]*3);B.fromArray(p,i[k+1]*3);C.fromArray(p,i[k+2]*3)
      if(ray.intersectTriangle(A,B,C,false,hit))distance=Math.min(distance,hit.distanceTo(origin))
    }
  }
  return distance
}

// Probe each tread as well as the landing on the walking grid.
function stairs(world,m,s){
  const heights=[]
  const {e}=s
  function at(x,z){
    const h=stoopHeight(world,m,e.cx+x*e.nz+z*e.nx,e.cz-x*e.nx+z*e.nz)
    heights.push(h)
  }
  for(const offset of [-.3,0,.3]){
    at(s.x+offset,s.depth*.4)
    for(let k=0;k<s.count;k++){
      const d=(k+.5)*s.run
      if(s.turn)at(s.originX+d*s.turn,s.originZ+offset)
      else at(s.x+offset,s.depth+d)
    }
  }
  return heights
}

function survey(world,m,tier){
  const b=new District(world,m.x-.01,m.z-.01,.02,tier,1)
  const f=frontage(b,m)
  const step=stepPlan(world,m,f)
  assert(f&&step&&f.door)
  const openings=[f.door,f.garage||f.wing?.garage,f.service]
  const access={
    steps:Object.fromEntries(Object.entries(step).filter(([key])=>key!=='e')),
    profile:openings.map(q=>q&&[q.x,q.z,q.nx,q.nz,q.w,q.t,q.y,q.head,q.reach]),
    period:f.period,levels:m.r[7],height:stairs(world,m,step)
  }
  const observed=!!(f.door.observed||step.observed||f.garage?.observed||f.service?.observed)
  homes(b)
  const {parts}=b.finish()
  // Horizontal rays hit the door and shutter at three stations across
  // their width. Upward rays check the approach under the finished eave.
  const panels=[],headroom=[]
  for(const [i,q] of openings.entries())if(q){
    const low=m.r[2]*.1+(i?q.y:step.y)
    const left=q.w*(i?.392:.254)
    const point=(u,v,y)=>new Vector3(q.x-b.ox+u*q.nz+v*q.nx,low+y,q.z-b.oz-u*q.nx+v*q.nz)
    for(const u of [-left,0,left]){
      for(const height of [.29,1.07,1.85,1.955]){
        const t=first(parts,point(u,.75,height),new Vector3(-q.nx,0,-q.nz))
        panels.push(Math.round(1000*t))
      }
      for(const v of [.18,.475]){
        const t=first(parts,point(u,v,1.68),new Vector3(0,1,0))
        headroom.push(Math.round(1000*(t+1.68)))
      }
    }
  }
  return {access,observed,panels,headroom}
}

function capture(pages){
  const {world,get,area}=district()
  const records=new Map()
  for(const [key,items] of pages){
    const s=get(key)
    for(const [,,,next] of items){
      const id=next[0],{x,z}=pathBounds(next[1],.1,s.x,s.z)
      area(x,z,165)
      const m=[...world.houses(x,z,1,true)].find(q=>q.id===id)
      assert(m,'Unregistered house '+id)
      const tiers=[0,1].map(tier=>survey(world,m,tier))
      records.set(id,{tiers,key,x,z,proposal:same(next[12],m.r[12])})
    }
  }
  return records
}

export function compareEntrances(entryFaces,active=false){
  const pages=Object.entries(entryFaces).map(([key,text])=>[key,readCellFaces(text).slice(2)])
  const original={...extraFaces}
  for(const key of Object.keys(extraFaces))delete extraFaces[key]
  const before=capture(pages)
  Object.assign(extraFaces,active?original:entryFaces)
  const after=capture(pages)
  for(const key of Object.keys(extraFaces))delete extraFaces[key]
  Object.assign(extraFaces,original)
  const results=[]
  for(const [id,a] of before){
    const b=after.get(id)
    assert(!a.proposal&&b.proposal,'Changed registration '+id)
    const row={id,key:a.key,x:a.x,z:a.z}
    row.tiers=a.tiers.map(({access,observed,panels,headroom},k)=>{
      const next=b.tiers[k]
      const moved=panels.filter((p,i)=>Math.abs(p-next.panels[i])>4||!Number.isFinite(p+next.panels[i])).length
      const close=next.headroom.filter((p,i)=>p<1950||p<2110&&p<headroom[i]-1).length
      return {observed,same:same(access,next.access),garage:!!access.profile[1],treads:access.steps.count,
        stairTests:access.height.length,panels:panels.length,moved,ceiling:Math.min(9000,...next.headroom),close}
    })
    results.push(row)
  }
  return results
}

export function clearEntrance(row){
  return row.tiers.every(t=>!t.observed&&t.same&&!t.moved&&!t.close)
}

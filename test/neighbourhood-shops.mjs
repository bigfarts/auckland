// node test/neighbourhood-shops.mjs
// Resolve every mapped shop in an otherwise residential shell against
// the live city archive. Exercise both the mesh and street workers, which
// can request their tiles in different orders during a fast walk.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {roofColour} from '../src/auckland/homes.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {commercialUse,commercialSites} from '../src/auckland/architecture-retail-use.js'
import {neighbourhoodShop} from '../src/auckland/architecture-neighbourhood.js'
import {shopEntries} from '../src/auckland/architecture-shop-entries.js'
import {adjoiningShells,coveredSills} from '../src/auckland/architecture-opening-clearance.js'
import {shoppingBlock} from '../src/auckland/architecture-mall.js'

const {world,area}=district()
const triangles=[0,0,0],labels=[0,0,0]
let sites=0,tenants=0,samples=0,retired=0
function units(faces){
  return faces.filter(f=>f.units?.length).flatMap(f=>f.units.map(u=>[f.e,u]))
}
function blocked(hits,x,z){
  return hits.some(([u,v,w,d,yaw])=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return Math.abs((x-u)*c-(z-v)*s)<w+.231&&Math.abs((z-v)*c+(x-u)*s)<d+.231
  })
}

function checkWindows(b,m,faces,part){
  const base=m.r[2]*.1,neighbours=adjoiningShells(world,m,base)
  if(!neighbours)return
  const p=part.p
  for(const {e}of faces){
    const spans=coveredSills(neighbours,e)
    if(!spans)continue
    // Midpoint of each glazing quad in the facade frame.
    for(let i=0;i<p.length;i+=12){
      const x=b.ox+.5*(p[i]+p[i+6])-e.cx,z=b.oz+.5*(p[i+2]+p[i+8])-e.cz
      if(Math.abs(x*e.nx+z*e.nz)>.158)continue
      const u=x*e.nz-z*e.nx,y=.5*(p[i+1]+p[i+7])-base
      assert(!spans.some(q=>y<q.top&&u>q.l&&u<q.r),'Glazed party wall '+m.id)
    }
  }
}

for(const [id,site]of commercialSites()){
  const points=site.slice(3)
  const x=points.reduce((s,p)=>s+p[0],0)/points.length
  const z=points.reduce((s,p)=>s+p[1],0)/points.length
  area(x,z,109)
  const m=[...world.houses(x,z,56)].find(h=>h.id===id)
  assert(m,'No loaded shell for '+id)
  const r=recoverRoof(m.r),data=commercialUse(m.r)
  if(!data){
    assert(![1,2].includes(m.r[6]))
    retired++
    continue
  }
  assert(!dwelling(r),'Active domestic frontage at shop '+id)
  const expected=units(shopEntries(world,m))
  sites++
  tenants+=points.length
  // The covered loading-bay site has a connected lower terrace. Its
  // nearest surface road is on the roof so it gets no inferred driveway.
  if(id!==-1091483656)assert.equal(expected.length,points.length,'Missing path endpoint '+id)
  for(const level of [0,1,2]){
    const b=new District(world,x-48,z-48,96,level,1)
    const outline=corners(r[1],m.s),lines=edges(outline)
    const result=withSeed(hash(x,z,id),()=>neighbourhoodShop(
      b,m,outline,lines,r[2]*.1,undefined,roofColour(r[5]),profile(m)))
    assert(result,'Unclaimed shop '+id)
    const actual=units(result.faces)
    assert.equal(actual.length,points.length,'Incomplete tenancy fit at '+id)
    for(const [e,u]of actual){
      const {door}=u
      assert(door&&u.grade===door.grade,'No surveyed grade at door '+id)
      if(expected.length){
        assert(expected.some(([f,v])=>Math.hypot(
          f.nx-e.nx,f.nz-e.nz,v.door.x-door.x,v.door.z-door.z,v.grade-u.grade)<.002),
          'Shop and forecourt disagree at '+id)
      }
      for(let i=0;i<9;i++){
        const t=.27+i*.111
        assert(!blocked(b.obstacles,door.x+e.nx*t,door.z+e.nz*t),'Blocked entrance at '+id)
        samples++
      }
    }
    const names=b.labels.map(q=>q[0])
    if(level<2)for(const [,,name]of points)if(name){
      assert(names.includes(name),'Missing storefront sign at '+id)
      labels[level]++
    }
    for(const [,,y,z,,w,h,,bg,kind]of b.labels){
      assert(Number.isFinite(y+z+w+h)&&w>0&&h>0)
      if(kind==='vinyl')assert(bg!=null)
    }
    for(const part of b.finish().parts){
      if(part.id==='housePane'&&level<2)checkWindows(b,m,result.faces,part)
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite),id+' '+part.id)
      for(let i=0;i<part.n.length;i+=3)
        assert(part.n[i]||part.n[i+1]||part.n[i+2],'Collapsed face at '+id+' '+part.id)
      triangles[level]+=part.i.length/3
    }
  }
}
assert(sites>130&&tenants>=sites)
// The street worker also creates shop rows outside the tile owning a
// large building. It must recognise a civic facade without waiting for
// the tile with its centre, even when next door really is a mall.
for(const [x,z,civic,retail]of [[-5530,-26963,3855770,4678903],[-10427,2300,3674234]]){
  area(x,z,278)
  const b=new District(world,x-80,z-80,160,0,1)
  const houses=[...world.houses(x,z,212)]
  const own=houses.find(m=>m.id===civic)
  assert(own)
  assert.equal(shoppingBlock(b,own),null)
  if(retail)assert(shoppingBlock(b,houses.find(m=>m.id===retail))?.fronts.size)
}
console.log({sites,tenants,retired,samples,labels,triangles:triangles.map(q=>Math.round(q/sites))})

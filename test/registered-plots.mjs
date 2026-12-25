// node test/registered-plots.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {nearSegment} from '../src/auckland/world.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {registeredBed} from '../src/auckland/vegetation-photo-beds.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {treesIn} from '../src/auckland/forest.js'
import {canopyDay,lightDay,seasonalFamily} from '../src/auckland/canopy-calendar.js'
import {canopyCell} from '../src/auckland/canopy-light.js'

const {world,area}=district()
const cx=-4495,cz=-27379
area(cx,cz,196)
const houses=[...world.houses(cx,cz,76)]
const gap=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
const walk=[...world.segments(cx,cz,75)].flatMap(vergeLanes)
const owners=[-702157867390,-702157851838,-702157850655]
const summer=lightDay(canopyDay('2026-01-15')),winter=lightDay(canopyDay('2026-07-15'))
assert.deepEqual([summer,winter],[46,193])
// NZVD2016 tops of low, non-ground returns in each image mask.
// Overlapping samples constrain clumps rather than individual species.
const tops=[
  [21.63,21.63,21.81,21.81,21.60,21.57,21.55],
  [25.88,25.85,25.89,25.89,25.89,26.01],
  [26.80,26.57,26.44,27.08,26.88,26.42,26.42,27.10,27.19,27.23,26.92]
]
const cache=new Map()
const geometry=new Map(['sedge','shrub'].map(k=>[k,[
  ...plant(k,0,cache,true),...[0,1,2].flatMap(l=>plant(k,l,cache))
]]))
let vertices=0,residual=0,footway=Infinity,paved=Infinity
function run(level){
  const b=new District(world,cx-48,cz-48,96,level,1)
  const site=new PlantingSite(b),list=[]
  const paths=houses.flatMap(m=>frontagePlan(b,m)?.paths??[])
  treesIn(b)
  for(const [i,id] of owners.entries()){
    const m=houses.find(q=>q.id===id)
    const q=frontagePlan(b,m)
    const e=q.f.wing.front
    assert(q.f.slab.open)
    assert.deepEqual(q.yard.base,[e.x,e.z,e.nz,-e.nx])
    const ring=m.r[1].slice()
    ring[0]++
    const stale={...m,r:[id,ring,...m.r.slice(2)]}
    // Frontage layouts are cached by building ID per render job.
    const next=new PlantingSite(new District(world,cx-48,cz-48,96,level,1))
    assert(!registeredBed(next,stale,()=>assert.fail('Stale wall')))
    const old=list.length
    assert(registeredBed(site,m,(_,form,x,z,h,r,profile)=>{
      const match=b.crowns.filter(c=>c.form===form&&Math.hypot(c.x+b.ox-x,c.z+b.oz-z)<.01)
      assert.equal(match.length,1)
      const t=match[0]
      list.push(t.key)
      assert(!site.paved(x,z))
      assert(site.clear(x,z,profile.margin,profile.wall))
      assert(Math.abs(site.elevation(x,z)-t.y)<.002)
      assert.equal(seasonalFamily(form),0)
      const depth=day=>canopyCell({...t,x,z},day,.5,t.rx*t.rz*t.h)
      assert.equal(depth(summer),depth(winter))
      const [{data:a}]=treePacket([t],1)
      const side=walk.filter(p=>gap(x,z,p)<p.half+2)
      const privatePaths=paths.filter(p=>gap(x,z,p)<(p.kerbHalf??p.half)+2)
      let top=0
      for(const [g] of geometry.get(form)){
        const p=g.attributes.position
        for(let k=0;k<p.count;k++){
          const u=p.getX(k),v=p.getY(k),w=p.getZ(k)
          const X=x+a[0]*u+a[4]*v+a[8]*w,Z=z+a[2]*u+a[6]*v+a[10]*w
          top=Math.max(top,a[13]+a[1]*u+a[5]*v+a[9]*w)
          for(const f of side)footway=Math.min(footway,gap(X,Z,f)-f.half)
          for(const f of privatePaths){
            let half=f.half
            if(f.kerbRun){
              const dx=f.bx-f.ax,dz=f.bz-f.az
              const d=((X-f.ax)*dx+(Z-f.az)*dz)/Math.hypot(dx,dz)
              half+=Math.max(0,Math.min(1,d/f.kerbRun))*(f.kerbHalf-half)
            }
            paved=Math.min(paved,gap(X,Z,f)-half)
          }
          vertices++
        }
      }
      const expected=tops[i][list.length-old-1]
      residual=Math.max(residual,Math.abs(top-expected))
    }))
    assert.equal(list.length-old,tops[i].length)
  }
  return list
}
assert.deepEqual(run(0),run(1))
assert(Number.isFinite(footway)&&Number.isFinite(paved))
assert(footway>1.14&&paved>.036&&residual<.105)
console.log({stations:tops.flat().length,vertices,footway,paved,residual})

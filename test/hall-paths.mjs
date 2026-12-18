// Check each exterior entrance at the mapped large retail centres. A
// strip of concrete joins the real door to the pre-existing survey,
// including splayed gaps around the ends of parked rows.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {retailEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {within} from '../src/auckland/world.js'
import {roadLayers} from '../src/auckland/paving.js'
import {occupiedSpaces} from '../src/auckland/parking-cars.js'
import {bayCar} from '../src/auckland/parking-bay.js'
import {body} from '../scripts/auckland/parking_rules.mjs'

const {area,world}=district()
const pages=new Map(),parked=new Map()
function cars(i,j){
  const key=i*65536+j
  if(!parked.has(key)){
    const b=new District(world,i*60,j*60,60,0,1),list=[]
    for(const pose of occupiedSpaces(b)){
      const car=bayCar(b,pose)
      if(car)list.push(body(car))
    }
    parked.set(key,list)
  }
  return parked.get(key)
}
function page(x,z){
  const i=Math.floor(x/60),j=Math.floor(z/60),key=i*65536+j
  if(pages.has(key))return pages.get(key)
  const b=new District(world,i*60,j*60,60,0,1)
  const {areas}=roadLayers(b,12)
  const site=new PlantingSite(b,8),fleet=[]
  for(let a=i-1;a<=i+1;a++)for(let c=j-1;c<=j+1;c++)fleet.push(...cars(a,c))
  const block={site,fleet,areas:areas.filter(q=>q.k!==8)}
  pages.set(key,block)
  return block
}
function covers(q,x,z){
  const u=x-q.x,v=z-q.z
  return within(q.p,u,v,.1)&&!q.holes?.some(h=>within(h,u,v,.1))
}
const sites=[
  [3824531,-3674,-13976,28],[3860165,-3615,-14967,7],
  [4679330,-3186,-14052,16],[4097344,13969,8461,13],
  [4678993,10587,14856,5],[3674354,-10591,2532,0]
]
let doors=0,probes=0,min=100
for(const [id,cx,cz,count] of sites){
  area(cx,cz,682)
  const m=Array.from(world.houses(cx,cz,131)).find(m=>m.id===id)
  assert(m,'missing site '+id)
  const list=retailEntrances(world,m)
  assert.equal(list.length,count,id+' exterior doors')
  for(const {x,z,nx,nz,w} of list){
    const {site,areas,fleet}=page(x,z)
    const near=fleet.filter(p=>Math.abs(p.x-x)+Math.abs(p.z-z)<12)
    for(const off of [-.49,0,.49])for(let j=4;j<=43;j++){
      const a=x+.1*j*nx+off*w*nz,c=z+.1*j*nz-off*w*nx
      const location=id+' '+a.toFixed(2)+' '+c.toFixed(2)
      assert(site.paved(a,c)||areas.some(q=>covers(q,a,c))||
        world.roadAt(a,c,0,r=>r.k<15),'unsealed '+location)
      if(j<=20){
        assert(!world.blocked(a,c,.195,b=>!insideArcade(b,a,c,.195,world)),'wall '+location)
        for(const p of near){
          const dx=a-p.x,dz=c-p.z
          const du=Math.max(0,Math.abs(dx*p.tx+dz*p.tz)-p.d)
          const dv=Math.max(0,Math.abs(dx*p.tz-dz*p.tx)-p.w)
          min=Math.min(min,Math.hypot(du,dv))
          assert(min>.202,'parked vehicle '+location)
        }
      }
      probes++
    }
    doors++
  }
}
console.log({doors,probes,blocks:pages.size,minCarMetres:min})

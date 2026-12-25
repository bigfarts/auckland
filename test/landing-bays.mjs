// node test/landing-bays.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bankParked} from '../src/auckland/architecture-landing-cars.js'
import {officeCourt,east,south,siteX,siteZ,
  places,spaceRing} from '../src/auckland/architecture-landing-bays.js'
import {bankEdge,bankPlants} from '../src/auckland/architecture-landing-bank.js'
import {bankPaint,lips} from '../src/auckland/architecture-landing-office.js'
import {occupancy,rows} from '../src/auckland/architecture-landing-bay-data.js'
import {parkingCars} from '../src/auckland/parking-cars.js'
import {bayPose} from '../src/auckland/parking-bay.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {treesIn} from '../src/auckland/forest.js'
import {within,hash} from '../src/auckland/world.js'
import {inSpace,support,overlaps,touches} from '../scripts/auckland/parking_rules.mjs'
import {addPages,scanPage} from '../scripts/auckland/parking_collision.mjs'

const {area,world,get}=district()
area(1422,14634,400)
const s=get('1_12')
assert(officeCourt(s))
for(const change of [
  page=>page.b.find(r=>r[0]===-755813734)[1][0]++,
  page=>page.a[14][2][1]++,
  page=>page.a[16][2][7]++,
  page=>page.a.push([7,'',Array(5).fill([2461,2436]).flat()]),
  page=>page.r.find(r=>r[0]===755813729)[7][2]++,
  page=>page.r.find(r=>r[0]===817820375)[2]++,
  page=>page.l.find(l=>l[3][0]===2088&&l[3][1]===2992)[1]=11
]){
  const page={...s,...structuredClone({l:s.l,a:s.a,r:s.r,b:s.b})}
  change(page)
  assert(!officeCourt(page))
  const b=new District({at:()=>page},1270,14450,420,0,1)
  assert.equal([...bankParked(b)].length,0)
  bankPaint(null,null,b)
  bankPlants(b,assert.fail)
}
const all=new District(world,1250,14440,400,0,1)
// Verify both amber tactile pads, the wet paint channels and their
// orientation against the source axis at walking and distant scales.
const {deck,deckLayouts}=await import('../src/auckland/airport-finish.js')
const {deckBasis}=await import('../src/wgsl/surfaces/ground-functions.wgsl.js')
const bounds=deckLayouts.find(q=>q.origin[0]===siteX&&q.origin[1]===siteZ)
assert(Math.abs(Math.sin(bounds.origin[2])-south)<1e-6)
assert.match(deckBasis,/vec2f\(1467\.51f, 14698\.917f\)/)
for(const far of [false,true]){
  const pads=[],ink=far?{tar:'#d70000',roadWhite:'#ffed00',roadAmber:'#ffda00'}:deck
  const colour=far?ink.roadAmber:ink.amber
  const g=new Proxy({fillRect(x,z,w,d){
    if(this.fillStyle===colour&&w>4&&d<1)pads.push([x,z,w,d])
  }},{get:(o,key)=>o[key]??(()=>{})})
  bankPaint(g,ink,all,0,far?s:null)
  assert.deepEqual(pads,[[-2.16,-34.34,4.26,.652],[-2.16,-27.25,4.26,.652]])
  const [l,t,r,d]=bounds.rect
  for(const [x,z,w,h] of pads)assert(x>l&&x+w<r&&z>t&&z+h<d)
}
const local=(x,z)=>[(x-siteX)*east+(z-siteZ)*south,(z-siteZ)*east-(x-siteX)*south]
const planted=new Map()
bankPlants(all,(_,[x,z],soil,form,h,r)=>{
  assert(Number.isFinite(soil)&&!world.blocked(x,z))
  planted.set(hash(x,z,6184),{x,z,r:form==='verge'?.343:r*.54})
})
assert.equal(planted.size,386)
const seen=new Set(),drawn=new Set()
for(let i=21;i<=25;i++)for(let j=242;j<=245;j++){
  const b=new District(world,i*60,j*60,60,0,1)
  treesIn(b)
  for(const q of b.crowns)if(planted.has(q.key)){
    assert(!seen.has(q.key))
    seen.add(q.key)
  }
  parkingCars(b)
  for(const [id] of b.cars){
    assert(!drawn.has(id))
    drawn.add(id)
  }
}
assert.equal(seen.size,planted.size)
const pages=new Map(),cars=[]
const routes=Array.from(world.segments(1422,14634,160)).filter(r=>
  [755813728,755813729,817820372,817820373,817820374,817820375,817820376,817820377,
   1089394334,1089394335,1089394336].includes(r.id))
assert.equal(new Set(routes.map(r=>r.id)).size,11)
const slots=[...places(rows)],data=atob(occupancy)
assert.equal(slots.length,509)
assert.equal(slots.length,data.length)
for(const [i,place] of slots.entries()){
  const p=spaceRing(s,place)
  const code=data.charCodeAt(i)
  if(!code)continue
  const pose=bayPose(s,p,code)
  assert(inSpace(s,p,pose))
  const {x,z}=pose
  const b=level=>new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
  const q=support(b(0),pose)
  assert(q&&support(b(1),pose)&&drawn.has(pose.id))
  assert(!cars.some(a=>overlaps(a,q,.079)||a.id===pose.id))
  assert(!routes.some(r=>touches(q,r,.054)))
  const [u,v]=local(x,z)
  assert(Math.abs(u)>7.1||v< -64.21)
  for(const root of planted.values()){
    const a=(x-root.x)*q.tx+(z-root.z)*q.tz
    const c=(x-root.x)*q.tz-(z-root.z)*q.tx
    assert(Math.hypot(Math.max(0,Math.abs(a)-q.d),Math.max(0,Math.abs(c)-q.w))>root.r+.18)
  }
  cars.push(q)
  addPages(world,pages,q)
}
assert.equal(cars.length,344)
const stats={cars:0,blocks:0,triangles:0}
for(const page of pages.values())scanPage(world,page,stats)
assert(!cars.some(q=>q.skip))
assert(stats.triangles>0)

// Both mapped walls remain in the streetscape. Footpaths and drive
// surfaces retain the same routing through the signed site.
assert(!Array.from(forecourts(world,siteX,siteZ,40)).some(q=>q.w>150&&q.depth>14))
const b=new District(world,1370,14610,180,0,1)
const entries=survey(b,31)
assert.equal(entries.lines.filter(q=>bankEdge(b,q)).length,4)
boundaries(b,entries)
assert(b.obstacles.length>15)
let walked=0
for(const r of routes){
  const n=Math.ceil(Math.hypot(r.bx-r.ax,r.bz-r.az)/.18)
  for(let i=0;i<=n;i++){
    const x=r.ax+(r.bx-r.ax)*i/n,z=r.az+(r.bz-r.az)*i/n
    const [u,v]=local(x,z)
    if(u< -130||u>85||v> -20||v< -106)continue
    assert(!lips.some(p=>within(p,u,v)))
    if(Math.abs(u)<.8){
      assert(!world.blocked(x,z,.17))
      for(const [a,c,w,d,yaw] of b.obstacles){
        const x1=x-a,z1=z-c
        assert(Math.abs(x1*Math.cos(yaw)-z1*Math.sin(yaw))>w+.19||
          Math.abs(x1*Math.sin(yaw)+z1*Math.cos(yaw))>d+.19)
      }
      walked++
    }
  }
}
assert(walked>90)
const actual=[...bankParked(all)]
assert.deepEqual(actual.map(q=>q.id),cars.map(q=>q.id))
console.log('35 Landing Drive',slots.length,'bays',cars.length,'cars',seen.size,'plants',
  walked,'walk probes',stats.triangles,'collision triangles')

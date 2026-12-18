import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {graftonBridge,graftonApron} from '../src/auckland/architecture-grafton.js'
import {graftonLength as length,graftonXY,graftonGrade,graftonLamps,graftonGlass,step} from '../src/auckland/architecture-grafton-plan.js'

const {area,world}=district()
area(1347,317,331)
const {bridges}=world
const links=[...bridges.owners.values()].flat().filter(q=>q.route.graftonLink)
assert.equal(new Set(links.map(q=>q.route.id)).size,6)
assert.equal(graftonLamps.length,22)
assert(bridges.grafton)
const finite=data=>data.every(Number.isFinite)
let walked=0,maxStep=0
for(const v of [-4.548,-4.08,-1.852,0,1.852,4.08,4.548]){
 let h=null
 for(let j=0;j<=566;j++){
   const u=j*length/566,[x,z]=graftonXY(u,v)
   const d=bridges.at(x,z,world.terrain(x,z),h)
   assert(d?.route?.grafton||d?.route?.graftonLink)
   if(h!=null)maxStep=Math.max(maxStep,Math.abs(d.height-h))
   h=d.height
   const y=graftonGrade(u)+(Math.abs(v)>3.8?step:0)
   assert(Math.abs(y-h)<.024)
   if(Math.abs(v)>4&&u>2&&u<length-2)assert(d.walk&&Math.abs(d.off)<d.radius-.224)
   walked++
 }
}
assert(maxStep<.023)
for(const s of links){
 const p=bridges.at(s.x,s.z,world.terrain(s.x,s.z),s.a.y)
 assert.equal(p?.route.id,s.route.id)
 assert(Math.abs(s.a.y-s.b.y)<s.d*.075)
}
for(const u of [1,56,82,114,165,181,238,274])for(const s of [-1,1]){
 const [x,z]=graftonXY(u,5.294*s)
 const d=bridges.at(x,z,world.terrain(x,z),graftonGrade(u)+step)
 assert(d?.walk&&Math.abs(d.off)>d.radius-.224)
}
// Intersect vertical road probes with the rendered arch, girders, pier
// bases and ties. This catches a plausible looking support through a lane.
const lanes=[]
for(let u=165;u<282.5;u+=.316)for(let v=-4.55;v<5;v+=.903){
 const [x,z]=graftonXY(u,v),g=world.terrain(x,z)
 const lower=world.motorways.at(x,z,g,null,0)
 if(!lower)continue
 const match=bridges.at(x,z,g,lower.height)
 assert.equal(match?.route.id,lower.route.id)
 lanes.push({x,z,y:lower.height,min:Infinity})
}
const triangles=[]
let peak=0
function inspect({i,p},ox,oz){
 const verts=Array.from({length:p.length/3},(_,j)=>[ox+p[j*3],p[j*3+1],oz+p[j*3+2]])
 const low=lanes.filter(t=>Math.abs(t.x-ox-30)<44&&Math.abs(t.z-oz-30)<44)
 if(!low.length)return
 for(let j=0;j<i.length;j+=3){
   const a=verts[i[j]],b=verts[i[j+1]],c=verts[i[j+2]]
   const dx=b[0]-a[0],dz=b[2]-a[2],u=c[0]-a[0],v=c[2]-a[2],det=dx*v-dz*u
   if(Math.abs(det)<1e-7||Math.min(a[1],b[1],c[1])>67.99)continue
   for(const t of low){
     const x=t.x-a[0],z=t.z-a[2]
     const l=(x*v-z*u)/det,k=(z*dx-x*dz)/det
     if(l>=0&&k>=0&&l+k<=1)t.min=Math.min(t.min,a[1]+(b[1]-a[1])*l+(c[1]-a[1])*k-t.y)
   }
 }
}
for(let level=0;level<3;level++){
 let total=0
 for(let i=20;i<=24;i++)for(let j=3;j<=6;j++){
   const b=new District(world,i*60,j*60,60,level,1)
   graftonBridge(b)
   for(const s of links)if(b.covers(s.x,s.z))graftonApron(b,s)
   let count=0
   for(const part of b.finish().parts){
     assert(finite(part.p)&&finite(part.u))
     if(part.id==='bridgeRoad')assert.equal(part.lining.length,part.p.length/3*4)
     if(!level)inspect(part,b.ox,b.oz)
     count+=part.i.length/3
   }
   peak=Math.max(peak,count)
   total+=count
 }
 triangles.push(total)
}
assert(peak<50000)
assert(lanes.length>900)
const clearance=Math.min(...lanes.map(p=>p.min))
assert(clearance>5.25&&clearance<10,`motorway clearance ${clearance}`)
const src=readFileSync(new URL('../Auckland-data/skyline.js',import.meta.url),'utf8')
const {skyline}=JSON.parse(gunzipSync(Buffer.from(src.split('"')[3],'base64')))
const cells=skyline.map(([i,j,rows])=>[i,j,rows.filter(r=>graftonGlass(r[0]))]).filter(t=>t[2].length)
const far=blocks(cells)
assert(far?.position&&finite(far.position))
assert(far.index.length/3<8500)
assert(new Set(far.owner).size>6)
triangles.push(far.index.length/3)
console.log('Grafton Bridge',{triangles,peak,walked,maxStep,lanes:lanes.length,clearance})

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {universityBuilding} from '../src/auckland/university.js'
import {hallParking} from '../src/auckland/university-hall-forecourt.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {displayFloors,openDisplays} from '../src/auckland/architecture-showroom-floors.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area}=district()
area(1477,158,176)
const top=new Map([[-813557415,109.303],[-1088389136,96.658],[-1167684912,52.713]])
const halls=[...world.houses(1477,158,160)].filter(m=>top.has(m.id))
assert.equal(halls.length,3)
const asset=new URL('../Auckland-data/skyline.js',import.meta.url)
const {skyline}=JSON.parse(gunzipSync(Buffer.from(readFileSync(asset,'utf8').split('"')[3],'base64')))
const city=skyline.flatMap(([i,j,rows])=>rows.filter(r=>top.has(r[0])).map(r=>[i,j,[r]]))
assert.equal(city.length,halls.length)
const peak=p=>p.reduce((h,t,k)=>k%3===1?Math.max(h,t):h,-Infinity)
const check=(p,i)=>{
 assert(p.every(Number.isFinite))
 assert(i.every(n=>n>=0&&n<p.length/3))
 assert.equal(i.length%3,0)
}
const triangles=[0,0,0,0]
for(const m of halls){
 const far=blocks([city.find(q=>q[2][0][0]===m.id)])
 check(far.position,far.index)
 const skylineTop=peak(far.position)
 assert(Math.abs(top.get(m.id)-skylineTop)<.005)
 triangles[3]+=far.index.length/3
 for(let level=0;level<3;level++){
   const b=new District(world,1440,120,60,level,1)
   assert(universityBuilding(b,m))
   const data=b.finish()
   let high=-Infinity
   for(const {p,i,u} of data.parts){
     check(p,i)
     assert(u.every(Number.isFinite))
     triangles[level]+=i.length/3
     high=Math.max(high,peak(p))
   }
   assert(Math.abs(high-skylineTop)<.005)
   if(!level&&m.id===-1167684912)assert(data.labels.some(l=>l[0]==='Waipārūrū Hall'))
 }
}
assert(triangles[0]<17500&&triangles[3]<4000)

// The entrance straddles a cross-fall. Check all the way across the
// double doors, including the narrow silver sill on the leading edge.
const portal=halls.find(m=>m.id===-1167684912)
const e=edges(corners(portal.r[1],portal.s))[11]
const walk=new District(world,1440,120,60,0,1)
// Reproject the terrain cut into the coordinates of the actual slab.
// It must cover both ends of the reception and stop inside each wall.
const cuts=displayFloors(walk,2)
assert.equal(cuts.length,1)
let basis,cornersChecked=0
openDisplays({
  save(){},restore(){},
  transform(...args){basis=args},
  fillRect(l,f,w,d){
    const [a,b,c,g,x,z]=basis
    for(const u of [l,l+w])for(const v of [f,f+d]){
      const dx=x+u*a+v*c-e.x,dz=z+u*b+v*g-e.z
      const along=dx*e.nz-dz*e.nx,depth=-dx*e.nx-dz*e.nz
      const offset=u===l?along:e.w-along
      cornersChecked++
      assert(offset>.05&&offset<.25)
      assert(v===f?depth>8&&depth<8.57:depth>0&&depth<.2)
    }
  }
},cuts)
assert.equal(cornersChecked,4)
let riser=0
for(let j=-16;j<=16;j++){
 const u=e.w-4.045+j*.1,v=.674
 const x=e.x+e.nz*u+e.nx*v,z=e.z-e.nx*u+e.nz*v
 const step=47.089-groundAt(walk,x,z)-.132
 assert(step>-.002&&step<.178)
 riser=Math.max(riser,step)
}

// The kerb turns across some of the older parking lines. No vehicle
// may cross the cut or be emitted by two adjacent districts.
let clearance=Infinity
const cars=new Set()
for(let i=23;i<=24;i++)for(let j=1;j<=3;j++){
 const b=new District(world,i*60,j*60,60,0,1)
 hallParking(b)
 for(const [id,,x,y,z,angle] of b.cars){
   assert(!cars.has(id))
   cars.add(id)
   assert(Math.abs(y-b.ground(x,z)-.124)<.085)
   const c=Math.cos(angle),s=Math.sin(angle)
   for(const w of [-.91,.91])for(const t of [-2.32,2.32]){
     const d=sealDistance(world,x+s*t+c*w,z+c*t-s*w,2)
     clearance=Math.min(clearance,d)
   }
 }
}
assert.equal(cars.size,8)
assert(clearance>.18)
console.log('Waipārūrū Hall',{triangles,riser,cars:cars.size,clearance})

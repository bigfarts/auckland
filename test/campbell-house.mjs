import{district} from './district.mjs'
import{District} from '../src/auckland/batch.js'
import{hash}from '../src/auckland/world.js'
import{withSeed}from '../src/mesh.js'
import{campbellHouse}from '../src/auckland/architecture-campbell-house.js'
import{completedCampbell,replaceExcavation,podium,tower}from '../src/auckland/architecture-campbell-mass.js'
import{campbellDoors} from '../src/auckland/architecture-campbell-doors.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {blocks} from '../src/auckland/outlook-build.js'

const raw=readFileSync('Auckland-data/skyline.js','utf8').split('"')[3]
const {skyline}=JSON.parse(gunzipSync(Buffer.from(raw,'base64')))
const orig=skyline.flatMap(q=>q[2]).find(r=>r[0]===3972549)
const updated=replaceExcavation(orig)
assert(completedCampbell(updated))
assert.equal(replaceExcavation(updated),updated)
const newer=structuredClone(orig)
newer[1][0]++
assert.equal(replaceExcavation(newer),newer)
assert(!completedCampbell(newer))
const far=blocks([[1,-1,[orig]]])
const ys=far.position.filter((p,i)=>i%3===1)
for(const y of [35.13,75.1,77.091])assert(ys.some(v=>Math.abs(v-y)<.001))
assert(Math.abs(Math.max(...ys)-77.091)<.001)

const {world,area}=district()
area(1380,-425,371)
const m=[...world.houses(1380,-425,100)].find(m=>m.id===3972549)
assert(completedCampbell(m.r))
assert.equal(campbellDoors(world).length,2)
assert.equal(podium.length,21)
assert.equal(tower.length,23)
const triangles=[]
for(let level=0;level<3;level++){
 const b=new District(world,1275,-528,206,level,1)
 withSeed(hash(m.x,m.z,m.id),()=>campbellHouse(b))
 const {parts,labels}=b.finish()
 let n=0
 for(const q of parts){
  if(!q.p.every(Number.isFinite)||!q.u.every(Number.isFinite)||q.c.some(v=>(v&0x7c00)===0x7c00))throw Error(q.id)
  n+=q.i.length/3
 }
 triangles.push(n)
 if(level<2)assert(labels.some(q=>q[0]==='wicked Chicken'))
}
assert(triangles[0]>triangles[1]&&triangles[1]>triangles[2]&&triangles[2]>1200)
console.log({triangles,skyline:far.index.length/3})

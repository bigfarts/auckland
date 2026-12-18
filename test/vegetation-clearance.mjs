// node test/vegetation-clearance.mjs
// Recheck the cached support table with
// node scripts/auckland/vegetation-profiles.mjs --check
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treesIn} from '../src/auckland/forest.js'
import {treeAxes,treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {maintainedVerge} from '../src/auckland/vegetation-verge.js'

const {world,area}=district()
const surveyed=new Map(),forms=new Map()
function stand(x,z){
  const ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60
  const label=ox+','+oz
  area(x,z,250)
  if(surveyed.has(label))return surveyed.get(label)
  const b=new District(world,ox,oz,60,0,1)
  treesIn(b)
  surveyed.set(label,b)
  return b
}
function measured(x,z,key){
  const b=stand(x,z)
  const t=b.crowns.find(t=>t.key===key)
  assert.ok(t,'Missing measured stem '+key)
  const [{form,data:m}]=treePacket([t],b.quality)
  assert.ok(m.every(Number.isFinite),form+' transform')
  const px=b.ox+m[12],pz=b.oz+m[14]
  assert.ok(Math.abs(groundAt(b,px,pz)-t.y)<.02,'Detached root '+key)
  return {b,t,m,x:px,z:pz,form}
}

// Inspect the actual packed vertices. A high limb can reach over an
// adjacent lane. A shrub at eye level must not fill the public route.
function coverage(site,id,cap){
  const {b,t,x,z,m,form}=site
  const ways=[...world.segments(x,z,17)].filter(r=>r.id===id)
  assert.ok(ways.length,'No segment '+id)
  const parts=gardenForms.has(form)?plant(form,0,forms):crown(form,0,forms)
  let low=0,overhang=0
  for(const [mesh] of parts){
    const p=mesh.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      const a=p[i],c=p[i+1],d=p[i+2]
      const u=x+m[0]*a+m[4]*c+m[8]*d
      const v=z+m[2]*a+m[6]*c+m[10]*d
      const y=m[13]+m[1]*a+m[5]*c+m[9]*d
      for(const r of ways){
        const depth=r.half-Math.sqrt(nearSegment(u,v,r.ax,r.az,r.bx,r.bz))
        if(depth<=0)continue
        overhang=Math.max(overhang,depth)
        if(depth<=low||y>t.y+cap+2.71)continue
        const height=y-groundAt(b,u,v)
        if(height>.181&&height<cap)low=depth
      }
    }
  }
  return {low,overhang}
}

const streets=[
  // Marine Terrace above the descending street in Bayswater.
  [1788.5,-4346.5,735712766,7634694,2.35],
  [1786.5,-4333.5,512483725,7634694,2.35],
  // Manukau interchange and Mt Albert footways.
  [10830.5,15594.5,22942218,1223341130,2.15],
  [10830.5,15629.5,2910975570,1307658014,2.15],
  [-3038.9,3963.13,1115380697,1528123284,2.15],
  [-3038.9,3963.13,1115380697,7632687,2.35],
  [-3112.72,4064.31,701498742,7632687,2.35],
]
let arch=0
for(const [x,z,key,id,h] of streets){
  const p=measured(x,z,key)
  const {low,overhang}=coverage(p,id,h)
  if(process.argv.includes('--diag'))console.log(key,p.form,low.toFixed(3),overhang.toFixed(3))
  assert.ok(low<.47,'Low branch across '+id+' by '+low.toFixed(2)+'m')
  if(overhang>1.51)arch++
}
assert.ok(arch>=2,'Mature trees no longer arch above the street')

// Prune the crown only within the measured proportions. Avoid pulling
// an entire trunk over the carriageway to match a laser maximum.
for(const [x,z,key] of [[5036.5,4233.5,1324582308],[-8419,8848.9,322238054]]){
  const {t,m,form}=measured(x,z,key)
  const base=new Float32Array(12)
  treeAxes(base,0,{...t,fittedAxes:null},form)
  const determinant=a=>a[0]*a[10]-a[2]*a[8]
  assert.ok(determinant(m)/determinant(base)>=.744,'Pinched crown '+key)
  assert.ok(Math.hypot(m[4],m[6])<.1601*m[5],'Over-leaning stem '+key)
}
const titirangi=measured(-8419,8848.9,322238054)
assert.equal(titirangi.t.well?.id,149988958)
assert.ok(Math.hypot(titirangi.x+8419,titirangi.z-8848.9)<.01)
assert.ok(sealDistance(world,titirangi.x,titirangi.z)>.99,'Trunk intersects the kerb')
const lane=world.roadAt(titirangi.x,titirangi.z,4,r=>r.id===1279006298)
assert.ok(lane.d-lane.road.half>.56,'Tree well intersects sidewalk')

const maintained=stand(-215.17,-72.4)
assert.ok(maintainedVerge(world,-215.17,-72.4))
assert.ok(!maintained.crowns.some(t=>t.key===3415010832),'Forest understory in a mown verge')
for(const [x,z,key] of [[1881.56,-532.32,180251067],[1873.8,-524.2,1649514723],[1867.1,-518.4,1879183887]]){
  const {t,form}=measured(x,z,key)
  assert.equal(form,'vault'+t.vault)
  assert.equal(t.fittedAxes,undefined)
}

import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {forest} from '../src/auckland/outlook-build.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'

// Compare a motorway ramp, a power pole and an actual surveyed mast
// against the 2 cm grid of the older horizon layer.
for(const [x,z,key,dx,dz,h] of [
  [-2401.5,5148.5,1193441037,1.48,.9,18.4],
  [-5120.5,-8934.5,null,0,0,11.6],
  [2023.5,-254.5,2049032110,0,0,15.4],
]){
  const b=stand(x,z)
  const t=[...world.trees(x,z,.2)].find(t=>Math.abs(t.h-h)<.01)
  assert.ok(t&&falsePeak(t),'False crown at '+x+','+z)
  assert.ok(!falsePeak({...t,tagged:true}))
  if(key!==null)assert.equal(t.key,key)
  assert.ok(!b.crowns.some(q=>q.key===t.key))
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  const path=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const count=view.getUint32(8,true),packet=forest(i,j,count,view)
  assert.equal(packet.stem.length,packet.spread.length)
  assert.equal(packet.stem.length,packet.kind.length)
  assert.ok(packet.stem.length>=4*(count-3),'Too many distant crowns removed')
  for(let k=0;k<packet.stem.length;k+=4)
    assert.ok(Math.hypot(packet.stem[k]-x-dx,packet.stem[k+2]-z-dz)>.018,'False distant tree')
}
console.log(streets.length+' route profiles, '+surveyed.size+' stands, '+arch+' mature crowns arching over streets')

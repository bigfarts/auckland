// node test/civic-garden.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {previousTerrace,compactTerraces} from '../src/auckland/architecture-compact-terraces.js'
import {spanPages} from '../src/auckland/architecture-span-data.js'
import {spanSite} from '../src/auckland/architecture-span.js'
import {spanPlants} from '../src/auckland/architecture-span-plan.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {bankRange,groundHugging} from '../src/auckland/vegetation-habits.js'
import {connectionAt} from '../src/auckland/station-routes.js'
import {pot} from '../src/auckland/vegetation-entry-boxes.js'
import {within} from '../src/auckland/world-math.js'
import {homes} from '../src/auckland/homes.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const stats={plans:0,clear:0,growing:0}
for(const [key,page] of Object.entries(spanPages)){
  const s=get(key),bare=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  assert.deepEqual([n,size],page.size)
  const rows=registeredBuildings(s.i,s.j,p,n,size)
  const used=new Set(outlook(buf).city.index)
  for(const site of page.sites){
    const {source,garden,span:[first,count,,tint]}=site
    if(!garden)continue
    const id=source[0],r=s.b.find(row=>row[0]===id)
    assert.deepEqual(bare.b.find(row=>row[0]===id),r)
    assert.deepEqual(previousTerrace(key,r),source)
    assert.equal(spanSite(r),site)
    for(const mutate of [q=>q[1][0]++,q=>q[3]++,q=>q[7]++,q=>q[9]='new',q=>q[13]=[4]]){
      const shifted=structuredClone(source),updated=structuredClone(r)
      mutate(shifted)
      mutate(updated)
      const test=[shifted]
      compactTerraces(s.i,s.j,test)
      assert.equal(test[0],shifted)
      assert(!spanSite(updated))
    }
    const hits=rows.filter(row=>row.first<first+count&&row.end>first)
    assert.equal(hits.length,1)
    const row=hits[0]
    assert.equal(spanSite(row.r),site)
    assert.deepEqual(row.r,r.map((v,k)=>k===5?tint:v))
    for(let v=first;v<first+count;v++)assert(!used.has(v))
    const mesh=blocks([[s.i,s.j,[row.r]]])
    assert(mesh.position.length&&mesh.position.every(Number.isFinite))

    assert.deepEqual(r[13],[])
    assert.deepEqual(r[1],site.outline)
    assert.deepEqual(r.slice(6,9),[5,3,0])
    assert.equal(source[13].length,6)
    assert.equal(source[1].length,32)
    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,220)
    for(let level=0;level<=2;level++){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      const packet=b.finish()
      assert(packet.parts.length&&packet.parts.every(q=>q.p.every(Number.isFinite)))
      assert(packet.parts.some(q=>q.id==='urbanGlass'))
      const bed=packet.parts.find(q=>q.id==='lawn')
      assert(bed&&bed.p.length<2400)
      let bedArea=0
      for(let j=0;j<bed.i.length;j+=3){
        const [a,c,d]=bed.i.slice(j,j+3).map(v=>3*v),p=bed.p
        assert(bed.n[a+1]>125)
        bedArea+=((p[c+2]-p[a+2])*(p[d]-p[a])-(p[c]-p[a])*(p[d+2]-p[a+2]))*.5
      }
      assert(Math.abs(bedArea-422.44)<.02)
      assert(new Set(bed.c.filter((q,j)=>!(j%3))).size>30)
      assert.equal(garden.soil.length,26)
      if(level<2){
        assert.deepEqual(packet.labels.map(p=>p[0]),['Public Lift'])
        assert.equal(packet.solids.length,1)
        const [x,z,w,d,a]=packet.solids[0]
        const gap=(u,v)=>Math.hypot(
          Math.max(0,Math.abs((u-x)*Math.cos(a)-(v-z)*Math.sin(a))-w),
          Math.max(0,Math.abs((u-x)*Math.sin(a)+(v-z)*Math.cos(a))-d))
        const path=s.r.find(q=>q[0]===1321765172)
        const [x0,z0,x1,z1]=path[7].map(t=>t*.05)
        for(let k=0;k<=240;k++){
          const t=k/240
          // The signed way clears the reveal by its full half width.
          assert(gap(s.x+x0+(x1-x0)*t,s.z+z0+(z1-z0)*t)>path[2]*.005+.29)
          const u=s.x+93.895+18.56*t,v=s.z+66.244-10.61*t
          assert.equal(connectionAt(u,v)?.blocked,false)
          assert(gap(u,v)>5)
        }
      }
    }

    // Former projected wall on the west. Release only pavement
    // demonstrated by the ground survey. The civic wing stays solid.
    for(let step=0;step<100;step++){
      const z=20+step*.18
      assert(within(source[1],84,z,.1))
      assert(!world.blocked(s.x+84,s.z+z,.37))
      assert(world.blocked(s.x+87,s.z+z,.37,v=>v.id===id))
      stats.clear++
    }

    // Register shrub instances once in their owner tile, and leave
    // them out if only the roof equipment or its signature changes.
    const found=new Set()
    for(let i=-180;i<=-178;i++)for(let j=40;j<=41;j++){
      const b=new District(world,i*60,j*60,60,0,2)
      spanPlants(b,pot)
      for(const plant of b.crowns){
        assert(plant.deck&&plant.vessel&&plant.bank)
        const [packet]=treePacket([plant],b.quality)
        assert(packet.bank&&packet.data[25]>bankRange**2)
        const [x,z,yaw]=garden.origin
        const u=plant.x+b.ox-s.x-x,v=plant.z+b.oz-s.z-z
        const c=Math.cos(yaw),t=Math.sin(yaw)
        assert(plant.rx>.4&&Math.hypot(c*u+t*v-27.5,c*v-t*u-24.2)-plant.rx>10.66)
        const depth=groundHugging.has(plant.form)?.132-Math.min(.077,.041*plant.h):.055
        assert.equal(plant.y,r[2]*.1+12.64-depth)
        assert(within(r[1],plant.x+b.ox-s.x,plant.z+b.oz-s.z,.1))
        assert(!found.has(plant.key))
        found.add(plant.key)
      }
      const off=new District(world,i*60,j*60,60,0,2)
      const snapshot=r[13]
      try{
        r[13]=source[13]
        spanPlants(off,pot)
        assert.equal(off.crowns.length,0)
      }finally{r[13]=snapshot}
    }
    assert.equal(found.size,garden.crowns.length+garden.west.length)
    stats.growing+=found.size
    stats.plans++
  }
}
assert.deepEqual(stats,{plans:1,clear:100,growing:31})
console.log(stats)

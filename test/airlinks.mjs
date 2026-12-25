// Replay the actual archive, walking mesh, map collision and packed
// skyline. Use the road and pedestrian graphs independently at each
// of the shared plan positions.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {airlinkPages} from '../src/auckland/architecture-airlink-data.js'
import {airlink,applyAirlinks,galleryLevel,fitGallery} from '../src/auckland/architecture-airlink-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {home,toVilla,unpackSheet} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {streetsNear,routePart,along,roadLevel} from '../src/auckland/junctions.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const lower=new Map([
  [-867897492,620727510],[-867897500,1041821921],[-836948851,355419976],
  [-391682502,4279685],[-391682974,4279685],[-448059597,4279685],
  [-878087448,51185937],[-878087449,51185937],[-1040698704,252383681]
])
const stats={links:0,piers:0,ground:0,routes:0,walk:0,traffic:0,driveClearance:Infinity,cast:0}
const {world,get,area}=district(),eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},gardenSteps:new GardenSteps(),groups:new Map()
})
const read=path=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+path+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
function ray(x,y,z,dy){
  return new Ray(new Vector3(x,y,z),new Vector3(0,dy,0))
}
function cast(r,meshes){
  stats.cast++
  let distance=Infinity
  for(const {p,i} of meshes)for(let j=0;j<i.length;j+=3){
    a.fromArray(p,3*i[j])
    b.fromArray(p,3*i[j+1])
    c.fromArray(p,3*i[j+2])
    if(r.intersectTriangle(a,b,c,true,hit))distance=Math.min(distance,r.origin.distanceTo(hit))
  }
  return r.origin.y+r.direction.y*distance
}
function centre(m,way){
  let best=[]
  for(const road of world.segments(m.x,m.z,133)){
    if(road.id!==way||road.flags&6)continue
    const points=[]
    for(let d=.017;d<road.len;d+=.103){
      const x=road.ax+road.tx*d,z=road.az+road.tz*d
      if(within(m.r[1],x-m.s.x,z-m.s.z,.1))points.push({x,z,road})
    }
    if(points.length>best.length)best=points
  }
  assert(best.length>=15,'No verified road or path under '+m.id)
  return best
}

for(const [key,page] of Object.entries(airlinkPages)){
  const [i,j]=key.split('_').map(Number),s=get(key),coarse=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),packed=buf.subarray(k+8)
  const rows=registeredBuildings(i,j,packed,n,size),{city}=outlook(buf)
  const occupied=new Set(city.index)
  const far=[]
  for(let h=0;h<city.index.length;h+=3){
    const index=city.index[h]
    if(index<n)continue
    const slice=city.index.subarray(h,h+3)
    far.push([city.owner[index*2],city.owner[index*2+1],...slice])
  }
  const coords=Float32Array.from(city.position,(v,h)=>v/32+(h%3===0?s.x+600:h%3===2?s.z+600:0))
  for(const q of page.sites){
    const id=q.source[0],r=s.b.find(t=>t[0]===id),site=airlink(r)
    assert(site&&airlink(coarse.b.find(t=>t[0]===id)),'Missed coarse sheet '+id)
    assert.deepEqual(r[1],q.source[1])
    assert.equal(r[2],q.source[2])
    assert.equal(r[6],11)
    assert.equal(!!site.partial,id===-867897492)
    assert.equal(r[3]+r[2],Math.round(q.top*10))
    assert.equal(r[4],r[3])
    const [first,count]=q.span
    const span=rows.find(t=>t.first===first)
    assert.equal(span.end,first+count)
    assert.deepEqual(span.r,r)
    for(let h=first;h<span.end;h++)assert(!occupied.has(h),'Old skyline still active '+id)
    const m={...pathBounds(r[1],.1,s.x,s.z),s,r,id}
    area(m.x,m.z,240)
    const [cx,cz]=[Math.floor(m.x/60),Math.floor(m.z/60)]
    const index=far.filter(([x,z])=>x===cx&&z===cz).flatMap(v=>v.slice(2))
    const probes=centre(m,lower.get(id)),pt=probes[probes.length>>1]
    for(const sign of [-1,1]){
      const start=sign<0?q.top+1:q.soffit-1,want=sign<0?q.top:q.soffit
      const y=cast(ray(pt.x,start,pt.z,sign),[{p:coords,i:index}])
      assert(Math.abs(y-want)<.017,'Missing packed span or underside '+id+' at '+y)
    }
    let parts
    for(const level of [0,1,2]){
      const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(batch)
      const packet=batch.finish()
      assert(!packet.labels.length&&!packet.gardenSteps?.length)
      assert.equal(packet.solids.length,q.piers?.length||0)
      for(const [x,z] of packet.solids)assert(sealDistance(world,x,z,1.31)>1.24)
      const X=pt.x-batch.ox,Z=pt.z-batch.oz
      for(const [base,sign,want] of [[q.top+1,-1,q.top],[q.soffit-1,1,q.soffit],[q.soffit+1,-1,galleryLevel(q)]]){
        assert(Math.abs(cast(ray(X,base,Z,sign),packet.parts)-want)<.001,'Street mesh '+id)
      }
      if(level===0){
        parts=packet.parts
        stats.piers+=packet.solids.length
        const solids=packet.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
        app.obstacles={get:()=>solids}
      }
    }

    const crossing=way=>{
      const points=centre(m,way),road=points[0].road
      let previous=null
      for(const {x,z} of points){
        const ground=world.terrain(x,z),p=previous??ground-home.alt
        const [u,v]=toVilla(x,z)
        const h=app.floor(u,v,p)
        assert(!world.blocked(x,z,.22),'Building at street level '+id)
        assert(!app.blocked(u,v,p),'Walker blocked below '+id)
        assert(Math.abs(h+home.alt-ground)<.37&&Math.abs(h-p)<.21,'Lost lower grade '+id)
        assert(q.soffit-roadLevel(world,x,z,road)>3.94)
        eye.x=u
        eye.z=v
        previous=h
        stats.ground++
      }
    }
    crossing(lower.get(id))
    if(id===-836948851)crossing(462003273)

    // Class 9 hospital service roads and the convention centre path
    // stay separate from the moving traffic network.
    const network=streetsNear(world,m.x,m.z,194)
    let active=0
    for(const link of network.links.values()){
      if(link.id!==lower.get(id))continue
      const arc=routePart(world,link)
      for(let j=0;j<arc.length;j+=.131){
        const {x,z,y}=along(arc,j)
        if(!within(r[1],x-s.x,z-s.z,.1))continue
        assert(!world.blocked(x,z,.042),'Car inside wall at '+id)
        stats.driveClearance=Math.min(stats.driveClearance,q.soffit-y)
        active++
      }
    }
    if(pt.road.k<9)assert(active>10,'Lost moving route '+id)
    stats.traffic+=active

    for(const [way] of q.walk||[]){
      let length=0
      for(const list of world.bridges.owners.values())for(const seg of list){
        if(seg.route.id!==way)continue
        const {route,a,tx,tz,d}=seg,y=galleryLevel(q)
        assert.equal(route.gallery,site)
        for(let t=.089;t<d;t+=.139){
          const x=a.x+t*tx,z=a.z+t*tz
          const plan=world.bridges.at(x,z,world.terrain(x,z),y,.08,route)
          if(!plan||plan.radius<.27){
            assert(seg.start&&t<.94||seg.end&&t>d-1.34,'Interior gap on '+way)
            continue
          }
          const [u,v]=toVilla(x,z),h=app.floor(u,v,y-home.alt)
          assert.equal(plan.route.id,way)
          assert(plan.walk&&!app.blocked(u,v,h),'Upper walk obstructed '+way)
          assert(Math.abs(h+home.alt-y)<.001)
          if(length%12===0){
            const R=ray(x-m.x+.01,y+.14,z-m.z+.01,-1)
            assert(Math.abs(cast(R,parts)-y)<.002,'No upper deck under camera '+way)
          }
          eye.x=u
          eye.z=v
          length++
        }
        const copy={...route,gallery:null}
        fitGallery(copy,[{x:a.x+.5,z:a.z}])
        assert(!copy.gallery)
      }
      assert(length>18,'Disconnected elevated way '+way)
      stats.routes++
      stats.walk+=length
    }
    for(const change of [r=>r[1][0]++,r=>r[3]++,r=>r[6]++,r=>r[12]=[7]]){
      const altered=structuredClone(q.source)
      change(altered)
      const rows=[structuredClone(altered)]
      applyAirlinks(i,j,rows)
      assert.deepEqual(rows[0],altered)
    }
    const broken=Buffer.from(packed)
    broken[first]^=1
    assert(!registeredBuildings(i,j,broken,n,size)?.some(t=>t.first===first))
    const prior=[{first:first+1,end:first+2,r:null}]
    assert(!registeredBuildings(i,j,packed,n,size,prior)?.some(t=>t.first===first))
    stats.links++
  }
}
assert.equal(stats.links,lower.size)
assert.equal(stats.routes,5)
assert.equal(stats.piers,11)
assert(stats.driveClearance>4.8)
console.log(stats)
